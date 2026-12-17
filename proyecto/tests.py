# Pruebas del proyecto; no se ejecutan durante el uso normal de la aplicación.

from unittest.mock import patch

from django.contrib.auth.models import Permission, User
from django.core.exceptions import PermissionDenied
from django.http import HttpResponse
from django.test import RequestFactory, TestCase
from django.urls import reverse

from . import tokens_jwt
from .forms import FormularioActividad
from .models import Actividad, Perfil


def iniciar_sesion(cliente, usuario=None):
    # Crea un usuario (si no se pasa), inicia su sesión de Django y pone su JWT
    # en la cookie del cliente, igual que hace la vista de login.
    usuario = usuario or User.objects.create_user('ana', password='Planes-Seguros-2026')
    cliente.force_login(usuario)
    cliente.cookies[tokens_jwt.NOMBRE_COOKIE] = tokens_jwt.crear_token(usuario)
    return usuario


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
        iniciar_sesion(self.client)
        respuesta = self.client.get(reverse('perfil'))

        self.assertEqual(respuesta.status_code, 200)
        self.assertTemplateUsed(respuesta, 'proyecto/perfil.html')
        self.assertContains(respuesta, 'data-edit-username')
        self.assertContains(respuesta, 'data-edit-password')
        self.assertContains(respuesta, 'data-delete-account')


class PruebasAutenticacion(TestCase):
    def test_inicio_sesion_muestra_campos(self):
        respuesta = self.client.get(reverse('login'))

        # AuthenticationForm usa los campos estándar username y password.
        self.assertContains(respuesta, 'name="username"')
        self.assertContains(respuesta, 'name="password"')
        self.assertContains(respuesta, 'Usuario')
        self.assertContains(respuesta, 'Contraseña')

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
        datos = tokens_jwt.verificar_token(respuesta.cookies[tokens_jwt.NOMBRE_COOKIE].value)
        self.assertEqual(datos['sub'], str(usuario.pk))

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
            'username': 'ana',
            'password': 'Planes-Seguros-2026',
            'next': reverse('perfil'),
        })

        self.assertRedirects(respuesta, reverse('perfil'))
        self.assertIn('_auth_user_id', self.client.session)
        cookie = respuesta.cookies[tokens_jwt.NOMBRE_COOKIE]
        self.assertTrue(cookie['httponly'])
        self.assertEqual(tokens_jwt.verificar_token(cookie.value)['usuario'], 'ana')

    def test_login_ignora_next_externo(self):
        User.objects.create_user('ana', password='Planes-Seguros-2026')

        respuesta = self.client.post(reverse('login'), {
            'username': 'ana',
            'password': 'Planes-Seguros-2026',
            'next': 'https://ejemplo.com/',
        })

        self.assertRedirects(respuesta, reverse('inicio'))

    def test_login_incorrecto_muestra_error(self):
        User.objects.create_user('ana', password='Planes-Seguros-2026')

        respuesta = self.client.post(reverse('login'), {
            'username': 'ana',
            'password': 'mala',
        })

        self.assertContains(respuesta, 'Usuario o contraseña incorrectos.')
        self.assertNotIn('_auth_user_id', self.client.session)
        self.assertNotIn(tokens_jwt.NOMBRE_COOKIE, respuesta.cookies)

    def test_logout_solo_por_post_y_cierra_sesion(self):
        iniciar_sesion(self.client)

        self.assertEqual(self.client.get(reverse('logout')).status_code, 405)
        respuesta = self.client.post(reverse('logout'))

        self.assertRedirects(respuesta, reverse('inicio'))
        self.assertNotIn('_auth_user_id', self.client.session)
        self.assertEqual(respuesta.cookies[tokens_jwt.NOMBRE_COOKIE].value, '')
        self.assertRedirects(self.client.get(reverse('perfil')), '/login/?next=/perfil/')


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
        iniciar_sesion(self.client)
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


