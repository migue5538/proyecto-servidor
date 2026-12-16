# Registro de cambios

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
