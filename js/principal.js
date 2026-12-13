'use strict';

/* Conecta la interfaz con el juego. Los listeners se registran una sola vez al cargar. */
var botonNuevaPartida = document.getElementById('boton-nueva-partida');
var botonVolverInicio = document.getElementById('boton-volver-inicio');
var botonRankingJuego = document.getElementById('boton-ranking-juego');
var botonRanking = document.getElementById('boton-ranking');
var botonCerrarRanking = document.getElementById('boton-cerrar-ranking');
var ordenRanking = document.getElementById('orden-ranking');
var botonBorrarRanking = document.getElementById('boton-borrar-ranking');
var botonCancelarBorrado = document.getElementById('boton-cancelar-borrado');
var botonConfirmarBorrado = document.getElementById('boton-confirmar-borrado');
var botonReiniciar = document.getElementById('boton-reiniciar');
var botonContinuar = document.getElementById('boton-continuar');
var botonAbandonar = document.getElementById('boton-abandonar');

function confirmarReinicio() {
    document.getElementById('modal-reinicio').classList.add('oculto');
    reiniciarNivelActual();
}

function registrarOpcionDificultad(opcion) {
    function elegirDificultad() {
        seleccionarDificultad(opcion);
    }

    opcion.addEventListener('click', elegirDificultad);
}

/* Valida nombre y dificultad. El recorrido progresivo siempre comienza en fácil. */
function enviarInicio(evento) {
    var nombre = nombreJugador.value.trim();
    var formularioValido = true;

    evento.preventDefault();
    if (!validarNombre(nombre)) {
        mostrarError(errorNombre, 'El nombre debe tener al menos 3 caracteres.');
        formularioValido = false;
    } else {
        limpiarError(errorNombre);
    }

    if (dificultadSeleccionada === null) {
        mostrarError(errorDificultad, 'Seleccioná una dificultad.');
        formularioValido = false;
    } else {
        limpiarError(errorDificultad);
    }

    if (formularioValido) {
        prepararPartida(nombre, document.getElementById('modo-progresivo').checked ? 'facil'
            : dificultadSeleccionada, false, document.getElementById('modo-progresivo').checked === true);
    }
}

function abrirRankingDesdeJuego() {
    document.getElementById('modal-ranking').classList.remove('oculto');
    ordenRanking.value = 'puntaje';
    mostrarRanking('puntaje');
}

function abrirRankingDesdeResultado() {
    document.getElementById('modal-victoria').classList.add('oculto');
    document.getElementById('modal-ranking').classList.remove('oculto');
    ordenRanking.value = 'puntaje';
    mostrarRanking('puntaje');
}

function cerrarRanking() {
    document.getElementById('modal-ranking').classList.add('oculto');
    /* Si la partida ya terminó, volvemos al resultado. */
    if (estadoJuego.partidaFinalizada) {
        document.getElementById('modal-victoria').classList.remove('oculto');
    }
}

function cambiarOrdenRanking() {
    mostrarRanking(this.value);
}

function pedirBorradoRanking() {
    document.getElementById('modal-confirmar-borrado').classList.remove('oculto');
}

function cancelarBorradoRanking() {
    document.getElementById('modal-confirmar-borrado').classList.add('oculto');
}

function confirmarBorradoRanking() {
    borrarRanking();
    document.getElementById('modal-confirmar-borrado').classList.add('oculto');
}

function abrirReinicio() {
    document.getElementById('modal-reinicio').classList.remove('oculto');
}

function cerrarReinicio() {
    document.getElementById('modal-reinicio').classList.add('oculto');
}

function abandonarPartida() {
    document.getElementById('modal-reinicio').classList.add('oculto');
    volverAlInicio();
}

/* Inicialización y eventos: se ejecutan una sola vez, después de declarar las funciones. */
document.getElementById('boton-confirmar-reinicio').addEventListener('click', confirmarReinicio);
document.getElementById('modo-progresivo').addEventListener('change', cambiarModoProgresivo);
document.getElementById('boton-siguiente-nivel').addEventListener('click', continuarRecorrido);
Array.prototype.forEach.call(opcionesDificultad, registrarOpcionDificultad);
formularioInicio.addEventListener('submit', enviarInicio);
if (botonNuevaPartida !== null) {
    botonNuevaPartida.addEventListener('click', iniciarNuevaPartida);
}

if (botonVolverInicio !== null) {
    botonVolverInicio.addEventListener('click', volverAlInicio);
}

if (botonRankingJuego !== null) {
    botonRankingJuego.addEventListener('click', abrirRankingDesdeJuego);
}

if (botonRanking !== null) {
    botonRanking.addEventListener('click', abrirRankingDesdeResultado);
}

if (botonCerrarRanking !== null) {
    botonCerrarRanking.addEventListener('click', cerrarRanking);
}

if (ordenRanking !== null) {
    ordenRanking.addEventListener('change', cambiarOrdenRanking);
}

if (botonBorrarRanking !== null) {
    botonBorrarRanking.addEventListener('click', pedirBorradoRanking);
}

if (botonCancelarBorrado !== null) {
    botonCancelarBorrado.addEventListener('click', cancelarBorradoRanking);
}

if (botonConfirmarBorrado !== null) {
    botonConfirmarBorrado.addEventListener('click', confirmarBorradoRanking);
}

if (botonReiniciar !== null) {
    botonReiniciar.addEventListener('click', abrirReinicio);
}

if (botonContinuar !== null) {
    botonContinuar.addEventListener('click', cerrarReinicio);
}

if (botonAbandonar !== null) {
    botonAbandonar.addEventListener('click', abandonarPartida);
}
