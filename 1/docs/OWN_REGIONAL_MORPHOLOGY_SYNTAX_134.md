# Morfología y sintaxis candidatas para 67 variantes regionales

**Lote:** `OWN-REGIONAL-MORPH-SYNTAX-134-2026-12-01` · **Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Archivo:** `data/own-language-packs/drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl`  
**Commit del archivo:** `73d4b8065c9b8fe3b969d36fe23d5785184a75e9`

## Contenido producido

Se añadieron **134 registros**, exactamente dos para cada una de las **67 variantes regionales adicionales**:

| Familia | Registros | Contenido |
|---|---:|---|
| Morfología | 67 | Paradigmas flexivos o construcciones analíticas de número, persona, caso, género, definitud o formas verbales, según la lengua. |
| Sintaxis | 67 | Oraciones originales con subordinada y principal; relación candidata y spans UTF-16 del nexo y las dos cláusulas. |
| **Total** | **134** | **2 registros × 67 tags** |

No se fuerza una flexión nominal donde la lengua expresa cantidad mediante clasificadores, cuantificadores, reduplicación u otros recursos analíticos. Las entradas para etiquetas amplias o de escritura (por ejemplo `zh-Hans`, `zh-Hant`, `nb` y `nn`) son muestras asociadas al tag, no una afirmación de que exista una diferencia dialectal propia en cada forma.

## Tags cubiertos

`ar-AE` · `ar-EG` · `ar-MA` · `ar-SA` · `bn-BD` · `bn-IN` · `cs-CZ` · `da-DK` · `de-AT` · `de-CH` · `de-DE` · `el-CY` · `el-GR` · `en-AU` · `en-CA` · `en-GB` · `en-US` · `es-419` · `es-AR` · `es-ES` · `es-MX` · `fa-AF` · `fa-IR` · `fr-BE` · `fr-CA` · `fr-FR` · `he-IL` · `hi-IN` · `id-ID` · `it-CH` · `it-IT` · `ja-JP` · `ko-KP` · `ko-KR` · `nb` · `nb-NO` · `nl-BE` · `nl-NL` · `nn` · `nn-NO` · `no-NO` · `pl-PL` · `pt-BR` · `pt-PT` · `ro-MD` · `ro-RO` · `ru-RU` · `ru-UA` · `sv-FI` · `sv-SE` · `ta-IN` · `ta-LK` · `ta-SG` · `th-TH` · `tr-TR` · `uk-UA` · `ur-IN` · `ur-PK` · `vi-VN` · `zh-CN` · `zh-HK` · `zh-Hans` · `zh-Hans-CN` · `zh-Hant` · `zh-Hant-HK` · `zh-Hant-TW` · `zh-TW`

## Trazabilidad y clasificación

Cada registro contiene `entryId` único, lote, `languageCode`, `languageTag` y `variantTag` exactos, escritura ISO 15924, dirección, familia y clase. Los paradigmas contienen lema, categoría gramatical, formas, rasgos y ejemplos. Las oraciones sintácticas contienen el texto completo, relación candidata y offsets UTF-16 calculados sobre la cadena.

Todo el contenido está marcado como `assistant-authored-original-draft`, redactado directamente en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. La revisión nativa/regional, derechos y privacidad permanecen pendientes; los datos son `not-gold`, `not-empirical-corpus` y `packageIntegration: false`.

## Verificación posterior a la publicación

El archivo se recuperó nuevamente desde la rama `main` y se procesó:

- JSONL parseable: **134/134**.
- Tags únicos: **67/67**, coincidentes con las 67 etiquetas regionales objetivo.
- IDs únicos: **134/134**.
- Cobertura por tag: **2 registros, uno de morfología y uno de sintaxis**.
- Spans UTF-16 de nexo, subordinada y principal: **PASS** (reconstrucción por `sentence.slice(startUtf16, endUtf16)`).
- Bytes UTF-8: **187,712**.
- SHA-256: `9df05f35e56766c31e087dc35c91221de55f9f3fb3d4353605413318b6662015`.

Estas comprobaciones demuestran estructura, cobertura e integridad, no corrección lingüística humana ni representatividad de una comunidad.

## Límites pendientes

1. Revisar cada paradigma, ejemplo y etiqueta de caso/tiempo/persona con especialistas o hablantes competentes de la variedad correspondiente.
2. Revisar especialmente árabe dialectal, persa/dari, coreano del Norte, chino por escritura/región, Nynorsk/Bokmål, bengalí, tamil y usos coloquiales.
3. Corregir o retirar candidatos que no sean naturales, que mezclen registros o que no correspondan al tag declarado.
4. Obtener revisión de derechos y privacidad antes de incorporar cualquier recurso a un paquete funcional.
5. Para gold se requieren revisores independientes, adjudicación y trazabilidad; este lote no es gold ni corpus humano.

## Próximo trabajo

Ampliar los 30 idiomas base con nuevos fenómenos verbales, concordancia, derivación, subordinación causal, condicional, relativa y completiva; después continuar con nuevas muestras regionales diferenciadas. No cambiar solo el tag de un mismo texto y no declarar normas regionales sin evidencia.
