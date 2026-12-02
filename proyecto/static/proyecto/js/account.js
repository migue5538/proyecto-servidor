const USERS_KEY = 'plango_usuarios';
const CURRENT_USER_KEY = 'plango_usuario_actual';
const PLANES_KEY = 'plango_planes';
const FAVORITOS_KEY = 'plango_favoritos';
const CATEGORY_LABELS = {
    musica: 'Música',
    deporte: 'Deporte',
    gastronomia: 'Gastronomía',
    videojuegos: 'Videojuegos',
    cultura: 'Cultura',
    otros: 'Otros',
};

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
            plan.fecha_hora = plan.fecha_hora.split(/[T ]/).pop().slice(0, 5);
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

function getCategoryLabel(value) {
    return CATEGORY_LABELS[value] || value;
}

function getPlans() {
    let planes = [];
    try {
        const savedPlans = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
        if (Array.isArray(savedPlans)) {
            planes = savedPlans;
        }
    } catch (error) {
        console.error('No se pudieron leer los planes guardados.', error);
    }

    normalizePlanIds(planes);
    localStorage.setItem(PLANES_KEY, JSON.stringify(planes));
    return planes;
}

function createPlanCard(plan, {categoryLabel = getCategoryLabel(plan.categoria), deletable = false} = {}) {
    const article = document.createElement('article');
    article.className = 'card plan-card';

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = categoryLabel;

    const title = document.createElement('h3');
    title.textContent = plan.titulo;

    const details = document.createElement('dl');
    details.className = 'plan-details';
    [['Hora', plan.fecha_hora], ['Ubicación', plan.ubicacion]].forEach(([label, value]) => {
        const row = document.createElement('div');
        const term = document.createElement('dt');
        term.textContent = label;
        const description = document.createElement('dd');
        description.textContent = value;
        row.append(term, description);
        details.appendChild(row);
    });

    const description = document.createElement('p');
    description.className = 'card-description';
    description.textContent = plan.descripcion;

    const like = document.createElement('button');
    like.className = 'like-button';
    like.type = 'button';
    like.dataset.likeActivity = '';
    like.dataset.activityId = `plan-${plan.id}`;
    like.dataset.activityName = plan.titulo;
    like.dataset.activityDescription = plan.descripcion;
    like.hidden = !currentUser;
    like.innerHTML = '<span aria-hidden="true">♥</span> Me gusta';

    const link = document.createElement('a');
    link.className = 'card-link';
    link.href = `/plan/${plan.id}/`;
    link.textContent = 'Ver plan →';

    article.append(badge, title, details, description, like, link);
    if (deletable) {
        const deleteButton = document.createElement('button');
        deleteButton.className = 'button button-danger delete-plan-button';
        deleteButton.type = 'button';
        deleteButton.dataset.deletePlan = String(plan.id);
        deleteButton.textContent = 'Borrar actividad';
        article.appendChild(deleteButton);
    }

    return article;
}

function deletePlan(planId, usuario) {
    const planes = getPlans();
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

document.querySelectorAll('[data-create-plan]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!currentUser) {
            window.location.href = '/login/';
            return;
        }

        const message = form.querySelector('[data-plan-message]');
        try {
            const formData = new FormData(form);
            const planes = getPlans();
            const id = planes.reduce((maxId, plan) => Math.max(maxId, plan.id), 3) + 1;
            planes.push({
                id,
                usuario: currentUser.usuario,
                titulo: formData.get('titulo'),
                categoria: formData.get('categoria'),
                fecha_hora: formData.get('fecha_hora'),
                ubicacion: formData.get('ubicacion'),
                descripcion: formData.get('descripcion'),
                descripcion_larga: formData.get('descripcion_larga'),
            });
            localStorage.setItem(PLANES_KEY, JSON.stringify(planes));
            window.location.href = '/';
        } catch (error) {
            message.textContent = 'No se pudo guardar el plan en este navegador.';
        }
    });
});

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
    const planes = getPlans();
    const emptyPlansMessage = localPlansContainer.querySelector('[data-local-plans-empty]');
    if (planes.length && emptyPlansMessage) {
        emptyPlansMessage.remove();
    }

    planes.forEach((plan) => {
        localPlansContainer.appendChild(createPlanCard(plan));
    });

    const planCount = document.querySelector('[data-home-plan-count]');
    planCount.textContent = Number(planCount.dataset.staticCount) + planes.length;

    const categoryList = document.querySelector('[data-home-category-list]');
    const categories = new Set(
        Array.from(categoryList.querySelectorAll('.category-chip'), chip => chip.textContent)
    );
    planes.forEach((plan) => {
        const label = getCategoryLabel(plan.categoria);
        if (categories.has(label)) {
            return;
        }

        categories.add(label);
        const chip = document.createElement('span');
        chip.className = 'category-chip';
        chip.textContent = label;
        categoryList.appendChild(chip);
    });
    document.querySelector('[data-home-category-count]').textContent = categories.size;
}

