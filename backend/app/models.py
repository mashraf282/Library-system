from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator

phone_validator = RegexValidator(r"^\+?\d{7,15}$", "Enter a valid phone number.")

class User(AbstractUser):
    REQUIRED_FIELDS = ["email", "first_name", "last_name"]

    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, validators=[phone_validator], blank=True)
    shipping_address = models.CharField(max_length=255, blank=True)
    
    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(is_staff=True) | (~models.Q(phone="") & ~models.Q(shipping_address="")),
                name="customer_contact_required",
            ),
            models.CheckConstraint(
                condition=(~models.Q(first_name="") & ~models.Q(last_name="") & ~models.Q(email="")),
                name="user_identification_required",
            )
        ]
