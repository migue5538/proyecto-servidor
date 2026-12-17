const CLAVE_USUARIOS = 'plango_usuarios';
const CLAVE_USUARIO_ACTUAL = 'plango_usuario_actual';
const CLAVE_PLANES = 'plango_planes';
const CLAVE_BUSQUEDAS = 'plango_busquedas_recientes';
const CLAVE_VISTOS = 'plango_vistos_recientemente';
const NOMBRES_CATEGORIAS = {
    musica: 'Música',
    deporte: 'Deporte',
    gastronomia: 'Gastronomía',
    videojuegos: 'Videojuegos',
    cultura: 'Cultura',
    otros: 'Otros',
};

function crearElemento(etiquetaHtml, clases = '', texto) {
    const elemento = document.createElement(etiquetaHtml);
    if (clases) {
        elemento.className = clases;
    }
    if (arguments.length > 2) {
        elemento.textContent = texto;
    }
    return elemento;
}

function obtenerInicialUsuario(usuario) {
    return usuario.nombre.trim().charAt(0).toUpperCase();
}

function obtenerUsuarios() {
    try {
        const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
        return Array.isArray(usuarios) ? usuarios : [];
    } catch (error) {
        return [];
    }
}

function urlPerfilPublico(nombreUsuario) {
    return `/usuario/${encodeURIComponent(nombreUsuario)}/`;
}

function crearAvatarMini(usuario, nombreUsuario) {
    const avatar = crearElemento('span', 'avatar-autor');
    if (usuario && usuario.foto_perfil) {
        const imagen = crearElemento('img');
        imagen.src = usuario.foto_perfil;
        imagen.alt = '';
        avatar.appendChild(imagen);
    } else {
        const nombre = (usuario && usuario.nombre) || nombreUsuario || '?';
        avatar.textContent = nombre.trim().charAt(0).toUpperCase();
    }
    return avatar;
}

// Línea "Creado por @usuario" con enlace a su perfil público.
function crearAutorPlan(nombreUsuario) {
    const autor = crearElemento('p', 'autor-plan', 'Creado por ');
    const usuario = obtenerUsuarios().find(cuenta => cuenta.usuario === nombreUsuario);
    const enlace = crearElemento('a', 'enlace-autor');
    enlace.href = urlPerfilPublico(nombreUsuario);
    enlace.append(crearAvatarMini(usuario, nombreUsuario), crearElemento('span', '', `@${nombreUsuario}`));
    autor.appendChild(enlace);
    return autor;
}

function obtenerUsuarioActual() {
    const nombreUsuario = localStorage.getItem(CLAVE_USUARIO_ACTUAL);
    if (!nombreUsuario) {
        return null;
    }

    try {
        const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
        return usuarios.find(usuario => usuario.usuario === nombreUsuario) || null;
    } catch (error) {
        return null;
    }
}

function obtenerBusquedasRecientes() {
    try {
        const busquedas = JSON.parse(localStorage.getItem(CLAVE_BUSQUEDAS) || '[]');
        return Array.isArray(busquedas) ? busquedas : [];
    } catch (error) {
        return [];
    }
}

function guardarBusquedaReciente(texto) {
    const consulta = texto.trim();
    if (!consulta) {
        return;
    }

    const busquedas = obtenerBusquedasRecientes().filter(
        (item) => item.toLowerCase() !== consulta.toLowerCase()
    );
    busquedas.unshift(consulta);
    localStorage.setItem(CLAVE_BUSQUEDAS, JSON.stringify(busquedas.slice(0, 3)));
}

function obtenerVistosRecientemente() {
    try {
        const vistos = JSON.parse(localStorage.getItem(CLAVE_VISTOS) || '[]');
        return Array.isArray(vistos) ? vistos : [];
    } catch (error) {
        return [];
    }
}

function registrarVistoReciente(actividad) {
    if (!actividad || actividad.id === undefined) {
        return;
    }

    const vistos = obtenerVistosRecientemente().filter((item) => item.id !== actividad.id);
    vistos.unshift(actividad);
    localStorage.setItem(CLAVE_VISTOS, JSON.stringify(vistos.slice(0, 6)));
}

function tieneFechaPlan(valor) {
    return typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}[T ]/.test(valor);
}

function formatearFechaHoraPlan(valor) {
    const fechaHora = String(valor || '');
    if (!tieneFechaPlan(fechaHora)) {
        return fechaHora.split(/[T ]/).pop().slice(0, 5);
    }

    const fecha = new Date(fechaHora);
    return Number.isNaN(fecha.getTime())
        ? fechaHora
        : fecha.toLocaleString('es-ES', {dateStyle: 'medium', timeStyle: 'short'});
}

