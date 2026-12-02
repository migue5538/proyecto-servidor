const PLANES_KEY = 'plango_planes';
const CATEGORY_LABELS = {
    musica: 'Música',
    deporte: 'Deporte',
    gastronomia: 'Gastronomía',
    videojuegos: 'Videojuegos',
    cultura: 'Cultura',
    otros: 'Otros',
};
const planId = Number(document.body.dataset.planId);

let planes = [];
try {
    planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
} catch (error) {
    planes = [];
}

const plan = planes.find(item => item.id === planId);
const details = document.querySelector('[data-plan-details]');
if (plan && details) {
    document.querySelector('[data-plan-title]').textContent = plan.titulo;
    document.querySelector('[data-plan-category]').textContent =
        CATEGORY_LABELS[plan.categoria] || plan.categoria;
    const hora = plan.fecha_hora.split(/[T ]/).pop().slice(0, 5);
    document.querySelector('[data-plan-time]').textContent = hora;
    document.querySelector('[data-plan-location]').textContent = plan.ubicacion;
    document.querySelector('[data-plan-short-description]').textContent = plan.descripcion;
    document.querySelector('[data-plan-long-description]').textContent =
        plan.descripcion_larga || plan.descripcion;
    document.title = plan.titulo;
    details.hidden = false;
} else {
    document.querySelector('[data-plan-not-found]').hidden = false;
}
