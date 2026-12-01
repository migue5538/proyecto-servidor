const USERS_KEY = 'plango_usuarios';
const CURRENT_USER_KEY = 'plango_usuario_actual';
const PLANES_KEY = 'plango_planes';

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
