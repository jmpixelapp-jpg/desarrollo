# Contrato de evidencia de corpus — productor Área 1 → aceptación Área 3

**Estado:** propuesta de DTO consumidor; no modifica ni presupone cambios en Área 1.  
**Consumidor:** `src/multilingual-corpus-readiness.ts`  
**Versión del evaluador readiness:** 0.3.0

## Propósito y frontera de confianza

Área 1 produce adquisición, lectura, decodificación, segmentación, offsets, hashes y manifiesto. Área 3 recibe evidencia serializada y evalúa si un idioma alcanza el umbral de preparación para revisión independiente.

El evaluador de Área 3 no abre archivos, no descarga fuentes, no recalcula hashes, no certifica derechos ni autentica revisores. El resultado `candidate-ready` significa exclusivamente que las declaraciones recibidas cumplen la estructura y los umbrales. **No equivale a VALIDATED-ACQUISITION ni a corpus auténtico certificado.**

## Mapeo desde el manifiesto LNG-003D 1.0.0 (versión observada en manifiestos)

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


## Ampliación de campos obligatorios para readiness 0.2.0 — 2026-11-30

Área 3 exige conservar desde el manifiesto de Área 1 `kind`, `goldBaseLanguages`, `rightsBasis`, `dataClassification` y `piiDisposition` en el DTO de consumo:

| DTO Área 3 | Manifiesto Área 1 | Regla |
|---|---|---|
| recordKind | kind | Solo `single-language` cuenta como corpus monolingüe |
| goldBaseLanguages | goldBaseLanguages | Debe coincidir exactamente con el idioma evaluado |
| rightsBasis | rightsBasis | Se rechaza `synthetic` |
| dataClassification | dataClassification | Se rechaza `synthetic` |
| piiDisposition | piiDisposition | `deidentified` requiere `redacted` |

La clasificación `owned-nonpersonal` exige `author-owned` o `direct-permission`; `public-nonpersonal` exige `public-domain` u `open-license`. Estos controles son estructurales y no certifican validez jurídica.

**Bloqueos pendientes del productor:** el manifiesto 1.0.0 (observado) no declara independientemente `sourceOrigin` ni evidencia explícita de `goldAdjudicated`. Área 1 debe aportar attestations versionadas y verificables. Dos referencias de revisores no prueban adjudicación. Separar proveedor de la fuente y titular de derechos cuando sean entidades distintas.

La sintaxis BCP 47 se valida sin consultar el registro IANA; el formato ISO 15924 se valida sin comprobar pertenencia a un release del registro. `candidate-ready` sigue significando preparado para revisión independiente, nunca adquisición certificada. Ver `docs/VALIDACION_ESTRICTA_EVIDENCIA_CORPUS.md`.


## Ampliación de alcance gold por unidad — consumidor Área 3 v0.3.0

Para evaluar interpretación en test, el manifiesto de corpus no basta: el productor/revisor debe emitir una unidad explícita por combinación documento/fenómeno con:
- `recordId`, `language`, `phenomenon` y estado de ejecución `analyzed` o `abstained`;
- `goldReviewStatus`: `adjudicated` o `pending`;
- `goldReviewerReferences`: al menos dos referencias distintas y trazables;
- `goldAdjudicated`: booleano coherente con `goldReviewStatus`;
- motivo obligatorio cuando la unidad se abstiene.

Una unidad `adjudicated` con cero spans gold representa un negativo exhaustivamente revisado para ese fenómeno/documento. Una unidad `pending` no puede contabilizarse como gold medido. No inferir revisión exhaustiva a partir de una lista vacía de anotaciones. Las anotaciones positivas siguen requiriendo sus spans, etiquetas, dos revisores y adjudicación propios.

**Responsabilidad:** Área 1 exporta procedencia, texto, offsets, digest e inventario de unidades; revisores competentes adjudican el alcance gold; Área 3 valida el DTO y calcula métricas. No se presupone que Área 1 ya emita estos campos ni se modifica su contrato unilateralmente. Antes de integrar la serialización, acordar versión del DTO en las tres áreas.


