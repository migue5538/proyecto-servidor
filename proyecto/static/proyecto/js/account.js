const USERS_KEY = 'plango_usuarios';
const CURRENT_USER_KEY = 'plango_usuario_actual';
const PLANES_KEY = 'plango_planes';
const FAVORITOS_KEY = 'plango_favoritos';

// Sector: busca la cuenta que está iniciada actualmente.
function getCurrentUser() {
    // Sector: devuelve el usuario conectado o null si no existe sesión.
    const username = localStorage.getItem(CURRENT_USER_KEY);
    if (!username) {
        return null;
    }

    try {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        return users.find(user => user.usuario === username) || null;
    } catch (error) {
        return null;
    }
}

function normalizePlanIds(planes) {
    let nextId = planes.reduce((maxId, plan) =>
        Number.isInteger(plan.id) && plan.id > maxId ? plan.id : maxId, 3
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
        let favoritos = [];
        try {
            favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
        } catch (error) {
            console.error('No se pudieron migrar los favoritos de los planes.', error);
            return;
        }
        favoritos.forEach((favorito) => {
            const match = /^plan-(\d+)$/.exec(favorito.id);
            if (match && migratedIds.has(Number(match[1]))) {
                favorito.id = `plan-${migratedIds.get(Number(match[1]))}`;
            }
        });
        localStorage.setItem(FAVORITOS_KEY, JSON.stringify(favoritos));
    }
}

function deletePlan(planId, usuario) {
    let planes = [];
    try {
        planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
    } catch (error) {
        return;
    }

    const planIndex = planes.findIndex(plan =>
        plan.id === planId && plan.usuario === usuario
    );
    if (planIndex < 0) {
        return;
    }

    planes.splice(planIndex, 1);
    localStorage.setItem(PLANES_KEY, JSON.stringify(planes));

    let favoritos = [];
    try {
        favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
    } catch (error) {
        favoritos = [];
    }
    localStorage.setItem(
        FAVORITOS_KEY,
        JSON.stringify(favoritos.filter(favorito => favorito.id !== `plan-${planId}`))
    );
}

function logout() {
    // Sector: elimina la sesión y vuelve al login.
    localStorage.removeItem(CURRENT_USER_KEY);
    window.location.href = '/login/';
}

const currentUser = getCurrentUser();

// Sector: muestra un saludo solo cuando existe una sesión iniciada.
const homePage = document.querySelector('[data-home-page]');
if (homePage && currentUser) {
    const greeting = document.querySelector('[data-user-greeting]');
    const guestGreeting = document.querySelector('[data-guest-greeting]');
    if (greeting) {
        greeting.textContent = `Hola, ${currentUser.usuario}.`;
        greeting.hidden = false;
    }
    if (guestGreeting) {
        guestGreeting.hidden = true;
    }
}

// Sector: muestra en inicio los planes creados en localStorage.
const localPlansContainer = document.querySelector('[data-local-plans]');
if (homePage && localPlansContainer) {
    let planes = [];
    try {
        planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
    } catch (error) {
        planes = [];
    }
    normalizePlanIds(planes);
    localStorage.setItem(PLANES_KEY, JSON.stringify(planes));

    localPlansContainer.querySelectorAll('[data-server-plan]').forEach((article) => {
        article.remove();
    });
    const emptyPlansMessage = localPlansContainer.querySelector('[data-local-plans-empty]');
    if (planes.length && emptyPlansMessage) {
        emptyPlansMessage.remove();
    } else if (!planes.length && !emptyPlansMessage) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty-state';
        emptyMessage.textContent = 'Aún no hay planes propuestos. ¡Sé la primera persona en compartir uno!';
        localPlansContainer.appendChild(emptyMessage);
    }

    const usuario = getCurrentUser();
    planes.forEach((plan) => {
        const article = document.createElement('article');
        article.className = 'card plan-card';

        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = plan.categoria;

        const titulo = document.createElement('h3');
        titulo.textContent = plan.titulo;

        const details = document.createElement('dl');
        details.className = 'plan-details';
        details.innerHTML = `
            <div><dt>Hora</dt><dd></dd></div>
            <div><dt>Ubicación</dt><dd></dd></div>
        `;
        details.querySelectorAll('dd')[0].textContent = plan.fecha_hora;
        details.querySelectorAll('dd')[1].textContent = plan.ubicacion;

        const descripcion = document.createElement('p');
        descripcion.className = 'card-description';
        descripcion.textContent = plan.descripcion;

        const like = document.createElement('button');
        like.className = 'like-button';
        like.type = 'button';
        like.dataset.likeActivity = '';
        like.dataset.activityId = `plan-${plan.id}`;
        like.dataset.activityName = plan.titulo;
        like.dataset.activityDescription = plan.descripcion;
        like.hidden = !usuario;
        like.innerHTML = '<span aria-hidden="true">♥</span> Me gusta';

        const enlace = document.createElement('a');
        enlace.className = 'card-link';
        enlace.href = `/plan/${plan.id}/`;
        enlace.textContent = 'Ver plan →';

        article.append(badge, titulo, details, descripcion, like, enlace);
        localPlansContainer.appendChild(article);
    });
}

