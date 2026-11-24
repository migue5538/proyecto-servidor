const USERS_KEY = 'plango_usuarios';
const CURRENT_USER_KEY = 'plango_usuario_actual';

function getUsers() {
    const storedUsers = localStorage.getItem(USERS_KEY);
    if (!storedUsers) {
        return [];
    }

    const users = JSON.parse(storedUsers);
    if (!Array.isArray(users)) {
        throw new Error('Los datos de las cuentas no tienen un formato válido.');
    }
    return users;
}

document.querySelectorAll('[data-auth-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const message = form.querySelector('[data-auth-message]');
        message.textContent = '';

        try {
            const formData = new FormData(form);
            const usuario = formData.get('usuario').trim();
            const contrasena = formData.get('contrasena');
            const usuarios = getUsers();
            const cuenta = usuarios.find(
                (item) => item.usuario.toLowerCase() === usuario.toLowerCase()
            );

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
