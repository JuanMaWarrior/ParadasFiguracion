// Configuración de Tailwind (Protección contra fallos de carga del CDN)
if (typeof tailwind !== 'undefined') {
    tailwind.config = {
        theme: {
            extend: {
                colors: {
                    ferrosvel: '#D32F2F',
                    industrial: '#212121',
                    surface: '#F5F5F5',
                }
            }
        }
    }
} else {
    console.warn("Tailwind CSS no pudo cargarse desde el CDN. La interfaz podría no verse correctamente.");
}

// Configuración de Sedes y Máquinas
const SEDES = {
    'BELEN': [
        'Focus 5', 'Focus 6', 'Cizalla Manual', 'Cizalla Caimano',
        'Figuradora Caimano', 'Figuradora 2', 'Focus 4'
    ],
    'CENTRO DE SERVICIOS': [
        'Cizalla ERMAKSAN', 'Cizalla DURMA', 'Plegadora ERMAKSAN',
        'Plegadora DURMA', 'Roladora DURMA', 'Pantógrafo MaxPro', 'Pantógrafo XPR-300Pro'
    ],
    'GUARNE': [
        'Cortadora 05', 'Estribadora 08', 'Figuradora 06',
        'Figuradora 07', 'Roladora 04'
    ],
    'BARRANQUILLA': [
        'Estribadora', 'Cortadora', 'Dobladora 01', 'Dobladora 02'
    ]
};


async function cargarDatosBackend() {
    try {
        const resp = await fetch('api.php?action=get_data');
        const data = await resp.json();

        if (data.error) {
            console.error("Error del API:", data.error);
            return;
        }

        USUARIOS = data.usuarios || [];
        registros = data.registros || [];

        // Sincronizar sesión actual si el usuario está logueado
        if (sesion.estaLogueado && sesion.usuario) {
            const uActualizado = USUARIOS.find(u => u.usuario === sesion.usuario.usuario);
            if (uActualizado) {
                sesion.usuario = uActualizado;
                localStorage.setItem('ferrosvel_session', JSON.stringify(sesion));
            }
        }

        actualizarInterfaz();
    } catch (e) {
        console.error("Error al cargar datos del backend:", e);
    }
}

function formatearFechaHora() {
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');
    return `${año}-${mes}-${dia} ${horas}:${minutos}:${segundos}`;
}

// Navegación
function cambiarPestaña(idPestaña) {
    document.querySelectorAll('.contenido-pestaña').forEach(s => s.classList.add('hidden'));
    document.querySelectorAll('.boton-nav').forEach(b => {
        b.classList.remove('text-ferrosvel');
        b.classList.add('text-gray-400');
    });

    document.getElementById(`pestaña-${idPestaña}`).classList.remove('hidden');
    document.getElementById(`nav-${idPestaña}`).classList.remove('text-gray-400');
    document.getElementById(`nav-${idPestaña}`).classList.add('text-ferrosvel');

    if (idPestaña === 'usuarios' && sesion.usuario.rol.startsWith('admin')) {
        generarUsuarios();
    }
}

// Lógica de Modal Personalizado
function mostrarAlerta(mensaje, tipo = 'info') {
    const modal = document.getElementById('modal-personalizado');
    const contenedor = document.getElementById('contenedor-modal');
    const icono = document.getElementById('icono-modal');
    const contenedorIcono = document.getElementById('contenedor-icono-modal');
    const titulo = document.getElementById('titulo-modal');
    const msg = document.getElementById('mensaje-modal');

    // Configuración según el tipo
    if (tipo === 'success') {
        contenedorIcono.className = "p-4 rounded-full bg-green-100 text-green-600";
        icono.setAttribute('data-lucide', 'check-circle');
        titulo.innerText = "Éxito";
        titulo.className = "text-xl font-black text-green-700 uppercase tracking-tight";
    } else if (tipo === 'error') {
        contenedorIcono.className = "p-4 rounded-full bg-red-100 text-red-600";
        icono.setAttribute('data-lucide', 'alert-circle');
        titulo.innerText = "Error";
        titulo.className = "text-xl font-black text-red-700 uppercase tracking-tight";
    } else {
        contenedorIcono.className = "p-4 rounded-full bg-blue-100 text-blue-600";
        icono.setAttribute('data-lucide', 'info');
        titulo.innerText = "Aviso";
        titulo.className = "text-xl font-black text-blue-700 uppercase tracking-tight";
    }

    msg.innerText = mensaje;

    // Refrescar iconos
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // Mostrar modal
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('mostrar-modal');
        contenedor.classList.add('animar-modal');
    }, 10);
}

