# Método pedagógico y evidencia científica de Faro

Faro se diseña con una prioridad única: **maximizar la retención duradera y la transferencia al examen real**, evitando tanto el estudio pasivo (releer/subrayar) como la gamificación superficial que premia horas en pantalla sin aprendizaje efectivo.

Todas las referencias primarias se consultan dentro de la propia aplicación en **Fuentes → Cómo estudiar con Faro** (cargadas desde [`src/evidencia.txt`](../src/evidencia.txt)).

## 1. Principios aplicados en el núcleo común

| Mecanismo en Faro | Evidencia de partida | Qué hace concretamente |
|---|---|---|
| **Recuperación activa y lectura 3R antes que relectura** | Yang et al. (2021), 222 estudios; Rawson y Dunlosky (2011) | Modo **Lectura activa (3R: leer · recitar · revisar)** en cada guía para recitar cada apartado antes de desplegarlo, sesiones de test, tarjetas de recuerdo libre, **Memoria exacta · Reto del día** (100 datos verificados cubriendo el 100 % del temario con **repaso espaciado individual por ítem**, prioridad de fallados y estado visible en la guía) y opción *«Pensar antes de mostrar las opciones»* para recuperar sin pistas antes de contrastar. |
| **Reaprendizaje sucesivo en días distintos** | Rawson y Dunlosky (2011); Klinzing, Niethard y Born (2019) | Repetir una pregunta el mismo día no sube su intervalo ni cierra un error abierto. El **recuerdo diferido** solo cuenta al volver en otro día tras vencer el repaso y sin marcar *«Al azar»*. |
| **Espaciado adaptativo con freno ante fallos** | Cepeda et al. (2006); Latimier et al. (2021) | Los intervalos parten de `1, 3, 7, 17, 42, 60` días con confianza alta y crecen más despacio con dudas o cuando la actividad acumula fallos previos (`err`). Si el usuario fija una fecha objetivo personal, se acortan los intervalos próximos para asegurar un último repaso. |
| **Metacognición, calibración y efecto hipercorrección** | Butler, Fazio y Marsh (2011) | Antes de corregir se registra la confianza (*Al azar*, *Con dudas*, *Lo sé*) y se pueden descartar/tachar opciones visualmente como en el examen real. En **Progreso** se calcula un diagnóstico dinámico de calibración bajo riesgo (alertando de exceso de confianza en «Lo sé» y contrastando «Con dudas» frente al equilibrio del 25 % de una penalización típica de 1/3), con acceso directo a sesiones de hipercorrección desde Práctica, Cuaderno y Progreso. |
| **Contraste discriminativo (interleaving)** | Brunmair y Richter (2019), 59 estudios | Los **Duelos de contraste** enfrentan directamente conceptos parecidos que el opositor suele mezclar (`WHERE` vs `HAVING`, `401` vs `403`, plazos legales, `RAID 5/6/10`), entrenando el criterio diferencial frente a distractores de examen. |
| **Retroalimentación explicativa y autoexplicación** | Wisniewski, Zierer y Hattie (2020); Bisra et al. (2018) | Cada actividad incluye justificación del criterio y enlace a fuente primaria; en el cuaderno se etiqueta la causa del error (agregada en **Patrón de errores** en Progreso con recomendaciones dirigidas) y se promueve crear, editar y repasar tarjetas con palabras propias. En simulacro, la devolución se aplaza hasta la entrega y añade análisis de riesgo/penalización. |
| **Microdescansos y constancia sostenible** | Albulescu et al. (2022); Lally et al. (2010) | Al superar 20–25 minutos de práctica activa diaria aparece una sugerencia discreta de pausa breve (3–5 min). El calendario de actividad de las últimas 4 semanas muestra volumen real sin castigar descansos. |
| **Transferencia a tareas inéditas** | Pan y Rickard (2018); Barbieri et al. (2023) | Se reservan preguntas y supuestos (`hold`) fuera de la práctica ordinaria para medir desempeño real sobre enunciados no vistos. En el paquete TAI, el laboratorio paramétrico cambia datos en cada ronda manteniendo el método. |
| **Motivación autónoma sin castigos tóxicos** | Howard et al. (2021); Sailer y Homner (2020); Lally et al. (2010); Gollwitzer y Sheeran (2006) | Agenda flexible configurable con intención de implementación (*«Mi señal para empezar»*), **Mapa de dominio** por tema, **Hitos de aprendizaje** basados en logros reales y modos de agilidad opcionales (reflejos/contrarreloj que solo registran marca si se mantiene alta precisión). Sin rachas punitivas ni pérdida de progreso por descansar. |

## 2. Qué mide Faro (y qué no pretende medir)

* **Primer intento** mide conocimiento previo o comprensión tras lectura, sin contaminación de repeticiones literales.
* **Recuerdo diferido** mide retención real tras el paso de los días (excluyendo azar y repeticiones adelantadas).
* **Recuperaciones** cuenta fallos abiertos que el usuario ha logrado recordar correctamente en un día posterior.
* **Mapa de dominio** clasifica cada tema con criterios transparentes y observables:
  * *Sin explorar*: sin actividad registrada en el tema.
  * *Con fallos*: tiene fallos abiertos pendientes de recuperar o recuerdo diferido por debajo del 65 %.
  * *En práctica*: tema iniciado sin fallos abiertos, todavía en consolidación.
  * *Consolidado*: sin fallos abiertos y con al menos 3 actividades afianzadas (o recuerdo diferido ≥ 80 % con al menos 3 comprobaciones diferidas).
* **Honestidad metodológica**: ningún metaanálisis educativo ni ninguna métrica interna garantiza una plaza ni predice la nota de corte futura de un tribunal. Faro separa siempre las puntuaciones directas de práctica, los baremos históricos y las metas personales.
