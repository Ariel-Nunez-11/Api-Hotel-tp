let cacheReservasEmp = [];

document.addEventListener('DOMContentLoaded', () => {
    verificarFlash();
    if (protegerPortal('Empleado')) {
        cargarDatosEmpleado();
    }
});

function cargarDatosEmpleado() {
    cargarInventarioHabitaciones();
    cargarReservasEmpleado();
}

async function cargarInventarioHabitaciones() {
    const res = await apiFetch('/habitaciones');
    if (!res.ok) return;
    const lista = extraerLista(await res.json());
    const tbody = document.getElementById('tabla-inventario-emp');

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay habitaciones creadas</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(h => `
        <tr>
            <td><strong>#${h.id}</strong></td>
            <td>Habitación ${h.numero}</td>
            <td>$${Number(h.precio).toLocaleString('es-AR')}</td>
            <td>${h.activa ? '<span class="badge bg-success">Activa</span>' : '<span class="badge bg-secondary">Dada de Baja</span>'}</td>
            <td>
                ${h.activa
                    ? `<button class="btn btn-outline-danger btn-sm py-0" onclick="cambiarEstadoHab(${h.id}, 'baja')">Dar de Baja</button>`
                    : `<button class="btn btn-outline-success btn-sm py-0" onclick="cambiarEstadoHab(${h.id}, 'reactivar')">Reactivar</button>`
                }
            </td>
        </tr>
    `).join('');
}

async function crearHabitacion(e) {
    e.preventDefault();
    const res = await apiFetch('/habitaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            numero: parseInt(document.getElementById('hab-numero').value),
            precio: parseFloat(document.getElementById('hab-precio').value)
        })
    });
    const data = await res.json();

    if (res.ok) {
        const hab = data.habitacion || data;
        mostrarAlerta(data.mensaje || `Habitación N° ${hab.numero} creada (ID ${hab.id})`, 'success');
        e.target.reset();
        cargarInventarioHabitaciones();
    } else {
        mostrarAlerta(data.error || 'Error al crear habitación', 'danger');
    }
}

async function modificarPrecio() {
    const id = document.getElementById('mod-hab-id').value;
    const precio = document.getElementById('mod-hab-precio').value;
    if (!id || !precio) return mostrarAlerta('Completá ID y nuevo precio', 'warning');

    const res = await apiFetch(`/habitaciones/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ precio: parseFloat(precio) })
    });
    const data = await res.json();

    if (res.ok) {
        const hab = data.habitacion || data;
        mostrarAlerta(data.mensaje || `Precio actualizado a $${hab.precio}`, 'success');
        cargarInventarioHabitaciones();
    } else {
        mostrarAlerta(data.error || 'Error al actualizar precio', 'danger');
    }
}

async function cambiarEstadoHab(id, accion) {
    const url = accion === 'baja' ? `/habitaciones/${id}` : `/habitaciones/${id}/reactivar`;
    const method = accion === 'baja' ? 'DELETE' : 'PATCH';
    const res = await apiFetch(url, { method });
    const data = await res.json();

    if (res.ok) {
        mostrarAlerta(data.mensaje || 'Estado actualizado', 'success');
        cargarInventarioHabitaciones();
    } else {
        mostrarAlerta(data.error || 'Error al cambiar estado', 'danger');
    }
}

async function cargarReservasEmpleado() {
    const res = await apiFetch('/reservas');
    if (!res.ok) return;
    cacheReservasEmp = extraerLista(await res.json());
    document.getElementById('emp-filtro-fecha').value = '';
    renderTablaReservasEmp(cacheReservasEmp);
}

async function filtrarReservasFechaEmp() {
    const fecha = document.getElementById('emp-filtro-fecha').value;
    if (!fecha) return mostrarAlerta('Elegí una fecha para filtrar', 'warning');
    if (cacheReservasEmp.length === 0) {
        const res = await apiFetch('/reservas');
        if (res.ok) cacheReservasEmp = extraerLista(await res.json());
    }
    renderTablaReservasEmp(cacheReservasEmp.filter(r => r.fecha === fecha));
}

function renderTablaReservasEmp(lista) {
    const tbody = document.getElementById('tabla-reservas-emp');
    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay habitaciones reservadas</td></tr>';
        return;
    }
    tbody.innerHTML = lista.map(r => `
        <tr>
            <td><strong>ID ${r.id}</strong></td>
            <td>Habitación ID ${r.habitacion_id}</td>
            <td>Usuario ID ${r.usuario_id}</td>
            <td><span class="badge bg-dark">${r.fecha}</span></td>
            <td><button class="btn btn-danger btn-sm py-0" onclick="cancelarReservaEmp(${r.id})">Cancelar</button></td>
        </tr>
    `).join('');
}

async function buscarDisponiblesEmp(e) {
    e.preventDefault();
    const inicio = document.getElementById('emp-busq-inicio').value;
    const fin = document.getElementById('emp-busq-fin').value || inicio;
    const res = await apiFetch(`/reservas/disponibles?fecha_inicio=${inicio}&fecha_fin=${fin}`);
    const data = await res.json();
    const tbody = document.getElementById('tabla-disponibles-emp');

    if (!res.ok) return mostrarAlerta(data.error || 'Error en búsqueda', 'danger');
    const lista = extraerLista(data);

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Sin habitaciones disponibles</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(h => `
        <tr>
            <td><strong>#${h.id}</strong></td>
            <td>Habitación ${h.numero}</td>
            <td>$${Number(h.precio).toLocaleString('es-AR')}</td>
            <td><span class="badge bg-success">Libre</span></td>
        </tr>
    `).join('');
}

async function cancelarReservaEmp(id) {
    const res = await apiFetch(`/reservas/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
        mostrarAlerta(data.mensaje || `Reserva #${id} cancelada.`, 'success');
        cargarReservasEmpleado();
    } else {
        mostrarAlerta(data.error || 'Error al cancelar', 'danger');
    }
}