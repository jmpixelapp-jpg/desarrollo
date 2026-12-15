# COMPRENSIÓN-30 — revisión gold humana de DATA-77

## Qué contiene la cola

El artefacto `comprension30-data77-human-gold-review-queue` contiene referencias estables, partición, tarea, etiqueta débil, longitud y SHA-256 del texto original. **No contiene texto fuente ni etiquetas gold inventadas.** Cada elemento se vincula con el original mediante `sourceId`, `workId` y `exampleId`.

## Protocolo de revisión

1. Localizar el párrafo original de DATA-77 mediante los identificadores del elemento.
2. Comprobar que el texto normalizado produce el mismo `sourceTextHash`.
3. Dos personas revisan el elemento de forma independiente y asignan `signal-present` o `signal-absent`.
4. Cada revisión registra un intervalo de evidencia `[evidenceStartCodePoint, evidenceEndCodePoint)` en puntos de código Unicode del texto normalizado NFC, el identificador del revisor y una fecha ISO-8601.
5. Si las etiquetas discrepan, una tercera persona independiente adjudica. No se resuelven discrepancias copiando la etiqueta débil.
6. La función `adjudicateNarrativeNeuralGoldReviewItem` valida independencia, evidencia, fechas y adjudicación.

## Separación obligatoria de particiones

| Partición original | Uso permitido tras doble revisión |
|---|---|
| `train` | Entrenamiento gold |
| `calibration` | Calibración de umbrales; no gradientes |
| `test` | Evaluación gold independiente; nunca entrenamiento ni calibración |

`assertNarrativeNeuralGoldReviewUsage` rechaza el uso de una etiqueta gold en una partición distinta. No se debe mover un elemento entre particiones ni mezclar etiquetas del test con entrenamiento.

## Criterio de aceptación

Una cola pendiente no es gold. Un ejemplo solo se considera gold cuando hay dos revisiones independientes, evidencia verificable y, si hay desacuerdo, una adjudicación de tercera persona. Las etiquetas weak-label existentes se conservan como referencia, no como verdad de referencia.

No incorporar corpus externos, texto sintético ni contenido generado por IA. Esta cola se construye exclusivamente con ejemplos originales autorizados de DATA-77.
