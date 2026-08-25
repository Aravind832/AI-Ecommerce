from rest_framework import serializers
from .models import Coupon


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = "__all__"

    def validate_discount_percentage(self, value):
        if value < 1 or value > 100:
            raise serializers.ValidationError(
                "Discount must be between 1 and 100."
            )
        return value

    def validate(self, data):
        if data["valid_from"] >= data["valid_to"]:
            raise serializers.ValidationError(
                "valid_to must be greater than valid_from."
            )
        return data