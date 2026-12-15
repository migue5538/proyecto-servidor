# Registro de cambios

## 15/12/2026 (buscador y vistos recientemente)

- El toggle de favoritos pasa a hacerse por `fetch` en vez de enviar el formulario completo: la página ya no salta al inicio ni recarga. El popup de "añadido"/"quitado de favoritos" aparece como un pequeño toast centrado arriba, se desvanece solo a los 3 segundos y se pinta en rojo al quitar el like. Se mantiene el envío normal del formulario como respaldo si falla el fetch.
- Nuevo buscador de actividades por nombre: un icono de lupa junto al logo que despliega un panel flotante al pasar el ratón o al hacer clic (no ocupa espacio fijo en la cabecera). Filtra en vivo sobre las actividades de Inicio y, si el campo está vacío, muestra las 3 últimas búsquedas guardadas en `localStorage`.
- Nueva sección "Vistos recientemente" en Inicio: se registra una actividad ahí al visitar su página de detalle (guardado en `localStorage`), sin tocar el modelo ni el backend.

## 15/12/2026

- Se quitaron del control de versiones los `.pyc` de `__pycache__` (ya estaban en `.gitignore` pero seguían trackeados desde antes).
- Se eliminó `db.sqlite3` del repo y del disco: el proyecto no usa base de datos por ahora, los datos de usuario/planes siguen en `localStorage`.
- Al borrar la base de datos se rompieron los likes (`alternar_favorito`), porque Django guardaba la sesión en la tabla `django_session`. Se cambió `SESSION_ENGINE` a `signed_cookies` en `config/settings.py`, así la sesión de favoritos viaja en una cookie firmada y no depende de la base de datos.
- Verificado en el navegador (Inicio y Categorías) y con los 20 tests existentes, todos en verde.

## 14/12/2026

Se migró el sistema de favoritos del navegador a Django:

- Antes, JavaScript guardaba los likes en `localStorage`; ahora los botones envían formularios POST a una vista Django que alterna los IDs en `request.session`.
- Los formularios de Inicio y Categorías incluyen protección CSRF y vuelven a la página desde la que se hizo la acción. La vista solo permite POST, muestra mensajes de confirmación y valida el destino de redirección.
- Los IDs se comprueban contra las actividades estáticas actuales, sin consultar el modelo ni añadir modelos o endpoints JSON/AJAX.
- El perfil renderiza desde Django las actividades favoritas guardadas en la sesión.
