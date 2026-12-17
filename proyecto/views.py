from django.contrib import messages
from django.contrib.auth import login as auth_login
from django.contrib.auth import logout as auth_logout
from django.contrib.auth.decorators import login_required
from django.http import Http404, JsonResponse
from django.shortcuts import redirect, render
from django.urls import reverse
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_http_methods

from .forms import FormularioActividad, FormularioInicioSesion, FormularioRegistro
from .models import Actividad
from .tokens_jwt import borrar_token, guardar_token

ACTIVIDADES = [
    {
        'id': 1,
        'nombre': 'Actividad 1',
        'categoria': 'Música',
        'descripcion': 'Disfruta de música en directo.',
        'descripcion_grande': (
            'Vive una experiencia inolvidable escuchando música en directo junto a otras personas. '
            'Puedes descubrir nuevos artistas, disfrutar de diferentes estilos musicales y compartir '
            'una tarde o noche llena de ritmo, ambiente y buena compañía.'
        ),
        'puntuacion': 4.5,
    },
    {
        'id': 2,
        'nombre': 'Actividad 2',
        'categoria': 'Deporte',
        'descripcion': 'Haz deporte con otras personas.',
        'descripcion_grande': (
            'Participa en una actividad deportiva y mejora tu bienestar mientras conoces a gente '
            'con tus mismos intereses. Puedes elegir una sesión adaptada a tu nivel, practicar '
            'ejercicio al aire libre y convertir el deporte en una experiencia divertida y social.'
        ),
        'puntuacion': 4.0,
    },
    {
        'id': 3,
        'nombre': 'Actividad 3',
        'categoria': 'Cultura',
        'descripcion': 'Visita un mercado local.',
        'descripcion_grande': (
            'Recorre un mercado local y descubre productos tradicionales, artesanía y puestos '
            'especializados. La visita te permitirá conocer la cultura de la zona, conversar con '
            'los comerciantes y encontrar sabores o objetos únicos que no suelen verse en tiendas.'
        ),
        'puntuacion': 3.5,
    },
]


def inicio(request):
    # Muestra la portada con actividades, puntuación media y categorías.
    puntuacion_media = 0
    categorias = set()
    total_puntuaciones = 0

    for actividad in ACTIVIDADES:
        total_puntuaciones += actividad['puntuacion']
        categorias.add(actividad['categoria'])

    if ACTIVIDADES:
        puntuacion_media = total_puntuaciones / len(ACTIVIDADES)

    return render(request, 'proyecto/inicio.html', {
        'titulo': 'Bienvenido a mi proyecto',
        'actividades': ACTIVIDADES,
        'puntuacion_media': puntuacion_media,
        'numero_planes': len(ACTIVIDADES),
        'categorias_disponibles': sorted(categorias),
        'favoritos': request.session.get('favoritos', []),
    })


def categorias(request):
    # Agrupa las actividades por categoría y permite filtrar con ?categoria=.
    categoria_activa = request.GET.get('categoria', '')
    if categoria_activa not in Actividad.Categoria.values:
        categoria_activa = ''

    categorias_disponibles = []
    for identificador, nombre in Actividad.Categoria.choices:
        actividades_categoria = [
            actividad for actividad in ACTIVIDADES
            if actividad['categoria'] == nombre
        ]
        categorias_disponibles.append({
            'identificador': identificador,
            'nombre': nombre,
            'actividades': actividades_categoria,
            'oculta': bool(categoria_activa) and categoria_activa != identificador,
        })

    return render(request, 'proyecto/categorias.html', {
        'categorias': categorias_disponibles,
        'categoria_activa': categoria_activa,
        'favoritos': request.session.get('favoritos', []),
    })


def _destino_seguro(request, por_defecto='inicio'):
    # Devuelve el destino de ?next= solo si apunta a este mismo sitio.
    destino = request.POST.get('next') or request.GET.get('next', '')
    if destino and url_has_allowed_host_and_scheme(
        destino,
        allowed_hosts={request.get_host()},
        require_https=request.is_secure(),
    ):
        return destino
    return reverse(por_defecto)


