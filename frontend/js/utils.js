// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ===== SESSION (simple localStorage) =====
const TixifyLocation = {
    get() {
        try { return JSON.parse(localStorage.getItem('tixify_city') || 'null'); }
        catch { return null; }
    },
    set(city) {
        if (city?.id) localStorage.setItem('tixify_city', JSON.stringify({ id: city.id, name: city.name, state: city.state || '' }));
    },
    clear() { localStorage.removeItem('tixify_city'); }
};

const TixifyCityPicker = {
    mount(container, cities, selectedId, onSelect, allLabel = 'All cities') {
        if (typeof container === 'string') container = document.getElementById(container);
        if (!container) return;
        const selectedCity = cities.find(city => Number(city.id) === Number(selectedId)) || null;
        const pickerId = `city-menu-${Math.random().toString(36).slice(2, 9)}`;
        container.classList.add('tixify-city-picker');
        container.replaceChildren();
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'tixify-city-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', pickerId);
        trigger.innerHTML = '<span class="tixify-city-trigger-label"></span><span class="tixify-city-chevron" aria-hidden="true">⌄</span>';
        const label = trigger.querySelector('.tixify-city-trigger-label');
        label.textContent = selectedCity?.name || allLabel;
        const menu = document.createElement('div');
        menu.className = 'tixify-city-menu';
        menu.id = pickerId;
        menu.hidden = true;
        const search = document.createElement('input');
        search.type = 'search';
        search.className = 'tixify-city-search';
        search.placeholder = 'Search a city…';
        search.setAttribute('aria-label', 'Search cities');
        const options = document.createElement('div');
        options.className = 'tixify-city-options';
        options.setAttribute('role', 'listbox');
        options.setAttribute('aria-label', 'Available cities');
        const choices = [{ city: null, name: allLabel }, ...cities.map(city => ({ city, name: city.name }))];
        const buttons = choices.map(({ city, name }) => {
            const option = document.createElement('button');
            option.type = 'button';
            option.className = 'tixify-city-option';
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', String(city ? Number(city.id) === Number(selectedCity?.id) : !selectedCity));
            option.dataset.cityName = name.toLocaleLowerCase();
            const nameNode = document.createElement('span');
            nameNode.textContent = name;
            const check = document.createElement('span');
            check.className = 'tixify-city-check';
            option.append(nameNode, check);
            option.addEventListener('click', () => {
                label.textContent = city?.name || allLabel;
                menu.hidden = true;
                trigger.setAttribute('aria-expanded', 'false');
                search.value = '';
                buttons.forEach(button => button.setAttribute('aria-selected', String(button === option)));
                buttons.forEach(button => button.hidden = false);
                onSelect(city);
            });
            options.appendChild(option);
            return option;
        });
        const updateOptions = () => {
            const query = search.value.trim().toLocaleLowerCase();
            let visible = 0;
            buttons.forEach(button => {
                button.hidden = !button.dataset.cityName.includes(query);
                if (!button.hidden) visible += 1;
            });
            empty.hidden = visible > 0;
        };
        const empty = document.createElement('p');
        empty.className = 'tixify-city-empty';
        empty.textContent = 'No cities match your search.';
        empty.hidden = true;
        menu.append(search, options, empty);
        container.append(trigger, menu);
        trigger.addEventListener('click', () => {
            menu.hidden = !menu.hidden;
            trigger.setAttribute('aria-expanded', String(!menu.hidden));
            if (!menu.hidden) { search.value = ''; updateOptions(); search.focus(); }
        });
        search.addEventListener('input', updateOptions);
        document.addEventListener('pointerdown', event => {
            if (!event.target.closest(`#${pickerId}`) && !event.target.closest(`#${container.id}`)) {
                menu.hidden = true;
                trigger.setAttribute('aria-expanded', 'false');
            }
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !menu.hidden) {
                menu.hidden = true;
                trigger.setAttribute('aria-expanded', 'false');
                trigger.focus();
            }
        });
    }
};

function languageKey(language) {
    return String(language ?? '').trim().toLocaleLowerCase();
}

function languageLabel(language) {
    return String(language ?? '').trim().toLocaleLowerCase().replace(/(^|\s)(\p{L})/gu, (_, gap, letter) => `${gap}${letter.toLocaleUpperCase()}`);
}

const TixifyLanguages = [
    'Assamese', 'Bengali', 'Bhojpuri', 'Bodo', 'Chhattisgarhi', 'Dogri', 'English', 'Gujarati',
    'Haryanvi', 'Hindi', 'Kannada', 'Kashmiri', 'Konkani', 'Magahi', 'Maithili', 'Malayalam',
    'Manipuri', 'Marathi', 'Nepali', 'Odia', 'Punjabi', 'Rajasthani', 'Sanskrit', 'Santali',
    'Sindhi', 'Tamil', 'Telugu', 'Tulu', 'Urdu'
];

