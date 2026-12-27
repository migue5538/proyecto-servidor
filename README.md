# Registro de cambios

## 27/12/2026

Rediseño de la interfaz para quitar los recursos de plantilla (catálogo de [antiwebslop](https://antiwebslop.com/patrones-de-slop)). Las rutas, los formularios y los datos guardados en el navegador no cambian.

- **Planes como agenda:** cada plan es una fila con la fecha delante, en lugar de una tarjeta con sombra. En Inicio salen antes los planes propuestos que las actividades de Plan&Go.
- **Colores planos:** se conservan el azul, el verde y el ámbar. Desaparecen los degradados, los círculos decorativos, las píldoras y el vidrio esmerilado. La portada ámbar solo está en Inicio.
- **Tipografía:** Archivo, servida desde `static/proyecto/fuentes/` con su licencia OFL.
- **Textos:** sin etiquetas en mayúsculas sobre los títulos ni flechas en los enlaces. Las tres actividades de ejemplo tienen nombre propio en vez de «Actividad 1, 2 y 3»; sus `id` son los mismos.
- **Un botón principal por página:** el resto son secundarios o enlaces, y el rojo queda para borrar.
- **Barra superior** igual en todas las páginas, en `parciales/barra.html`. La fila de las actividades está en `parciales/fila_actividad.html`.
- La imagen de un plan se quita si su dirección ya no responde, y la casilla «Es gratuito» se ve a su tamaño.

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
