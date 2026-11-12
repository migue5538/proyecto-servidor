from django.db import models

class perfil(models.Model):
    nombre = models.CharField(max_length=100)
    genero = models.CharField(max_length=100)
    anio_nacimiento = models.IntegerField()
    def __str__(self):
        return self.nombre
# Create your models here.
