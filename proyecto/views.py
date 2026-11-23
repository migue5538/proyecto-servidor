from django.http import Http404
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render

from .forms import ActividadForm
from .models import Actividad

# Datos de ejemplo utilizados por las vistas de actividades.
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

PLANES_CREADOS = []


def inicio(request):
    # Textos que se muestran como cabecera en la página principal.
    titulo= "Bienvenido a mi proyecto"
    mensaje= "Elige una de las siguientes actividades: "

    planes = sorted(PLANES_CREADOS, key=lambda plan: plan.fecha_hora)

    # Datos enviados a la plantilla inicio.html.
    contexto = {
        'titulo': titulo,
        'mensaje': mensaje,
        'actividades': ACTIVIDADES,
        'planes': planes,
    }

    # Calcula la puntuación media; usa 0 si no hay actividades.
    media = (
        sum(actividad['puntuacion'] for actividad in ACTIVIDADES) / len(ACTIVIDADES)
        if ACTIVIDADES else 0
    )
    contexto['media'] = media

    # Renderiza la página principal con el contexto calculado.
    return render(request, 'proyecto/inicio.html', contexto)


def detalle_actividad(request):
    # Obtiene el identificador de la actividad desde los parámetros de la URL.
    actividad_id = request.GET.get('id')

    # Busca una actividad cuyo identificador coincida con el solicitado.
    actividad = next(
        (actividad for actividad in ACTIVIDADES if str(actividad['id']) == actividad_id),
        None,
    )

    # Devuelve un error 404 cuando no existe la actividad solicitada.
    if actividad is None:
        raise Http404('Actividad no encontrada')

    # Renderiza la plantilla con los datos de la actividad encontrada.
    return render(request, 'proyecto/detalle.html', {'actividad': actividad})


@login_required
def crear_actividad(request):
    if request.method == 'POST':
        form = ActividadForm(request.POST)
        if form.is_valid():
            plan = form.save(commit=False)
            PLANES_CREADOS.append(plan)
            return redirect('inicio')
    else:
        form = ActividadForm()

    return render(request, 'proyecto/crear_actividad.html', {'form': form})
