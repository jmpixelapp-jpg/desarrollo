# Auditoría interdocumental de transmisión de conocimiento

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## API
`auditNarrativeKnowledgeTransmissions(input)` compara eventos `acquired` con `sourceId` explícito con adquisiciones previas del emisor. Requiere inventario multi-documento, continuidad revisada, órdenes editoriales, bindings de personajes y bindings del emisor por documento/revisión.

## Estados
- `source-prior-acquisition-observed`: existe adquisición explícita previa del mismo `knowledgeId` y `timelineId` dentro del grupo de continuidad del emisor.
- `source-prior-acquisition-not-observed`: no se encontró esa anotación; no significa que el emisor no supiera.
- `source-acquisition-after-transfer`: la primera adquisición anotada aparece después.
- `source-and-transfer-order-tied`: no hay precedencia demostrable.
- `source-identity-unresolved`: no se puede vincular el emisor.
- `ambiguous-transfer` / `ambiguous-source-acquisition`: se conserva la ambigüedad.

## Salvaguardas
No interpreta diálogo como transmisión; exige sourceId y bindings exactos. No equipara knowledgeId por similitud semántica. No infiere ignorancia por ausencia de evidencia ni ordena por offsets o nombres. Los personajes del emisor en documentos distintos se conectan solo mediante continuidad explícitamente revisada. Las anotaciones y su verdad no se autentican.

## Pruebas
Seis grupos con frases sintéticas originales. Ningún texto de terceros ni corpus externo.

## Estado de ejecución
Build, typecheck y ejecución de pruebas quedan pendientes de entorno de ejecución del repositorio. Esta capa no demuestra comprensión humana validada en los 30 idiomas.
