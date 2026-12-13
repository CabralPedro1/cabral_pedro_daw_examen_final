'use strict';

/* Pruebas locales sin dependencias: node tests/verificar.js */
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var vm = require('node:vm');
var raiz = path.join(__dirname, '..');
var verificaciones = 0;

function comprobar(valor, mensaje) {
    assert.ok(valor, mensaje);
    verificaciones++;
}

/* Entorno aislado por prueba: DOM, almacenamiento y reloj controlados, sin abrir un navegador. */
function entorno(archivo) {
    var html = fs.readFileSync(path.join(raiz, archivo), 'utf8');
    var elementos = {};
    var dificultades = [];
    var tareas = {};
    var siguiente = 0;
    var ahora = 0;
    var datos = {};
    var modales = [];

    function elemento(etiqueta) {
        var clases = [];
        var atributos = {};
        var hijos = [];
        var el = {
            tagName: etiqueta,
            dataset: {},
            value: '',
            textContent: '',
            children: hijos,
            clientWidth: 900,
            offsetHeight: 44,
            listeners: {},
            classList: {
                add: function (c) {
                    if (clases.indexOf(c) < 0) {
                        clases.push(c);
                    }
                },
                remove: function (c) {
                    var i = clases.indexOf(c);

                    if (i >= 0) {
                        clases.splice(i, 1);
                    }
                },
                contains: function (c) {
                    return clases.indexOf(c) >= 0;
                }
            },
            setAttribute: function (k, v) {
                assert.notEqual(k.toLowerCase(), 'style', 'Sin atributo style');
                atributos[k] = String(v);
            },
            getAttribute: function (k) {
                return atributos[k];
            },
            appendChild: function (child) {
                hijos.push(child);
                child.parentNode = el;
            },
            addEventListener: function (tipo, fn) {
                if (!el.listeners[tipo]) {
                    el.listeners[tipo] = [];
                }

                el.listeners[tipo].push(fn);
            },
            focus: function () {},
            getBoundingClientRect: function () {
                return {
                    top: 220
                };
            },
            emitir: function (tipo) {
                (el.listeners[tipo] ||[]).forEach(function (fn) {
                    fn.call(el,  {
                        preventDefault: function () {}
                    });
                });
            }
        };
        Object.defineProperty(el, 'style',  {
            get: function () {
                throw new Error('No se permite usar estilos inline');
            }
        });
        Object.defineProperty(el, 'innerHTML',  {
            set: function () {
                hijos.length = 0;
            }
        });
        return el;
    }

    var etiquetas = html.match(/<[a-z][^>]*>/gi) ||[];

    etiquetas.forEach(function (tag) {
        comprobar(!/\son\w+\s*=/i.test(tag), 'Sin JavaScript inline');
        var id = /\bid="([^"]+)"/.exec(tag);
        var dificultad = /data-dificultad="([^"]+)"/.exec(tag);

        if (!id && !dificultad) {
            return;
        }

        var el = elemento(tag.match(/^<([a-z]+)/i)[1]);

        if (id) {
            comprobar(!elementos[id[1]], 'ID único: ' + id[1]);
            elementos[id[1]] = el;
            el.id = id[1];
            el.hidden = /\shidden(?:\s|>)/.test(tag);
        }

        var clase = /class="([^"]+)"/.exec(tag);

        if (clase) {
            clase[1].split(' ').forEach(function (c) {
                el.classList.add(c);
            });
        }

        if (el.classList.contains('modal')) {
            modales.push(el);
        }

        if (dificultad) {
            el.dataset.dificultad = dificultad[1];
            dificultades.push(el);
        }
    });
    var doc = {
        getElementById: function (id) {
            assert.ok(elementos[id], 'Referencia existente: ' + id);
            return elementos[id];
        },
        createElement: elemento,
        querySelectorAll: function (selector) {
            assert.equal(selector, '.opcion-dificultad');
            return dificultades;
        },
        querySelector: function (selector) {
            if (selector === 'body > .pie-pagina') {
                return {
                    offsetHeight: 44
                };
            }

            assert.equal(selector, '.modal:not(.oculto)');
            return modales.filter(function (m) {
                return !m.classList.contains('oculto');
            })[0] || null;
        }
    };
    doc.body = elemento('body');
    if (elementos.tablero) {
        elementos.tablero.parentNode = {
            clientWidth: 900
        };
    }

    function programar(fn, ms, repetir) {
        siguiente++;
        tareas[siguiente] = {
            fn: fn,
            ms: ms,
            vence: ahora + ms,
            repetir: repetir
        };
        return siguiente;
    }

    var contexto = {
        document: doc,
        window: {
            location: {
                href: ''
            },
            innerWidth: 1366,
            innerHeight: 768,
            addEventListener: function () {},
            getComputedStyle: function () {
                return {
                    gap: '10',
                    paddingLeft: '12'
                };
            }
        },
        localStorage: {
            getItem: function (k) {
                return datos[k] || null;
            },
            setItem: function (k, v) {
                datos[k] = v;
            },
            removeItem: function (k) {
                delete datos[k];
            }
        },
        setTimeout: function (fn, ms) {
            return programar(fn, ms, false);
        },
        setInterval: function (fn, ms) {
            return programar(fn, ms, true);
        },
        clearTimeout: function (id) {
            delete tareas[id];
        },
        clearInterval: function (id) {
            delete tareas[id];
        }
    };
    vm.createContext(contexto);
    contexto.relojPrueba = function () {
        return ahora;
    };
    vm.runInContext('Date.now = relojPrueba;', contexto);
    var scripts = html.match(/<script src="[^"]+"><\/script>/g) ||[];

    scripts.forEach(function (tag) {
        var src = tag.match(/src="([^"]+)"/)[1];
        var codigo = fs.readFileSync(path.resolve(raiz, path.dirname(archivo), src), 'utf8');

        comprobar(/^'use strict';/.test(codigo), 'Strict: ' + src);
        comprobar(!/\b(?:const|let)\b|=>|`|\b(?:alert|confirm|prompt)\s*\(/.test(codigo), 'Sintaxis requerida: ' + src);
        vm.runInContext(codigo, contexto,  {
            filename: src
        });
    });
    contexto.avanzar = function (ms) {
        var hasta = ahora + ms;

        while (true) {
            var id = Object.keys(tareas).sort(function (a, b) {
                return tareas[a].vence - tareas[b].vence;
            })[0];
            if (!id || tareas[id].vence > hasta) {
                break;
            }

            var tarea = tareas[id];

            ahora = tarea.vence;
            if (tarea.repetir) {
                tarea.vence += tarea.ms;
            } else {
                delete tareas[id];
            }

            tarea.fn();
        }

        ahora = hasta;
    };
    contexto.avanzarSinCallbacks = function (ms) {
        ahora += ms;
    };
    contexto.tareasPendientes = function () {
        return Object.keys(tareas).length;
    };
    contexto.el = elementos;
    contexto.dificultadesPrueba = dificultades;
    contexto.click = function (id) {
        elementos[id].emitir('click');
    };
    contexto.iniciar = function (nivel) {
        elementos['nombre-jugador'].value = 'Pedro';
        dificultades.filter(function (d) {
            return d.dataset.dificultad === nivel;
        })[0].emitir('click');
        elementos['formulario-inicio'].emitir('submit');
    };
    return contexto;
}

/* Mecánica común a las tres dificultades: selección, bloqueo, errores, victoria y reinicio. */
['facil', 'medio', 'dificil'].forEach(function (nivel, indice) {
    var c = entorno('index.html');

    c.el['formulario-inicio'].emitir('submit');
    comprobar(c.el['error-nombre'].textContent && c.el['error-dificultad'].textContent, 'Validar configuración');
    c.iniciar(nivel);
    var cartas = c.el.tablero.children;
    var total = [16, 20, 36][indice];

    comprobar(cartas.length === total, 'Cantidad ' + nivel);
    var cantidades = {};
    cartas.forEach(function (carta) {
        cantidades[carta.dataset.id] =(cantidades[carta.dataset.id] || 0) + 1;
    });
    comprobar(Object.keys(cantidades).length === total / 2 && Object.keys(cantidades).every(function (id) {
        return cantidades[id] === 2;
    }), 'Exactamente dos cartas por pareja ' + nivel);
    comprobar(c.el['contenido-inicial'].hidden && !c.el['contenido-juego'].hidden, 'Un main activo durante el juego');
    comprobar(Number(c.el.tablero.getAttribute('data-columnas')) ===[4, 5, 6][indice], 'Columnas ' + nivel);
    comprobar(cartas.every(function (e) {
        return !e.classList.contains('girada');
    }), 'Todas las cartas comienzan boca abajo');
    comprobar(!c.estadoJuego.tableroBloqueado && c.tareasPendientes() === 0,
        'Inicio disponible sin vista previa ni callbacks');
    c.avanzar(2500);
    comprobar(c.estadoJuego.segundos === 0 && !c.estadoJuego.partidaIniciada, 'Reloj espera primera selección');
    cartas[0].emitir('click');
    comprobar(c.estadoJuego.primeraCarta === cartas[0] && c.estadoJuego.partidaIniciada
        && c.tareasPendientes() === 1, 'Primera selección inmediata inicia el reloj');
    cartas[0].emitir('click');
    comprobar(c.estadoJuego.intentos === 0, 'No seleccionar la misma carta dos veces');
    var distinta = cartas.filter(function (e) {
        return e.dataset.id !== cartas[0].dataset.id;
    })[0];
    distinta.emitir('click');
    cartas[2].emitir('click');
    comprobar(c.estadoJuego.intentos === 1 && c.estadoJuego.errores === 1 && c.estadoJuego.puntaje === 0,
        'Error y límite de dos cartas');
    c.avanzar(999);
    comprobar(c.estadoJuego.tableroBloqueado, 'Esperar un segundo');
    c.avanzar(1);
    comprobar(!c.estadoJuego.tableroBloqueado && c.estadoJuego.segundos === 1, 'Ocultar y cronometrar');
    c.click('boton-ranking-juego');
    cartas[0].emitir('click');
    comprobar(c.estadoJuego.primeraCarta === null, 'Ranking bloquea selección');
    c.click('boton-cerrar-ranking');
    cartas[0].emitir('click');
    distinta.emitir('click');
    c.click('boton-reiniciar');
    c.click('boton-continuar');
    comprobar(c.estadoJuego.intentos === 2, 'Continuar conserva estadísticas');
    c.click('boton-reiniciar');
    c.click('boton-confirmar-reinicio');
    c.avanzar(1000);
    comprobar(!c.estadoJuego.tableroBloqueado && c.estadoJuego.intentos === 0 && c.estadoJuego.segundos === 0,
        'Reinicio cancela callbacks antiguos');
    comprobar(c.tareasPendientes() === 0 && c.estadoJuego.intervaloTiempo === null
        && c.estadoJuego.esperaPareja === null, 'Reinicio sin callbacks pendientes');
    comprobar(c.el.tablero.children.every(function (e) {
        return !e.classList.contains('girada');
    }), 'Reinicio conserva cartas boca abajo');
    comprobar(c.obtenerRanking().length === 0, 'Reinicio incompleto no se guarda');
    c.avanzar(1500);
    c.estadoJuego.puntaje = 100;
    c.aplicarPenalizacion();
    comprobar(c.estadoJuego.puntaje === 100 -[10, 20, 30][indice], 'Penalización ' + nivel);
    c.estadoJuego.puntaje = 0;
    var grupos = {};
    c.el.tablero.children.forEach(function (e) {
        (grupos[e.dataset.id] || (grupos[e.dataset.id] = [])).push(e);
    });
    Object.keys(grupos).forEach(function (id) {
        grupos[id][0].emitir('click');
        grupos[id][1].emitir('click');
    });
    comprobar(c.estadoJuego.partidaFinalizada && c.estadoJuego.puntaje ===[1880, 2300, 3980][indice],
        'Victoria y bonus ' + nivel);
    comprobar(Number(c.el.puntaje.textContent) === c.estadoJuego.puntaje
        && Number(c.el.intentos.textContent) === total / 2 && Number(c.el.errores.textContent) === 0
        && c.el['pares-encontrados'].textContent === total / 2 + ' / ' + total / 2,
        'Estadísticas visibles de victoria ' + nivel);
    var guardado = c.obtenerRanking()[0];

    comprobar(guardado.nombre === 'Pedro' && guardado.nivel === nivel
        && guardado.puntaje === c.estadoJuego.puntaje && guardado.intentos === total / 2 && guardado.errores === 0
        && guardado.duracion === c.estadoJuego.segundos, 'Guardar estadísticas completas ' + nivel);
    comprobar(c.tareasPendientes() === 0, 'Victoria sin callbacks pendientes');
    comprobar(c.obtenerRanking().length === 1 && c.estadoJuego.intervaloTiempo === null,
        'Guardar una partida y detener reloj');
    c.finalizarPartida();
    c.guardarResultado();
    comprobar(c.obtenerRanking().length === 1, 'Sin resultados ni bonus duplicados');
    c.click('boton-ranking');
    c.click('boton-cerrar-ranking');
    comprobar(!c.el['modal-victoria'].classList.contains('oculto'), 'Ranking vuelve al resultado');
    c.click('boton-nueva-partida');
    comprobar(c.estadoJuego.nombre === 'Pedro' && c.estadoJuego.dificultad === nivel
        && c.estadoJuego.intentos === 0, 'Revancha inmediata');
    c.click('boton-reiniciar');
    c.click('boton-abandonar');
    c.avanzar(4000);
    comprobar(!c.el['pantalla-inicial'].classList.contains('oculto') && c.el.tablero.children.length === 0,
        'Abandonar vuelve al inicio');
    comprobar(c.obtenerRanking().length === 1, 'Abandono no guardado');
    comprobar(c.tareasPendientes() === 0 && !c.el['contenido-inicial'].hidden && c.el['contenido-juego'].hidden,
        'Abandono limpia callbacks y restaura main inicial');
    c.iniciar(nivel);
    c.avanzar(2500);
    c.click('boton-ranking-juego');
    c.click('boton-borrar-ranking');
    c.click('boton-cancelar-borrado');
    comprobar(c.obtenerRanking().length === 1, 'Cancelar borrado conserva datos');
    c.click('boton-borrar-ranking');
    c.click('boton-confirmar-borrado');
    comprobar(c.obtenerRanking().length === 0, 'Borrar tras confirmación');
    c.localStorage.setItem(c.CLAVE_RANKING, '{mal');
    comprobar(c.obtenerRanking().length === 0 && c.errorAlmacenamiento, 'JSON corrupto');
    c.localStorage.setItem(c.CLAVE_RANKING, 'null');
    comprobar(c.obtenerRanking().length === 0, 'Formato inválido');
    c.localStorage.setItem(c.CLAVE_RANKING, '[null,{},5]');
    comprobar(c.obtenerRanking().length === 0, 'Filtrar registros inválidos');
    c.localStorage.getItem = function () {
        throw new Error('SecurityError');
    };
    comprobar(c.obtenerRanking().length === 0 && c.errorAlmacenamiento, 'Storage bloqueado');
    c.localStorage.setItem = function () {
        throw new Error('QuotaExceededError');
    };
    comprobar(c.guardarRanking([]) === false && c.errorAlmacenamiento, 'Cuota agotada');
    c.localStorage.removeItem = function () {
        throw new Error('SecurityError');
    };
    c.borrarRanking();
    comprobar(c.el['aviso-ranking'].textContent, 'Avisar fallo de borrado');
});
/* El reloj avanza, pero el callback del intervalo todavía no pudo ejecutarse. */
/* El reloj avanza sin ejecutar el intervalo: reproduce un callback demorado al finalizar. */
var demorado = entorno('index.html');

demorado.iniciar('facil');
demorado.avanzar(2500);
var paresDemorados = {};
demorado.el.tablero.children.forEach(function (carta) {
    (paresDemorados[carta.dataset.id] || (paresDemorados[carta.dataset.id] = [])).push(carta);
});
var idsDemorados = Object.keys(paresDemorados);

paresDemorados[idsDemorados[0]][0].emitir('click');
demorado.avanzarSinCallbacks(10900);
comprobar(demorado.estadoJuego.segundos === 0, 'El intervalo demorado no actualizó el tiempo');
idsDemorados.forEach(function (id) {
    paresDemorados[id][0].emitir('click');
    paresDemorados[id][1].emitir('click');
});
comprobar(demorado.estadoJuego.partidaFinalizada, 'Completar tablero con intervalo demorado');
comprobar(demorado.estadoJuego.segundos === 10, 'Calcular segundos completos al finalizar');
comprobar(demorado.obtenerRanking()[0].duracion === 10, 'Guardar duración real con intervalo demorado');
comprobar(demorado.el.tiempo.textContent === '00:10', 'Actualizar tiempo visible al finalizar');
comprobar(demorado.el['resultado-tiempo'].textContent === '00:10', 'Mostrar duración correcta en resultado');
comprobar(demorado.estadoJuego.intervaloTiempo === null, 'Cancelar intervalo demorado al finalizar');
demorado.avanzar(5000);
comprobar(demorado.estadoJuego.segundos === 10, 'Mantener duración final sin callbacks posteriores');
/* Persistencia y criterios de ordenamiento; solo se guardan partidas completas. */
var ranking = entorno('index.html');
var resultados = [{
    nombre: 'Ana',
    nivel: 'facil',
    puntaje: 900,
    duracion: 80,
    intentos: 10,
    errores: 2,
    fecha: '2026-08-01T10:00:00Z'
}, {
    nombre: 'Beto',
    nivel: 'dificil',
    puntaje: 800,
    duracion: 60,
    intentos: 20,
    errores: 2,
    fecha: '2026-09-01T10:00:00Z'
}, {
    nombre: 'Caro',
    nivel: 'medio',
    puntaje: 1000,
    duracion: 100,
    intentos: 12,
    errores: 2,
    fecha: '2026-07-01T10:00:00Z'
}];
ranking.guardarRanking(resultados);
['puntaje', 'fecha', 'duracion', 'nivel'].forEach(function (criterio, indice) {
    var ordenados = ranking.obtenerRanking();

    ranking.ordenarRanking(ordenados, criterio);
    comprobar(ordenados[0].nombre ===['Caro', 'Beto', 'Beto', 'Beto'][indice], 'Ordenar por ' + criterio);
});
ranking.iniciar('facil');
ranking.avanzar(2500);
ranking.el['orden-ranking'].value = 'nivel';
ranking.click('boton-ranking-juego');
comprobar(ranking.el['orden-ranking'].value === 'puntaje', 'Restablecer selector al abrir ranking');
ranking.click('boton-cerrar-ranking');
ranking.localStorage.setItem = function () {
    throw new Error('QuotaExceededError');
};
var paresVictoria = {};
ranking.el.tablero.children.forEach(function (e) {
    (paresVictoria[e.dataset.id] || (paresVictoria[e.dataset.id] = [])).push(e);
});
Object.keys(paresVictoria).forEach(function (id) {
    paresVictoria[id][0].emitir('click');
    paresVictoria[id][1].emitir('click');
});
comprobar(!ranking.el['modal-victoria'].classList.contains('oculto')
    && ranking.el['aviso-almacenamiento'].textContent, 'La victoria sigue disponible si falla el guardado');
ranking.click('boton-volver-inicio');
comprobar(!ranking.el['pantalla-inicial'].classList.contains('oculto'), 'Volver al inicio desde resultado');
Object.keys(ranking.el).forEach(function (id) {
    Object.keys(ranking.el[id].listeners).forEach(function (tipo) {
        comprobar(ranking.el[id].listeners[tipo].length === 1, 'Listener único: ' + id + ' ' + tipo);
    });
});
/* Validación del contacto y codificación del enlace de correo, sin enviar mensajes reales. */
var contacto = entorno('pages/contacto.html');

contacto.el['formulario-contacto'].emitir('submit');
comprobar(contacto.el['error-nombre-contacto'].textContent && contacto.el['error-email-contacto'].textContent
    && contacto.el['error-mensaje-contacto'].textContent, 'Contacto vacío');
contacto.el['nombre-contacto'].value = 'Pedro';
contacto.el['email-contacto'].value = 'no-es-email';
contacto.el['mensaje-contacto'].value = 'Consulta';
contacto.el['formulario-contacto'].emitir('submit');
comprobar(contacto.el['error-email-contacto'].textContent, 'Email inválido');
contacto.el['email-contacto'].value = 'pedro@example.com';
contacto.el['formulario-contacto'].emitir('submit');
comprobar(contacto.el['resultado-contacto'].textContent && !contacto.el['error-email-contacto'].textContent,
    'Contacto válido');
/* Validar el comportamiento del formulario y la codificación del correo. */
['', '   ', '!!!', 'Ana@', 'Ana María', 'Ana_2'].forEach(function (nombre) {
    contacto.window.location.href = '';
    contacto.el['nombre-contacto'].value = nombre;
    contacto.el['formulario-contacto'].emitir('submit');
    comprobar(!!contacto.el['error-nombre-contacto'].textContent && contacto.window.location.href === '',
        'Rechazar nombre: ' + nombre);
});
contacto.el['nombre-contacto'].value = 'Ñandú2';
['', 'a', 'a@@b.com', 'a b@c.com', 'a..b@c.com', 'a@-b.com', 'a@b..com'].forEach(function (email) {
    contacto.window.location.href = '';
    contacto.el['email-contacto'].value = email;
    contacto.el['formulario-contacto'].emitir('submit');
    comprobar(!!contacto.el['error-email-contacto'].textContent && contacto.window.location.href === '',
        'Rechazar email: ' + email);
});
contacto.el['email-contacto'].value = 'ana+prueba@example.com';
['', ' ', 'a', 'ab', 'abc', 'abcd', 'abcde', '  abcde  '].forEach(function (mensaje) {
    contacto.window.location.href = '';
    contacto.el['mensaje-contacto'].value = mensaje;
    contacto.el['formulario-contacto'].emitir('submit');
    comprobar(!!contacto.el['error-mensaje-contacto'].textContent && contacto.window.location.href === '',
        'Rechazar mensaje corto');
});
contacto.el['mensaje-contacto'].value = 'abcdef';
contacto.el['formulario-contacto'].emitir('submit');
comprobar(contacto.window.location.href.indexOf('mailto:') === 0, 'Seis caracteres permiten abrir correo');
contacto.el['mensaje-contacto'].value = '  Consulta & ? # % + ñ\nSegunda línea  ';
contacto.el['formulario-contacto'].emitir('submit');
var correo = contacto.window.location.href;

comprobar(correo.substring(0, correo.indexOf('?')) === 'mailto:pedromarcelo.cabral@alumnos.uai.edu.ar',
    'Contacto dirigido a la casilla del responsable');
var camposCorreo = correo.substring(correo.indexOf('?') + 1).split('&');

comprobar(camposCorreo.length === 2, 'Caracteres especiales no inyectan parámetros en mailto');
comprobar(decodeURIComponent(camposCorreo[0]) === 'subject=Consulta sobre Memotest - Ñandú2',
    'Asunto codificado completo');
comprobar(decodeURIComponent(camposCorreo[1]) === 'body=Nombre: Ñandú2\r\nEmail de contacto: ana+prueba@example.com\r\n\r\nConsulta & ? # % + ñ\nSegunda línea', 'Cuerpo codificado completo');
comprobar(contacto.validarNombreContacto('A') && contacto.validarNombreContacto(' Á2 ')
    && !contacto.validarNombre('A'), 'Validaciones de contacto y jugador independientes');
/* El catálogo incompleto o repetido debe fallar antes de crear un tablero. */
/* Catálogo insuficiente o duplicado: la partida debe rechazarse antes de crear cartas. */
var catalogo = entorno('index.html');

catalogo.discos.pop();
catalogo.iniciar('dificil');
comprobar(catalogo.el.tablero.children.length === 0 && !catalogo.estadoJuego.partidaIniciada,
    'No iniciar tablero incompleto');
comprobar(!catalogo.el['pantalla-inicial'].classList.contains('oculto')
    && !!catalogo.el['error-dificultad'].textContent, 'Error de catálogo visible y recuperable');
comprobar(catalogo.tareasPendientes() === 0 && catalogo.obtenerRanking().length === 0,
    'Catálogo inválido no crea timers ni resultados');
catalogo.iniciar('facil');
comprobar(catalogo.el.tablero.children.length === 16 && !catalogo.el['error-dificultad'].textContent,
    'Recuperar el juego eligiendo nivel válido');
catalogo.avanzar(2500);
catalogo.el.tablero.children[0].emitir('click');
catalogo.discos.length = 7;
catalogo.click('boton-reiniciar');
catalogo.click('boton-confirmar-reinicio');
comprobar(catalogo.el.tablero.children.length === 0 && catalogo.tareasPendientes() === 0
    && catalogo.obtenerRanking().length === 0, 'Reinicio con catálogo inválido cancela callbacks y no guarda');
['id', 'imagen'].forEach(function (campo) {
    var repetido = entorno('index.html');

    repetido.discos[1][campo] = repetido.discos[0][campo];
    repetido.iniciar('dificil');
    comprobar(repetido.el.tablero.children.length === 0 && !!repetido.el['error-dificultad'].textContent,
        'Rechazar duplicado de ' + campo);
});
/* Mezcla con azar controlado: cambiar orden sin perder ni agregar cartas. */
var mezcla = entorno('index.html');

vm.runInContext('Math.random = function () { return 0; };', mezcla);
var entradaMezcla = [1, 2, 3, 4];
var salidaMezcla = mezcla.mezclarCartas(entradaMezcla);

comprobar(salidaMezcla.join(',') === '2,3,4,1', 'Mezcla ejecuta intercambios con azar controlado');
comprobar(entradaMezcla.join(',') === '1,2,3,4', 'Mezcla conserva el arreglo original');
/* Verificar el orden completo que ve el usuario y su persistencia. */
var listaReal = entorno('index.html');

listaReal.guardarRanking(resultados);
['puntaje', 'fecha', 'duracion', 'nivel'].forEach(function (criterio, indice) {
    listaReal.el['orden-ranking'].value = criterio;
    listaReal.el['orden-ranking'].emitir('change');
    var nombres = listaReal.el['lista-ranking'].children.map(function (fila) {
        return fila.children[1].children[0].textContent;
    });
    comprobar(nombres.join(',') ===['Caro,Ana,Beto', 'Beto,Ana,Caro', 'Beto,Ana,Caro', 'Beto,Caro,Ana'][indice],
        'Ranking visible por ' + criterio);
    comprobar(listaReal.el['lista-ranking'].children[0].children[1].children[2].textContent.indexOf('Intentos:') === 0, 'Ranking muestra estadísticas');
});
var otraSesion = entorno('index.html');

otraSesion.localStorage.setItem(otraSesion.CLAVE_RANKING, listaReal.localStorage.getItem(listaReal.CLAVE_RANKING));
comprobar(JSON.stringify(otraSesion.obtenerRanking()) === JSON.stringify(resultados),
    'Recuperar todas las estadísticas persistidas');
/* Puntaje avanzado: límites, reinicios de racha y bonos finales. */
/* Puntaje avanzado: rachas, topes, reinicios de racha y piso cero. */
var avanzado = entorno('index.html');

avanzado.iniciar('facil');
[0, 20, 40, 60, 80, 100, 100].forEach(function (esperado, indice) {
    comprobar(avanzado.calcularBonusRacha(indice + 1) === esperado, 'Bonus de racha ' + (indice + 1));
});
[10, 20, 30, 30].forEach(function (esperado, indice) {
    comprobar(avanzado.calcularPenalizacion(indice + 1, 'facil') === esperado, 'Penalización progresiva limitada');
});
avanzado.registrarParEncontrado();
avanzado.registrarParEncontrado();
comprobar(avanzado.estadoJuego.puntaje === 220 && avanzado.estadoJuego.bonusRachas === 20,
    'Dos aciertos acumulan bonus');
avanzado.registrarError();
avanzado.registrarError();
comprobar(avanzado.estadoJuego.puntaje === 190 && avanzado.estadoJuego.rachaAciertos === 0
    && avanzado.estadoJuego.penalizacionAplicada === 30, 'Errores escalan y cortan racha');
avanzado.registrarParEncontrado();
avanzado.registrarError();
comprobar(avanzado.estadoJuego.puntaje === 280 && avanzado.estadoJuego.rachaErrores === 1,
    'Un acierto reinicia penalización');
avanzado.estadoJuego.puntaje = 5;
avanzado.aplicarPenalizacion();
comprobar(avanzado.estadoJuego.puntaje === 0 && avanzado.estadoJuego.penalizacionAplicada === 45,
    'Registrar sólo puntos efectivamente descontados');
comprobar(avanzado.calcularBonosFinales(8, 30, 10).tiempo === 50 && avanzado.calcularBonosFinales(8, 30,
    10).precision === 160, 'Bonos de tiempo e intentos');
comprobar(avanzado.calcularBonosFinales(8, 81, 19).tiempo === 0 && avanzado.calcularBonosFinales(8, 81,
    19).precision === 0, 'Bonos nunca negativos');

function ganarNivel(c, segundos) {
    var grupos = {};
    var ids;

    c.el.tablero.children.forEach(function (carta) {
        (grupos[carta.dataset.id] || (grupos[carta.dataset.id] = [])).push(carta);
    });
    ids = Object.keys(grupos);
    grupos[ids[0]][0].emitir('click');
    c.avanzarSinCallbacks(segundos * 1000);
    grupos[ids[0]][1].emitir('click');
    ids.slice(1).forEach(function (id) {
        grupos[id][0].emitir('click');
        grupos[id][1].emitir('click');
    });
}

/* Recorrido completo: acumulación, avance, reinicio, abandono y guardado único. */
var progresivo = entorno('index.html');

progresivo.el['modo-progresivo'].checked = true;
progresivo.el['modo-progresivo'].emitir('change');
progresivo.el['nombre-jugador'].value = 'Ana';
progresivo.el['formulario-inicio'].emitir('submit');
comprobar(progresivo.recorrido.activo && progresivo.estadoJuego.dificultad === 'facil'
    && progresivo.dificultadesPrueba.every(function (d) {
    return d.disabled;
}), 'Modo progresivo comienza en fácil y fija la secuencia');
ganarNivel(progresivo, 10);
comprobar(progresivo.recorrido.puntos === 1870 && progresivo.obtenerRanking().length === 0
    && !progresivo.el['boton-siguiente-nivel'].hidden, 'Nivel fácil terminado sin guardar recorrido parcial');
progresivo.finalizarPartida();
comprobar(progresivo.recorrido.puntos === 1870, 'Finalizar dos veces no duplica acumulado');
progresivo.avanzar(5000);
progresivo.click('boton-siguiente-nivel');
progresivo.click('boton-siguiente-nivel');
comprobar(progresivo.estadoJuego.dificultad === 'medio' && progresivo.el.tablero.children.length === 20
    && progresivo.recorrido.indice === 1, 'Continuar una sola vez sin saltar niveles');
comprobar(progresivo.estadoJuego.segundos === 0 && Number(progresivo.el.puntaje.textContent) === 1870,
    'Nuevo nivel conserva puntos y reinicia reloj');
progresivo.el.tablero.children[0].emitir('click');
progresivo.click('boton-reiniciar');
progresivo.click('boton-confirmar-reinicio');
comprobar(progresivo.estadoJuego.dificultad === 'medio' && progresivo.recorrido.puntos === 1870
    && progresivo.estadoJuego.puntaje === 0 && progresivo.tareasPendientes() === 0,
    'Reiniciar sólo el nivel actual conserva niveles completos');
ganarNivel(progresivo, 20);
comprobar(progresivo.recorrido.puntos === 4150 && progresivo.obtenerRanking().length === 0,
    'Segundo nivel acumula sin guardar');
progresivo.click('boton-siguiente-nivel');
ganarNivel(progresivo, 30);
var finalRecorrido = progresivo.obtenerRanking()[0];

comprobar(progresivo.recorrido.completado && progresivo.obtenerRanking().length === 1
    && finalRecorrido.puntaje === 8100 && finalRecorrido.duracion === 60 && finalRecorrido.intentos === 36
    && finalRecorrido.errores === 0, 'Guardar un resultado global exacto');
comprobar(finalRecorrido.modalidad === 'progresivo' && finalRecorrido.reglas === 'avanzado-v1'
    && progresivo.el['boton-siguiente-nivel'].hidden, 'Identificar modalidad y reglas sin ofrecer cuarto nivel');
comprobar(progresivo.el['detalle-puntaje'].textContent.indexOf('Fácil: 1870 + Medio: 2280 + Difícil: 3950 = 8100') !== -1, 'Desglose global explica la suma de niveles');
comprobar(progresivo.el['resultado-puntaje'].textContent === 8100
    && progresivo.el['resultado-tiempo'].textContent === '01:00', 'Resumen final muestra totales');
progresivo.finalizarPartida();
progresivo.guardarResultado();
comprobar(progresivo.obtenerRanking().length === 1 && progresivo.recorrido.puntos === 8100,
    'Resultado global sin duplicados');
progresivo.click('boton-nueva-partida');
comprobar(progresivo.recorrido.activo && progresivo.recorrido.puntos === 0
    && progresivo.estadoJuego.dificultad === 'facil', 'Nuevo recorrido reinicia desde fácil');
ganarNivel(progresivo, 0);
progresivo.click('boton-volver-inicio');
comprobar(!progresivo.recorrido.activo && progresivo.obtenerRanking().length === 1,
    'Abandonar recorrido parcial no guarda');
progresivo.el['modo-progresivo'].checked = false;
progresivo.el['modo-progresivo'].emitir('change');
progresivo.iniciar('dificil');
comprobar(!progresivo.recorrido.activo && progresivo.estadoJuego.dificultad === 'dificil'
    && progresivo.dificultadesPrueba.every(function (d) {
    return !d.disabled;
}), 'Volver a modalidad individual');
var sinCatalogo = entorno('index.html');

sinCatalogo.prepararPartida('Ana', 'facil', false, true);
ganarNivel(sinCatalogo, 0);
sinCatalogo.discos.length = 8;
sinCatalogo.continuarRecorrido();
comprobar(sinCatalogo.recorrido.indice === 0 && sinCatalogo.estadoJuego.partidaFinalizada
    && !!sinCatalogo.el['aviso-almacenamiento'].textContent && sinCatalogo.obtenerRanking().length === 0,
    'Catálogo insuficiente en siguiente nivel no rompe recorrido ni guarda');
/* Tema y audio: persistencia, errores y sonidos de cada acción. */
/* Preferencias: persistencia entre páginas y recuperación ante errores de almacenamiento. */
var preferenciasPrueba = entorno('index.html');

preferenciasPrueba.click('boton-tema');
comprobar(preferenciasPrueba.document.body.classList.contains('tema-claro')
    && JSON.parse(preferenciasPrueba.localStorage.getItem(preferenciasPrueba.CLAVE_PREFERENCIAS)).tema === 'claro',
    'Tema claro aplicado y guardado');
var preferenciasContacto = entorno('pages/contacto.html');

preferenciasContacto.localStorage.setItem(preferenciasContacto.CLAVE_PREFERENCIAS,
    preferenciasPrueba.localStorage.getItem(preferenciasPrueba.CLAVE_PREFERENCIAS));
preferenciasContacto.cargarPreferencias();
comprobar(preferenciasContacto.document.body.classList.contains('tema-claro'),
    'Contacto recupera preferencia compartida');
preferenciasPrueba.click('boton-tema');
comprobar(!preferenciasPrueba.document.body.classList.contains('tema-claro'), 'Regresar a tema oscuro');
preferenciasPrueba.localStorage.setItem = function () {
    throw new Error('SecurityError');
};
preferenciasPrueba.click('boton-tema');
comprobar(preferenciasPrueba.document.body.classList.contains('tema-claro')
    && !!preferenciasPrueba.el['aviso-preferencias'].textContent, 'Fallo de almacenamiento no impide cambiar tema');
preferenciasPrueba.localStorage.getItem = function () {
    return '{mal';
};
preferenciasPrueba.cargarPreferencias();
comprobar(!!preferenciasPrueba.el['aviso-preferencias'].textContent,
    'Preferencias corruptas no interrumpen aplicación');
/* Audio simulado: verifica los eventos de reproducción y silencio, no los parlantes físicos. */
var audiosReproducidos = [];
var pausasAudio = 0;
var sonido = entorno('index.html');

sonido.rutaSonidos = 'assets/audio/';
sonido.window.Audio = function (ruta) {
    this.play = function () {
        audiosReproducidos.push(ruta);
    };
    this.pause = function () {
        pausasAudio++;
    };
};
sonido.reproducirSonido('seleccion');
comprobar(audiosReproducidos.length === 0, 'Audio desactivado inicialmente');
sonido.click('boton-sonido');
sonido.iniciar('facil');
var primeraSonora = sonido.el.tablero.children[0];
var otraSonora = sonido.el.tablero.children.filter(function (c) {
    return c.dataset.id !== primeraSonora.dataset.id;
})[0];
primeraSonora.emitir('click');
otraSonora.emitir('click');
comprobar(primeraSonora.classList.contains('incorrecta')
    && primeraSonora.getAttribute('aria-label').indexOf('Sin pareja:') === 0,
    'Error identificado visualmente y para lectores');
sonido.avanzar(1000);
comprobar(!primeraSonora.classList.contains('incorrecta')
    && primeraSonora.getAttribute('aria-pressed') === 'false', 'Estado de error se limpia');
ganarNivel(sonido, 0);
['seleccion', 'acierto', 'error', 'victoria'].forEach(function (tipo) {
    comprobar(audiosReproducidos.indexOf('assets/audio/' + tipo + '.wav') !== -1,
        'Sonido real invocado por acción: ' + tipo);
});
comprobar(primeraSonora.getAttribute('aria-disabled') === 'true'
    && primeraSonora.getAttribute('aria-label').indexOf('Par encontrado:') === 0, 'Pareja encontrada accesible');
sonido.click('boton-sonido');
var antesSilencio = audiosReproducidos.length;

sonido.reproducirSonido('victoria');
comprobar(audiosReproducidos.length === antesSilencio && pausasAudio === 4
    && !JSON.parse(sonido.localStorage.getItem(sonido.CLAVE_PREFERENCIAS)).sonido,
    'Silenciar detiene sonidos y persiste preferencia');
sonido.window.Audio = function () {
    throw new Error('Audio no disponible');
};
sonido.sonidos = {};
sonido.click('boton-sonido');
comprobar(!sonido.preferencias.sonido && !!sonido.el['aviso-preferencias'].textContent,
    'Audio no disponible no bloquea el juego');
console.log('OK: ' + verificaciones
    + ' verificaciones. DOM y reloj simulados; no reemplaza la revisión visual en navegador.');
