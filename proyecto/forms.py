from django import forms

from .models import Actividad


class LoginForm(forms.Form):
    # Sector: campos necesarios para iniciar sesión.
    usuario = forms.CharField(
        label='Usuario',
        max_length=100,
        widget=forms.TextInput(attrs={'autocomplete': 'username'}),
    )
    contrasena = forms.CharField(
        label='Contraseña',
        widget=forms.PasswordInput(attrs={'autocomplete': 'current-password'}),
    )


class RegistroForm(forms.Form):
    # Sector: campos necesarios para crear una cuenta.
    nombre = forms.CharField(label='Nombre', max_length=100)
    genero = forms.CharField(label='Género', max_length=100)
    anio_nacimiento = forms.IntegerField(label='Año de nacimiento')
    usuario = forms.CharField(
        label='Usuario',
        max_length=100,
        widget=forms.TextInput(attrs={'autocomplete': 'username'}),
    )
    contrasena = forms.CharField(
        label='Contraseña',
        widget=forms.PasswordInput(attrs={'autocomplete': 'new-password'}),
    )


class ActividadForm(forms.ModelForm):
    # Sector: formato de fecha usado por el formulario.
    FORMATO_FECHA_HORA = '%Y-%m-%dT%H:%M'

    fecha_hora = forms.DateTimeField(
        label='Fecha y hora de celebración',
        input_formats=[FORMATO_FECHA_HORA],
        widget=forms.DateTimeInput(
            attrs={'type': 'datetime-local'},
            format=FORMATO_FECHA_HORA,
        ),
    )

    class Meta:
        # Sector: vincula el formulario con el modelo Actividad.
        model = Actividad
        fields = ['titulo', 'categoria', 'fecha_hora', 'ubicacion', 'descripcion']
        labels = {
            'titulo': 'Título del plan',
            'categoria': 'Categoría o temática',
            'ubicacion': 'Ubicación',
            'descripcion': 'Descripción del plan',
        }
        widgets = {'descripcion': forms.Textarea(attrs={'rows': 5})}