const categoriesPage = document.querySelector('[data-categories-page]');
if (categoriesPage) {
    const planes = getPlans();

    const categorySections = Array.from(
        categoriesPage.querySelectorAll('[data-category-section]')
    );
    planes.forEach((plan) => {
        const section = categorySections.find(
            item => item.dataset.categorySection === plan.categoria
        );
        if (!section) {
            return;
        }

        section
            .querySelector('[data-category-plan-list]')
            .appendChild(createPlanCard(plan, {categoryLabel: section.dataset.categoryLabel}));
    });

    categorySections.forEach((section) => {
        const emptyMessage = section.querySelector('[data-category-empty]');
        emptyMessage.hidden = section.querySelectorAll('.card').length > 0;
    });
}

// Sector: redirige al login cuando un visitante pulsa crear una actividad.
document.querySelectorAll('[data-create-activity]').forEach((link) => {
    link.addEventListener('click', (event) => {
        if (!currentUser) {
            event.preventDefault();
            window.location.href = '/login/';
        }
    });
});

// Sector: añade o elimina una actividad de favoritos.
document.querySelectorAll('[data-like-activity]').forEach((button) => {
    const usuario = currentUser;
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

    const profileLink = document.createElement('a');
    profileLink.href = '/perfil/';
    profileLink.className = 'account-profile-link';
    profileLink.setAttribute('aria-label', `Perfil de ${currentUser.usuario}`);

    const avatar = document.createElement('span');
    avatar.className = 'account-avatar';
    if (currentUser.foto_perfil) {
        const image = document.createElement('img');
        image.src = currentUser.foto_perfil;
        image.alt = '';
        avatar.appendChild(image);
    } else {
        avatar.textContent = currentUser.nombre.trim().charAt(0).toUpperCase();
    }

    const username = document.createElement('span');
    username.textContent = currentUser.usuario;
    profileLink.append(avatar, username);
    nav.replaceChildren(profileLink);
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
        const profilePhoto = document.querySelector('[data-profile-photo]');
        const profileInitial = document.querySelector('[data-profile-initial]');
        const photoInput = document.querySelector('[data-profile-photo-input]');
        const photoMessage = document.querySelector('[data-profile-photo-message]');
        if (currentUser.foto_perfil && profilePhoto) {
            profilePhoto.src = currentUser.foto_perfil;
            profilePhoto.hidden = false;
            profileInitial.hidden = true;
        }

        if (photoInput) {
            photoInput.addEventListener('change', () => {
                const file = photoInput.files[0];
                if (!file) {
                    return;
                }

                if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                    photoMessage.textContent = 'Elige una imagen JPG, PNG o WebP.';
                    photoInput.value = '';
                    return;
                }
                if (file.size > 10 * 1024 * 1024) {
                    photoMessage.textContent = 'La imagen debe ocupar menos de 10 MB.';
                    photoInput.value = '';
                    return;
                }

                const reader = new FileReader();
                reader.onerror = () => {
                    photoMessage.textContent = 'No se pudo leer la imagen.';
                    photoInput.value = '';
                };
                reader.onload = () => {
                    const image = new Image();
                    image.onerror = () => {
                        photoMessage.textContent = 'No se pudo procesar la imagen.';
                        photoInput.value = '';
                    };
                    image.onload = () => {
                        const canvas = document.createElement('canvas');
                        const side = Math.min(image.naturalWidth, image.naturalHeight);
                        const context = canvas.getContext('2d');
                        if (!side || !context) {
                            photoMessage.textContent = 'No se pudo procesar la imagen.';
                            photoInput.value = '';
                            return;
                        }

                        canvas.width = 256;
                        canvas.height = 256;
                        context.drawImage(
                            image,
                            (image.naturalWidth - side) / 2,
                            (image.naturalHeight - side) / 2,
                            side,
                            side,
                            0,
                            0,
                            256,
                            256
                        );

                        try {
                            const photo = canvas.toDataURL('image/jpeg', 0.8);
                            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
                            const account = users.find(user => user.usuario === currentUser.usuario);
                            if (!account) {
                                photoMessage.textContent = 'No se encontró la cuenta actual.';
                                return;
                            }

                            account.foto_perfil = photo;
                            localStorage.setItem(USERS_KEY, JSON.stringify(users));
                            currentUser.foto_perfil = photo;
                            profilePhoto.src = photo;
                            profilePhoto.hidden = false;
                            profileInitial.hidden = true;
                            photoMessage.textContent = 'Foto de perfil guardada en este navegador.';
                        } catch (error) {
                            photoMessage.textContent = 'No se pudo guardar la foto; comprueba el espacio disponible.';
                        }
                        photoInput.value = '';
                    };
                    image.src = reader.result;
                };
                reader.readAsDataURL(file);
            });
        }

        document.querySelector('[data-profile-name]').textContent =
            currentUser.nombre;
        document.querySelector('[data-profile-username]').textContent =
            currentUser.usuario;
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
        const misPlanes = getPlans().filter(plan => plan.usuario === currentUser.usuario);

        if (misPlanes.length > 0 && emptyMessage) {
            emptyMessage.remove();
        }

        misPlanes.forEach((plan) => {
            plansContainer.appendChild(createPlanCard(plan, {deletable: true}));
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
            const planMatch = /^plan-(\d+)$/.exec(String(favorite.id));
            enlace.href = planMatch
                ? `/plan/${planMatch[1]}/`
                : `/actividad?id=${encodeURIComponent(favorite.id)}`;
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

document.querySelectorAll('[data-delete-account]').forEach((button) => {
    button.addEventListener('click', () => {
        if (!currentUser) {
            window.location.replace('/login/');
            return;
        }

        const usuario = currentUser.usuario;
        const confirmation = window.confirm(
            `¿Eliminar la cuenta "${usuario}"? También se borrarán tus actividades y favoritos de este navegador. Esta acción no se puede deshacer.`
        );
        if (!confirmation) {
            return;
        }

        const message = document.querySelector('[data-delete-account-message]');
        try {
            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            const planes = JSON.parse(localStorage.getItem(PLANES_KEY) || '[]');
            const favoritos = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
            if (![users, planes, favoritos].every(Array.isArray)) {
                throw new Error('Los datos guardados no tienen el formato esperado.');
            }

            const deletedPlanIds = new Set(
                planes
                    .filter(plan => plan.usuario === usuario)
                    .map(plan => `plan-${plan.id}`)
            );
            localStorage.setItem(
                USERS_KEY,
                JSON.stringify(users.filter(user => user.usuario !== usuario))
            );
            localStorage.setItem(
                PLANES_KEY,
                JSON.stringify(planes.filter(plan => plan.usuario !== usuario))
            );
            localStorage.setItem(
                FAVORITOS_KEY,
                JSON.stringify(favoritos.filter(favorite =>
                    favorite.usuario !== usuario && !deletedPlanIds.has(favorite.id)
                ))
            );
            localStorage.removeItem(CURRENT_USER_KEY);
            window.location.replace('/');
        } catch (error) {
            message.textContent = 'No se pudo eliminar la cuenta y sus datos guardados.';
        }
    });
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
