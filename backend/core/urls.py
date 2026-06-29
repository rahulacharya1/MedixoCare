from django.urls import path
from core.views import (
    HomeAPIView,
    AboutAPIView,
    ContactAPIView,
    RobotsTxtAPIView,
)

urlpatterns = [
    path('home/', HomeAPIView.as_view(), name='home'),
    path('about/', AboutAPIView.as_view(), name='about'),
    path('contact/', ContactAPIView.as_view(), name='contact'),
    path('robots.txt', RobotsTxtAPIView.as_view(), name='robots_txt'),
]
