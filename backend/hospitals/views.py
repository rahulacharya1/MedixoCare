from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from django.db import IntegrityError

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, BasePermission, AllowAny

from core.activity import log_activity
from hospitals.models import Hospital
from hospitals.serializers import HospitalSerializer, HospitalAdminProfileSerializer
from users.models import HospitalAdminProfile

class IsSuperUser(BasePermission):
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.is_superuser

# --------------------------------------

class SelectHospitalAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        hospital = get_object_or_404(Hospital, slug=slug, is_active=True)
        # Store in session
        request.session["hospital_id"] = hospital.id
        request.session.save()
        
        return Response({
            "success": True,
            "message": f"Hospital {hospital.name} selected successfully",
            "hospital": HospitalSerializer(hospital).data
        }, status=status.HTTP_200_OK)

# --------------------------------------

class AdminHospitalAPIView(APIView):
    permission_classes = [IsAuthenticated, IsSuperUser]

    def get(self, request):
        hospitals = Hospital.objects.all().order_by('name')
        serializer = HospitalSerializer(hospitals, many=True)
        return Response({
            "hospitals": serializer.data
        }, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = HospitalSerializer(data=request.data)
        if serializer.is_valid():
            hospital = serializer.save()
            log_activity(
                actor=request.user,
                action="add_hospital",
                target_type="hospital",
                target_id=str(hospital.id),
                description=f"Superadmin added hospital {hospital.name}"
            )
            return Response({
                "success": True,
                "message": "Hospital created successfully.",
                "hospital": serializer.data
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# --------------------------------------

class AdminHospitalDetailAPIView(APIView):
    permission_classes = [IsAuthenticated, IsSuperUser]

    def put(self, request, pk):
        hospital = get_object_or_404(Hospital, pk=pk)
        serializer = HospitalSerializer(hospital, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            log_activity(
                actor=request.user,
                action="edit_hospital",
                target_type="hospital",
                target_id=str(hospital.id),
                description=f"Superadmin updated hospital {hospital.name}"
            )
            return Response({
                "success": True,
                "message": "Hospital updated successfully.",
                "hospital": serializer.data
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        hospital = get_object_or_404(Hospital, pk=pk)
        name = hospital.name
        
        # Safe deletion: Check if there are associated patients or doctors
        if hospital.doctors.exists() or hospital.patients.exists():
            return Response({"detail": "Cannot delete hospital because it has associated doctors or patients."}, status=status.HTTP_400_BAD_REQUEST)
            
        hospital.delete()
        log_activity(
            actor=request.user,
            action="delete_hospital",
            target_type="hospital",
            target_id=str(pk),
            description=f"Superadmin deleted hospital {name}"
        )
        return Response({
            "success": True,
            "message": "Hospital deleted successfully."
        }, status=status.HTTP_200_OK)

# --------------------------------------

class AdminHospitalAdminsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsSuperUser]

    def get(self, request):
        profiles = HospitalAdminProfile.objects.select_related('user', 'hospital').all().order_by('hospital__name', 'user__username')
        serializer = HospitalAdminProfileSerializer(profiles, many=True)
        
        hospitals = Hospital.objects.filter(is_active=True).order_by('name')
        
        return Response({
            "admins": serializer.data,
            "hospitals": [{"id": h.id, "name": h.name} for h in hospitals]
        }, status=status.HTTP_200_OK)

    def post(self, request):
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '').strip()
        email = request.data.get('email', '').strip()
        hospital_id = request.data.get('hospital_id')

        if not (username and password and email and hospital_id):
            return Response({"detail": "Username, password, email, and hospital are required."}, status=status.HTTP_400_BAD_REQUEST)

        hospital = get_object_or_404(Hospital, id=hospital_id)

        try:
            user = User.objects.create_user(
                username=username,
                password=password,
                email=email,
                first_name="Admin"
            )
            user.is_staff = True
            user.save()

            profile = HospitalAdminProfile.objects.create(
                user=user,
                hospital=hospital,
                is_active=True
            )

            log_activity(
                actor=request.user,
                action="add_hospital_admin",
                target_type="hospital_admin",
                target_id=str(profile.id),
                description=f"Superadmin added hospital admin {username} for {hospital.name}"
            )

            return Response({
                "success": True,
                "message": f"Admin user {username} created successfully.",
                "admin": HospitalAdminProfileSerializer(profile).data
            }, status=status.HTTP_201_CREATED)

        except IntegrityError:
            return Response({"detail": "Username is already taken."}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

# --------------------------------------

class AdminHospitalAdminToggleAPIView(APIView):
    permission_classes = [IsAuthenticated, IsSuperUser]

    def post(self, request, pk):
        profile = get_object_or_404(HospitalAdminProfile, pk=pk)
        profile.is_active = not profile.is_active
        profile.save()

        # Update User active status too
        if profile.user:
            profile.user.is_active = profile.is_active
            profile.user.save()

        status_str = "activated" if profile.is_active else "deactivated"
        log_activity(
            actor=request.user,
            action="toggle_hospital_admin_status",
            target_type="hospital_admin",
            target_id=str(pk),
            description=f"Superadmin {status_str} admin {profile.user.username}"
        )

        return Response({
            "success": True,
            "message": f"Hospital admin status toggled to {status_str}.",
            "is_active": profile.is_active
        }, status=status.HTTP_200_OK)

# --------------------------------------

class AdminHospitalAdminResetPasswordAPIView(APIView):
    permission_classes = [IsAuthenticated, IsSuperUser]

    def post(self, request, pk):
        profile = get_object_or_404(HospitalAdminProfile, pk=pk)
        password = request.data.get('password', '').strip()

        if not password:
            return Response({"detail": "Password is required."}, status=status.HTTP_400_BAD_REQUEST)

        if len(password) < 6:
            return Response({"detail": "Password must be at least 6 characters long."}, status=status.HTTP_400_BAD_REQUEST)

        if profile.user:
            profile.user.set_password(password)
            profile.user.save()

            log_activity(
                actor=request.user,
                action="reset_hospital_admin_password",
                target_type="hospital_admin",
                target_id=str(pk),
                description=f"Superadmin reset password for {profile.user.username}"
            )

            return Response({
                "success": True,
                "message": f"Password reset successfully for {profile.user.username}."
            }, status=status.HTTP_200_OK)
        return Response({"detail": "User associated with profile not found."}, status=status.HTTP_404_NOT_FOUND)

# --------------------------------------

class AdminProfileAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        admin_profile = HospitalAdminProfile.objects.filter(user=request.user, is_active=True).select_related('hospital').first()
        
        is_hosp_admin = admin_profile is not None
        is_superuser = request.user.is_superuser

        if not (is_hosp_admin or is_superuser):
            return Response({"detail": "Access denied."}, status=status.HTTP_403_FORBIDDEN)

        data = {
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "first_name": request.user.first_name,
            "last_name": request.user.last_name,
            "is_superuser": is_superuser,
            "is_hospital_admin": is_hosp_admin,
        }
        if admin_profile:
            data["hospital"] = {
                "id": admin_profile.hospital.id,
                "name": admin_profile.hospital.name,
                "city": admin_profile.hospital.city if hasattr(admin_profile.hospital, 'city') else None
            }
        return Response(data, status=status.HTTP_200_OK)

    def put(self, request):
        # Update admin user name / password
        user = request.user
        first_name = request.data.get('first_name', '').strip()
        last_name = request.data.get('last_name', '').strip()
        email = request.data.get('email', '').strip()
        password = request.data.get('password', '').strip()

        if first_name:
            user.first_name = first_name
        if last_name:
            user.last_name = last_name
        if email:
            user.email = email
        if password:
            if len(password) < 6:
                return Response({"detail": "Password must be at least 6 characters long."}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(password)
        user.save()

        log_activity(
            actor=request.user,
            action="update_admin_profile",
            target_type="admin",
            target_id=str(user.id),
            description="Admin updated their profile details"
        )

        return Response({
            "success": True,
            "message": "Profile updated successfully."
        }, status=status.HTTP_200_OK)

# --------------------------------------

import re
from django.utils import timezone
from datetime import timedelta
from rest_framework.authtoken.models import Token
from hospitals.utils import get_current_hospital

class CheckSubdomainAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        subdomain = request.GET.get('subdomain', '').strip()
        cleaned_subdomain = re.sub(r'[^a-z0-9]', '', subdomain.lower())

        if not cleaned_subdomain:
            return Response({
                "available": False,
                "subdomain": "",
                "message": "Subdomain cannot be empty."
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(cleaned_subdomain) < 3:
            return Response({
                "available": False,
                "subdomain": cleaned_subdomain,
                "message": "Subdomain must be at least 3 characters long."
            }, status=status.HTTP_400_BAD_REQUEST)

        exists = Hospital.objects.filter(subdomain=cleaned_subdomain).exists()
        return Response({
            "available": not exists,
            "subdomain": cleaned_subdomain,
            "message": "Subdomain is available!" if not exists else "Subdomain is already taken."
        }, status=status.HTTP_200_OK)

# --------------------------------------

class RegisterHospitalAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        name = request.data.get('name', '').strip()
        subdomain = request.data.get('subdomain', '').strip()
        email = request.data.get('email', '').strip()
        phone = request.data.get('phone', '').strip()
        address = request.data.get('address', '').strip()
        admin_username = request.data.get('admin_username', '').strip()
        admin_password = request.data.get('admin_password', '').strip()
        admin_email = request.data.get('admin_email', '').strip() or email
        admin_name = request.data.get('admin_name', '').strip() or admin_username

        if not (name and admin_username and admin_password):
            return Response({"detail": "Hospital name, admin username, and password are required."}, status=status.HTTP_400_BAD_REQUEST)

        cleaned_subdomain = re.sub(r'[^a-z0-9]', '', (subdomain or name).lower())
        if not cleaned_subdomain:
            cleaned_subdomain = "hospital"

        if Hospital.objects.filter(subdomain=cleaned_subdomain).exists():
            return Response({"detail": f"Subdomain '{cleaned_subdomain}' is already taken. Please choose another."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=admin_username).exists():
            return Response({"detail": f"Username '{admin_username}' is already taken."}, status=status.HTTP_400_BAD_REQUEST)

        today = timezone.now().date()
        trial_end = today + timedelta(days=14)

        try:
            hospital = Hospital.objects.create(
                name=name,
                subdomain=cleaned_subdomain,
                email=email,
                phone=phone,
                address=address,
                trial_start_date=today,
                trial_end_date=trial_end,
                subscription_status='TRIAL',
                is_active=True
            )

            admin_user = User.objects.create_user(
                username=admin_username,
                password=admin_password,
                email=admin_email,
                first_name=admin_name
            )
            admin_user.is_staff = True
            admin_user.save()

            profile = HospitalAdminProfile.objects.create(
                user=admin_user,
                hospital=hospital,
                is_active=True
            )

            token, _ = Token.objects.get_or_create(user=admin_user)
            request.session["hospital_id"] = hospital.id
            request.session.save()

            log_activity(
                actor=admin_user,
                action="register_hospital",
                target_type="hospital",
                target_id=str(hospital.id),
                description=f"Self-registered hospital {hospital.name} with 14-day free trial"
            )

            return Response({
                "success": True,
                "message": f"Hospital '{hospital.name}' registered successfully with 14-Day Free Trial!",
                "token": token.key,
                "role": "HOSPITAL_ADMIN",
                "hospital": HospitalSerializer(hospital).data,
                "user": {
                    "id": admin_user.id,
                    "username": admin_user.username,
                    "email": admin_user.email
                }
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

# --------------------------------------

class ExtendTrialAPIView(APIView):
    permission_classes = [IsAuthenticated, IsSuperUser]

    def post(self, request, pk):
        hospital = get_object_or_404(Hospital, pk=pk)
        try:
            days = int(request.data.get('days', 14))
        except (ValueError, TypeError):
            days = 14

        if days not in [7, 14, 30]:
            days = 14

        today = timezone.now().date()
        base_date = hospital.trial_end_date if (hospital.trial_end_date and hospital.trial_end_date >= today) else today
        new_trial_end = base_date + timedelta(days=days)

        hospital.trial_end_date = new_trial_end
        if hospital.subscription_status in ['TRIAL', 'EXPIRED']:
            hospital.subscription_status = 'TRIAL'
        hospital.save()

        log_activity(
            actor=request.user,
            action="extend_trial",
            target_type="hospital",
            target_id=str(hospital.id),
            description=f"Superadmin extended trial for {hospital.name} by +{days} days"
        )

        return Response({
            "success": True,
            "message": f"Added +{days} trial days for {hospital.name}.",
            "hospital": HospitalSerializer(hospital).data
        }, status=status.HTTP_200_OK)

# --------------------------------------

class CurrentHospitalAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        hospital = get_current_hospital(request)
        if not hospital:
            return Response({"hospital": None}, status=status.HTTP_200_OK)
        return Response({
            "success": True,
            "hospital": HospitalSerializer(hospital).data
        }, status=status.HTTP_200_OK)