// Sector: redirige al login cuando un visitante pulsa crear una actividad.
document.querySelectorAll('[data-create-activity]').forEach((link) => {
    link.addEventListener('click', (event) => {
        if (!getCurrentUser()) {
            event.preventDefault();
            window.location.href = '/login/';
        }
    });
});

// Sector: añade o elimina una actividad de favoritos.
document.querySelectorAll('[data-like-activity]').forEach((button) => {
    const usuario = getCurrentUser();
    if (!usuario) {
        button.hidden = true;
        return;
    }

    const activityId = button.dataset.activityId;
    let favoritos = [];
    try {
        favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
    } catch (error) {
        favoritos = [];
    }

    const isLiked = favoritos.some(item =>
        item.usuario === usuario.usuario && item.id === activityId
    );
    button.classList.toggle('is-liked', isLiked);
    button.textContent = isLiked ? '♥ Me gusta' : '♡ Me gusta';

    button.addEventListener('click', () => {
        let storedFavorites = [];
        try {
            storedFavorites = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
        } catch (error) {
            storedFavorites = [];
        }

        const existingIndex = storedFavorites.findIndex(item =>
            item.usuario === usuario.usuario && item.id === activityId
        );

        if (existingIndex >= 0) {
            storedFavorites.splice(existingIndex, 1);
        } else {
            storedFavorites.push({
                usuario: usuario.usuario,
                id: activityId,
                nombre: button.dataset.activityName,
                descripcion: button.dataset.activityDescription,
            });
        }

        localStorage.setItem(FAVORITOS_KEY, JSON.stringify(storedFavorites));
        window.location.reload();
    });
});

document.querySelectorAll('[data-account-links]').forEach((nav) => {
    // Sector: cambia los enlaces de cuenta según la sesión actual.
    if (!currentUser) {
        return;
    }

    nav.innerHTML = `
        <a href="/perfil/">Mi perfil</a>
        <a href="#" data-account-logout>Cerrar sesión</a>
    `;
});

document.querySelectorAll('[data-account-logout]').forEach((link) => {
    link.addEventListener('click', (event) => {
        event.preventDefault();
        logout();
    });
});

const privateContent = document.querySelector('[data-private-content]');
if (privateContent) {
    // Sector: protege la zona privada y rellena los datos del perfil.
    const privateMessage = document.querySelector('[data-private-message]');

    if (!currentUser) {
        window.location.replace('/login/');
    } else {
        document.querySelector('[data-profile-initial]').textContent =
            currentUser.nombre.trim().charAt(0).toUpperCase();
        document.querySelector('[data-profile-name]').textContent =
            currentUser.nombre;
        document.querySelector('[data-profile-username]').textContent =
            `@${currentUser.usuario}`;
        document.querySelector('[data-profile-full-name]').textContent =
            currentUser.nombre;
        document.querySelector('[data-profile-gender]').textContent =
            currentUser.genero;
        document.querySelector('[data-profile-birth-year]').textContent =
            currentUser.anio_nacimiento;

        // Sector: rellena el formulario de cambio de usuario y contraseña.
        const usernameInput = document.querySelector('[name="nuevo_usuario"]');
        if (usernameInput) {
            usernameInput.value = currentUser.usuario;
        }

        // Sector: muestra únicamente las actividades del usuario conectado.
        const plansContainer = document.querySelector('[data-profile-plans]');
        const emptyMessage = document.querySelector('[data-profile-plans-empty]');
        let planes = [];
        try {
            planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
        } catch (error) {
            planes = [];
        }
        normalizePlanIds(planes);
        localStorage.setItem(PLANES_KEY, JSON.stringify(planes));
        const misPlanes = planes.filter(plan => plan.usuario === currentUser.usuario);

        if (misPlanes.length > 0 && emptyMessage) {
            emptyMessage.remove();
        }

        misPlanes.forEach((plan) => {
            const article = document.createElement('article');
            article.className = 'card plan-card';

            const badge = document.createElement('span');
            badge.className = 'badge';
            badge.textContent = plan.categoria;

            const titulo = document.createElement('h3');
            titulo.textContent = plan.titulo;

            const details = document.createElement('dl');
            details.className = 'plan-details';
            details.innerHTML = `
                <div><dt>Hora</dt><dd></dd></div>
                <div><dt>Ubicación</dt><dd></dd></div>
            `;
            details.querySelectorAll('dd')[0].textContent = plan.fecha_hora;
            details.querySelectorAll('dd')[1].textContent = plan.ubicacion;

            const descripcion = document.createElement('p');
            descripcion.className = 'card-description';
            descripcion.textContent = plan.descripcion;

            const enlace = document.createElement('a');
            enlace.className = 'card-link';
            enlace.href = `/plan/${plan.id}/`;
            enlace.textContent = 'Ver plan →';

            const deleteButton = document.createElement('button');
            deleteButton.className = 'button button-danger delete-plan-button';
            deleteButton.type = 'button';
            deleteButton.dataset.deletePlan = String(plan.id);
            deleteButton.textContent = 'Borrar actividad';

            article.append(badge, titulo, details, descripcion, enlace, deleteButton);
            plansContainer.appendChild(article);
        });

        // Sector: muestra las actividades favoritas del usuario conectado.
        const favoritesContainer = document.querySelector('[data-profile-favorites]');
        const favoritesEmpty = document.querySelector('[data-profile-favorites-empty]');
        let favoritos = [];
        try {
            favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
        } catch (error) {
            favoritos = [];
        }
        const misFavoritos = favoritos.filter(item =>
            item.usuario === currentUser.usuario
        );

        if (misFavoritos.length > 0 && favoritesEmpty) {
            favoritesEmpty.remove();
        }

        misFavoritos.forEach((favorite) => {
            const article = document.createElement('article');
            article.className = 'card activity-card';

            const titulo = document.createElement('h3');
            titulo.textContent = favorite.nombre;

            const descripcion = document.createElement('p');
            descripcion.className = 'card-description';
            descripcion.textContent = favorite.descripcion;

            const enlace = document.createElement('a');
            enlace.className = 'card-link';
            enlace.href = `/actividad?id=${favorite.id}`;
            enlace.textContent = 'Ver actividad →';

            article.append(titulo, descripcion, enlace);
            favoritesContainer.appendChild(article);
        });

        privateContent.hidden = false;
        if (privateMessage) {
            privateMessage.hidden = true;
        }
    }
}

