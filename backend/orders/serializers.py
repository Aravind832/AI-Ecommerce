
from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "quantity",
            "price"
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
        fields = [
            "status"
        ]