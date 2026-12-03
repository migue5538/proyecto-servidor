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

function createElement(tag, className = '', text) {
    const element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    if (arguments.length > 2) {
        element.textContent = text;
    }
    return element;
}

function getUserInitial(user) {
    return user.nombre.trim().charAt(0).toUpperCase();
}

function getCurrentUser() {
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

function getFavorites() {
    try {
        const favorites = JSON.parse(localStorage.getItem(FAVORITOS_KEY) || '[]');
        return Array.isArray(favorites) ? favorites : [];
    } catch (error) {
        return [];
    }
}

function hasPlanDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}[T ]/.test(value);
}

function formatPlanDateTime(value) {
    const dateTime = String(value || '');
    if (!hasPlanDate(dateTime)) {
        return dateTime.split(/[T ]/).pop().slice(0, 5);
    }

    const date = new Date(dateTime);
    return Number.isNaN(date.getTime())
        ? dateTime
        : date.toLocaleString('es-ES', {dateStyle: 'medium', timeStyle: 'short'});
}

function formatPlanPrice(plan) {
    if (plan.gratis) {
        return 'Gratis';
    }
    if (plan.precio === undefined || plan.precio === null || plan.precio === '') {
        return null;
    }

    const price = Number(plan.precio);
    return Number.isFinite(price)
        ? (price === 0 ? 'Gratis' : `${price.toFixed(2)} €`)
        : null;
}

function getSafeImageUrl(value) {
    if (!value) {
        return '';
    }

    try {
        const url = new URL(value);
        return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (error) {
        return '';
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
    const article = createElement('article', 'card plan-card');
    const badge = createElement('span', 'badge', categoryLabel);
    const title = createElement('h3', '', plan.titulo);
    const details = createElement('dl', 'plan-details');
    const rows = [
        [hasPlanDate(plan.fecha_hora) ? 'Fecha y hora' : 'Hora', formatPlanDateTime(plan.fecha_hora)],
        ['Ubicación', plan.ubicacion],
    ];
    const price = formatPlanPrice(plan);
    if (price !== null) {
        rows.push(['Precio', price]);
    }
    rows.forEach(([label, value]) => {
        const row = createElement('div');
        row.append(
            createElement('dt', '', label),
            createElement('dd', '', value)
        );
        details.appendChild(row);
    });

    const description = createElement('p', 'card-description', plan.descripcion);
    const like = createElement('button', 'like-button');
    like.type = 'button';
    like.dataset.likeActivity = '';
    like.dataset.activityId = `plan-${plan.id}`;
    like.dataset.activityName = plan.titulo;
    like.dataset.activityDescription = plan.descripcion;
    like.hidden = !currentUser;
    like.innerHTML = '<span aria-hidden="true">♥</span> Me gusta';

    const link = createElement('a', 'card-link', 'Ver plan →');
    link.href = `/plan/${plan.id}/`;

    article.append(badge, title, details, description, like, link);
    if (deletable) {
        const deleteButton = createElement(
            'button',
            'button button-danger delete-plan-button',
            'Borrar actividad'
        );
        deleteButton.type = 'button';
        deleteButton.dataset.deletePlan = String(plan.id);
        article.appendChild(deleteButton);
    }

    const imageUrl = getSafeImageUrl(plan.imagen_url);
    if (imageUrl) {
        const image = createElement('img', 'plan-image');
        image.src = imageUrl;
        image.alt = plan.titulo;
        image.loading = 'lazy';
        image.referrerPolicy = 'no-referrer';
        article.insertBefore(image, article.firstChild);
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

    const favoritos = getFavorites();
    localStorage.setItem(
        FAVORITOS_KEY,
        JSON.stringify(favoritos.filter(favorito => favorito.id !== `plan-${planId}`))
    );
}

function logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
    window.location.href = '/login/';
}

const currentUser = getCurrentUser();

document.querySelectorAll('[data-create-plan]').forEach((form) => {
    const priceInput = form.querySelector('[name="precio"]');
    const freeInput = form.querySelector('[name="gratis"]');
    if (priceInput && freeInput) {
        const updatePriceInput = () => {
            priceInput.disabled = freeInput.checked;
            priceInput.required = !freeInput.checked;
            if (freeInput.checked) {
                priceInput.value = '';
            }
        };
        freeInput.addEventListener('change', updatePriceInput);
        updatePriceInput();
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!currentUser) {
            window.location.href = '/login/';
            return;
        }

        const message = form.querySelector('[data-plan-message]');
        try {
            const formData = new FormData(form);
            const gratis = formData.get('gratis') === 'on';
            const rawPrice = formData.get('precio');
            const precio = gratis ? 0 : Number(rawPrice);
            const imagenUrl = String(formData.get('imagen_url') || '').trim();
            if (!gratis && (rawPrice === null || rawPrice === '' || !Number.isFinite(precio) || precio < 0)) {
                message.textContent = 'Indica un precio válido o marca que el plan es gratuito.';
                return;
            }
            if (imagenUrl && !getSafeImageUrl(imagenUrl)) {
                message.textContent = 'La imagen debe usar una URL http o https válida.';
                return;
            }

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
                precio,
                gratis: gratis || precio === 0,
                imagen_url: imagenUrl,
            });
            localStorage.setItem(PLANES_KEY, JSON.stringify(planes));
            window.location.href = '/';
        } catch (error) {
            message.textContent = 'No se pudo guardar el plan en este navegador.';
        }
    });
});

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

