# DATA-208 — conservación de la pregunta en entradas narrativas largas

Fecha: 17-12-2026

## Problema corregido

La cabeza DATA-207 combinaba capítulos y pregunta en una única secuencia y aplicaba muestreo uniforme cuando la secuencia excedía el presupuesto de caracteres. Como la pregunta se añade al final, el muestreo podía retener muy pocos de sus caracteres y debilitar la señal de la consulta.

## Cambio

- Detecta el delimitador exacto `␞QUESTION␞` seguido de un salto de línea real, tal como lo produce el adaptador narrativo.
- Reserva hasta una cuarta parte del presupuesto de caracteres para la pregunta y conserva su distribución interna mediante muestreo determinista.
- Distribuye el presupuesto restante sobre el contexto documental completo.
- Mantiene el comportamiento de muestreo uniforme anterior para entradas que no contienen el delimitador.
- No cambia las etiquetas, la arquitectura, el entrenamiento ni la evaluación del modelo.

## Regresión

La prueba compara características para:
1. El mismo relato largo con dos preguntas diferentes.
2. Dos relatos largos diferentes con la misma pregunta.

Ambos cambios deben alterar la representación, demostrando que ni la pregunta ni el contexto desaparecen por completo al exceder el límite. La prueba usa texto sintético y solo valida el comportamiento del extractor.

## Límites

Esto mejora la conservación de la señal de entrada de DATA-207. No añade recuperación de evidencia, generación textual, razonamiento causal ni comprensión narrativa demostrada. No constituye entrenamiento con corpus humano ni crea un checkpoint. La evaluación de rendimiento requiere datos humanos adjudicados, independientes por historia y representativos por idioma/variante.

## Archivos

- `scripts/train-narrative-response-mode-head.mjs`
- `tests/narrative-response-mode-head.test.mjs`
- `docs/DATA_208_QUESTION_PRESERVATION_LONG_NARRATIVES.md`
