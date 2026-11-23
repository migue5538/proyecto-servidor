from django.db import models


class perfil(models.Model):
    nombre = models.CharField(max_length=100)
    genero = models.CharField(max_length=100)
    anio_nacimiento = models.IntegerField()

    def __str__(self):
        return self.nombre


class Actividad(models.Model):
    class Categoria(models.TextChoices):
        MUSICA = 'musica', 'Música'
        DEPORTE = 'deporte', 'Deporte'
        GASTRONOMIA = 'gastronomia', 'Gastronomía'
        VIDEOJUEGOS = 'videojuegos', 'Videojuegos'
        CULTURA = 'cultura', 'Cultura'
        OTROS = 'otros', 'Otros'

    titulo = models.CharField(max_length=200)
    categoria = models.CharField(max_length=20, choices=Categoria.choices)
    fecha_hora = models.DateTimeField()
    ubicacion = models.CharField(max_length=255)
    descripcion = models.TextField()

    def __str__(self):
        return self.titulo


# Create your models here.
