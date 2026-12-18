# DATA-209 — representación narrativa sensible al orden de acontecimientos

**Fecha:** 17-12-2026  
**Ámbito:** exclusivamente Área 2 (DATA-30).

## Problema observado

El extractor de la cabeza supervisada DATA-207 convertía todos los n-gramas de caracteres en identificadores hash independientes de su posición y luego agregaba sus frecuencias. Por diseño, esa representación se comportaba como una bolsa de n-gramas: dos narraciones con los mismos fragmentos locales en distinto orden podían producir señales demasiado parecidas. Esto es una limitación directa para tareas narrativas donde el orden de los acontecimientos importa.

## Cambio implementado

El extractor ahora incorpora 16 buckets de posición relativa al hash de cada n-grama. Un mismo n-grama situado al principio, centro o final del contexto deja de colapsar automáticamente en la misma característica. La codificación es determinista, mantiene el vocabulario acotado y conserva la ruta existente de truncado que reserva presupuesto para la pregunta.

Se añadió una regresión que compara dos textos con vocabulario y elementos semejantes, pero orden de acontecimientos distinto, y exige representaciones diferentes.

## Alcance y límites

- Es una mejora de representación de entrada para la clasificación experimental del modo de respuesta.
- No convierte la cabeza MLP en un modelo secuencial, Transformer narrativo ni memoria persistente.
- No genera respuestas textuales, no resuelve por sí sola referencias, causalidad o intenciones.
- No añade corpus ni ejemplos gold y no modifica las particiones train/calibration/test.
- No se ejecutó entrenamiento ni evaluación neuronal con datos revisados como parte de este cambio; no se afirma mejora de rendimiento.
- La prueba añadida es una regresión de software. Su ejecución queda pendiente de CI para esta rama.

## Corrección detectada por CI

La primera ejecución de CI detectó que la mezcla del hash de posición podía producir índices negativos por el operador de resto con enteros con signo de JavaScript. Eso causaba características fuera del rango del vocabulario y pesos no finitos durante la prueba de inferencia. Se corrigió normalizando la mezcla a entero sin signo antes de aplicar el módulo del tamaño de vocabulario. La regresión de características ahora exige índices enteros no negativos dentro del vocabulario. La corrección está incorporada en la rama; su nueva ejecución de CI todavía no ha sido observada.

## Siguiente experimento necesario

Con un conjunto narrativo revisado, independiente por historia y con orden temporal anotado, comparar la versión anterior y esta representación con idénticas semillas, particiones, presupuesto y configuración. Informar macro-F1/balanced accuracy por tarea, idioma y variante, además de la matriz de confusión de orden temporal. La mejora solo se considerará aprendizaje demostrado si el held-out mejora frente al baseline y a la clase mayoritaria sin fuga entre historias.

## Archivos

- `scripts/train-narrative-response-mode-head.mjs`
- `tests/narrative-response-mode-head.test.mjs`
- `docs/DATA_209_POSITION_AWARE_NARRATIVE_FEATURES.md`


## DATA-210 — presupuesto explícito para la pregunta en contextos largos

El extractor separa el segmento de contexto del segmento delimitado por `␞QUESTION␞`. Cuando existe esa marca, reserva hasta una cuarta parte de las características disponibles para la pregunta y usa un espacio hash separado para ese segmento. El contexto conserva el resto del presupuesto. Si uno de los segmentos no aporta suficientes n-gramas, las plazas libres se completan con características restantes del otro segmento. El límite total sigue siendo `maxFeatures`.

La truncación continúa muestreando contexto y pregunta por separado; la pregunta deja de competir en una única bolsa de frecuencias con capítulos extensos o repetitivos. Se añadió una prueba con dos contextos largos diferentes y una pregunta idéntica, con presupuesto de ocho características, que exige conservar señal compartida de la pregunta.

Este cambio mejora la asignación de características; no resuelve comprensión semántica ni demuestra una mejora de precisión. La prueba requiere ejecución en CI. No se entrenó un modelo ni se incorporaron datos nuevos.


## Corrección DATA-210 tras CI (2026-12-18)

La primera ejecución de la suite de Área 2 detectó que el marcador de pregunta del extractor estaba representado como texto escapado literal, en vez del separador Unicode real usado por el productor narrativo. La regresión de presupuesto pequeño repetía el mismo escape incorrecto y por eso no ejercitaba la ruta de reserva de características. Se corrigieron ambos lados: el extractor reconoce ahora el separador real `␞QUESTION␞\n`, y la prueba usa ese mismo delimitador. La suite completa de Área 2 debe volver a ejecutarse antes de considerar validada la corrección.


## Robustez del separador Unicode DATA-210 (2026-12-18)

La segunda ejecución de CI siguió fallando únicamente en la regresión de reserva de pregunta. Para eliminar ambigüedades de escape entre el productor, el extractor y los fixtures, el delimitador ahora se construye explícitamente con `String.fromCodePoint(0x241e)` en el extractor y en la prueba de presupuesto pequeño. La prueba sigue comprobando que dos contextos largos distintos con una pregunta idéntica conserven al menos una característica compartida. Esta modificación debe validarse con la nueva ejecución completa de CI.


## Causa raíz de la regresión DATA-210 (2026-12-18)

La causa no era solo el escape del literal: el extractor normalizaba todo el texto con NFKC antes de buscar el marcador `␞QUESTION␞`, pero buscaba una constante sin normalizar. El carácter U+241E tiene normalización de compatibilidad, por lo que el delimitador del texto podía transformarse y dejar de coincidir. El marcador de búsqueda ahora recibe la misma normalización NFKC que el texto antes de `lastIndexOf`. Así, el productor y el extractor comparten la representación normalizada del separador. La prueba de contexto largo permanece como regresión obligatoria; la nueva CI debe confirmar el arreglo.