function cerrarModal() {
    const modal = document.getElementById('modal-personalizado');
    const contenedor = document.getElementById('contenedor-modal');

    modal.classList.remove('mostrar-modal');
    contenedor.classList.remove('animar-modal');

    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

// Abrir flujo de registro rápido para una máquina específica (Ahora vía Modal)
function irARegistrar(idMaquina) {
    const modal = document.getElementById('modal-registro');
    const contenedor = document.getElementById('contenedor-modal-registro');

    // Inyectar datos
    document.getElementById('maquina-registro-form').value = idMaquina;
    document.getElementById('motivo-registro-form').value = "";
    document.getElementById('comentarios-registro-form').value = "";

    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        contenedor.classList.remove('scale-95');
        contenedor.classList.add('scale-100');
    }, 10);

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function cerrarModalRegistro() {
    const modal = document.getElementById('modal-registro');
    const contenedor = document.getElementById('contenedor-modal-registro');

    modal.classList.remove('opacity-100');
    contenedor.classList.add('scale-95');
    contenedor.classList.remove('scale-100');

    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

function registrarParadaDirecta(nombreMaquina, motivo, comentarios = "") {
    // Verificar si ya está parada
    if (registros.some(r => r.maquina === nombreMaquina && !r.fechaReinicio)) {
        mostrarAlerta(`Error: La máquina ${nombreMaquina} ya se encuentra en estado de PARADA.`, 'error');
        return;
    }

    // Buscar sede para esta máquina
    let sedeRegistro = 'BELEN'; // Por defecto
    for (const [nombreSede, máquinas] of Object.entries(SEDES)) {
        if (máquinas.includes(nombreMaquina)) {
            sedeRegistro = nombreSede;
            break;
        }
    }

    const nuevoRegistro = {
        id: Date.now(),
        maquina: nombreMaquina,
        sede: sedeRegistro,
        operario: sesion.usuario.nombre,
        motivo: comentarios ? `${motivo}: ${comentarios}` : motivo,
        fechaParada: formatearFechaHora(),
        fechaReinicio: null,
        duracion: 0
    };

    fetch('api.php?action=save_record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoRegistro)
    }).then(r => r.json()).then(data => {
        if (data.success) {
            registros.unshift(nuevoRegistro);
            actualizarInterfaz();
            mostrarAlerta(`NOTIFICADO: ${nombreMaquina} ha sido reportada como PARADA.`, 'success');
        } else {
            mostrarAlerta("Error al guardar en base de datos: " + data.error, "error");
        }
    });
}

// El formulario anterior se mantiene oculto por compatibilidad pero el flujo principal es directo
const formParada = document.getElementById('formulario-parada');
if (formParada) {
    formParada.addEventListener('submit', (e) => {
        e.preventDefault();
        const mac = document.getElementById('maquina-formulario').value;
        const mot = document.getElementById('motivo-formulario').value;

        if (!mac || !mot) return;

        registrarParadaDirecta(mac, mot);
        e.target.reset();
        cambiarPestaña('inicio');
    });
}

// Escuchar envío del nuevo modal de registro directo
const formRegistroDirecto = document.getElementById('formulario-registro-directo');
if (formRegistroDirecto) {
    formRegistroDirecto.addEventListener('submit', (e) => {
        e.preventDefault();
        const mac = document.getElementById('maquina-registro-form').value;
        const mot = document.getElementById('motivo-registro-form').value;
        const com = document.getElementById('comentarios-registro-form').value;

        if (!mac || !mot) return;

        registrarParadaDirecta(mac, mot, com);
        cerrarModalRegistro();
    });
}

// Lógica de Reinicio de Máquina
function reiniciarMaquina(idMaquina) {
    const registro = registros.find(r => r.maquina === idMaquina && !r.fechaReinicio);
    if (!registro) return;

    const ahora = new Date();
    const cadenaReinicio = formatearFechaHora();
    const fechaParada = new Date(registro.fechaParada.replace(' ', 'T'));

    // Calcular minutos
    const diffMs = ahora - fechaParada;
    const diffMins = Math.round(diffMs / 60000);

    const registroActualizado = { ...registro, fechaReinicio: cadenaReinicio, duracion: diffMins };

    fetch('api.php?action=save_record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registroActualizado)
    }).then(r => r.json()).then(data => {
        if (data.success) {
            registro.fechaReinicio = cadenaReinicio;
            registro.duracion = diffMins;
            actualizarInterfaz();
            mostrarAlerta(`ÉXITO: ${idMaquina} ha reiniciado operaciones después de ${diffMins} minutos.`, 'success');
        } else {
            mostrarAlerta("Error al actualizar reinicio: " + data.error, "error");
        }
    });
}

function guardarDatos() {
    // Función mantenida por compatibilidad pero ahora se guarda por registro individual
}

