const CLAVE_USUARIOS = 'plango_usuarios';
const CLAVE_USUARIO_ACTUAL = 'plango_usuario_actual';
const CLAVE_PLANES = 'plango_planes';
const CLAVE_FAVORITOS = 'plango_favoritos';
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

function obtenerFavoritos() {
    try {
        const favoritos = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || '[]');
        return Array.isArray(favoritos) ? favoritos : [];
    } catch (error) {
        return [];
    }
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
    const idsMigrados = new Map();
    planes.forEach((plan) => {
        if (!plan.descripcion_larga) {
            plan.descripcion_larga = plan.descripcion || '';
        }
        if (!Number.isInteger(plan.id) || plan.id <= 3) {
            const idAnterior = plan.id;
            siguienteId += 1;
            plan.id = siguienteId;
            if (Number.isInteger(idAnterior)) {
                idsMigrados.set(idAnterior, plan.id);
            }
        }
    });

    if (idsMigrados.size > 0) {
        let favoritos = [];
        try {
            favoritos = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || '[]');
        } catch (error) {
            console.error('No se pudieron migrar los favoritos de los planes.', error);
            return;
        }
        favoritos.forEach((favorito) => {
            const coincidencia = /^plan-(\d+)$/.exec(favorito.id);
            if (coincidencia && idsMigrados.has(Number(coincidencia[1]))) {
                favorito.id = `plan-${idsMigrados.get(Number(coincidencia[1]))}`;
            }
        });
        localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(favoritos));
    }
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
    const botonFavorito = crearElemento('button', 'boton-favorito');
    botonFavorito.type = 'button';
    botonFavorito.dataset.likeActivity = '';
    botonFavorito.dataset.activityId = `plan-${plan.id}`;
    botonFavorito.dataset.activityName = plan.titulo;
    botonFavorito.dataset.activityDescription = plan.descripcion;
    botonFavorito.hidden = !usuarioActual;
    botonFavorito.innerHTML = '<span aria-hidden="true">♥</span> Me gusta';

    const enlace = crearElemento('a', 'enlace-tarjeta', 'Ver plan →');
    enlace.href = `/plan/${plan.id}/`;

    articulo.append(insignia, titulo, detalles, descripcion, botonFavorito, enlace);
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

    const favoritos = obtenerFavoritos();
    localStorage.setItem(
        CLAVE_FAVORITOS,
        JSON.stringify(favoritos.filter(favorito => favorito.id !== `plan-${idPlan}`))
    );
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
        Array.from(listaCategorias.querySelectorAll('.etiqueta-categoria'), etiquetaCategoria => etiquetaCategoria.textContent)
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
}

document.querySelectorAll('[data-create-activity]').forEach((enlace) => {
    enlace.addEventListener('click', (evento) => {
        if (!usuarioActual) {
            evento.preventDefault();
            window.location.href = '/login/';
        }
    });
});

document.querySelectorAll('[data-like-activity]').forEach((boton) => {
    if (!usuarioActual) {
        boton.hidden = true;
        return;
    }

    const idActividad = boton.dataset.activityId;
    const estaMarcado = obtenerFavoritos().some(elemento =>
        elemento.usuario === usuarioActual.usuario && elemento.id === idActividad
    );
    boton.classList.toggle('favorito-activo', estaMarcado);
    boton.textContent = estaMarcado ? '♥ Me gusta' : '♡ Me gusta';

    boton.addEventListener('click', () => {
        const favoritosGuardados = obtenerFavoritos();

        const indiceExistente = favoritosGuardados.findIndex(elemento =>
            elemento.usuario === usuarioActual.usuario && elemento.id === idActividad
        );

        if (indiceExistente >= 0) {
            favoritosGuardados.splice(indiceExistente, 1);
        } else {
            favoritosGuardados.push({
                usuario: usuarioActual.usuario,
                id: idActividad,
                nombre: boton.dataset.activityName,
                descripcion: boton.dataset.activityDescription,
            });
        }

        localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(favoritosGuardados));
        window.location.reload();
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
            contenedorPlanes.appendChild(crearTarjetaPlan(plan, {sePuedeEliminar: true}));
        });

        const contenedorFavoritos = document.querySelector('[data-profile-favorites]');
        const mensajeFavoritosVacios = document.querySelector('[data-profile-favorites-empty]');
        const misFavoritos = obtenerFavoritos().filter(elemento =>
            elemento.usuario === usuarioActual.usuario
        );

        if (misFavoritos.length > 0 && mensajeFavoritosVacios) {
            mensajeFavoritosVacios.remove();
        }

        misFavoritos.forEach((favorito) => {
            const articulo = crearElemento('article', 'tarjeta tarjeta-actividad');
            const titulo = crearElemento('h3', '', favorito.nombre);
            const descripcion = crearElemento('p', 'descripcion-tarjeta', favorito.descripcion);
            const enlace = crearElemento('a', 'enlace-tarjeta', 'Ver actividad →');
            const coincidenciaPlan = /^plan-(\d+)$/.exec(String(favorito.id));
            enlace.href = coincidenciaPlan
                ? `/plan/${coincidenciaPlan[1]}/`
                : `/actividad?id=${encodeURIComponent(favorito.id)}`;

            articulo.append(titulo, descripcion, enlace);
            contenedorFavoritos.appendChild(articulo);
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
            `¿Eliminar la cuenta "${nombreUsuario}"? También se borrarán tus actividades y favoritos de este navegador. Esta acción no se puede deshacer.`
        );
        if (!confirmacion) {
            return;
        }

        const mensaje = document.querySelector('[data-delete-account-message]');
        try {
            const usuarios = JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
            const planes = JSON.parse(localStorage.getItem(CLAVE_PLANES) || '[]');
            const favoritos = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || '[]');
            if (![usuarios, planes, favoritos].every(Array.isArray)) {
                throw new Error('Los datos guardados no tienen el formato esperado.');
            }

            const idsPlanesEliminados = new Set(
                planes
                    .filter(plan => plan.usuario === nombreUsuario)
                    .map(plan => `plan-${plan.id}`)
            );
            localStorage.setItem(
                CLAVE_USUARIOS,
                JSON.stringify(usuarios.filter(cuenta => cuenta.usuario !== nombreUsuario))
            );
            localStorage.setItem(
                CLAVE_PLANES,
                JSON.stringify(planes.filter(plan => plan.usuario !== nombreUsuario))
            );
            localStorage.setItem(
                CLAVE_FAVORITOS,
                JSON.stringify(favoritos.filter(favorito =>
                    favorito.usuario !== nombreUsuario &&
                    !idsPlanesEliminados.has(favorito.id)
                ))
            );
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
            });
            localStorage.setItem(CLAVE_PLANES, JSON.stringify(planes));

            const favoritos = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || '[]');
            favoritos.forEach((favorito) => {
                if (favorito.usuario === usuarioAnterior) {
                    favorito.usuario = nuevoUsuario;
                }
            });
            localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(favoritos));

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
