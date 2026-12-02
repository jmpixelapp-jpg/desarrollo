# Auditoría de alcance proposicional multilingüe — 0.1.0

Fecha: 2026-12-02. Ámbito exclusivo: `3/` (COMPRENSIÓN-30).

## Objetivo
Validar y organizar anotaciones explícitas sobre proposiciones, pistas de negación/modalidad/condición/reporte/evidencialidad y su alcance textual. La lengua se toma del snapshot y debe coincidir con la etiqueta de la anotación.

## API
`auditNarrativePropositionScopes({ snapshots, annotations })`

Cada anotación aporta evidencia exacta para la proposición y su alcance, pistas lingüísticas con evidencia exacta y una o más lecturas posibles con polaridad, modalidad, atribución y estado de revisión. El módulo no elige entre lecturas alternativas.

## Controles
- Todos los tramos se verifican contra el snapshot de texto y revisión exactos.
- Cada pista debe solaparse con el alcance declarado.
- Las lecturas alternativas y los estados ambiguos se preservan.
- Los IDs de anotación, pista y lectura deben ser únicos.
- Se separa procedencia `human-authored` de `synthetic-test`.

## Límite esencial
Esto es una capa de validación de anotaciones, no un analizador automático de idiomas. No detecta por sí sola negación, modalidad ni evidencialidad, y un estado `supported` de entrada no es validación independiente. No se cuentan idiomas como comprendidos por el simple hecho de admitir su código.

## Pruebas
Diez grupos de pruebas con textos sintéticos originales; no ejecutados.
