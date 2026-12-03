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
let plan;
try {
    const plans = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
    plan = Array.isArray(plans) ? plans.find(item => item.id === planId) : null;
} catch (error) {
    plan = null;
}

const details = document.querySelector('[data-plan-details]');
if (plan && details) {
    document.querySelector('[data-plan-title]').textContent = plan.titulo;
    document.querySelector('[data-plan-category]').textContent =
        CATEGORY_LABELS[plan.categoria] || plan.categoria;
    const dateTime = String(plan.fecha_hora || '');
    const hasDate = /^\d{4}-\d{2}-\d{2}[T ]/.test(dateTime);
    const date = new Date(dateTime);
    const timeElement = document.querySelector('[data-plan-time]');
    timeElement.textContent = hasDate && !Number.isNaN(date.getTime())
        ? date.toLocaleString('es-ES', {dateStyle: 'medium', timeStyle: 'short'})
        : dateTime.split(/[T ]/).pop().slice(0, 5);
    timeElement.previousElementSibling.textContent = hasDate ? 'Fecha y hora' : 'Hora';
    document.querySelector('[data-plan-location]').textContent = plan.ubicacion;
    document.querySelector('[data-plan-short-description]').textContent = plan.descripcion;
    document.querySelector('[data-plan-long-description]').textContent =
        plan.descripcion_larga || plan.descripcion;

    if (plan.precio !== undefined) {
        const price = Number(plan.precio);
        const priceText = plan.gratis || price === 0
            ? 'Gratis'
            : Number.isFinite(price) ? `${price.toFixed(2)} €` : null;
        if (priceText !== null) {
            const row = document.createElement('div');
            const label = document.createElement('dt');
            label.textContent = 'Precio';
            const value = document.createElement('dd');
            value.textContent = priceText;
            row.append(label, value);
            document.querySelector('.plan-details').appendChild(row);
        }
    }

    if (plan.imagen_url) {
        try {
            const imageUrl = new URL(plan.imagen_url);
            if (['http:', 'https:'].includes(imageUrl.protocol)) {
                const image = document.createElement('img');
                image.src = imageUrl.href;
                image.alt = plan.titulo;
                image.loading = 'lazy';
                image.referrerPolicy = 'no-referrer';
                details.insertBefore(image, details.firstChild);
            }
        } catch (error) {
            console.error('No se pudo mostrar la imagen del plan.', error);
        }
    }

    document.title = plan.titulo;
    details.hidden = false;
} else {
    document.querySelector('[data-plan-not-found]').hidden = false;
}
