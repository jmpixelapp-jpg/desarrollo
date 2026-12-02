# Borrador léxico contextual de las 67 variantes regionales

**Lote:** `OWN-REGIONAL-LEXICAL-67-2026-12-01` · **Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Archivo:** `data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`  
**Commit del archivo:** `77308c5179de62b3c88d10e503f38e0310ce0ccd`

## Contenido creado

Se añadieron **67 registros originales**, uno por cada etiqueta regional adicional del catálogo. Cada fila incluye lema, forma observada en el ejemplo, glosa en español, categoría gramatical candidata, oración contextual redactada en la lengua objetivo y nota de alcance.

El lote incluye diferencias candidatas de vocabulario, expresiones coloquiales, usos escritos, terminología cotidiana y dos contrastes de escritura china. No todas las entradas pretenden ser regionalismos exclusivos. Algunas son muestras de referencia contextual; no se inventa exclusividad geográfica cuando el término también se usa en otros lugares.

## Cobertura exacta

`en-US`, `en-GB`, `en-CA`, `en-AU`;  
`zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK`;  
`es-ES`, `es-MX`, `es-AR`, `es-419`;  
`fr-FR`, `fr-CA`, `fr-BE`;  
`de-DE`, `de-AT`, `de-CH`;  
`ru-RU`, `ru-UA`; `ja-JP`; `pt-BR`, `pt-PT`; `it-IT`, `it-CH`;  
`ar-EG`, `ar-SA`, `ar-MA`, `ar-AE`;  
`ko-KR`, `ko-KP`; `nl-NL`, `nl-BE`; `hi-IN`; `bn-BD`, `bn-IN`;  
`ur-PK`, `ur-IN`; `tr-TR`; `pl-PL`; `sv-SE`, `sv-FI`;  
`fa-IR`, `fa-AF`; `id-ID`; `vi-VN`; `el-GR`, `el-CY`; `he-IL`;  
`uk-UA`; `ro-RO`, `ro-MD`; `cs-CZ`; `th-TH`; `da-DK`;  
`no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`; `ta-IN`, `ta-LK`, `ta-SG`.

## Procedencia y estado

Todos los registros declaran:
- `assistant-authored-original-draft` y `writtenDirectlyInTargetLanguage: true`;
- `translatedFrom: null` y `externalTextCopied: false`;
- `sourcePolicy: no-third-party-dataset-used`;
- revisión nativa, uso regional, derechos y privacidad pendientes;
- `not-gold`, `not-empirical-corpus` y `packageIntegration: false`.

No se utilizaron corpus externos ni se copiaron textos de terceros para crear este lote. Son ejemplos originales redactados para el proyecto. No equivalen a una muestra empírica de hablantes ni demuestran distribución sociolingüística real.

## Verificación posterior a la publicación

El archivo se recuperó de GitHub `main` y se parsearon las filas JSONL:
- filas: **67**;
- etiquetas únicas: **67/67**, coincidentes exactamente con el inventario regional previo;
- identificadores únicos: **67**;
- lema y forma observada separados para permitir flexión en contexto (por ejemplo, el ejemplo ucraniano usa forma declinada);
- UTF-8: **78.864 bytes**;
- los estados de autoría, revisión pendiente y no integración se comprobaron por fila.

La verificación de estructura y cobertura no certifica que un uso sea normativo, frecuente o exclusivo. La naturalidad y las notas regionales requieren revisión por hablantes competentes.

## Límites y siguiente ampliación

1. Añadir más de una clase y más contextos por variante: diálogo, micro-narrativa, colocaciones, paradigmas y sintaxis.
2. Diferenciar las variantes con evidencia contextual, evitando que el cambio de etiqueta sea la única diferencia.
3. Revisar con hablantes competentes las entradas sensibles: dialectos árabes, chino regional, coreano del Norte, Dari, Nynorsk/Bokmål y variedades de tamil.
4. No promover estos borradores a manifiestos ni a corpus empírico/gold sin derechos, privacidad y revisión trazables.
5. Mantener separados el contenido creado, DATA-30 aprobado y RUNTIME-30 validado.

**Siguiente tarea:** crear una nueva tanda de diálogos y micro-narrativas originales para las 67 variantes, seguida de paradigmas morfológicos regionales donde existan diferencias reales que puedan describirse como candidatas.
