# Estrategia de validación y pruebas

Faro se verifica de forma automatizada en cinco capas independientes mediante `npm run check`.

## 1. Integridad del catálogo y aislamiento multi-oposición
* [`test/arquitectura.test.mjs`](../test/arquitectura.test.mjs): comprueba que el núcleo (`src/`) no contiene referencias ni dependencias de TAI (`TAI`, `INAP`, `IPS`, `1188`, `paquetes/`, `.routes`, `.papers`, etc.), que el núcleo opera con temas alfanuméricos arbitrarios, preguntas de 2 a 9 alternativas y paquetes sin examen ni contrastes, y que `scripts/catalogo.mjs` rechaza identificadores inválidos, rutas relativas, enlaces no HTTPS o contrastes inconsistentes.
* [`test/montaje.mjs`](../test/montaje.mjs): compila y abre en Microsoft Edge un documento sintético con dos programas ficticios sin código TAI para verificar selector de programa, aislamiento de `localStorage`, teclas `1–6` y reanudación de sesiones.

## 2. Rigor del contenido, cálculos y claves oficiales (paquete TAI)
* [`test/contenido.test.mjs`](../test/contenido.test.mjs): valida los 34 temas oficiales, 932 actividades propias (20 test + 3 tarjetas por tema y 6 supuestos de 25 preguntas con mezcla de bloque II), 16 duelos de contraste, referencias HTTPS válidas, ausencia de enunciados duplicados, opciones canónicas IPv4 y coherencia de las 7 plantillas INAP y permutaciones A/B.
* [`test/comentarios.test.mjs`](../test/comentarios.test.mjs): verifica las 663 explicaciones didácticas sobre las posiciones válidas de las 5 convocatorias base (2021–2025), excluyendo anuladas y comprobando cálculos concretos y avisos de vigencia.
* [`test/casos-sql.test.mjs`](../test/casos-sql.test.mjs) y [`test/casos-sistemas.test.mjs`](../test/casos-sistemas.test.mjs): recalculan programáticamente las consultas, subredes VLSM, capacidades RAID, ventanas de copia y métricas de los 6 supuestos prácticos.
* [`test/generador.test.mjs`](../test/generador.test.mjs): comprueba 15.000 variantes generadas (2.500 por cada una de las 6 familias del laboratorio de cálculo) recalculando la solución desde el enunciado.

## 3. Motor de memoria, agenda, corrección y respaldos
* [`test/motor.test.mjs`](../test/motor.test.mjs): días locales con cambio horario, secuencia de espaciado, freno ante fallos acumulados, separación azar vs recuerdo, diagnóstico equilibrado, protección de material reservado (`hold`), penalización `-1/3`, reservas anuladas y simulacros completos.
* [`test/agenda.test.mjs`](../test/agenda.test.mjs), [`test/archivo.test.mjs`](../test/archivo.test.mjs), [`test/balance.test.mjs`](../test/balance.test.mjs) y [`test/vigencia.test.mjs`](../test/vigencia.test.mjs): planificación semanal, desglose de puntos/tiempos por tema, recuperación a ciegas de fallos del INAP y exclusión automática de claves históricas obsoletas.
* [`test/respaldo.test.mjs`](../test/respaldo.test.mjs) y [`test/servidor.test.mjs`](../test/servidor.test.mjs): validación estricta de copias JSON (protección contra estados corruptos y prototype pollution), pruebas del comprobador de fuentes (`revisar.mjs`) y seguridad del servidor local de solo lectura (`servir.mjs`).

## 4. Pruebas reales en navegador (Edge) y compatibilidad entre versiones
* [`test/pantallas.mjs`](../test/pantallas.mjs): ejecuta 11 escenarios completos tanto a 1366 px (escritorio) como a 360 px (móvil), cubriendo diagnóstico, notas, tarjetas, XML, modo oscuro, simulacro con reloj y cambio de ruta, entrega por tiempo agotado, colisión de dos pestañas, exámenes INAP (incluyendo verificación estricta de 4 botones `A`–`D` y visor PDF por SHA-256), avisos de vigencia, agenda, reintento histórico, laboratorio de cálculo y duelos de contraste.
* [`test/actualizacion.mjs`](../test/actualizacion.mjs): crea una sesión, notas y un simulacro abierto en una compilación anterior (`FARO_PREVIOUS`) y verifica que la versión actual restaura y abre esos datos exactamente sin pérdida.

## 5. Accesibilidad automática (WCAG 2.0 / 2.1 / 2.2 A y AA)
* [`test/accesibilidad.mjs`](../test/accesibilidad.mjs): audita con `@axe-core/playwright` las pantallas principales, diálogos, simulacros, duelos de contraste, laboratorio, revisión INAP y tema oscuro a 1366 px y 360 px, exigiendo **0 hallazgos**. Esta verificación automática complementa —sin sustituir— las revisiones manuales de accesibilidad.
