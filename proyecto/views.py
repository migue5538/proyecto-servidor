from django.http import Http404
from django.shortcuts import render

from .forms import ActividadForm, LoginForm, RegistroForm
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
    # Sector: página principal y cálculo de la valoración media.
    media = sum(a['puntuacion'] for a in ACTIVIDADES) / len(ACTIVIDADES) if ACTIVIDADES else 0
    categorias = {actividad['categoria'] for actividad in ACTIVIDADES}
    return render(request, 'proyecto/inicio.html', {
        'titulo': 'Bienvenido a mi proyecto',
        'mensaje': 'Elige una de las siguientes actividades:',
        'actividades': ACTIVIDADES,
        'media': media,
        'numero_planes': len(ACTIVIDADES),
        'categorias_disponibles': sorted(categorias),
    })


def categorias(request):
    categorias_disponibles = [
        {
            'slug': valor,
            'nombre': nombre,
            'actividades': [
                actividad
                for actividad in ACTIVIDADES
                if actividad['categoria'] == nombre
            ],
        }
        for valor, nombre in Actividad.Categoria.choices
    ]
    return render(request, 'proyecto/categorias.html', {
        'categorias': categorias_disponibles,
    })


def login(request):
    # Sector: muestra el formulario de inicio de sesión.
    return render(request, 'proyecto/auth.html', {
        'modo': 'login',
        'form': LoginForm(),
    })


def registro(request):
    # Sector: muestra el formulario de registro.
    return render(request, 'proyecto/auth.html', {
        'modo': 'registro',
        'form': RegistroForm(),
    })


def perfil(request):
    # Sector: muestra la página privada que procesa el navegador.
    return render(request, 'proyecto/perfil.html')


def detalle_actividad(request):
    # Sector: busca una actividad por su identificador.
    actividad = next(
        (a for a in ACTIVIDADES if str(a['id']) == request.GET.get('id')),
        None,
    )
    if actividad is None:
        raise Http404('Actividad no encontrada')
    return render(request, 'proyecto/detalle.html', {'actividad': actividad})


def detalle_plan(request, plan_id):
    # Sector: entrega el detalle que se completa con el plan guardado en el navegador.
    return render(request, 'proyecto/detalle_plan.html', {'plan_id': plan_id})


def crear_actividad(request):
    # Sector: los planes se guardan en el navegador, no en el servidor.
    form = ActividadForm(request.POST if request.method == 'POST' else None)
    if request.method == 'POST':
        form.add_error(
            None,
            'Los planes se guardan en este navegador; activa JavaScript para crearlos.',
        )

    return render(request, 'proyecto/crear_actividad.html', {'form': form})
