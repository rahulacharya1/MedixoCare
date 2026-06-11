from django import forms
from django.contrib.auth.models import User
from hospitals.models import Hospital
from core.security_utils import is_strong_password, PASSWORD_RULE_TEXT

class HospitalForm(forms.ModelForm):
    class Meta:
        model = Hospital
        fields = ['name', 'address', 'phone', 'email']

    def clean_name(self):
        name = self.cleaned_data.get('name').strip()
        qs = Hospital.objects.filter(name__iexact=name)
        if self.instance and self.instance.pk:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise forms.ValidationError("Hospital already exists")
        return name

class HospitalAdminForm(forms.Form):
    full_name = forms.CharField(max_length=150, required=True)
    username = forms.CharField(max_length=150, required=True)
    password = forms.CharField(widget=forms.PasswordInput, required=True)
    email = forms.EmailField(required=False)
    hospital = forms.ModelChoiceField(queryset=Hospital.objects.filter(is_active=True), required=True)

    def clean_password(self):
        password = self.cleaned_data.get('password')
        if not is_strong_password(password):
            raise forms.ValidationError(PASSWORD_RULE_TEXT)
        return password

    def clean_username(self):
        username = self.cleaned_data.get('username').strip()
        if User.objects.filter(username=username).exists():
            raise forms.ValidationError("Username already exists")
        return username

    def clean_email(self):
        email = self.cleaned_data.get('email')
        if email:
            email = email.strip().lower()
            if User.objects.filter(username__iexact=email).exists() or User.objects.filter(email=email).exists():
                raise forms.ValidationError("Email already exists")
        return email

class ResetHospitalAdminPasswordForm(forms.Form):
    new_password = forms.CharField(widget=forms.PasswordInput, required=True)
    confirm_password = forms.CharField(widget=forms.PasswordInput, required=True)

    def clean_new_password(self):
        password = self.cleaned_data.get('new_password')
        if not is_strong_password(password):
            raise forms.ValidationError(PASSWORD_RULE_TEXT)
        return password

    def clean(self):
        cleaned_data = super().clean()
        new_password = cleaned_data.get('new_password')
        confirm_password = cleaned_data.get('confirm_password')
        if new_password and confirm_password and new_password != confirm_password:
            raise forms.ValidationError("Passwords do not match")
        return cleaned_data

class AdminProfileForm(forms.Form):
    full_name = forms.CharField(max_length=150, required=True)
    email = forms.EmailField(required=True)
    current_password = forms.CharField(widget=forms.PasswordInput, required=False)
    new_password = forms.CharField(widget=forms.PasswordInput, required=False)
    confirm_password = forms.CharField(widget=forms.PasswordInput, required=False)

    def __init__(self, *args, user=None, **kwargs):
        self.user = user
        super().__init__(*args, **kwargs)

    def clean(self):
        cleaned_data = super().clean()
        current_password = cleaned_data.get('current_password')
        new_password = cleaned_data.get('new_password')
        confirm_password = cleaned_data.get('confirm_password')

        if current_password or new_password or confirm_password:
            if not current_password:
                self.add_error('current_password', "Current password is required to change password")
            elif self.user and not self.user.check_password(current_password):
                self.add_error('current_password', "Current password is incorrect")

            if not new_password:
                self.add_error('new_password', "New password is required")
            elif not is_strong_password(new_password):
                self.add_error('new_password', PASSWORD_RULE_TEXT)

            if new_password != confirm_password:
                self.add_error('confirm_password', "New password and confirm password do not match")

        return cleaned_data
