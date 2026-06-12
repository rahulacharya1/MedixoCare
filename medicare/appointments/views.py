import json
import razorpay
from io import BytesIO
from datetime import datetime, time, date as date_cls, datetime as dt_cls, timedelta
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.http import JsonResponse, HttpResponse
from django.views.decorators.http import require_POST
from django.utils import timezone
from django.db.models import Q, Count, Sum
from django.conf import settings
from django.urls import reverse
from django.core.paginator import Paginator

from core.activity import log_activity
from core.notifications import (
    notify_appointment_booked,
    notify_appointment_confirmed,
    notify_appointment_cancelled,
)
from core.models import ActivityLog
from hospitals.utils import get_current_hospital
from hospitals.models import Hospital
from hospitals.views import hospital_admin_required, get_admin_hospital

from doctors.models import Doctor, Specialist
from users.models import Patient
from appointments.models import Appointment
from appointments.forms import BookAppointmentForm, EditAppointmentForm
from payments.models import Payment

# Setup razorpay client
client = razorpay.Client(
    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
)

@login_required(login_url='login')
def book_appointment(request, slug):
    current_hospital = get_current_hospital(request)
    doctor_qs = Doctor.objects.filter(slug=slug)
    if current_hospital:
        doctor_qs = doctor_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
    doctor = get_object_or_404(doctor_qs)

    if request.method == "POST":
        try:
            form = BookAppointmentForm(request.POST, doctor=doctor)
            if not form.is_valid():
                errors = []
                for field in form:
                    for error in field.errors:
                        errors.append(error)
                for error in form.non_field_errors():
                    errors.append(error)
                error_msg = errors[0] if errors else "Validation error occurred."
                return JsonResponse({'success': False, 'message': error_msg})

            full_name = form.cleaned_data["name"]
            email = form.cleaned_data["email"]
            phone = form.cleaned_data["phone"]
            selected_date = form.cleaned_data["date"]
            selected_time = form.cleaned_data["time"]
            message = form.cleaned_data.get("message")

            fees = doctor.fees if doctor.fees else 500
            amount_in_paise = int(fees) * 100

            appointment = Appointment.objects.create(
                user=request.user,
                hospital=current_hospital or doctor.hospital,
                doctor=doctor,
                name=full_name,
                email=email,
                phone=phone,
                date=selected_date,
                time=selected_time,
                message=message,
                status="Pending"
            )

            notify_appointment_booked(appointment)

            try:
                order = client.order.create({
                    "amount": amount_in_paise,
                    "currency": "INR",
                    "payment_capture": 1
                })

                return JsonResponse({
                    'success': True,
                    'pay_required': True,
                    'order_id': order['id'],
                    'amount': order['amount'],
                    'razorpay_key': settings.RAZORPAY_KEY_ID,
                    'appointment_id': appointment.id
                })
            except Exception:
                fallback_url = reverse('successful_payment') + f"?doctor_id={doctor.id}&appointment_id={appointment.id}"
                return JsonResponse({
                    'success': True,
                    'pay_required': False,
                    'appointment_id': appointment.id,
                    'redirect_url': fallback_url,
                    'message': 'Appointment booked. Payment gateway unavailable, so appointment is kept pending.'
                })

        except Exception as e:
            return JsonResponse({'success': False, 'message': f'Server Error: {str(e)}'})

    patient = Patient.objects.filter(user=request.user).first()
    return render(request, "patient/book_appointment.html", {
        "doctor": doctor,
        "patient": patient,
    })

@login_required(login_url='login')
def edit_appointment(request, id):
    appointment = get_object_or_404(Appointment, id=id, user=request.user)

    if request.method == "POST":
        form = EditAppointmentForm(request.POST, instance=appointment)
        if form.is_valid():
            appointment = form.save(commit=False)
            appointment.status = "Pending"
            appointment.save()
            messages.success(request, "Appointment updated successfully. Please make the payment to confirm your booking.")
            return redirect('my_appointments')
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect('my_appointments')

    return render(request, "patient/edit_appointment.html", {"appointment": appointment})

