# COMPRENSIÓN-30: paquete de gold humano

Este formato es la única entrada admitida por el adaptador de entrenamiento humano. **No genera etiquetas**: cada etiqueta procede de dos anotadores humanos independientes y una adjudicación humana distinta.

## Ubicación y uso

Guarda el JSON fuera del repositorio, en el almacenamiento privado temporal permitido por `resolvePrivateNarrativeCorpusFile`, y define:

```sh
COMPRENSION30_HUMAN_GOLD_PACKAGE=/ruta/privada/comprension30-human-gold.json
COMPRENSION30_PRIVATE_ARTIFACT_DIR=/ruta/privada/comprension30-artifacts
```

El archivo de entrada debe tener permisos 0600 o más restrictivos; el directorio de artefactos debe quedar fuera del repositorio y con permisos 0700. No guardes el paquete ni los textos de historias en Git, artefactos públicos o informes. El checkpoint y los artefactos derivados se mantienen en staging privado cuando se proporciona este paquete.

## Estructura obligatoria

Raíz JSON:

- `rights`: `datasetId`, `release`, `rightsHolder`, `licenseId`, `trainingPermission: true`, `rightsVerified: true`, `rightsEvidenceUrl` HTTPS y `evidenceReference`.
- `segments`: segmentos de historias completos, cada uno con `segmentId`, `workId`, `storyId`, `sequenceIndex`, `text`, `language`, `variant`, `split`, `annotatorJudgments` y `adjudicated`.

Cada segmento necesita exactamente dos juicios independientes y una adjudicación para **cada una** de estas tareas: `character`, `memory`, `event`, `dialogue`, `reference`, `temporal`, `causal`, `coherence`.

Cada juicio contiene `task`, `annotatorId`, `polarity` (`present`, `absent` o `uncertain`), `evidence` y `rationale`. La adjudicación contiene `task`, `polarity`, `evidence`, `rationale`, `adjudicatorId` y `resolvedDisagreement`.

La evidencia usa offsets UTF-16 `[start,end)` y `quote` debe coincidir exactamente con `text.slice(start,end)`. Para `present` y `absent` se exige evidencia; `uncertain` puede llevar una lista vacía. Los anotadores y adjudicadores deben ser personas distintas.

## Particiones y derechos

- Valores de `split`: `train`, `calibration`, `test`.
- Una historia completa y una obra completa deben permanecer en una sola partición. No se permiten capítulos de la misma obra repartidos entre splits.
- `rightsVerified: true` es una declaración del responsable del paquete, no una verificación legal automática del motor. La URL y referencia deben apuntar a evidencia real de que el titular autoriza el entrenamiento de esos textos y anotaciones.
- Solo las decisiones adjudicadas `present` y `absent` se convierten en ejemplos. `uncertain` se excluye; nunca se convierte automáticamente en negativo.
- El informe publica recuentos y métricas agregadas, no textos ni citas.

## Estado de evaluación

`goldEvaluation` solo será verdadero si el test humano contiene ambas clases (`present` y `absent`) para las ocho tareas. Esto no implica por sí solo que el modelo esté listo para producción; `productionEligible` permanece cerrado hasta superar los criterios semánticos y de integración independientes.
