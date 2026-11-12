from django.shortcuts import render


def inicio(request):
    titulo= "Bienvenido a mi proyecto"
    mensaje= "Este es un mensaje de prueba"

    contexto={
        'titulo': titulo,
        'mensaje': mensaje
    }
    return render(request, 'proyecto/inicio.html', contexto)