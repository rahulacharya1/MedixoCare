import re
from django import forms
from django.contrib.auth.models import User
from django.apps import apps
from users.models import Patient, HospitalAdminProfile
from users.utils import is_valid_email_address

class PatientRegistrationForm(forms.Form):
    email = forms.EmailField(required=True)

    def clean_email(self):
        email = self.cleaned_data.get('email').strip().lower()
        if not is_valid_email_address(email):
            raise forms.ValidationError("Please enter a valid email address")

        existing_user = User.objects.filter(email=email).first()
        Doctor = apps.get_model('doctors', 'Doctor')
        if existing_user and (
            existing_user.is_superuser
            or Doctor.objects.filter(user=existing_user).exists()
            or HospitalAdminProfile.objects.filter(user=existing_user, is_active=True).exists()
        ):
            raise forms.ValidationError("This account uses staff login. Please sign in with username and password.")
        return email

class OTPVerificationForm(forms.Form):
    otp = forms.CharField(max_length=6, min_length=6, required=True)

    def clean_otp(self):
        otp = self.cleaned_data.get('otp').strip()
        if not otp.isdigit():
            raise forms.ValidationError("OTP must be numeric")
        return otp

class LoginForm(forms.Form):
    username = forms.CharField(required=True)
    password = forms.CharField(widget=forms.PasswordInput, required=True)

class PatientProfileForm(forms.ModelForm):
    full_name = forms.CharField(max_length=100, required=True)

    class Meta:
        model = Patient
        fields = ['email', 'phone', 'address', 'age', 'date_of_birth', 'gender', 'profile_pic']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk:
            self.fields['full_name'].initial = self.instance.name

    def clean_phone(self):
        phone = self.cleaned_data.get('phone')
        if phone:
            phone = phone.strip()
            if not re.fullmatch(r"\d{10,15}", phone):
                raise forms.ValidationError("Phone number should be 10 to 15 digits")
        return phone

    def clean_age(self):
        age = self.cleaned_data.get('age')
        if age is not None and (age <= 0 or age > 130):
            raise forms.ValidationError("Please enter a valid age")
        return age

class CompleteProfileForm(forms.ModelForm):
    class Meta:
        model = Patient
        fields = ['phone', 'address', 'age', 'gender']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Make all fields in CompleteProfileForm required
        for field_name in self.fields:
            self.fields[field_name].required = True

    def clean_phone(self):
        phone = self.cleaned_data.get('phone')
        if phone:
            phone = phone.strip()
            if not re.fullmatch(r"\d{10,15}", phone):
                raise forms.ValidationError("Phone number should be 10 to 15 digits.")
        return phone

    def clean_age(self):
        age = self.cleaned_data.get('age')
        if age is not None and (age <= 0 or age > 130):
            raise forms.ValidationError("Please enter a valid age.")
        return age
