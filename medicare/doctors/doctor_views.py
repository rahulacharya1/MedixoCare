from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.utils import timezone
from django.db.models import Q, Avg
from django.core.paginator import Paginator

from core.activity import log_activity
from core.notifications import (
    notify_appointment_booked,
    notify_appointment_confirmed,
    notify_appointment_cancelled,
)
from hospitals.utils import get_current_hospital
from hospitals.models import Hospital
from doctors.models import Specialist, Doctor, DoctorReview, DoctorAvailability
from datetime import datetime, time
from doctors.forms import DoctorReviewForm
from appointments.models import Appointment
from appointments.forms import RescheduleForm

# --------------------------------------

@login_required(login_url='login')
def doctor_availability(request):
    doctor = Doctor.objects.filter(user=request.user).first()
    if not doctor:
        messages.error(request, "Doctor profile not found.")
        return redirect('home')

    DAY_CHOICES = (
        (0, "Monday"),
        (1, "Tuesday"),
        (2, "Wednesday"),
        (3, "Thursday"),
        (4, "Friday"),
        (5, "Saturday"),
        (6, "Sunday"),
    )

    if request.method == "POST":
        for day_num, day_name in DAY_CHOICES:
            is_avail = request.POST.get(f"is_available_{day_num}") == "on"
            start_str = request.POST.get(f"start_time_{day_num}", "09:00")
            end_str = request.POST.get(f"end_time_{day_num}", "17:00")

            try:
                start_time = datetime.strptime(start_str, "%H:%M").time()
                end_time = datetime.strptime(end_str, "%H:%M").time()
            except ValueError:
                start_time = time(9, 0)
                end_time = time(17, 0)

            # Update or create weekly availability settings
            DoctorAvailability.objects.update_or_create(
                doctor=doctor,
                day_of_week=day_num,
                defaults={
                    'start_time': start_time,
                    'end_time': end_time,
                    'is_available': is_avail
                }
            )

        messages.success(request, "Availability schedule updated successfully.")
        return redirect('doctor_availability')

    # For GET requests, prepopulate or default to 9 AM - 5 PM
    schedule = {}
    for day_num, day_name in DAY_CHOICES:
        avail = DoctorAvailability.objects.filter(doctor=doctor, day_of_week=day_num).first()
        if avail:
            schedule[day_num] = {
                'day_name': day_name,
                'is_available': avail.is_available,
                'start_time': avail.start_time.strftime("%H:%M"),
                'end_time': avail.end_time.strftime("%H:%M")
            }
        else:
            schedule[day_num] = {
                'day_name': day_name,
                'is_available': day_num != 6,  # Default Sunday as unavailable
                'start_time': "09:00",
                'end_time': "17:00"
            }

    # Generate 30-minute interval choices for start and end times
    time_choices = []
    for h in range(24):
        for m in [0, 30]:
            time_choices.append(f"{h:02d}:{m:02d}")

    return render(request, 'doctor/doctor_availability.html', {
        'doctor': doctor,
        'schedule': schedule.values(),
        'time_choices': time_choices,
    })

# --------------------------------------

@login_required(login_url='login')
def doctor_dashboard(request):
    doctor = Doctor.objects.select_related('hospital', 'specialist').filter(user=request.user).first()
    if not doctor:
        messages.error(request, "Doctor profile not found.")
        return redirect('home')

    if doctor.hospital_id:
        request.session["hospital_id"] = doctor.hospital_id

    appointments_list = Appointment.objects.filter(doctor=doctor).order_by('-date', '-time')

    paginator = Paginator(appointments_list, 10)
    page_number = request.GET.get('page')
    appointments = paginator.get_page(page_number)

    return render(request, 'doctor/doctor_dashboard.html', {
        "doctor": doctor,
        "appointments": appointments
    })

# --------------------------------------

@login_required(login_url='login')
def doctor_update_appointment_status(request, id, status):
    if request.method != "POST":
        return redirect("doctor_dashboard")

    doctor = Doctor.objects.filter(user=request.user).first()
    if not doctor:
        messages.error(request, "Doctor profile not found.")
        return redirect("doctor_dashboard")

    allowed_statuses = {"Confirmed", "Cancelled", "Pending"}
    if status not in allowed_statuses:
        messages.error(request, "Invalid status.")
        return redirect("doctor_dashboard")

    # Use the imported Appointment model directly
    appointment = get_object_or_404(Appointment, id=id, doctor=doctor)
    appointment.status = status
    appointment.save()

    if status == "Confirmed":
        notify_appointment_confirmed(appointment)
    elif status == "Cancelled":
        notify_appointment_cancelled(appointment, cancelled_by="doctor")

    log_activity(
        actor=request.user,
        action="appointment_status_updated",
        target_type="appointment",
        target_id=str(appointment.id),
        description=f"Doctor updated appointment status to {status}",
        extra_data={"status": status, "doctor_id": appointment.doctor_id},
    )

    messages.success(request, f"Appointment marked as {status}.")
    return redirect("doctor_dashboard")

