from django.test import TestCase
from django.urls import reverse
from .models import perfil


class InicioViewTests(TestCase):
    def test_inicio_renders_template(self):
        response = self.client.get(reverse('inicio'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'proyecto/inicio.html')


class PerfilModelTests(TestCase):
    def test_str_returns_nombre(self):
        persona = perfil.objects.create(
            nombre='Ana',
            genero='Femenino',
            anio_nacimiento=1990,
        )

        self.assertEqual(str(persona), 'Ana')
