'use strict';

/* Fórmulas del puntaje avanzado. Los cálculos no modifican el tablero. */
/* Desde el segundo acierto agrega 20 puntos por escalón, hasta 100 extra por par. */
function calcularBonusRacha(racha) {
    return Math.min(Math.max(racha - 1, 0) * 20, 100);
}

/* Multiplica la base del nivel por la racha de errores, limitada a tres escalones. */
function calcularPenalizacion(rachaErrores, nivel) {
    return obtenerConfiguracion(nivel).penalizacion * Math.min(Math.max(rachaErrores, 1), 3);
}

/* Premia rapidez e intentos cercanos al mínimo posible; ambos bonos tienen piso cero. */
function calcularBonosFinales(pares, segundos, intentos) {
    return {
        tiempo: Math.max(0, pares * 10 - segundos),
        precision: Math.max(0, 200 - Math.max(0, intentos - pares) * 20)
    };
}

function aplicarBonosFinales() {
    var bonos = calcularBonosFinales(obtenerConfiguracion(estadoJuego.dificultad).pares, estadoJuego.segundos,
        estadoJuego.intentos);

    estadoJuego.bonusTiempo = bonos.tiempo;
    estadoJuego.bonusPrecision = bonos.precision;
    sumarPuntos(300 + bonos.tiempo + bonos.precision);
}

function describirPuntaje() {
    return 'Este nivel: ' + estadoJuego.paresEncontrados + ' pares × 100 + ' + estadoJuego.bonusRachas
        + ' por rachas − ' + estadoJuego.penalizacionAplicada
        + ' de penalizaciones efectivas + 300 por completar + ' + estadoJuego.bonusTiempo + ' por rapidez + '
        + estadoJuego.bonusPrecision + ' por precisión = ' + estadoJuego.puntaje + ' puntos.';
}
