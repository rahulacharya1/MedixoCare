import json
from datetime import date as date_cls, datetime as dt_cls, timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from django.db.models import Q, Count, Sum
from django.apps import apps
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from core.models import ActivityLog
from hospitals.models import Hospital
from doctors.admin_views import IsHospitalAdmin, get_admin_hospital_obj
from doctors.models import Doctor
from users.models import Patient, HospitalAdminProfile
from appointments.models import Appointment
from appointments.serializers import AppointmentSerializer

# --------------------------------------

class AdminDashboardAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def get(self, request):
        today = timezone.localtime(timezone.now()).date()
        admin_hospital = get_admin_hospital_obj(request)

        def _normalize_date(value):
            if isinstance(value, date_cls):
                return value
            if isinstance(value, dt_cls):
                return value.date()
            if isinstance(value, str):
                try:
                    return date_cls.fromisoformat(value)
                except ValueError:
                    return None
            return None

        doctor_qs = Doctor.objects.all()
        patient_qs = Patient.objects.all()
        appointment_qs = Appointment.objects.all()

        if admin_hospital:
            doctor_qs = doctor_qs.filter(hospital=admin_hospital)
            patient_qs = patient_qs.filter(hospital=admin_hospital)
            appointment_qs = appointment_qs.filter(hospital=admin_hospital)

        monthly_map = {}
        for raw_date in appointment_qs.values_list('date', flat=True):
            parsed_date = _normalize_date(raw_date)
            if not parsed_date:
                continue
            month_key = parsed_date.replace(day=1)
            monthly_map[month_key] = monthly_map.get(month_key, 0) + 1

        monthly_labels = [month.strftime('%b %Y') for month in sorted(monthly_map.keys())]
        monthly_counts = [monthly_map[month] for month in sorted(monthly_map.keys())]

        trend_start = today - timedelta(days=13)
        daily_map = {}
        for raw_date in appointment_qs.values_list('date', flat=True):
            parsed_date = _normalize_date(raw_date)
            if not parsed_date or parsed_date < trend_start or parsed_date > today:
                continue
            daily_map[parsed_date] = daily_map.get(parsed_date, 0) + 1
        daily_labels = []
        daily_counts = []
        for i in range(14):
            current_day = trend_start + timedelta(days=i)
            daily_labels.append(current_day.strftime('%d %b'))
            daily_counts.append(daily_map.get(current_day, 0))

        doctor_patient_summary = (
            appointment_qs
            .values('doctor__name')
            .annotate(patient_count=Count('email', distinct=True))
            .order_by('-patient_count', 'doctor__name')[:10]
        )
        doctor_labels = [item['doctor__name'] for item in doctor_patient_summary]
        doctor_patient_counts = [item['patient_count'] for item in doctor_patient_summary]

        super_dashboard = None
        if request.user.is_superuser:
            hospitals_overview = (
                Hospital.objects.filter(is_active=True)
                .annotate(
                    doctor_total=Count('doctors', distinct=True),
                    patient_total=Count('patients', distinct=True),
                    appointment_total=Count('appointments', distinct=True),
                    active_admin_total=Count('admin_profiles', filter=Q(admin_profiles__is_active=True), distinct=True),
                )
                .order_by('name')
            )

            Payment = apps.get_model('payments', 'Payment')
            revenue_rows = (
                Payment.objects.filter(status='success', appointment__hospital__isnull=False)
                .values('appointment__hospital')
                .annotate(total_revenue=Sum('amount'))
            )
            revenue_map = {item['appointment__hospital']: item['total_revenue'] or 0 for item in revenue_rows}

            overview_rows = []
            for hospital in hospitals_overview:
                overview_rows.append({
                    'name': hospital.name,
                    'doctor_total': hospital.doctor_total,
                    'patient_total': hospital.patient_total,
                    'appointment_total': hospital.appointment_total,
                    'active_admin_total': hospital.active_admin_total,
                    'revenue_total': revenue_map.get(hospital.id, 0),
                })

            total_revenue = sum(row['revenue_total'] for row in overview_rows)
            total_hospitals = len(overview_rows)
            total_usage = sum(row['appointment_total'] for row in overview_rows)
            avg_usage_per_hospital = round((total_usage / total_hospitals), 2) if total_hospitals else 0
            top_hospital = max(overview_rows, key=lambda row: row['appointment_total']) if overview_rows else None

            last_30_days = timezone.now() - timedelta(days=30)
            active_users_total = User.objects.filter(is_active=True).count()
            active_users_30d = User.objects.filter(is_active=True, last_login__gte=last_30_days).count()

            super_dashboard = {
                'overview_rows': overview_rows,
                'total_revenue': total_revenue,
                'total_usage': total_usage,
                'avg_usage_per_hospital': avg_usage_per_hospital,
                'top_hospital_name': top_hospital['name'] if top_hospital else '-',
                'top_hospital_usage': top_hospital['appointment_total'] if top_hospital else 0,
                'active_users_total': active_users_total,
                'active_users_30d': active_users_30d,
                'active_hospital_admins': HospitalAdminProfile.objects.filter(is_active=True, user__is_active=True).count(),
                'active_doctors': Doctor.objects.filter(user__is_active=True).count(),
                'active_patients': Patient.objects.filter(user__is_active=True).count(),
            }

        if request.user.is_superuser:
            recent_activity_logs = ActivityLog.objects.all().order_by('-id')[:10]
        else:
            recent_activity_logs = ActivityLog.objects.filter(
                Q(actor__doctor__hospital=admin_hospital) | 
                Q(actor__patient__hospital=admin_hospital) |
                Q(actor__hospital_admin_profile__hospital=admin_hospital) |
                Q(actor=request.user)
            ).distinct().order_by('-id')[:10]

        recent_activity_data = []
        for log in recent_activity_logs:
            recent_activity_data.append({
                "id": log.id,
                "actor": log.actor.username,
                "action": log.action,
                "target_type": log.target_type,
                "target_id": log.target_id,
                "description": log.description,
                "created_at": log.created_at
            })

        recent_appointments = appointment_qs.order_by('-id')[:5]

        return Response({
            "hospital_count": Hospital.objects.count() if request.user.is_superuser else (1 if admin_hospital else 0),
            "doctor_count": doctor_qs.count(),
            "patient_count": patient_qs.count(),
            "appointment_count": appointment_qs.count(),
            "today_count": appointment_qs.filter(date=today).count(),
            "recent_appointments": AppointmentSerializer(recent_appointments, many=True).data,
            "recent_activity_logs": recent_activity_data,
            "today_date": today,
            "admin_hospital": {"id": admin_hospital.id, "name": admin_hospital.name} if admin_hospital else None,
            "monthly_labels": monthly_labels,
            "monthly_counts": monthly_counts,
            "daily_labels": daily_labels,
            "daily_counts": daily_counts,
            "doctor_labels": doctor_labels,
            "doctor_patient_counts": doctor_patient_counts,
            "super_dashboard": super_dashboard
        }, status=status.HTTP_200_OK)

