from django import forms
from django.contrib.auth.models import User
from hospitals.models import Hospital
from doctors.models import Specialist, Doctor, DoctorReview
from core.security_utils import is_strong_password, PASSWORD_RULE_TEXT

class AddDoctorForm(forms.Form):
    name = forms.CharField(max_length=100, required=True)
    photo = forms.ImageField(required=False)
    qualification = forms.CharField(max_length=200, required=True)
    specialist = forms.ModelChoiceField(queryset=Specialist.objects.all(), required=True)
    experience = forms.IntegerField(min_value=0, required=True)
    username = forms.CharField(max_length=150, required=True)
    password = forms.CharField(widget=forms.PasswordInput, required=True)
    hospital = forms.ModelChoiceField(queryset=Hospital.objects.filter(is_active=True), required=False)
    fees = forms.IntegerField(min_value=0, required=False, initial=500)
    availability = forms.CharField(max_length=100, required=False)
    about = forms.CharField(widget=forms.Textarea, required=False)

    def clean(self):
        cleaned_data = super().clean()
        password = cleaned_data.get('password')
        username = cleaned_data.get('username')
        specialist = cleaned_data.get('specialist')
        hospital = cleaned_data.get('hospital')

        if password and not is_strong_password(password):
            self.add_error('password', PASSWORD_RULE_TEXT)

        if username and User.objects.filter(username=username).exists():
            self.add_error('username', "Username already exists")

        if specialist and hospital:
            if specialist.hospital_id and specialist.hospital_id != hospital.id:
                raise forms.ValidationError("Selected specialist belongs to another hospital")
        return cleaned_data

class EditDoctorForm(forms.ModelForm):
    image = forms.ImageField(required=False)

    class Meta:
        model = Doctor
        fields = ['name', 'experience', 'qualification', 'specialist', 'fees', 'availability', 'about']

    def clean_experience(self):
        experience = self.cleaned_data.get('experience')
        if experience is not None and experience < 0:
            raise forms.ValidationError("Experience must be a valid non-negative number")
        return experience

    def clean_fees(self):
        fees = self.cleaned_data.get('fees')
        if fees is not None and fees < 0:
            raise forms.ValidationError("Fees must be a valid non-negative number")
        return fees

    def clean(self):
        cleaned_data = super().clean()
        specialist = cleaned_data.get('specialist')
        hospital = self.instance.hospital if self.instance else None
        if specialist and hospital:
            if specialist.hospital_id and specialist.hospital_id != hospital.id:
                raise forms.ValidationError("Selected specialist belongs to another hospital")
        return cleaned_data

class AddSpecialistForm(forms.ModelForm):
    class Meta:
        model = Specialist
        fields = ['name', 'icon', 'hospital']


class DoctorReviewForm(forms.ModelForm):
    class Meta:
        model = DoctorReview
        fields = ['rating', 'review_text']
        widgets = {
            'rating': forms.Select(choices=[(i, f"{i} Star{'s' if i > 1 else ''}") for i in range(1, 6)], attrs={
                'class': 'w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium'
            }),
            'review_text': forms.Textarea(attrs={
                'rows': 4,
                'placeholder': 'Share your experience with this doctor...',
                'class': 'w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium'
            })
        }

