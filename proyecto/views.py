from django.http import Http404
from django.shortcuts import redirect, render

from .forms import ActividadForm, LoginForm, RegistroForm

ACTIVIDADES = [
    {
        'id': 1,
        'nombre': 'Actividad 1',
        'descripcion': 'Disfruta de música en directo.',
        'descripcion_grande': '',
        'puntuacion': 4.5,
    },
    {
        'id': 2,
        'nombre': 'Actividad 2',
        'descripcion': 'Haz deporte con otras personas.',
        'descripcion_grande': '',
        'puntuacion': 4.0,
    },
    {
        'id': 3,
        'nombre': 'Actividad 3',
        'descripcion': 'Visita un mercado local.',
        'descripcion_grande': '',
        'puntuacion': 3.5,
    },
]

PLANES_CREADOS = []


def inicio(request):
    media = sum(a['puntuacion'] for a in ACTIVIDADES) / len(ACTIVIDADES) if ACTIVIDADES else 0
    return render(request, 'proyecto/inicio.html', {
        'titulo': 'Bienvenido a mi proyecto',
        'mensaje': 'Elige una de las siguientes actividades:',
        'actividades': ACTIVIDADES,
        'planes': sorted(PLANES_CREADOS, key=lambda plan: plan.fecha_hora),
        'media': media,
    })


def login(request):
    return render(request, 'proyecto/auth.html', {
        'modo': 'login',
        'form': LoginForm(),
    })


def registro(request):
    return render(request, 'proyecto/auth.html', {
        'modo': 'registro',
        'form': RegistroForm(),
    })


def detalle_actividad(request):
    actividad = next(
        (a for a in ACTIVIDADES if str(a['id']) == request.GET.get('id')),
        None,
    )
    if actividad is None:
        raise Http404('Actividad no encontrada')
    return render(request, 'proyecto/detalle.html', {'actividad': actividad})


def crear_actividad(request):
    form = ActividadForm(request.POST if request.method == 'POST' else None)
    if form.is_valid():
        PLANES_CREADOS.append(form.save(commit=False))
        return redirect('inicio')

    return render(request, 'proyecto/crear_actividad.html', {'form': form})