function formatearPrecioPlan(plan) {
    if (plan.gratis) {
        return 'Gratis';
    }
    if (plan.precio === undefined || plan.precio === null || plan.precio === '') {
        return null;
    }

    const precio = Number(plan.precio);
    return Number.isFinite(precio)
        ? (precio === 0 ? 'Gratis' : `${precio.toFixed(2)} €`)
        : null;
}

function obtenerUrlImagenSegura(valor) {
    if (!valor) {
        return '';
    }

    try {
        const direccion = new URL(valor);
        return ['http:', 'https:'].includes(direccion.protocol) ? direccion.href : '';
    } catch (error) {
        return '';
    }
}

function normalizarIdsPlanes(planes) {
    let siguienteId = planes.reduce((idMaximo, plan) =>
        Number.isInteger(plan.id) && plan.id > idMaximo ? plan.id : idMaximo, 3
    );
    planes.forEach((plan) => {
        if (!plan.descripcion_larga) {
            plan.descripcion_larga = plan.descripcion || '';
        }
        if (!Number.isInteger(plan.id) || plan.id <= 3) {
            siguienteId += 1;
            plan.id = siguienteId;
        }
    });
}

function obtenerNombreCategoria(valor) {
    return NOMBRES_CATEGORIAS[valor] || valor;
}

function obtenerPlanes() {
    let planes = [];
    try {
        const planesGuardados = JSON.parse(localStorage.getItem(CLAVE_PLANES) || '[]');
        if (Array.isArray(planesGuardados)) {
            planes = planesGuardados;
        }
    } catch (error) {
        console.error('No se pudieron leer los planes guardados.', error);
    }

    normalizarIdsPlanes(planes);
    localStorage.setItem(CLAVE_PLANES, JSON.stringify(planes));
    return planes;
}

function obtenerLikesPlan(plan) {
    return Array.isArray(plan.likes) ? plan.likes : [];
}

function textoContadorLikes(total) {
    return `♥ ${total} me gusta`;
}

// Da o quita el like del usuario a un plan y devuelve el estado nuevo.
function alternarLikePlan(idPlan, nombreUsuario) {
    const planes = obtenerPlanes();
    const plan = planes.find(elemento => elemento.id === idPlan);
    if (!plan || plan.usuario === nombreUsuario) {
        return null;
    }

    const likes = obtenerLikesPlan(plan).filter(usuario => usuario !== nombreUsuario);
    const leGusta = likes.length === obtenerLikesPlan(plan).length;
    if (leGusta) {
        likes.push(nombreUsuario);
    }
    plan.likes = likes;
    localStorage.setItem(CLAVE_PLANES, JSON.stringify(planes));
    return {leGusta, total: likes.length};
}

// Contador de likes visible para todos y botón solo para otros usuarios.
function crearZonaLikes(plan) {
    const zona = crearElemento('div', 'likes-plan');
    const likes = obtenerLikesPlan(plan);
    const contador = crearElemento('span', 'contador-likes', textoContadorLikes(likes.length));
    contador.setAttribute('aria-live', 'polite');

    const esPropio = usuarioActual && usuarioActual.usuario === plan.usuario;
    if (!esPropio) {
        const leGusta = Boolean(usuarioActual) && likes.includes(usuarioActual.usuario);
        const boton = crearElemento('button', 'boton-favorito', leGusta ? '♥ Quitar me gusta' : '♡ Me gusta');
        boton.type = 'button';
        boton.classList.toggle('favorito-activo', leGusta);
        boton.addEventListener('click', () => {
            if (!usuarioActual) {
                window.location.href = '/login/';
                return;
            }
            const resultado = alternarLikePlan(plan.id, usuarioActual.usuario);
            if (!resultado) {
                return;
            }
            boton.classList.toggle('favorito-activo', resultado.leGusta);
            boton.textContent = resultado.leGusta ? '♥ Quitar me gusta' : '♡ Me gusta';
            contador.textContent = textoContadorLikes(resultado.total);
            mostrarToast(
                resultado.leGusta ? 'Te gusta este plan.' : 'Ya no te gusta este plan.',
                resultado.leGusta
            );
        });
        zona.appendChild(boton);
    }
    zona.appendChild(contador);
    return zona;
}

