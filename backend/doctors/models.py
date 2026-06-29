from django.db import models
from django.contrib.auth.models import User
from django.utils.text import slugify

class Specialist(models.Model):
    hospital = models.ForeignKey('hospitals.Hospital', on_delete=models.SET_NULL, null=True, blank=True, related_name='specialists')
    name = models.CharField(max_length=100)
    icon = models.ImageField(upload_to='specialist/', blank=True, null=True)

    def __str__(self):
        return self.name

class Doctor(models.Model):
    name = models.CharField(max_length=100)
    hospital = models.ForeignKey('hospitals.Hospital', on_delete=models.SET_NULL, null=True, blank=True, related_name='doctors')
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    specialist = models.ForeignKey(Specialist, on_delete=models.PROTECT)
    experience = models.IntegerField()
    qualification = models.CharField(max_length=200)
    fees = models.IntegerField(null=True, blank=True)
    availability = models.CharField(max_length=100, null=True, blank=True)
    about = models.TextField(null=True, blank=True)
    image = models.ImageField(upload_to="doctors/")
    slug = models.SlugField(unique=True, null=True, blank=True)

    def save(self, *args, **kwargs):
        base_slug = slugify(self.name) if self.name else "doctor"
        slug_candidate = base_slug
        count = 1

        while Doctor.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
            slug_candidate = f"{base_slug}-{count}"
            count += 1

        self.slug = slug_candidate
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

class DoctorReview(models.Model):
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    rating = models.PositiveIntegerField(choices=[(i, i) for i in range(1, 6)])
    review_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ('doctor', 'user')

    def __str__(self):
        return f"{self.user.username}'s {self.rating}-star review for Dr. {self.doctor.name}"

# --------------------------------------

class DoctorAvailability(models.Model):
    DAY_CHOICES = (
        (0, "Monday"),
        (1, "Tuesday"),
        (2, "Wednesday"),
        (3, "Thursday"),
        (4, "Friday"),
        (5, "Saturday"),
        (6, "Sunday"),
    )

    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='availabilities')
    day_of_week = models.IntegerField(choices=DAY_CHOICES)
    start_time = models.TimeField(default="09:00")
    end_time = models.TimeField(default="17:00")
    is_available = models.BooleanField(default=True)

    class Meta:
        unique_together = ('doctor', 'day_of_week')
        ordering = ['day_of_week']

    def __str__(self):
        day_name = dict(self.DAY_CHOICES).get(self.day_of_week, str(self.day_of_week))
        status = "Available" if self.is_available else "Unavailable"
        return f"{self.doctor.name} - {day_name} ({self.start_time.strftime('%H:%M')} - {self.end_time.strftime('%H:%M')}): {status}"

