const CLAVE_USUARIOS = 'plango_usuarios';
const CLAVE_USUARIO_ACTUAL = 'plango_usuario_actual';

function obtenerUsuarios() {
    return JSON.parse(localStorage.getItem(CLAVE_USUARIOS) || '[]');
}

document.querySelectorAll('[data-auth-form]').forEach((formulario) => {
    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        const mensaje = formulario.querySelector('[data-auth-message]');
        mensaje.textContent = '';

        try {
            const datosFormulario = new FormData(formulario);
            const usuario = datosFormulario.get('usuario').trim();
            const contrasena = datosFormulario.get('contrasena');
            const usuarios = obtenerUsuarios();
            const cuenta = usuarios.find(elemento => elemento.usuario === usuario);

            if (formulario.dataset.mode === 'registro') {
                if (cuenta) {
                    mensaje.textContent = 'Ese usuario ya está registrado.';
                    return;
                }

                usuarios.push({
                    nombre: datosFormulario.get('nombre').trim(),
                    genero: datosFormulario.get('genero').trim(),
                    anio_nacimiento: Number(datosFormulario.get('anio_nacimiento')),
                    usuario,
                    contrasena,
                });
                localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
                localStorage.setItem(CLAVE_USUARIO_ACTUAL, usuario);
                window.location.href = '/';
                return;
            }

            if (!cuenta || cuenta.contrasena !== contrasena) {
                mensaje.textContent = 'Usuario o contraseña incorrectos.';
                return;
            }

            localStorage.setItem(CLAVE_USUARIO_ACTUAL, cuenta.usuario);
            window.location.href = '/';
        } catch (error) {
            mensaje.textContent = error instanceof SyntaxError
                ? 'No se pudieron leer las cuentas guardadas. Borra los datos locales e inténtalo de nuevo.'
                : 'No se pudieron guardar o leer los datos en este navegador.';
        }
    });
});