function crearTarjetaPlan(
    plan,
    {nombreCategoria = obtenerNombreCategoria(plan.categoria), sePuedeEliminar = false} = {}
) {
    const articulo = crearElemento('article', 'tarjeta tarjeta-plan');
    const insignia = crearElemento('span', 'insignia', nombreCategoria);
    const titulo = crearElemento('h3', '', plan.titulo);
    const detalles = crearElemento('dl', 'detalles-plan');
    const filas = [
        [tieneFechaPlan(plan.fecha_hora) ? 'Fecha y hora' : 'Hora', formatearFechaHoraPlan(plan.fecha_hora)],
        ['Ubicación', plan.ubicacion],
    ];
    const precio = formatearPrecioPlan(plan);
    if (precio !== null) {
        filas.push(['Precio', precio]);
    }
    filas.forEach(([etiqueta, valor]) => {
        const fila = crearElemento('div');
        fila.append(
            crearElemento('dt', '', etiqueta),
            crearElemento('dd', '', valor)
        );
        detalles.appendChild(fila);
    });

    const descripcion = crearElemento('p', 'descripcion-tarjeta', plan.descripcion);
    const enlace = crearElemento('a', 'enlace-tarjeta', 'Ver plan →');
    enlace.href = `/plan/${plan.id}/`;

    articulo.append(insignia, titulo);
    if (plan.usuario) {
        articulo.appendChild(crearAutorPlan(plan.usuario));
    }
    articulo.append(detalles, descripcion);
    if (plan.usuario) {
        articulo.appendChild(crearZonaLikes(plan));
    }
    articulo.appendChild(enlace);
    if (sePuedeEliminar) {
        const botonEliminar = crearElemento(
            'button',
            'boton boton-peligro boton-eliminar-plan',
            'Borrar actividad'
        );
        botonEliminar.type = 'button';
        botonEliminar.dataset.deletePlan = String(plan.id);
        articulo.appendChild(botonEliminar);
    }

    const urlImagen = obtenerUrlImagenSegura(plan.imagen_url);
    if (urlImagen) {
        const imagen = crearElemento('img', 'imagen-plan');
        imagen.src = urlImagen;
        imagen.alt = plan.titulo;
        imagen.loading = 'lazy';
        imagen.referrerPolicy = 'no-referrer';
        articulo.insertBefore(imagen, articulo.firstChild);
    }

    return articulo;
}

function borrarPlan(idPlan, usuario) {
    const planes = obtenerPlanes();
    const indicePlan = planes.findIndex(plan =>
        plan.id === idPlan && plan.usuario === usuario
    );
    if (indicePlan < 0) {
        return;
    }

    planes.splice(indicePlan, 1);
    localStorage.setItem(CLAVE_PLANES, JSON.stringify(planes));
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_USUARIO_ACTUAL);
    window.location.href = '/login/';
}

const usuarioActual = obtenerUsuarioActual();

document.querySelectorAll('[data-create-plan]').forEach((formulario) => {
    const campoPrecio = formulario.querySelector('[name="precio"]');
    const campoGratis = formulario.querySelector('[name="gratis"]');
    if (campoPrecio && campoGratis) {
        const actualizarCampoPrecio = () => {
            campoPrecio.disabled = campoGratis.checked;
            campoPrecio.required = !campoGratis.checked;
            if (campoGratis.checked) {
                campoPrecio.value = '';
            }
        };
        campoGratis.addEventListener('change', actualizarCampoPrecio);
        actualizarCampoPrecio();
    }

    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        if (!usuarioActual) {
            window.location.href = '/login/';
            return;
        }

        const mensaje = formulario.querySelector('[data-plan-message]');
        try {
            const datosFormulario = new FormData(formulario);
            const gratis = datosFormulario.get('gratis') === 'on';
            const precioIntroducido = datosFormulario.get('precio');
            const precio = gratis ? 0 : Number(precioIntroducido);
            const imagenUrl = String(datosFormulario.get('imagen_url') || '').trim();
            if (!gratis && (precioIntroducido === null || precioIntroducido === '' || !Number.isFinite(precio) || precio < 0)) {
                mensaje.textContent = 'Indica un precio válido o marca que el plan es gratuito.';
                return;
            }
            if (imagenUrl && !obtenerUrlImagenSegura(imagenUrl)) {
                mensaje.textContent = 'La imagen debe usar una URL http o https válida.';
                return;
            }

            const planes = obtenerPlanes();
            const id = planes.reduce((idMaximo, plan) => Math.max(idMaximo, plan.id), 3) + 1;
            planes.push({
                id,
                usuario: usuarioActual.usuario,
                titulo: datosFormulario.get('titulo'),
                categoria: datosFormulario.get('categoria'),
                fecha_hora: datosFormulario.get('fecha_hora'),
                ubicacion: datosFormulario.get('ubicacion'),
                descripcion: datosFormulario.get('descripcion'),
                descripcion_larga: datosFormulario.get('descripcion_larga'),
                precio,
                gratis: gratis || precio === 0,
                imagen_url: imagenUrl,
            });
            localStorage.setItem(CLAVE_PLANES, JSON.stringify(planes));
            window.location.href = '/';
        } catch (error) {
            mensaje.textContent = 'No se pudo guardar el plan en este navegador.';
        }
    });
});

