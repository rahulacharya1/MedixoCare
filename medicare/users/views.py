import random
import time as pytime
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.db.models import Q
from django.apps import apps

from core.notifications import send_email_notification
from core.activity import log_activity
from hospitals.utils import get_current_hospital
from users.models import Patient, HospitalAdminProfile
from users.utils import (
    build_unique_username_from_email,
    is_patient_profile_complete,
    is_login_locked,
    register_login_failure,
    clear_login_failures,
)
from users.forms import (
    PatientRegistrationForm,
    OTPVerificationForm,
    LoginForm,
    PatientProfileForm,
    CompleteProfileForm,
)

# --------------------------------------

def register_view(request):
    if request.method == "POST":
        form = PatientRegistrationForm(request.POST)
        if form.is_valid():
            email = form.cleaned_data['email']
            otp = str(random.randint(100000, 999999))
            request.session['otp_email'] = email
            request.session['otp_code'] = otp
            request.session['otp_expiry'] = pytime.time() + 600  # 10 minutes
            request.session['otp_next'] = request.GET.get('next') or request.POST.get('next') or ''

            subject = "Your MedixoCare OTP Code"
            body = f"Hello,\n\nYour login OTP is: {otp}\n\nThis code expires in 10 minutes."
            send_email_notification(subject, body, [email])

            messages.success(request, f"OTP sent to email {email}")
            return redirect('verify_otp')
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect('register')

    return render(request, "auth/register.html", {'next': request.GET.get('next', '')})

# --------------------------------------

def verify_otp_view(request):
    email = request.session.get('otp_email')
    if not email:
        messages.error(request, "Session expired. Please start again.")
        return redirect('register')

    if request.method == "POST":
        form = OTPVerificationForm(request.POST)
        if form.is_valid():
            entered_otp = form.cleaned_data['otp']
            expected_otp = request.session.get('otp_code')
            expiry = request.session.get('otp_expiry', 0)

            if pytime.time() > expiry:
                messages.error(request, "OTP expired. Please try again.")
                return redirect('register')

            if entered_otp == expected_otp:
                user = User.objects.filter(email=email).first()
                is_new_user = False
                Doctor = apps.get_model('doctors', 'Doctor')

                if user and (
                    user.is_superuser
                    or Doctor.objects.filter(user=user).exists()
                    or HospitalAdminProfile.objects.filter(user=user, is_active=True).exists()
                ):
                    messages.error(request, "This account uses staff login. Please sign in with username and password.")
                    return redirect('login')

                if not user:
                    username = build_unique_username_from_email(email)
                    user = User.objects.create_user(
                        username=username,
                        email=email,
                        first_name=email.split("@")[0],
                        is_active=True,
                    )
                    user.set_unusable_password()
                    user.save(update_fields=["password"])
                    is_new_user = True
                elif not user.is_active:
                    user.is_active = True
                    user.save(update_fields=["is_active"])

                current_hospital = get_current_hospital(request)
                patient, _ = Patient.objects.get_or_create(
                    user=user,
                    defaults={
                        "name": user.first_name or user.username,
                        "email": user.email,
                        "hospital": current_hospital,
                    }
                )
                if current_hospital and not patient.hospital:
                    patient.hospital = current_hospital
                    patient.save(update_fields=["hospital"])

                login(request, user, backend='django.contrib.auth.backends.ModelBackend')

                next_url = request.session.get('otp_next', '')
                for key in ['otp_email', 'otp_code', 'otp_expiry', 'otp_next']:
                    if key in request.session:
                        del request.session[key]

                if is_new_user:
                    messages.success(request, "Account created successfully. You are now logged in.")
                else:
                    messages.success(request, "Logged in successfully.")

                if next_url and next_url.startswith('/'):
                    return redirect(next_url)
                return redirect('patient_dashboard')
            else:
                messages.error(request, "Invalid OTP.")
                return redirect('verify_otp')
        else:
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect('verify_otp')

    return render(request, "auth/verify_otp.html", {'email': email})

# --------------------------------------

def complete_registration_view(request):
    messages.info(request, "Email OTP now signs you in directly. Please continue with OTP login.")
    return redirect('register')

# --------------------------------------

