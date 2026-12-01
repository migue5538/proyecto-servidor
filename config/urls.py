from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    # Sector: rutas globales del proyecto Django.
    path('admin/', admin.site.urls),
    path('', include('proyecto.urls')),
]
