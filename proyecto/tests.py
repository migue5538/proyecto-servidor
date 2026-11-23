from datetime import datetime, timezone

from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model

from .forms import ActividadForm
from .models import Actividad, perfil
from .views import PLANES_CREADOS


class InicioViewTests(TestCase):
    def test_inicio_renders_template(self):
        response = self.client.get(reverse('inicio'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/inicio.html')


class ActividadViewTests(TestCase):
    def test_detalle_uses_id_to_find_actividad(self):
        response = self.client.get(reverse('detalle_actividad'), {'id': 1})

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Actividad 1')

    def test_detalle_returns_404_for_unknown_id(self):
        response = self.client.get(reverse('detalle_actividad'), {'id': 999})

        self.assertEqual(response.status_code, 404)


class PerfilModelTests(TestCase):
    def test_str_returns_nombre(self):
        persona = perfil.objects.create(
            nombre='Ana',
            genero='Femenino',
            anio_nacimiento=1990,
        )

        self.assertEqual(str(persona), 'Ana')


class ActividadFormTests(TestCase):
    def test_form_has_required_fields_and_datetime_widget(self):
        form = ActividadForm()

        self.assertEqual(
            list(form.fields),
            ['titulo', 'categoria', 'fecha_hora', 'ubicacion', 'descripcion'],
        )
        self.assertEqual(form.fields['fecha_hora'].widget.input_type, 'datetime-local')


class CrearActividadViewTests(TestCase):
    def setUp(self):
        PLANES_CREADOS.clear()
        self.addCleanup(PLANES_CREADOS.clear)

        self.user = get_user_model().objects.create_user(
            username='usuario',
            password='clave-segura-123',
        )

    def test_requires_authenticated_user(self):
        response = self.client.get(reverse('crear_actividad'))

        self.assertEqual(response.status_code, 302)
        self.assertIn('/accounts/login/', response.url)

        login_response = self.client.get(response.url)
        self.assertEqual(login_response.status_code, 200)
        self.assertTemplateUsed(login_response, 'registration/login.html')

    def test_authenticated_user_can_create_activity(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse('crear_actividad'),
            {
                'titulo': 'Concierto',
                'categoria': Actividad.Categoria.MUSICA,
                'fecha_hora': '2026-12-01T19:30',
                'ubicacion': 'Centro',
                'descripcion': 'Música en directo',
            },
        )

        self.assertRedirects(response, reverse('inicio'))
        actividad = PLANES_CREADOS[0]
        self.assertEqual(actividad.titulo, 'Concierto')
        self.assertEqual(actividad.ubicacion, 'Centro')

    def test_inicio_displays_created_activity(self):
        PLANES_CREADOS.append(Actividad(
            titulo='Taller de cocina',
            categoria=Actividad.Categoria.GASTRONOMIA,
            fecha_hora=datetime(2026, 12, 1, 19, 30, tzinfo=timezone.utc),
            ubicacion='Centro',
            descripcion='Prepara una receta',
        ))

        response = self.client.get(reverse('inicio'))

        self.assertContains(response, 'Taller de cocina')
