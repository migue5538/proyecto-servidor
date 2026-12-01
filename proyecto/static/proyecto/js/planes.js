// Sector: guarda una actividad publicada en el navegador.
const PLANES_KEY = 'plango_planes';
const CURRENT_USER_KEY = 'plango_usuario_actual';

document.querySelectorAll('.plan-form').forEach((form) => {
    form.addEventListener('submit', (event) => {
        const usuario = localStorage.getItem(CURRENT_USER_KEY);
        if (!usuario) {
            event.preventDefault();
            window.location.href = '/login/';
            return;
        }

        const formData = new FormData(form);
        let planes = [];
        try {
            planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
        } catch (error) {
            planes = [];
        }

        planes.push({
            usuario,
            titulo: formData.get('titulo'),
            categoria: formData.get('categoria'),
            fecha_hora: formData.get('fecha_hora'),
            ubicacion: formData.get('ubicacion'),
            descripcion: formData.get('descripcion'),
        });

        localStorage.setItem(PLANES_KEY, JSON.stringify(planes));
    });
});
