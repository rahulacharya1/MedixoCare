from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # Django built-in admin
    path('superadmin/', admin.site.urls),

    # App URL modules
    path('', include('core.urls')),
    path('', include('users.urls')),
    path('', include('hospitals.urls')),
    path('', include('doctors.urls')),
    path('', include('appointments.urls')),
    path('', include('payments.urls')),

] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
