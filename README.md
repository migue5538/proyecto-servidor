# Registro de cambios

## 17/12/2026

> ⚠️ **SOLO ESTRUCTURA DE CÓDIGO — NO USA BASE DE DATOS**
>
> Esta versión contiene únicamente la **estructura del código** del login, el registro, el logout y la autorización con JWT. **No incluye ni usa ninguna base de datos:** no hay archivo `db.sqlite3`, no se han ejecutado migraciones y no se ha creado ningún usuario.
>
> Por eso el login y el registro **no funcionan todavía en el navegador**: necesitan la tabla de usuarios de Django (`auth_user`), que solo existirá cuando se decida activar la base de datos con `python manage.py migrate`. Mientras tanto, en esta versión tampoco se puede entrar en las páginas protegidas (`/perfil/` y `/actividad/nueva/`), que redirigen al login. El login anterior, guardado en el navegador (`localStorage`), se mantiene en la rama `main`.

Se creó la lógica de login, registro y logout con el sistema de autenticación de Django (`django.contrib.auth`), separando la **autenticación** (comprobar quién eres) de la **autorización** (qué puedes hacer).

### Autenticación con la sesión de Django

- **Login:** usa el formulario estándar `AuthenticationForm`, que valida usuario y contraseña. Si son correctos, `login(request, form.get_user())` registra al usuario como autenticado y guarda esa información en su sesión. Si no, muestra un único mensaje, «Usuario o contraseña incorrectos.», para no revelar qué usuarios existen.
- **Registro:** valida que el usuario no exista, que el año de nacimiento sea razonable y que la contraseña cumpla los validadores de `AUTH_PASSWORD_VALIDATORS`. Crea la cuenta con `create_user()`, que guarda la contraseña cifrada (hash) y nunca en texto plano, y deja la sesión iniciada con `login()`.
- **Logout seguro:** la ruta `/logout/` llama a `logout(request)` para cerrar la sesión y borrar sus datos. Solo acepta POST (`@require_http_methods(["POST"])`), porque cerrar sesión cambia el estado del servidor. En la barra superior hay un formulario «Salir» con `{% csrf_token %}`, para que no se pueda forzar el cierre desde otro sitio.
- **Vistas protegidas con `@login_required`:** `/perfil/` y `/actividad/nueva/` (crear plan) mandan al login a quien no ha iniciado sesión.
- **Parámetro `next`:** Django guarda en la URL la página de origen y, después de entrar, se vuelve a ella. Antes se valida con `url_has_allowed_host_and_scheme`, para que solo sirvan direcciones del propio sitio.
- **Estado en plantillas y vistas:** se consulta con `request.user.is_authenticated` (en las plantillas, `user.is_authenticated`) para mostrar «Iniciar sesión» o el usuario con el botón «Salir».
- **Ajustes:** `LOGIN_URL`, `LOGIN_REDIRECT_URL` y `LOGOUT_REDIRECT_URL` en `settings.py`.
- La plantilla de acceso ya no usa `auth.js`: los formularios se envían a Django.

### Autorización con JWT

Además de la sesión, al iniciar sesión se entrega un JWT (JSON Web Token) con los permisos del usuario. Está implementado en `proyecto/tokens_jwt.py` solo con la librería estándar de Python (`hmac`, `hashlib`, `base64`, `json`), sin instalar paquetes:

- **Token:** firmado con HS256 (HMAC-SHA256), con una clave derivada de `SECRET_KEY`. Lleva el id y el nombre del usuario, sus permisos de Django (*claims*) y una caducidad de 1 hora.
- **Cookie segura:** el token se guarda en la cookie `plango_jwt`, con `HttpOnly` (JavaScript no puede leerla) y `SameSite=Lax`. El logout la borra junto con la sesión.
- **`MiddlewareJWT`:** en cada petición verifica la firma y la caducidad del token y deja sus datos en `request.jwt`. Rechaza tokens manipulados, caducados o con el algoritmo cambiado a `none`, y solo acepta el token si es del mismo usuario que tiene la sesión iniciada.
- **Decorador `@jwt_requerido`:** para la autorización. Con un permiso, por ejemplo `@jwt_requerido('proyecto.add_actividad')`, devuelve 403 si el token no incluye ese permiso.

**Recordatorio: es solo la estructura, sin base de datos.** Para que funcione habría que crear las tablas con `python manage.py migrate`. El género y el año de nacimiento se validan, pero todavía no se guardan: irían en un modelo `Perfil` enlazado al usuario.

## 16/12/2026

- Filtro por categorías en Categorías, con los planes de todos los usuarios y quién los creó.
- Perfil público de solo lectura (`/usuario/<nombre>/`) y pantalla 404 personalizada.
- Likes con contador en los planes de otros usuarios (guardados en `localStorage`, sin base de datos).
- Verificado en navegador y con 26 pruebas.

## 15/12/2026

- Favoritos con avisos flotantes; se añadieron buscador y sección de actividad reciente.
- Sesiones firmadas para no depender de la base de datos; se retiraron SQLite y archivos `.pyc` del repositorio.
- Verificado en navegador y con 20 pruebas.

## 14/12/2026

Se migró el sistema de favoritos del navegador a Django:

- Antes, JavaScript guardaba los likes en `localStorage`; ahora los botones envían formularios POST a una vista Django que alterna los IDs en `request.session`.
- Los formularios de Inicio y Categorías incluyen protección CSRF y vuelven a la página desde la que se hizo la acción. La vista solo permite POST, muestra mensajes de confirmación y valida el destino de redirección.
- Los IDs se comprueban contra las actividades estáticas actuales, sin consultar el modelo ni añadir modelos o endpoints JSON/AJAX.
- El perfil renderiza desde Django las actividades favoritas guardadas en la sesión.
