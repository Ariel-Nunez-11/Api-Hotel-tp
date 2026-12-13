document.addEventListener('DOMContentLoaded', () => {
    verificarFlash();
    const token = getToken();
    const rol = getUserRol();
    if (token && rol && !tokenExpirado(token)) {
        window.location.href = rol === 'Empleado' ? '/empleado' : '/cliente';
    }
});

async function registro(e) {
    e.preventDefault();
    const user = document.getElementById('reg-user').value;
    const rol = document.getElementById('reg-rol').value;

    const res = await fetch('/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: user,
            password: document.getElementById('reg-pass').value,
            rol: rol
        })
    });
    const data = await res.json();

    if (res.ok) {
        mostrarAlerta(data.mensaje || `Cuenta creada para "${user}" con rol ${rol}.`, 'success');
        e.target.reset();
    } else {
        mostrarAlerta(data.error || 'Error al registrar usuario', 'danger');
    }
}

async function login(e, rolEsperado) {
    e.preventDefault();
    const userInput = rolEsperado === 'Empleado' ? 'login-emp-user' : 'login-cli-user';
    const passInput = rolEsperado === 'Empleado' ? 'login-emp-pass' : 'login-cli-pass';
    const uName = document.getElementById(userInput).value;
    const uPass = document.getElementById(passInput).value;

    const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: uName, password: uPass })
    });
    const data = await res.json();

    if (!res.ok) {
        return mostrarAlerta(data.error || 'Credenciales inválidas', 'danger');
    }

    const payload = parseJwt(data.access_token);
    const rolReal = payload.rol || data.rol;

    if (rolReal !== rolEsperado) {
        return mostrarAlerta(
            `Acceso denegado: El usuario "${uName}" tiene rol ${rolReal}. Ingresá por el portal de ${rolReal}s.`,
            'warning'
        );
    }

    localStorage.setItem('jwt_token', data.access_token);
    localStorage.setItem('user_rol', rolReal);
    localStorage.setItem('username', uName);

    window.location.href = rolReal === 'Empleado' ? '/empleado' : '/cliente';
}