function eliminarRegistro(id) {
    const modal = document.getElementById('modal-confirmacion');
    const contenedor = document.getElementById('contenedor-modal-confirmacion');
    const mensaje = document.getElementById('mensaje-confirmacion-eliminar');
    const boton = document.getElementById('boton-confirmar-eliminar');
    const titulo = document.getElementById('titulo-confirmacion-eliminar');

    if (titulo) titulo.innerText = "¿Eliminar Registro?";
    mensaje.innerText = "Esta acción eliminará definitivamente el registro. No se puede deshacer.";

    // Configurar el botón de confirmar (limpiar eventos previos)
    const nuevoBoton = boton.cloneNode(true);
    boton.parentNode.replaceChild(nuevoBoton, boton);

    nuevoBoton.addEventListener('click', () => {
        fetch(`api.php?action=delete_record&id=${id}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    registros = registros.filter(r => String(r.id) !== String(id));
                    actualizarInterfaz();
                    cerrarModalConfirmacion();
                    mostrarAlerta('Registro eliminado correctamente.', 'success');
                } else {
                    mostrarAlerta(data.error, "error");
                }
            });
    });

    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        contenedor.classList.remove('scale-95');
        contenedor.classList.add('scale-100');
    }, 10);

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function generarTarjetaMaquina(nombreM, nombreSede) {
    const paradaActiva = registros.find(r => r.maquina === nombreM && !r.fechaReinicio);
    const estaParada = !!paradaActiva;

    return `
        <div onclick="${estaParada ? '' : `irARegistrar('${nombreM}')`}" 
             class="bg-white p-6 rounded-3xl shadow-lg transition-all ${estaParada ? 'tarjeta-maquina-parada scale-[1.02]' : 'tarjeta-maquina-operando opacity-90 hover:scale-105 cursor-pointer'}">
            <div class="flex justify-between items-start mb-4">
                <div class="p-2 bg-gray-50 rounded-xl">
                    <i data-lucide="factory" class="${estaParada ? 'text-ferrosvel' : 'text-green-500'} w-6 h-6"></i>
                </div>
                <span class="w-4 h-4 rounded-full ${estaParada ? 'bg-ferrosvel animate-pulse' : 'bg-green-500'} shadow-sm"></span>
            </div>
            <h3 class="text-xl font-black text-industrial mb-1">${nombreM}</h3>
            ${sesion.usuario.rol.startsWith('admin') && !sesion.maquina ? `<p class="text-[9px] font-bold text-gray-400 uppercase mb-3">${nombreSede}</p>` : ''}
            <p class="text-[10px] font-bold tracking-widest ${estaParada ? 'text-ferrosvel' : 'text-green-600'} uppercase mb-4">
                ${estaParada ? 'PARADA' : 'OPERANDO'}
            </p>
            ${estaParada ? `
                <div class="bg-red-50 p-3 rounded-xl mb-4">
                    <p class="text-[8px] text-gray-500 font-bold mb-1 uppercase">Motivo: ${paradaActiva.motivo}</p>
                    <p class="text-[8px] text-gray-400 italic">Desde: ${paradaActiva.fechaParada.slice(11)}</p>
                </div>
                <button onclick="event.stopPropagation(); reiniciarMaquina('${nombreM}')" class="w-full bg-industrial hover:bg-black text-white py-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center space-x-2">
                    <i data-lucide="play" class="w-3 h-3"></i>
                    <span>REINICIAR</span>
                </button>
            ` : `
                <div class="h-16 flex flex-col items-center justify-center border border-dashed border-green-100 rounded-xl">
                    <i data-lucide="plus-circle" class="text-green-200 w-6 h-6"></i>
                    <span class="text-[8px] text-green-300 font-bold uppercase mt-1">Notificar</span>
                </div>
            `}
        </div>
    `;
}

function actualizarInterfaz() {
    if (!sesion.estaLogueado) return;

    // Verificar si estamos en un estado que requiere actualización de interfaz
    if (!sesion.usuario.rol.startsWith('admin') && !sesion.maquina) return;

    // Actualizar Información del Encabezado
    document.getElementById('nombre-pantalla-usuario').innerText = sesion.usuario.nombre;
    document.getElementById('maquina-pantalla-usuario').innerText = sesion.maquina || 'Vista Global';
    document.getElementById('subtitulo-encabezado').innerText = sesion.usuario.rol.startsWith('admin') && !sesion.maquina ? 'Gestión Global de Planta' : `Gestión de Paradas - ${sesion.sede}`;

    // Navegación exclusiva para administradores
    const navUsuarios = document.getElementById('nav-usuarios');
    if (sesion.usuario.rol.startsWith('admin')) {
        navUsuarios.classList.remove('hidden');
    } else {
        navUsuarios.classList.add('hidden');
    }

    const contenedorRejilla = document.getElementById('rejilla-maquinas');
    contenedorRejilla.innerHTML = ''; // Limpiar contenido actual

    if (sesion.usuario.rol.startsWith('admin') && !sesion.maquina) {
        // Vista Global o de Sede (Administradores)
        contenedorRejilla.className = "flex flex-col space-y-12";

        Object.entries(SEDES).forEach(([nombreSede, máquinas]) => {
            // Filtrar sede si es admin_sede
            if (sesion.usuario.rol === 'admin_sede' && nombreSede !== sesion.sede) return;

            const seccion = document.createElement('div');
            seccion.className = "space-y-6";

            seccion.innerHTML = `
                <div class="flex items-center space-x-4">
                    <div class="h-8 w-1 bg-ferrosvel rounded-full"></div>
                    <h2 class="text-xl font-black text-industrial uppercase tracking-widest">${nombreSede}</h2>
                    <div class="h-[1px] flex-grow bg-gray-200"></div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    ${máquinas.map(nombreM => generarTarjetaMaquina(nombreM, nombreSede)).join('')}
                </div>
            `;
            contenedorRejilla.appendChild(seccion);
        });
    } else {
        // Vista Individual o de Operario
        contenedorRejilla.className = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4";
        contenedorRejilla.innerHTML = generarTarjetaMaquina(sesion.maquina, sesion.sede);
    }

    // Refrescar Iconos después de la inyección
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // Actualizar Historial
    const tbody = document.getElementById('cuerpo-historial');
    const fInicio = document.getElementById('filtro-fecha-inicio')?.value;
    const fFin = document.getElementById('filtro-fecha-fin')?.value;

    const registrosFiltrados = registros.filter(r => {
        // Filtro por Rol / Permisos
        let cumplePermiso = false;
        if (sesion.usuario.rol === 'admin_general' && !sesion.maquina) cumplePermiso = true;
        else if (sesion.usuario.rol === 'admin_sede' && !sesion.maquina) cumplePermiso = r.sede === sesion.sede;
        else cumplePermiso = r.maquina === sesion.maquina;

        if (!cumplePermiso) return false;

        // Filtro por Fecha
        if (fInicio) {
            const fechaR = new Date(r.fechaParada.split(' ')[0]);
            const fechaI = new Date(fInicio);
            if (fechaR < fechaI) return false;
        }
        if (fFin) {
            const fechaR = new Date(r.fechaParada.split(' ')[0]);
            const fechaF = new Date(fFin);
            if (fechaR > fechaF) return false;
        }

        return true;
    });

    tbody.innerHTML = registrosFiltrados.map(r => `
        <tr class="hover:bg-gray-50/50 transition-all text-xs border-b border-gray-50">
            <td class="px-6 py-4 font-black text-industrial">${r.maquina}</td>
            <td class="px-6 py-4"><span class="bg-gray-100 px-2 py-1 rounded-full font-bold uppercase text-[9px]">${r.motivo}</span></td>
            <td class="px-6 py-4 font-mono text-gray-400 text-[10px]">${r.fechaParada}</td>
            <td class="px-6 py-4 font-mono text-[10px]">${r.fechaReinicio || '<span class="text-ferrosvel animate-pulse">PENDIENTE</span>'}</td>
            <td class="px-6 py-4">
                ${r.fechaReinicio ? `<span class="bg-red-50 text-ferrosvel font-black px-2 py-1 rounded text-[10px]">${r.duracion} MIN</span>` : '-'}
            </td>
            ${sesion.usuario.rol.startsWith('admin') ? `
            <td class="px-6 py-4 text-right">
                <button onclick="eliminarRegistro(${r.id})" class="text-gray-300 hover:text-red-500 transition-colors">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </td>` : '<td class="hidden"></td>'}
        </tr>
    `).join('');

    // Ajustar Formulario por Rol y Controles Restringidos
    const botonExportar = document.getElementById('boton-exportar');
    const encabezadoAccion = document.getElementById('encabezado-accion-historial');

    if (sesion.usuario.rol.startsWith('admin')) {
        if (botonExportar) botonExportar.classList.remove('hidden');
        if (encabezadoAccion) encabezadoAccion.classList.remove('hidden');
    }

    // Actualizar Contadores
    const resumenTexto = `${registrosFiltrados.length} Eventos`;
    if (document.getElementById('recuento-resumen')) {
        document.getElementById('recuento-resumen').innerText = resumenTexto;
    }
    if (document.getElementById('recuento-resumen-historial')) {
        document.getElementById('recuento-resumen-historial').innerText = resumenTexto;
    }

    if (sesion.usuario.rol.startsWith('admin')) {
        generarUsuarios();
    }

    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    actualizarStatsMensuales();
}

function actualizarStatsMensuales() {
    const ahora = new Date();
    const mesActual = ahora.getMonth();
    const añoActual = ahora.getFullYear();

    const mesPasadoFecha = new Date(añoActual, mesActual - 1, 1);
    const mesPasado = mesPasadoFecha.getMonth();
    const añoPasado = mesPasadoFecha.getFullYear();

    // Filtramos según los registros visibles para el usuario (sede/máquina)
    const registrosVisibles = registros.filter(r => {
        if (sesion.usuario.rol === 'admin_general' && !sesion.maquina) return true;
        if (sesion.usuario.rol === 'admin_sede' && !sesion.maquina) return r.sede === sesion.sede;
        return r.maquina === sesion.maquina;
    });

    const cuentaMesActual = registrosVisibles.filter(r => {
        const d = new Date(r.fechaParada.split(' ')[0] + 'T00:00:00');
        // Caso 1: El evento inició en el mes actual
        if (d.getMonth() === mesActual && d.getFullYear() === añoActual) return true;
        // Caso 2: El evento inició antes pero sigue activo (parada en curso)
        if (!r.fechaReinicio && d < new Date(añoActual, mesActual, 1)) return true;
        return false;
    }).length;

    const cuentaMesPasado = registrosVisibles.filter(r => {
        const d = new Date(r.fechaParada.split(' ')[0] + 'T00:00:00');
        return d.getMonth() === mesPasado && d.getFullYear() === añoPasado;
    }).length;

    const elActual = document.getElementById('stats-mes-actual');
    const elPasado = document.getElementById('stats-mes-pasado');
    if (elActual) elActual.innerText = cuentaMesActual;
    if (elPasado) elPasado.innerText = cuentaMesPasado;
}

// LÓGICA DE GESTIÓN DE USUARIOS
function guardarUsuarios() {
    // Sincronizado vía API
}

function generarUsuarios() {
    const tbody = document.getElementById('cuerpo-tabla-usuarios');
    if (!tbody) return;

    // Filtrar usuarios según el rol del administrador
    const usuariosFiltrados = USUARIOS.filter(u => {
        if (sesion.usuario.rol === 'admin_general') return true;
        if (sesion.usuario.rol === 'admin_sede') {
            // Solo ver operarios de su misma sede
            return u.sede === sesion.sede && u.rol === 'operator';
        }
        return false;
    });

    tbody.innerHTML = usuariosFiltrados.map(u => {
        // Encontrar el índice original en el array USUARIOS global
        const indiceOriginal = USUARIOS.findIndex(original => original.usuario === u.usuario);

        return `
        <tr class="hover:bg-gray-50 transition-all border-b border-gray-50">
            <td class="px-4 py-3 font-mono text-xs font-bold text-gray-400">${u.usuario}</td>
            <td class="px-4 py-3 font-bold text-industrial">${u.nombre}</td>
            <td class="px-4 py-3 text-xs uppercase font-medium text-gray-500">${u.sede}</td>
            <td class="px-4 py-3">
                <span class="px-2 py-1 rounded-full text-[9px] font-black uppercase ${u.rol.startsWith('admin') ? 'bg-red-50 text-ferrosvel' : 'bg-blue-50 text-blue-600'}">
                    ${u.rol === 'admin_general' ? 'Admin General' : (u.rol === 'admin_sede' ? 'Admin Sede' : 'Operario')}
                </span>
            </td>
            <td class="px-4 py-3 text-right space-x-2">
                <button onclick="editarUsuario(${indiceOriginal})" class="text-blue-400 hover:text-blue-600 transition-colors">
                    <i data-lucide="edit-3" class="w-4 h-4"></i>
                </button>
                <button onclick="eliminarUsuario(${indiceOriginal})" class="text-gray-300 hover:text-red-500 transition-colors">
                    <i data-lucide="user-x" class="w-4 h-4"></i>
                </button>
            </td>
        </tr>
    `}).join('');
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function mostrarFormularioUsuario() {
    document.getElementById('formulario-usuario').reset();
    document.getElementById('indice-usuario-editar').value = "";
    document.getElementById('titulo-modal-usuario').innerText = "Nuevo Usuario";

    // Restricciones para Admin Sede
    const selectSede = document.getElementById('sede-usuario');
    const selectRol = document.getElementById('rol-usuario');

    if (sesion.usuario.rol === 'admin_sede') {
        selectSede.value = sesion.sede;
        selectSede.disabled = true;
        selectRol.value = 'operator';
        selectRol.disabled = true;
    } else {
        selectSede.disabled = false;
        selectRol.disabled = false;
    }

    const modal = document.getElementById('modal-usuario');
    const contenedor = document.getElementById('contenedor-modal-usuario');
    
    // Configurar campo contraseña
    const inputPass = document.getElementById('contrasena-usuario');
    if (inputPass) {
        inputPass.placeholder = "Contraseña inicial obligatoria";
        inputPass.value = "";
    }

    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        contenedor.classList.remove('scale-95');
        contenedor.classList.add('scale-100');
    }, 10);
}

function cerrarModalUsuario() {
    const modal = document.getElementById('modal-usuario');
    const contenedor = document.getElementById('contenedor-modal-usuario');
    modal.classList.remove('opacity-100');
    contenedor.classList.add('scale-95');
    contenedor.classList.remove('scale-100');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

function cerrarModalConfirmacion() {
    const modal = document.getElementById('modal-confirmacion');
    const contenedor = document.getElementById('contenedor-modal-confirmacion');
    modal.classList.remove('opacity-100');
    contenedor.classList.add('scale-95');
    contenedor.classList.remove('scale-100');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

function editarUsuario(indice) {
    const u = USUARIOS[indice];

    // Verificación de seguridad para Admin Sede
    if (sesion.usuario.rol === 'admin_sede' && (u.rol !== 'operator' || u.sede !== sesion.sede)) {
        mostrarAlerta('No tiene permisos para editar este tipo de usuario.', 'error');
        return;
    }

    document.getElementById('indice-usuario-editar').value = indice;
    document.getElementById('nombre-completo-usuario').value = u.nombre;
    document.getElementById('nombre-usuario').value = u.usuario;
    document.getElementById('contrasena-usuario').value = "";
    document.getElementById('contrasena-usuario').placeholder = "Dejar vacío para no cambiar";

    const selectSede = document.getElementById('sede-usuario');
    const selectRol = document.getElementById('rol-usuario');

    selectSede.value = u.sede;
    selectRol.value = u.rol;

    if (sesion.usuario.rol === 'admin_sede') {
        selectSede.disabled = true;
        selectRol.disabled = true;
    } else {
        selectSede.disabled = false;
        selectRol.disabled = false;
    }

    document.getElementById('titulo-modal-usuario').innerText = "Editar Usuario";

    const modal = document.getElementById('modal-usuario');
    const contenedor = document.getElementById('contenedor-modal-usuario');
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        contenedor.classList.remove('scale-95');
        contenedor.classList.add('scale-100');
    }, 10);
}

function eliminarUsuario(indice) {
    const u = USUARIOS[indice];

    // Verificación de seguridad para Admin Sede
    if (sesion.usuario.rol === 'admin_sede' && (u.rol !== 'operator' || u.sede !== sesion.sede)) {
        mostrarAlerta('No tiene permisos para eliminar este tipo de usuario.', 'error');
        return;
    }

    if (u.usuario === 'admin' || u.rol === 'admin_general' || u.usuario === sesion.usuario.usuario) {
        mostrarAlerta('No se puede eliminar el usuario administrador principal, otros administradores generales o su propia cuenta.', 'error');
        return;
    }

    const modal = document.getElementById('modal-confirmacion');
    const contenedor = document.getElementById('contenedor-modal-confirmacion');
    const mensaje = document.getElementById('mensaje-confirmacion-eliminar');
    const boton = document.getElementById('boton-confirmar-eliminar');
    const titulo = document.getElementById('titulo-confirmacion-eliminar');

    if (titulo) titulo.innerText = "¿Eliminar Usuario?";
    mensaje.innerText = `¿Está seguro de eliminar al usuario ${u.nombre}? Esta acción no se puede deshacer.`;

    // Configurar el botón de confirmar (limpiar eventos previos)
    const nuevoBoton = boton.cloneNode(true);
    boton.parentNode.replaceChild(nuevoBoton, boton);

    nuevoBoton.addEventListener('click', () => {
        fetch(`api.php?action=delete_user&usuario=${u.usuario}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    USUARIOS = USUARIOS.filter(usr => usr.usuario !== u.usuario);
                    generarUsuarios();
                    cerrarModalConfirmacion();
                    mostrarAlerta('Usuario eliminado correctamente.', 'success');
                } else {
                    mostrarAlerta("Error al eliminar usuario: " + data.error, "error");
                }
            });
    });

    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        contenedor.classList.remove('scale-95');
        contenedor.classList.add('scale-100');
    }, 10);

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

