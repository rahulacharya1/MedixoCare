from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.utils import timezone
from django.utils.text import slugify
from django.db.models import Q
from django.db import IntegrityError
from django.core.paginator import Paginator
from datetime import datetime

from core.activity import log_activity
from core.notifications import (
    notify_appointment_booked,
    notify_appointment_confirmed,
    notify_appointment_cancelled,
)
from hospitals.utils import get_current_hospital
from hospitals.models import Hospital
from hospitals.views import hospital_admin_required, get_admin_hospital
from doctors.models import Specialist, Doctor
from doctors.forms import AddDoctorForm, EditDoctorForm, AddSpecialistForm
from appointments.models import Appointment
from appointments.forms import RescheduleForm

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

    Appointment = apps.get_model('appointments', 'Appointment')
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

def doctor_profile(request, slug):
    current_hospital = get_current_hospital(request)
    doctor_qs = Doctor.objects.filter(slug=slug)
    if current_hospital:
        doctor_qs = doctor_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
    doctor = get_object_or_404(doctor_qs)
    return render(request, "doctor/doctor_profile.html", {"doctor": doctor})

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

# ================= ADMIN ACTIONS =================

@hospital_admin_required
def view_doctor(request):
    admin_hospital = get_admin_hospital(request)
    hospitals = Hospital.objects.filter(is_active=True).order_by('name')
    if admin_hospital:
        hospitals = hospitals.filter(id=admin_hospital.id)

    doctors_list = Doctor.objects.all().order_by('specialist__name', 'name')
    if admin_hospital:
        doctors_list = doctors_list.filter(hospital=admin_hospital)

    search_query = request.GET.get('search', '')
    hospital_id = request.GET.get('hospital', '')
    
    if search_query:
        doctors_list = doctors_list.filter(name__icontains=search_query)

    if hospital_id and request.user.is_superuser:
        doctors_list = doctors_list.filter(hospital_id=hospital_id)

    paginator = Paginator(doctors_list, 10)
    page_number = request.GET.get('page')
    doctors = paginator.get_page(page_number)

    return render(request, "admin/view_doctor.html", {
        "doctors": doctors,
        "search_query": search_query,
        "hospitals": hospitals,
        "selected_hospital": hospital_id,
        "current_admin_hospital": admin_hospital,
    })

@hospital_admin_required
def add_doctor(request):
    if request.user.is_superuser:
        messages.error(request, "Only hospital administrators can add doctors.")
        return redirect("view_doctor")
    admin_hospital = get_admin_hospital(request)
    hospitals = Hospital.objects.filter(is_active=True).order_by('name')
    specialists = Specialist.objects.all().order_by('name')

    if admin_hospital:
        hospitals = hospitals.filter(id=admin_hospital.id)
        specialists = specialists.filter(hospital=admin_hospital)

    if request.method == "POST":
        form = AddDoctorForm(request.POST, request.FILES)
        if form.is_valid():
            name = form.cleaned_data['name']
            photo = form.cleaned_data['photo']
            qualification = form.cleaned_data['qualification']
            specialist = form.cleaned_data['specialist']
            experience = form.cleaned_data['experience']
            username = form.cleaned_data['username']
            password = form.cleaned_data['password']
            hospital = form.cleaned_data['hospital']
            fees = form.cleaned_data.get('fees')
            availability = form.cleaned_data.get('availability')
            about = form.cleaned_data.get('about')

            if admin_hospital:
                hospital = admin_hospital
            elif not hospital:
                messages.error(request, "Please select hospital")
                return redirect("add_doctor")

            fees_val = fees if fees is not None else 500

            try:
                user = User.objects.create_user(
                    username=username,
                    password=password,
                    first_name=name
                )
                user.is_staff = True
                user.save()

                slug = slugify(name)

                Doctor.objects.create(
                    name=name,
                    hospital=hospital,
                    user=user,
                    slug=slug,
                    image=photo,
                    qualification=qualification,
                    specialist=specialist,
                    experience=experience,
                    fees=fees_val,
                    availability=availability or None,
                    about=about or None
                )
            except IntegrityError:
                messages.error(request, "Unable to add doctor due to duplicate/conflicting data. Please try different details.")
                return redirect("add_doctor")
            except Exception as exc:
                messages.error(request, f"Unable to add doctor: {exc}")
                return redirect("add_doctor")

            log_activity(
                actor=request.user,
                action="doctor_created",
                target_type="doctor",
                target_id=username,
                description=f"Doctor account created for {name}",
                extra_data={"hospital_id": hospital.id, "specialist_id": specialist.id},
            )

            messages.success(request, "Doctor added successfully!")
            return redirect("view_doctor")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect("add_doctor")

    return render(request, "admin/add_doctor.html", {
        "specialists": specialists,
        "hospitals": hospitals,
        "allow_hospital_select": request.user.is_superuser,
        "current_admin_hospital": admin_hospital,
    })

