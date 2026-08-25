from rest_framework import serializers
from .models import Cart
from products.models import Product


class CartSerializer(serializers.ModelSerializer):
    product_details = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = [
            "id",
            "product",
            "product_details",
            "quantity",
            "total_price",
            "added_at"
        ]
        read_only_fields = [
            "product_details",
            "total_price",
            "added_at"
        ]

    def get_product_details(self, obj):
        return {
            "id": obj.product.id,
            "name": obj.product.name,
            "price": obj.product.price
        }

    def get_total_price(self, obj):
        return obj.product.price * obj.quantity