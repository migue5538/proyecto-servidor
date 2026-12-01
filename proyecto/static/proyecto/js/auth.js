const USERS_KEY = 'plango_usuarios';
const CURRENT_USER_KEY = 'plango_usuario_actual';

// Sector: lee las cuentas guardadas en el navegador.
function getUsers() {
    // Sector: devuelve una lista vacía si todavía no existen cuentas.
    const storedUsers = localStorage.getItem(USERS_KEY);
    if (!storedUsers) {
        return [];
    }

    return JSON.parse(storedUsers);
}

document.querySelectorAll('[data-auth-form]').forEach((form) => {
    // Sector: procesa registro e inicio de sesión.
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const message = form.querySelector('[data-auth-message]');
        message.textContent = '';

        try {
            const formData = new FormData(form);
            const usuario = formData.get('usuario').trim();
            const contrasena = formData.get('contrasena');
            const usuarios = getUsers();
            const cuenta = usuarios.find(item => item.usuario === usuario);

            if (form.dataset.mode === 'registro') {
                if (cuenta) {
                    message.textContent = 'Ese usuario ya está registrado.';
                    return;
                }

                usuarios.push({
                    nombre: formData.get('nombre').trim(),
                    genero: formData.get('genero').trim(),
                    anio_nacimiento: Number(formData.get('anio_nacimiento')),
                    usuario,
                    contrasena,
                });
                localStorage.setItem(USERS_KEY, JSON.stringify(usuarios));
                localStorage.setItem(CURRENT_USER_KEY, usuario);
                window.location.href = '/';
                return;
            }

            if (!cuenta || cuenta.contrasena !== contrasena) {
                message.textContent = 'Usuario o contraseña incorrectos.';
                return;
            }

            localStorage.setItem(CURRENT_USER_KEY, cuenta.usuario);
            window.location.href = '/';
        } catch (error) {
            message.textContent = error instanceof SyntaxError
                ? 'No se pudieron leer las cuentas guardadas. Borra los datos locales e inténtalo de nuevo.'
                : 'No se pudieron guardar o leer los datos en este navegador.';
        }
    });
});