## Controles de identidad documental y duplicación de contenido — readiness 0.3.0

El consumidor agrupa todas las evidencias por `sourceDocumentId` antes de contar documentos independientes:

- Un documento fuente debe conservar propietario, referencia y digest del original consistentes en todos sus registros/extractos.
- Si un mismo `sourceDocumentId` aparece en más de una partición, se rechazan **todos** los registros de ese documento; no solo el registro que revela la fuga.
- Dos identificadores documentales distintos que declaren el mismo SHA-256 del original se rechazan como contenido fuente duplicado.
- Dos identificadores documentales distintos que declaren el mismo SHA-256 del texto canónico también se rechazan como contenido canónico duplicado.
- Los registros afectados no contribuyen al umbral de documentos, fuentes, géneros ni particiones.

Estos controles detectan duplicaciones declaradas en el DTO; no recalculan hashes ni prueban que el productor haya aplicado SHA-256 al archivo correcto. La verificación criptográfica independiente sigue siendo responsabilidad de la revisión de originales y de Área 1. Los registros múltiples de un mismo documento pueden compartir el digest del original, pero solo cuentan como un documento y deben conservar metadatos fuente consistentes.


## Alcance explícito por variante — readiness 0.4.0

El evaluador acepta ahora un campo opcional de nivel superior:

`targetVariantTagsByLanguage`: mapa de código base a lista no vacía de tags BCP 47 objetivo. El productor debe poblarlo desde `targetVariantTags` del manifiesto vigente de cada paquete, sin copiar una lista inventada ni asumir que el código base cubre todas las variantes.

Ejemplo estructural (solo ilustrativo, no evidencia de adquisición):

```json
{
  "targetVariantTagsByLanguage": {
    "es": ["es-ES", "es-MX", "es-AR", "es-419"]
  }
}
```

Cuando se declara el alcance:
- cada registro aceptado debe pertenecer a una variante declarada;
- el reporte enumera `targetVariantTags`, `coveredVariantTags` y `missingVariantTags`;
- `variantCoverage.status` es `complete` únicamente si todas las variantes declaradas aparecen en documentos independientes aceptados;
- cada variante ausente añade `missing-target-variant:<tag>` y evita `candidate-ready` para ese idioma.

Si el productor omite el mapa, el estado es `not-scoped`: no se afirma cobertura regional completa y se conserva compatibilidad con DTOs anteriores. El alcance de variantes es explícito y debe derivarse del registro maestro de Área 1; no se deduce de la lista de registros observados.


## Puerta obligatoria de alcance de variantes — readiness 0.5.0

A partir de readiness 0.5.0, declarar `targetVariantTagsByLanguage` es requisito para que un idioma alcance `candidate-ready`. La omisión produce el bloqueo `target-variant-scope-not-declared` y `variantCoverage.status = not-scoped`. Para obtener un resultado `candidate-ready-30`, el productor debe proporcionar el alcance explícito para los 30 idiomas, extraído de los manifiestos vigentes de Área 1.

La compatibilidad de lectura de DTOs antiguos se mantiene, pero los datos antiguos sin alcance no superan la Puerta A. El mapa de variantes no debe generarse a partir de los tags observados en los propios registros: eso ocultaría variantes no adquiridas. Esta validación no inventa variantes ni prueba su representatividad; exige que el productor entregue el inventario rector.

## Solicitud de ruta aislada para corpus externos de voz — Common Voice 27.0

Área 3 creó `docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md`. El intake de paquetes propios no debe usarse para Common Voice: ese staging requiere recursos creados por el equipo o encargados con derechos a favor del proyecto. Se solicita a Área 1 confirmar/proponer una ruta DTO independiente `external-evaluation-only`, fuera de `own-language-packs`, para MP3+TSV, release/locale/licencia, hashes, integridad de pares, separación de hablantes/prompts y privacidad. La solicitud no implica que la ruta exista ni que Área 1 la haya aprobado.

