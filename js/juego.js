'use strict';

/* Reglas, catálogo y estado de la partida. El tablero delega aquí los cambios de puntos y estadísticas. */
/* Cada dificultad define sus pares y la penalización base del primer error. */
var configuracionDificultades = {
    facil: {
        pares: 8,
        penalizacion: 10
    },
    medio: {
        pares: 10,
        penalizacion: 20
    },
    dificil: {
        pares: 18,
        penalizacion: 30
    }
};

/* Catálogo: cada disco se duplica al preparar la partida, no se repite aquí. */
var discos = [
    {
        id: 1,
        nombre: 'Gulp!',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/gulp.jpeg'
    },
    {
        id: 2,
        nombre: 'Oktubre',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/oktubre.jpeg'
    },
    {
        id: 3,
        nombre: 'Un Baión para el Ojo Idiota',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/un-baion.jpeg'
    },
    {
        id: 4,
        nombre: '¡Bang! ¡Bang!... Estás Liquidado',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/bang-bang.jpeg'
    },
    {
        id: 5,
        nombre: 'La Mosca y la Sopa',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/la-mosca-y-la-sopa.jpeg'
    },
    {
        id: 6,
        nombre: 'Lobo Suelto',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/lobo-suelto.jpeg'
    },
    {
        id: 7,
        nombre: 'Cordero Atado',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/cordero-atado.jpeg'
    },
    {
        id: 8,
        nombre: 'Luzbelito',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/luzbelito.jpg'
    },
    {
        id: 9,
        nombre: 'Último Bondi a Finisterre',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/ultimo-bondi.jpg'
    },
    {
        id: 10,
        nombre: 'Momo Sampler',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/momo-sampler.jpeg'
    },
    {
        id: 11,
        nombre: 'Anti-Identikit',
        artista: 'Los Redondos',
        imagen: 'assets/images/portadas/anti-identikit.jpeg'
    },
    {
        id: 12,
        nombre: 'El Tesoro de los Inocentes',
        artista: 'Indio Solari',
        imagen: 'assets/images/portadas/el-tesoro-de-los-inocentes.jpeg'
    },
    {
        id: 13,
        nombre: 'Porco Rex',
        artista: 'Indio Solari',
        imagen: 'assets/images/portadas/porco-rex.jpeg'
    },
    {
        id: 14,
        nombre: 'El Perfume de la Tempestad',
        artista: 'Indio Solari',
        imagen: 'assets/images/portadas/el-perfume-de-la-tempestad.jpeg'
    },
    {
        id: 15,
        nombre: 'Pajaritos, Bravos Muchachitos',
        artista: 'Indio Solari',
        imagen: 'assets/images/portadas/pajaritos-bravos-muchachitos.jpeg'
    },
    {
        id: 16,
        nombre: 'El Ruiseñor, el Amor y la Muerte',
        artista: 'Indio Solari',
        imagen: 'assets/images/portadas/el-ruisenor.jpeg'
    },
    {
        id: 17,
        nombre: 'En Concierto',
        artista: 'Indio Solari',
        imagen: 'assets/images/portadas/en-concierto.jpg'
    },
    {
        id: 18,
        nombre: 'Los Marsupiales Extintos',
        artista: 'El Míster',
        imagen: 'assets/images/portadas/marsupiales-extintos.webp'
    }
];

/* Única fuente de datos del nivel actual. null indica que no hay carta o tarea seleccionada. */
var estadoJuego = {
    dificultad: null,
    nombre: '',
    puntaje: 0,
    intentos: 0,
    errores: 0,
    paresEncontrados: 0,
    primeraCarta: null,
    segundaCarta: null,
    tableroBloqueado: false,
    partidaIniciada: false,
    partidaFinalizada: false,
    segundos: 0,
    intervaloTiempo: null,
    inicioTiempo: null,
    esperaPareja: null,
    rachaAciertos: 0,
    rachaErrores: 0,
    bonusRachas: 0,
    penalizacionAplicada: 0,
    bonusTiempo: 0,
    bonusPrecision: 0,
    resultadoGuardado: false
};

