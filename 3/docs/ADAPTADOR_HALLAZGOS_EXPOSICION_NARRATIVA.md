# Adaptador editorial de exposición narrativa

**Módulo:** `src/narrative-exposition-finding-adapter.ts`  
**API:** `adaptNarrativeExpositionReportToEditorialFindings`  
**Versión:** 0.1.0  
**Auditoría fuente:** `auditNarrativeExposition` 0.1.0

## Propósito

Convierte exclusivamente la señal `information-repeated-across-narration-and-dialogue` en un candidato editorial de repetición. La auditoría fuente ya segmentó los bloques, clasificó narración/diálogo y vinculó IDs de información. Este adaptador no vuelve a realizar esas tareas.

## Correspondencia y abstención

La señal de información repetida se convierte en `style / repetition`, severidad `info`, alcance `scene`, estado `candidate` y revisión `unreviewed`.

Las señales `narration-dominates-scene` y `dialogue-dominates-scene` se omiten deliberadamente. Sus proporciones son métricas descriptivas: no demuestran mala exposición, exceso de diálogo ni un desequilibrio estético. Tampoco se convierten en hallazgos el mero recuento de palabras o la distribución modal.

## Evidencia y límites

- Se conservan todos los fragmentos aportados por la señal y se validan contra el snapshot exacto con `createEditorialFinding`.
- Se preservan escena, IDs de información y IDs de bloques en el impacto y la clave de recurrencia.
- La equivalencia de información y la clasificación de modalidad proceden de anotaciones fuente.
- Repetir información entre narración y diálogo puede ser recapitulación, énfasis, contraste de perspectiva o una decisión deliberada.
- Se aceptan hasta 10.000 señales. Señales desconocidas, métricas descriptivas o señales incompletas se cuentan como omitidas.
- Ningún hallazgo modifica el manuscrito ni confirma un defecto; la decisión corresponde al usuario.

## Pruebas

Suite: `tests/narrative-exposition-finding-adapter.test.mjs` (10 casos): conversión, conservación de metadatos y evidencia, abstención de métricas dominantes, señales malformadas, revisión incorrecta, validación de entrada, límite de señales, deduplicación de IDs, determinismo/inmutabilidad y conexión con la auditoría fuente.

El resultado de CI del snapshot que incorpora este módulo se registra en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`. Hasta entonces, no se declara validado.
