from django.urls import path
from .views import (
    CouponListCreateAPIView,
    CouponDetailAPIView,
)

urlpatterns = [
    path("", CouponListCreateAPIView.as_view(), name="coupon-list"),
    path("<int:pk>/", CouponDetailAPIView.as_view(), name="coupon-detail"),
]