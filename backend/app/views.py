from django.db import IntegrityError, transaction
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework import status, mixins, viewsets, filters, serializers
from django.contrib.auth.models import update_last_login
from drf_spectacular.utils import extend_schema, inline_serializer
from django.db.models import ProtectedError, F, Sum, Count
from datetime import timedelta

from .models import *
from .serializers import *
from .permissions import IsAdminOrSelf
from rest_framework.exceptions import ValidationError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend, FilterSet, DateFilter, ChoiceFilter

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
        if instance.is_staff and not User.objects.filter(
                is_staff=True, is_active=True).exclude(pk=instance.pk).exists():
            raise ValidationError({"detail": "Can't delete the last admin account."})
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
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["category", "publisher", "authors", "is_active"]
    search_fields = ["title", "isbn", "authors__name", "category__name", "publisher__name"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsAuthenticatedOrReadOnly()]
        return [IsAdminUser()]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.user.is_staff:
            return qs
        return qs.filter(is_active=True)

    def get_serializer_class(self):
        if self.request.user.is_staff:
            return BookSerializer
        return PublicBookSerializer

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

    def get_serializer_class(self):
        if self.request.user.is_staff:
            return PublisherSerializer
        return PublicPublisherSerializer

# --- User Experience ---

class CartView(APIView):
    @extend_schema(responses={200: CartSerializer})
    def get(self, request):
        items = CartItem.objects.filter(user=request.user).select_related("book")
        total = items.aggregate(total=Sum(F("quantity") * F("book__price")))["total"] or 0
        return Response(CartSerializer({"items": items, "total": total}).data)

class CartItemViewSet(mixins.CreateModelMixin, mixins.UpdateModelMixin,
                      mixins.DestroyModelMixin, viewsets.GenericViewSet):
    queryset = CartItem.objects.none()  # for the API docs only; get_queryset() is used at runtime
    serializer_class = CartItemSerializer
    http_method_names = ["post", "patch", "delete"]
    lookup_field = "book__isbn"
    lookup_url_kwarg = "isbn"

    def get_queryset(self):
        return CartItem.objects.filter(user=self.request.user).select_related("book")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class UserOrderFilter(FilterSet):
    start = DateFilter(field_name="order_date", lookup_expr="date__gte")
    end = DateFilter(field_name="order_date", lookup_expr="date__lte")

    class Meta:
        model = UserOrder
        fields = ["user"]

class UserOrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                       mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = UserOrder.objects.none()  # for the API docs only; get_queryset() is used at runtime
    serializer_class = UserOrderSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_class = UserOrderFilter
    search_fields = ["=id", "user__username", "items__book__isbn", "items__book__title"]

    def get_queryset(self):
        qs = UserOrder.objects.select_related("user").prefetch_related("items__book").order_by("-order_date")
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

class BookOrderFilter(FilterSet):
    status = ChoiceFilter(choices=BookOrder.Status.choices)
    ordered_start = DateFilter(field_name="order_date", lookup_expr="gte")
    ordered_end = DateFilter(field_name="order_date", lookup_expr="lte")
    received_start = DateFilter(field_name="received_date", lookup_expr="gte")
    received_end = DateFilter(field_name="received_date", lookup_expr="lte")

    class Meta:
        model = BookOrder
        fields = ["book__isbn"]

class BookOrderViewSet(viewsets.ModelViewSet):
    queryset = BookOrder.objects.select_related("book").order_by("-order_date", "-id")
    serializer_class = BookOrderSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ["get", "post", "patch", "head", "options"]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_class = BookOrderFilter
    search_fields = ["book__isbn", "book__title", "=id"]

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        with transaction.atomic():
            order = get_object_or_404(BookOrder.objects.select_for_update(), pk=pk)
            if order.received_date is not None:
                return Response({"detail": "Already received."},
                                status=status.HTTP_409_CONFLICT)
            order.received_date = timezone.localdate()
            order.save(update_fields=["received_date"])
            Book.objects.filter(pk=order.book_id).update(
                stock=F("stock") + order.quantity)
        order.refresh_from_db(fields=["status"])
        return Response(self.get_serializer(order).data)

# --- Reports ---

class ReportViewSet(viewsets.ViewSet):
    permission_classes = [IsAdminUser]

    @extend_schema(parameters=[SalesReportQuerySerializer], responses=SalesReportSerializer)
    @action(detail=False, methods=["get"])
    def sales(self, request):
        query = SalesReportQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        start, end = query.validated_data["start"], query.validated_data["end"]
        totals = UserOrderItem.objects.filter(
            order__order_date__date__gte=start,
            order__order_date__date__lte=end,
        ).aggregate(
            books_sold=Sum("quantity"),
            total_price=Sum(F("quantity") * F("unit_price")),
        )
        return Response(SalesReportSerializer({
            "start": start,
            "end": end,
            "books_sold": totals["books_sold"] or 0,
            "total_price": totals["total_price"] or 0,
        }).data)

    @extend_schema(responses=TopCustomerSerializer(many=True))
    @action(detail=False, methods=["get"], url_path="top-customers")
    def top_customers(self, request):
        cutoff = timezone.now() - timedelta(days=90)
        customers = (
            User.objects.filter(orders__order_date__gte=cutoff)
            .annotate(
                order_count=Count("orders", distinct=True),
                total_spent=Sum(F("orders__items__quantity") * F("orders__items__unit_price")),
            )
            .order_by("-total_spent", "id")[:5]
        )
        return Response(TopCustomerSerializer(customers, many=True).data)

    @extend_schema(parameters=[TopBooksQuerySerializer], responses=TopBookSerializer(many=True))
    @action(detail=False, methods=["get"], url_path="top-books")
    def top_books(self, request):
        query = TopBooksQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        books = (
            Book.objects.filter(category=query.validated_data["category"])
            .annotate(copies_sold=Sum("userorderitem__quantity"))
            .filter(copies_sold__gt=0)
            .order_by("-copies_sold", "title")[:3]
        )
        return Response(TopBookSerializer(books, many=True).data)