document.querySelectorAll('[data-logout]').forEach((button) => {
    button.addEventListener('click', logout);
});

// Sector: actualiza solo el usuario en localStorage.
document.querySelectorAll('[data-edit-username]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        event.preventDefault();

        if (!currentUser) {
            window.location.replace('/login/');
            return;
        }

        const usuarioActual = currentUser.usuario;
        const nuevoUsuario = form.querySelector('[name="nuevo_usuario"]').value.trim();
        const message = form.querySelector('[data-edit-username-message]');

        if (!nuevoUsuario) {
            message.textContent = 'Escribe un usuario.';
            return;
        }

        try {
            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            const repetido = users.find(user =>
                user.usuario !== usuarioActual &&
                user.usuario.toLowerCase() === nuevoUsuario.toLowerCase()
            );

            if (repetido) {
                message.textContent = 'Ese usuario ya está registrado.';
                return;
            }

            const cuenta = users.find(user => user.usuario === usuarioActual);
            cuenta.usuario = nuevoUsuario;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            localStorage.setItem(CURRENT_USER_KEY, nuevoUsuario);

            const planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
            planes.forEach((plan) => {
                if (plan.usuario === usuarioActual) {
                    plan.usuario = nuevoUsuario;
                }
            });
            localStorage.setItem(PLANES_KEY, JSON.stringify(planes));

            const favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
            favoritos.forEach((favorito) => {
                if (favorito.usuario === usuarioActual) {
                    favorito.usuario = nuevoUsuario;
                }
            });
            localStorage.setItem(FAVORITOS_KEY, JSON.stringify(favoritos));

            message.textContent = 'Usuario actualizado correctamente.';
            window.location.reload();
        } catch (error) {
            message.textContent = 'No se pudo actualizar el usuario.';
        }
    });
});

// Sector: actualiza solo la contraseña en localStorage.
document.querySelectorAll('[data-edit-password]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        event.preventDefault();

        if (!currentUser) {
            window.location.replace('/login/');
            return;
        }

        const nuevaContrasena = form.querySelector('[name="nueva_contrasena"]').value;
        const message = form.querySelector('[data-edit-password-message]');
        if (!nuevaContrasena) {
            message.textContent = 'Escribe una contraseña.';
            return;
        }

        try {
            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            const cuenta = users.find(user => user.usuario === currentUser.usuario);
            cuenta.contrasena = nuevaContrasena;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));

            message.textContent = 'Contraseña actualizada correctamente.';
            form.reset();
        } catch (error) {
            message.textContent = 'No se pudo actualizar la contraseña.';
        }
    });
});

// Sector: borra una actividad publicada por el usuario conectado.
document.querySelectorAll('[data-delete-plan]').forEach((button) => {
    button.addEventListener('click', () => {
        if (!currentUser) {
            return;
        }

        if (!window.confirm('¿Seguro que quieres borrar esta actividad? Esta acción no se puede deshacer.')) {
            return;
        }

        deletePlan(Number(button.dataset.deletePlan), currentUser.usuario);
        window.location.reload();
    });
});