function obtenerConfiguracion(dificultad) {
    return configuracionDificultades[dificultad];
}

/* Comprueba que haya suficientes discos únicos antes de generar dos cartas por disco. */
function validarCatalogo(dificultad) {
    var configuracion = obtenerConfiguracion(dificultad);
    var ids = [];
    var imagenes = [];
    var disco;
    var id;
    var i;

    if (!configuracion || discos.length < configuracion.pares) {
        return false;
    }

    for (i = 0; i < discos.length; i++) {
        disco = discos[i];
        if (!disco || disco.id === null || typeof disco.id === 'undefined' || typeof disco.imagen !== 'string'
            || !disco.imagen.trim()) {
            return false;
        }

        id = String(disco.id);
        if (!id || ids.indexOf(id) !== -1 || imagenes.indexOf(disco.imagen) !== -1) {
            return false;
        }

        ids.push(id);
        imagenes.push(disco.imagen);
    }

    return true;
}

/* Fisher–Yates: intercambia cada posición con una posición aleatoria todavía disponible. */
function mezclarArray(array) {
    var i;
    var j;
    var temporal;

    for (i = array.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        temporal = array[i];
        array[i] = array[j];
        array[j] = temporal;
    }
}

function obtenerDiscosParaPartida(dificultad) {
    var cantidadPares;
    var discosMezclados;

    if (!validarCatalogo(dificultad)) {
        return null;
    }

    cantidadPares = obtenerConfiguracion(dificultad).pares;
    discosMezclados = discos.slice();
    mezclarArray(discosMezclados);
    return discosMezclados.slice(0, cantidadPares);
}

function crearPares(discosSeleccionados) {
    var cartas = [];

    function agregarParDeDisco(disco) {
        var cartaUno = {
            id: disco.id,
            nombre: disco.nombre,
            artista: disco.artista,
            imagen: disco.imagen,
            instancia: 1
        };
        var cartaDos = {
            id: disco.id,
            nombre: disco.nombre,
            artista: disco.artista,
            imagen: disco.imagen,
            instancia: 2
        };
        cartas.push(cartaUno);
        cartas.push(cartaDos);
    }

    discosSeleccionados.forEach(agregarParDeDisco);
    return cartas;
}

function mezclarCartas(cartas) {
    var cartasMezcladas = cartas.slice();

    mezclarArray(cartasMezcladas);
    return cartasMezcladas;
}

/* Elimina el único intervalo activo para evitar relojes duplicados al reiniciar. */
function detenerTemporizador() {
    if (estadoJuego.intervaloTiempo !== null) {
        clearInterval(estadoJuego.intervaloTiempo);
        estadoJuego.intervaloTiempo = null;
    }
}

function formatearTiempo(segundos) {
    var minutos = Math.floor(segundos / 60);
    var segundosRestantes = segundos % 60;
    var minutosTexto = minutos < 10 ? '0' + minutos : minutos;
    var segundosTexto = segundosRestantes < 10 ? '0' + segundosRestantes : segundosRestantes;

    return minutosTexto + ':' + segundosTexto;
}

function actualizarTiempo() {
    document.getElementById('tiempo').textContent = formatearTiempo(estadoJuego.segundos);
}

/* En modo progresivo agrega al acumulado solo los puntos del nivel que todavía está en juego. */
function actualizarEstadisticas() {
    document.getElementById('puntaje').textContent = recorrido.activo ? recorrido.puntos
        +(estadoJuego.partidaFinalizada ? 0 : estadoJuego.puntaje) : estadoJuego.puntaje;
    document.getElementById('resumen-recorrido').textContent = recorrido.activo ? 'Recorrido ' + (recorrido.indice
        + 1) + ' de 3 · Puntaje acumulado' : 'Partida individual · Racha: ' + estadoJuego.rachaAciertos;
    document.getElementById('intentos').textContent = estadoJuego.intentos;
    document.getElementById('errores').textContent = estadoJuego.errores;
    document.getElementById('pares-encontrados').textContent = estadoJuego.paresEncontrados + ' / '
        + obtenerConfiguracion(estadoJuego.dificultad).pares;
    actualizarTiempo();
}

