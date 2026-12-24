from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator, MinValueValidator
from django.core.exceptions import ValidationError
from django.utils import timezone

phone_validator = RegexValidator(r"^\+?\d{7,15}$", "Enter a valid phone number.")
isbn_validator = RegexValidator(r"^\d+$", "Enter a valid ISBN number.")

def current_year():
    return timezone.localdate().year

# A plain function instead of MaxValueValidator(current_year): DRF rewrites
# MaxValueValidator into its own max_value check, which prints the function
# object in the error message instead of the year.
def validate_not_future_year(value):
    if value > current_year():
        raise ValidationError(f"Publication year can't be after {current_year()}.")

# --- Users ---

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
                condition=models.Q(is_staff=True) | 
                         (~models.Q(phone="") & ~models.Q(shipping_address="")),
                name="customer_contact_required",
            ),
            models.CheckConstraint(
                condition=(~models.Q(first_name="") & 
                           ~models.Q(last_name="") &
                           ~models.Q(email="")),
                name="user_identification_required",
            )
        ]

# --- Books ---

class Author(models.Model):
    name = models.CharField(max_length=255)


class Publisher(models.Model):
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20, validators=[phone_validator])
    shipping_address = models.CharField(max_length=255, blank=True)

class Category(models.Model):
    name = models.CharField(max_length=255, unique=True)

class BookAuthor(models.Model):
    book = models.ForeignKey("Book", on_delete=models.CASCADE)
    author = models.ForeignKey(Author, on_delete=models.PROTECT)

    class Meta:
        db_table = "book_author"
        constraints = [
            models.UniqueConstraint(fields=["book", "author"], name="unique_book_author"),
        ]

class Book(models.Model):
    isbn = models.CharField(max_length=13, validators=[isbn_validator], unique=True)
    title = models.CharField(max_length=150)
    publication_year = models.SmallIntegerField(
        validators=[MinValueValidator(1900), validate_not_future_year])
    price = models.DecimalField(max_digits=8, decimal_places=2,
                                validators=[MinValueValidator(0)])
    stock = models.IntegerField(validators=[MinValueValidator(0)])
    restock_threshold = models.PositiveIntegerField(default=5)
    restock_amount = models.PositiveIntegerField(default=20, validators=[MinValueValidator(1)])
    is_active = models.BooleanField(default=True)
    publisher = models.ForeignKey(Publisher, on_delete=models.PROTECT,
                                  related_name="books")
    authors = models.ManyToManyField(Author, through="BookAuthor", related_name="books")
    category = models.ForeignKey(Category, on_delete=models.PROTECT,
                                 related_name="books")

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(stock__gte=0),
                name="book_stock_non_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(restock_amount__gte=1),
                name="book_restock_amount_positive",
            ),
        ]

# --- User Experience ---

class CartItem(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="cart_items")
    book = models.ForeignKey(Book, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    @property
    def line_total(self):
        return self.book.price * self.quantity
    
    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "book"], name="unique_cart_line"),
            models.CheckConstraint(condition=models.Q(quantity__gte=1), name="cart_quantity_positive"),
        ]

class UserOrder(models.Model):
    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders")
    order_date = models.DateTimeField(auto_now_add=True)
    
    @property
    def total(self):
        return sum(item.line_total for item in self.items.all())

class UserOrderItem(models.Model):
    order = models.ForeignKey(UserOrder, on_delete=models.CASCADE, related_name="items")
    book = models.ForeignKey(Book, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=8, decimal_places=2)
    
    @property
    def line_total(self):
        return self.unit_price * self.quantity
    
    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["order", "book"], name="unique_user_order_line"),
            models.CheckConstraint(condition=models.Q(quantity__gte=1), name="user_order_quantity_positive"),
        ]

class BookOrder(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        RECEIVED = "received", "Received"

    book = models.ForeignKey(Book, on_delete=models.PROTECT, related_name="book_orders")
    quantity = models.IntegerField(validators=[MinValueValidator(1)])
    unit_price = models.DecimalField(max_digits=8, decimal_places=2)
    order_date = models.DateField(default=timezone.localdate)
    received_date = models.DateField(null=True, blank=True)
    status = models.GeneratedField(
        expression=models.Case(
            models.When(received_date__isnull=True, then=models.Value(Status.PENDING)),
            default=models.Value(Status.RECEIVED),
        ),
        output_field=models.CharField(max_length=10, choices=Status.choices),
        db_persist=True,
    )

    @property
    def line_total(self):
        return self.unit_price * self.quantity

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gte=1),
                name="order_quantity_gte_1"),
            models.CheckConstraint(
                condition=models.Q(unit_price__gte=0),
                name="order_unit_price_gte_0"),
            models.CheckConstraint(
                condition=models.Q(received_date__isnull=True) |
                          models.Q(received_date__gte=models.F("order_date")),
                name="book_order_received_after_ordered"),
        ]
