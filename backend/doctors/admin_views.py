from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from django.db.models import Q
from django.db import IntegrityError
from django.utils.text import slugify

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, BasePermission

from core.activity import log_activity
from hospitals.models import Hospital
from users.models import HospitalAdminProfile
from doctors.models import Specialist, Doctor
from doctors.serializers import DoctorSerializer, SpecialistSerializer

class IsHospitalAdmin(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        return HospitalAdminProfile.objects.filter(user=request.user, is_active=True).exists()

def get_admin_hospital_obj(request):
    if request.user.is_superuser:
        return None
    profile = HospitalAdminProfile.objects.filter(user=request.user, is_active=True).select_related('hospital').first()
    return profile.hospital if profile else None

# --------------------------------------

class AdminDoctorsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def get(self, request):
        admin_hospital = get_admin_hospital_obj(request)
        doctors_list = Doctor.objects.all().order_by('specialist__name', 'name')
        if admin_hospital:
            doctors_list = doctors_list.filter(hospital=admin_hospital)

        search_query = request.GET.get('search', '')
        hospital_id = request.GET.get('hospital', '')
        
        if search_query:
            doctors_list = doctors_list.filter(name__icontains=search_query)

        if hospital_id and request.user.is_superuser:
            doctors_list = doctors_list.filter(hospital_id=hospital_id)

        serializer = DoctorSerializer(doctors_list, many=True)
        
        hospitals_qs = Hospital.objects.filter(is_active=True).order_by('name')
        if admin_hospital:
            hospitals_qs = hospitals_qs.filter(id=admin_hospital.id)
            
        hospitals_data = [{"id": h.id, "name": h.name, "city": h.city} for h in hospitals_qs]

        return Response({
            "doctors": serializer.data,
            "hospitals": hospitals_data,
            "admin_hospital_id": admin_hospital.id if admin_hospital else None
        }, status=status.HTTP_200_OK)

    def post(self, request):
        if request.user.is_superuser:
            return Response({"detail": "Only hospital administrators can add doctors."}, status=status.HTTP_403_FORBIDDEN)
        
        admin_hospital = get_admin_hospital_obj(request)
        if not admin_hospital:
            return Response({"detail": "Hospital administrator profile not found."}, status=status.HTTP_404_NOT_FOUND)

        data = request.data
        name = data.get('name', '').strip()
        qualification = data.get('qualification', '').strip()
        specialist_id = data.get('specialist')
        experience = data.get('experience')
        username = data.get('username', '').strip()
        password = data.get('password', '').strip()
        fees = data.get('fees', 500)
        availability = data.get('availability', '')
        about = data.get('about', '')
        image = request.FILES.get('image')

        if not (name and qualification and specialist_id and experience and username and password):
            return Response({"detail": "Missing required fields"}, status=status.HTTP_400_BAD_REQUEST)

        specialist = get_object_or_404(Specialist, id=specialist_id, hospital=admin_hospital)

        try:
            user = User.objects.create_user(
                username=username,
                password=password,
                first_name=name
            )
            user.is_staff = True
            user.save()

            doctor = Doctor.objects.create(
                user=user,
                name=name,
                hospital=admin_hospital,
                specialist=specialist,
                experience=int(experience),
                qualification=qualification,
                fees=int(fees),
                availability=availability,
                about=about,
                image=image
            )

            log_activity(
                actor=request.user,
                action="add_doctor",
                target_type="doctor",
                target_id=str(doctor.id),
                description=f"Added doctor {name}",
                extra_data={"hospital_id": admin_hospital.id}
            )

            return Response({
                "success": True,
                "message": f"Doctor {name} added successfully.",
                "doctor": DoctorSerializer(doctor).data
            }, status=status.HTTP_201_CREATED)

        except IntegrityError:
            return Response({"detail": "Username is already taken."}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

# --------------------------------------

class AdminDoctorDetailAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def put(self, request, pk):
        admin_hospital = get_admin_hospital_obj(request)
        doctor_qs = Doctor.objects.all()
        if admin_hospital:
            doctor_qs = doctor_qs.filter(hospital=admin_hospital)
        
        doctor = get_object_or_404(doctor_qs, pk=pk)

        data = request.data
        name = data.get('name', '').strip()
        qualification = data.get('qualification', '').strip()
        specialist_id = data.get('specialist')
        experience = data.get('experience')
        fees = data.get('fees', 500)
        availability = data.get('availability', '')
        about = data.get('about', '')
        image = request.FILES.get('image')

        if not (name and qualification and specialist_id and experience):
            return Response({"detail": "Missing required fields"}, status=status.HTTP_400_BAD_REQUEST)

        specialist = get_object_or_404(Specialist, id=specialist_id)
        if admin_hospital and specialist.hospital != admin_hospital:
            return Response({"detail": "Specialist does not belong to this hospital"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            doctor.name = name
            doctor.qualification = qualification
            doctor.specialist = specialist
            doctor.experience = int(experience)
            doctor.fees = int(fees)
            doctor.availability = availability
            doctor.about = about
            if image:
                doctor.image = image
            doctor.save()

            if doctor.user:
                doctor.user.first_name = name
                doctor.user.save()

            log_activity(
                actor=request.user,
                action="edit_doctor",
                target_type="doctor",
                target_id=str(doctor.id),
                description=f"Edited doctor details: {name}",
                extra_data={"doctor_id": doctor.id}
            )

            return Response({
                "success": True,
                "message": "Doctor details updated successfully.",
                "doctor": DoctorSerializer(doctor).data
            }, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        admin_hospital = get_admin_hospital_obj(request)
        doctor_qs = Doctor.objects.all()
        if admin_hospital:
            doctor_qs = doctor_qs.filter(hospital=admin_hospital)
        
        doctor = get_object_or_404(doctor_qs, pk=pk)

        try:
            user = doctor.user
            doctor.delete()
            if user:
                user.delete()

            log_activity(
                actor=request.user,
                action="delete_doctor",
                target_type="doctor",
                target_id=str(pk),
                description=f"Deleted doctor id {pk}"
            )

            return Response({
                "success": True,
                "message": "Doctor profile deleted successfully."
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

# --------------------------------------

class AdminSpecialistsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def get(self, request):
        admin_hospital = get_admin_hospital_obj(request)
        specialist_list = Specialist.objects.all().order_by('name')
        if admin_hospital:
            specialist_list = specialist_list.filter(hospital=admin_hospital)

        serializer = SpecialistSerializer(specialist_list, many=True)
        return Response({
            "specialists": serializer.data
        }, status=status.HTTP_200_OK)

    def post(self, request):
        if request.user.is_superuser:
            return Response({"detail": "Only hospital administrators can manage specialists."}, status=status.HTTP_403_FORBIDDEN)

        admin_hospital = get_admin_hospital_obj(request)
        if not admin_hospital:
            return Response({"detail": "Hospital admin profile not found."}, status=status.HTTP_404_NOT_FOUND)

        name = request.data.get('name', '').strip()
        icon = request.FILES.get('icon')

        if not name:
            return Response({"detail": "Specialist name is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Check unique constraint for name in this hospital
        if Specialist.objects.filter(hospital=admin_hospital, name__iexact=name).exists():
            return Response({"detail": f"Specialist '{name}' already exists in this hospital."}, status=status.HTTP_400_BAD_REQUEST)

        specialist = Specialist.objects.create(
            name=name,
            hospital=admin_hospital,
            icon=icon
        )

        log_activity(
            actor=request.user,
            action="add_specialist",
            target_type="specialist",
            target_id=str(specialist.id),
            description=f"Added specialist {name}",
            extra_data={"hospital_id": admin_hospital.id}
        )

        return Response({
            "success": True,
            "message": "Specialist created successfully.",
            "specialist": SpecialistSerializer(specialist).data
        }, status=status.HTTP_201_CREATED)

# --------------------------------------

class AdminSpecialistDetailAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def delete(self, request, pk):
        admin_hospital = get_admin_hospital_obj(request)
        specialist_qs = Specialist.objects.all()
        if admin_hospital:
            specialist_qs = specialist_qs.filter(hospital=admin_hospital)

        specialist = get_object_or_404(specialist_qs, pk=pk)

        # Check if any doctor is using this specialist
        if Doctor.objects.filter(specialist=specialist).exists():
            return Response({"detail": "Cannot delete this specialist because doctors are associated with it."}, status=status.HTTP_400_BAD_REQUEST)

        specialist.delete()

        log_activity(
            actor=request.user,
            action="delete_specialist",
            target_type="specialist",
            target_id=str(pk),
            description=f"Deleted specialist id {pk}"
        )

        return Response({
            "success": True,
            "message": "Specialist deleted successfully."
        }, status=status.HTTP_200_OK)
