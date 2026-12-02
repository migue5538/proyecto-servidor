from django.test import TestCase
from django.urls import reverse

from .forms import ActividadForm
from .models import Actividad, perfil


class InicioViewTests(TestCase):
    # Sector: pruebas de la página principal.
    def test_inicio_renders_template(self):
        response = self.client.get(reverse('inicio'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/inicio.html')

    # Sector: verifica el saludo y los enlaces públicos de creación.
    def test_inicio_includes_registered_user_greeting_and_create_links(self):
        response = self.client.get(reverse('inicio'))

        self.assertContains(response, 'data-user-greeting')
        self.assertContains(response, 'data-home-page')
        self.assertContains(response, 'data-create-activity', count=2)
        self.assertContains(response, 'data-guest-greeting')
        self.assertContains(response, 'data-home-stats')
        self.assertContains(response, 'Planes publicados')
        self.assertContains(response, 'Categorías disponibles')

    def test_categories_page_lists_plan_categories(self):
        response = self.client.get(reverse('categorias'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/categorias.html')
        self.assertContains(response, 'Música')
        self.assertContains(response, 'Deporte')
        self.assertContains(response, 'Gastronomía')
        self.assertContains(response, 'Videojuegos')
        self.assertContains(response, 'Cultura')

    # Sector: verifica que las actividades puedan marcarse como favoritas.
    def test_inicio_includes_like_button(self):
        response = self.client.get(reverse('inicio'))

        self.assertContains(response, 'data-like-activity')

    # Sector: prueba que la zona privada tenga su plantilla.
    def test_private_profile_renders_template(self):
        response = self.client.get(reverse('perfil'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/perfil.html')
        self.assertContains(response, 'data-edit-username')
        self.assertContains(response, 'data-edit-password')
        self.assertContains(response, 'data-delete-account')


class AuthFormTests(TestCase):
    # Sector: pruebas de formularios de cuenta.
    def test_login_page_renders_login_fields(self):
        response = self.client.get(reverse('login'))

        self.assertContains(response, 'name="usuario"')
        self.assertContains(response, 'name="contrasena"')

    def test_registration_page_renders_profile_and_account_fields(self):
        response = self.client.get(reverse('registro'))

        for field in ('nombre', 'genero', 'anio_nacimiento', 'usuario', 'contrasena'):
            self.assertContains(response, f'name="{field}"')
        self.assertContains(response, '<select')
        self.assertContains(response, 'Femenino')
        self.assertContains(response, 'Masculino')


class ActividadViewTests(TestCase):
    # Sector: pruebas de acceso al detalle de una actividad.
    def test_detalle_uses_id_to_find_actividad(self):
        response = self.client.get(reverse('detalle_actividad'), {'id': 1})

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Actividad 1')
        self.assertContains(response, 'experiencia inolvidable')

    def test_detalle_returns_404_for_unknown_id(self):
        response = self.client.get(reverse('detalle_actividad'), {'id': 999})

        self.assertEqual(response.status_code, 404)


class PlanViewTests(TestCase):
    def test_detalle_plan_renders_template_with_plan_id(self):
        response = self.client.get(reverse('detalle_plan', args=[1]))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/detalle_plan.html')
        self.assertContains(response, 'data-plan-id="1"')


class PerfilModelTests(TestCase):
    # Sector: prueba el dato básico del modelo perfil.
    def test_str_returns_nombre(self):
        persona = perfil.objects.create(
            nombre='Ana',
            genero='Femenino',
            anio_nacimiento=1990,
        )

        self.assertEqual(str(persona), 'Ana')


class ActividadFormTests(TestCase):
    # Sector: prueba los campos del formulario de actividades.
    def test_form_has_short_and_long_descriptions_and_time_widget(self):
        form = ActividadForm()

        self.assertEqual(
            list(form.fields),
            [
                'titulo',
                'categoria',
                'fecha_hora',
                'ubicacion',
                'descripcion',
                'descripcion_larga',
            ],
        )
        self.assertEqual(form.fields['fecha_hora'].widget.input_type, 'time')
        self.assertEqual(form.fields['descripcion'].max_length, 200)

    def test_short_description_cannot_exceed_200_characters(self):
        form = ActividadForm(data={
            'titulo': 'Concierto',
            'categoria': Actividad.Categoria.MUSICA,
            'fecha_hora': '19:30',
            'ubicacion': 'Centro',
            'descripcion': 'x' * 201,
            'descripcion_larga': 'Descripción completa.',
        })

        self.assertFalse(form.is_valid())
        self.assertIn('descripcion', form.errors)


class CrearActividadViewTests(TestCase):
    def test_post_without_client_side_storage_reports_error(self):
        response = self.client.get(reverse('crear_actividad'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/crear_actividad.html')

        response = self.client.post(
            reverse('crear_actividad'),
            {
                'titulo': 'Concierto',
                'categoria': Actividad.Categoria.MUSICA,
                'fecha_hora': '19:30',
                'ubicacion': 'Centro',
                'descripcion': 'Música en directo.',
                'descripcion_larga': 'Música en directo para compartir.',
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Los planes se guardan en este navegador')
