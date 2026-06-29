from rest_framework import serializers
from django.db.models import Avg
from doctors.models import Specialist, Doctor, DoctorReview, DoctorAvailability
from hospitals.models import Hospital

class SpecialistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Specialist
        fields = ['id', 'name', 'icon']

class HospitalMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = ['id', 'name', 'city']

class DoctorReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = DoctorReview
        fields = ['id', 'rating', 'review_text', 'created_at', 'username']
        read_only_fields = ['id', 'created_at', 'username']

class DoctorAvailabilitySerializer(serializers.ModelSerializer):
    day_name = serializers.SerializerMethodField()

    class Meta:
        model = DoctorAvailability
        fields = ['id', 'day_of_week', 'day_name', 'start_time', 'end_time', 'is_available']

    def get_day_name(self, obj):
        return dict(DoctorAvailability.DAY_CHOICES).get(obj.day_of_week, '')

class DoctorSerializer(serializers.ModelSerializer):
    hospital_detail = HospitalMinimalSerializer(source='hospital', read_only=True)
    specialist_detail = SpecialistSerializer(source='specialist', read_only=True)
    average_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()

    class Meta:
        model = Doctor
        fields = [
            'id', 'name', 'experience', 'qualification', 'fees', 
            'availability', 'about', 'image', 'slug', 'hospital_detail', 
            'specialist_detail', 'average_rating', 'reviews_count'
        ]

    def get_average_rating(self, obj):
        return obj.reviews.aggregate(Avg('rating'))['rating__avg'] or 0.0

    def get_reviews_count(self, obj):
        return obj.reviews.count()
