# Auditoría de cadenas de acontecimientos entre documentos

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Reconstruir conexiones dirigidas explícitamente anotadas entre acontecimientos, distinguiendo las relaciones temporales de las causales y señalando transiciones cuyos extremos pertenecen a documentos distintos.

## API
Módulo: `src/narrative-event-chain-audit.ts`

Función: `auditNarrativeEventChains({ storyline })`

Entrada: `NarrativeStorylineContextReport` versión 0.1.0.

## Orientación temporal
El storyline expresa `fromEventId` como acontecimiento de referencia y `toEventId` como acontecimiento actual:
- `after`: referencia → actual.
- `before`: actual → referencia.
- `simultaneous`, `sequence-unspecified` y `unresolved`: no se convierten en aristas dirigidas.

Los estados candidate y ambiguous se conservan. Una arista temporal no constituye cronología validada.

## Causalidad
Se conservan por separado las aristas causes, contributes-to, enables y prevents, con su estado supported o ambiguous. Las relaciones correlates-with se devuelven en una colección independiente y no se cuentan como causalidad.

## Cadenas y ramificaciones
Cada nodo incluye los IDs de aristas entrantes y salientes en ambos grafos. La clasificación none/single-path/branching/converging/mixed-branching describe exclusivamente el grado local de conexión; no inventa recorridos completos ni rellena acontecimientos intermedios ausentes.

Las transiciones interdocumentales se identifican comparando los documentId de los nodos extremos. No ordenan documentos ni prueban continuidad de identidad.

## Pruebas
Ocho grupos de pruebas con fixtures originales etiquetados `fixtureOrigin: "synthetic_test"`: orientación after, orientación before, exclusión de simultaneidad, conservación de ambigüedad, separación de correlación, transiciones entre documentos, ramificación y rechazo de extremos inexistentes. No se han ejecutado.

## Limitaciones
No se infiere causalidad desde temporalidad ni temporalidad desde causalidad. No se deducen relaciones desde orden de lectura, proximidad o coaparición. La evidencia de arista procede de anotaciones upstream y no se reinterpreta aquí. El resultado requiere revisión humana y no equivale a comprensión humana validada ni a certificación de los 30 idiomas.
