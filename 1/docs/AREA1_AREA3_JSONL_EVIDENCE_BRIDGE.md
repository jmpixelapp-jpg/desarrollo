# Puente de evidencia de corpus JSONL — Área 1 → Área 3

**Versión:** 0.1.0  
**Productor:** Área 1, JSONL 1.0.0 (`validateLanguageCorpusJsonl`)  
**Consumidor previsto:** readiness de corpus de Área 3 0.5.0  
**Estado:** contrato de mapeo documentado; todavía no hay un adaptador E2E ni corpus reales aprobados.

## 1. Qué produce Área 1

Al validar un JSONL válido, el resultado incluye `documents[]`, una fila sin el texto completo que preserva:
- identidad documental estable y variante BCP 47 exacta;
- alcance `targetVariantTags` completo copiado del manifiesto vigente, separado de las variantes presentes;
- código base del paquete, escritura declarada presente en el texto, dirección y género;
- `sourceId` como proveedor/referencia y `sourceOwnerId` como titular;
- origen original, registro monolingüe y base language;
- clasificación de datos, PII, disponibilidad y derechos/privacidad aprobados con referencias;
- partición `development`/`validation`/`test`;
- SHA-256 y byteLength del texto UTF-8 exacto, SHA/byteLength canónicos idénticos y longitud UTF-16;
- revisión gold, dos revisores y adjudicación por documento cuando el recurso sea `gold-evaluation`;
- estados `sourceDigestStatus=verified`, `canonicalDigestStatus=verified`, `extractionStatus=complete` y snapshot de texto por hash.

El archivo JSONL completo se preserva byte a byte dentro del paquete y su recurso tiene SHA-256/byteLength propios en el manifiesto.

## 2. Mapeo propuesto a `MultilingualCorpusRecordEvidence` de Área 3

| Área 3 | Evidencia JSONL Área 1 |
|---|---|
| `recordId` | `documentId` |
| `sourceDocumentId` | `documentId` |
| `sourceOwnerId` | `sourceOwnerId` |
| `sourceReference` | `sourceId` |
| `language` | `baseLanguage` del resultado |
| `variantTag` | `variantTag` |
| `targetVariantTagsByLanguage[baseLanguage]` | `targetVariantTags` del paquete vigente |
| `scripts` | arreglo con `script` |
| `genre` | `genre` |
| `partition` | `partition` |
| `sourceOrigin` | `original` |
| `recordKind` | `single-language` |
| `goldBaseLanguages` | código base único del recurso |
| `rightsBasis` | `author-owned` o `direct-permission` |
| `dataClassification` | `owned-nonpersonal` o `deidentified` |
| `piiDisposition` | `none-identified` o `redacted` |
| `sourceAvailable` | `true`, el texto original está contenido y preservado en el JSONL |
| `sourceSha256` / `sourceByteLength` | hash/tamaño UTF-8 del texto fuente exacto |
| `canonicalTextSha256` / longitud | hash/tamaño/UTF-16 del mismo texto, sin normalización |
| `rightsStatus` / referencia | campos por documento |
| `privacyStatus` / referencia | campos por documento |
| `goldReviewStatus` / revisores / adjudicación | campos por documento; `pending` para corpus literario/diálogo |
| `sourceDigestStatus` / `canonicalDigestStatus` | `verified`, calculados por el validador |
| `extractionStatus` | `complete` para texto original ingresado directamente, sin transformación |
| `snapshotReference` | `jsonl-text:{documentId}:{sha256}` |

No se copian los valores a mano: el futuro adaptador debe consumir las propiedades tipadas del resultado de validación.

## 3. Reglas de uso y límites de confianza

1. **Solo texto plano original ingresado directamente.** Los hashes por documento se calculan sobre el valor UTF-8 del campo `text`. No equivalen al hash de un archivo PDF/DOCX/EPUB original distinto. Si la fuente proviene de un libro maquetado, OCR, PDF o DOCX, su archivo debe registrarse con el pipeline de formato correspondiente, y el adaptador debe usar el hash, byteLength, snapshot, offsets y estado de extracción reales; no sustituirlos por el hash del texto JSONL.
2. `extractionStatus=complete` describe aceptación directa y sin transformación del campo `text`. No afirma que se ejecutó OCR, un parser de libro ni que se recuperó todo el contenido de una obra externa.
3. `sourceAvailable=true` significa que el texto literal suministrado está disponible en el propio recurso JSONL. El revisor aún debe comprobar el original y el expediente de derechos cuando exista material de origen adicional.
4. `rightsStatus=approved` y `privacyStatus=approved` son attestations referenciadas. El código no autentica firmas, identidades, competencia jurídica ni cumplimiento de custodia.
5. Para `literary-corpus` y `dialogue-corpus`, `goldReviewStatus=pending`; esas filas no deben convertirse en muestras gold de Área 3. El paquete `gold-evaluation` exige revisión aprobada y adjudicación por documento y por recurso.
6. `annotation` y sus referencias permanecen en la fila JSONL original; `documents[]` es un DTO de identidad/procedencia/readiness, no exporta todavía spans gold por fenómeno, offsets de anotación ni alcance negativo exhaustivo. El puente de unidades de Área 3 requiere otra versión/DTO.
7. El resultado del validador es un candidato estructural, no la certificación humana final ni `VALIDATED-ACQUISITION`.

## 4. Estado inter-áreas

La documentación de Área 3 0.5.0 exige explícitamente cobertura de todas las variantes objetivo por idioma, y sus umbrales requieren original disponible, hash de fuente/canónico, extracción completa, revisión de derechos/privacidad y gold adjudicado. El resultado JSONL actual suministra una parte de esos campos para corpus de texto original, pero no sustituye los informes de extracción de archivos ricos ni el DTO gold por fenómeno.

Antes de conectar este resultado a Área 3, acordar el `schemaVersion` y producir pruebas contractuales serializadas de ambos lados. No modificar `2/` o `3/` desde esta área.

## 5. Puertas globales sin promoción

Este contrato y sus fixtures no agregan obras reales. Los paquetes siguen `0/30 READY_OFFLINE`; G-DATA-30 permanece bloqueada. LNG-012/interpretación no debe comenzar como prioridad hasta que se complete la adquisición auténtica y verificable para los 30 idiomas y variantes requeridos.


## 6. Reconciliación de alcance — 97 variantes objetivo

La auditoría previa de Área 3 contó 93 etiquetas objetivo en los 30 manifiestos. Área 1 añadió las cuatro etiquetas noruegas `nb`, `nb-NO`, `nn` y `nn-NO` al paquete `no`, por lo que el total esperado es ahora 97. El adaptador global deberá reconstruir `targetVariantTagsByLanguage` leyendo los 30 manifiestos vigentes, no copiando un mapa fijo ni usando solo etiquetas observadas. Las variantes noruegas siguen sin recursos y por tanto su cobertura continúa 0/97.
