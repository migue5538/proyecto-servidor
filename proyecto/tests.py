# Pruebas del proyecto; no se ejecutan durante el uso normal de la aplicación.

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from .forms import FormularioActividad
from .models import Actividad, Perfil


class PruebasInicio(TestCase):
    def test_inicio_muestra_plantilla(self):
        respuesta = self.client.get(reverse('inicio'))

        self.assertEqual(respuesta.status_code, 200)
        self.assertTemplateUsed(respuesta, 'proyecto/inicio.html')

    def test_inicio_muestra_saludo_y_enlaces(self):
        respuesta = self.client.get(reverse('inicio'))

        self.assertContains(respuesta, 'data-home-title')
        self.assertContains(respuesta, 'data-home-page')
        self.assertContains(respuesta, 'data-create-activity', count=2)
        self.assertContains(respuesta, 'data-guest-greeting')
        self.assertContains(respuesta, 'data-home-stats')
        self.assertContains(respuesta, 'Planes publicados')
        self.assertContains(respuesta, 'Categorías disponibles')

    def test_categorias_muestra_categorias(self):
        respuesta = self.client.get(reverse('categorias'))

        self.assertEqual(respuesta.status_code, 200)
        self.assertTemplateUsed(respuesta, 'proyecto/categorias.html')
        self.assertContains(respuesta, 'Música')
        self.assertContains(respuesta, 'href="?categoria=musica"')
        self.assertContains(respuesta, 'id="categoria-musica"')
        self.assertContains(respuesta, 'Deporte')
        self.assertContains(respuesta, 'Gastronomía')
        self.assertContains(respuesta, 'Videojuegos')
        self.assertContains(respuesta, 'Cultura')

    def test_inicio_muestra_boton_favorito(self):
        respuesta = self.client.get(reverse('inicio'))

        self.assertContains(respuesta, 'method="post"')
        self.assertContains(respuesta, reverse('alternar_favorito', args=[1]))

    def test_alternar_favorito_guarda_y_quita_actividad_de_la_sesion(self):
        url = reverse('alternar_favorito', args=[1])

        respuesta = self.client.post(url, {'next': reverse('categorias')})
        self.assertRedirects(respuesta, reverse('categorias'))
        self.assertEqual(self.client.session['favoritos'], ['1'])

        respuesta = self.client.post(url, {'next': reverse('categorias')})
        self.assertRedirects(respuesta, reverse('categorias'))
        self.assertEqual(self.client.session['favoritos'], [])

    def test_alternar_favorito_rechaza_ids_que_no_existen(self):
        respuesta = self.client.post(reverse('alternar_favorito', args=[999]))

        self.assertEqual(respuesta.status_code, 404)

    def test_alternar_favorito_solo_acepta_post(self):
        respuesta = self.client.get(reverse('alternar_favorito', args=[1]))

        self.assertEqual(respuesta.status_code, 405)

    def test_destino_externo_no_se_usa_y_favorito_se_muestra_en_la_vista(self):
        respuesta = self.client.post(
            reverse('alternar_favorito', args=[1]),
            {'next': 'https://example.com'},
        )

        self.assertRedirects(respuesta, reverse('inicio'))
        self.assertContains(self.client.get(reverse('inicio')), '♥ Quitar me gusta')

    def test_perfil_muestra_elementos_privados(self):
        respuesta = self.client.get(reverse('perfil'))

        self.assertEqual(respuesta.status_code, 200)
        self.assertTemplateUsed(respuesta, 'proyecto/perfil.html')
        self.assertContains(respuesta, 'data-edit-username')
        self.assertContains(respuesta, 'data-edit-password')
        self.assertContains(respuesta, 'data-delete-account')


class PruebasAutenticacion(TestCase):
    def test_inicio_sesion_muestra_campos(self):
        respuesta = self.client.get(reverse('login'))

        self.assertContains(respuesta, 'name="usuario"')
        self.assertContains(respuesta, 'name="contrasena"')

    def test_registro_muestra_campos_del_perfil(self):
        respuesta = self.client.get(reverse('registro'))

        for campo in ('nombre', 'genero', 'anio_nacimiento', 'usuario', 'contrasena'):
            self.assertContains(respuesta, f'name="{campo}"')
        self.assertContains(respuesta, '<select')
        self.assertContains(respuesta, 'Femenino')
        self.assertContains(respuesta, 'Masculino')


