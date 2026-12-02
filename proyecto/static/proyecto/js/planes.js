// Sector: guarda una actividad publicada en el navegador.
const PLANES_KEY = 'plango_planes';
const CURRENT_USER_KEY = 'plango_usuario_actual';
const FAVORITOS_KEY = 'plango_favoritos';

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

        let nextId = planes.reduce((maxId, plan) =>
            Number.isInteger(plan.id) && plan.id > 3 ? plan.id : maxId, 3
        );
        const migratedIds = new Map();
        planes.forEach((plan) => {
            if (!plan.descripcion_larga) {
                plan.descripcion_larga = plan.descripcion || '';
            }
            if (typeof plan.fecha_hora === 'string') {
                plan.fecha_hora = plan.fecha_hora.includes('T')
                    ? plan.fecha_hora.split('T')[1].slice(0, 5)
                    : plan.fecha_hora.slice(0, 5);
            }
            if (!Number.isInteger(plan.id) || plan.id <= 3) {
                const previousId = plan.id;
                nextId += 1;
                plan.id = nextId;
                if (Number.isInteger(previousId)) {
                    migratedIds.set(previousId, plan.id);
                }
            }
        });

        if (migratedIds.size > 0) {
            try {
                const favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
                favoritos.forEach((favorito) => {
                    const match = /^plan-(\d+)$/.exec(favorito.id);
                    if (match && migratedIds.has(Number(match[1]))) {
                        favorito.id = `plan-${migratedIds.get(Number(match[1]))}`;
                    }
                });
                localStorage.setItem(FAVORITOS_KEY, JSON.stringify(favoritos));
            } catch (error) {
                console.error('No se pudieron migrar los favoritos de los planes.', error);
            }
        }
        nextId += 1;

        planes.push({
            id: nextId,
            usuario,
            titulo: formData.get('titulo'),
            categoria: formData.get('categoria'),
            fecha_hora: formData.get('fecha_hora'),
            ubicacion: formData.get('ubicacion'),
            descripcion: formData.get('descripcion'),
            descripcion_larga: formData.get('descripcion_larga'),
        });

        localStorage.setItem(PLANES_KEY, JSON.stringify(planes));
    });
});
