from rest_framework import serializers
from hospitals.models import Hospital
from users.models import HospitalAdminProfile
from django.contrib.auth.models import User

class HospitalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = ['id', 'name', 'slug', 'address', 'phone', 'email', 'is_active']
        read_only_fields = ['id', 'slug']

class UserMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'is_active']

class HospitalAdminProfileSerializer(serializers.ModelSerializer):
    user_detail = UserMinimalSerializer(source='user', read_only=True)
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)

    class Meta:
        model = HospitalAdminProfile
        fields = ['id', 'user', 'user_detail', 'hospital', 'hospital_name', 'is_active']
        read_only_fields = ['id', 'user_detail', 'hospital_name']
