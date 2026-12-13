'use strict';

/* Validaciones reutilizables: comprueban datos sin iniciar partidas ni enviar formularios. */
function validarNombre(nombre) {
    return nombre.trim().length >= 3;
}

function mostrarError(elemento, mensaje) {
    elemento.textContent = mensaje;
}

function limpiarError(elemento) {
    elemento.textContent = '';
}

/* El contacto exige un nombre alfanumérico; la regla del nombre de jugador es diferente. */
function validarNombreContacto(nombre) {
    return /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+$/.test(nombre.trim());
}

/* Comprueba la estructura del correo, pero no verifica que la casilla exista. */
function validarEmail(email) {
    return /^[A-Za-z0-9_+%-]+(?:\.[A-Za-z0-9_+%-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email.trim());
}

function validarMensaje(mensaje) {
    return mensaje.trim().length > 5;
}
