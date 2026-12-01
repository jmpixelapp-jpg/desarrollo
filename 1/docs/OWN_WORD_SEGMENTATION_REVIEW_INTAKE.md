# LNG-011B.32 — revisión humana doble de segmentación de palabras

**Área:** 1 — Ingesta  
**Familia:** `word-segmentation`  
**Cobertura:** 30 idiomas · 97 variantes · 194 muestras · 388 slots vacíos  
**Estado:** kit publicado; revisiones humanas recibidas: 0; gold aprobado: 0.

## Propósito

La colección de segmentación de palabras ya estaba publicada como borrador asistido. Esta entrega no inventa nuevas palabras ni convierte límites candidatos en verdad lingüística: prepara un expediente auditable para que dos revisores competentes e independientes puedan aceptar, corregir o rechazar cada propuesta.

Cada expediente queda vinculado al SHA-256 del texto exacto y a offsets UTF-16. Un desacuerdo requiere un tercer adjudicador independiente. El consenso y la adjudicación quedan pendientes de aceptación del proyecto; el auditor fuerza `approvedGoldCount=0` y no modifica manifiestos.

## Archivos y comandos

- Generador/auditor: `scripts/word-segmentation-review-intake.mjs`
- Pruebas: `tests/word-segmentation-review-intake.test.mjs`
- Kit: `data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0/`
- Plantillas: `review-templates.jsonl`; índice: `registry.json`

```bash
npm --prefix 1 run create:word-segmentation-review-kit
npm --prefix 1 run audit:word-segmentation-reviews
npm --prefix 1 run verify:word-segmentation-review-intake
```

La creación es idempotente: si el kit ya existe, compara ambos archivos con la fuente actual; se niega a sobrescribir una versión divergente o incompleta.

## Contrato de revisión

Cada fila de `reviews.jsonl` debe contener `recordType=review`, versión `1.0.0`, `sampleId`, `variantTag`, `sourceTextSha256`, referencias no personales del revisor/competencia/evidencia, fecha UTC ISO con milisegundos, `independenceDeclaration=true`, decisión (`accept`, `revise`, `reject`) y `wordSpans`.

- `accept` conserva exactamente los spans candidatos.
- `revise` contiene los límites corregidos.
- `reject` no aporta spans.

Los offsets se miden en unidades UTF-16 sobre el texto literal. Los spans no pueden solaparse, salir del texto ni cortar pares sustitutos. El texto fuera de spans debe consistir solo en espacios, puntuación o símbolos; no se permite dejar letras/números sin clasificar.

## Adjudicación y privacidad

Dos revisiones por muestra deben usar referencias distintas. Si difieren en decisión o límites, un tercer adjudicador debe registrar competencia, fecha, evidencia, resultado y razón. No se puede adjudicar una muestra con menos de dos revisiones ni una muestra donde exista consenso.

No guardar nombres, correos, documentos de identidad ni datos privados en Git; utilizar referencias no personales a expedientes custodiados fuera del repositorio. El auditor rechaza campos no previstos.

## Límite y siguiente paso

El kit contiene 194 plantillas y 388 slots vacíos, no respuestas humanas. No añade corpus empírico, gold, derechos, privacidad ni revisión lingüística; tampoco se incorpora a los manifiestos funcionales. Los borradores permanecen fuera de runtime y G-DATA-30 no cambia.

Siguiente acción: obtener revisiones humanas competentes reales sobre las 194 muestras y auditar los JSONL recibidos. En paralelo, siguen pendientes morphology, syntax, names/transliteration y los corpus humanos originales. La puerta continúa bloqueada: 0/30 paquetes READY_OFFLINE.