document.getElementById('formulario-usuario').addEventListener('submit', (e) => {
    e.preventDefault();
    const indice = document.getElementById('indice-usuario-editar').value;
    const datosUsuario = {
        nombre: document.getElementById('nombre-completo-usuario').value,
        usuario: document.getElementById('nombre-usuario').value,
        contrasena: document.getElementById('contrasena-usuario').value,
        sede: document.getElementById('sede-usuario').value,
        rol: document.getElementById('rol-usuario').value
    };

    // Forzar valores correctos para Admin Sede (Prevención de manipulación)
    if (sesion.usuario.rol === 'admin_sede') {
        datosUsuario.sede = sesion.sede;
        datosUsuario.rol = 'operator';
    }

    if (indice === "" && USUARIOS.some(u => u.usuario === datosUsuario.usuario)) {
        mostrarAlerta('El nombre de usuario ya existe.', 'error');
        return;
    }

    if (indice === "" && !datosUsuario.contrasena) {
        mostrarAlerta('La contraseña es obligatoria para nuevos usuarios.', 'error');
        return;
    }

    fetch('api.php?action=save_user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosUsuario)
    }).then(r => r.json()).then(data => {
        if (data.success) {
            if (indice === "") {
                USUARIOS.push(datosUsuario);
            } else {
                USUARIOS[indice] = datosUsuario;
                if (datosUsuario.usuario === sesion.usuario.usuario) {
                    sesion.usuario = { ...datosUsuario };
                    localStorage.setItem('ferrosvel_session', JSON.stringify(sesion));
                }
            }
            generarUsuarios();
            cerrarModalUsuario();
            actualizarInterfaz();
            mostrarAlerta(`Usuario ${indice === "" ? 'creado' : 'actualizado'} con éxito.`, 'success');
        } else {
            mostrarAlerta("Error al guardar usuario: " + data.error, "error");
        }
    });
});

