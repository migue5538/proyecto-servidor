from django import forms

from .models import Actividad


class ActividadForm(forms.ModelForm):
    class Meta:
        model = Actividad
        fields = ['titulo', 'categoria', 'fecha_hora', 'ubicacion', 'descripcion']
        labels = {
            'titulo': 'Título del plan',
            'categoria': 'Categoría o temática',
            'fecha_hora': 'Fecha y hora de celebración',
            'ubicacion': 'Ubicación',
            'descripcion': 'Descripción del plan',
        }
        widgets = {
            'fecha_hora': forms.DateTimeInput(
                attrs={'type': 'datetime-local'},
                format='%Y-%m-%dT%H:%M',
            ),
            'descripcion': forms.Textarea(attrs={'rows': 5}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['fecha_hora'].input_formats = ['%Y-%m-%dT%H:%M']