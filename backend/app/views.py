from django.db import transaction
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework import status, mixins, viewsets, filters, serializers
from django.contrib.auth.models import update_last_login
<<<<<<< HEAD
from drf_spectacular.utils import extend_schema, inline_serializer
=======
from django.db.models import ProtectedError
>>>>>>> 8a2f29b (added Book, Author, Publisher and Category models, views and urls)

from .models import *
from .serializers import *
from .permissions import IsAdminOrSelf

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
        "author", "publisher", "category"
    ).order_by("id")
    serializer_class = BookSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "isbn", "author__name", "category__name"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsAuthenticatedOrReadOnly()]
        return [IsAdminUser()]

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
                status=status.HTTP_409_CONFLICT,
            )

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