// Lógica de Autenticación y Sesión
document.getElementById('formulario-login').addEventListener('submit', async (e) => {
    e.preventDefault();

    try {
        const uInput = document.getElementById('usuario-login');
        const pInput = document.getElementById('contrasena-login');

        if (!uInput || !pInput) {
            console.error("No se encontraron los campos de login en el DOM.");
            return;
        }

        const u = uInput.value.trim().toLowerCase();
        const p = pInput.value.trim();

        const resp = await fetch('api.php?action=login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario: u, contrasena: p })
        });
        const result = await resp.json();

        if (result.success && result.usuario) {
            const coincidenciaUsuario = result.usuario;
            sesion.estaLogueado = true;
            sesion.usuario = coincidenciaUsuario;
            sesion.sede = coincidenciaUsuario.sede;
            guardarSesion(); // Guardar inmediatamente
            
            // Verificar si debe cambiar contraseña
            if (result.usuario.debe_cambiar_password == 1) {
                document.getElementById('capa-autenticacion').classList.add('hidden');
                mostrarModalCambiarContrasena(true);
                return;
            }

            // Administradores saltan la pantalla de selección y van directo a la vista global de su nivel
            if (sesion.usuario.rol.startsWith('admin')) {
                document.getElementById('capa-autenticacion').classList.add('hidden');
                seleccionarMaquina(null);
            } else {
                mostrarPantallaSeleccion();
            }
        } else {
            console.warn("Credenciales no coinciden o error:", result.error);
            mostrarAlerta(result.error || 'Credenciales incorrectas.', 'error');
        }
    } catch (err) {
        console.error("Error crítico en el proceso de login:", err);
        alert("Ocurrió un error al intentar iniciar sesión. Por favor revise la consola (F12).");
    }
});

