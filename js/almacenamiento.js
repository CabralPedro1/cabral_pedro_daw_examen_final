'use strict';

/* Acceso protegido a localStorage. Comunica errores sin ventanas bloqueantes. */
var errorAlmacenamiento = '';

/* Recupera JSON del navegador. Si está corrupto o inaccesible, informa el error sin detener el juego. */
function leerHistorial(clave) {
    var datos;

    errorAlmacenamiento = '';
    try {
        datos = JSON.parse(localStorage.getItem(clave) || '[]');
        if (!Array.isArray(datos)) {
            throw new Error('Formato de historial inválido');
        }

        return datos;
    } catch (error) {
        errorAlmacenamiento = 'No se pudo leer el historial guardado.';
        return [];
    }
}

/* Puede fallar por permisos o espacio; el resultado indica si realmente se guardó. */
function escribirHistorial(clave, ranking) {
    errorAlmacenamiento = '';
    try {
        localStorage.setItem(clave, JSON.stringify(ranking));
        return true;
    } catch (error) {
        errorAlmacenamiento = 'No se pudo guardar el resultado en este navegador.';
        return false;
    }
}

function eliminarHistorial(clave) {
    errorAlmacenamiento = '';
    try {
        localStorage.removeItem(clave);
        return true;
    } catch (error) {
        errorAlmacenamiento = 'No se pudo borrar el historial en este navegador.';
        return false;
    }
}
