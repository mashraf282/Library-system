from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter(trailing_slash=False)
router.register("users", UserViewSet)
router.register("books", BookViewSet)
router.register("authors", AuthorViewSet)
router.register("publishers", PublisherViewSet)
router.register("categories", CategoryViewSet)
router.register("cart/items", CartItemViewSet, basename="cart-item")
router.register("user_orders", UserOrderViewSet, basename="user-order")
router.register("book_orders", BookOrderViewSet, basename="book-order")
router.register("reports", ReportViewSet, basename="report")

urlpatterns = [
    path("auth/signup", SignupView.as_view()),
    path("auth/login", LoginView.as_view()),
    path("auth/logout", LogoutView.as_view()),
    path("cart", CartView.as_view()),
] + router.urls