function mostrarPantallaSeleccion() {
    document.getElementById('capa-autenticacion').classList.add('hidden');
    document.getElementById('capa-seleccion').classList.remove('hidden');
    document.getElementById('nombre-sede-seleccion').innerText = sesion.usuario.rol.startsWith('admin') ? `Modo Administrador: ${sesion.usuario.rol === 'admin_general' ? 'Acceso Total' : 'Acceso Sede ' + sesion.sede}` : `Sede: ${sesion.sede}`;

    const rejilla = document.getElementById('rejilla-seleccion');
    const listaMaquinas = SEDES[sesion.sede] || [];

    let html = '';

    // Operarios solo ven las máquinas de su sede
    html += listaMaquinas.map(m => `
        <div onclick="seleccionarMaquina('${m}')" class="panel-cristal tarjeta-seleccion rounded-2xl p-6 cursor-pointer text-center">
            <i data-lucide="monitor" class="w-10 h-10 mx-auto mb-4 text-ferrosvel/60"></i>
            <h4 class="text-lg font-black uppercase tracking-tight">${m}</h4>
        </div>
    `).join('');

    rejilla.innerHTML = html;
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function seleccionarMaquina(nombreMaquina) {
    sesion.maquina = nombreMaquina;
    guardarSesion();
    document.getElementById('capa-seleccion').classList.add('hidden');

    const maquinaForm = document.getElementById('maquina-formulario');
    if (maquinaForm) {
        if (nombreMaquina) {
            maquinaForm.innerHTML = `<option value="${nombreMaquina}">${nombreMaquina}</option>`;
            maquinaForm.value = nombreMaquina;
        } else {
            // Vista global para administrador
            maquinaForm.innerHTML = '<option value="">Seleccione máquina...</option>' +
                Object.values(SEDES).flat().map(m => `<option value="${m}">${m}</option>`).join('');
        }
    }

    actualizarInterfaz();
}

function cerrarSesion() {
    sesion = { estaLogueado: false, usuario: null, sede: null, maquina: null };
    guardarSesion();
    location.reload();
}

function guardarSesion() {
    localStorage.setItem('ferrosvel_session', JSON.stringify(sesion));
}

function verificarSesion() {
    if (sesion.estaLogueado) {
        if (sesion.maquina || sesion.usuario.rol.startsWith('admin')) {
            document.getElementById('capa-autenticacion').classList.add('hidden');
            document.getElementById('capa-seleccion').classList.add('hidden');

            const maquinaForm = document.getElementById('maquina-formulario');
            if (maquinaForm) {
                if (sesion.maquina) {
                    maquinaForm.innerHTML = `<option value="${sesion.maquina}">${sesion.maquina}</option>`;
                    maquinaForm.value = sesion.maquina;
                } else {
                    // Vista global o sede para administrador: llenar formulario
                    let maquinasVisibles = [];
                    if (sesion.usuario.rol === 'admin_general') {
                        maquinasVisibles = Object.values(SEDES).flat();
                    } else if (sesion.usuario.rol === 'admin_sede') {
                        maquinasVisibles = SEDES[sesion.sede] || [];
                    }

                    maquinaForm.innerHTML = '<option value="">Seleccione máquina...</option>' +
                        maquinasVisibles.map(m => `<option value="${m}">${m}</option>`).join('');
                }
            }

            actualizarInterfaz();
        } else {
            mostrarPantallaSeleccion();
        }
    }
}

// Lógica de Exportación XLSX
function exportarXLSX() {
    let registrosFiltrados = registros;

    if (sesion.usuario.rol === 'admin_sede') {
        registrosFiltrados = registros.filter(r => r.sede === sesion.sede);
    }

    if (registrosFiltrados.length === 0) {
        mostrarAlerta("No hay datos para exportar.", "info");
        return;
    }

    // Mapear datos para encabezados limpios en Excel
    const datosAExportar = registrosFiltrados.map(r => ({
        'MÁQUINA': r.maquina,
        'SEDE': r.sede || 'N/A',
        'OPERARIO': r.operario,
        'MOTIVO': r.motivo,
        'FECHA_HORA_PARADA': r.fechaParada,
        'FECHA_HORA_CONTINUIDAD': r.fechaReinicio || 'EN PROCESO',
        'DURACION_INOPERATIVA_MIN': r.fechaReinicio ? r.duracion : 'Calculando...'
    }));

    const hojaTrabajo = XLSX.utils.json_to_sheet(datosAExportar);
    const libroTrabajo = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libroTrabajo, hojaTrabajo, "Paradas Ferrosvel");

    // Generar Nombre de Archivo
    const nombreArchivo = `Reporte_Paradas_Ferrosvel_${new Date().toISOString().slice(0, 10)}.xlsx`;

    // Escribir y Descargar
    XLSX.writeFile(libroTrabajo, nombreArchivo);
}