class PruebasLoginDjango(TestCase):
    # Usan la base de datos temporal que crea el ejecutor de pruebas.
    DATOS_REGISTRO = {
        'nombre': 'Ana',
        'genero': 'Femenino',
        'anio_nacimiento': 1995,
        'usuario': 'ana',
        'contrasena': 'Planes-Seguros-2026',
    }

    def test_registro_crea_usuario_con_hash_e_inicia_sesion(self):
        respuesta = self.client.post(reverse('registro'), self.DATOS_REGISTRO)

        self.assertRedirects(respuesta, reverse('inicio'))
        usuario = User.objects.get(username='ana')
        self.assertEqual(usuario.first_name, 'Ana')
        self.assertNotEqual(usuario.password, 'Planes-Seguros-2026')
        self.assertTrue(usuario.check_password('Planes-Seguros-2026'))
        self.assertEqual(int(self.client.session['_auth_user_id']), usuario.pk)

    def test_registro_rechaza_usuario_repetido(self):
        User.objects.create_user('Ana', password='otra-clave-larga-1')

        respuesta = self.client.post(reverse('registro'), self.DATOS_REGISTRO)

        self.assertContains(respuesta, 'Ese usuario ya está registrado.')
        self.assertEqual(User.objects.count(), 1)

    def test_registro_rechaza_contrasena_debil(self):
        datos = {**self.DATOS_REGISTRO, 'contrasena': '1234'}

        respuesta = self.client.post(reverse('registro'), datos)

        self.assertEqual(respuesta.status_code, 200)
        self.assertFalse(User.objects.exists())

    def test_login_correcto_redirige_a_next(self):
        User.objects.create_user('ana', password='Planes-Seguros-2026')

        respuesta = self.client.post(reverse('login'), {
            'usuario': 'ana',
            'contrasena': 'Planes-Seguros-2026',
            'next': reverse('perfil'),
        })

        self.assertRedirects(respuesta, reverse('perfil'))
        self.assertIn('_auth_user_id', self.client.session)

    def test_login_ignora_next_externo(self):
        User.objects.create_user('ana', password='Planes-Seguros-2026')

        respuesta = self.client.post(reverse('login'), {
            'usuario': 'ana',
            'contrasena': 'Planes-Seguros-2026',
            'next': 'https://ejemplo.com/',
        })

        self.assertRedirects(respuesta, reverse('inicio'))

    def test_login_incorrecto_muestra_error(self):
        User.objects.create_user('ana', password='Planes-Seguros-2026')

        respuesta = self.client.post(reverse('login'), {
            'usuario': 'ana',
            'contrasena': 'mala',
        })

        self.assertContains(respuesta, 'Usuario o contraseña incorrectos.')
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_logout_solo_por_post_y_cierra_sesion(self):
        User.objects.create_user('ana', password='Planes-Seguros-2026')
        self.client.login(username='ana', password='Planes-Seguros-2026')

        self.assertEqual(self.client.get(reverse('logout')).status_code, 405)
        respuesta = self.client.post(reverse('logout'))

        self.assertRedirects(respuesta, reverse('inicio'))
        self.assertNotIn('_auth_user_id', self.client.session)


class PruebasActividad(TestCase):
    def test_detalle_busca_actividad_por_id(self):
        respuesta = self.client.get(reverse('detalle_actividad'), {'id': 1})

        self.assertEqual(respuesta.status_code, 200)
        self.assertContains(respuesta, 'Actividad 1')
        self.assertContains(respuesta, 'experiencia inolvidable')

    def test_detalle_devuelve_404_si_no_encuentra_actividad(self):
        respuesta = self.client.get(reverse('detalle_actividad'), {'id': 999})

        self.assertEqual(respuesta.status_code, 404)


class PruebasPlan(TestCase):
    def test_detalle_plan_muestra_plantilla_con_id(self):
        respuesta = self.client.get(reverse('detalle_plan', args=[1]))

        self.assertEqual(respuesta.status_code, 200)
        self.assertTemplateUsed(respuesta, 'proyecto/detalle_plan.html')
        self.assertContains(respuesta, 'data-plan-id="1"')


class PruebasModeloPerfil(TestCase):
    def test_str_devuelve_nombre(self):
        persona = Perfil.objects.create(
            nombre='Ana',
            genero='Femenino',
            anio_nacimiento=1990,
        )

        self.assertEqual(str(persona), 'Ana')


