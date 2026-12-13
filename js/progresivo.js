'use strict';

/* Coordina Fácil → Medio → Difícil y conserva los totales entre tableros. */
var nivelesRecorrido = ['facil', 'medio', 'dificil'];
var recorrido = {
    activo: false,
    indice: 0,
    puntos: 0,
    segundos: 0,
    intentos: 0,
    errores: 0,
    completado: false,
    detalle: []
};
/* Restablece los totales de los tres niveles, independientes del tablero actual. */
function configurarRecorrido(activo) {
    recorrido.activo = activo === true;
    recorrido.indice = 0;
    recorrido.puntos = 0;
    recorrido.segundos = 0;
    recorrido.intentos = 0;
    recorrido.errores = 0;
    recorrido.completado = false;
    recorrido.detalle = [];
}

function cambiarModoProgresivo() {
    var activo = document.getElementById('modo-progresivo').checked;
    var i;

    if (activo) {
        seleccionarDificultad(opcionesDificultad[0]);
    }

    for (i = 0; i < opcionesDificultad.length; i++) {
        opcionesDificultad[i].disabled = activo;
    }
}

/* Acumula solo niveles terminados. finalizarPartida evita ejecutar este paso dos veces. */
function registrarNivelCompletado() {
    if (!recorrido.activo) {
        return;
    }

    recorrido.puntos += estadoJuego.puntaje;
    recorrido.detalle.push(obtenerNombreNivel(estadoJuego.dificultad) + ': ' + estadoJuego.puntaje);
    recorrido.segundos += estadoJuego.segundos;
    recorrido.intentos += estadoJuego.intentos;
    recorrido.errores += estadoJuego.errores;
    recorrido.completado = recorrido.indice === nivelesRecorrido.length - 1;
}

/* Prepara el registro común del modal y del ranking, con totales al completar el recorrido. */
function obtenerResultadoActual() {
    var completo = recorrido.activo && recorrido.completado;

    return {
        nombre: estadoJuego.nombre,
        nivel: estadoJuego.dificultad,
        puntaje: completo ? recorrido.puntos : estadoJuego.puntaje,
        duracion: completo ? recorrido.segundos : estadoJuego.segundos,
        intentos: completo ? recorrido.intentos : estadoJuego.intentos,
        errores: completo ? recorrido.errores : estadoJuego.errores,
        modalidad: recorrido.activo ? 'progresivo' : 'individual',
        reglas: 'avanzado-v1',
        fecha: new Date().toISOString()
    };
}

/* Valida el catálogo antes de avanzar; conserva los totales y reinicia los datos del nuevo nivel. */
function continuarRecorrido() {
    var siguiente;

    if (!recorrido.activo || recorrido.completado || !estadoJuego.partidaFinalizada) {
        return;
    }

    siguiente = recorrido.indice + 1;
    if (!validarCatalogo(nivelesRecorrido[siguiente])) {
        document.getElementById('aviso-almacenamiento').textContent = 'No hay suficientes discos únicos para el siguiente nivel. Podés volver al inicio.';
        return;
    }

    recorrido.indice = siguiente;
    prepararPartida(estadoJuego.nombre, nivelesRecorrido[siguiente], true);
}

function reiniciarNivelActual() {
    if (estadoJuego.partidaFinalizada) {
        return;
    }

    prepararPartida(estadoJuego.nombre, estadoJuego.dificultad, true);
}