@login_required(login_url='login')
def get_booked_slots(request):
    doctor_id = request.GET.get("doctor_id")
    date_str = request.GET.get("date")
    current_appointment_id = request.GET.get("appointment_id")

    if not doctor_id or not date_str:
        return JsonResponse({"success": False, "booked_slots": []})

    try:
        selected_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return JsonResponse({"success": False, "booked_slots": []})

    booked_qs = Appointment.objects.filter(
        doctor_id=doctor_id,
        date=selected_date
    ).exclude(status="Cancelled")

    if current_appointment_id:
        booked_qs = booked_qs.exclude(id=current_appointment_id)

    booked_slots = [a.time.strftime("%H:%M") for a in booked_qs]
    return JsonResponse({"success": True, "booked_slots": booked_slots})

@login_required(login_url='login')
@require_POST
def cancel_appointment(request, id):
    appointment = get_object_or_404(Appointment, id=id, user=request.user)

    if appointment.status in ("Cancelled", "Completed"):
        messages.warning(request, "This appointment cannot be cancelled.")
        return redirect('my_appointments')

    appointment.status = "Cancelled"
    appointment.save(update_fields=['status'])
    notify_appointment_cancelled(appointment, cancelled_by="patient")
    log_activity(
        actor=request.user,
        action="appointment_cancelled",
        target_type="appointment",
        target_id=str(appointment.id),
        description="Patient cancelled appointment",
        extra_data={"doctor_id": appointment.doctor_id},
    )
    messages.success(request, "Appointment cancelled successfully")
    return redirect('my_appointments')

@login_required(login_url='login')
def my_appointments(request):
    current_hospital = get_current_hospital(request)
    appointments_list = Appointment.objects.filter(
        user=request.user
    ).order_by('-date', '-time')
    if current_hospital:
        appointments_list = appointments_list.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True)).order_by('-date', '-time')
    
    paginator = Paginator(appointments_list, 10)
    page_number = request.GET.get('page')
    appointments = paginator.get_page(page_number)
    return render(request, "patient/my_appointments.html", {
        "appointments": appointments
    })

