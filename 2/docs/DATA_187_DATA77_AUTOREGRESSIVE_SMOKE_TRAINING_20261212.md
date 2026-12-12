# DATA-187 — evidencia de entrenamiento autoregresivo DATA-77 (12-12-2026)

**Run:** [DATA-30 autoregressive neural LM smoke training #797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48955857010)  
**Commit evaluado:** \`150ff0f849f207708eb73c62ffe393da215544a5\`  
**Estado:** ejecución completada correctamente; candidato experimental, no apto para producción.

## Datos que llegaron realmente al optimizador

El informe del run registra:

- **1.522 documentos** de entrenamiento y **587.112 puntos de código Unicode**.
- **94.175 muestras** consumidas por el candidato seleccionado.
- **19 fuentes de origen**, todas clasificadas como \`project-original\`.
- **457 escritos originales** del corpus principal y **1.065 documentos** de suplementos originales utilizados para entrenamiento.
- **191 documentos** de calibración y **1.296 documentos** de evaluación retenida.
- Cobertura de entrenamiento: **30 idiomas base y 97 tags exactos**.

La adquisición externa no participó en esta ejecución: \`externalTrainingExamples=0\`, \`tatoebaTrainingDocuments=0\`, \`externalSourceCount=0\`, \`trainOnlyExternalSources=[]\`; MOT no fue solicitado e IndicCorp no aportó documentos. Por tanto, este run acredita entrenamiento real con datos originales del proyecto, pero **no** acredita ingestión de corpus externos.

## Comparación de candidatos con calibración

Los dos candidatos se entrenaron sobre las fuentes originales disponibles. La selección utilizó validación/calibración; el test retenido no intervino en la selección.

| Candidato | Muestras de entrenamiento | Entropía cruzada macro de calibración | Exactitud de siguiente carácter |
|---|---:|---:|---:|
| \`expanded-sample-budget-v0.3\` | 48.000 | 3,6970 | 17,20 % |
| \`expanded-external-feed-v0.5\` | 94.175 | 3,4611 | 18,07 % |

El segundo candidato redujo la entropía de calibración un **6,38 %** e incrementó la exactitud de siguiente carácter en **0,87 puntos porcentuales**. Aunque su identificador histórico contiene \`external-feed\`, en esta ejecución no hubo documentos externos; la comparación corresponde al mayor presupuesto de muestreo del corpus propio. La puerta de robustez comparó las 97 variantes: hubo regresiones en 8/97 (8,25 %), la regresión máxima fue 0,224 y el candidato pasó los límites de selección configurados.

Esta diferencia es evidencia de una mejor calibración del candidato en este experimento controlado. No equivale, por sí sola, a demostrar una mejora independiente en el conjunto retenido frente al candidato de referencia, ya que el informe solo evalúa el test del candidato seleccionado.

## Evaluación retenida del candidato seleccionado

En **5.000 objetivos** de test:

| Métrica | Resultado |
|---|---:|
| Entropía cruzada | 3,5772 |
| Perplejidad | 35,77 |
| Exactitud de siguiente carácter | 17,08 % |
| Bits por byte UTF-8 | 3,1025 |
| Objetivos desconocidos | 40 |
| Bytes UTF-8 evaluados | 8.317 |

Las agregaciones macro del test cubrieron los 30 idiomas (entropía 3,4821; exactitud 17,42 %) y los 97 tags (entropía 3,5709; exactitud 17,62 %). Se completaron 30 comprobaciones de generación, una por idioma base.

## Límites de la evidencia

- Es un modelo autoregresivo experimental de caracteres; no acredita comprensión narrativa, razonamiento semántico ni calidad literaria.
- La evaluación retenida procede de la partición DATA-77 del proyecto; no es gold humano ni un benchmark externo independiente.
- \`humanGold=false\`, \`productionEligible=false\` y \`rawTextPublished=false\` en el reporte.
- No se debe contar este run como incorporación de corpus externos: no se usó Tatoeba, Wikisource, MOT ni IndicCorp.

El run acredita que los escritos originales de DATA-30 sí se consumieron en entrenamiento y deja métricas cuantificadas. La siguiente mejora de datos debe incorporar una fuente externa permitida al mismo flujo, demostrar muestras por \`sourceId\` en el informe y comparar el candidato resultante con esta línea base sobre la misma partición retenida.
