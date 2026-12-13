# Memotest Discografía Redonda

Proyecto de examen final de Desarrollo y Arquitecturas Web 2026. Juego de memoria con portadas de Los Redondos y proyectos vinculados a su discografía, con una estética roja y negra inspirada en *Oktubre*.

## Cómo se juega

1. Ingresá un nombre de jugador de al menos tres caracteres y elegí una dificultad.
2. Las cartas aparecen boca abajo y se pueden seleccionar desde el inicio.
3. Elegí dos cartas. Cada segunda selección válida cuenta como un intento.
4. Si coinciden, quedan descubiertas. Si no coinciden, se registra un error y se ocultan después de un segundo; durante esa espera se bloquea el tablero.
5. Encontrá todos los pares para finalizar y guardar el resultado en el ranking local.

El temporizador empieza al seleccionar la primera carta. La duración final se calcula desde ese instante, incluso si un callback del intervalo se demora. Los modales no pausan el tiempo de una partida iniciada.

| Dificultad | Pares | Cartas | Penalización base por error |
| --- | ---: | ---: | ---: |
| Fácil | 8 | 16 | 10 puntos |
| Medio | 10 | 20 | 20 puntos |
| Difícil | 18 | 36 | 30 puntos |

## Puntaje avanzado

El puntaje empieza en cero y se calcula por nivel:

- Pareja correcta: **+100**.
- Racha de aciertos: desde el segundo par consecutivo se agregan **20, 40, 60, 80 y hasta 100 puntos extra por par**. Un error reinicia la racha.
- Errores consecutivos: penalización del nivel (**10 / 20 / 30**) multiplicada por **1, 2 o 3**, con tope en ×3. Un acierto reinicia esta racha. Cada descuento respeta el mínimo de cero, sin generar deuda.
- Completar el nivel: **+300**.
- Rapidez: **máximo(0, pares × 10 − segundos completos)**.
- Precisión: **máximo(0, 200 − (intentos − pares) × 20)**.

La interfaz explica la fórmula y, al finalizar, muestra pares, bonus de rachas, penalizaciones efectivamente descontadas y bonos finales. No se descuentan puntos por tiempo: una duración mayor reduce el bonus de rapidez hasta cero.

Ejemplo fácil con ocho aciertos consecutivos en 30 segundos: 800 por pares + 500 por rachas + 300 por completar + 50 por rapidez + 200 por precisión = **1850 puntos**. Los récords anteriores se conservan y aparecen como «Puntaje clásico»; los nuevos, como «Puntaje avanzado».

## Modo progresivo

Activá «Recorrido progresivo» antes de comenzar. Jugarás **Fácil → Medio → Difícil**, con un resumen y un botón para continuar entre niveles, sin recargar. El encabezado muestra el puntaje acumulado; intentos, errores, tiempo y rachas se reinician al comenzar cada nivel.

Reiniciar repite el nivel actual, descartando sus puntos e intentos, y conserva los niveles ya completados. Abandonar descarta el recorrido incompleto. «Nuevo recorrido» empieza otra vez en fácil. Los descansos entre niveles no suman tiempo.

El ranking guarda **un único resultado cuando terminás los tres niveles**, con puntos, tiempo, intentos y errores acumulados, identificado como «Recorrido completo» y con nivel final difícil. Las partidas individuales se siguen guardando al completar su tablero. Los resultados de ambas modalidades se identifican en la lista; los criterios de ordenamiento se mantienen.

## Tema, sonidos y accesibilidad

Los controles superiores permiten alternar tema claro/oscuro y activar/desactivar sonido. Las preferencias se guardan en localStorage y se comparten entre el juego y Contacto. Si no se pueden guardar, se aplican durante la sesión y se informa el problema. El tema inicial es oscuro y el sonido comienza desactivado.

Hay sonidos originales para selección, acierto, error y victoria. No se usa ninguna grabación externa. Los WAV se generaron mediante síntesis y se ofrecen bajo CC0-1.0; ver [descripción de los sonidos](assets/audio/README.md). Un fallo de reproducción no interrumpe el juego.

Las cartas correctas muestran ✓ y las incorrectas × con contorno discontinuo, además del giro y color. Se anuncian los estados mediante texto y etiquetas accesibles; los nombres de cartas ocultas no se exponen a lectores de pantalla. Los botones funcionan con teclado, el foco es visible y permanece dentro del modal abierto. Se respeta la preferencia de movimiento reducido.

## Funcionalidades

