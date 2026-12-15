# Arquitectura de Faro

Faro compila una plataforma de estudio y los programas autorizados en un HTML autónomo. La distribución actual incluye únicamente [TAI, ingreso libre 2026](../paquetes/tai-1188-li-2026/). La entrada común es `Faro.html`. Cada paquete conserva su identificador de almacenamiento. Antes de cambiar de ruta conviene descargar una copia y restaurarla si el navegador separa los archivos. Los pesos de refuerzo y la prioridad tras los fallos de examen se delegan a `boost`, `reinforce` y `afterStudy`. El selector solo muestra los paquetes instalados.

## Responsabilidades

| Capa | Responsabilidad |
|---|---|
| [Catálogo](../paquetes/indice.json) | Identificadores permitidos, programa inicial y nombre del archivo. |
| [Compilación](../scripts/build.mjs) | Valida el índice y los datos, crea un grafo de módulos ES, integra tipografías, créditos e iconos y calcula el hash de la política de seguridad. |
| [Plataforma](../src/plataforma.mjs) | Selección, contexto por documento, interfaz compartida, activación de un programa y arranque de eventos. |
| [Motor](../src/motor.mjs) | Memoria por actividad (con ajuste por fallos previos), confianza, prioridades, tiempos, mapa de dominio, hitos reales, composición de sesiones y agenda de siete días. |
| [Casos del día](../src/aplicaciones.mjs) | Cada paquete puede proporcionar `applications` por identificador de tema con `t`, `src`, `prompt`, `hint`, `answer` y `options`. La primera opción es la clave y el módulo baraja las alternativas al mostrarlas. La rotación usa los bloques y el orden del programa. |
| [Contrastes](../src/contrastes.mjs) | Duelos rápidos de discriminación entre conceptos confundibles con modo entrenamiento, filtro en vivo y modo reflejos, activados automáticamente si el paquete declara `contrasts`. |
| [Memoria exacta](../src/rapido.mjs) | Recuperación sin opciones con repaso espaciado por ítem (`p.drills.items`), reto diario determinista, práctica por categoría/tema/pendientes y tabla desplegable de datos clave con estado en cada guía, activado automáticamente si el paquete declara `drills`. |
| [Buscador](../src/buscador.mjs) | Búsqueda instantánea transversal (`Ctrl+K`) con navegación por teclado (`↑`/`↓`/`Intro`) sobre guías, duelos de contraste, memoria exacta, notas personales, tarjetas propias, referencias oficiales y el gancho extensible `hooks.searchExtra`, bloqueada durante un examen activo. |
| [Persistencia](../src/respaldo.mjs) | Estructura común, identidades, validación de respuestas, respaldo en archivo local (File System Access API con fallback JSON), importación/exportación TSV de tarjetas propias y delegación de las comprobaciones particulares. |
| [Servidor local](../scripts/servir.mjs) | Utilidad opcional de solo lectura para servir el HTML compilado con origen estable y manifiesto web en Windows y en red Wi-Fi local para Android. |
| [Contenido TAI](../paquetes/tai-1188-li-2026/datos/) | Convocatoria, normativa, lecturas, guías, casos, banco de actividades, exámenes históricos y referencias del comprobador. |
| [Reglas TAI](../paquetes/tai-1188-li-2026/reglas.mjs) | Refuerzo del bloque común y de la ruta elegida, sesiones de supuestos, requisitos para el simulacro y ajustes específicos. |
| [Examen TAI](../paquetes/tai-1188-li-2026/examen.mjs) | Construcción, elección de parte práctica, reservas, anulaciones, penalización, hoja de resultados, equivalencias históricas y errores oficiales. |
| [Interfaz TAI](../paquetes/tai-1188-li-2026/interfaz.mjs) | Simulacros, lector, revisión histórica, laboratorio, fuentes, detalles de la convocatoria y contribuciones a las pantallas comunes. |

Las vistas comunes reciben datos normalizados. La etiqueta, la posición y el bloque de un tema se declaran de forma independiente de su identificador. La convención que convierte `40` en IV.10 reside en el compilador de TAI. El núcleo desconoce las respuestas correctas de las plantillas oficiales y la regla de dos partes.

