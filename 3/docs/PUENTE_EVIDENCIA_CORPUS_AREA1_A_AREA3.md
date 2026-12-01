# Contrato de evidencia de corpus — productor Área 1 → aceptación Área 3

**Estado:** propuesta de DTO consumidor; no modifica ni presupone cambios en Área 1.  
**Consumidor:** `src/multilingual-corpus-readiness.ts`  
**Versión del evaluador:** 0.1.0

## Propósito y frontera de confianza

Área 1 produce adquisición, lectura, decodificación, segmentación, offsets, hashes y manifiesto. Área 3 recibe evidencia serializada y evalúa si un idioma alcanza el umbral de preparación para revisión independiente.

El evaluador de Área 3 no abre archivos, no descarga fuentes, no recalcula hashes, no certifica derechos ni autentica revisores. El resultado `candidate-ready` significa exclusivamente que las declaraciones recibidas cumplen la estructura y los umbrales. **No equivale a VALIDATED-ACQUISITION ni a corpus auténtico certificado.**

## Mapeo desde el manifiesto LNG-003D 1.1.0

| DTO de Área 3 | Evidencia actual de Área 1 | Estado |
|---|---|---|
| recordId | recordId | directo |
| sourceDocumentId | sourceDocumentReference + sourceRevision | derivado estable por productor; no usar offset como identidad del documento |
| sourceOwnerId | rightsHolderReference / proveedor de origen | requiere decisión explícita: titular y proveedor pueden ser distintos |
| sourceReference | sourceDocumentReference + provenance.sourceReference | directo/compuesto |
| language | goldBaseLanguages (exactamente una lengua para registros monolingües) | directo |
| variantTag | goldVariantTags | directo; mantener BCP 47 |
| scripts | observedScripts | directo |
| genre | genre | directo; debe ser específico y comparable |
| partition | partition | directo |
| sourceOrigin | no existe campo explícito que distinga texto originalmente escrito de traducción | **bloqueo de contrato** |
| sourceAvailable | referencia recuperable y custodia del original | requiere attestation de custodia |
| sourceSha256 / sourceByteLength | contentSha256 / byteLength y resultado verifyLanguageCorpusDigest | directo + resultado de verificación |
| canonicalTextSha256 / longitudes | campos canonicalText* y evaluación de partición | directo + resultado de evaluación |
| rightsStatus / rightsReviewReference | rightsReview global y derechos por registro | directo con referencias verificables |
| privacyStatus / privacyReviewReference | privacyReview global | directo |
| goldReviewStatus / goldReviewerReferences | goldReview | directo |
| goldAdjudicated | adjudicationNote opcional; no existe booleano explícito de adjudicación | **bloqueo de contrato** si no hay evidencia de adjudicación |
| sourceDigestStatus | verifyLanguageCorpusDigest | resultado del productor |
| canonicalDigestStatus | evaluación del texto canónico | resultado del productor |
| extractionStatus | reporte de cobertura/omisiones del lector | requiere estado explícito por documento |
| snapshotReference | identidad de snapshot serializado, revisión y digest | requiere referencia estable del snapshot |

## Requisitos de productor que deben confirmarse

1. Distinguir texto original de traducción, paráfrasis, adaptación o texto paralelo. No inferir originalidad de la etiqueta de idioma.
2. Separar identificador de proveedor/fuente del titular de derechos; registrar ambos cuando difieran.
3. Emitir estado de disponibilidad recuperable del original y política de custodia/retención.
4. Emitir estado de extracción por documento: completa, parcial o fallida, con conteo de bloques/segmentos y omisiones.
5. Registrar adjudicación gold de idioma base, variante, script, dirección y mezcla; referencias a dos revisores independientes.
6. Verificar hash y tamaño del original con el flujo de bytes original y hash/longitud del texto canónico exacto.
7. Mantener particiones por documento fuente: un mismo documento no puede aparecer en development, validation y test.
8. Exportar un DTO JSON serializable y versionado; no requiere que Área 3 importe módulos privados de Área 1.

## Umbral inicial por idioma

- 3 documentos originales independientes como mínimo;
- 2 propietarios/proveedores de fuente independientes;
- 2 géneros/registros;
- development, validation y test, con documentos fuente disjuntos;
- derechos y privacidad aprobados;
- dos revisores gold distintos y adjudicación;
- original disponible, digest original/canónico verificado y extracción completa.

Si no se cumple, Área 3 devuelve parcial o bloqueado y enumera las razones. No rebaja umbrales de forma automática.

## Límites

El DTO puede contener afirmaciones falsas o desactualizadas si el productor no las verifica. Los campos de estado son evidencia declarada, no una firma criptográfica ni prueba legal. La certificación final exige revisar los originales, sus licencias, las constancias de custodia y el trabajo de anotación por un responsable autorizado.