- Tablero generado dinámicamente, selección aleatoria de discos y mezcla Fisher–Yates.
- Validación del catálogo antes de iniciar o reiniciar: cantidad suficiente, identificadores e imágenes únicos. Cada disco seleccionado genera exactamente dos cartas. Un catálogo inválido muestra un error y vuelve al inicio.
- Giro 3D y bloqueo mientras se resuelve una pareja incorrecta.
- Tiempo, puntaje, intentos, errores y pares encontrados visibles.
- Reinicio y abandono mediante modales propios, sin recargar la página y cancelando las esperas anteriores.
- Resultado final y nueva partida con el mismo nombre y dificultad.
- Ranking en localStorage: guarda solo partidas terminadas, sin duplicar resultados. Se puede ordenar por puntaje descendente, fecha más reciente, menor duración o nivel de difícil a fácil. Borrado con confirmación y avisos si el almacenamiento falla.
- Contacto con validación JavaScript y errores junto a los campos. El nombre admite letras españolas y números, sin espacios internos ni símbolos; se recortan espacios exteriores. El mensaje debe superar cinco caracteres después del recorte.
- Contacto prepara un enlace mailto dirigido a pedromarcelo.cabral@alumnos.uai.edu.ar, con asunto y cuerpo codificados. Incluye el nombre, el email de contacto y el mensaje. Intenta abrir el cliente de correo; el visitante confirma el envío desde esa aplicación.
- Diseño con Flexbox, adaptación responsive, temas claro/oscuro y preferencia de movimiento reducido.

## Tecnologías

HTML5, CSS3 y JavaScript ES5 con modo estricto. Sin frameworks ni dependencias externas de ejecución. Eventos registrados con addEventListener. La suite local utiliza únicamente módulos incluidos en Node.js; Node no es necesario para jugar.

## Estructura

```text
.
├── index.html
├── pages/
│   └── contacto.html
├── css/
│   ├── normalizar.css
│   ├── estilos.css
│   ├── juego.css
│   ├── modal.css
│   ├── adaptable.css
│   └── preferencias.css
├── js/
│   ├── validaciones.js
│   ├── interfaz.js
│   ├── juego.js
│   ├── tablero.js
│   ├── almacenamiento.js
│   ├── ranking.js
│   ├── principal.js
│   ├── contacto.js
│   ├── progresivo.js
│   ├── puntaje.js
│   ├── preferencias.js
│   └── accesibilidad.js
├── assets/
│   ├── images/
│   │   ├── logo/
│   │   └── portadas/
│   └── audio/
├── tests/
│   └── verificar.js
├── .gitignore
└── README.md
```

## Guía para leer y defender el código

El código propio usa nombres en español: variables y funciones en **camelCase**, constantes de almacenamiento en **MAYÚSCULAS_CON_GUIONES** y archivos, clases e identificadores en **kebab-case**. Se conservan las carpetas técnicas convencionales `js`, `css`, `assets`, `pages` y `tests`, los nombres de las API del navegador y las claves ya guardadas en localStorage para no perder preferencias ni resultados anteriores.

Para estudiar el proyecto, seguí este orden:

1. **`index.html`**: contiene las pantallas, los formularios y los modales. Los scripts se cargan al final, cuando los elementos ya existen. El tablero vacío se completa desde JavaScript.
2. **`js/validaciones.js` e `interfaz.js`**: comprueban datos y muestran la pantalla correspondiente. Validar no significa iniciar una partida; esa decisión corresponde al controlador.
3. **`js/principal.js`**: conecta los botones y el formulario con funciones con nombre. Primero declara referencias y funciones; al final registra los eventos una sola vez.
4. **`js/juego.js`**: contiene la configuración, el catálogo, el estado y el ciclo de la partida. `prepararPartida` valida y mezcla; `iniciarEstadoPartida` reinicia los contadores; `finalizarPartida` calcula el resultado una sola vez.
5. **`js/tablero.js`**: crea las cartas y procesa un turno. `seleccionarCarta` descarta clics inválidos; la segunda carta aumenta los intentos; `comprobarPareja` decide entre acierto y error. Durante un error se bloquea el tablero hasta ocultar las dos cartas.
6. **`js/puntaje.js` y `progresivo.js`**: separan las fórmulas de los acumulados del recorrido. El estado del nivel se reinicia al avanzar, pero los totales de los niveles completados se conservan.
7. **`js/almacenamiento.js` y `ranking.js`**: separan el acceso a localStorage de la presentación del historial. Los errores de almacenamiento se informan sin detener el juego.
8. **`js/preferencias.js`, `accesibilidad.js` y `contacto.js`**: resuelven tema y sonido, foco de los modales y formulario de contacto, respectivamente.

