from django.http import Http404
from django.shortcuts import render

from .forms import FormularioActividad, FormularioInicioSesion, FormularioRegistro
from .models import Actividad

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
    })


def categorias(request):
    # Agrupa las actividades disponibles por categoría.
    categorias_disponibles = []
    for identificador, nombre in Actividad.Categoria.choices:
        actividades_categoria = []
        for actividad in ACTIVIDADES:
            if actividad['categoria'] == nombre:
                actividades_categoria.append(actividad)

        categorias_disponibles.append({
            'identificador': identificador,
            'nombre': nombre,
            'actividades': actividades_categoria,
        })

    return render(request, 'proyecto/categorias.html', {
        'categorias': categorias_disponibles,
    })


def login(request):
    # Muestra el formulario de inicio de sesión.
    return _mostrar_pagina_cuenta(request, 'login', FormularioInicioSesion)


def registro(request):
    # Muestra el formulario de registro.
    return _mostrar_pagina_cuenta(request, 'registro', FormularioRegistro)


def _mostrar_pagina_cuenta(request, modo, clase_formulario):
    # Renderiza el formulario de cuenta indicado.
    return render(request, 'proyecto/auth.html', {
        'modo': modo,
        'formulario': clase_formulario(),
    })


def perfil(request):
    # Muestra la página de perfil gestionada por el navegador.
    return render(request, 'proyecto/perfil.html')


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


def detalle_plan(request, id_plan):
    # Sirve la página que muestra un plan guardado en el navegador.
    return render(request, 'proyecto/detalle_plan.html', {'id_plan': id_plan})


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
