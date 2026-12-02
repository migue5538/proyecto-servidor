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
    genero = forms.ChoiceField(
        label='Género',
        choices=[
            ('Femenino', 'Femenino'),
            ('Masculino', 'Masculino'),
        ],
    )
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


class ActividadForm(forms.Form):
    # Sector: formato de hora usado por el formulario.
    FORMATO_HORA = '%H:%M'

    titulo = forms.CharField(label='Título del plan', max_length=200)
    categoria = forms.ChoiceField(
        label='Categoría o temática',
        choices=Actividad.Categoria.choices,
    )
    fecha_hora = forms.TimeField(
        label='Hora',
        input_formats=[FORMATO_HORA],
        widget=forms.TimeInput(
            attrs={'type': 'time'},
            format=FORMATO_HORA,
        ),
    )
    ubicacion = forms.CharField(label='Ubicación', max_length=255)
    descripcion = forms.CharField(
        label='Descripción corta',
        max_length=200,
        widget=forms.Textarea(attrs={'rows': 3, 'maxlength': 200}),
    )
    descripcion_larga = forms.CharField(
        label='Descripción larga',
        widget=forms.Textarea(attrs={'rows': 5}),
    )
