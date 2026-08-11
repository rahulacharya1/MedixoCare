from datetime import datetime, time
from django.shortcuts import get_object_or_404
from django.db.models import Q, Avg
from django.utils import timezone
from django.apps import apps

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from core.activity import log_activity
from core.notifications import (
    notify_appointment_booked,
    notify_appointment_confirmed,
    notify_appointment_cancelled,
)
from hospitals.utils import get_current_hospital
from hospitals.models import Hospital
from doctors.models import Specialist, Doctor, DoctorReview, DoctorAvailability
from doctors.serializers import (
    SpecialistSerializer,
    DoctorSerializer,
    DoctorReviewSerializer,
    DoctorAvailabilitySerializer,
)

class DoctorSearchPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50

# --------------------------------------
# Public APIs
# --------------------------------------

class SpecialistDoctorsAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, id):
        current_hospital = get_current_hospital(request)
        specialist_qs = Specialist.objects.filter(id=id)
        if current_hospital:
            specialist_qs = specialist_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
        specialist = get_object_or_404(specialist_qs)
        
        doctors = Doctor.objects.filter(specialist=specialist)
        if current_hospital:
            doctors = doctors.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

        return Response({
            "specialist": SpecialistSerializer(specialist).data,
            "doctors": DoctorSerializer(doctors, many=True).data
        }, status=status.HTTP_200_OK)

# --------------------------------------

class DoctorSearchAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        current_hospital = get_current_hospital(request)
        doctors_qs = Doctor.objects.select_related('hospital', 'specialist').all().order_by('name')

        if current_hospital:
            doctors_qs = doctors_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

        q = request.GET.get('q', '').strip()
        if q:
            doctors_qs = doctors_qs.filter(
                Q(name__icontains=q) |
                Q(specialist__name__icontains=q) |
                Q(hospital__name__icontains=q)
            )

        spec_id = request.GET.get('specialist', '')
        if spec_id:
            doctors_qs = doctors_qs.filter(specialist_id=spec_id)

        hosp_id = request.GET.get('hospital', '')
        if hosp_id and not current_hospital:
            doctors_qs = doctors_qs.filter(hospital_id=hosp_id)

        paginator = DoctorSearchPagination()
        paginated_doctors = paginator.paginate_queryset(doctors_qs, request)
        serializer = DoctorSerializer(paginated_doctors, many=True)

        specialists = Specialist.objects.all().order_by('name')
        if current_hospital:
            specialists = specialists.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

        hospitals = Hospital.objects.filter(is_active=True).order_by('name')

        return paginator.get_paginated_response({
            "doctors": serializer.data,
            "specialists": SpecialistSerializer(specialists, many=True).data,
            "hospitals": [{"id": h.id, "name": h.name, "city": h.city} for h in hospitals],
            "current_hospital": {"id": current_hospital.id, "name": current_hospital.name} if current_hospital else None
        })

# --------------------------------------

class DoctorProfileAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        current_hospital = get_current_hospital(request)
        doctor_qs = Doctor.objects.filter(slug=slug)
        if current_hospital:
            doctor_qs = doctor_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
        doctor = get_object_or_404(doctor_qs)

        reviews = doctor.reviews.select_related('user').all().order_by('-created_at')
        avg_rating = reviews.aggregate(Avg('rating'))['rating__avg'] or 0.0

        can_review = False
        Appointment = apps.get_model('appointments', 'Appointment')
        if request.user.is_authenticated:
            can_review = Appointment.objects.filter(
                user=request.user,
                doctor=doctor,
                status='Completed'
            ).exists()

            if can_review:
                has_reviewed = DoctorReview.objects.filter(doctor=doctor, user=request.user).exists()
                if has_reviewed:
                    can_review = False

        return Response({
            "doctor": DoctorSerializer(doctor).data,
            "reviews": DoctorReviewSerializer(reviews, many=True).data,
            "avg_rating": avg_rating,
            "can_review": can_review
        }, status=status.HTTP_200_OK)

    def post(self, request, slug):
        if not request.user.is_authenticated:
            return Response({"detail": "Authentication required"}, status=status.HTTP_401_UNAUTHORIZED)

        current_hospital = get_current_hospital(request)
        doctor_qs = Doctor.objects.filter(slug=slug)
        if current_hospital:
            doctor_qs = doctor_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
        doctor = get_object_or_404(doctor_qs)

        Appointment = apps.get_model('appointments', 'Appointment')
        can_review = Appointment.objects.filter(
            user=request.user,
            doctor=doctor,
            status='Completed'
        ).exists()

        if can_review:
            has_reviewed = DoctorReview.objects.filter(doctor=doctor, user=request.user).exists()
            if has_reviewed:
                return Response({"detail": "You have already reviewed this doctor."}, status=status.HTTP_400_BAD_REQUEST)
        else:
            return Response({"detail": "You can only review doctors after completing an appointment with them."}, status=status.HTTP_403_FORBIDDEN)

        rating = request.data.get('rating')
        review_text = request.data.get('review_text', '').strip()

        if not rating or not (1 <= int(rating) <= 5):
            return Response({"detail": "Rating must be between 1 and 5."}, status=status.HTTP_400_BAD_REQUEST)

        review = DoctorReview.objects.create(
            doctor=doctor,
            user=request.user,
            rating=int(rating),
            review_text=review_text
        )

        return Response({
            "success": True,
            "message": "Review submitted successfully!",
            "review": DoctorReviewSerializer(review).data
        }, status=status.HTTP_201_CREATED)

