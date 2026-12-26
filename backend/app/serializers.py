from rest_framework import serializers
from . import models
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import authenticate
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import F
from django.utils import timezone
# --- Auth ---

class SignupSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.User
        fields = ["username", "password", "email", "first_name",
                  "last_name", "phone", "shipping_address", "id"]
        read_only_fields = ["id"]
        extra_kwargs = {
            "phone": {"required": True, "allow_blank": False},
            "shipping_address": {"required": True, "allow_blank": False},
            "password": {"write_only": True}
        }
        
    def validate(self, attrs):
        user = models.User(**{k: v for k, v in attrs.items() if k != "password"})
        password = attrs["password"]
        try:
            validate_password(password, user)
        except DjangoValidationError as e:
            raise serializers.ValidationError({"password": list(e.messages)})
        return attrs

    def create(self, validated_data):
        return models.User.objects.create_user(**validated_data)

class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["username"],
            password=attrs["password"])
        if user is None:
            raise serializers.ValidationError("Invalid username or password.")
        attrs["user"] = user
        return attrs

# --- Users ---

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.User
        fields = ["id", "username", "email", "first_name", "last_name", "phone",
                  "shipping_address", "password", "is_staff", "is_active", "date_joined"]
        read_only_fields = ["id", "is_staff", "is_active", "date_joined"]
        extra_kwargs = {
            "password": {"write_only": True, "required": False}
        }

    def validate(self, attrs):
        # Customers can't clear their contact details; the DB constraint would reject it anyway
        if self.instance is not None and not self.instance.is_staff:
            for field in ("phone", "shipping_address"):
                if field in attrs and not attrs[field]:
                    raise serializers.ValidationError({field: "This field may not be blank."})

        if "password" in attrs:
            try:
                validate_password(attrs["password"], self.instance)
            except DjangoValidationError as e:
                raise serializers.ValidationError({"password": list(e.messages)})
        return attrs

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        user = super().update(instance, validated_data)
        if password:
            user.set_password(password)
            user.save(update_fields=["password"])
        return user

# --- Books ---

class AuthorSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.Author
        fields = ["id", "name"]

class PublisherSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.Publisher
        fields = ["id", "name", "phone", "shipping_address"]

class PublicPublisherSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.Publisher
        fields = ["id", "name"]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = models.Category
        fields = ["id", "name"]

