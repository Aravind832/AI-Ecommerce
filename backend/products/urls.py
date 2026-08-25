from django.urls import path
from .views import (
    ProductListCreateAPIView,
    ProductDetailAPIView,
    ReviewListCreateAPIView,
    ReviewDetailAPIView,
)

urlpatterns = [
    path("", ProductListCreateAPIView.as_view(), name="product-list"),
    path("<int:pk>/", ProductDetailAPIView.as_view(), name="product-detail"),

    path(
        "<int:product_id>/reviews/",
        ReviewListCreateAPIView.as_view(),
        name="review-list-create"
    ),

    path(
        "reviews/<int:pk>/",
        ReviewDetailAPIView.as_view(),
        name="review-detail"
    ),
]