@hospital_admin_required
def delete_doctor(request, pk):
    if request.user.is_superuser:
        messages.error(request, "Only hospital administrators can delete doctors.")
        return redirect("view_doctor")
    doctor = get_object_or_404(Doctor, pk=pk)
    admin_hospital = get_admin_hospital(request)
    if admin_hospital and doctor.hospital_id != admin_hospital.id:
        messages.error(request, "You can delete only your hospital doctors")
        return redirect('view_doctor')
    doctor_name = doctor.name
    doctor_id = doctor.id
    doctor.delete()
    log_activity(
        actor=request.user,
        action="doctor_deleted",
        target_type="doctor",
        target_id=str(doctor_id),
        description=f"Doctor deleted: {doctor_name}",
    )
    messages.success(request, "Doctor deleted successfully!")
    return redirect('view_doctor')

@hospital_admin_required
def edit_doctor(request, pk):
    if request.user.is_superuser:
        messages.error(request, "Only hospital administrators can edit doctors.")
        return redirect("view_doctor")
    doctor = get_object_or_404(Doctor, pk=pk)
    admin_hospital = get_admin_hospital(request)
    if admin_hospital and doctor.hospital_id != admin_hospital.id:
        messages.error(request, "You can edit only your hospital doctors")
        return redirect('view_doctor')
    
    if request.method == 'POST':
        form = EditDoctorForm(request.POST, request.FILES, instance=doctor)
        if form.is_valid():
            doctor_obj = form.save(commit=False)
            if form.cleaned_data.get('image'):
                doctor_obj.image = form.cleaned_data['image']
            doctor_obj.save()
            
            log_activity(
                actor=request.user,
                action="doctor_updated",
                target_type="doctor",
                target_id=str(doctor.id),
                description=f"Doctor updated: {doctor.name}",
                extra_data={"experience": doctor.experience, "fees": doctor.fees},
            )
            messages.success(request, "Doctor updated successfully!")
            return redirect('view_doctor')
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect('edit_doctor', pk=pk)

    specialists = Specialist.objects.all().order_by('name')
    if admin_hospital:
        specialists = specialists.filter(hospital=admin_hospital)
    elif doctor.hospital:
        specialists = specialists.filter(Q(hospital=doctor.hospital) | Q(hospital__isnull=True))

    return render(request, 'admin/edit_doctor.html', {
        'doctor': doctor,
        'specialists': specialists,
    })

@hospital_admin_required
def add_specialist(request):
    if request.user.is_superuser:
        messages.error(request, "Only hospital administrators can add specialists.")
        return redirect("view_specialist")
    admin_hospital = get_admin_hospital(request)
    hospitals = Hospital.objects.filter(is_active=True).order_by('name')
    if admin_hospital:
        hospitals = hospitals.filter(id=admin_hospital.id)

    if request.method == "POST":
        form = AddSpecialistForm(request.POST, request.FILES)
        if form.is_valid():
            specialist = form.save(commit=False)
            if admin_hospital:
                specialist.hospital = admin_hospital
            elif not specialist.hospital:
                messages.error(request, "Please select hospital")
                return redirect("add_specialist")
            specialist.save()

            log_activity(
                actor=request.user,
                action="specialist_created",
                target_type="specialist",
                target_id=specialist.name,
                description=f"Specialist created: {specialist.name}",
                extra_data={"hospital_id": specialist.hospital.id},
            )

            messages.success(request, "Specialist Added Successfully")
            return redirect("view_specialist")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect("add_specialist")

    return render(request, "admin/add_specialist.html", {
        "hospitals": hospitals,
        "allow_hospital_select": request.user.is_superuser,
        "current_admin_hospital": admin_hospital,
    })

@hospital_admin_required
def view_specialist(request):
    admin_hospital = get_admin_hospital(request)
    hospitals = Hospital.objects.filter(is_active=True).order_by('name')
    if admin_hospital:
        hospitals = hospitals.filter(id=admin_hospital.id)

    hospital_id = request.GET.get('hospital', '')

    specialists = Specialist.objects.all().order_by('name')
    if admin_hospital:
        specialists = specialists.filter(hospital=admin_hospital)
    elif hospital_id:
        specialists = specialists.filter(hospital_id=hospital_id)

    return render(request, "admin/view_specialist.html", {
        "specialists": specialists,
        "hospitals": hospitals,
        "selected_hospital": hospital_id,
        "current_admin_hospital": admin_hospital,
    })

@hospital_admin_required
def delete_specialist(request, pk):
    if request.user.is_superuser:
        messages.error(request, "Only hospital administrators can delete specialists.")
        return redirect("view_specialist")
    specialist = get_object_or_404(Specialist, pk=pk)
    admin_hospital = get_admin_hospital(request)
    if admin_hospital and specialist.hospital_id != admin_hospital.id:
        messages.error(request, "You can delete only your hospital specialists")
        return redirect('view_specialist')
    specialist_name = specialist.name
    specialist_id = specialist.id
    specialist.delete()
    log_activity(
        actor=request.user,
        action="specialist_deleted",
        target_type="specialist",
        target_id=str(specialist_id),
        description=f"Specialist deleted: {specialist_name}",
    )
    messages.success(request, "Specialist deleted successfully!")
    return redirect('view_specialist')
