from enum import unique
from os import write

from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator, MaxValueValidator, MinValueValidator
from datetime import date 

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

class Author(models.Model):
    name = models.CharField(max_length=255)


class Publisher(models.Model):
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20, validators=[phone_validator])
    shipping_address = models.CharField(max_length=255, blank=True)

class Category(models.Model):
    name = models.CharField(max_length=255, unique=True)

class Book(models.Model):
    isbn = models.CharField(max_length=13, validators=[RegexValidator(r'^\d+$')], unique=True)
    title = models.CharField(max_length=150)
    publication_year = models.SmallIntegerField(validators=[MinValueValidator(1900), MaxValueValidator(date.today().year)])
    price = models.DecimalField(max_digits=8, decimal_places=2,
                                validators=[MinValueValidator(0)])
    stock = models.IntegerField()
    threshold = models.IntegerField()
    is_active = models.BooleanField(default=True)
    publisher = models.ForeignKey(Publisher, 
                                  on_delete=models.PROTECT,
                                  related_name="books")
    author = models.ForeignKey(Author,
                               on_delete=models.PROTECT,
                               related_name="books")
    category = models.ForeignKey(Category,
                                 on_delete=models.PROTECT,
                                 related_name="books")