## Contrato de un paquete

Un paquete es código local de confianza sujeto a revisión. Su desarrollo exige comprobar el programa, preparar materiales, implementar sus reglas y probarlos. Instalarlo requiere recompilar la aplicación. La importación de copias e informes solo admite datos. Ningún JSON de usuario selecciona código ejecutable ni indica direcciones que el comprobador deba descargar.

1. Preparar una carpeta dentro de `paquetes/` y registrar su identificador estable en el índice. La clave debe distinguir convocatorias incompatibles. [La validación](../scripts/catalogo.mjs) rechaza identificadores duplicados, rutas relativas y paquetes ausentes. Los datos se seleccionan por identificador, sin explorar directorios a ciegas.
2. En `compilar.mjs` exportar `compile()`. Su resultado contiene `cfg`, `topics`, `refs` y `bank`, y opcionalmente `contrasts` (pares o grupos de discriminación conceptual) y `drills` (datos exactos por tema y categoría para recuperación sin pistas y tabla de datos clave en guías). El compilador propio puede leer el formato que convenga. La lógica común valida la salida. Los datos del paquete pueden incluir documentos y ejercicios específicos. Una función opcional `monitor(datos)` proporciona los testigos de vigencia. El script opcional `originales.mjs` gestiona los documentos privados consultables por separado.
3. En `reglas.mjs` exportar `rules`. El objeto vacío permite estudiar y guardar sesiones básicas. Las extensiones de la tabla siguiente modifican ese comportamiento.
4. En `interfaz.mjs` exportar `install(ctx)`. La plataforma monta primero la interfaz común. El programa registra sus vistas, acciones, formularios y aportaciones a otras pantallas. Los oyentes generales se activan al final. Las vistas específicas pueden implementar un ejercicio de cualquier formato con su evaluador propio.
5. Añadir pruebas que cubran el temario, los materiales, la puntuación y los casos límite del programa. La comprobación de catálogo en `test/arquitectura.test.mjs` protege la decisión actual de distribuir una única oposición. Hay que actualizarla deliberadamente cuando se autorice otra.

| Extensión opcional de `rules` | Uso |
|---|---|
| `defaults()` | Devuelve estado y preferencias nuevos para cada perfil. |
| `upgrade(profile,changed)` | Permite al paquete marcar las respuestas históricas y en curso afectadas por una edición del banco. |
| `activate(data,profile)` | Inicialización o migración idempotente después de validar la copia. |
| `validate(data,profile,helpers)` | Comprueba estado adicional, historial y exámenes, incluidos los que quedaron sin entregar. |
| `boost(topic,profile)` | Ajusta la prioridad de un tema. |
| `diagnostic(question)` y `grouped(question)` | Determinan qué entra en el diagnóstico y qué ejercicios conviene reservar para sesiones agrupadas. |
| `plan(context)` | Reserva huecos para pruebas completas y casos dentro de la agenda común. Cada valor de `caseDays` aporta `accept(actividad)`, el límite de preguntas `limit` y la fracción del tiempo destinada al repaso previo `reviewShare`. El paquete decide cómo elegir los casos. |
| `weekPlan(data,profile,day)` y `queue(data,profile,options)` | Permiten sustituir la planificación o la selección de actividades si el programa necesita otra estrategia. |

El esquema común incluye bloques ordenados a partir de uno, títulos, códigos de tema estables, referencias HTTPS, fragmentos de guía y un banco de práctica. El mecanismo de respuesta compartido admite tarjetas de recuperación y preguntas de elección única de dos a nueve opciones. El índice interno correcto es cero y la presentación se baraja. La hoja oficial de TAI respeta el orden original. Un formato diferente, como una prueba oral, precisaría su presentación y corrección en el paquete. No se presupone que todo ejercicio pueda adaptarse a una pregunta de test.

El [modo foco](../src/foco.mjs) utiliza los apartados de cada tema y las respuestas de la última sesión. Su autoevaluación es transitoria. Solo la lectura de la guía fijada guarda el título del apartado en `bookmarkPart`. El caso del día conserva la última elección en `dailyCase`. Ambas ayudas dejan intactos el modelo de memoria y las reservas de examen.