const paginaInicio = document.querySelector('[data-home-page]');
if (paginaInicio && usuarioActual) {
    const tituloInicio = document.querySelector('[data-home-title]');
    const saludoInvitado = document.querySelector('[data-guest-greeting]');
    if (tituloInicio) {
        const bienvenida = usuarioActual.genero === 'Femenino' ? 'bienvenida' : 'bienvenido';
        tituloInicio.textContent = `Hola, ${usuarioActual.usuario}, ${bienvenida}`;
    }
    if (saludoInvitado) {
        saludoInvitado.hidden = true;
    }
}

const campoBuscador = document.querySelector('[data-search-input]');
if (paginaInicio && campoBuscador) {
    const seccionBuscador = document.querySelector('[data-search-section]');
    const botonBuscadorToggle = document.querySelector('[data-search-toggle]');
    const buscadorDesplegable = document.querySelector('[data-search-expand]');
    const panelBuscador = document.querySelector('[data-search-panel]');
    const botonLimpiarBuscador = document.querySelector('[data-search-clear]');
    const datosActividadesElemento = document.getElementById('datos-actividades');
    let actividadesDisponibles = [];
    try {
        actividadesDisponibles = datosActividadesElemento
            ? JSON.parse(datosActividadesElemento.textContent)
            : [];
    } catch (error) {
        actividadesDisponibles = [];
    }

    const crearResultadoBusqueda = (actividad) => {
        const enlace = crearElemento('a', 'resultado-buscador');
        enlace.href = `/actividad?id=${actividad.id}`;
        enlace.append(
            crearElemento('span', 'resultado-buscador-nombre', actividad.nombre),
            crearElemento('span', 'etiqueta-categoria', actividad.categoria)
        );
        enlace.addEventListener('click', () => guardarBusquedaReciente(campoBuscador.value));
        return enlace;
    };

    const mostrarBusquedasRecientes = () => {
        const busquedas = obtenerBusquedasRecientes();
        panelBuscador.replaceChildren();
        if (!busquedas.length) {
            panelBuscador.hidden = true;
            return;
        }

        panelBuscador.appendChild(
            crearElemento('p', 'panel-buscador-titulo', 'Búsquedas recientes')
        );
        busquedas.forEach((texto) => {
            const boton = crearElemento('button', 'sugerencia-buscador', texto);
            boton.type = 'button';
            boton.addEventListener('click', () => {
                campoBuscador.value = texto;
                filtrarActividades(texto);
                campoBuscador.focus();
            });
            panelBuscador.appendChild(boton);
        });
        panelBuscador.hidden = false;
    };

    const filtrarActividades = (texto) => {
        botonLimpiarBuscador.hidden = !texto;
        const consulta = texto.trim().toLowerCase();
        if (!consulta) {
            mostrarBusquedasRecientes();
            return;
        }

        const coincidencias = actividadesDisponibles.filter((actividad) =>
            actividad.nombre.toLowerCase().includes(consulta)
        );
        panelBuscador.replaceChildren();
        if (!coincidencias.length) {
            panelBuscador.appendChild(
                crearElemento('p', 'panel-buscador-vacio', 'No se encontraron actividades.')
            );
        } else {
            coincidencias.forEach((actividad) =>
                panelBuscador.appendChild(crearResultadoBusqueda(actividad))
            );
        }
        panelBuscador.hidden = false;
    };

    campoBuscador.addEventListener('input', () => filtrarActividades(campoBuscador.value));
    campoBuscador.addEventListener('focus', () => filtrarActividades(campoBuscador.value));
    campoBuscador.addEventListener('keydown', (evento) => {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            guardarBusquedaReciente(campoBuscador.value);
            mostrarBusquedasRecientes();
        }
    });
    botonLimpiarBuscador.addEventListener('click', () => {
        campoBuscador.value = '';
        campoBuscador.focus();
        filtrarActividades('');
    });

    const abrirBuscador = () => {
        buscadorDesplegable.hidden = false;
        botonBuscadorToggle.setAttribute('aria-expanded', 'true');
    };
    const cerrarBuscador = () => {
        buscadorDesplegable.hidden = true;
        panelBuscador.hidden = true;
        botonBuscadorToggle.setAttribute('aria-expanded', 'false');
    };

    botonBuscadorToggle.addEventListener('click', () => {
        if (buscadorDesplegable.hidden) {
            abrirBuscador();
            campoBuscador.focus();
        } else {
            cerrarBuscador();
        }
    });
    seccionBuscador.addEventListener('mouseenter', abrirBuscador);
    seccionBuscador.addEventListener('mouseleave', () => {
        if (document.activeElement !== campoBuscador) {
            cerrarBuscador();
        }
    });
    document.addEventListener('click', (evento) => {
        if (!evento.target.closest('[data-search-section]')) {
            cerrarBuscador();
        }
    });
}

