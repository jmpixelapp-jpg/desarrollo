# OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60 — 30 idiomas

**Fecha de producción:** 2026-12-01  
**Rama:** `main`  
**Batch ID:** `OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60-2026-12-01`  
**Commit del archivo de datos:** `11418a7194ee19849cf7e44e8363331028dfc3fa`  
**Archivo:** `data/own-language-packs/drafts/own-original-information-structure-reported-speech-60-v0.1.0.jsonl`

## Contenido incorporado

Se incorporaron 60 oraciones originales candidatas, exactamente dos por cada idioma base:

- **30 ejemplos de estructura informativa tópico–comentario:** identifican un tópico inicial y el comentario asociado. Se anotan estrategias candidatas de topicalización, dislocación, partículas o marcos de tópico, según la construcción redactada.
- **30 ejemplos de discurso referido indirecto:** identifican el predicado de reporte, la cláusula reportada y el nexo cuando es explícito. Cuando la construcción se presenta sin conjunción o mediante morfología/partícula unida, el tipo se registra en `markerKind` sin inventar un nexo separado.

## Cobertura

Los 30 códigos base incluidos son: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no` y `ta`.

Cada registro declara su etiqueta base, escritura ISO 15924 y dirección. Árabe, persa, urdu y hebreo se registran RTL; los demás ejemplos se registran LTR. Este lote no añade variantes regionales ni afirma que una muestra base cubra sus variantes.

## Estructura y trazabilidad

Todas las filas contienen versión, lote, ID estable, código/nombre/tag del idioma, escritura, dirección, familia `syntax`, clase de muestra, oración, estado candidato, procedencia y revisión separada.

Para el texto tópico–comentario, `informationStructure` conserva los spans UTF-16 del tópico, comentario y marcador explícito cuando existe. Para el discurso indirecto, `reportedSpeech` conserva los spans del predicado de reporte, cláusula reportada y marcador cuando existe.

La procedencia declara `assistant-authored-original-draft`, composición directa para Motor Literario, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. No se utilizaron corpus, diccionarios, frases ni textos externos como fuente del lote.

## Comprobaciones de generación

- 60 filas JSONL.
- 30/30 idiomas base.
- 30 ejemplos tópico–comentario y 30 de discurso indirecto.
- 60 IDs únicos.
- Dos registros por idioma.
- 0 errores detectados al comprobar que los spans guardados reconstruyen exactamente sus subcadenas mediante offsets UTF-16.
- Tamaño del archivo UTF-8: 99.131 bytes.

Se añadieron un verificador ejecutable y una prueba automatizada para repetir estas comprobaciones en el entorno Node.js del repositorio. **Esta sesión no ejecutó Node.js/npm, typecheck, build, la suite ni CI**; por tanto, no se atribuye un resultado de ejecución a esas pruebas.

## Estado y límites

Este lote es contenido original asistido por IA y cuenta como producción CONTENIDO-30. Sigue siendo borrador candidato. La revisión por hablantes competentes, la revisión regional, los derechos y la privacidad permanecen pendientes. No es corpus empírico humano, no es gold, no está aprobado y no se integra a los manifiestos/paquetes funcionales. La validación mecánica de offsets no demuestra por sí sola corrección lingüística, pragmática ni representatividad.

## Continuidad

Siguiente prioridad: continuar creando contenido nuevo no repetido directamente en los 30 idiomas base, revisando primero el inventario vigente. No declarar terminado DATA-30, RUNTIME-30 ni COMPRENSIÓN-30 por la incorporación de este lote.
