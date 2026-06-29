from rest_framework import serializers
from appointments.models import Appointment, MedicalDocument
from doctors.serializers import DoctorSerializer
from hospitals.models import Hospital

class MedicalDocumentSerializer(serializers.ModelSerializer):
    uploaded_by_username = serializers.CharField(source='uploaded_by.username', read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = MedicalDocument
        fields = ['id', 'appointment', 'uploaded_by', 'uploaded_by_username', 'file', 'file_url', 'document_type', 'name', 'created_at']
        read_only_fields = ['id', 'uploaded_by', 'uploaded_by_username', 'file_url', 'created_at']

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        elif obj.file:
            return obj.file.url
        return None

class HospitalMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = ['id', 'name', 'city']

class AppointmentSerializer(serializers.ModelSerializer):
    doctor_detail = DoctorSerializer(source='doctor', read_only=True)
    hospital_detail = HospitalMinimalSerializer(source='hospital', read_only=True)
    documents = MedicalDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = Appointment
        fields = [
            'id', 'user', 'hospital', 'doctor', 'name', 'email', 'phone', 
            'date', 'time', 'message', 'status', 'created_at', 'updated_at',
            'doctor_detail', 'hospital_detail', 'documents'
        ]
        read_only_fields = ['id', 'user', 'hospital', 'status', 'created_at', 'updated_at']
