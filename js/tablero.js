'use strict';

/* Creación del tablero y resolución de turnos. Las dimensiones y el giro pertenecen a CSS. */
var tablero = document.getElementById('tablero');

/* Cancela el cierre pendiente para que un reinicio no afecte al tablero nuevo. */
function cancelarEsperasTablero() {
    clearTimeout(estadoJuego.esperaPareja);
    estadoJuego.esperaPareja = null;
}

function limpiarTablero() {
    cancelarEsperasTablero();
    tablero.innerHTML = '';
}

/* Libera las referencias del turno; las cartas encontradas siguen visibles en el DOM. */
function limpiarSeleccion() {
    estadoJuego.primeraCarta = null;
    estadoJuego.segundaCarta = null;
}

/* Marca el par, suma puntos y comprueba si era el último del nivel. */
function parejaCorrecta(primera, segunda) {
    primera.classList.add('encontrada');
    segunda.classList.add('encontrada');
    primera.setAttribute('aria-label', 'Par encontrado: ' + primera.getAttribute('data-nombre'));
    segunda.setAttribute('aria-label', 'Par encontrado: ' + segunda.getAttribute('data-nombre'));
    primera.setAttribute('aria-disabled', 'true');
    segunda.setAttribute('aria-disabled', 'true');
    document.getElementById('estado-turno').textContent = '✓ Par encontrado.';
    reproducirSonido('acierto');
    registrarParEncontrado();
    limpiarSeleccion();
    actualizarEstadisticas();
    comprobarVictoria();
}

/* Bloquea el turno un segundo. La función interna conserva las dos cartas que debe ocultar. */
function parejaIncorrecta(primera, segunda) {
    function ocultarParejaIncorrecta() {
        estadoJuego.esperaPareja = null;
        primera.classList.remove('incorrecta');
        segunda.classList.remove('incorrecta');
        primera.setAttribute('aria-pressed', 'false');
        segunda.setAttribute('aria-pressed', 'false');
        primera.setAttribute('aria-label', 'Carta boca abajo');
        segunda.setAttribute('aria-label', 'Carta boca abajo');
        primera.classList.remove('girada');
        segunda.classList.remove('girada');
        limpiarSeleccion();
        estadoJuego.tableroBloqueado = false;
        tablero.classList.remove('bloqueado');
    }

    estadoJuego.tableroBloqueado = true;
    tablero.classList.add('bloqueado');
    primera.classList.add('incorrecta');
    segunda.classList.add('incorrecta');
    primera.setAttribute('aria-label', 'Sin pareja: ' + primera.getAttribute('data-nombre'));
    segunda.setAttribute('aria-label', 'Sin pareja: ' + segunda.getAttribute('data-nombre'));
    document.getElementById('estado-turno').textContent = '× No coinciden. Se ocultarán en un segundo.';
    reproducirSonido('error');
    registrarError();
    actualizarEstadisticas();
    /* Las cartas permanecen visibles durante un breve intervalo. */
    estadoJuego.esperaPareja = setTimeout(ocultarParejaIncorrecta, 1000);
}

function comprobarPareja() {
    var primera = estadoJuego.primeraCarta;
    var segunda = estadoJuego.segundaCarta;
    var mismoId = primera.dataset.id === segunda.dataset.id;

    if (mismoId) {
        parejaCorrecta(primera, segunda);
    } else {
        parejaIncorrecta(primera, segunda);
    }
}

/* Acepta solo cartas disponibles. La segunda selección válida completa el intento y compara el par. */
function seleccionarCarta(elementoCarta) {
    if (estadoJuego.tableroBloqueado || estadoJuego.partidaFinalizada
        || document.querySelector('.modal:not(.oculto)') !== null) {
        return;
    }

    if (elementoCarta.classList.contains('girada')) {
        return;
    }

    if (elementoCarta.classList.contains('encontrada')) {
        return;
    }

    /* El temporizador comienza al revelar la primera carta. */
    if (!estadoJuego.partidaIniciada) {
        iniciarTemporizador();
    }

    elementoCarta.classList.add('girada');
    elementoCarta.setAttribute('aria-label', 'Seleccionada: ' + elementoCarta.getAttribute('data-nombre'));
    elementoCarta.setAttribute('aria-pressed', 'true');
    document.getElementById('estado-turno').textContent = 'Carta seleccionada. Elegí otra para formar un par.';
    reproducirSonido('seleccion');
    if (estadoJuego.primeraCarta === null) {
        estadoJuego.primeraCarta = elementoCarta;
        return;
    }

    estadoJuego.segundaCarta = elementoCarta;
    registrarIntento();
    actualizarEstadisticas();
    comprobarPareja();
}

/* Construye un botón con dos caras. El giro lo hace CSS; JavaScript solo cambia clases. */
function crearCarta(carta) {
    var elementoCarta;
    var contenido;
    var dorso;
    var imagenDorso;
    var frente;
    var imagenFrente;

    function revelarCartaPulsada() {
        seleccionarCarta(elementoCarta);
    }

    elementoCarta = document.createElement('button');
    elementoCarta.type = 'button';
    elementoCarta.setAttribute('aria-label', 'Carta boca abajo');
    elementoCarta.setAttribute('data-nombre', carta.nombre);
    elementoCarta.setAttribute('aria-pressed', 'false');
    elementoCarta.classList.add('carta');
    elementoCarta.dataset.id = carta.id;
    contenido = document.createElement('span');
    contenido.classList.add('carta-contenido');
    contenido.setAttribute('aria-hidden', 'true');
    dorso = document.createElement('span');
    dorso.classList.add('carta-dorso');
    imagenDorso = document.createElement('img');
    imagenDorso.src = 'assets/images/logo/logo-redondos.png';
    imagenDorso.alt = 'Logo de Los Redondos';
    frente = document.createElement('span');
    frente.classList.add('carta-frente');
    imagenFrente = document.createElement('img');
    imagenFrente.src = carta.imagen;
    imagenFrente.alt = 'Portada de ' + carta.nombre;
    dorso.appendChild(imagenDorso);
    frente.appendChild(imagenFrente);
    contenido.appendChild(dorso);
    contenido.appendChild(frente);
    elementoCarta.appendChild(contenido);
    elementoCarta.addEventListener('click', revelarCartaPulsada);
    return elementoCarta;
}

/* Genera las cartas y comunica a CSS si necesita cuatro, cinco o seis columnas. */
function crearTablero(cartas) {
    var cantidadCartas;
    var columnas;

    function agregarCartaAlTablero(carta) {
        var elementoCarta = crearCarta(carta);

        tablero.appendChild(elementoCarta);
    }

    limpiarTablero();
    tablero.classList.remove('bloqueado');
    cantidadCartas = cartas.length;
    columnas = 4;
    if (cantidadCartas === 20) {
        columnas = 5;
    }

    if (cantidadCartas === 36) {
        columnas = 6;
    }

    tablero.setAttribute('data-columnas', columnas);
    cartas.forEach(agregarCartaAlTablero);
    estadoJuego.tableroBloqueado = false;
}