@require_http_methods(["GET", "POST"])
def login(request):
    # Autenticación: AuthenticationForm comprueba usuario y contraseña y
    # login() guarda al usuario en la sesión. Además se entrega un JWT con sus
    # permisos para la autorización.
    if request.user.is_authenticated:
        return redirect(_destino_seguro(request))

    if request.method == 'POST':
        formulario = FormularioInicioSesion(request, data=request.POST)
        if formulario.is_valid():
            usuario = formulario.get_user()
            auth_login(request, usuario)
            messages.success(request, 'Has iniciado sesión.')
            respuesta = redirect(_destino_seguro(request))
            return guardar_token(respuesta, request, usuario)
    else:
        formulario = FormularioInicioSesion(request)

    return _mostrar_pagina_cuenta(request, 'login', formulario)


@require_http_methods(["GET", "POST"])
def registro(request):
    # Crea la cuenta y deja al usuario con la sesión iniciada (sesión + JWT).
    if request.user.is_authenticated:
        return redirect('inicio')

    formulario = FormularioRegistro(request.POST or None)
    if request.method == 'POST' and formulario.is_valid():
        usuario = formulario.save()
        auth_login(request, usuario)
        messages.success(request, 'Cuenta creada. ¡Bienvenido a Plan&Go!')
        return guardar_token(redirect('inicio'), request, usuario)

    return _mostrar_pagina_cuenta(request, 'registro', formulario)


@require_http_methods(["POST"])
def logout(request):
    # Cerrar sesión cambia el estado del servidor: solo por POST y con CSRF,
    # para que no se pueda forzar desde otro sitio. logout() borra la sesión
    # y además se borra la cookie del JWT.
    auth_logout(request)
    messages.info(request, 'Has cerrado sesión.')
    return borrar_token(redirect('inicio'))


def _mostrar_pagina_cuenta(request, modo, formulario):
    # Renderiza el formulario de cuenta indicado.
    return render(request, 'proyecto/auth.html', {
        'modo': modo,
        'formulario': formulario,
        'next': request.POST.get('next') or request.GET.get('next', ''),
    })


@login_required
def perfil(request):
    # Muestra la página de perfil gestionada por el navegador.
    favoritos = request.session.get('favoritos', [])
    actividades_favoritas = [
        actividad for actividad in ACTIVIDADES
        if str(actividad['id']) in favoritos
    ]
    return render(request, 'proyecto/perfil.html', {
        'actividades_favoritas': actividades_favoritas,
    })


@require_http_methods(["POST"])
def alternar_favorito(request, pk):
    if not any(str(actividad['id']) == str(pk) for actividad in ACTIVIDADES):
        raise Http404('Actividad no encontrada')

    favoritos = request.session.get('favoritos', [])
    pk_str = str(pk)
    if pk_str in favoritos:
        favoritos.remove(pk_str)
        es_favorito = False
        mensaje = 'Quitado de favoritos.'
    else:
        favoritos.append(pk_str)
        es_favorito = True
        mensaje = 'Añadido a favoritos.'
    request.session['favoritos'] = favoritos

    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return JsonResponse({'favorito': es_favorito, 'mensaje': mensaje})

    if es_favorito:
        messages.success(request, mensaje)
    else:
        messages.info(request, mensaje)
    destino = request.POST.get('next', '')
    if destino and url_has_allowed_host_and_scheme(
        destino,
        allowed_hosts={request.get_host()},
    ):
        return redirect(destino)
    return redirect('inicio')


def detalle_actividad(request):
    # Busca y muestra una actividad destacada por su identificador.
    id_actividad = request.GET.get('id')
    actividad = None
    for actividad_disponible in ACTIVIDADES:
        if str(actividad_disponible['id']) == id_actividad:
            actividad = actividad_disponible
            break

    if actividad is None:
        raise Http404('Actividad no encontrada')
    return render(request, 'proyecto/detalle.html', {'actividad': actividad})


def perfil_publico(request, nombre_usuario):
    # Perfil de solo lectura; los datos los rellena el navegador.
    return render(request, 'proyecto/perfil_publico.html', {
        'nombre_usuario': nombre_usuario,
    })


def detalle_plan(request, id_plan):
    # Sirve la página que muestra un plan guardado en el navegador.
    return render(request, 'proyecto/detalle_plan.html', {'id_plan': id_plan})


@login_required
def crear_actividad(request):
    # Muestra el formulario; los planes se guardan en el navegador.
    es_post = request.method == 'POST'
    formulario = FormularioActividad(request.POST if es_post else None)
    if es_post:
        formulario.add_error(
            None,
            'Los planes se guardan en este navegador; activa JavaScript para crearlos.',
        )

    return render(request, 'proyecto/crear_actividad.html', {'formulario': formulario})
