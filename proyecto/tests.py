from django.test import TestCase
from django.urls import reverse
from .models import perfil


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
