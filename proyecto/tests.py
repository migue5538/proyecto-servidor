from django.test import TestCase
from django.urls import reverse

from .forms import ActividadForm
from .models import Actividad, perfil
from .views import PLANES_CREADOS


class InicioViewTests(TestCase):
    def test_inicio_renders_template(self):
        response = self.client.get(reverse('inicio'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/inicio.html')


class AuthFormTests(TestCase):
    def test_login_page_renders_login_fields(self):
        response = self.client.get(reverse('login'))

        self.assertContains(response, 'name="usuario"')
        self.assertContains(response, 'name="contrasena"')

    def test_registration_page_renders_profile_and_account_fields(self):
        response = self.client.get(reverse('registro'))

        for field in ('nombre', 'genero', 'anio_nacimiento', 'usuario', 'contrasena'):
            self.assertContains(response, f'name="{field}"')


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

    def test_any_user_can_create_activity(self):
        response = self.client.get(reverse('crear_actividad'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/crear_actividad.html')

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
        self.assertEqual(len(PLANES_CREADOS), 1)

        response = self.client.get(reverse('inicio'))
        self.assertContains(response, 'Concierto')
        self.assertContains(response, 'Centro')
        self.assertContains(response, 'Música en directo')
