
from decimal import Decimal
import logging

import razorpay

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from coupons.models import Coupon
from cart.models import Cart
from .models import Order, OrderItem
from .serializers import OrderSerializer


logger = logging.getLogger(__name__)


def get_razorpay_client():
    key_id = getattr(settings, "RAZORPAY_KEY_ID", "")
    key_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")

    if not key_id or not key_secret:
        raise ValueError("Razorpay API credentials are missing.")

    return razorpay.Client(
        auth=(key_id, key_secret)
    )


class CheckoutAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        coupon_code = request.data.get("coupon_code")

        cart_items = list(
            Cart.objects.filter(
                user=request.user
            ).select_related("product")
        )

        if not cart_items:
            return Response(
                {"message": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        total = Decimal("0.00")

        for item in cart_items:
            total += item.product.price * item.quantity

        discount = Decimal("0.00")

        # Coupon validation
        if coupon_code:
            try:
                coupon = Coupon.objects.get(
                    code=coupon_code,
                    is_active=True,
                )

            except Coupon.DoesNotExist:
                return Response(
                    {"message": "Invalid coupon."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            now = timezone.now()

            if now < coupon.valid_from or now > coupon.valid_to:
                return Response(
                    {"message": "Coupon expired."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if total < coupon.minimum_amount:
                return Response(
                    {
                        "message": (
                            f"Minimum order amount is ₹{coupon.minimum_amount}"
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            discount = (
                total * Decimal(str(coupon.discount_percentage))
            ) / Decimal("100")

            if discount > coupon.maximum_discount:
                discount = coupon.maximum_discount

        final_amount = total - discount

        if final_amount <= 0:
            return Response(
                {"message": "Invalid payment amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Convert rupees into paise
        amount_in_paise = int(final_amount * 100)

        # Create pending order
        with transaction.atomic():

            order = Order.objects.create(
                user=request.user,
                total_amount=total,
                discount=discount,
                final_amount=final_amount,
                coupon_code=coupon_code or "",
                payment_status="Pending",
                payment_method="Razorpay",
            )

            for item in cart_items:
                OrderItem.objects.create(
                    order=order,
                    product=item.product,
                    quantity=item.quantity,
                    price=item.product.price,
                )

        # Create Razorpay payment order
        try:
            client = get_razorpay_client()

            razorpay_order = client.order.create(
                data={
                    "amount": amount_in_paise,
                    "currency": "INR",
                    "receipt": f"order_{order.id}",
                    "notes": {
                        "order_id": str(order.id),
                        "user_id": str(request.user.id),
                    },
                }
            )

            order.razorpay_order_id = razorpay_order["id"]

            order.save(
                update_fields=["razorpay_order_id"]
            )

            return Response(
                {
                    "message": "Payment order created successfully.",
                    "order_id": order.id,
                    "razorpay_key_id": settings.RAZORPAY_KEY_ID,
                    "razorpay_order_id": razorpay_order["id"],
                    "amount": amount_in_paise,
                    "currency": "INR",
                    "order": OrderSerializer(order).data,
                },
                status=status.HTTP_201_CREATED,
            )

        except Exception as error:

            # Print actual error in Django terminal
            logger.exception(
                "RAZORPAY ORDER CREATION FAILED. Order ID: %s",
                order.id,
            )

            print(
                "\n========== RAZORPAY ERROR =========="
            )
            print("Error type:", type(error).__name__)
            print("Error details:", str(error))
            print("Order ID:", order.id)
            print(
                "====================================\n"
            )

            return Response(
                {
                    "message": (
                        "Unable to create Razorpay payment order."
                    ),
                    "order_id": order.id,
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )


class VerifyPaymentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):

        order_id = request.data.get("order_id")
        razorpay_order_id = request.data.get("razorpay_order_id")
        razorpay_payment_id = request.data.get("razorpay_payment_id")
        razorpay_signature = request.data.get("razorpay_signature")

        if not all([
            order_id,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        ]):
            return Response(
                {
                    "message": (
                        "Payment verification details are incomplete."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = get_object_or_404(
            Order,
            id=order_id,
            user=request.user,
        )

        if order.payment_status == "Paid":
            return Response(
                {
                    "message": "This order is already paid.",
                    "order": OrderSerializer(order).data,
                },
                status=status.HTTP_200_OK,
            )

        if (
            not order.razorpay_order_id
            or order.razorpay_order_id != razorpay_order_id
        ):
            return Response(
                {
                    "message": "Invalid Razorpay order ID."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Verify Razorpay signature
        try:
            client = get_razorpay_client()

            client.utility.verify_payment_signature(
                {
                    "razorpay_order_id": razorpay_order_id,
                    "razorpay_payment_id": razorpay_payment_id,
                    "razorpay_signature": razorpay_signature,
                }
            )

        except Exception:
            logger.exception(
                "RAZORPAY PAYMENT VERIFICATION FAILED. Order ID: %s",
                order.id,
            )

            return Response(
                {
                    "message": (
                        "Payment signature verification failed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Mark order as paid and clear purchased cart rows
        with transaction.atomic():

            order.payment_status = "Paid"
            order.payment_method = "Razorpay"
            order.razorpay_payment_id = razorpay_payment_id

            order.save(
                update_fields=[
                    "payment_status",
                    "payment_method",
                    "razorpay_payment_id",
                ]
            )

            for item in order.items.all():

                Cart.objects.filter(
                    user=request.user,
                    product_id=item.product_id,
                    quantity=item.quantity,
                ).delete()

        return Response(
            {
                "message": (
                    "Payment successful. Your order is confirmed."
                ),
                "order": OrderSerializer(order).data,
            },
            status=status.HTTP_200_OK,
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
