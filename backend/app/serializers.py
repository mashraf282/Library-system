from rest_framework import serializers
from . import models
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import authenticate
from django.core.exceptions import ValidationError as DjangoValidationError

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


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = models.Category
        fields = ["id", "name"]

class BookSerializer(serializers.ModelSerializer):
    # Declared by hand: DRF makes M2M fields with a through model read-only
    authors = serializers.PrimaryKeyRelatedField(many=True, queryset=models.Author.objects.all())
    authors_detail = AuthorSerializer(source="authors", many=True, read_only=True)

    class Meta:
        model = models.Book
        fields = ["id", "isbn", "threshold", "restock_amount", "is_active", "title", "publication_year",
                  "price", "stock", "publisher", "category", "authors", "authors_detail"]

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