/* Restablece el nivel y cancela tareas anteriores; el recorrido conserva sus propios acumulados. */
function iniciarEstadoPartida(nombre, dificultad) {
    cancelarEsperasTablero();
    document.getElementById('aviso-almacenamiento').textContent = '';
    estadoJuego.dificultad = dificultad;
    estadoJuego.nombre = nombre;
    estadoJuego.puntaje = 0;
    estadoJuego.rachaAciertos = 0;
    estadoJuego.rachaErrores = 0;
    estadoJuego.bonusRachas = 0;
    estadoJuego.penalizacionAplicada = 0;
    estadoJuego.bonusTiempo = 0;
    estadoJuego.bonusPrecision = 0;
    document.getElementById('estado-turno').textContent = 'Elegí dos cartas para encontrar un par.';
    estadoJuego.intentos = 0;
    estadoJuego.errores = 0;
    estadoJuego.paresEncontrados = 0;
    estadoJuego.primeraCarta = null;
    estadoJuego.segundaCarta = null;
    estadoJuego.tableroBloqueado = false;
    estadoJuego.partidaIniciada = false;
    estadoJuego.partidaFinalizada = false;
    estadoJuego.resultadoGuardado = false;
    estadoJuego.segundos = 0;
    detenerTemporizador();
    actualizarEstadisticas();
}

/* Se invoca al revelar la primera carta. El intervalo refresca la pantalla; la hora de inicio mide la duración. */
function iniciarTemporizador() {
    function actualizarTiempoTranscurrido() {
        estadoJuego.segundos = Math.floor((Date.now() - estadoJuego.inicioTiempo) / 1000);
        actualizarTiempo();
    }

    if (estadoJuego.partidaIniciada) {
        return;
    }

    estadoJuego.partidaIniciada = true;
    estadoJuego.inicioTiempo = Date.now();
    estadoJuego.intervaloTiempo = setInterval(actualizarTiempoTranscurrido, 1000);
}

function sumarPuntos(cantidad) {
    estadoJuego.puntaje += cantidad;
}

/* Descuenta hasta el saldo disponible: registra el descuento real y nunca genera puntos negativos. */
function aplicarPenalizacion() {
    var penalizacion = calcularPenalizacion(estadoJuego.rachaErrores, estadoJuego.dificultad);

    estadoJuego.penalizacionAplicada += Math.min(estadoJuego.puntaje, penalizacion);
    estadoJuego.puntaje = Math.max(0, estadoJuego.puntaje - penalizacion);
}

function registrarIntento() {
    estadoJuego.intentos++;
}

/* El error rompe la racha de aciertos y aumenta la penalización de errores consecutivos. */
function registrarError() {
    estadoJuego.errores++;
    estadoJuego.rachaAciertos = 0;
    estadoJuego.rachaErrores++;
    aplicarPenalizacion();
}

/* El acierto corta la racha de errores y suma el valor del par más su bonus de racha. */
function registrarParEncontrado() {
    var bonus;

    estadoJuego.paresEncontrados++;
    estadoJuego.rachaErrores = 0;
    estadoJuego.rachaAciertos++;
    bonus = calcularBonusRacha(estadoJuego.rachaAciertos);
    estadoJuego.bonusRachas += bonus;
    sumarPuntos(100 + bonus);
}

