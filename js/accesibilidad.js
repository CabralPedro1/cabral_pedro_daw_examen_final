'use strict';

/* Control del foco de teclado al abrir y cerrar los modales. */
var modalActivo = null;
var focoAnterior = null;
var observadorModales = null;

function controlesDelModal(modal) {
    function esControlDisponible(elemento) {
        return !elemento.disabled && !elemento.hidden && elemento.getAttribute('tabindex') !== '-1'
            && elemento.getClientRects().length > 0;
    }

    return Array.prototype.filter.call(modal.querySelectorAll('button, a[href], input, select, textarea, [tabindex]'), esControlDisponible);
}

/* Lleva el teclado al último modal visible y devuelve el foco al cerrar. */
function sincronizarFocoModal() {
    var visibles = document.querySelectorAll('.modal:not(.oculto)');
    var siguiente = visibles.length ? visibles[visibles.length - 1] : null;
    var controles;

    if (siguiente === modalActivo) {
        return;
    }

    if (!modalActivo && siguiente) {
        focoAnterior = document.activeElement;
    }

    modalActivo = siguiente;
    if (modalActivo) {
        controles = controlesDelModal(modalActivo);
        if (controles.length) {
            controles[0].focus();
        }
    } else if (focoAnterior && document.body.contains(focoAnterior) && focoAnterior.getClientRects().length > 0) {
        focoAnterior.focus();
    }
}

/* Tab y Shift+Tab recorren los controles del modal sin pasar a la pantalla de fondo. */
function mantenerFocoModal(evento) {
    var controles;
    var primero;
    var ultimo;

    if (!modalActivo || evento.key !== 'Tab') {
        return;
    }

    controles = controlesDelModal(modalActivo);
    primero = controles[0];
    ultimo = controles[controles.length - 1];
    if (!primero) {
        evento.preventDefault();
        return;
    }

    if (evento.shiftKey && (document.activeElement === primero || !modalActivo.contains(document.activeElement))) {
        evento.preventDefault();
        ultimo.focus();
    } else if (!evento.shiftKey && (document.activeElement === ultimo
        || !modalActivo.contains(document.activeElement))) {
        evento.preventDefault();
        primero.focus();
    }
}

function corregirFocoExterno() {
    var controles;

    sincronizarFocoModal();
    if (modalActivo && !modalActivo.contains(document.activeElement)) {
        controles = controlesDelModal(modalActivo);
        if (controles.length) {
            controles[0].focus();
        }
    }
}

/* Inicialización y eventos: se ejecutan una sola vez, después de declarar las funciones. */
if (window.MutationObserver) {
    observadorModales = new window.MutationObserver(sincronizarFocoModal);
    observadorModales.observe(document.body,  {
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
    });
    document.addEventListener('keydown', mantenerFocoModal);
    document.addEventListener('focusin', corregirFocoExterno);
}
