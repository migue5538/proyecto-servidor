const PLANES_KEY = 'plango_planes';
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
    document.querySelector('[data-plan-category]').textContent = plan.categoria;
    const hora = typeof plan.fecha_hora === 'string' && plan.fecha_hora.includes('T')
        ? plan.fecha_hora.split('T')[1].slice(0, 5)
        : plan.fecha_hora.slice(0, 5);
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