class PruebasBotonSalir(TestCase):
    def test_sin_sesion_muestra_enlace_de_login(self):
        respuesta = self.client.get(reverse('inicio'))

        self.assertContains(respuesta, 'Iniciar sesión')
        self.assertNotContains(respuesta, 'boton-salir')

    def test_con_sesion_muestra_formulario_salir_por_post_con_csrf(self):
        iniciar_sesion(self.client)

        respuesta = self.client.get(reverse('inicio'))

        self.assertContains(respuesta, f'method="post" action="{reverse("logout")}"')
        self.assertContains(respuesta, 'name="csrfmiddlewaretoken"')
        self.assertContains(respuesta, '>Salir</button>')


class PruebasJWT(TestCase):
    def setUp(self):
        self.usuario = User.objects.create_user('ana', password='Planes-Seguros-2026')

    def test_token_valido_devuelve_datos(self):
        datos = tokens_jwt.verificar_token(tokens_jwt.crear_token(self.usuario))

        self.assertEqual(datos['usuario'], 'ana')
        self.assertEqual(datos['permisos'], [])
        self.assertEqual(datos['exp'] - datos['iat'], tokens_jwt.DURACION_SEGUNDOS)

    def test_token_manipulado_se_rechaza(self):
        cabecera, datos, firma = tokens_jwt.crear_token(self.usuario).split('.')
        datos_falsos = tokens_jwt._codificar(b'{"sub":"1","usuario":"admin","exp":9999999999}')

        with self.assertRaises(tokens_jwt.TokenInvalido):
            tokens_jwt.verificar_token(f'{cabecera}.{datos_falsos}.{firma}')

    def test_algoritmo_none_se_rechaza(self):
        _, datos, _ = tokens_jwt.crear_token(self.usuario).split('.')
        cabecera_none = tokens_jwt._codificar(b'{"alg":"none","typ":"JWT"}')

        with self.assertRaises(tokens_jwt.TokenInvalido):
            tokens_jwt.verificar_token(f'{cabecera_none}.{datos}.')

    def test_token_caducado_se_rechaza(self):
        with patch('proyecto.tokens_jwt.time.time', return_value=1_000_000):
            token = tokens_jwt.crear_token(self.usuario)

        with self.assertRaises(tokens_jwt.TokenInvalido):
            tokens_jwt.verificar_token(token)

    def test_vista_protegida_sin_sesion_redirige_al_login(self):
        respuesta = self.client.get(reverse('crear_actividad'))

        self.assertRedirects(respuesta, '/login/?next=/actividad/nueva/')

    def test_token_sin_sesion_no_inicia_sesion(self):
        # El JWT solo autoriza: sin sesión de Django no da acceso.
        self.client.cookies[tokens_jwt.NOMBRE_COOKIE] = tokens_jwt.crear_token(self.usuario)

        self.assertEqual(self.client.get(reverse('perfil')).status_code, 302)

    def test_middleware_ignora_token_de_otro_usuario(self):
        otro = User.objects.create_user('luis', password='Planes-Seguros-2026')
        self.client.force_login(self.usuario)
        self.client.cookies[tokens_jwt.NOMBRE_COOKIE] = tokens_jwt.crear_token(otro)

        respuesta = self.client.get(reverse('inicio'))

        self.assertIsNone(respuesta.wsgi_request.jwt)

    def test_middleware_acepta_token_del_usuario_con_sesion(self):
        iniciar_sesion(self.client, self.usuario)

        respuesta = self.client.get(reverse('inicio'))

        self.assertEqual(respuesta.wsgi_request.jwt['usuario'], 'ana')

    def test_permiso_exigido_en_el_token(self):
        @tokens_jwt.jwt_requerido('proyecto.add_actividad')
        def vista(request):
            return HttpResponse('ok')

        request = RequestFactory().get('/')
        request.jwt = tokens_jwt.verificar_token(tokens_jwt.crear_token(self.usuario))
        with self.assertRaises(PermissionDenied):
            vista(request)

        self.usuario.user_permissions.add(Permission.objects.get(codename='add_actividad'))
        self.usuario = User.objects.get(pk=self.usuario.pk)  # limpia la caché de permisos
        request.jwt = tokens_jwt.verificar_token(tokens_jwt.crear_token(self.usuario))
        self.assertEqual(vista(request).status_code, 200)
