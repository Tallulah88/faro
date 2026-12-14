# Faro · Plataforma de preparación de oposiciones

Faro es una plataforma local, privada y autocontenida para preparar oposiciones con rigor documental y métodos de estudio basados en evidencia cognitiva.

El núcleo de Faro (`src/`) es **neutro e independiente de cualquier convocatoria**: gestiona la planificación semanal y la **meta de hoy**, el motor de memoria espaciada adaptativa (con filtros y accesos directos de preguntas inéditas y fallos de hipercorrección), las guías con **Lectura activa (método 3R)** y tabla desplegable de datos clave con estado de dominio por ítem, las sesiones de recuperación activa con descarte visual de opciones, barra de progreso por ítem y microdescansos, los duelos de contraste discriminativo con filtro rápido, el módulo de **Memoria exacta · Reto del día** (recuperación sin opciones con repaso espaciado por ítem, categoría, tema o reto diario), el buscador global instantáneo (`Ctrl+K`) con navegación por teclado (`↑`/`↓`/`Intro`) y extensión por paquete, atajos de teclado (`?`), el cuaderno de errores con búsqueda/filtro por tema, creación/edición/borrado, importación en lote y exportación TSV compatible con Anki, la impresión limpia de guías/informes, el mapa de dominio, el diagnóstico dinámico de calibración metacognitiva, el calendario de actividad de 28 días, el patrón de causas de error, los hitos reales y las copias de seguridad validadas con aviso periódico. Cada oposición se desarrolla como un paquete independiente bajo `paquetes/`.

La edición actual incorpora como primer y único programa **Técnicos Auxiliares de Informática de la Administración del Estado (TAI · ingreso libre 2026, código 1188, INAP)** en [`paquetes/tai-1188-li-2026/`](paquetes/tai-1188-li-2026/).

## Qué incluye esta distribución (TAI 2026)

* **34 guías didácticas** estructuradas por bloques del Anexo V (`BOE-A-2026-24839`) con modo **Lectura activa (3R)** para recitar cada apartado antes de desplegarlo, tabla desplegable **Datos clave del tema** (que se expande al imprimir en PDF) y enlaces directos a textos oficiales consolidados y documentación técnica.
* **1.218 actividades didácticas propias**: **748 preguntas tipo test** (**22 por tema**, con 3 reservadas por tema para simulacros inéditos), 170 tarjetas de recuerdo libre (5 por tema) y **12 supuestos prácticos completos (300 preguntas, 6 por ruta**, combinando el bloque II con III o IV).
* **38 duelos de contraste (152 casos discriminativos)** cubriendo el **100 % de los 34 temas oficiales** de los cuatro bloques, con filtro en vivo, modo entrenamiento y modo reflejos cronometrado.
* **100 retos de Memoria exacta · Reto del día** cubriendo el **100 % de los 34 temas oficiales** en 4 categorías (plazos y umbrales, puertos y HTTP, comandos y SQL, siglas y estándares) con **repaso espaciado individual por ítem**, prioridad automática de pendientes y tabla de estado en cada guía.
* **Laboratorio de cálculo paramétrico** con **10 familias verificadas** (subredes IPv4, bits y capacidad, discos y copias, redes y transmisión, CPU y memoria virtual, SQL y agregación, evaluación de IA, criptografía y algoritmos, web/codificación/multimedia, trazas Python y reto combinado — 25.000 variantes verificadas por recálculo) y modo contrarreloj opcional.
* **Simulacros con descarte de opciones, filtro rápido en hoja de respuestas (`Todas` / `Blancos` / `Dudas`), ritmo orientativo, informe imprimible, refuerzo directo por tema fallado, analizador de estrategia de riesgo, simulador de nota transformada 2026 y gráfico de evolución**: precisión sobre contestadas, umbral de equilibrio (−1/3 → 25 %), coste de penalización, saldo neto en preguntas señaladas con duda (`M`), simulador de hipótesis de transformación Anexo V (`25–50` por parte), gráfico SVG de evolución frente a tus metas personales y navegación completa por teclado.
* **Archivo histórico del INAP y mapa de frecuencia por tema (2021–2025)**: 7 cuadernillos / 5 exámenes base, hoja de respuestas, corrección exacta con anulaciones y reservas, visor local verificado por SHA-256 sin redistribuir enunciados, **663 explicaciones didácticas independientes**, tabla de frecuencia histórica por tema cruzada con tu dominio actual y señalización de novedades 2026.
* **Comprobador de vigencia de 50 fuentes públicas** desde Windows sin enviar ningún dato de estudio.

## Uso rápido

### Windows (sin instalación)
1. Abre `Faro TAI.html` en Microsoft Edge o Chrome.
2. Completa el diagnóstico inicial desde **Hoy**.
3. En **Mi plan**, configura tiempo, días y (opcionalmente) vincula un archivo `.json` local para actualizar tu respaldo en un clic.

### Windows y Android con origen estable (opcional)
Si quieres un origen HTTP local estable (evitando que mover el HTML o abrirlo desde una vista previa de Android aísle `localStorage`), ejecuta `Abrir Faro en servidor local.cmd` (requiere Node.js). Para acceder desde Android en tu misma Wi-Fi doméstica, ejecútalo con `--lan`:

```powershell
node soporte/servir.mjs "Faro TAI.html" --lan
```

El servidor es estrictamente de solo lectura y solo sirve el HTML compilado, el manifiesto web y el icono. Tus respuestas siguen almacenándose en el navegador de cada dispositivo y se trasladan mediante copias JSON.

### Comprobar vigencia de fuentes (Windows)
Ejecuta `Comprobar fuentes.cmd` (requiere conexión a Internet, Node.js y `curl`) e importa el archivo `Faro-revision.json` resultante en **Fuentes → Importar revisión**.

## Desarrollo y verificación

Requisitos: Node.js `>= 22.13` y Microsoft Edge (para pruebas visuales y de accesibilidad).

```powershell
npm install
npm run build       # Compila dist/Faro TAI.html, monitor de fuentes y servidor local
npm run check:pack  # Valida la estructura, fuentes y cobertura de cada paquete instalado
npm test            # Ejecuta todas las pruebas unitarias y de contenido
npm run test:ui     # Ejecuta pruebas de interfaz, núcleo aislado y migración en Edge
npm run test:a11y   # Audita accesibilidad automática WCAG A y AA con axe-core
npm run check       # Ejecuta build + test + test:ui + test:a11y
```

Variables opcionales para pruebas ampliadas:
* `FARO_PDF`: ruta local a un cuestionario oficial del INAP (p. ej. `23qA.pdf`) para verificar el visor paralelo por SHA-256.
* `FARO_PREVIOUS`: ruta a una compilación anterior de `Faro TAI.html` para verificar compatibilidad de copias y `localStorage`.
* `FARO_SNAP=1`: guarda capturas de escritorio (1366 px) y móvil (360 px) en `test-results/`.

## Documentación técnica y pedagógica

* [Arquitectura y contrato de paquetes](docs/arquitectura.md)
* [Método pedagógico y evidencia científica](docs/metodo.md)
* [Análisis oficial de la convocatoria TAI 2026](docs/convocatoria.md)
* [Estrategia de validación y pruebas](docs/validacion.md)