/* Distingue el resumen intermedio del resultado completo y ofrece la acción correspondiente. */
function mostrarResultadoFinal() {
    var resultado = obtenerResultadoActual();
    var intermedio = recorrido.activo && !recorrido.completado;

    document.getElementById('resultado-nombre').textContent = resultado.nombre;
    document.getElementById('resultado-nivel').textContent = recorrido.completado ? 'Fácil + Medio + Difícil'
        : obtenerNombreNivel(resultado.nivel);
    document.getElementById('resultado-tiempo').textContent = formatearTiempo(resultado.duracion);
    document.getElementById('resultado-intentos').textContent = resultado.intentos;
    document.getElementById('resultado-errores').textContent = resultado.errores;
    document.getElementById('resultado-puntaje').textContent = resultado.puntaje;
    document.getElementById('titulo-victoria').textContent = intermedio ? '¡Nivel completado!'
        : (recorrido.completado ? '¡Recorrido completado!' : '¡Partida completada!');
    document.getElementById('resumen-victoria').textContent = intermedio ? 'Llevás ' + recorrido.puntos
        + ' puntos. Continuá con ' + obtenerNombreNivel(nivelesRecorrido[recorrido.indice + 1])
        + '. El recorrido se guarda al completar los tres niveles.' : 'Encontraste todos los pares. '
        +(recorrido.completado ? 'Estos son los totales de los tres niveles.' : '');
    document.getElementById('detalle-puntaje').textContent =(recorrido.completado ? 'Recorrido: '
        + recorrido.detalle.join(' + ') + ' = ' + recorrido.puntos + ' puntos. ' : '') + describirPuntaje();
    document.getElementById('boton-siguiente-nivel').hidden = !intermedio;
    document.getElementById('boton-nueva-partida').textContent = recorrido.activo ? 'Nuevo recorrido' : 'Nueva partida';
    document.getElementById('modal-victoria').classList.remove('oculto');
}

/* Cierra una sola vez. Recalcula el tiempo real antes de los bonos, el acumulado y el guardado. */
function finalizarPartida() {
    if (estadoJuego.partidaFinalizada) {
        return;
    }

    estadoJuego.partidaFinalizada = true;
    /* Calcular la duración final aunque el último callback se haya demorado. */
    estadoJuego.segundos = Math.floor((Date.now() - estadoJuego.inicioTiempo) / 1000);
    detenerTemporizador();
    aplicarBonosFinales();
    registrarNivelCompletado();
    reproducirSonido('victoria');
    actualizarEstadisticas();
    guardarResultado();
    mostrarResultadoFinal();
}

function comprobarVictoria() {
    var totalPares = obtenerConfiguracion(estadoJuego.dificultad).pares;

    if (estadoJuego.paresEncontrados === totalPares) {
        finalizarPartida();
    }
}

function volverAlInicio() {
    detenerTemporizador();
    estadoJuego.tableroBloqueado = true;
    limpiarTablero();
    document.getElementById('modal-victoria').classList.add('oculto');
    document.getElementById('modal-ranking').classList.add('oculto');
    configurarRecorrido(false);
    mostrarPantallaInicial();
    nombreJugador.focus();
}

/* Inicio y reinicio comparten este flujo: validar, mezclar, restablecer el estado y generar el tablero. */
function prepararPartida(nombre, dificultad, conservarRecorrido, progresivo) {
    var discosSeleccionados = obtenerDiscosParaPartida(dificultad);
    var cartas;

    if (discosSeleccionados === null) {
        volverAlInicio();
        mostrarError(errorDificultad,
            'No se puede iniciar este nivel: el catálogo debe tener suficientes discos con identificadores e imágenes únicos. Elegí otro nivel o revisá los recursos.');
        return false;
    }

    if (!conservarRecorrido) {
        configurarRecorrido(progresivo);
    }

    cartas = mezclarCartas(crearPares(discosSeleccionados));
    document.getElementById('modal-victoria').classList.add('oculto');
    limpiarError(errorDificultad);
    iniciarEstadoPartida(nombre, dificultad);
    mostrarPantallaJuego(nombre, dificultad);
    crearTablero(cartas);
    return true;
}

function iniciarNuevaPartida() {
    prepararPartida(estadoJuego.nombre, recorrido.activo ? 'facil' : estadoJuego.dificultad, false, recorrido.activo);
}