# --------------------------------------
# Doctor Dashboard & Availability
# --------------------------------------

class DoctorDashboardAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        doctor = Doctor.objects.select_related('hospital', 'specialist').filter(user=request.user).first()
        if not doctor:
            return Response({"detail": "Doctor profile not found."}, status=status.HTTP_404_NOT_FOUND)

        if doctor.hospital_id:
            request.session["hospital_id"] = doctor.hospital_id
            request.session.save()

        Appointment = apps.get_model('appointments', 'Appointment')
        appointments_list = Appointment.objects.filter(doctor=doctor).order_by('-date', '-time')

        paginator = DoctorSearchPagination()
        paginated_appointments = paginator.paginate_queryset(appointments_list, request)

        # Import AppointmentSerializer dynamically to prevent circular imports
        from appointments.serializers import AppointmentSerializer
        serializer = AppointmentSerializer(paginated_appointments, many=True)

        return paginator.get_paginated_response({
            "doctor": DoctorSerializer(doctor).data,
            "appointments": serializer.data
        })

# --------------------------------------

class DoctorAvailabilityAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        doctor = Doctor.objects.filter(user=request.user).first()
        if not doctor:
            return Response({"detail": "Doctor profile not found."}, status=status.HTTP_404_NOT_FOUND)

        DAY_CHOICES = (
            (0, "Monday"),
            (1, "Tuesday"),
            (2, "Wednesday"),
            (3, "Thursday"),
            (4, "Friday"),
            (5, "Saturday"),
            (6, "Sunday"),
        )

        schedule = []
        for day_num, day_name in DAY_CHOICES:
            avail = DoctorAvailability.objects.filter(doctor=doctor, day_of_week=day_num).first()
            if avail:
                schedule.append({
                    'day_of_week': day_num,
                    'day_name': day_name,
                    'is_available': avail.is_available,
                    'start_time': avail.start_time.strftime("%H:%M"),
                    'end_time': avail.end_time.strftime("%H:%M")
                })
            else:
                schedule.append({
                    'day_of_week': day_num,
                    'day_name': day_name,
                    'is_available': day_num != 6,  # Default Sunday as unavailable
                    'start_time': "09:00",
                    'end_time': "17:00"
                })

        time_choices = []
        for h in range(24):
            for m in [0, 30]:
                time_choices.append(f"{h:02d}:{m:02d}")

        return Response({
            "schedule": schedule,
            "time_choices": time_choices
        }, status=status.HTTP_200_OK)

    def post(self, request):
        doctor = Doctor.objects.filter(user=request.user).first()
        if not doctor:
            return Response({"detail": "Doctor profile not found."}, status=status.HTTP_404_NOT_FOUND)

        DAY_CHOICES = (
            (0, "Monday"),
            (1, "Tuesday"),
            (2, "Wednesday"),
            (3, "Thursday"),
            (4, "Friday"),
            (5, "Saturday"),
            (6, "Sunday"),
        )

        slots_data = request.data.get('schedule', [])
        # Check list format: [{'day_of_week': 0, 'is_available': True, 'start_time': '09:00', 'end_time': '17:00'}]
        for item in slots_data:
            day_num = item.get('day_of_week')
            is_avail = item.get('is_available', False)
            start_str = item.get('start_time', "09:00")
            end_str = item.get('end_time', "17:00")

            try:
                start_time = datetime.strptime(start_str, "%H:%M").time()
                end_time = datetime.strptime(end_str, "%H:%M").time()
            except ValueError:
                start_time = time(9, 0)
                end_time = time(17, 0)

            DoctorAvailability.objects.update_or_create(
                doctor=doctor,
                day_of_week=day_num,
                defaults={
                    'start_time': start_time,
                    'end_time': end_time,
                    'is_available': is_avail
                }
            )

        return Response({
            "success": True,
            "message": "Availability schedule updated successfully."
        }, status=status.HTTP_200_OK)