const seccionVistosRecientes = document.querySelector('[data-recent-views-section]');
if (paginaInicio && seccionVistosRecientes) {
    const vistos = obtenerVistosRecientemente();
    if (vistos.length) {
        const listaVistos = document.querySelector('[data-recent-views-list]');
        vistos.forEach((actividad) => {
            const articulo = crearElemento('article', 'tarjeta tarjeta-actividad');
            articulo.append(
                crearElemento('span', 'insignia', actividad.categoria),
                crearElemento('h3', '', actividad.nombre),
                crearElemento('p', 'descripcion-tarjeta', actividad.descripcion)
            );
            const enlace = crearElemento('a', 'enlace-tarjeta', 'Ver actividad →');
            enlace.href = `/actividad?id=${actividad.id}`;
            articulo.appendChild(enlace);
            listaVistos.appendChild(articulo);
        });
        seccionVistosRecientes.hidden = false;
    }
}

const datosActividadVistaElemento = document.getElementById('datos-actividad-vista');
if (datosActividadVistaElemento) {
    try {
        registrarVistoReciente(JSON.parse(datosActividadVistaElemento.textContent));
    } catch (error) {
        console.error('No se pudo registrar la actividad vista.', error);
    }
}

const contenedorPlanesLocales = document.querySelector('[data-local-plans]');
if (paginaInicio && contenedorPlanesLocales) {
    const planes = obtenerPlanes();
    const mensajePlanesVacios = contenedorPlanesLocales.querySelector('[data-local-plans-empty]');
    if (planes.length && mensajePlanesVacios) {
        mensajePlanesVacios.remove();
    }

    planes.forEach((plan) => {
        contenedorPlanesLocales.appendChild(crearTarjetaPlan(plan));
    });

    const cantidadPlanes = document.querySelector('[data-home-plan-count]');
    cantidadPlanes.textContent = Number(cantidadPlanes.dataset.staticCount) + planes.length;

    const listaCategorias = document.querySelector('[data-home-category-list]');
    const categorias = new Set(
        Array.from(listaCategorias.querySelectorAll('.etiqueta-categoria'), etiquetaCategoria => etiquetaCategoria.textContent.trim())
    );
    planes.forEach((plan) => {
        const etiqueta = obtenerNombreCategoria(plan.categoria);
        if (categorias.has(etiqueta)) {
            return;
        }

        categorias.add(etiqueta);
        const etiquetaCategoria = document.createElement('span');
        etiquetaCategoria.className = 'etiqueta-categoria';
        etiquetaCategoria.textContent = etiqueta;
        listaCategorias.appendChild(etiquetaCategoria);
    });
    document.querySelector('[data-home-category-count]').textContent = categorias.size;
}

const paginaCategorias = document.querySelector('[data-categories-page]');
if (paginaCategorias) {
    const planes = obtenerPlanes();

    const seccionesCategorias = Array.from(
        paginaCategorias.querySelectorAll('[data-category-section]')
    );
    planes.forEach((plan) => {
        const seccion = seccionesCategorias.find(
            elemento => elemento.dataset.categorySection === plan.categoria
        );
        if (!seccion) {
            return;
        }

        seccion
            .querySelector('[data-category-plan-list]')
            .appendChild(crearTarjetaPlan(plan, {nombreCategoria: seccion.dataset.categoryLabel}));
    });

    seccionesCategorias.forEach((seccion) => {
        const mensajeVacio = seccion.querySelector('[data-category-empty]');
        mensajeVacio.hidden = seccion.querySelectorAll('.tarjeta').length > 0;
    });

    // Filtro por categoría sin recargar la página.
    const filtros = Array.from(document.querySelectorAll('[data-category-filter]'));
    const aplicarFiltro = (categoria) => {
        seccionesCategorias.forEach((seccion) => {
            seccion.hidden = Boolean(categoria) && seccion.dataset.categorySection !== categoria;
        });
        filtros.forEach((filtro) => {
            const activo = filtro.dataset.categoryFilter === categoria;
            filtro.classList.toggle('etiqueta-categoria-activa', activo);
            if (activo) {
                filtro.setAttribute('aria-current', 'true');
            } else {
                filtro.removeAttribute('aria-current');
            }
        });
        document.querySelectorAll('[data-favorite-form] [name="next"]').forEach((campo) => {
            campo.value = categoria ? `/categorias/?categoria=${categoria}` : '/categorias/';
        });
    };
    filtros.forEach((filtro) => {
        filtro.addEventListener('click', (evento) => {
            evento.preventDefault();
            const categoria = filtro.dataset.categoryFilter;
            aplicarFiltro(categoria);
            history.replaceState(null, '', categoria ? `?categoria=${categoria}` : window.location.pathname);
        });
    });
}

