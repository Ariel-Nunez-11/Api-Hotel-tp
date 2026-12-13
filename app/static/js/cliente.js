document.addEventListener('DOMContentLoaded', () => {
    verificarFlash();
    if (protegerPortal('Cliente')) {
        cargarMisReservas();
    }
});

async function buscarDisponiblesCli(e) {
    e.preventDefault();
    const inicio = document.getElementById('cli-busq-inicio').value;
    const fin = document.getElementById('cli-busq-fin').value || inicio;
    const precioInput = document.getElementById('cli-busq-precio').value;
    const precioMax = precioInput ? parseFloat(precioInput) : null;

    const res = await apiFetch(`/reservas/disponibles?fecha_inicio=${inicio}&fecha_fin=${fin}`);
    const data = await res.json();
    const tbody = document.getElementById('tabla-disponibles-cli');

    if (!res.ok) return mostrarAlerta(data.error || 'Error en búsqueda', 'danger');

    let lista = extraerLista(data);
    if (precioMax !== null && !isNaN(precioMax)) {
        lista = lista.filter(h => Number(h.precio) <= precioMax);
    }

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Sin habitaciones disponibles para esos filtros</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(h => `
        <tr>
            <td><strong>#${h.id}</strong></td>
            <td>Habitación ${h.numero}</td>
            <td>$${Number(h.precio).toLocaleString('es-AR')}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary py-0" onclick="seleccionarParaReserva(${h.id}, '${inicio}', '${fin}')">
                    Elegir para reservar
                </button>
            </td>
        </tr>
    `).join('');
}

function seleccionarParaReserva(habId, inicio, fin) {
    document.getElementById('res-hab-id').value = habId;
    document.getElementById('res-inicio').value = inicio;
    document.getElementById('res-fin').value = fin;
    mostrarAlerta(`Habitación #${habId} seleccionada del ${inicio} al ${fin}. Tocá "Confirmar Reserva Ahora".`, 'info');
}

async function crearReserva(e) {
    e.preventDefault();
    const res = await apiFetch('/reservas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            habitacion_id: parseInt(document.getElementById('res-hab-id').value),
            fecha_inicio: document.getElementById('res-inicio').value,
            fecha_fin: document.getElementById('res-fin').value
        })
    });
    const data = await res.json();

    if (res.ok) {
        mostrarAlerta(data.mensaje || '¡Reserva confirmada con éxito!', 'success');
        e.target.reset();
        cargarMisReservas();
    } else {
        mostrarAlerta(data.error || 'No se pudo reservar', 'danger');
    }
}

async function cargarMisReservas() {
    const res = await apiFetch('/reservas');
    if (!res.ok) return;
    const lista = extraerLista(await res.json());
    const tbody = document.getElementById('tabla-mis-reservas');

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted small">No tenés reservas activas en este momento.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(r => `
        <tr>
            <td><strong>#${r.id}</strong></td>
            <td>Habitación ID ${r.habitacion_id}</td>
            <td><span class="badge bg-primary">${r.fecha}</span></td>
            <td><button class="btn btn-outline-danger btn-sm py-0" onclick="cancelarReservaCli(${r.id})">Cancelar</button></td>
        </tr>
    `).join('');
}

async function cancelarReservaCli(id) {
    const res = await apiFetch(`/reservas/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (res.ok) {
        mostrarAlerta(data.mensaje || `Reserva #${id} cancelada correctamente.`, 'success');
        cargarMisReservas();
    } else {
        mostrarAlerta(data.error || 'Error al cancelar', 'danger');
    }
}