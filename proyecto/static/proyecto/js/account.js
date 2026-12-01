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

    const usuario = getCurrentUser();
    planes.forEach((plan, index) => {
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
            <div><dt>Fecha y hora</dt><dd></dd></div>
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
        like.dataset.activityId = `plan-local-${index}`;
        like.dataset.activityName = plan.titulo;
        like.dataset.activityDescription = plan.descripcion;
        like.hidden = !usuario;
        like.innerHTML = '<span aria-hidden="true">♥</span> Me gusta';

        article.append(badge, titulo, details, descripcion, like);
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
                <div><dt>Fecha y hora</dt><dd></dd></div>
                <div><dt>Ubicación</dt><dd></dd></div>
            `;
            details.querySelectorAll('dd')[0].textContent = plan.fecha_hora;
            details.querySelectorAll('dd')[1].textContent = plan.ubicacion;

            const descripcion = document.createElement('p');
            descripcion.className = 'card-description';
            descripcion.textContent = plan.descripcion;

            article.append(badge, titulo, details, descripcion);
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

// Sector: actualiza el usuario y la contraseña en localStorage.
document.querySelectorAll('[data-edit-account]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        event.preventDefault();

        if (!currentUser) {
            window.location.replace('/login/');
            return;
        }

        const usuarioActual = currentUser.usuario;
        const nuevoUsuario = form.querySelector('[name="nuevo_usuario"]').value.trim();
        const nuevaContrasena = form.querySelector('[name="nueva_contrasena"]').value;
        const message = form.querySelector('[data-edit-message]');

        if (!nuevoUsuario || !nuevaContrasena) {
            message.textContent = 'Completa el usuario y la contraseña.';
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
            cuenta.contrasena = nuevaContrasena;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            localStorage.setItem(CURRENT_USER_KEY, nuevoUsuario);

            const planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
            planes.forEach((plan) => {
                if (plan.usuario === usuarioActual) {
                    plan.usuario = nuevoUsuario;
                }
            });
            localStorage.setItem(PLANES_KEY, JSON.stringify(planes));

            message.textContent = 'Datos actualizados correctamente.';
            window.location.reload();
        } catch (error) {
            message.textContent = 'No se pudieron actualizar los datos.';
        }
    });
});
