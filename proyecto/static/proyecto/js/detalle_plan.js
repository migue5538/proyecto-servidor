// Usa las constantes y funciones de account.js, que se carga antes.
const idPlan = Number(document.body.dataset.planId);
let plan;
try {
    plan = obtenerPlanes().find(elemento => elemento.id === idPlan) || null;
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
    if (plan.usuario) {
        const fila = document.createElement('div');
        const etiqueta = document.createElement('dt');
        etiqueta.textContent = 'Creado por';
        const valor = document.createElement('dd');
        const enlace = document.createElement('a');
        enlace.className = 'enlace-autor';
        enlace.href = `/usuario/${encodeURIComponent(plan.usuario)}/`;
        enlace.textContent = `@${plan.usuario}`;
        valor.appendChild(enlace);
        fila.append(etiqueta, valor);
        document.querySelector('.detalles-plan').appendChild(fila);
    }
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

    if (plan.usuario) {
        detalles.insertBefore(crearZonaLikes(plan), document.querySelector('[data-plan-long-description]').nextSibling);
    }

    document.title = plan.titulo;
    detalles.hidden = false;
} else {
    document.querySelector('[data-plan-not-found]').hidden = false;
}