class BookSerializer(serializers.ModelSerializer):
    # Declared by hand: DRF makes M2M fields with a through model read-only
    authors = serializers.PrimaryKeyRelatedField(many=True, queryset=models.Author.objects.all())
    authors_detail = AuthorSerializer(source="authors", many=True, read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    publisher_name = serializers.CharField(source="publisher.name", read_only=True)

    class Meta:
        model = models.Book
        fields = ["id", "isbn", "restock_threshold", "restock_amount", "is_active", "title", "publication_year",
                  "price", "stock", "publisher", "publisher_name", "category", "category_name",
                  "authors", "authors_detail"]

    def create(self, validated_data):
        authors = validated_data.pop("authors")
        book = super().create(validated_data)
        book.authors.set(authors)
        return book

    def update(self, instance, validated_data):
        authors = validated_data.pop("authors", None)
        book = super().update(instance, validated_data)
        if authors is not None:
            book.authors.set(authors)
        return book

class PublicBookSerializer(BookSerializer):
    class Meta(BookSerializer.Meta):
        fields = ["id", "isbn", "is_active", "title", "publication_year", "price", "stock",
                  "publisher", "publisher_name", "category", "category_name",
                  "authors", "authors_detail"]

# --- User Experience ---

class CartItemSerializer(serializers.ModelSerializer):
    isbn = serializers.SlugRelatedField(
        source="book", slug_field="isbn",
        queryset=models.Book.objects.filter(is_active=True))
    book = serializers.PrimaryKeyRelatedField(read_only=True)
    title = serializers.CharField(source="book.title", read_only=True)
    unit_price = serializers.DecimalField(source="book.price", max_digits=8,
                                          decimal_places=2, read_only=True)
    stock = serializers.IntegerField(source="book.stock", read_only=True)
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = models.CartItem
        fields = ["book", "isbn", "title", "unit_price", "stock", "quantity", "line_total"]

    def create(self, validated_data):
        item, created = models.CartItem.objects.get_or_create(
            user=validated_data["user"],
            book=validated_data["book"],
            defaults={"quantity": validated_data["quantity"]},
        )
        if not created:
            item.quantity = F("quantity") + validated_data["quantity"]
            item.save(update_fields=["quantity"])
            item.refresh_from_db()
        return item

    def update(self, instance, validated_data):
        validated_data.pop("book", None)
        return super().update(instance, validated_data)
    
class CartSerializer(serializers.Serializer):
    items = CartItemSerializer(many=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2)
    
class CheckoutSerializer(serializers.Serializer):
    card_number = serializers.RegexField(r"^\d{13,19}$", write_only=True)
    expiry = serializers.RegexField(r"^(0[1-9]|1[0-2])/\d{2}$", write_only=True)  # MM/YY

    def validate_card_number(self, value):
        total = 0
        for i, digit in enumerate(reversed(value)):
            n = int(digit)
            if i % 2 == 1:
                n *= 2
                if n > 9:
                    n -= 9
            total += n
        if total % 10 != 0:
            raise serializers.ValidationError("Invalid card number.")
        return value

    def validate_expiry(self, value):
        month, year = value.split("/")
        today = timezone.localdate()
        if (2000 + int(year), int(month)) < (today.year, today.month):
            raise serializers.ValidationError("This card has expired.")
        return value

class UserOrderItemSerializer(serializers.ModelSerializer):
    isbn = serializers.CharField(source="book.isbn", read_only=True)
    title = serializers.CharField(source="book.title", read_only=True)
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = models.UserOrderItem
        fields = ["isbn", "title", "quantity", "unit_price", "line_total"]

class UserOrderSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    items = UserOrderItemSerializer(many=True, read_only=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = models.UserOrder
        fields = ["id", "user", "username", "order_date", "total", "items"]
        read_only_fields = ["user"]

class BookOrderSerializer(serializers.ModelSerializer):
    isbn = serializers.CharField(source="book.isbn", read_only=True)
    title = serializers.CharField(source="book.title", read_only=True)
    line_total = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True)
    
    class Meta:
        model = models.BookOrder
        fields = ["id", "book", "isbn", "title", "quantity", "unit_price", "line_total", "status",
                  "order_date", "received_date"]
        read_only_fields = ["unit_price", "status", "order_date", "received_date"]

    def create(self, validated_data):
        validated_data["unit_price"] = validated_data["book"].price
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if instance.received_date is not None:
            raise serializers.ValidationError("A received order can't be changed.")
        return super().update(instance, validated_data)

# --- Reports ---

class SalesReportQuerySerializer(serializers.Serializer):
    start = serializers.DateField()
    end = serializers.DateField()

    def validate(self, attrs):
        if attrs["start"] > attrs["end"]:
            raise serializers.ValidationError({"end": "Must be on or after start."})
        return attrs

class SalesReportSerializer(serializers.Serializer):
    start = serializers.DateField()
    end = serializers.DateField()
    books_sold = serializers.IntegerField()
    total_price = serializers.DecimalField(max_digits=12, decimal_places=2)

class TopCustomerSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    username = serializers.CharField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    order_count = serializers.IntegerField()
    total_spent = serializers.DecimalField(max_digits=12, decimal_places=2)

class TopBooksQuerySerializer(serializers.Serializer):
    category = serializers.PrimaryKeyRelatedField(queryset=models.Category.objects.all())

class TopBookSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    isbn = serializers.CharField()
    title = serializers.CharField()
    copies_sold = serializers.IntegerField()
