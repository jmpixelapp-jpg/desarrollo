# COMPRENSIÓN-30 — endurecimiento del enrutamiento de checkpoints

Fecha: 2026-12-18  
Área exclusiva: `3/`  
Rama: `comprension30/production-checkpoint-routing-20261218`

## Hallazgo

El selector `selectNarrativeNeuralSequenceEngineForDocument` podía preferir checkpoints cuyo contador de procedencia incluyera `external-corpus`. También aceptaba checkpoints sintéticos o sin procedencia verificable si coincidían con el idioma/variante solicitados. Esto contradecía el contrato de inferencia segura del Área 3: los artefactos experimentales no deben convertirse automáticamente en modelos de documentos.

## Implementación

Se cambió el selector para que opere en modo fail-closed:

- requiere una instancia válida de `NarrativeNeuralSequenceEngine`;
- requiere coincidencia exacta de idioma y variante entrenados;
- exige al menos un ejemplo `project-original`;
- rechaza cualquier conteo externo o sintético;
- rechaza cualquier origen adicional distinto de `project-original`;
- si hay varios artefactos admisibles, elige el de mayor número de ejemplos y usa el identificador del modelo como desempate determinista;
- si no hay candidato limpio, devuelve `undefined` y la capa llamante debe abstenerse.

No se alteran pesos, datos, corpus, umbrales ni resultados de entrenamiento.

## Pruebas añadidas

`3/tests/narrative-neural-sequence-engine-selection.test.mjs` cubre:

1. solo checkpoints sintéticos, externos heredados o sin procedencia: abstención;
2. contaminación externa, sintética u origen desconocido: exclusión del artefacto contaminado;
3. selección del checkpoint limpio de mayor cobertura;
4. variante ausente, no entrenada o idioma no cubierto: abstención.

Las fixtures sintéticas se etiquetan exclusivamente como `synthetic-test` y se usan solo en pruebas. No se presentan como corpus real, datos humanos ni evaluación gold.

## Límites explícitos

- Esta corrección no mejora por sí misma la comprensión semántica o causal del RNN.
- No se ejecutó entrenamiento neuronal ni se generó un checkpoint nuevo.
- No se reportan mejoras de precisión o comprensión.
- La CI debe completar compilación y pruebas antes de considerar validado el cambio.
- La rama de trabajo no modifica `1/` ni `2/`; no incorpora materiales externos ni texto de corpus.

## Siguiente trabajo técnico

Continuar con la auditoría de recuperación narrativa y su separación entre evidencia positiva, evidencia contradictoria y ausencia de evidencia. Cualquier ampliación debe preservar particiones por obra, calibración separada, procedencia y abstención conservadora.
