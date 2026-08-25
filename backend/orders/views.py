from decimal import Decimal
from django.utils import timezone

from coupons.models import Coupon
from cart.models import Cart
from .models import Order, OrderItem

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .serializers import OrderSerializer


class CheckoutAPIView(generics.CreateAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request):

        coupon_code = request.data.get("coupon_code")

        cart_items = Cart.objects.filter(
            user=request.user
        )

        if not cart_items.exists():
            return Response(
                {"message": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        total = Decimal("0.00")

        for item in cart_items:
            total += item.product.price * item.quantity

        discount = Decimal("0.00")

        if coupon_code:

            try:
                coupon = Coupon.objects.get(
                    code=coupon_code,
                    is_active=True
                )

            except Coupon.DoesNotExist:
                return Response(
                    {"message": "Invalid coupon."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            now = timezone.now()

            if now < coupon.valid_from or now > coupon.valid_to:
                return Response(
                    {"message": "Coupon expired."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if total < coupon.minimum_amount:
                return Response(
                    {
                        "message":
                        f"Minimum order amount is ₹{coupon.minimum_amount}"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            discount = (
                total * Decimal(coupon.discount_percentage)
            ) / Decimal("100")

            if discount > coupon.maximum_discount:
                discount = coupon.maximum_discount

        final_amount = total - discount

        order = Order.objects.create(
            user=request.user,
            total_amount=total,
            discount=discount,
            final_amount=final_amount,
            coupon_code=coupon_code
        )

        for item in cart_items:

            OrderItem.objects.create(
                order=order,
                product=item.product,
                quantity=item.quantity,
                price=item.product.price
            )

        cart_items.delete()

        serializer = OrderSerializer(order)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class OrderListAPIView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(
            user=self.request.user
        ).order_by("-created_at")


class OrderDetailAPIView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(
            user=self.request.user
        )