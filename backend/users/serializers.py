import re
from rest_framework import serializers
from django.contrib.auth.models import User
from django.apps import apps
from users.models import Patient, PatientMedicalHistory, HospitalAdminProfile
from users.utils import is_valid_email_address

class PatientRegistrationSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        email = value.strip().lower()
        if not is_valid_email_address(email):
            raise serializers.ValidationError("Please enter a valid email address")

        existing_user = User.objects.filter(email=email).first()
        Doctor = apps.get_model('doctors', 'Doctor')
        if existing_user and (
            existing_user.is_superuser
            or Doctor.objects.filter(user=existing_user).exists()
            or HospitalAdminProfile.objects.filter(user=existing_user, is_active=True).exists()
        ):
            raise serializers.ValidationError("This account uses staff login. Please sign in with username and password.")
        return email

class OTPVerificationSerializer(serializers.Serializer):
    otp = serializers.CharField(max_length=6, min_length=6, required=True)

    def validate_otp(self, value):
        otp = value.strip()
        if not otp.isdigit():
            raise serializers.ValidationError("OTP must be numeric")
        return otp

class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)

class PatientMedicalHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientMedicalHistory
        fields = [
            'id', 'blood_group', 'allergies', 'medical_conditions', 
            'past_surgeries', 'current_medications', 'family_history', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

class PatientProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source='name', required=True)
    medical_history = PatientMedicalHistorySerializer(required=False)

    class Meta:
        model = Patient
        fields = [
            'id', 'email', 'phone', 'address', 'age', 'date_of_birth', 
            'gender', 'profile_pic', 'full_name', 'medical_history'
        ]
        read_only_fields = ['id', 'email']

    def validate_phone(self, value):
        if value:
            phone = value.strip()
            if not re.fullmatch(r"\d{10,15}", phone):
                raise serializers.ValidationError("Phone number should be 10 to 15 digits")
            return phone
        return value

    def validate_age(self, value):
        if value is not None and (value <= 0 or value > 130):
            raise serializers.ValidationError("Please enter a valid age")
        return value

    def update(self, instance, validated_data):
        # Update User first name and last name based on full_name
        full_name = validated_data.pop('name', None)
        if full_name:
            instance.name = full_name
            name_parts = full_name.split(" ", 1)
            instance.user.first_name = name_parts[0]
            instance.user.last_name = name_parts[1] if len(name_parts) > 1 else ""
            instance.user.save()

        # Update medical history if provided
        medical_history_data = validated_data.pop('medical_history', None)
        if medical_history_data:
            history_instance, _ = PatientMedicalHistory.objects.get_or_create(patient=instance)
            for attr, val in medical_history_data.items():
                setattr(history_instance, attr, val)
            history_instance.save()

        return super().update(instance, validated_data)

class CompleteProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = ['phone', 'address', 'age', 'gender']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.required = True

    def validate_phone(self, value):
        if value:
            phone = value.strip()
            if not re.fullmatch(r"\d{10,15}", phone):
                raise serializers.ValidationError("Phone number should be 10 to 15 digits.")
            return phone
        return value

    def validate_age(self, value):
        if value is not None and (value <= 0 or value > 130):
            raise serializers.ValidationError("Please enter a valid age.")
        return value
