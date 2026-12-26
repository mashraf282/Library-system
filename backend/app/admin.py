from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ("Customer info", {"fields": ("phone", "shipping_address")}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        (None, {"fields": ("email", "first_name", "last_name", "phone", "shipping_address")}),
    )
    list_display = ("username", "email", "first_name", "last_name", "is_staff", "is_active")