# --------------------------------------

class AdminViewAppointmentsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def get(self, request):
        appointments_list = Appointment.objects.all().order_by('-date', 'time')
        admin_hospital = get_admin_hospital_obj(request)
        if admin_hospital:
            appointments_list = appointments_list.filter(hospital=admin_hospital)

        status_filter = request.GET.get('status_filter', 'active')
        if status_filter == 'cancelled':
            appointments_list = appointments_list.filter(status='Cancelled')
        elif status_filter == 'all':
            pass
        else:
            appointments_list = appointments_list.exclude(status='Cancelled')

        search_query = request.GET.get('search', '')
        if search_query:
            appointments_list = appointments_list.filter(
                Q(name__icontains=search_query) | 
                Q(doctor__name__icontains=search_query)
            )

        date_filter = request.GET.get('date_filter', '')
        if date_filter:
            appointments_list = appointments_list.filter(date=date_filter)

        from appointments.patient_views import AppointmentPagination
        paginator = AppointmentPagination()
        paginated_appointments = paginator.paginate_queryset(appointments_list, request)
        serializer = AppointmentSerializer(paginated_appointments, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

# --------------------------------------

class AdminViewPatientsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsHospitalAdmin]

    def get(self, request):
        today = timezone.localtime(timezone.now()).date()
        admin_hospital = get_admin_hospital_obj(request)

        today_patients = Appointment.objects.filter(date=today).order_by('time')
        all_patients_list = Appointment.objects.all().order_by('-date')

        if admin_hospital:
            today_patients = today_patients.filter(hospital=admin_hospital)
            all_patients_list = all_patients_list.filter(hospital=admin_hospital)

        from appointments.patient_views import AppointmentPagination
        paginator = AppointmentPagination()
        paginated_all_patients = paginator.paginate_queryset(all_patients_list, request)
        
        all_patients_serialized = AppointmentSerializer(paginated_all_patients, many=True, context={'request': request})
        today_patients_serialized = AppointmentSerializer(today_patients, many=True, context={'request': request})

        return paginator.get_paginated_response({
            "today_patients": today_patients_serialized.data,
            "all_patients": all_patients_serialized.data,
            "today_date": today,
        })
