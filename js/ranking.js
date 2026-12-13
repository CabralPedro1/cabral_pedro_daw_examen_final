'use strict';

/* Validación, ordenamiento y presentación del historial de partidas completas. */
var CLAVE_RANKING = 'rankingMemotest';

/* Lee el historial y descarta registros incompatibles antes de mostrarlos u ordenarlos. */
function obtenerRanking() {
    function esResultadoValido(resultado) {
        return resultado && typeof resultado.nombre === 'string' &&['facil', 'medio',
            'dificil'].indexOf(resultado.nivel) !== -1 && typeof resultado.puntaje === 'number'
            && isFinite(resultado.puntaje) && resultado.puntaje >= 0 && typeof resultado.duracion === 'number'
            && isFinite(resultado.duracion) && resultado.duracion >= 0 && typeof resultado.intentos === 'number'
            && resultado.intentos >= 0 && typeof resultado.errores === 'number' && resultado.errores >= 0
            && typeof resultado.fecha === 'string' && !isNaN(Date.parse(resultado.fecha));
    }

    return leerHistorial(CLAVE_RANKING).filter(esResultadoValido);
}

function guardarRanking(ranking) {
    return escribirHistorial(CLAVE_RANKING, ranking);
}

/* Guarda una sola vez y solo partidas completas; un recorrido parcial no entra al ranking. */
function guardarResultado() {
    var resultado;
    var ranking;

    if (!estadoJuego.partidaFinalizada || estadoJuego.resultadoGuardado || (recorrido.activo && !recorrido.completado)) {
        return;
    }

    resultado = obtenerResultadoActual();
    ranking = obtenerRanking();
    ranking.push(resultado);
    if (errorAlmacenamiento) {
        document.getElementById('aviso-almacenamiento').textContent = errorAlmacenamiento
            + ' El resultado no se guardó; podés borrar el historial desde Ranking.';
        return;
    }

    estadoJuego.resultadoGuardado = guardarRanking(ranking);
    document.getElementById('aviso-almacenamiento').textContent = errorAlmacenamiento;
}

function ordenarPorPuntaje(ranking) {
    function compararPuntajes(a, b) {
        return b.puntaje - a.puntaje;
    }

    ranking.sort(compararPuntajes);
}

function ordenarPorFecha(ranking) {
    function compararFechas(a, b) {
        return new Date(b.fecha) - new Date(a.fecha);
    }

    ranking.sort(compararFechas);
}

function ordenarPorDuracion(ranking) {
    function compararDuraciones(a, b) {
        return a.duracion - b.duracion;
    }

    ranking.sort(compararDuraciones);
}

function ordenarPorNivel(ranking) {
    var valoresNivel = {
        dificil: 3,
        medio: 2,
        facil: 1
    };

    function compararNiveles(a, b) {
        return valoresNivel[b.nivel] - valoresNivel[a.nivel];
    }

    ranking.sort(compararNiveles);
}

function ordenarRanking(ranking, criterio) {
    if (criterio === 'puntaje') {
        ordenarPorPuntaje(ranking);
    } else if (criterio === 'fecha') {
        ordenarPorFecha(ranking);
    } else if (criterio === 'duracion') {
        ordenarPorDuracion(ranking);
    } else if (criterio === 'nivel') {
        ordenarPorNivel(ranking);
    }
}

function formatearDuracion(segundos) {
    return formatearTiempo(segundos);
}

function obtenerNombreNivel(nivel) {
    if (nivel === 'facil') {
        return 'Fácil';
    }

    if (nivel === 'medio') {
        return 'Medio';
    }

    if (nivel === 'dificil') {
        return 'Difícil';
    }

    return nivel;
}

function formatearFecha(fecha) {
    var fechaObjeto = new Date(fecha);
    var dia = fechaObjeto.getDate();
    var mes = fechaObjeto.getMonth() + 1;
    var anio = fechaObjeto.getFullYear();
    var horas = fechaObjeto.getHours();
    var minutos = fechaObjeto.getMinutes();

    if (dia < 10) {
        dia = '0' + dia;
    }

    if (mes < 10) {
        mes = '0' + mes;
    }

    if (horas < 10) {
        horas = '0' + horas;
    }

    if (minutos < 10) {
        minutos = '0' + minutos;
    }

    return(dia + '/' + mes + '/' + anio + ' ' + horas + ':' + minutos);
}

/* Crea las filas con textContent: los nombres del usuario se muestran como texto, nunca como HTML. */
function mostrarRanking(criterio) {
    var lista;
    var ranking;
    var mensaje;

    function agregarResultadoALista(resultado, indice) {
        var elemento;
        var posicion;
        var informacion;
        var nombre;
        var datos;
        var detalle;

        elemento = document.createElement('div');
        elemento.classList.add('item-ranking');
        posicion = document.createElement('strong');
        posicion.textContent = '#' + (indice + 1);
        informacion = document.createElement('div');
        informacion.classList.add('informacion-ranking');
        nombre = document.createElement('p');
        nombre.textContent = resultado.nombre;
        datos = document.createElement('p');
        datos.textContent = obtenerNombreNivel(resultado.nivel) + ' · ' + resultado.puntaje + ' puntos · '
            +(resultado.modalidad === 'progresivo' ? 'Recorrido completo' : 'Individual') + ' · '
            +(resultado.reglas === 'avanzado-v1' ? 'Puntaje avanzado' : 'Puntaje clásico');
        detalle = document.createElement('small');
        detalle.textContent = 'Intentos: ' + resultado.intentos + ' | Errores: ' + resultado.errores
            + ' | Tiempo: ' + formatearDuracion(resultado.duracion) + ' | ' + formatearFecha(resultado.fecha);
        informacion.appendChild(nombre);
        informacion.appendChild(datos);
        informacion.appendChild(detalle);
        elemento.appendChild(posicion);
        elemento.appendChild(informacion);
        lista.appendChild(elemento);
    }

    lista = document.getElementById('lista-ranking');
    lista.innerHTML = '';
    ranking = obtenerRanking();
    document.getElementById('aviso-ranking').textContent = errorAlmacenamiento;
    ordenarRanking(ranking, criterio);
    if (ranking.length === 0) {
        mensaje = document.createElement('p');
        mensaje.textContent = 'Todavía no hay partidas registradas.';
        lista.appendChild(mensaje);
        return;
    }

    ranking.forEach(agregarResultadoALista);
}

function borrarRanking() {
    if (eliminarHistorial(CLAVE_RANKING)) {
        mostrarRanking(document.getElementById('orden-ranking').value);
    } else {
        document.getElementById('aviso-ranking').textContent = errorAlmacenamiento;
    }
}
