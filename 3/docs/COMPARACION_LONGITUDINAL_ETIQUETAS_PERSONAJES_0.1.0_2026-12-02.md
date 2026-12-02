# Comparación longitudinal de etiquetas de personajes — 0.1.0

Fecha: 2026-12-02. Ámbito: `3/`, COMPRENSIÓN-30.

## Función
`compareNarrativeCharacterTimelineLabels({ evolution })` compara checkpoints por grupo de continuidad revisada, `timelineId` explícito y tipo de faceta. Agrupa anotaciones por documento/revisión, preserva etiquetas, estados y evidencia, y marca diferencias exactas entre checkpoints adyacentes en el orden editorial ya suministrado.

## Interpretación
Los resultados `labels-unchanged`, `classification-labels-differ`, `review-statuses-differ` y `both-labels-and-statuses-differ` describen únicamente cambios o estabilidad de etiquetas anotadas. No prueban cambios de conocimiento, memoria, motivación, identidad o psicología. No se comparan facetas sin timelineId.

## Pruebas y límites
Ocho grupos de pruebas sintéticas originales, con fixture `synthetic_test`; no ejecutados. El módulo no incorpora textos ni datos de terceros. No realiza comprensión semántica multilingüe, traducción ni adquisición de corpus.

Idiomas con comprensión validada: **0/30**.