class PruebasFormularioActividad(TestCase):
    def test_formulario_incluye_datos_del_plan_y_la_imagen_opcional(self):
        formulario = FormularioActividad()

        self.assertEqual(
            list(formulario.fields),
            [
                'titulo',
                'categoria',
                'fecha_hora',
                'ubicacion',
                'descripcion',
                'descripcion_larga',
                'precio',
                'gratis',
                'imagen_url',
            ],
        )
        self.assertEqual(formulario.fields['fecha_hora'].widget.input_type, 'datetime-local')
        self.assertEqual(formulario.fields['descripcion'].max_length, 200)
        self.assertFalse(formulario.fields['imagen_url'].required)

    def test_descripcion_corta_no_supera_200_caracteres(self):
        formulario = FormularioActividad(data={
            'titulo': 'Concierto',
            'categoria': Actividad.Categoria.MUSICA,
            'fecha_hora': '2026-12-04T19:30',
            'ubicacion': 'Centro',
            'descripcion': 'x' * 201,
            'descripcion_larga': 'Descripción completa.',
            'gratis': 'on',
            'imagen_url': '',
        })

        self.assertFalse(formulario.is_valid())
        self.assertIn('descripcion', formulario.errors)

    def test_plan_gratuito_no_necesita_precio(self):
        formulario = FormularioActividad(data={
            'titulo': 'Concierto',
            'categoria': Actividad.Categoria.MUSICA,
            'fecha_hora': '2026-12-04T19:30',
            'ubicacion': 'Centro',
            'descripcion': 'Música en directo.',
            'descripcion_larga': 'Música en directo para compartir.',
            'gratis': 'on',
            'imagen_url': '',
        })

        self.assertTrue(formulario.is_valid(), formulario.errors)
        self.assertEqual(formulario.cleaned_data['precio'], 0)

    def test_plan_de_pago_necesita_precio(self):
        formulario = FormularioActividad(data={
            'titulo': 'Concierto',
            'categoria': Actividad.Categoria.MUSICA,
            'fecha_hora': '2026-12-04T19:30',
            'ubicacion': 'Centro',
            'descripcion': 'Música en directo.',
            'descripcion_larga': 'Música en directo para compartir.',
            'imagen_url': '',
        })

        self.assertFalse(formulario.is_valid())
        self.assertIn('precio', formulario.errors)


class CrearPruebasActividad(TestCase):
    def test_envio_sin_almacenamiento_en_navegador_muestra_error(self):
        respuesta = self.client.get(reverse('crear_actividad'))

        self.assertEqual(respuesta.status_code, 200)
        self.assertTemplateUsed(respuesta, 'proyecto/crear_actividad.html')
        self.assertContains(respuesta, 'type="datetime-local"')
        self.assertContains(respuesta, 'name="precio"')
        self.assertContains(respuesta, 'name="gratis"')
        self.assertContains(respuesta, 'name="imagen_url"')

        respuesta = self.client.post(
            reverse('crear_actividad'),
            {
                'titulo': 'Concierto',
                'categoria': Actividad.Categoria.MUSICA,
                'fecha_hora': '2026-12-04T19:30',
                'ubicacion': 'Centro',
                'descripcion': 'Música en directo.',
                'descripcion_larga': 'Música en directo para compartir.',
                'gratis': 'on',
                'imagen_url': '',
            },
        )

        self.assertEqual(respuesta.status_code, 200)
        self.assertContains(respuesta, 'Los planes se guardan en este navegador')


class PruebasFiltroYPerfilPublico(TestCase):
    def test_categorias_sin_filtro_muestra_todas_las_secciones(self):
        respuesta = self.client.get(reverse('categorias'))
        self.assertEqual(respuesta.context['categoria_activa'], '')
        self.assertFalse(any(c['oculta'] for c in respuesta.context['categorias']))
        self.assertContains(respuesta, 'data-category-filter="musica"')

    def test_categorias_filtra_por_categoria(self):
        respuesta = self.client.get(reverse('categorias'), {'categoria': 'deporte'})
        self.assertEqual(respuesta.context['categoria_activa'], 'deporte')
        visibles = [c['identificador'] for c in respuesta.context['categorias'] if not c['oculta']]
        self.assertEqual(visibles, ['deporte'])

    def test_categorias_ignora_categoria_desconocida(self):
        respuesta = self.client.get(reverse('categorias'), {'categoria': 'inventada'})
        self.assertEqual(respuesta.context['categoria_activa'], '')

    def test_perfil_publico_muestra_usuario_en_modo_observador(self):
        respuesta = self.client.get(reverse('perfil_publico', args=['ana']))
        self.assertTemplateUsed(respuesta, 'proyecto/perfil_publico.html')
        self.assertContains(respuesta, 'Modo observador')
        self.assertContains(respuesta, 'id="datos-perfil-publico"')
        self.assertNotContains(respuesta, 'data-edit-password')

    def test_perfil_publico_incluye_pantalla_404_oculta(self):
        respuesta = self.client.get(reverse('perfil_publico', args=['nadie']))
        self.assertContains(respuesta, 'Usuario no encontrado')
        self.assertContains(respuesta, 'data-public-not-found hidden')


class PruebasError404(TestCase):
    def test_ruta_inexistente_usa_pantalla_404_personalizada(self):
        respuesta = self.client.get('/esta-ruta-no-existe/')
        self.assertEqual(respuesta.status_code, 404)
        self.assertTemplateUsed(respuesta, '404.html')
        self.assertContains(respuesta, 'Página no encontrada', status_code=404)