El DTO externo debe distinguir dataset/release/locale, fuente, waiver CC0 de textos, licencia exacta, digest de medios/transcripciones, métricas de pares huérfanos/duplicados, particiones y controles anti-reidentificación. Excluir datos demográficos. Área 3 solo podrá admitirlo para evaluación externa de voz, nunca como corpus literario ni para cerrar G-DATA-30.

## Corrección de condiciones de acceso — Common Voice 27.0

Las fichas de Mozilla Data Collective consultadas para Common Voice 27.0 incluyen prohibición de identificar hablantes y de re-host/re-share. CC0-1.0 no debe tratarse como autorización automática para crear un espejo, repositar o redistribuir el dataset. Véase `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md` y el addendum de `docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md`.

Antes de cualquier evaluación, el productor debe obtener aclaración escrita del steward por locale/release sobre acceso y procesamiento permitido. No se debe crear almacenamiento compartido ni staging local persistente. Si se autoriza explícitamente procesamiento local temporal, mantener entorno privado, restringido y con política de retención/eliminación. El DTO externo debe declarar por evidencia `rehHostingAllowed`, `redistributionAllowed`, `localProcessingAllowed` y `retentionPolicyReference`; no inferirlos de la etiqueta CC0. Sin aclaración: `blocked-terms-review`.

## Rectificación Common Voice — acceso MDC y uso computacional

La auditoría actualizada establece que Common Voice puede usarse computacionalmente bajo CC0, con acceso a datasets exclusivamente por MDC y prohibición de espejar/redistribuir y de identificar hablantes. No se exige una aclaración individual del steward como regla general cuando el uso ordinario está cubierto por términos oficiales. Cualquier evaluación debe evitar crear un espejo, no usar el intake `stage:own-data`, no incorporar a `own-language-packs`, y revisar la ficha/condiciones específicas del locale. Si la operación técnica implica persistencia o transferencia que pueda constituir re-hosting, detenerse y revisar los términos antes de ejecutar.

## LNG-011C.2 — locales v27.0 y conciliación de variantes

La auditoría `docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md` documenta un locale Scripted Speech 27.0 para cada uno de los 30 idiomas base. Es evidencia catalográfica externa, no evidencia de corpus propio ni cobertura aceptada de las 93 variantes. Los locales `zh-CN`, `zh-HK`, `zh-TW`, `sv-SE`, `nb-NO` y `nn-NO` deben conservarse literalmente; no mapearlos a variantes de script o tags de manifiesto sin validación lingüística. Se pide a Área 1 resolver el alcance noruego y el mapeo de locales chinos.

No se descargó ningún dataset, no se emitió DTO y no se generó hash. La ruta externa sigue propuesta/pending; no usar el intake propio ni persistir/re-hostear copias.


## Reconciliación contra los 30 manifiestos actuales — 2026-11-30

La inspección directa de los 30 archivos `1/data/own-language-packs/packages/<lang>/manifest.json` encontró `schemaVersion: 1.0.0`, `packageVersion: 0.0.0` y `resources: []` en todos. Por ello, el mapeo anterior describe campos esperados del contrato y no una recepción disponible hoy. No hay recursos que puedan transformarse a `MultilingualCorpusRecordEvidence`.

Además, el manifiesto `no` declara seis tags (`no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`), mientras el snapshot de Área 3 tiene dos. La discrepancia no se resuelve aquí: requiere decisión del dueño del catálogo. Ver `docs/AUDITORIA_MANIFIESTOS_AREA1_30_IDIOMAS_2026-11-30.md` para el inventario 30/30.

**Acción requerida a Área 1:** confirmar versión contractual y publicar DTO versionado de recepción con evidencia por recurso. No asumir que los campos de la tabla están presentes en los manifiestos 1.0.0, ni construir DTOs vacíos o sintéticos para aparentar cobertura.


## Adaptador implementado para lotes JSONL incrementales — 2026-12-01

