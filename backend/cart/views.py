from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Cart
from .serializers import CartSerializer


class CartListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data["quantity"]

        cart_item = Cart.objects.filter(
            user=self.request.user,
            product=product
        ).first()

        if cart_item:
            cart_item.quantity += quantity
            cart_item.save()

            # Tell DRF which object to serialize
            serializer.instance = cart_item

        else:
            serializer.save(user=self.request.user)


class CartDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user)