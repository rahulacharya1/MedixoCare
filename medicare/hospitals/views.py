from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.contrib.auth import update_session_auth_hash
from django.db import IntegrityError
from django.core.paginator import Paginator

from core.activity import log_activity
from hospitals.models import Hospital
from users.models import HospitalAdminProfile
from hospitals.forms import (
    HospitalForm,
    HospitalAdminForm,
    ResetHospitalAdminPasswordForm,
    AdminProfileForm,
)

# --------------------------------------

def is_hospital_admin_or_superuser(user):
    if not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    return HospitalAdminProfile.objects.filter(user=user, is_active=True).exists()

hospital_admin_required = user_passes_test(is_hospital_admin_or_superuser, login_url='login')

# --------------------------------------

def get_admin_hospital(request):
    if request.user.is_superuser:
        return None
    profile = HospitalAdminProfile.objects.filter(
        user=request.user,
        is_active=True,
    ).select_related('hospital').first()
    return profile.hospital if profile else None

# --------------------------------------

def select_hospital(request, slug):
    hospital = get_object_or_404(Hospital, slug=slug, is_active=True)
    request.session["hospital_id"] = hospital.id
    messages.success(request, f"Hospital switched to {hospital.name}")
    return redirect("home")

# --------------------------------------

@hospital_admin_required
def view_hospital(request):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can manage hospitals")
        return redirect("admin-dashboard")
    hospitals_list = Hospital.objects.all().order_by('name')
    paginator = Paginator(hospitals_list, 10)
    page_number = request.GET.get('page')
    hospitals = paginator.get_page(page_number)
    return render(request, "admin/view_hospital.html", {"hospitals": hospitals})

# --------------------------------------

@hospital_admin_required
def add_hospital(request):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can add hospitals")
        return redirect("admin-dashboard")

    if request.method == "POST":
        form = HospitalForm(request.POST)
        if form.is_valid():
            hospital = form.save()
            log_activity(
                actor=request.user,
                action="hospital_created",
                target_type="hospital",
                target_id=str(hospital.id),
                description=f"Hospital created: {hospital.name}",
            )
            messages.success(request, "Hospital added successfully")
            return redirect("view_hospital")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, f"{field.label}: {error}")
            return redirect("add_hospital")

    return render(request, "admin/add_hospital.html")

# --------------------------------------

@hospital_admin_required
def delete_hospital(request, pk):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can delete hospitals")
        return redirect("admin-dashboard")

    hospital = get_object_or_404(Hospital, pk=pk)
    hospital_name = hospital.name
    hospital_id = hospital.id
    hospital.delete()
    log_activity(
        actor=request.user,
        action="hospital_deleted",
        target_type="hospital",
        target_id=str(hospital_id),
        description=f"Hospital deleted: {hospital_name}",
    )
    messages.success(request, "Hospital deleted successfully")
    return redirect('view_hospital')

# --------------------------------------

@hospital_admin_required
def add_hospital_admin(request):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can create hospital admins")
        return redirect("admin-dashboard")

    hospitals = Hospital.objects.filter(is_active=True).order_by('name')

    if request.method == "POST":
        form = HospitalAdminForm(request.POST)
        if form.is_valid():
            full_name = form.cleaned_data['full_name']
            username = form.cleaned_data['username']
            password = form.cleaned_data['password']
            email = form.cleaned_data['email']
            hospital = form.cleaned_data['hospital']

            user = User.objects.create_user(
                username=username,
                email=email or None,
                password=password,
                first_name=full_name,
            )
            user.is_staff = True
            user.save()

            HospitalAdminProfile.objects.create(user=user, hospital=hospital, is_active=True)
            log_activity(
                actor=request.user,
                action="hospital_admin_created",
                target_type="hospital_admin",
                target_id=username,
                description=f"Hospital admin created for {hospital.name}",
                extra_data={"hospital_id": hospital.id},
            )
            messages.success(request, "Hospital admin created successfully")
            return redirect("view_hospital_admins")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect("add_hospital_admin")

    return render(request, "admin/add_hospital_admin.html", {"hospitals": hospitals})

# --------------------------------------

@hospital_admin_required
def view_hospital_admins(request):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can view hospital admins")
        return redirect("admin-dashboard")

    admins_list = HospitalAdminProfile.objects.select_related('user', 'hospital').order_by('hospital__name', 'user__username')
    paginator = Paginator(admins_list, 10)
    page_number = request.GET.get('page')
    admins = paginator.get_page(page_number)
    return render(request, "admin/view_hospital_admins.html", {"admins": admins})

# --------------------------------------

@hospital_admin_required
def toggle_hospital_admin_status(request, pk):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can manage hospital admins")
        return redirect("admin-dashboard")

    profile = get_object_or_404(HospitalAdminProfile, pk=pk)
    profile.is_active = not profile.is_active
    profile.save(update_fields=['is_active'])

    profile.user.is_active = profile.is_active
    profile.user.save(update_fields=['is_active'])

    status_text = "activated" if profile.is_active else "deactivated"
    log_activity(
        actor=request.user,
        action="hospital_admin_status_changed",
        target_type="hospital_admin",
        target_id=str(profile.id),
        description=f"Hospital admin {status_text}: {profile.user.username}",
        extra_data={"is_active": profile.is_active, "hospital_id": profile.hospital_id},
    )
    messages.success(request, f"Hospital admin {status_text} successfully")
    return redirect("view_hospital_admins")

# --------------------------------------

@hospital_admin_required
def reset_hospital_admin_password(request, pk):
    if not request.user.is_superuser:
        messages.error(request, "Only super admin can reset hospital admin passwords")
        return redirect("admin-dashboard")

    profile = get_object_or_404(HospitalAdminProfile, pk=pk)

    if request.method == "POST":
        form = ResetHospitalAdminPasswordForm(request.POST)
        if form.is_valid():
            new_password = form.cleaned_data['new_password']
            profile.user.set_password(new_password)
            profile.user.save(update_fields=['password'])
            log_activity(
                actor=request.user,
                action="hospital_admin_password_reset",
                target_type="hospital_admin",
                target_id=str(profile.id),
                description=f"Password reset for hospital admin: {profile.user.username}",
              )
            messages.success(request, "Hospital admin password reset successfully")
            return redirect("view_hospital_admins")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect("reset_hospital_admin_password", pk=pk)

    return render(request, "admin/reset_hospital_admin_password.html", {"profile": profile})

# --------------------------------------

@hospital_admin_required
def admin_profile(request):
    admin_hospital = get_admin_hospital(request)

    if request.method == "POST":
        form = AdminProfileForm(request.POST, user=request.user)
        if form.is_valid():
            full_name = form.cleaned_data['full_name']
            email = form.cleaned_data['email']
            new_password = form.cleaned_data.get('new_password')

            request.user.first_name = full_name
            request.user.email = email
            request.user.save()

            password_changed = False
            if new_password:
                request.user.set_password(new_password)
                request.user.save()
                update_session_auth_hash(request, request.user)
                password_changed = True

            log_activity(
                actor=request.user,
                action="admin_profile_updated",
                target_type="user",
                target_id=str(request.user.id),
                description=f"Admin updated profile details{' (password was updated)' if password_changed else ''}",
            )

            messages.success(request, "Profile updated successfully")
            return redirect("admin_profile")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            return redirect("admin_profile")

    return render(request, "admin/admin_profile.html", {
        "admin_hospital": admin_hospital
    })