# --------------------------------------

class DoctorUpdateAppointmentStatusAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id, status_param):
        doctor = Doctor.objects.filter(user=request.user).first()
        if not doctor:
            return Response({"detail": "Doctor profile not found."}, status=status.HTTP_404_NOT_FOUND)

        allowed_statuses = {"Confirmed", "Cancelled", "Pending", "Completed"}
        if status_param not in allowed_statuses:
            return Response({"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)

        Appointment = apps.get_model('appointments', 'Appointment')
        appointment = get_object_or_404(Appointment, id=id, doctor=doctor)
        appointment.status = status_param
        appointment.save()

        if status_param == "Confirmed":
            notify_appointment_confirmed(appointment)
        elif status_param == "Cancelled":
            notify_appointment_cancelled(appointment, cancelled_by="doctor")

        log_activity(
            actor=request.user,
            action="appointment_status_updated",
            target_type="appointment",
            target_id=str(appointment.id),
            description=f"Doctor updated appointment status to {status_param}",
            extra_data={"status": status_param, "doctor_id": appointment.doctor_id},
        )

        return Response({
            "success": True,
            "message": f"Appointment marked as {status_param}."
        }, status=status.HTTP_200_OK)

# --------------------------------------

class DoctorRescheduleAppointmentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        doctor = Doctor.objects.filter(user=request.user).first()
        if not doctor:
            return Response({"detail": "Doctor profile not found."}, status=status.HTTP_404_NOT_FOUND)

        Appointment = apps.get_model('appointments', 'Appointment')
        appointment = get_object_or_404(Appointment, id=id, doctor=doctor)

        selected_date_str = request.data.get('date')
        selected_time_str = request.data.get('time')

        if not selected_date_str or not selected_time_str:
            return Response({"detail": "Date and Time are required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            selected_date = datetime.strptime(selected_date_str, "%Y-%m-%d").date()
            selected_time = datetime.strptime(selected_time_str, "%H:%M").time()
        except ValueError:
            return Response({"detail": "Invalid date or time format."}, status=status.HTTP_400_BAD_REQUEST)

        # Validate Availability (Custom calendars checks)
        day_num = selected_date.weekday()
        avail = DoctorAvailability.objects.filter(doctor=doctor, day_of_week=day_num).first()
        is_valid_slot = False

        if avail and avail.is_available:
            start_dt = datetime.combine(selected_date, avail.start_time)
            end_dt = datetime.combine(selected_date, avail.end_time)
            temp_dt = start_dt
            while temp_dt < end_dt:
                if temp_dt.time() == selected_time:
                    is_valid_slot = True
                    break
                temp_dt += timedelta(minutes=30)
        elif not avail and day_num != 6:
            # Default Monday-Saturday slots
            if time(9, 0) <= selected_time < time(17, 0) and (selected_time.minute in (0, 30)):
                is_valid_slot = True

        if not is_valid_slot:
            return Response({"detail": "Doctor is not available at the selected date and time."}, status=status.HTTP_400_BAD_REQUEST)

        # Double book check
        is_booked = Appointment.objects.filter(
            doctor=doctor,
            date=selected_date,
            time=selected_time
        ).exclude(id=appointment.id).exclude(status="Cancelled").exists()

        if is_booked:
            return Response({"detail": "This slot is already booked."}, status=status.HTTP_400_BAD_REQUEST)

        # Update appointment details
        appointment.date = selected_date
        appointment.time = selected_time
        appointment.status = "Pending"
        appointment.save(update_fields=["date", "time", "status"])

        notify_appointment_booked(appointment)
        log_activity(
            actor=request.user,
            action="appointment_rescheduled",
            target_type="appointment",
            target_id=str(appointment.id),
            description=f"Doctor rescheduled appointment to {appointment.date} {appointment.time}",
            extra_data={"doctor_id": doctor.id, "new_date": str(appointment.date), "new_time": str(appointment.time)},
        )

        return Response({
            "success": True,
            "message": "Appointment rescheduled successfully."
        }, status=status.HTTP_200_OK)
