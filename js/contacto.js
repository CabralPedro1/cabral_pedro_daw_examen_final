'use strict';

/* Formulario independiente del juego, con validación JavaScript y mailto. */
var formularioContacto = document.getElementById('formulario-contacto');

function construirCorreo(nombre, email, mensaje) {
    var asunto = 'Consulta sobre Memotest - ' + nombre.trim();
    var cuerpo = 'Nombre: ' + nombre.trim() + '\r\n' + 'Email de contacto: ' + email.trim() + '\r\n\r\n'
        + mensaje.trim();

    return 'mailto:pedromarcelo.cabral@alumnos.uai.edu.ar?subject=' + encodeURIComponent(asunto) + '&body='
        + encodeURIComponent(cuerpo);
}

/* Valida los campos y prepara mailto; el visitante confirma el envío en su aplicación de correo. */
function enviarContacto(evento) {
    var nombre = document.getElementById('nombre-contacto');
    var email = document.getElementById('email-contacto');
    var mensaje = document.getElementById('mensaje-contacto');
    var resultado = document.getElementById('resultado-contacto');
    var campos = [nombre, email, mensaje];
    var errores = [validarNombreContacto(nombre.value) ? ''
        : 'Ingresá un nombre con letras y números, sin espacios ni símbolos.', validarEmail(email.value) ? ''
        : 'Ingresá un email válido.', validarMensaje(mensaje.value) ? ''
        : 'Escribí un mensaje de más de 5 caracteres.'];
    var primerError = null;
    var campo;
    var i;

    evento.preventDefault();
    resultado.textContent = '';
    for (i = 0; i < campos.length; i++) {
        campo = campos[i];
        document.getElementById('error-' + campo.id).textContent = errores[i];
        campo.setAttribute('aria-invalid', errores[i] ? 'true' : 'false');
        campo.setAttribute('aria-describedby', 'error-' + campo.id);
        if (errores[i] && primerError === null) {
            primerError = campo;
        }
    }

    if (primerError !== null) {
        primerError.focus();
        return;
    }

    resultado.textContent = 'Se intentará abrir tu aplicación de correo con el destinatario y tu consulta completos. Para finalizar, presioná Enviar en esa aplicación. Si no se abre, podés escribir a pedromarcelo.cabral@alumnos.uai.edu.ar.';
    window.location.href = construirCorreo(nombre.value, email.value, mensaje.value);
}

/* Inicialización y eventos: se ejecutan una sola vez, después de declarar las funciones. */
formularioContacto.addEventListener('submit', enviarContacto);
