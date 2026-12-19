
from rest_framework import serializers
from .models import Order, OrderItem
from products.models import Product


class OrderProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "brand",
            "category",
            "price",
            "image",
        ]


class OrderItemSerializer(serializers.ModelSerializer):

    product_details = OrderProductSerializer(
        source="product",
        read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_details",
            "quantity",
            "price",
        ]


class OrderSerializer(serializers.ModelSerializer):

    items = OrderItemSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "user",
            "total_amount",
            "discount",
            "final_amount",
            "coupon_code",
            "status",
            "payment_status",
            "payment_method",
            "razorpay_order_id",
            "razorpay_payment_id",
            "created_at",
            "items",
        ]

        read_only_fields = fields


class OrderStatusSerializer(serializers.ModelSerializer):

    class Meta:
        model = Order
        fields = ["status"]
