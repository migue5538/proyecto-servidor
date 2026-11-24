from django.urls import path
from . import views

urlpatterns = [
    path('', views.inicio, name='inicio'),
    path('login/', views.login, name='login'),
    path('registro/', views.registro, name='registro'),
    path('actividad', views.detalle_actividad, name='detalle_actividad'),
    path('actividad/nueva/', views.crear_actividad, name='crear_actividad'),
]