def login_view(request):
    if request.method == "POST":
        action = (request.POST.get('action') or '').strip()
        if action == 'otp':
            form = PatientRegistrationForm(request.POST)
            if form.is_valid():
                email = form.cleaned_data['email']
                otp = str(random.randint(100000, 999999))
                request.session['otp_email'] = email
                request.session['otp_code'] = otp
                request.session['otp_expiry'] = pytime.time() + 600
                request.session['otp_next'] = request.POST.get('next') or request.GET.get('next') or ''

                subject = "Your MedixoCare OTP Code"
                body = f"Hello,\n\nYour login OTP is: {otp}\n\nThis code expires in 10 minutes."
                send_email_notification(subject, body, [email])

                messages.success(request, f"OTP sent to email {email}")
                return redirect('verify_otp')
            else:
                for error in form.non_field_errors():
                    messages.error(request, error)
                for field in form:
                    for error in field.errors:
                        messages.error(request, error)
                return redirect('login')

        form = LoginForm(request.POST)
        if form.is_valid():
            username = form.cleaned_data['username']
            password = form.cleaned_data['password']

            if is_login_locked(request, username):
                messages.error(request, "Too many failed login attempts. Try again after 15 minutes.")
                return redirect('login')

            user = authenticate(request, username=username, password=password)

            if user:
                clear_login_failures(request, username)
                login(request, user)

                admin_profile = HospitalAdminProfile.objects.filter(
                    user=user,
                    is_active=True,
                ).select_related('hospital').first()

                Doctor = apps.get_model('doctors', 'Doctor')

                if user.is_superuser:
                    return redirect('admin-dashboard')
                elif admin_profile:
                    request.session["hospital_id"] = admin_profile.hospital_id
                    return redirect('admin-dashboard')
                elif Doctor.objects.filter(user=user).exists():
                    doctor_profile = Doctor.objects.filter(user=user).only('hospital_id').first()
                    if doctor_profile and doctor_profile.hospital_id:
                        request.session["hospital_id"] = doctor_profile.hospital_id
                    return redirect('doctor_dashboard')
                else:
                    return redirect('patient_dashboard')

            register_login_failure(request, username)
            messages.error(request, "Invalid credentials")
            return redirect('login')
        else:
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect('login')

    return render(request, "auth/login.html", {
        "next": request.GET.get("next", ""),
    })

# --------------------------------------

@login_required
def logout_view(request):
    logout(request)
    messages.success(request, "Logged out successfully")
    return redirect('home')

# --------------------------------------

@login_required(login_url='login')
def patient_dashboard(request):
    current_hospital = get_current_hospital(request)
    patient, _ = Patient.objects.get_or_create(
        user=request.user,
        defaults={
            "name": request.user.first_name or request.user.username,
            "email": request.user.email,
            "hospital": current_hospital,
        }
    )
    if current_hospital and not patient.hospital:
        patient.hospital = current_hospital
        patient.save(update_fields=["hospital"])

    Appointment = apps.get_model('appointments', 'Appointment')
    appointments = Appointment.objects.filter(user=request.user).select_related("doctor", "hospital").order_by('-date', '-time')
    if current_hospital:
        appointments = appointments.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True)).order_by('-date', '-time')

    return render(request, "patient/patient_dashboard.html", {
        "patient": patient,
        "appointments": appointments,
        "profile_complete": is_patient_profile_complete(patient),
    })

# --------------------------------------

@login_required(login_url='login')
def patient_profile(request):
    current_hospital = get_current_hospital(request)
    patient, _ = Patient.objects.get_or_create(
        user=request.user,
        defaults={
            "name": request.user.first_name or request.user.username,
            "email": request.user.email,
            "hospital": current_hospital,
        }
    )

    if request.method == "POST":
        form = PatientProfileForm(request.POST, request.FILES, instance=patient)
        if form.is_valid():
            patient_obj = form.save(commit=False)
            full_name = form.cleaned_data.get('full_name')
            email = form.cleaned_data.get('email')

            name_parts = full_name.split(" ", 1)
            request.user.first_name = name_parts[0]
            request.user.last_name = name_parts[1] if len(name_parts) > 1 else ""
            if email:
                request.user.email = email
            request.user.save()

            patient_obj.name = full_name
            patient_obj.hospital = patient_obj.hospital or current_hospital
            patient_obj.save()

            messages.success(request, "Profile updated successfully")
            return redirect("patient_profile")
        else:
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect("patient_profile")

    return render(request, "patient/patient_profile.html", {
        "user": request.user,
        "patient": patient,
    })

# --------------------------------------

@login_required(login_url='login')
def complete_profile_view(request):
    patient, _ = Patient.objects.get_or_create(
        user=request.user,
        defaults={
            "name": request.user.first_name or request.user.username,
            "email": request.user.email,
        }
    )
    
    if request.method == "POST":
        form = CompleteProfileForm(request.POST, instance=patient)
        if form.is_valid():
            form.save()
            messages.success(request, "Profile complete. Welcome to your dashboard!")
            return redirect('patient_dashboard')
        else:
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return render(request, "auth/complete_profile.html", {"patient": patient})
            
    return render(request, "auth/complete_profile.html", {"patient": patient})
