from django.urls import path
from payments.views import (
    payment,
    successful_payment,
    payment_webhook,
)

urlpatterns = [
    path('payment/<int:id>/', payment, name='payment'),
    path('payment/success/', successful_payment, name='successful_payment'),
    path('payment/webhook/', payment_webhook, name='payment_webhook'),
]