@login_required(login_url='login')
def download_appointment_slip(request, id):
    appointment = get_object_or_404(Appointment.objects.select_related("doctor", "hospital"), id=id, user=request.user)
    
    payment = Payment.objects.filter(appointment=appointment, status='success').order_by("-created_at").first()
    amount = payment.amount if payment else (appointment.doctor.fees or 500)

    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    pdf.setFillColor(colors.HexColor("#f3f7fc"))
    pdf.rect(0, 0, width, height, fill=1, stroke=0)

    card_x = 28
    card_y = 34
    card_w = width - 56
    card_h = height - 68

    pdf.setFillColor(colors.white)
    pdf.roundRect(card_x, card_y, card_w, card_h, 14, fill=1, stroke=0)

    header_h = 92
    pdf.setFillColor(colors.HexColor("#165a9a"))
    pdf.roundRect(card_x, height - card_y - header_h, card_w, header_h, 14, fill=1, stroke=0)

    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 26)
    pdf.drawString(card_x + 18, height - card_y - 35, "MEDIXOCARE")
    pdf.setFont("Helvetica", 11)
    pdf.drawString(card_x + 18, height - card_y - 52, "Compassionate Care, Trusted Excellence")

    generated_text = timezone.localtime(timezone.now()).strftime("%d %b %Y, %I:%M %p")
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawRightString(card_x + card_w - 16, height - card_y - 30, "SLIP GENERATED")
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawRightString(card_x + card_w - 16, height - card_y - 48, generated_text)

    y = height - card_y - header_h - 34
    pdf.setFillColor(colors.HexColor("#1c2f47"))
    pdf.setFont("Helvetica-Bold", 24)
    pdf.drawCentredString(card_x + card_w / 2, y, "APPOINTMENT SLIP")

    y -= 42
    summary_h = 66
    summary_w = card_w - 28
    summary_x = card_x + 14
    pdf.setFillColor(colors.HexColor("#eef3f9"))
    pdf.roundRect(summary_x, y - summary_h, summary_w, summary_h, 8, fill=1, stroke=0)

    for i in range(1, 4):
        x = summary_x + (summary_w / 4) * i
        pdf.setStrokeColor(colors.HexColor("#d5dfec"))
        pdf.line(x, y - summary_h + 8, x, y - 8)

    status = (appointment.status or "Pending").strip()
    status_color = {
        "Pending": colors.HexColor("#f59e0b"),
        "Confirmed": colors.HexColor("#0ea5a8"),
        "Completed": colors.HexColor("#188a52"),
        "Cancelled": colors.HexColor("#dc2626"),
    }.get(status, colors.HexColor("#64748b"))

    blocks = [
        ("APPOINTMENT ID", str(appointment.id)),
        ("STATUS", status),
        ("DATE", appointment.date.strftime("%d %b %Y")),
        ("TIME", appointment.time.strftime("%I:%M %p")),
    ]

    for idx, (k, v) in enumerate(blocks):
        bx = summary_x + (summary_w / 4) * idx + (summary_w / 8)
        pdf.setFillColor(colors.HexColor("#35547a"))
        pdf.setFont("Helvetica-Bold", 10)
        pdf.drawCentredString(bx, y - 20, k)

        if k == "STATUS":
            pill_w = max(58, len(v) * 6.2 + 16)
            pill_x = bx - (pill_w / 2)
            pill_y = y - 46
            pdf.setFillColor(status_color)
            pdf.roundRect(pill_x, pill_y, pill_w, 18, 9, fill=1, stroke=0)
            pdf.setFillColor(colors.white)
            pdf.setFont("Helvetica-Bold", 10)
            pdf.drawCentredString(bx, pill_y + 5, v)
        else:
            pdf.setFillColor(colors.HexColor("#1c2f47"))
            pdf.setFont("Helvetica-Bold", 14)
            pdf.drawCentredString(bx, y - 43, v)

    y -= (summary_h + 20)
    card_h2 = 132
    gap = 12
    col_w = (summary_w - gap) / 2

    def draw_detail_card(x, top_y, title, rows):
        pdf.setFillColor(colors.white)
        pdf.roundRect(x, top_y - card_h2, col_w, card_h2, 8, fill=1, stroke=0)
        pdf.setStrokeColor(colors.HexColor("#d8e2ef"))
        pdf.roundRect(x, top_y - card_h2, col_w, card_h2, 8, fill=0, stroke=1)
        pdf.setFillColor(colors.HexColor("#165a9a"))
        pdf.roundRect(x, top_y - 28, col_w, 28, 8, fill=1, stroke=0)
        pdf.rect(x, top_y - 28, col_w, 14, fill=1, stroke=0)
        pdf.setFillColor(colors.white)
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(x + 10, top_y - 18, title)

        ry = top_y - 45
        for label, value in rows:
            pdf.setFont("Helvetica", 10)
            pdf.setFillColor(colors.HexColor("#6b7c93"))
            pdf.drawString(x + 10, ry, label)
            pdf.setFillColor(colors.HexColor("#1f3551"))
            pdf.setFont("Helvetica-Bold", 10)
            pdf.drawRightString(x + col_w - 10, ry, value[:38])
            ry -= 24

    draw_detail_card(
        summary_x,
        y,
        "PATIENT DETAILS",
        [
            ("Name", appointment.name or "N/A"),
            ("Phone", appointment.phone or "N/A"),
            ("Email", appointment.email or "N/A"),
        ],
    )

    draw_detail_card(
        summary_x + col_w + gap,
        y,
        "DOCTOR & HOSPITAL DETAILS",
        [
            ("Doctor", f"Dr. {appointment.doctor.name}" if appointment.doctor else "N/A"),
            ("Specialist", appointment.doctor.specialist.name if appointment.doctor and appointment.doctor.specialist else "N/A"),
            ("Hospital", appointment.hospital.name if appointment.hospital else "N/A"),
        ],
    )

    y -= (card_h2 + 16)
    pay_h = 95
    pdf.setFillColor(colors.HexColor("#eaf7ef"))
    pdf.roundRect(summary_x, y - pay_h, summary_w, pay_h, 8, fill=1, stroke=0)
    pdf.setStrokeColor(colors.HexColor("#c9e8d3"))
    pdf.roundRect(summary_x, y - pay_h, summary_w, pay_h, 8, fill=0, stroke=1)

    pdf.setFillColor(colors.HexColor("#1d7a48"))
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(summary_x + 10, y - 18, "PAYMENT DETAILS")

    inner_x = summary_x + 10
    inner_y = y - 80
    inner_w = summary_w - 20
    inner_h = 48
    pdf.setFillColor(colors.white)
    pdf.roundRect(inner_x, inner_y, inner_w, inner_h, 6, fill=1, stroke=0)
    pdf.setStrokeColor(colors.HexColor("#d7ecdf"))
    pdf.roundRect(inner_x, inner_y, inner_w, inner_h, 6, fill=0, stroke=1)

    for i in range(1, 3):
        x = inner_x + (inner_w / 3) * i
        pdf.setStrokeColor(colors.HexColor("#e4efe8"))
        pdf.line(x, inner_y + 8, x, inner_y + inner_h - 8)

    pay_cells = [
        ("Payment ID", payment.payment_id if payment else "N/A"),
        ("Order ID", payment.order_id if payment else "N/A"),
        ("Amount", f"INR {amount}"),
    ]
    for idx, (k, v) in enumerate(pay_cells):
        cx = inner_x + (inner_w / 3) * idx + 8
        pdf.setFont("Helvetica-Bold", 8)
        pdf.setFillColor(colors.HexColor("#6a7e74"))
        pdf.drawString(cx, inner_y + inner_h - 14, k.upper())
        pdf.setFont("Helvetica-Bold", 11)
        pdf.setFillColor(colors.HexColor("#1f3a2d"))
        pdf.drawString(cx, inner_y + 13, str(v)[:30])

    footer_y = card_y + 16
    pdf.setFillColor(colors.HexColor("#165a9a"))
    pdf.roundRect(summary_x, footer_y, summary_w, 24, 6, fill=1, stroke=0)
    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawCentredString(summary_x + summary_w / 2, footer_y + 8, "Please carry this slip to the hospital. For any queries, contact support.")

    pdf.showPage()
    pdf.save()
    buffer.seek(0)

    response = HttpResponse(buffer.getvalue(), content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="appointment-slip-{appointment.id}.pdf"'
    return response

# ================= ADMIN AND METRIC DASHBOARDS =================

@hospital_admin_required
def dashboard(request):
    today = timezone.localtime(timezone.now()).date()
    admin_hospital = get_admin_hospital(request)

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

    context = {
        "hospital_count": Hospital.objects.count() if request.user.is_superuser else (1 if admin_hospital else 0),
        "doctor_count": doctor_qs.count(),
        "patient_count": patient_qs.count(),
        "appointment_count": appointment_qs.count(),
        "today_count": appointment_qs.filter(date=today).count(),
        "recent_appointments": appointment_qs.order_by('-id')[:5],
        "recent_activity_logs": recent_activity_logs,
        "today_date": today,
        "current_admin_hospital": admin_hospital,
        "monthly_labels": json.dumps(monthly_labels),
        "monthly_counts": json.dumps(monthly_counts),
        "daily_labels": json.dumps(daily_labels),
        "daily_counts": json.dumps(daily_counts),
        "doctor_labels": json.dumps(doctor_labels),
        "doctor_patient_counts": json.dumps(doctor_patient_counts),
        "super_dashboard": super_dashboard,
    }
    return render(request, "admin/dashboard.html", context)

@hospital_admin_required
def view_appointment(request):
    appointments_list = Appointment.objects.all().order_by('-date', 'time')
    admin_hospital = get_admin_hospital(request)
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

    paginator = Paginator(appointments_list, 10)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)

    return render(request, "admin/view_appointment.html", {
        "appointments": page_obj,
        "search_query": search_query,
        "date_filter": date_filter,
        "status_filter": status_filter
    })

@hospital_admin_required
def view_patient(request):
    today = timezone.localtime(timezone.now()).date()
    admin_hospital = get_admin_hospital(request)

    today_patients = Appointment.objects.filter(date=today).order_by('time')
    all_patients_list = Appointment.objects.all().order_by('-date')

    if admin_hospital:
        today_patients = today_patients.filter(hospital=admin_hospital)
        all_patients_list = all_patients_list.filter(hospital=admin_hospital)

    paginator = Paginator(all_patients_list, 10)
    page_number = request.GET.get('page')
    all_patients = paginator.get_page(page_number)

    context = {
        "today_patients": today_patients,
        "all_patients": all_patients,
        "today_date": today,
    }

    try:
        return render(request, "admin/view_patient.html", context)
    except:
        return render(request, "admin/manage_patients.html", context)
