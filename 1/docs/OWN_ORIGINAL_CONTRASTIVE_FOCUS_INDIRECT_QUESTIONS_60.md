# OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60 — 30 idiomas

**Fecha de producción:** 2026-12-01  
**Rama:** `main`  
**Batch ID:** `OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60-2026-12-01`  
**Commit del archivo de datos:** `90832aaf2a3e171f695ce38b85051b8014b20544`  
**Archivo:** `data/own-language-packs/drafts/own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl`

## Contenido incorporado

Se añadieron 60 oraciones originales candidatas, dos por cada idioma base:

- **30 ejemplos de foco contrastivo:** identifican el constituyente focalizado y una alternativa contrastada explícitamente mediante recursos propios de la oración, como construcciones correctivas, foco contrastivo o estructuras equivalentes.
- **30 ejemplos de interrogativa indirecta/subordinada:** identifican el predicado de pregunta, la cláusula interrogativa y el elemento interrogativo o polar explícito. Hay 23 interrogativas de contenido (*wh*) y 7 interrogativas polares.

Este lote amplía la familia informativa y sintáctica sin repetir los 30 tópicos–comentarios ni los 30 reportes indirectos del lote anterior. También es distinto de las preguntas directas simples incluidas anteriormente: aquí la pregunta aparece subordinada a un predicado de preguntar/saber.

## Cobertura

Los 30 códigos base incluidos son: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no` y `ta`.

Cada fila declara su escritura ISO 15924 y dirección. Árabe, persa, urdu y hebreo están marcados RTL; los otros idiomas se registran LTR. Una muestra en tag base no acredita cobertura dialectal ni de variantes regionales.

## Estructura y trazabilidad

Los registros de foco incluyen `focus.type`, estrategia candidata, `focusedConstituent` y `contrastAlternative`, con offsets UTF-16. Los registros interrogativos incluyen el tipo de pregunta, predicado matriz, cláusula interrogativa subordinada, elemento interrogativo y subtipo candidato.

Todas las filas incluyen ID, versión, lote, tag, escritura, dirección, familia `syntax`, oración, nota de análisis, estado de anotación y procedencia. Se declara `assistant-authored-original-draft`, redacción directa para Motor Literario, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`.

## Comprobaciones de generación

- 60 filas JSONL.
- 30/30 idiomas base.
- 30 ejemplos de foco contrastivo y 30 de interrogativas indirectas.
- 23 interrogativas de contenido y 7 polares.
- 60 IDs únicos.
- Dos registros por idioma.
- 0 errores detectados en la comprobación de spans: cada subcadena anotada se reconstruye exactamente con offsets UTF-16.
- Tamaño del archivo: 97.139 bytes UTF-8.

Se añadieron verificador ejecutable y pruebas automatizadas. **La sesión de creación no ejecutó Node.js/npm ni CI**; el resultado indicado es la prevalidación determinista realizada durante la generación. La ejecución reproducible de las pruebas queda pendiente hasta que se observe en CI.

## Estado y límites

Contenido original asistido por IA y contabilizable como borrador creado en CONTENIDO-30. Todos los ejemplos permanecen candidatos. Revisión de hablantes competentes, revisión regional, derechos y privacidad pendientes. No es corpus empírico humano, no es gold, no está aprobado y no se integra a manifiestos/paquetes. La validación mecánica de spans no demuestra corrección pragmática, prosódica o sintáctica ni representatividad lingüística.

## Continuidad

Siguiente avance: continuar con otra familia no duplicada de datos originales en los 30 idiomas base, después de inspeccionar el inventario vigente. Este lote no cambia los contadores de DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni el estado READY_OFFLINE.
