# COMPRENSIÓN-30 — evaluación gold humana independiente del motor secuencial

**Estado:** infraestructura de evaluación implementada; no hay resultado gold humano acreditado por este cambio.

## Qué hace el código

`src/narrative-neural-human-gold-evaluation.ts` conecta el motor Elman-RNN de ocho tareas con un conjunto de referencia que exige, por ejemplo, dos anotaciones humanas independientes, con kappa calculado por variante exacta y sin mezclar pares de revisores distintos. Para cada registro:

- exige exactamente dos anotadores distintos, declarados humanos e independientes;
- calcula acuerdo observado, acuerdo esperado y kappa de Cohen por tarea y por par exacto tarea/idioma/variante; si una tarea agrupa pares distintos de revisores, no inventa un kappa agregado y conserva solo el acuerdo observado;
- acepta el consenso unánime;
- acepta un desacuerdo solo cuando una tercera persona adjudica y justifica una de las dos etiquetas anotadas;
- excluye desacuerdos no resueltos, sin convertirlos en negativos;
- exige partición `test` y finalidad `evaluation`;
- rechaza ejemplos sintéticos, IDs duplicados y fugas de obras de entrenamiento mediante la validación del motor;
- ejecuta la evaluación sobre el motor real, no sobre una simulación del evaluador.

La salida fija `goldEvaluation: true` para identificar el protocolo de evaluación y `productionEligible: false` para impedir que la existencia del evaluador se confunda con aprobación del producto.

## Pruebas incorporadas

`tests/narrative-neural-human-gold-evaluation.test.mjs` cubre consenso, kappa, adjudicación por tercera persona, exclusión de desacuerdos, rechazo de datos sintéticos, anotadores duplicados, documentos duplicados y fuga train/test.

## Qué no demuestra

- No aporta anotaciones humanas reales ni acredita la identidad o competencia de los anotadores.
- No produce métricas de rendimiento gold hasta que se entregue un conjunto humano independiente válido.
- La cobertura de ocho tareas en un documento mide integridad del conjunto de anotaciones; no demuestra por sí sola que el motor comprenda la narración.
- No demuestra comprensión narrativa integral, ni competencia en los 30 idiomas o las 97 variantes.
- No sustituye la revisión independiente de custodia, procedencia, consentimiento y protocolo de anotación.

## Siguiente condición de aceptación

Obtener un conjunto humano independiente, con procedencia y custodia auditables, y ejecutar este evaluador sin reutilizar obras de entrenamiento ni calibración. Publicar precision, recall, F1, matrices de confusión y cobertura por tarea, idioma y variante exacta; mantener la aceptación en cero mientras falten esas evidencias.
