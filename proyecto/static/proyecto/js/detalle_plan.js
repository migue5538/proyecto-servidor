const CLAVE_PLANES = 'plango_planes';
const NOMBRES_CATEGORIAS = {
    musica: 'Música',
    deporte: 'Deporte',
    gastronomia: 'Gastronomía',
    videojuegos: 'Videojuegos',
    cultura: 'Cultura',
    otros: 'Otros',
};
const idPlan = Number(document.body.dataset.planId);
let plan;
try {
    const planes = JSON.parse(localStorage.getItem(CLAVE_PLANES) || '[]');
    plan = Array.isArray(planes) ? planes.find(elemento => elemento.id === idPlan) : null;
} catch (error) {
    plan = null;
}

const detalles = document.querySelector('[data-plan-details]');
if (plan && detalles) {
    document.querySelector('[data-plan-title]').textContent = plan.titulo;
    document.querySelector('[data-plan-category]').textContent =
        NOMBRES_CATEGORIAS[plan.categoria] || plan.categoria;
    const fechaHora = String(plan.fecha_hora || '');
    const tieneFecha = /^\d{4}-\d{2}-\d{2}[T ]/.test(fechaHora);
    const fecha = new Date(fechaHora);
    const elementoHora = document.querySelector('[data-plan-time]');
    elementoHora.textContent = tieneFecha && !Number.isNaN(fecha.getTime())
        ? fecha.toLocaleString('es-ES', {dateStyle: 'medium', timeStyle: 'short'})
        : fechaHora.split(/[T ]/).pop().slice(0, 5);
    elementoHora.previousElementSibling.textContent = tieneFecha ? 'Fecha y hora' : 'Hora';
    document.querySelector('[data-plan-location]').textContent = plan.ubicacion;
    document.querySelector('[data-plan-short-description]').textContent = plan.descripcion;
    document.querySelector('[data-plan-long-description]').textContent =
        plan.descripcion_larga || plan.descripcion;

    if (plan.precio !== undefined) {
        const precio = Number(plan.precio);
        const textoPrecio = plan.gratis || precio === 0
            ? 'Gratis'
            : Number.isFinite(precio) ? `${precio.toFixed(2)} €` : null;
        if (textoPrecio !== null) {
            const fila = document.createElement('div');
            const etiqueta = document.createElement('dt');
            etiqueta.textContent = 'Precio';
            const valor = document.createElement('dd');
            valor.textContent = textoPrecio;
            fila.append(etiqueta, valor);
            document.querySelector('.detalles-plan').appendChild(fila);
        }
    }

    if (plan.imagen_url) {
        try {
            const urlImagen = new URL(plan.imagen_url);
            if (['http:', 'https:'].includes(urlImagen.protocol)) {
                const imagen = document.createElement('img');
                imagen.src = urlImagen.href;
                imagen.alt = plan.titulo;
                imagen.loading = 'lazy';
                imagen.referrerPolicy = 'no-referrer';
                detalles.insertBefore(imagen, detalles.firstChild);
            }
        } catch (error) {
            console.error('No se pudo mostrar la imagen del plan.', error);
        }
    }

    document.title = plan.titulo;
    detalles.hidden = false;
} else {
    document.querySelector('[data-plan-not-found]').hidden = false;
}
