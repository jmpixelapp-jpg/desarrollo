# Formato propio de corpus JSONL 1.0.0 — LNG-011B.3

**Área:** 1 — Ingesta  
**Uso:** recursos `literary-corpus`, `dialogue-corpus` y `gold-evaluation`  
**Propiedad exigida:** textos escritos por el equipo o encargados con derechos directos para el proyecto  
**Estado:** validador e ingreso implementados; no hay corpus adquirido solo por la existencia de este contrato.

## 1. Principios

El archivo es UTF-8 JSON Lines: un objeto JSON completo por línea. Cada fila es un documento fuente original en una variante declarada. El texto se preserva dentro de `text`, sin normalización ni reescritura de contenido. El archivo JSONL completo se copia byte a byte al paquete y se liga mediante byteLength y SHA-256 del recurso.

No usar traducciones, adaptaciones, material sintético, muestras de tests, datos externos copiados ni obras sin permiso. Una línea estructuralmente válida no demuestra autenticidad, autoría o suficiencia legal del permiso. Las pruebas automatizadas usan fixtures sintéticos separados y nunca cuentan como adquisición.

## 2. Campos requeridos en todas las filas

| Campo | Condición |
|---|---|
| `schemaVersion` | `1.0.0` |
| `documentId` | identificador único y estable, sin datos personales |
| `variantTag` | BCP 47 canónico incluido en `targetVariantTags` del paquete |
| `script` | uno de los códigos ISO 15924 admitidos por el perfil |
| `direction` | `ltr`, `rtl`, `mixed` o `neutral`, revisado por idioma/documento |
| `genre` | género o registro específico y trazable |
| `sourceId` | proveedor/referencia estable no personal de la fuente |
| `sourceOwnerId` | titular de derechos; separado de `sourceId` cuando no coincidan |
| `rightsGrantReference` | referencia al contrato/cesión individual |
| `sourceOrigin` | exactamente `original`; traducción/adaptación/origen desconocido se rechaza |
| `recordKind` | exactamente `single-language` |
| `goldBaseLanguages` | arreglo de un elemento: código base del paquete |
| `rightsBasis` | `author-owned` o `direct-permission`; no se aceptan licencias de terceros en paquetes funcionales |
| `dataClassification` | `owned-nonpersonal` o `deidentified` |
| `piiDisposition` | `none-identified` o `redacted`; deidentified exige redacted |
| `sourceAvailable` | `true`; el documento original debe ser recuperable |
| `rightsStatus` | `approved`, con `rightsReviewReference` real |
| `privacyStatus` | `approved`, con `privacyReviewReference` real |
| `goldReviewStatus` | `pending` para literatura/diálogo; `approved` para gold |
| `goldAdjudicated` | `false` para literatura/diálogo; `true` para gold |
| `partition` | `development`, `validation` o `test` |
| `text` | texto fuente auténtico, no vacío, Unicode bien formado y dentro de límites |

El JSONL puede incluir únicamente los campos base y los extras de familia descritos a continuación. Los campos inesperados se rechazan.

### Gold — campos requeridos además de los anteriores

Cada fila `gold-evaluation` añade:
- `annotation`: objeto de anotación no vacío;
- `annotationEvidenceReference`: evidencia de revisión de esa unidad;
- `adjudicationReference`: evidencia de resolución del desacuerdo;
- `goldReviewReference`: referencia de revisión gold;
- `goldReviewerReferences`: arreglo con al menos dos revisores distintos;
- `goldReviewStatus`: `approved`;
- `goldAdjudicated`: `true`.

Las filas de literatura y diálogo deben declarar `goldReviewStatus: "pending"` y `goldAdjudicated: false`, y no pueden incluir anotaciones gold.

### Diálogo

`dialogue-corpus` añade `turnCount`, entero mayor o igual a 2 por documento.

## 3. Mínimos y separación — por variante

Para **cada variante objetivo** declarada en el manifiesto del paquete se requiere:
- al menos tres documentos auténticos y no duplicados;
- al menos tres `sourceId` independientes y al menos dos `sourceOwnerId` distintos;
- al menos dos géneros/registros;
- documentos separados en `development`, `validation` y `test` (por lo menos uno en cada partición);
- ningún `sourceId` puede aparecer en más de una partición, incluso si cambia la variante;
- el mismo `sourceId` debe conservar el mismo `sourceOwnerId` en todos los documentos/variantes.

