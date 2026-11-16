from django.shortcuts import render


def inicio(request):
    titulo= "Bienvenido a mi proyecto"
    mensaje= "Elige una de las siguientes actividades: "

    contexto={
        'titulo': titulo,
        'mensaje': mensaje
    }

    actividades = [
        {
            'id': 1,
            'nombre': 'Actividad 1',
            'descripcion': 'Disfruta de música en directo.',
            'puntuacion': 4.5
        },
        {
            'id': 2,
            'nombre': 'Actividad 2',
            'descripcion': 'Haz deporte con otras personas.',
            'puntuacion': 4.0
        },
        {
            'id': 3,
            'nombre': 'Actividad 3',
            'descripcion': 'Visita un mercado local.',
            'puntuacion': 3.5
        },
    ]
    media = (
        sum(actividad['puntuacion'] for actividad in actividades) / len(actividades)
        if actividades else 0
    )
    contexto['actividades'] = actividades
    contexto['media'] = media
    return render(request, 'proyecto/inicio.html', contexto)
