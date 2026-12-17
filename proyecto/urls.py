from django.urls import path

from . import views

urlpatterns = [
    path('', views.inicio, name='inicio'),
    path('categorias/', views.categorias, name='categorias'),
    path('login/', views.login, name='login'),
    path('registro/', views.registro, name='registro'),
    path('logout/', views.logout, name='logout'),
    path('perfil/', views.perfil, name='perfil'),
    path('usuario/<str:nombre_usuario>/', views.perfil_publico, name='perfil_publico'),
    path('zona-privada/', views.perfil, name='zona_privada'),
    path('actividad/<int:pk>/favorito/', views.alternar_favorito, name='alternar_favorito'),
    path('actividad', views.detalle_actividad, name='detalle_actividad'),
    path('plan/<int:id_plan>/', views.detalle_plan, name='detalle_plan'),
    path('actividad/nueva/', views.crear_actividad, name='crear_actividad'),
]