Los tres `sourceId` deben ser independientes, no tres IDs artificiales del mismo documento. Un mismo titular puede poseer más de una fuente; por eso el mínimo de titulares es dos. Los mínimos son umbrales estructurales de admisión, no un volumen suficiente para declarar calidad de producción.

## 4. Integridad y derivación automática

`validateLanguageCorpusJsonl` comprueba:
- JSON por línea, esquema, claves, Unicode, límites e IDs únicos;
- tags canónicos exactos del catálogo y variantes objetivo;
- script/dirección, procedencia original, idioma monolingüe, derechos y privacidad aprobados;
- autorización directa y titularidad; ningún registro `synthetic` o traducido;
- duplicados exactos de texto dentro de cada variante;
- cobertura por variante, tres particiones sin fuga, fuentes/propietarios, géneros;
- turnos en diálogos y anotación/revisión/adjudicación por fila gold.

Se calculan desde los documentos las variantes realmente presentes, scripts, dirección agregada, documentos, fuentes, titulares, géneros y conteos por partición. Los metadatos opcionales de CLI deben coincidir con el resultado; no sirven para declarar cobertura que no aparece en el archivo.

Al ingresar el archivo:
1. se valida como UTF-8 JSONL antes de crear el recurso;
2. se conservan sus bytes originales, sin reserializar el JSON;
3. se calcula SHA-256 incremental del archivo completo;
4. los contadores del manifiesto se derivan de las filas;
5. la revisión del recurso permanece `pending` por defecto; un gold requiere además aprobación de dos revisores y adjudicación a nivel del manifiesto.

Límites de 1.0.0: 20.000 documentos, 64 Mi UTF-16 para el JSONL decodificado y 2 Mi UTF-16 por documento, además de los límites en bytes del paquete.

## 5. Ejemplo de estructura

Ejemplo de forma, **no corpus adquirido** (los identificadores y referencias son ilustrativos; para producción deben apuntar a expedientes reales):

`{"schemaVersion":"1.0.0","documentId":"es-obra-001-doc-01","variantTag":"es-ES","script":"Latn","direction":"ltr","genre":"novela","sourceId":"provider-source-01","sourceOwnerId":"rights-owner-01","rightsGrantReference":"grant:contract-record-001","sourceOrigin":"original","recordKind":"single-language","goldBaseLanguages":["es"],"rightsBasis":"direct-permission","dataClassification":"owned-nonpersonal","piiDisposition":"none-identified","sourceAvailable":true,"rightsStatus":"approved","rightsReviewReference":"review:rights-001","privacyStatus":"approved","privacyReviewReference":"review:privacy-001","goldReviewStatus":"pending","goldAdjudicated":false,"partition":"development","text":"[Sustituir por el documento original íntegro y autorizado.]" }`

No copiar el marcador del campo `text`. Para pasar el validador debe contener el texto original y referencias de derechos/privacidad verificables.

## 6. Ejemplo de ingreso

`npm --prefix 1 run stage:own-data -- --language es --resource-id es-literary-001 --family literary-corpus --input "/ruta/corpus-es.jsonl" --format jsonl --origin project-commissioned --rights-grant-reference "grant:contrato-autor-001" --creator-reference "creator:autor-001" --source-reference "expediente:corpus-es-001" --created-at 2026-11-30T20:00:00.000Z --privacy-status non-personal`

El manifiesto maestro conserva todas las variantes objetivo. Cada ejecución selecciona explícitamente el subconjunto del archivo con `--variant-tags`; el JSONL debe cubrir íntegramente cada etiqueta seleccionada. Los tags restantes se pueden incorporar en lotes posteriores con otro `resourceId`, y permanecen como brechas en la auditoría. El recurso utiliza como `languageTag` de metadatos la primera variante realmente observada, no una variante inventada.

## 7. Qué no acredita este validador

No confirma por sí solo que la fuente exista, que la obra sea auténtica, que autoría y cesión sean jurídicamente suficientes, que el proveedor/titular estén correctamente identificados, que la variante o género sean correctos, que la privacidad esté bien evaluada o que la anotación gold sea lingüísticamente correcta. El validador comprueba estructura y consistencia de declaraciones; las referencias deben ser auditadas por personas competentes.