Se añadió `src/multilingual-corpus-area1-jsonl-adapter.ts`, exportado desde `src/index.ts`. Su función `adaptArea1CorpusJsonlBatch(batch, manifestTargetVariantTagsByLanguage)` consume el resultado serializado de Área 1 (`schemaVersion=1.0.0`, `status=valid`, `baseLanguage`, `targetVariantTags`, `documents[]`) y genera la entrada del evaluador de Área 3.

**Separación obligatoria de alcances:**

- `batch.targetVariantTags` representa exclusivamente las variantes incluidas en ese lote incremental.
- `manifestTargetVariantTagsByLanguage` debe contener el alcance completo leído de los 30 manifiestos vigentes.
- El adaptador exige exactamente 30 idiomas, rechaza tags del lote que no estén en el manifiesto y rechaza documentos cuyo idioma/variante no coincida con el lote.
- No infiere cobertura para las demás variantes, no rellena documentos, no crea hashes ni convierte revisiones pendientes en aprobadas.
- El adaptador solo transforma los campos ya emitidos por el validador de Área 1. El readiness posterior sigue aplicando los controles de derechos, privacidad, originalidad, integridad, duplicación, particiones, revisión gold y cobertura.

El tipo de Área 3 ahora modela `goldReviewReference` como opcional, porque Área 1 solo lo emite cuando existe revisión gold aprobada. La ausencia del campo no se sustituye por una referencia inventada; el readiness mantiene el bloqueo si gold no está aprobado.

Pruebas del adaptador: `tests/multilingual-corpus-area1-jsonl-adapter.test.mjs`. Los fixtures de esa suite son datos sintéticos de prueba y nunca se contabilizan como corpus adquirido.

**Límite actual:** el adaptador está implementado para el contrato JSONL 1.0.0 documentado, pero aún no se ha recibido un lote real de Área 1 para ejecutar una validación end-to-end de adquisición. Tampoco cubre OCR/EPUB/DOCX, anotaciones gold por fenómeno ni otros formatos; esos requieren DTOs específicos.


## Reconciliación cerrada del catálogo completo de variantes — Área 3

El adaptador incremental compara ahora el conjunto completo de etiquetas de los 30 manifiestos recibidos contra la instantánea auditada en `src/multilingual-corpus-target-variants.ts`. Rechaza tanto tags ausentes como tags inesperados, aunque el lote incremental en sí solo contenga una variante válida. Esto evita que una lista de manifiestos incompleta o desactualizada reduzca silenciosamente el objetivo de cobertura.

Cuando Área 1 cambie legítimamente el catálogo, el flujo debe detenerse: auditar los 30 manifiestos, revisar el cambio de alcance, actualizar la instantánea de Área 3 y sus pruebas/documentación en el mismo cambio coordinado. No se debe relajar la comparación para aceptar un alcance desconocido.

La comparación solo comprueba consistencia de catálogo; no acredita que existan documentos, autores, permisos ni datos reales. Las pruebas usan fixtures sintéticos de software y no cuentan como adquisición.


## Validación de consistencia del lote incremental — Área 3

El adaptador JSONL 1.0.0 ahora rechaza un lote marcado como válido si no contiene documentos. También exige que `targetVariantTags` sea exactamente el conjunto de variantes que aparecen en `documents`: no se permite declarar una variante sin evidencia ni omitir una variante presente en el lote.

Esta comprobación es deliberadamente local al lote incremental. El alcance total de las 97 variantes sigue viniendo de los 30 manifiestos completos y se contrasta por separado con la instantánea auditada. Un lote válido solo acredita que su declaración y sus documentos son coherentes; no prueba autenticidad, autoría, derechos, revisión lingüística ni recepción humana. La puerta readiness posterior conserva esos controles y el estado global permanece bloqueado sin evidencia verificable.

Se añadieron pruebas para lote vacío, variante declarada sin documentos, documento con variante no declarada y lote que contiene dos variantes realmente representadas. Todos los fixtures son sintéticos de software.
