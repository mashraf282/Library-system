from django.db.models import F
from django.db import transaction
from .models import Book, BookOrder

def reorder_if_low(book_id):
    with transaction.atomic():
        book = Book.objects.select_for_update().get(pk=book_id)
        if book.stock > book.reorder_threshold:
            return None
        if BookOrder.objects.filter(book=book, status="pending").exists():
            return None  # one is already on the way
        return BookOrder.objects.create(
            book=book,
            quantity=book.reorder_quantity,
            unit_price=book.price,
        )

def decrease_stock(book_id, qty):
    with transaction.atomic():
        updated = Book.objects.filter(pk=book_id, stock__gte=qty).update(
            stock=F("stock") - qty)
        if not updated:
            raise ValueError("Not enough stock")
        reorder_if_low(book_id)