**No interpreta el lenguaje ni promueve el estado de idioma.** El ingreso individual no completa las 14 familias. G-DATA-30 y la fase de interpretación LNG-012 siguen bloqueadas hasta el cierre real 30/30.


## 8. Requisitos vinculantes añadidos — LNG-011B.3

El contrato de la tabla anterior se amplía con los campos fuente/titular, origen original, tipo monolingüe, baseLanguage, clasificación, PII, disponibilidad y aprobación de derechos/privacidad por documento. Para literatura/diálogo, `goldReviewStatus` debe ser `pending` y `goldAdjudicated=false`. Para gold, cada fila requiere `annotation`, `annotationEvidenceReference`, `adjudicationReference`, `goldReviewReference`, dos `goldReviewerReferences`, `goldReviewStatus=approved` y `goldAdjudicated=true`. El recurso gold completo sigue necesitando dos revisores y adjudicación en su propio manifiesto.

Cada variante requiere al menos tres documentos originales no duplicados, tres fuentes independientes, dos titulares, dos géneros y particiones `development`, `validation` y `test` sin cruce de fuente. Una fuente no puede pasar de una partición a otra ni al cambiar de variante. El texto debe contener la escritura declarada y la dirección debe ser coherente.

`validateLanguageCorpusJsonl` devuelve `documents[]` con metadatos por documento, hash/byteLength del texto UTF-8 exacto, longitud UTF-16, derechos, privacidad, revisión gold y referencia de snapshot. El digest individual corresponde al campo `text` dentro del JSONL, no a un archivo PDF/DOCX externo. `extractionStatus=complete` solo significa aceptación directa del texto sin transformación; no afirma OCR ni extracción de un libro.

El catálogo 1.2.0 conserva separadas las formas Bokmål `nb`/`nb-NO` y Nynorsk `nn`/`nn-NO` dentro del grupo noruego `no`. Las variantes deben llevar sus propios documentos. Árabe `ar`, Urdu `ur` y Persa `fa` siguen siendo idiomas distintos aun compartiendo `Arab`/RTL. Chino `zh-Hans` y `zh-Hant` también requieren cobertura independiente.

Documento completo de formato de líneas: `docs/LANGUAGE_CORPUS_JSONL.md`. El puente de evidencia serializable a Área 3 y sus límites están en `docs/AREA1_AREA3_JSONL_EVIDENCE_BRIDGE.md`. El validador no autentica la verdad jurídica ni competencia de revisores, y no acredita por sí solo calidad nativa.


## 10. Alcance objetivo vs. cobertura observada

La salida incluye `targetVariantTags`, derivado de la entrada que procede del manifiesto vigente, además de `variantTags`, calculado a partir de los documentos presentes. Ambos deben compararse; para que la validación sea `valid`, cada variante objetivo debe tener los documentos y particiones mínimos. El futuro agregador de los 30 idiomas debe poblar `targetVariantTagsByLanguage` usando los 30 manifiestos fuente, nunca inferir el alcance a partir de documentos recibidos.

El catálogo del grupo noruego `no` contiene ahora seis etiquetas: `no`, `no-NO`, `nb`, `nb-NO`, `nn` y `nn-NO`. El número total de variantes objetivo declaradas en los 30 paquetes pasa de 93 a **97**. Siguen presentes `0/97` recursos con evidencia aceptada.


## 11. Recepción incremental por subconjunto de variantes

`targetVariantTags` del manifiesto sigue definiendo el alcance completo del paquete. Cada ejecución del staging debe pasar `--variant-tags` con el subconjunto que pretende incorporar en ese archivo JSONL; el validador exige que todas esas etiquetas estén dentro del manifiesto y que cada una tenga el mínimo de documentos, fuentes, titulares, géneros y particiones. El resto de tags sigue como brecha pendiente y se obtiene en otro lote/recurso.

El comando de un lote monovariante debe incluir `--variant-tags es-ES`. Para un lote plurivariante se usa `--variant-tags es-ES,es-MX`, pero cada variante debe cumplir los mínimos de forma independiente. Omitir `--variant-tags` se rechaza en familias corpus.

La puerta de cierre no cambia: el paquete necesita las 14 familias por todas las variantes del manifiesto. El staging incremental solo permite progreso verificable sin atribuir cobertura ausente.