// Perfil público de otro usuario (solo lectura).
const datosPerfilPublico = document.getElementById('datos-perfil-publico');
if (datosPerfilPublico) {
    const nombreUsuario = JSON.parse(datosPerfilPublico.textContent);
    const usuario = obtenerUsuarios().find(cuenta => cuenta.usuario === nombreUsuario);
    const planesUsuario = obtenerPlanes().filter(plan => plan.usuario === nombreUsuario);

    if (!usuario && !planesUsuario.length) {
        document.querySelector('[data-public-not-found]').hidden = false;
        document.querySelector('[data-public-heading]').textContent = 'Error 404';
        document.querySelector('[data-public-subtitle]').textContent =
            `El usuario @${nombreUsuario} no existe.`;
        document.title = 'Usuario no encontrado - Plan&Go';
    } else {
        const nombreVisible = (usuario && usuario.nombre) || nombreUsuario;
        const fotoPublica = document.querySelector('[data-public-photo]');
        const inicialPublica = document.querySelector('[data-public-initial]');
        if (usuario && usuario.foto_perfil) {
            fotoPublica.src = usuario.foto_perfil;
            fotoPublica.hidden = false;
            inicialPublica.hidden = true;
        } else {
            inicialPublica.textContent = nombreVisible.trim().charAt(0).toUpperCase();
        }
        document.querySelector('[data-public-name]').textContent = nombreVisible;
        document.querySelector('[data-public-username]').textContent = nombreUsuario;
        document.querySelector('[data-public-full-name]').textContent = nombreVisible;
        document.querySelector('[data-public-plan-count]').textContent = planesUsuario.length;

        const contenedorPlanesPublicos = document.querySelector('[data-public-plans]');
        if (planesUsuario.length) {
            document.querySelector('[data-public-plans-empty]').remove();
        }
        planesUsuario.forEach((plan) => {
            const tarjeta = crearTarjetaPlan(plan);
            tarjeta.querySelector('.autor-plan')?.remove();
            contenedorPlanesPublicos.appendChild(tarjeta);
        });

        if (usuarioActual && usuarioActual.usuario === nombreUsuario) {
            document.querySelector('[data-public-own-profile]').hidden = false;
        }
        document.querySelector('[data-public-profile]').hidden = false;
    }
}

function mostrarToast(texto, esFavorito = true) {
    document.querySelectorAll('[data-toast]').forEach((toast) => toast.remove());

    const clases = esFavorito ? 'toast-favorito' : 'toast-favorito toast-favorito-quitado';
    const toast = crearElemento('p', clases, texto);
    toast.setAttribute('role', 'status');
    toast.setAttribute('data-toast', '');
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

document.querySelectorAll('[data-favorite-form]').forEach((formulario) => {
    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();

        const boton = formulario.querySelector('.boton-favorito');
        fetch(formulario.action, {
            method: 'POST',
            headers: {'X-Requested-With': 'XMLHttpRequest'},
            body: new FormData(formulario),
        })
            .then((respuesta) => respuesta.json())
            .then((datos) => {
                boton.classList.toggle('favorito-activo', datos.favorito);
                boton.textContent = datos.favorito ? '♥ Quitar me gusta' : '♡ Me gusta';
                mostrarToast(datos.mensaje, datos.favorito);
            })
            .catch(() => {
                formulario.submit();
            });
    });
});

document.querySelectorAll('[data-toast]').forEach((toast) => {
    setTimeout(() => toast.remove(), 3000);
});

document.querySelectorAll('[data-create-activity]').forEach((enlace) => {
    enlace.addEventListener('click', (evento) => {
        if (!usuarioActual) {
            evento.preventDefault();
            window.location.href = '/login/';
        }
    });
});

document.querySelectorAll('[data-account-links]').forEach((navegacion) => {
    if (!usuarioActual) {
        return;
    }

    const enlacePerfil = crearElemento('a', 'enlace-perfil-cuenta');
    enlacePerfil.href = '/perfil/';
    enlacePerfil.setAttribute('aria-label', `Perfil de ${usuarioActual.usuario}`);

    const avatar = crearElemento('span', 'avatar-cuenta');
    if (usuarioActual.foto_perfil) {
        const imagen = crearElemento('img');
        imagen.src = usuarioActual.foto_perfil;
        imagen.alt = '';
        avatar.appendChild(imagen);
    } else {
        avatar.textContent = obtenerInicialUsuario(usuarioActual);
    }

    const nombreUsuario = crearElemento('span', '', usuarioActual.usuario);
    enlacePerfil.append(avatar, nombreUsuario);
    navegacion.replaceChildren(enlacePerfil);
});