# --------------------------------------

@login_required(login_url='login')
def doctor_reschedule_appointment(request, id):
    doctor = Doctor.objects.filter(user=request.user).first()
    if not doctor:
        messages.error(request, "Doctor profile not found.")
        return redirect('doctor_dashboard')

    appointment = get_object_or_404(Appointment, id=id, doctor=doctor)

    if request.method == "POST":
        form = RescheduleForm(request.POST, instance=appointment, doctor=doctor)
        if form.is_valid():
            appointment = form.save(commit=False)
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
            messages.success(request, "Appointment rescheduled successfully.")
            return redirect('doctor_dashboard')
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect('doctor_dashboard')

    return render(request, "doctor/doctor_reschedule.html", {
        "appointment": appointment,
        "today": timezone.localtime(timezone.now()).date().strftime("%Y-%m-%d")
    })

# --------------------------------------

def doctor_profile(request, slug):
    current_hospital = get_current_hospital(request)
    doctor_qs = Doctor.objects.filter(slug=slug)
    if current_hospital:
        doctor_qs = doctor_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
    doctor = get_object_or_404(doctor_qs)

    reviews = doctor.reviews.select_related('user').all().order_by('-created_at')
    avg_rating = reviews.aggregate(Avg('rating'))['rating__avg']

    can_review = False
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

    if request.method == "POST" and can_review:
        form = DoctorReviewForm(request.POST)
        if form.is_valid():
            review = form.save(commit=False)
            review.doctor = doctor
            review.user = request.user
            review.save()
            messages.success(request, "Review submitted successfully!")
            return redirect('doctor_profile', slug=slug)
    else:
        form = DoctorReviewForm()

    return render(request, "doctor/doctor_profile.html", {
        "doctor": doctor,
        "reviews": reviews,
        "avg_rating": avg_rating,
        "can_review": can_review,
        "form": form,
    })

# --------------------------------------

def specialist_doctors(request, id):
    current_hospital = get_current_hospital(request)
    specialist_qs = Specialist.objects.filter(id=id)
    if current_hospital:
        specialist_qs = specialist_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
    specialist = get_object_or_404(specialist_qs)
    doctors = Doctor.objects.filter(specialist=specialist)
    if current_hospital:
        doctors = doctors.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

    return render(request, "public/specialist_doctors.html", {
        "specialist": specialist,
        "doctors": doctors
    })

# --------------------------------------

def doctor_search_view(request):
    current_hospital = get_current_hospital(request)
    doctors_qs = Doctor.objects.select_related('hospital', 'specialist').all().order_by('name')

    # Scope to current hospital if tenant is set
    if current_hospital:
        doctors_qs = doctors_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

    # Search query
    q = request.GET.get('q', '').strip()
    if q:
        doctors_qs = doctors_qs.filter(
            Q(name__icontains=q) |
            Q(specialist__name__icontains=q) |
            Q(hospital__name__icontains=q)
        )

    # Specialist filter
    spec_id = request.GET.get('specialist', '')
    if spec_id:
        doctors_qs = doctors_qs.filter(specialist_id=spec_id)

    # Hospital filter
    hosp_id = request.GET.get('hospital', '')
    if hosp_id and not current_hospital:
        doctors_qs = doctors_qs.filter(hospital_id=hosp_id)

    # Pagination (10 per page)
    paginator = Paginator(doctors_qs, 10)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)

    # Extra context for filters
    specialists = Specialist.objects.all().order_by('name')
    if current_hospital:
        specialists = specialists.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
    
    hospitals = Hospital.objects.filter(is_active=True).order_by('name')

    return render(request, "public/search.html", {
        "doctors": page_obj,
        "specialists": specialists,
        "hospitals": hospitals,
        "current_hospital": current_hospital,
        "q": q,
        "selected_specialist": spec_id,
        "selected_hospital": hosp_id,
    })
