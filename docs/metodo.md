# Método pedagógico y evidencia científica de Faro

Faro propone recuperar información sin mirar, corregirla y volver a aplicarla en días distintos. La meta es que el recuerdo dure y se pueda usar en un ejercicio nuevo.

Todas las referencias primarias se consultan dentro de la propia aplicación en **Fuentes → Cómo estudiar con Faro** (cargadas desde [`src/evidencia.txt`](../src/evidencia.txt)).

## 1. Principios aplicados en el núcleo común

| Mecanismo en Faro | Evidencia de partida | Qué hace concretamente |
|---|---|---|
| **Recuperación activa y lectura 3R antes que relectura** | [McDaniel et al. (2009)](https://pubmed.ncbi.nlm.nih.gov/19320858/) y Yang et al. (2021), 222 estudios | Modo **Lectura activa (3R: leer · recitar · revisar)** en cada guía para recitar cada apartado antes de desplegarlo, sesiones de test, tarjetas de recuerdo libre, **Memoria exacta · Reto del día** (100 ejercicios repartidos entre los 34 temas con **repaso espaciado individual por ítem**, prioridad de fallados y estado visible en la guía) y opción *«Pensar antes de mostrar las opciones»* para recuperar sin pistas antes de contrastar. |
| **Reaprendizaje sucesivo en días distintos** | Rawson y Dunlosky (2011); Klinzing, Niethard y Born (2019) | Repetir una pregunta el mismo día no sube su intervalo ni cierra un error abierto. El **recuerdo diferido** solo cuenta al volver en otro día tras vencer el repaso y sin marcar *«Al azar»*. |
| **Espaciado adaptativo con freno ante fallos** | Cepeda et al. (2006); Latimier et al. (2021) | Una secuencia posible es `1, 3, 7, 17, 42, 60` días con confianza alta y crecen más despacio con dudas o cuando la actividad acumula fallos previos (`err`). Si el usuario fija una fecha objetivo personal, se acortan los intervalos próximos para asegurar un último repaso. |
| **Metacognición, calibración y efecto hipercorrección** | Butler, Fazio y Marsh (2011) | Antes de corregir se registra la confianza (*Al azar*, *Con dudas*, *Lo sé*) y se pueden descartar/tachar opciones visualmente como en el examen real. En **Progreso** se comparan aciertos por confianza. La decisión de arriesgar depende de las reglas de puntuación de la oposición. La confianza declarada no equivale a una probabilidad calibrada. |
| **Contraste discriminativo (interleaving)** | Brunmair y Richter (2019), 59 estudios | Los **Duelos de contraste** enfrentan directamente conceptos parecidos que el opositor suele mezclar (`WHERE` vs `HAVING`, `401` vs `403`, plazos legales, `RAID 5/6/10`), entrenando el criterio diferencial frente a distractores de examen. |
| **Retroalimentación explicativa y autoexplicación** | Wisniewski, Zierer y Hattie (2020); Bisra et al. (2018) | El banco ofrece explicaciones y referencias por ítem o tema. En el cuaderno se etiqueta la causa del error (agregada en **Patrón de errores** en Progreso con recomendaciones dirigidas) y se promueve crear, editar y repasar tarjetas con palabras propias. En simulacro, la devolución se aplaza hasta la entrega y añade análisis de riesgo/penalización. |
| **Microdescansos y constancia sostenible** | Albulescu et al. (2022); Lally et al. (2010) | Al superar 20–25 minutos de práctica activa diaria aparece una sugerencia discreta de pausa breve (3–5 min). El calendario de actividad de las últimas 4 semanas muestra volumen real sin castigar descansos. |
| **Transferencia a tareas inéditas** | Pan y Rickard (2018); Barbieri et al. (2023) | Se reservan preguntas y supuestos (`hold`) fuera de la práctica ordinaria para medir desempeño real sobre enunciados no vistos. En el paquete TAI, el laboratorio paramétrico cambia datos en cada ronda manteniendo el método. |
| **Autonomía y constancia** | Howard et al. (2021); Sailer y Homner (2020); Lally et al. (2010); Gollwitzer y Sheeran (2006) | Agenda flexible configurable con intención de implementación (*«Mi señal para empezar»*), **Mapa de dominio** por tema, **Hitos de aprendizaje** basados en logros reales y modos de agilidad opcionales (reflejos/contrarreloj que solo registran marca si se mantiene alta precisión). Sin rachas punitivas ni pérdida de progreso por descansar. |

## 2. Qué mide Faro (y qué no pretende medir)

* **Primer intento** registra la primera respuesta a un identificador. Es posible haber visto ya un concepto parecido.
* **Recuerdo diferido** es la proporción de revisiones vencidas realizadas en otro día que se aciertan sin marcar azar. Las tarjetas se autoevalúan.
* **Recuperaciones** cuenta fallos que se vuelven a resolver al vencer el repaso, en otro día y sin marcar azar.
* **Mapa de dominio** muestra un tema sin explorar si no hay práctica computable. Un fallo pendiente o menos del 65 % tras cinco revisiones diferidas sugieren repasar. El indicador estable requiere al menos la mitad de las actividades activas afianzadas, con un mínimo de tres o todas si hay menos, sin fallos abiertos ni vencimientos. Exige además un 80 % de recuerdo en al menos seis revisiones diferidas, o dos por actividad si hay menos de tres. Los demás temas iniciados aparecen en práctica.

## 3. Cómo elegir entre tareas breves

Una tarjeta pide explicar una idea, Memoria exacta pide producir una respuesta concreta y un duelo exige reconocer qué regla se aplica. En sesiones ordinarias, la agenda puede reservar hasta un 20 % del presupuesto para un solo formato breve, con un máximo de cuatro ítems. Las pistas y los repasos adelantados no permiten avanzar como un acierto independiente y espaciado. Las preguntas con alternativas conservan su propio historial.

El [estudio de pistas en vocabulario de van den Broek et al.](https://pubmed.ncbi.nlm.nih.gov/30998028/) aconseja distinguir práctica asistida y recuperación autónoma. La [síntesis de Ruitenburg et al. en aulas](https://doi.org/10.1007/s10648-026-10225-5) muestra diferencias según las condiciones de aplicación. Los intervalos, umbrales y tiempos son criterios de diseño. No se ha estimado su efecto sobre la probabilidad individual de obtener plaza.
