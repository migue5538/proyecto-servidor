from django.http import Http404
from django.shortcuts import render

ACTIVIDADES = [
    {
        'id': 1,
        'nombre': 'Actividad 1',
        'descripcion': 'Disfruta de música en directo.',
        'descripcion_grande': '',
        'puntuacion': 4.5
    },
    {
        'id': 2,
        'nombre': 'Actividad 2',
        'descripcion': 'Haz deporte con otras personas.',
        'descripcion_grande': '',
        'puntuacion': 4.0
    },
    {
        'id': 3,
        'nombre': 'Actividad 3',
        'descripcion': 'Visita un mercado local.',
        'descripcion_grande': '',
        'puntuacion': 3.5
    },
]


def inicio(request):
    titulo= "Bienvenido a mi proyecto"
    mensaje= "Elige una de las siguientes actividades: "

    contexto = {
        'titulo': titulo,
        'mensaje': mensaje,
        'actividades': ACTIVIDADES,
    }

    media = (
        sum(actividad['puntuacion'] for actividad in ACTIVIDADES) / len(ACTIVIDADES)
        if ACTIVIDADES else 0
    )
    contexto['media'] = media
    return render(request, 'proyecto/inicio.html', contexto)


def detalle_actividad(request):
    actividad_id = request.GET.get('id')
    actividad = next(
        (actividad for actividad in ACTIVIDADES if str(actividad['id']) == actividad_id),
        None,
    )
    if actividad is None:
        raise Http404('Actividad no encontrada')

    return render(request, 'proyecto/detalle.html', {'actividad': actividad})
