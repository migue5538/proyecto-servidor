from django.contrib import admin
from .models import perfil

# Sector: conexión básica del perfil con el panel de administración.
admin.site.register(perfil)