document.querySelectorAll('[data-create-activity]').forEach((link) => {
    link.addEventListener('click', (event) => {
        if (!currentUser) {
            event.preventDefault();
            window.location.href = '/login/';
        }
    });
});

document.querySelectorAll('[data-like-activity]').forEach((button) => {
    if (!currentUser) {
        button.hidden = true;
        return;
    }

    const activityId = button.dataset.activityId;
    const isLiked = getFavorites().some(item =>
        item.usuario === currentUser.usuario && item.id === activityId
    );
    button.classList.toggle('is-liked', isLiked);
    button.textContent = isLiked ? '♥ Me gusta' : '♡ Me gusta';

    button.addEventListener('click', () => {
        const storedFavorites = getFavorites();

        const existingIndex = storedFavorites.findIndex(item =>
            item.usuario === currentUser.usuario && item.id === activityId
        );

        if (existingIndex >= 0) {
            storedFavorites.splice(existingIndex, 1);
        } else {
            storedFavorites.push({
                usuario: currentUser.usuario,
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
    if (!currentUser) {
        return;
    }

    const profileLink = createElement('a', 'account-profile-link');
    profileLink.href = '/perfil/';
    profileLink.setAttribute('aria-label', `Perfil de ${currentUser.usuario}`);

    const avatar = createElement('span', 'account-avatar');
    if (currentUser.foto_perfil) {
        const image = createElement('img');
        image.src = currentUser.foto_perfil;
        image.alt = '';
        avatar.appendChild(image);
    } else {
        avatar.textContent = getUserInitial(currentUser);
    }

    const username = createElement('span', '', currentUser.usuario);
    profileLink.append(avatar, username);
    nav.replaceChildren(profileLink);
});

const privateContent = document.querySelector('[data-private-content]');
if (privateContent) {
    const privateMessage = document.querySelector('[data-private-message]');

    if (!currentUser) {
        window.location.replace('/login/');
    } else {
        document.querySelector('[data-profile-initial]').textContent =
            getUserInitial(currentUser);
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

        const usernameInput = document.querySelector('[name="nuevo_usuario"]');
        if (usernameInput) {
            usernameInput.value = currentUser.usuario;
        }

        const plansContainer = document.querySelector('[data-profile-plans]');
        const emptyMessage = document.querySelector('[data-profile-plans-empty]');
        const misPlanes = getPlans().filter(plan => plan.usuario === currentUser.usuario);

        if (misPlanes.length > 0 && emptyMessage) {
            emptyMessage.remove();
        }

        misPlanes.forEach((plan) => {
            plansContainer.appendChild(createPlanCard(plan, {deletable: true}));
        });

        const favoritesContainer = document.querySelector('[data-profile-favorites]');
        const favoritesEmpty = document.querySelector('[data-profile-favorites-empty]');
        const misFavoritos = getFavorites().filter(item =>
            item.usuario === currentUser.usuario
        );

        if (misFavoritos.length > 0 && favoritesEmpty) {
            favoritesEmpty.remove();
        }

        misFavoritos.forEach((favorite) => {
            const article = createElement('article', 'card activity-card');
            const titulo = createElement('h3', '', favorite.nombre);
            const descripcion = createElement('p', 'card-description', favorite.descripcion);
            const enlace = createElement('a', 'card-link', 'Ver actividad →');
            const planMatch = /^plan-(\d+)$/.exec(String(favorite.id));
            enlace.href = planMatch
                ? `/plan/${planMatch[1]}/`
                : `/actividad?id=${encodeURIComponent(favorite.id)}`;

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