const contenidoPrivado = document.querySelector('[data-private-content]');
if (contenidoPrivado) {
    const mensajePrivado = document.querySelector('[data-private-message]');

    if (!usuarioActual) {
        window.location.replace('/login/');
    } else {
        document.querySelector('[data-profile-initial]').textContent =
            obtenerInicialUsuario(usuarioActual);
        const fotoPerfil = document.querySelector('[data-profile-photo]');
        const inicialPerfil = document.querySelector('[data-profile-initial]');
        const campoFoto = document.querySelector('[data-profile-photo-input]');
        const mensajeFoto = document.querySelector('[data-profile-photo-message]');
        if (usuarioActual.foto_perfil && fotoPerfil) {
            fotoPerfil.src = usuarioActual.foto_perfil;
            fotoPerfil.hidden = false;
            inicialPerfil.hidden = true;
        }

        if (campoFoto) {
            campoFoto.addEventListener('change', () => {
                const archivo = campoFoto.files[0];
                if (!archivo) {
                    return;
                }

                if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
                    mensajeFoto.textContent = 'Elige una imagen JPG, PNG o WebP.';
                    campoFoto.value = '';
                    return;
                }
                if (archivo.size > 10 * 1024 * 1024) {
                    mensajeFoto.textContent = 'La imagen debe ocupar menos de 10 MB.';
                    campoFoto.value = '';
                    return;
                }

                const lector = new FileReader();
                lector.onerror = () => {
                    mensajeFoto.textContent = 'No se pudo leer la imagen.';
                    campoFoto.value = '';
                };
                lector.onload = () => {
                    const imagen = new Image();
                    imagen.onerror = () => {
                        mensajeFoto.textContent = 'No se pudo procesar la imagen.';
                        campoFoto.value = '';
                    };
                    imagen.onload = () => {
                        const lienzo = document.createElement('canvas');
                        const lado = Math.min(imagen.naturalWidth, imagen.naturalHeight);
                        const contexto = lienzo.getContext('2d');
                        if (!lado || !contexto) {
                            mensajeFoto.textContent = 'No se pudo procesar la imagen.';
                            campoFoto.value = '';
                            return;
                        }

                        lienzo.width = 256;
                        lienzo.height = 256;
                        contexto.drawImage(
                            imagen,
                            (imagen.naturalWidth - lado) / 2,
                            (imagen.naturalHeight - lado) / 2,
                            lado,
                            lado,
                            0,
                            0,
                            256,
                            256
                        );

                        try {
                            const foto = lienzo.toDataURL('image/jpeg', 0.8);
                            const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
                            const cuenta = usuarios.find(usuario => usuario.usuario === usuarioActual.usuario);
                            if (!cuenta) {
                                mensajeFoto.textContent = 'No se encontró la cuenta actual.';
                                return;
                            }

                            cuenta.foto_perfil = foto;
                            localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
                            usuarioActual.foto_perfil = foto;
                            fotoPerfil.src = foto;
                            fotoPerfil.hidden = false;
                            inicialPerfil.hidden = true;
                            mensajeFoto.textContent = 'Foto de perfil guardada en este navegador.';
                        } catch (error) {
                            mensajeFoto.textContent = 'No se pudo guardar la foto; comprueba el espacio disponible.';
                        }
                        campoFoto.value = '';
                    };
                    imagen.src = lector.result;
                };
                lector.readAsDataURL(archivo);
            });
        }

        document.querySelector('[data-profile-name]').textContent =
            usuarioActual.nombre;
        document.querySelector('[data-profile-username]').textContent =
            usuarioActual.usuario;
        document.querySelector('[data-profile-full-name]').textContent =
            usuarioActual.nombre;
        document.querySelector('[data-profile-gender]').textContent =
            usuarioActual.genero;
        document.querySelector('[data-profile-birth-year]').textContent =
            usuarioActual.anio_nacimiento;

        const campoUsuario = document.querySelector('[name="nuevo_usuario"]');
        if (campoUsuario) {
            campoUsuario.value = usuarioActual.usuario;
        }

        const contenedorPlanes = document.querySelector('[data-profile-plans]');
        const mensajeVacio = document.querySelector('[data-profile-plans-empty]');
        const misPlanes = obtenerPlanes().filter(plan => plan.usuario === usuarioActual.usuario);

        if (misPlanes.length > 0 && mensajeVacio) {
            mensajeVacio.remove();
        }

        misPlanes.forEach((plan) => {
            const tarjeta = crearTarjetaPlan(plan, {sePuedeEliminar: true});
            tarjeta.querySelector('.autor-plan')?.remove();
            contenedorPlanes.appendChild(tarjeta);
        });

        contenidoPrivado.hidden = false;
        if (mensajePrivado) {
            mensajePrivado.hidden = true;
        }
    }
}

document.querySelectorAll('[data-logout]').forEach((boton) => {
    boton.addEventListener('click', cerrarSesion);
});