function limpiarFiltrosFechas() {
    const f1 = document.getElementById('filtro-fecha-inicio');
    const f2 = document.getElementById('filtro-fecha-fin');
    if (f1) f1.value = "";
    if (f2) f2.value = "";
    actualizarInterfaz();
}

// Inicialización
let USUARIOS = [];
let registros = [];
let sesion = { estaLogueado: false, usuario: null, sede: null, maquina: null };

try {
    const sesionGuardada = localStorage.getItem('ferrosvel_session');
    if (sesionGuardada) sesion = JSON.parse(sesionGuardada);
} catch (e) { }

window.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    cargarDatosBackend().then(() => {
        verificarSesion();

        // Establecer filtros por defecto: Mes Actual
        const ahora = new Date();
        const primeroDeMes = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-01`;
        if (document.getElementById('filtro-fecha-inicio')) {
            document.getElementById('filtro-fecha-inicio').value = primeroDeMes;
        }
        
        // Activar sincronización en tiempo real (cada 10 segundos)
        setInterval(() => {
            if (sesion.estaLogueado) {
                cargarDatosBackend();
            }
        }, 10000);
    });
});
console.log("Sistema Ferrosvel v2.1 cargado.");

// Funciones para Cambiar Contraseña
let esCambioObligatorio = false;

function mostrarModalCambiarContrasena(forzar = false) {
    esCambioObligatorio = forzar;
    const form = document.getElementById('formulario-cambiar-contrasena');
    if (form) form.reset();
    
    // Título dinámico
    const titulo = document.querySelector('#contenedor-modal-cambiar-contrasena h3');
    if (titulo) titulo.innerText = forzar ? "Cambio de Contraseña Obligatorio" : "Cambiar Contraseña";

    // Ocultar botón cancelar si es forzado
    const btnCancelar = document.querySelector('#formulario-cambiar-contrasena button[type="button"]');
    if (btnCancelar) {
        if (forzar) btnCancelar.classList.add('hidden');
        else btnCancelar.classList.remove('hidden');
    }

    const modal = document.getElementById('modal-cambiar-contrasena');
    const contenedor = document.getElementById('contenedor-modal-cambiar-contrasena');
    if(modal) {
        modal.classList.remove('hidden');
        // Bloquear cierre si es forzado
        modal.onclick = forzar ? null : (e) => { if(e.target === modal) cerrarModalCambiarContrasena(); };
        
        setTimeout(() => {
            modal.classList.add('opacity-100');
            contenedor.classList.remove('scale-95');
            contenedor.classList.add('scale-100');
        }, 10);
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function cerrarModalCambiarContrasena() {
    const modal = document.getElementById('modal-cambiar-contrasena');
    const contenedor = document.getElementById('contenedor-modal-cambiar-contrasena');
    if(modal) {
        modal.classList.remove('opacity-100');
        contenedor.classList.add('scale-95');
        contenedor.classList.remove('scale-100');
        setTimeout(() => { modal.classList.add('hidden'); }, 300);
    }
}

document.getElementById('formulario-cambiar-contrasena')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const actual = document.getElementById('contrasena-actual').value;
    const nueva = document.getElementById('contrasena-nueva').value;
    const confirmar = document.getElementById('contrasena-confirmar').value;

    if (nueva !== confirmar) {
        mostrarAlerta('Las nuevas contraseñas no coinciden.', 'error');
        return;
    }

    if (nueva.length < 4) {
        mostrarAlerta('La contraseña debe tener al menos 4 caracteres.', 'error');
        return;
    }

    fetch('api.php?action=change_password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            usuario: sesion.usuario.usuario,
            contrasena_actual: actual,
            contrasena_nueva: nueva
        })
    }).then(r => r.json()).then(data => {
        if (data.success) {
            cerrarModalCambiarContrasena();
            mostrarAlerta('Contraseña actualizada con éxito.', 'success');
            
            if (esCambioObligatorio) {
                sesion.usuario.debe_cambiar_password = 0;
                guardarSesion();
                
                // Continuar con el flujo normal de entrada
                if (sesion.usuario.rol.startsWith('admin')) {
                    document.getElementById('capa-autenticacion').classList.add('hidden');
                    seleccionarMaquina(null);
                } else {
                    mostrarPantallaSeleccion();
                }
            }
        } else {
            mostrarAlerta(data.error, 'error');
        }
    }).catch(err => {
        mostrarAlerta('Error conectando al servidor.', 'error');
    });
});