Las pantallas de extensión se integran en `ctx.views` y `ctx.navItems`. Las funciones de `ctx.hooks` permiten añadir controles a la práctica y al plan, detalles a las guías, bloques de progreso o reacciones al teclado, el reloj y el renderizado. [La adaptación de TAI](../paquetes/tai-1188-li-2026/vistas/adaptacion.mjs) permite localizar esos puntos. Al pasar texto de usuario a HTML se emplea `ctx.esc`. Los enlaces solo se generan con fuentes incluidas al compilar.

## Perfiles, privacidad y compatibilidad

- Entre programas, la clave `faro.<id>.v1` y el campo `pack` de la copia aíslan el progreso. Dentro de cada programa hay perfiles independientes. No hay contraseñas entre perfiles del mismo navegador.
- La selección se limita a entradas instaladas. Cambiar recarga el documento para liberar temporizadores, eventos y visores. El cambio se bloquea si queda un examen abierto o falla el guardado. El nombre de TAI y su clave anterior permanecen intactos.
- Antes de modificar un identificador de actividad, una plantilla o una respuesta ya publicada, prever cómo conservar el historial y distinguir intentos de versiones anteriores. Mantener el identificador de una pregunta cuyo significado ha cambiado puede falsear el recuerdo diferido.
- La copia incluye datos personales en claro. Los PDF se seleccionan desde el equipo, se cotejan por SHA-256 y permanecen fuera del repositorio. La aplicación no necesita conexión durante el estudio. Las referencias externas y el comprobador opcional sí utilizan Internet.

## Verificación y cómo añadir una nueva oposición

`npm run check:pack` (implementado en [`scripts/verificar-paquete.mjs`](../scripts/verificar-paquete.mjs)) valida uno o todos los paquetes registrados contra `validateContent` e informa de su cobertura (temas, fuentes HTTPS, banco, contrastes y memoria exacta). `npm run check` comprueba además el aislamiento de módulos, la validez de copias, los cálculos, las pantallas y la accesibilidad automática. `test/montaje.mjs` monta la interfaz en Edge con dos paquetes sintéticos efímeros sin código TAI (uno con `contrasts` y `drills`, otro mínimo) para comprobar selector, aislamiento, alternativas variables, lectura activa 3R, duelos, memoria exacta y reanudación de sesiones.

Checklist para incorporar una nueva oposición en el futuro:
1. Crear `paquetes/<id-estable>/` con `compilar.mjs`, `reglas.mjs` e `interfaz.mjs` (y opcionalmente `datos/`).
2. Declarar en `compile()` al menos `cfg`, `topics`, `refs` (solo `https:`) y `bank`; añadir opcionalmente `contrasts` (`{id, t, title, options, src, items:[{prompt, answer, why}]}`) y `drills` (`{id, t, cat, src, prompt, answers:[...], hint, why}`) para activar automáticamente los duelos, el reto diario y las tablas de datos clave por tema.
3. Registrar el `<id-estable>` en `paquetes/indice.json` y actualizar la aserción de catálogo en `test/arquitectura.test.mjs`.
4. Verificar con `npm run check:pack <id-estable>` y `npm run check`.

Los paquetes pueden aportar `Empezar.txt` junto al compilador. La compilación copia la guía del paquete predeterminado. Las actualizaciones del contenido se declaran por versión en `editions`. El núcleo vuelve a programar solo los identificadores afectados. Para TAI, `datos/ediciones.json` contiene las listas acumulativas de preguntas y retos. Mantener el índice correcto y el número de alternativas es necesario para reutilizar las hojas guardadas en esta migración. Un cambio incompatible requiere otra transformación explícita.

La variable `FARO_PREVIOUS` activa una prueba adicional que crea notas, una sesión y un simulacro en una compilación anterior y restaura esos datos en la actual dentro de un navegador aislado. `FARO_RECENT`, `FARO_LAST`, `FARO_120` y `FARO_130` permiten incluir cuatro referencias más. `FARO_PDF` activa la verificación visual con el cuadernillo indicado en el README. Para una revisión editorial se vuelve a contrastar el contenido de las fuentes y las plantillas, además de ejecutar las pruebas.

