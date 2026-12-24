from django.db import IntegrityError, transaction
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework import status, mixins, viewsets, filters, serializers
from django.contrib.auth.models import update_last_login
from drf_spectacular.utils import extend_schema, inline_serializer
from django.db.models import ProtectedError, F, Sum

from .models import *
from .serializers import *
from .permissions import IsAdminOrSelf
from rest_framework.exceptions import ValidationError
from django.shortcuts import get_object_or_404

# --- Auth ---

# Shape of the signup and login responses, for the API docs
AuthResponse = inline_serializer(
    name="AuthResponse",
    fields={"token": serializers.CharField(), "user": UserSerializer()},
)

class SignupView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=SignupSerializer, responses={201: AuthResponse})
    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            user = serializer.save()
            token = Token.objects.create(user=user)
        return Response({"token": token.key, "user": UserSerializer(user).data},
                        status=status.HTTP_201_CREATED)

class LoginView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=LoginSerializer, responses={200: AuthResponse})
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        update_last_login(None, user)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": UserSerializer(user).data}, 
                        status=status.HTTP_200_OK)

class LogoutView(APIView):
    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        request.user.cart_items.all().delete()
        request.auth.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    
# --- Users ---

class UserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                  mixins.UpdateModelMixin, mixins.DestroyModelMixin,
                  viewsets.GenericViewSet):
    
    queryset = User.objects.order_by("id")
    serializer_class = UserSerializer
    http_method_names = ["get", "patch", "delete"]  
    filter_backends = [filters.SearchFilter]
    search_fields = ["username", "email", "first_name", "last_name"]
    
    def get_permissions(self):
        if self.action == "list":
            return [IsAdminUser()]
        return [IsAuthenticated(), IsAdminOrSelf()]

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active"])

    @action(detail=False, methods=["get"])
    def me(self, request):
        return Response(self.get_serializer(request.user).data)

# --- Books ---

class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.select_related(
        "publisher", "category").prefetch_related("authors").order_by("id")
    serializer_class = BookSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "isbn", "authors__name", "category__name"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsAuthenticatedOrReadOnly()]
        return [IsAdminUser()]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.user.is_staff:
            return qs
        return qs.filter(is_active=True)

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active"])

class CatalogViewSet(viewsets.ModelViewSet):
    filter_backends = [filters.SearchFilter]
    search_fields = ["name"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAdminUser()]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This item still has books."},
                status=status.HTTP_409_CONFLICT)

class AuthorViewSet(CatalogViewSet):
    queryset = Author.objects.order_by("id")
    serializer_class = AuthorSerializer

class CategoryViewSet(CatalogViewSet):
    queryset = Category.objects.order_by("id")
    serializer_class = CategorySerializer

class PublisherViewSet(CatalogViewSet):
    queryset = Publisher.objects.order_by("id")
    serializer_class = PublisherSerializer

    def get_permissions(self):
        return [IsAdminUser()] 

# --- User Experience ---

class CartView(APIView):
    @extend_schema(responses={200: CartSerializer})
    def get(self, request):
        items = CartItem.objects.filter(user=request.user).select_related("book")
        total = items.aggregate(total=Sum(F("quantity") * F("book__price")))["total"] or 0
        return Response(CartSerializer({"items": items, "total": total}).data)

class CartItemViewSet(mixins.CreateModelMixin, mixins.UpdateModelMixin,
                      mixins.DestroyModelMixin, viewsets.GenericViewSet):
    serializer_class = CartItemSerializer
    http_method_names = ["post", "patch", "delete"]
    lookup_field = "book__isbn"
    lookup_url_kwarg = "isbn"

    def get_queryset(self):
        return CartItem.objects.filter(user=self.request.user).select_related("book")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class UserOrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                       mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = UserOrderSerializer

    def get_queryset(self):
        qs = UserOrder.objects.prefetch_related("items__book").order_by("-order_date")
        if self.request.user.is_staff:
            return qs
        return qs.filter(user=self.request.user)

    @extend_schema(request=CheckoutSerializer, responses={201: UserOrderSerializer})
    def create(self, request, *args, **kwargs):
        CheckoutSerializer(data=request.data).is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                cart = list(CartItem.objects.filter(user=request.user)
                            .select_related("book")
                            .select_for_update()
                            .order_by("book_id"))
                if not cart:
                    raise ValidationError({"detail": "Your cart is empty."})

                problems = [item.book.isbn for item in cart
                            if not item.book.is_active or item.quantity > item.book.stock]
                if problems:
                    raise ValidationError({"detail": "Some books are unavailable "
                                           "or don't have enough stock.", "isbns": problems})

                order = UserOrder.objects.create(user=request.user)
                UserOrderItem.objects.bulk_create([
                    UserOrderItem(order=order, book=item.book, quantity=item.quantity,
                                  unit_price=item.book.price)
                    for item in cart
                ])
                for item in cart:
                    Book.objects.filter(pk=item.book_id).update(
                        stock=F("stock") - item.quantity)
                CartItem.objects.filter(user=request.user).delete()

        except IntegrityError as e:
            if e.args[0] == 3819:
                raise ValidationError({"detail": "Not enough stock to complete the order."})
            raise

        return Response(UserOrderSerializer(order).data, status=status.HTTP_201_CREATED)

class BookOrderViewSet(viewsets.ModelViewSet):
    queryset = BookOrder.objects.select_related("book").order_by("-order_date", "-id")
    serializer_class = BookOrderSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ["get", "post", "patch", "head", "options"]
    filter_backends = [filters.SearchFilter]
    search_fields = ["book__isbn", "book__title", "=id"]

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        with transaction.atomic():
            order = get_object_or_404(BookOrder.objects.select_for_update(), pk=pk)
            if order.status == BookOrder.Status.RECEIVED:
                return Response({"detail": "Already received."},
                                status=status.HTTP_409_CONFLICT)
            order.status = BookOrder.Status.RECEIVED
            order.save(update_fields=["status"])
            Book.objects.filter(pk=order.book_id).update(
                stock=F("stock") + order.quantity)
        return Response(self.get_serializer(order).data)

