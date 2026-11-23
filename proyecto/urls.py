from django.urls import include, path
from . import views

urlpatterns = [
    path('', views.inicio, name='inicio'),
    path('actividad', views.detalle_actividad, name='detalle_actividad'),
    path('actividad/nueva/', views.crear_actividad, name='crear_actividad'),
    path('accounts/', include('django.contrib.auth.urls')),
]