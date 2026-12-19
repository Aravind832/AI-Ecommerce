
from django.urls import path

from .views import (
    CheckoutAPIView,
    VerifyPaymentAPIView,
    OrderListAPIView,
    OrderDetailAPIView,
)

urlpatterns = [
    # Create order and Razorpay payment order
    path("checkout/", CheckoutAPIView.as_view(), name="checkout"),

    # Verify Razorpay payment
    path(
        "verify-payment/",
        VerifyPaymentAPIView.as_view(),
        name="verify-payment",
    ),

    # Order history
    path("", OrderListAPIView.as_view(), name="order-list"),

    # Order details
    path("<int:pk>/", OrderDetailAPIView.as_view(), name="order-detail"),
]