function setLoggedInUser(user) {
    sessionStorage.removeItem('tixify_portal_token');
    sessionStorage.removeItem('tixify_portal_user');
    if (user?.token) sessionStorage.setItem('tixify_customer_token', user.token);
    const safeUser = { ...user };
    delete safeUser.token;
    localStorage.setItem('bms_user', JSON.stringify(safeUser));
    updateNavUser();
}

function isStaffPortalPage() {
    return ['admin.html', 'admin-login.html', 'admin-register.html', 'super-admin.html', 'theatre-admin.html']
        .includes(window.location.pathname.split('/').pop());
}

function getPortalUser() {
    try { return JSON.parse(sessionStorage.getItem('tixify_portal_user') || 'null'); }
    catch { sessionStorage.removeItem('tixify_portal_user'); return null; }
}

function setPortalUser(user) {
    if (!user?.token) throw new Error('The portal did not return a secure sign-in session.');
    localStorage.removeItem('bms_user');
    sessionStorage.removeItem('tixify_customer_token');
    sessionStorage.setItem('tixify_portal_token', user.token);
    const safeUser = { ...user };
    delete safeUser.token;
    sessionStorage.setItem('tixify_portal_user', JSON.stringify(safeUser));
    updateNavUser();
}

function getLoggedInUser() {
    if (isStaffPortalPage()) return getPortalUser();
    try {
        const raw = localStorage.getItem('bms_user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        localStorage.removeItem('bms_user');
        return null;
    }
}

function logout() {
    if (isStaffPortalPage()) {
        const user = getPortalUser();
        if (typeof PortalAPI !== 'undefined') PortalAPI.logout().catch(() => {});
        sessionStorage.removeItem('tixify_portal_token');
        sessionStorage.removeItem('tixify_portal_user');
        updateNavUser();
        window.location.replace(getPagePath(user?.role === 'THEATRE_ADMIN' ? 'pages/theatre-admin.html' : 'pages/admin-login.html'));
        return;
    }
    if (typeof PortalAPI !== 'undefined') PortalAPI.logout().catch(() => {});
    localStorage.removeItem('bms_user');
    sessionStorage.removeItem('tixify_customer_token');
    updateNavUser();
    showToast('Logged out successfully', 'success');
    const page = window.location.pathname.split('/').pop();
    if (!['index.html', 'login.html', 'register.html', 'admin-login.html', 'admin-register.html'].includes(page)) {
        window.location.replace(window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html');
    }
}

let watchPartyNotificationsRequested = false;
let watchPartyNotificationTimer = null;
function updateNavUser() {
    const navUser = document.getElementById('nav-user');
    const navLinks = document.querySelector('.nav-links');
    const user = getLoggedInUser();

    if (navLinks) {
        navLinks.querySelectorAll('a').forEach(link => {
            const href = link.getAttribute('href') || '';
            const label = link.textContent.trim();
            const isHome = label === 'Home' || /(^|\/)index\.html(?:$|[?#])/.test(href);
            const isAdmin = /(^|\/)(admin|super-admin)\.html(?:$|[?#])/.test(href);
            link.hidden = user ? (isAdmin && !['ADMIN', 'SUPER_ADMIN'].includes(String(user.role || '').toUpperCase())) : !isHome;
        });
    }

    if (navLinks && user && !isStaffPortalPage() && !navLinks.querySelector('.watch-parties-nav-link')) {
        const link = document.createElement('a');
        link.href = getPagePath('pages/watch-parties.html');
        link.className = 'watch-parties-nav-link';
        link.innerHTML = 'Watch Parties <span class="watch-parties-nav-count" aria-hidden="true" hidden></span>';
        if (window.location.pathname.includes('watch-parties.html')) link.classList.add('active');
        navLinks.appendChild(link);
    }
    const watchPartyLink = navLinks?.querySelector('.watch-parties-nav-link');
    if (!user || isStaffPortalPage()) {
        watchPartyLink?.remove();
        clearInterval(watchPartyNotificationTimer);
        watchPartyNotificationTimer = null;
        watchPartyNotificationsRequested = false;
    } else if (watchPartyLink && !watchPartyNotificationsRequested && typeof WatchPartyAPI !== 'undefined') {
        watchPartyNotificationsRequested = true;
        const refreshBadge = () => {
            if (document.hidden) return;
            WatchPartyAPI.pendingInvites().then(invites => {
                const currentLink = document.querySelector('.watch-parties-nav-link');
                const badge = currentLink?.querySelector('.watch-parties-nav-count');
                if (!badge) return;
                badge.textContent = invites.length > 9 ? '9+' : String(invites.length);
                badge.hidden = invites.length === 0;
                currentLink.setAttribute('aria-label', invites.length
                    ? `Watch Parties, ${invites.length} pending invites` : 'Watch Parties');
            }).catch(() => {});
        };
        refreshBadge();
        watchPartyNotificationTimer = setInterval(refreshBadge, 30000);
        if (!window.watchPartyVisibilityListenerAdded) {
            document.addEventListener('visibilitychange', refreshBadge);
            window.watchPartyVisibilityListenerAdded = true;
        }
    }

    if (!navUser) return;
    navUser.replaceChildren();
    if (user) {
        const greeting = document.createElement('span');
        greeting.className = 'nav-greeting';
        greeting.textContent = 'Hi, ' + (user.name || 'there');
        const logoutButton = document.createElement('button');
        logoutButton.type = 'button';
        logoutButton.className = 'btn btn-sm btn-outline';
        logoutButton.textContent = 'Logout';
        logoutButton.addEventListener('click', logout);
        navUser.append(greeting, logoutButton);
    } else {
        const loginLink = document.createElement('a');
        loginLink.href = getPagePath('pages/login.html');
        loginLink.className = 'btn btn-sm btn-outline';
        loginLink.textContent = 'Login';
        const signupLink = document.createElement('a');
        signupLink.href = getPagePath('pages/register.html');
        signupLink.className = 'btn btn-sm btn-primary';
        signupLink.textContent = 'Sign Up';
        navUser.append(loginLink, signupLink);
    }
}

function ensurePageAccess() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    const publicPages = ['index.html', 'login.html', 'register.html', 'admin-login.html', 'admin-register.html',
        'theatre-registration.html', 'theatre-admin.html'];
    if (publicPages.includes(page)) return true;

    const user = getLoggedInUser();
    if (['admin.html', 'super-admin.html'].includes(page)) {
        const role = String(user?.role || '').toUpperCase();
        const allowed = page === 'super-admin.html' ? ['SUPER_ADMIN', 'ADMIN'].includes(role)
            : ['ADMIN', 'SUPER_ADMIN'].includes(role);
        if (!user || !sessionStorage.getItem('tixify_portal_token') || !allowed) {
            window.location.replace(getPagePath('pages/admin-login.html'));
            return false;
        }
        return true;
    }
    const portalRole = String(user?.role || '').toUpperCase();
    if (user && page !== 'theatre-admin.html' && portalRole !== 'USER') {
        const target = portalRole === 'THEATRE_ADMIN' ? 'pages/theatre-admin.html'
            : ['ADMIN', 'SUPER_ADMIN'].includes(portalRole) ? 'pages/super-admin.html' : 'pages/login.html';
        window.location.replace(getPagePath(target));
        return false;
    }
    if (!user) {
        const returnTo = '../pages/' + page + window.location.search;
        window.location.replace(getPagePath('pages/login.html') + '?returnTo=' + encodeURIComponent(returnTo));
        return false;
    }
    return true;
}// Helper to resolve paths whether we're in root or pages/
function getPagePath(path) {
    if (window.location.pathname.includes('/pages/')) {
        return path.replace('pages/', '').replace('../', '');
        // we're inside pages/, so relative paths differ
    }
    return path;
}

function getBasePath() {
    return window.location.pathname.includes('/pages/') ? '../' : './';
}

// ===== LOADING SPINNER =====
function showLoading(containerId) {
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
}

function showEmpty(containerId, message = 'No data found') {
    const el = document.getElementById(containerId);
    if (!el) return;
    const state = document.createElement('div');
    state.className = 'empty-state';
    const icon = document.createElement('div');
    icon.className = 'icon';
    icon.textContent = 'Tixify';
    const text = document.createElement('p');
    text.textContent = message;
    state.append(icon, text);
    el.replaceChildren(state);
}

// ===== MODAL HELPERS =====
function openModal(modalId) {
    document.getElementById(modalId)?.classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId)?.classList.remove('active');
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
    }
});

// ===== ON LOAD =====
document.addEventListener('DOMContentLoaded', () => {
    updateNavUser();
    ensurePageAccess();
});

// Re-render the account controls when returning to a page from the browser
// back/forward cache or after another tab changes the signed-in account.
window.addEventListener('pageshow', updateNavUser);
window.addEventListener('storage', event => {
    if (event.key === 'bms_user') updateNavUser();
});
