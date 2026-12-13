function getToken() {
    return localStorage.getItem('jwt_token');
}

function getUserRol() {
    return localStorage.getItem('user_rol');
}

function getUsername() {
    return localStorage.getItem('username');
}

function parseJwt(token) {
    try {
        return JSON.parse(atob(token.split('.')[1]));
    } catch (e) {
        return {};
    }
}

function tokenExpirado(token) {
    const payload = parseJwt(token);
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
}

function mostrarAlerta(mensaje, tipo = 'success') {
    const box = document.getElementById('alert-box');
    if (!box) return;
    box.className = `alert alert-${tipo} shadow-sm`;
    box.textContent = mensaje;
    box.classList.remove('d-none');
    setTimeout(() => box.classList.add('d-none'), 5000);
}

function verificarFlash() {
    const msg = sessionStorage.getItem('flash_msg');
    const tipo = sessionStorage.getItem('flash_tipo') || 'info';
    if (msg) {
        mostrarAlerta(msg, tipo);
        sessionStorage.removeItem('flash_msg');
        sessionStorage.removeItem('flash_tipo');
    }
}

function logout(mensaje = 'Sesión finalizada.', tipo = 'info') {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_rol');
    localStorage.removeItem('username');
    if (mensaje) {
        sessionStorage.setItem('flash_msg', mensaje);
        sessionStorage.setItem('flash_tipo', tipo);
    }
    window.location.href = '/';
}

function protegerPortal(rolRequerido) {
    const token = getToken();
    const rol = getUserRol();

    if (!token || !rol || tokenExpirado(token)) {
        logout('Tu sesión expiró o no iniciaste sesión. Ingresá nuevamente.', 'warning');
        return false;
    }

    if (rol !== rolRequerido) {
        window.location.href = rol === 'Empleado' ? '/empleado' : '/cliente';
        return false;
    }

    document.getElementById('nav-username').textContent = getUsername();
    const badge = document.getElementById('nav-rol');
    badge.textContent = rol;
    badge.className = rol === 'Empleado' ? 'badge bg-warning text-dark' : 'badge bg-info text-dark';
    return true;
}

function extraerLista(data) {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
        for (const key of Object.keys(data)) {
            if (Array.isArray(data[key])) return data[key];
        }
    }
    return [];
}

async function apiFetch(url, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
        logout('Tu sesión expiró. Por favor, volvé a iniciar sesión.', 'warning');
        throw new Error('Token expirado');
    }
    return res;
}