Ejemplo de recorrido de una acción: clic en carta → `seleccionarCarta` → `comprobarPareja` → `parejaCorrecta` → `registrarParEncontrado` → `actualizarEstadisticas` → `comprobarVictoria`. Si se encontró el último par, se ejecuta `finalizarPartida`.

Las funciones auxiliares se declaran antes de las que las utilizan dentro de cada archivo, cuando no existe una dependencia circular. Las funciones internas con nombre conservan el **ámbito** de su función exterior: por ejemplo, el cierre demorado de una pareja recuerda cuáles eran sus dos cartas. Los archivos se comunican mediante funciones globales porque el enunciado pide ES5 sin módulos; todos se cargan antes de que el usuario pueda jugar.

En CSS, `normalizar.css` unifica la base, `estilos.css` define la presentación general, `juego.css` el tablero y el giro, `modal.css` los diálogos, `adaptable.css` los tamaños de pantalla y `preferencias.css` los temas y estados accesibles. Las propiedades se agrupan por distribución, posición, Flexbox, dimensiones, fondos, texto y animaciones. Se conserva el orden de selectores que necesitan sobreescribir reglas anteriores; las media queries quedan al final. Los colores sólidos usan hexadecimal y las transparencias usan RGBA con ese propósito específico.

Los comentarios explican decisiones y precauciones, no cada instrucción obvia. Para comprobar lo estudiado, ejecutá `node tests/verificar.js`: usa un DOM y un reloj simulados para reproducir errores, reinicios, tiempos demorados y partidas completas de forma controlada.

## Ejecución local

1. Cloná o descargá el repositorio conservando su estructura de carpetas.
2. Serví la carpeta raíz mediante un servidor HTTP estático. Si tenés Python instalado, ejecutá desde esa carpeta:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

3. Abrí http://127.0.0.1:8000/ en el navegador. También podés usar un servidor estático de tu editor.

No se requieren instalación de paquetes, compilación ni backend. Abrir index.html directamente puede depender de las políticas del navegador para localStorage; se recomienda HTTP. El ranking pertenece al navegador y al origen utilizado, no se sincroniza entre equipos y puede desaparecer al borrar datos de navegación. Para Contacto se necesita una aplicación configurada para enlaces mailto.

## Pruebas

Con Node.js instalado, desde la raíz:

```sh
node tests/verificar.js
```

La suite verifica comportamiento con DOM, reloj y almacenamiento simulados: las tres dificultades, parejas, mezcla, bloqueos, puntaje, estadísticas, reinicio, persistencia y orden visible del ranking, duración final con intervalo demorado, contacto, catálogo insuficiente o duplicado, recorrido completo y abandono, puntaje avanzado, preferencias y reproducción de sonidos. El conteo incluye comprobaciones repetidas de IDs y scripts al crear cada entorno; no representa esa misma cantidad de escenarios independientes.

Estas pruebas no sustituyen una revisión visual ni demuestran que el sistema operativo abrió el cliente de correo.

## Repositorio y publicación

Repositorio: [CabralPedro1/cabral_pedro_daw_examen_final](https://github.com/CabralPedro1/cabral_pedro_daw_examen_final).

Versión publicada: [Jugar en GitHub Pages](https://cabralpedro1.github.io/cabral_pedro_daw_examen_final/).

## Autoría

Identificador de autor verificado en el historial Git: **CabralPedro2AN**. El repositorio indicado pertenece a **CabralPedro1**. No se consignan nombres completos ni datos de contacto sin verificar.

## Dimensionamiento y comprobaciones

El tablero utiliza Flexbox y el atributo data-columnas para distribuir cuatro, cinco o seis cartas por fila. El padding porcentual del contenido mantiene las cartas cuadradas sin estilos inline ni CSSOM dinámico. Las transformaciones de giro y la alineación de las caras se conservan.

En escritorio, el ancho también se limita según el alto de la ventana, reservando 24rem para encabezado, controles y pie. Esta reserva reemplaza la medición JavaScript anterior; no es una medición del contenido. Con zoom elevado, textos más altos o ventanas muy bajas puede ser necesario desplazarse verticalmente para mantener cartas utilizables. En tablet y móvil se prioriza el ancho disponible y se permite desplazamiento vertical.

Se comprobaron las tres dificultades en navegador a 1366×768, 1024×600, 768×1024 y 360×640. La suite también verifica el inicio boca abajo y rechaza escrituras de estilos inline en el DOM simulado.

Queda pendiente comprobar la apertura del cliente de correo predeterminado en el equipo de entrega. Los cambios locales requieren publicarse para que la versión de GitHub Pages los incluya.
