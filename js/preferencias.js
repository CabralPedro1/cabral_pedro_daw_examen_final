'use strict';

/* Tema y sonido compartidos por juego y contacto; preferencias persistentes por navegador. */
var CLAVE_PREFERENCIAS = 'preferenciasMemotest';
var preferencias = {
    tema: 'oscuro',
    sonido: false
};
var sonidos = {};
var botonTema = document.getElementById('boton-tema');
var botonSonido = document.getElementById('boton-sonido');
var avisoPreferencias = document.getElementById('aviso-preferencias');
var rutaSonidos = document.getElementById('preferencias').getAttribute('data-audio-base');

function actualizarPreferencias() {
    if (preferencias.tema === 'claro') {
        document.body.classList.add('tema-claro');
    } else {
        document.body.classList.remove('tema-claro');
    }

    botonTema.textContent = preferencias.tema === 'claro' ? 'Tema claro' : 'Tema oscuro';
    botonTema.setAttribute('aria-pressed', preferencias.tema === 'claro' ? 'true' : 'false');
    botonSonido.textContent = preferencias.sonido ? 'Sonido activado' : 'Sonido desactivado';
    botonSonido.setAttribute('aria-pressed', preferencias.sonido ? 'true' : 'false');
}

/* Acepta valores conocidos; si localStorage falla, conserva preferencias utilizables en esta sesión. */
function cargarPreferencias() {
    var datos;

    try {
        datos = JSON.parse(localStorage.getItem(CLAVE_PREFERENCIAS) || '{}');
        if (datos && (datos.tema === 'claro' || datos.tema === 'oscuro')) {
            preferencias.tema = datos.tema;
        }

        preferencias.sonido = !!datos && datos.sonido === true;
    } catch (error) {
        avisoPreferencias.textContent = 'No se pudieron recuperar las preferencias. Podés cambiarlas para esta sesión.';
    }

    actualizarPreferencias();
}

function guardarPreferencias() {
    try {
        localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias));
        avisoPreferencias.textContent = '';
    } catch (error) {
        avisoPreferencias.textContent = 'La preferencia se aplica en esta sesión, pero no pudo guardarse.';
    }
}

function cambiarTema() {
    preferencias.tema = preferencias.tema === 'oscuro' ? 'claro' : 'oscuro';
    actualizarPreferencias();
    guardarPreferencias();
}

function informarErrorSonido(error) {
    if (!preferencias.sonido || (error && error.name === 'AbortError')) {
        return;
    }

    preferencias.sonido = false;
    actualizarPreferencias();
    avisoPreferencias.textContent = 'No se pudo reproducir el sonido en este navegador. Podés seguir jugando sin audio.';
}

/* Carga cada audio al necesitarlo y maneja fallos sin interrumpir la partida. */
function reproducirSonido(tipo) {
    var audio;
    var reproduccion;

    if (!preferencias.sonido) {
        return;
    }

    if (['seleccion', 'acierto', 'error', 'victoria'].indexOf(tipo) === -1) {
        return;
    }

    try {
        if (!sonidos[tipo]) {
            sonidos[tipo] = new window.Audio(rutaSonidos + tipo + '.wav');
            sonidos[tipo].volume = 0.2;
        }

        audio = sonidos[tipo];
        audio.currentTime = 0;
        reproduccion = audio.play();
        if (reproduccion && typeof reproduccion.catch === 'function') {
            reproduccion.catch(informarErrorSonido);
        }
    } catch (error) {
        informarErrorSonido();
    }
}

function cambiarSonido() {
    var tipo;

    preferencias.sonido = !preferencias.sonido;
    if (!preferencias.sonido) {
        for (tipo in sonidos) {
            if (Object.prototype.hasOwnProperty.call(sonidos, tipo)) {
                sonidos[tipo].pause();
                sonidos[tipo].currentTime = 0;
            }
        }
    }

    actualizarPreferencias();
    guardarPreferencias();
    reproducirSonido('seleccion');
}

/* Inicialización y eventos: se ejecutan una sola vez, después de declarar las funciones. */
botonTema.addEventListener('click', cambiarTema);
botonSonido.addEventListener('click', cambiarSonido);
cargarPreferencias();
