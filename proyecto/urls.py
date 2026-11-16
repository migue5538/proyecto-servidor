from django.urls import path
from . import views

urlpatterns = [
    path('', views.inicio, name='inicio'),
    path('actividad', views.detalle_actividad, name='detalle_actividad'),
]