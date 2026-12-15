# Faro 1.1.0 · Revisión y entrega del 15 de diciembre de 2026

Se revisaron los 26 commits entre `5d63d45` y `e3e41aa`. La distribución mantiene un solo programa, `tai-1188-li-2026`. La [guía de inicio](../paquetes/tai-1188-li-2026/Empezar.txt) explica cómo empezar y conservar el progreso.

## Contenido revisado

Se contrastaron las 340 preguntas nuevas de test, las 68 tarjetas añadidas, los 150 ejercicios de los casos 3d a 3f y 4d a 4f, los 152 enunciados de contraste y los 100 retos. La revisión de los 135 comentarios del modelo interno `22A` corresponde al cuadernillo rotulado «Conv. 2021 · OEP 2019» en la interfaz. Se conserva la plantilla de cada prueba.

| Área | Decisión aplicada |
|---|---|
| Normativa | Se corrigieron referencias sobre reforma constitucional, derechos de las funcionarias y revocación de certificados. Véanse el [art. 168 CE](https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229#a168), el [art. 24 de la LO 1/2004](https://www.boe.es/buscar/act.php?id=BOE-A-2004-21760#a24) y el [art. 5 de la Ley 6/2020](https://www.boe.es/buscar/act.php?id=BOE-A-2020-14046#a5). |
| Vigencia histórica | La pregunta 13 de `22A` mantiene su letra para la nota. La reforma de octubre cambió la terminología del [art. 26 de la Ley 39/2006](https://www.boe.es/buscar/act.php?id=BOE-A-2006-21990#a26). La respuesta antigua queda fuera del repaso automático. |
| Tecnología y desarrollo | Se corrigieron formatos de intercambio, dependencias funcionales, tratamiento de nulos, concurrencia, semántica HTTP y accesibilidad. Los ejercicios SQL reproducibles se contrastaron con ejemplos de datos y consultas alternativas. Las reglas específicas de un gestor requieren además su propia documentación. |
| Sistemas y casos | Se precisaron excepciones de TLS, [alineación DMARC](https://www.rfc-editor.org/rfc/rfc9989.html), unidades y prefijos. El caso 4f distingue la notificación de incidentes del [ENS](https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191) y las obligaciones sobre violaciones de datos del [RGPD](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32016R0679). |
| Laboratorio | Se revisaron las cuatro familias nuevas y se recalcularon 25.000 muestras de las diez familias, con posibles repeticiones. En [IPv4](https://www.rfc-editor.org/rfc/rfc791.html) el último fragmento no necesita carga múltiplo de ocho. Con MTU 576 y cabecera de 20, 1.660 bytes caben en 552 + 552 + 556. |

Se midió la ventaja de elegir siempre la alternativa más larga, repartiendo el acierto entre las opciones empatadas. En los 340 test añadidos bajó del 69,1 % al 27,3 %. En los seis supuestos añadidos pasó del 49,7 % al 23,2 %. Esta comprobación de [pistas de redacción](https://www.facs.org/for-medical-professionals/education/cme-resources/test-writing/) no estima la dificultad ni la capacidad de discriminar entre niveles de preparación. Esas propiedades requieren respuestas de personas reales.

## Qué cambia al estudiar

La pantalla inicial prioriza la sesión de hoy. La agenda reserva tiempo para un único refuerzo breve cuando cabe. Se distingue recordar una regla con palabras propias, producir un dato sin opciones y discriminar entre dos conceptos. Las ayudas, repeticiones inmediatas y marcas de velocidad se separan de la evidencia de retención. El [método](metodo.md) detalla los umbrales y sus límites.

Las estimaciones de nota se identifican como interpolaciones de Faro entre los extremos del [anexo V](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-24839). Las metas personales y el peso histórico orientan el estudio. Las reglas, los contenidos y los cálculos de TAI pertenecen al paquete.

## Continuidad y comprobación de entrega

- La primera edición del registro de cambios identifica 500 actividades y 65 retos con diferencias en enunciados, alternativas, contexto o criterios de respuesta. Se conserva el historial acumulado. Los ítems afectados ya vistos vuelven al repaso. Un acierto sobre la versión editada necesita otra recuperación para generar evidencia diferida. En una hoja ya entregada se conserva la letra antigua sin atribuir al aspirante una opción reescrita.
- La importación valida estructura y coherencia. Se vuelven a corregir las últimas 20 hojas con detalle disponible y se comprueba la aritmética de los resúmenes restantes. Los descartes están ligados al orden de la sesión. La importación de tarjetas informa de filas omitidas. Las copias JSON son privadas y sin cifrar. La descarga normal requiere comprobar el archivo. El guardado vinculado vuelve a leerlo tras cerrar la escritura.
- `npm run check:pack` y `npm run check` pasaron con 96 pruebas unitarias, 23 recorridos de Edge y 74 estados de axe sin hallazgos A/AA. Se utilizó el HTML de entrega, un cuadernillo local verificado, las referencias `antes.html` y `e3e41aa.html`, y dos programas sintéticos aislados. La vista móvil se probó a 360 px con emulación táctil. Falta validación en un Android físico y con tecnologías de asistencia reales.
- El HTML pasó de 1.429.858 a 1.472.891 bytes (+3,01 %). Los seis archivos compilados se contrastaron por SHA-256 con la entrega. El ZIP privado contiene esos archivos, 25 PDF oficiales verificados y su índice. Los originales se mantienen fuera del repositorio.
- El catálogo contiene 718 referencias HTTPS. Se cotejaron en línea las 50 vigiladas. Las portadas de Python y WHATWG cambiaron su fecha visible, se contrastaron las diferencias y se actualizaron las huellas. El informe final del 15 de diciembre dio 50 coincidencias. Comparar una página no certifica el resto de un sitio, la vigencia futura ni la ausencia de errores en el material propio.
