'use strict';

/* Referencias a la interfaz y cambios entre la pantalla inicial y la partida. */
var pantallaInicial = document.getElementById('pantalla-inicial');
var pantallaJuego = document.getElementById('pantalla-juego');
var formularioInicio = document.getElementById('formulario-inicio');
var nombreJugador = document.getElementById('nombre-jugador');
var errorNombre = document.getElementById('error-nombre');
var errorDificultad = document.getElementById('error-dificultad');
var opcionesDificultad = document.querySelectorAll('.opcion-dificultad');
var jugadorActual = document.getElementById('jugador-actual');
var nivelActual = document.getElementById('nivel-actual');
var dificultadSeleccionada = null;

function seleccionarDificultad(opcion) {
    function desmarcarDificultad(elemento) {
        elemento.classList.remove('seleccionada');
        elemento.setAttribute('aria-pressed', 'false');
    }

    Array.prototype.forEach.call(opcionesDificultad, desmarcarDificultad);
    opcion.classList.add('seleccionada');
    opcion.setAttribute('aria-pressed', 'true');
    dificultadSeleccionada = opcion.dataset.dificultad;
    limpiarError(errorDificultad);
}

function mostrarPantallaJuego(nombre, dificultad) {
    document.getElementById('contenido-inicial').hidden = true;
    document.getElementById('contenido-juego').hidden = false;
    pantallaInicial.classList.add('oculto');
    pantallaJuego.classList.remove('oculto');
    jugadorActual.textContent = nombre;
    nivelActual.textContent = obtenerNombreNivel(dificultad);
}

function mostrarPantallaInicial() {
    document.getElementById('contenido-juego').hidden = true;
    document.getElementById('contenido-inicial').hidden = false;
    pantallaJuego.classList.add('oculto');
    pantallaInicial.classList.remove('oculto');
}