document.querySelectorAll('[data-delete-account]').forEach((boton) => {
    boton.addEventListener('click', () => {
        if (!usuarioActual) {
            window.location.replace('/login/');
            return;
        }

        const nombreUsuario = usuarioActual.usuario;
        const confirmacion = window.confirm(
            `¿Eliminar la cuenta "${nombreUsuario}"? También se borrarán tus actividades de este navegador. Esta acción no se puede deshacer.`
        );
        if (!confirmacion) {
            return;
        }

        const mensaje = document.querySelector('[data-delete-account-message]');
        try {
            const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
            const planes = JSON.parse(localStorage.getItem(CLAVE_PLANES) || '[]');
            if (![usuarios, planes].every(Array.isArray)) {
                throw new Error('Los datos guardados no tienen el formato esperado.');
            }

            localStorage.setItem(
                CLAVE_USUARIOS,
                JSON.stringify(usuarios.filter(cuenta => cuenta.usuario !== nombreUsuario))
            );
            const planesRestantes = planes.filter(plan => plan.usuario !== nombreUsuario);
            planesRestantes.forEach((plan) => {
                if (Array.isArray(plan.likes)) {
                    plan.likes = plan.likes.filter(usuario => usuario !== nombreUsuario);
                }
            });
            localStorage.setItem(CLAVE_PLANES, JSON.stringify(planesRestantes));
            localStorage.removeItem(CLAVE_USUARIO_ACTUAL);
            window.location.replace('/');
        } catch (error) {
            mensaje.textContent = 'No se pudo eliminar la cuenta y sus datos guardados.';
        }
    });
});

// Sector: actualiza solo el usuario en localStorage.
document.querySelectorAll('[data-edit-username]').forEach((formulario) => {
    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();

        if (!usuarioActual) {
            window.location.replace('/login/');
            return;
        }

        const usuarioAnterior = usuarioActual.usuario;
        const nuevoUsuario = formulario.querySelector('[name="nuevo_usuario"]').value.trim();
        const mensaje = formulario.querySelector('[data-edit-username-message]');

        if (!nuevoUsuario) {
            mensaje.textContent = 'Escribe un usuario.';
            return;
        }

        try {
            const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
            const repetido = usuarios.find(usuario =>
                usuario.usuario !== usuarioAnterior &&
                usuario.usuario.toLowerCase() === nuevoUsuario.toLowerCase()
            );

            if (repetido) {
                mensaje.textContent = 'Ese usuario ya está registrado.';
                return;
            }

            const cuenta = usuarios.find(usuario => usuario.usuario === usuarioAnterior);
            cuenta.usuario = nuevoUsuario;
            localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
            localStorage.setItem(CLAVE_USUARIO_ACTUAL, nuevoUsuario);

            const planes = JSON.parse(localStorage.getItem(CLAVE_PLANES) || '[]');
            planes.forEach((plan) => {
                if (plan.usuario === usuarioAnterior) {
                    plan.usuario = nuevoUsuario;
                }
                if (Array.isArray(plan.likes)) {
                    plan.likes = plan.likes.map(usuario =>
                        usuario === usuarioAnterior ? nuevoUsuario : usuario
                    );
                }
            });
            localStorage.setItem(CLAVE_PLANES, JSON.stringify(planes));

            mensaje.textContent = 'Usuario actualizado correctamente.';
            window.location.reload();
        } catch (error) {
            mensaje.textContent = 'No se pudo actualizar el usuario.';
        }
    });
});

// Sector: actualiza solo la contraseña en localStorage.
document.querySelectorAll('[data-edit-password]').forEach((formulario) => {
    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();

        if (!usuarioActual) {
            window.location.replace('/login/');
            return;
        }

        const nuevaContrasena = formulario.querySelector('[name="nueva_contrasena"]').value;
        const mensaje = formulario.querySelector('[data-edit-password-message]');
        if (!nuevaContrasena) {
            mensaje.textContent = 'Escribe una contraseña.';
            return;
        }

        try {
            const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
            const cuenta = usuarios.find(usuario => usuario.usuario === usuarioActual.usuario);
            cuenta.contrasena = nuevaContrasena;
            localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));

            mensaje.textContent = 'Contraseña actualizada correctamente.';
            formulario.reset();
        } catch (error) {
            mensaje.textContent = 'No se pudo actualizar la contraseña.';
        }
    });
});

// Sector: borra una actividad publicada por el usuario conectado.
document.querySelectorAll('[data-delete-plan]').forEach((boton) => {
    boton.addEventListener('click', () => {
        if (!usuarioActual) {
            return;
        }

        if (!window.confirm('¿Seguro que quieres borrar esta actividad? Esta acción no se puede deshacer.')) {
            return;
        }

        borrarPlan(Number(boton.dataset.deletePlan), usuarioActual.usuario);
        window.location.reload();
    });
});
