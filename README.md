# Faro · Plataforma de preparación de oposiciones

**[Abrir Faro](https://tallulah88.github.io/faro/)** · [Descargar para Windows](https://github.com/Tallulah88/faro/releases/latest) · [Código QR para Android](https://tallulah88.github.io/faro/Faro-QR.png)

**Versión 1.5.0 · 15 de diciembre de 2026.** [Guía de inicio](paquetes/tai-1188-li-2026/Empezar.txt) · [Revisión de la versión 1.1](docs/revision-1.1.md).

Desde **Mi oposición** puedes consultar el programa activo. Las 34 guías de TAI incluyen un caso «Cambia una condición». Intenta resolverlo antes de desplegar la explicación. Si te atascas, hay una pista distinta para cada caso. Fija una guía para volver desde Hoy, pulsa **P** para pausar la práctica o juega al **Reto de 5**. Para cumplir la meta, acierta al menos cuatro preguntas sin marcar esos aciertos como respuestas al azar. Los simulacros mantienen el reloj en marcha.

En **Hoy**, cuando no hay una sesión o examen abierto, el **Caso del día** propone una decisión con dos alternativas. Los 34 casos de las guías se alternan por bloques. Tienes una pista opcional, una explicación y un enlace a la fuente. La elección se conserva para consultarla ese día y no puntúa.

**Ctrl+K** busca también en los enunciados de esos casos. Al buscar en las guías puedes saltar al apartado donde aparece la coincidencia. El enlace **Temario** de la guía recupera los filtros que usaste al abrirla.

Entra en **Modo foco** para leer cada apartado por separado con letra normal o ampliada. En una guía fijada se recuerda el apartado de lectura hasta que la terminas. Activa **Lectura activa** antes de entrar para empezar directamente con el texto oculto. Tras la práctica, **Segunda vuelta** recupera los fallos y aciertos al azar. Puedes repetir solo los que quieras sin alterar los resultados ni las fechas de repaso.

Faro guarda el progreso en el navegador. El archivo de estudio funciona sin cuenta y sin conexión. Empieza por el diagnóstico y consulta la propuesta de **Hoy**. La agenda puede reservar unos minutos para recordar datos sin pistas o distinguir conceptos parecidos. Las guías y el cuaderno permiten explicar y revisar tus errores.

El núcleo de `src/` gestiona perfiles, agenda, memoria, buscador, práctica, copias y progreso. Cada paquete aporta contenidos, fuentes, reglas de planificación y evaluación, y vistas propias.

La edición actual incorpora como primer y único programa **Técnicos Auxiliares de Informática de la Administración del Estado (TAI · ingreso libre 2026, código 1188, INAP)** en [`paquetes/tai-1188-li-2026/`](paquetes/tai-1188-li-2026/).

## Qué incluye esta distribución (TAI 2026)

* **34 guías didácticas** estructuradas por bloques del Anexo V (`BOE-A-2026-24839`) con modo **Lectura activa (3R)** para recitar cada apartado antes de desplegarlo, tabla desplegable **Datos clave del tema** (que se expande al imprimir en PDF) y enlaces directos a textos oficiales consolidados y documentación técnica.
* **1.218 actividades didácticas propias**: **748 preguntas tipo test** (**22 por tema**, con 3 reservadas por tema para simulacros inéditos), 170 tarjetas de recuerdo libre (5 por tema) y **12 supuestos prácticos completos (300 preguntas, 6 por ruta**, combinando el bloque II con III o IV).
* **38 duelos de contraste (152 casos discriminativos)** cubriendo el **100 % de los 34 temas oficiales** de los cuatro bloques, con filtro en vivo, modo entrenamiento y modo reflejos cronometrado.
* **100 retos de Memoria exacta · Reto del día** cubriendo el **100 % de los 34 temas oficiales** en 4 categorías (plazos y umbrales, puertos y HTTP, comandos y SQL, siglas y estándares) con **repaso espaciado individual por ítem**, prioridad automática de pendientes y tabla de estado en cada guía.
* **Laboratorio de cálculo paramétrico** con **10 familias verificadas** (subredes IPv4, bits y capacidad, discos y copias, redes y transmisión, CPU y memoria virtual, SQL y agregación, evaluación de IA, criptografía y algoritmos, web/codificación/multimedia, trazas Python y reto combinado — 25.000 muestras recalculadas, con posibles repeticiones) y modo contrarreloj opcional.
* **Simulacros con descarte de opciones, filtro rápido en hoja de respuestas (`Todas` / `Blancos` / `Dudas`), ritmo orientativo, informe imprimible, refuerzo directo por tema fallado, analizador de estrategia de riesgo, simulador de nota transformada 2026 y gráfico de evolución**: precisión sobre contestadas, umbral de equilibrio (−1/3 → 25 %), coste de penalización, saldo neto en preguntas señaladas con duda (`M`), interpolación lineal ilustrativa entre los extremos del anexo V (`25–50` por parte), gráfico SVG de evolución frente a tus metas personales y navegación completa por teclado.
* **Archivo histórico del INAP y mapa de frecuencia por tema (2021–2025)**: 7 cuadernillos / 5 exámenes base, hoja de respuestas, corrección exacta con anulaciones y reservas, visor local verificado por SHA-256 sin redistribuir enunciados, **663 explicaciones didácticas independientes**, tabla de frecuencia histórica por tema cruzada con tu dominio actual y señalización de novedades 2026.
* **Comprobador de vigencia de 50 fuentes públicas** desde Windows sin enviar ningún dato de estudio.

## Uso rápido

### Android y acceso web

Abre [Faro](https://tallulah88.github.io/faro/) en Chrome. Para instalarlo usa el menú ⋮ y elige «Instalar» o «Añadir a pantalla de inicio». La primera visita necesita conexión. Comprueba en **Mi plan** que el navegador ha guardado la aplicación antes de desconectarte.

Para compartir Faro, elige **Mi plan → Compartir Faro**. El enlace y el QR solo contienen la dirección pública. [La distribución pública](https://github.com/Tallulah88/faro/releases/latest) enlaza los originales del INAP, que se descargan por separado. El acceso web y el archivo local mantienen almacenamientos distintos. Exporta el progreso para cambiar de dispositivo.

### Pasar el progreso de un dispositivo a otro

En **Mi plan → Datos y copias**, descarga una copia. Si hay varios perfiles, puedes descargar solo el tuyo. En el otro dispositivo selecciona **Importar copia**, elige el perfil y pulsa **Añadir como perfil nuevo**. Tus perfiles anteriores siguen disponibles. En móvil también puedes acceder desde **Más**. Para recuperar un dispositivo completo existe la opción separada **Restaurar todos y sustituir los actuales**. Cada perfil mantiene su propio historial y no hay sincronización automática. No compartas el archivo de progreso.

### Windows (sin instalación)
Si ya usabas otra versión, descarga primero una copia de tu progreso en **Mi plan**. Al cambiar de archivo o de ubicación, el navegador puede separar los datos y tendrás que restaurar la copia.

1. Abre `Faro.html` en Microsoft Edge o Chrome.
2. Completa el diagnóstico inicial desde **Hoy**.
3. Configura tus días y minutos en **Mi plan**. Descarga una copia JSON antes de mover el archivo o cambiar de dispositivo. Un archivo vinculado requiere pulsar **Actualizar** en la misma pestaña.
4. Si compilas desde el repositorio, `npm run originales` añade los PDF públicos a `dist/Originales INAP`. Comprueba sus huellas y prepara el índice local. Los PDF se conservan fuera de Git.

### Windows y Android con origen estable (opcional)
Si quieres un origen HTTP local estable (evitando que mover el HTML o abrirlo desde una vista previa de Android aísle `localStorage`), ejecuta `Abrir Faro en servidor local.cmd` (requiere Node.js). Para acceder desde Android en una Wi-Fi privada de confianza (HTTP sin cifrar), ejecútalo con `--lan`:

```powershell
node soporte/servir.mjs "Faro.html" --lan
```

El servidor es estrictamente de solo lectura y solo sirve el HTML compilado, el manifiesto web y el icono. Tus respuestas siguen almacenándose en el navegador de cada dispositivo y se trasladan mediante copias JSON.

### Comprobar vigencia de fuentes (Windows)
Ejecuta `Comprobar fuentes.cmd` (requiere conexión a Internet, Node.js y `curl`) e importa el archivo `Faro-revision.json` resultante en **Fuentes → Importar revisión**.

## Desarrollo y verificación

La rama [main](https://github.com/Tallulah88/faro/tree/main) contiene el código fuente, las pruebas y el historial de desarrollo. [gh-pages](https://github.com/Tallulah88/faro/tree/gh-pages) sirve la aplicación web. La etiqueta [v1.4.1](https://github.com/Tallulah88/faro/releases/tag/v1.4.1) conserva la primera distribución pública. Su código fuente se puede consultar en [fuentes/v1.4.1](https://github.com/Tallulah88/faro/tree/fuentes/v1.4.1). Las versiones anteriores conservan sus etiquetas originales.

Con Edge instalado, `npm run build:web` genera el sitio estático en `web-dist/`, el QR de la dirección `homepage` y el icono para Windows. `npm run test:web` prueba la instalación del trabajador web, el enlace y la recuperación de una sesión sin red. Con `FARO_PUBLIC=1` compara también la web publicada con la compilación local.

Para publicar, sincroniza los archivos de la edición web en `gh-pages`, mantén `.nojekyll` y usa las descargas de GitHub para el HTML portátil y el ZIP. Excluye perfiles, informes de usuario y PDF locales. El trabajador guarda solo los recursos estáticos de Faro y utiliza una caché distinta por ruta y compilación. Para activar una actualización cierra las pestañas de Faro y vuelve a entrar con conexión.

Requisitos: Node.js `>= 22.13` y Microsoft Edge (para pruebas visuales y de accesibilidad).

```powershell
npm install
npm run build       # Compila dist/Faro.html, monitor de fuentes y servidor local
npm run check:pack  # Valida la estructura, fuentes y cobertura de cada paquete instalado
npm test            # Ejecuta todas las pruebas unitarias y de contenido
npm run test:ui     # Ejecuta pruebas de interfaz, núcleo aislado y migración en Edge
npm run test:a11y   # Audita accesibilidad automática WCAG A y AA con axe-core
npm run check       # Ejecuta build + test + test:ui + test:a11y
```

Variables opcionales para pruebas ampliadas:
* `FARO_PDF`: ruta local a un cuestionario oficial del INAP (p. ej. `23qA.pdf`) para verificar el visor paralelo por SHA-256.
* `FARO_PREVIOUS`: ruta a una compilación anterior de `Faro.html` para verificar compatibilidad de copias y `localStorage`.
* `FARO_RECENT`, `FARO_LAST`, `FARO_120`, `FARO_130`, `FARO_140` y `FARO_141` permiten contrastar otras seis compilaciones anteriores. `FARO_HTML` selecciona el archivo ya entregado para las pruebas de interfaz.
* `FARO_SNAP=1`: guarda capturas de escritorio (1366 px) y móvil (360 px) en `test-results/`.

## Documentación técnica y pedagógica

* [Arquitectura y contrato de paquetes](docs/arquitectura.md)
* [Método pedagógico y evidencia científica](docs/metodo.md)
* [Análisis oficial de la convocatoria TAI 2026](docs/convocatoria.md)
* [Estrategia de validación y pruebas](docs/validacion.md)
