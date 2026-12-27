from django import forms

from .models import Actividad


class FormularioInicioSesion(forms.Form):
    # Nombre de usuario de la cuenta.
    usuario = forms.CharField(
        label='Usuario',
        max_length=100,
        widget=forms.TextInput(attrs={'autocomplete': 'username'}),
    )
    # Contraseña necesaria para iniciar sesión.
    contrasena = forms.CharField(
        label='Contraseña',
        widget=forms.PasswordInput(attrs={'autocomplete': 'current-password'}),
    )


class FormularioRegistro(forms.Form):
    # Nombre visible del usuario.
    nombre = forms.CharField(label='Nombre', max_length=100)
    # Género elegido entre las opciones disponibles.
    genero = forms.ChoiceField(
        label='Género',
        choices=[
            ('Femenino', 'Femenino'),
            ('Masculino', 'Masculino'),
        ],
    )
    # Año de nacimiento de la persona.
    anio_nacimiento = forms.IntegerField(label='Año de nacimiento')
    # Nombre de usuario para la nueva cuenta.
    usuario = forms.CharField(
        label='Usuario',
        max_length=100,
        widget=forms.TextInput(attrs={'autocomplete': 'username'}),
    )
    # Contraseña para la nueva cuenta.
    contrasena = forms.CharField(
        label='Contraseña',
        widget=forms.PasswordInput(attrs={'autocomplete': 'new-password'}),
    )


class FormularioActividad(forms.Form):
    # Formato que envía el control de fecha y hora del navegador.
    FORMATO_FECHA_HORA = '%Y-%m-%dT%H:%M'

    # Título con el que se mostrará el plan.
    titulo = forms.CharField(label='Título del plan', max_length=200)
    # Temática del plan, seleccionada de las categorías de Actividad.
    categoria = forms.ChoiceField(
        label='Categoría o temática',
        choices=Actividad.Categoria.choices,
    )
    # Fecha y hora local en que se celebrará el plan.
    fecha_hora = forms.DateTimeField(
        label='Fecha y hora',
        input_formats=[FORMATO_FECHA_HORA],
        widget=forms.DateTimeInput(
            attrs={'type': 'datetime-local'},
            format=FORMATO_FECHA_HORA,
        ),
    )
    # Lugar donde tendrá lugar el plan.
    ubicacion = forms.CharField(label='Ubicación', max_length=255)
    # Descripción breve que aparece en las tarjetas del plan.
    descripcion = forms.CharField(
        label='Descripción del plan',
        max_length=200,
        widget=forms.Textarea(attrs={'rows': 3, 'maxlength': 200}),
    )
    # Información ampliada que aparece en el detalle del plan.
    descripcion_larga = forms.CharField(
        label='Descripción larga',
        widget=forms.Textarea(attrs={'rows': 5}),
    )
    # Importe no negativo; puede quedar vacío si el plan es gratuito.
    precio = forms.DecimalField(
        label='Precio (€)',
        required=False,
        min_value=0,
        decimal_places=2,
        widget=forms.NumberInput(attrs={'min': '0', 'step': '0.01'}),
    )
    # Indica que no se cobrará por participar en el plan.
    gratis = forms.BooleanField(label='Es gratuito', label_suffix='', required=False)
    # Enlace opcional a una imagen del plan.
    imagen_url = forms.URLField(
        label='Imagen o URL de imagen (opcional)',
        required=False,
    )

    # Asigna precio cero a planes gratuitos y exige precio para los demás.
    def clean(self):
        datos_limpios = super().clean()
        if datos_limpios.get('gratis'):
            datos_limpios['precio'] = 0
        elif datos_limpios.get('precio') is None and 'precio' not in self.errors:
            self.add_error('precio', 'Indica un precio o marca que es gratuito.')
        return datos_limpios
