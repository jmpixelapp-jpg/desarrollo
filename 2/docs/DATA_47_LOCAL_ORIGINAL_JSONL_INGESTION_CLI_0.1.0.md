# DATA-47 — importación local de corpus original JSONL (CLI 0.1.0)

**Área:** 2 — adquisición de corpus narrativo propio  
**Paquete:** 0.12.98  
**Implementación:** `scripts/ingest-source-corpus-jsonl.mjs`  
**Pruebas:** `tests/ingest-source-corpus-jsonl-cli.test.mjs`  
**Motor:** `src/source-corpus-jsonl-ingestion.ts`

## Propósito

Exponer una entrada local y ejecutable para recibir documentos originales escritos por el proyecto en un idioma y sus variantes. Cada documento conserva su identidad, fuente, titular, género, partición, variante y referencias de derechos/privacidad. El importador delega toda la extracción a la API JSONL propia de Área 2 y emite recibos agregados sin devolver los manuscritos.

## Ejecución

Desde la raíz del repositorio:

```sh
npm --prefix 2 run ingest:source-corpus-jsonl -- --manifest ./manifests/es-literary.json --input ./corpus/es-literary.jsonl --pretty
```

Para guardar el informe en un archivo nuevo (no sobrescribe uno existente):

```sh
npm --prefix 2 run ingest:source-corpus-jsonl -- --manifest ./manifests/es-literary.json --input ./corpus/es-literary.jsonl --output ./reports/es-literary-ingestion.json
```

Se admite `--input -` para recibir JSONL desde `stdin`. El manifiesto debe ser un archivo local. Los bytes del JSONL se leen como UTF-8 estricto, sin BOM y sin sustitución de secuencias inválidas. Límite del recurso JSONL: 64 MiB; límite del manifiesto: 1 MiB. Las rutas de manifiesto y corpus deben ser archivos regulares, no enlaces simbólicos. La salida de informe se crea con modo privado y con creación exclusiva para impedir sobrescritura.

## Contrato del manifiesto

El JSON del manifiesto tiene estas claves de primer nivel:

- `schemaVersion`: `1.0.0`.
- `projectId`: identificador del proyecto.
- `baseLanguage`: uno de los 30 códigos base.
- `targetVariantTags`: lista completa y exacta de tags del catálogo local para ese idioma (no solo el tag del lote actual).
- `resource`: metadatos del lote JSONL.

Ejemplo abreviado para un lote español:

```json
{
  "schemaVersion": "1.0.0",
  "projectId": "motor-literario-local",
  "baseLanguage": "es",
  "targetVariantTags": ["es", "es-ES", "es-MX"],
  "resource": {
    "resourceId": "es-literary-001",
    "family": "literary-corpus",
    "relativePath": "corpus/es-literary-001.jsonl",
    "languageTag": "es-ES",
    "variantTags": ["es-ES"],
    "observedScripts": ["Latn"],
    "direction": "ltr",
    "origin": "project-authored",
    "rightsHolderReference": "project",
    "rightsGrantReference": "rights-record-es-001",
    "creatorReference": "creator-record-es-001",
    "sourceReference": "source-record-es-001",
    "createdAt": "2026-12-02T00:00:00.000Z",
    "privacyStatus": "non-personal",
    "review": {
      "status": "pending",
      "reviewerReferences": [],
      "evidenceReference": "review-pending-es-001"
    }
  }
}
```

El formato del recurso y los campos derivados `byteLength` y `sha256` se calculan desde los bytes reales de entrada; no se aceptan valores aportados manualmente para esos dos campos. `resource.variantTags` enumera las variantes presentes en el recurso; cada `document.variantTag` debe estar en ese subconjunto y en el catálogo objetivo completo.

## Registro JSONL por documento

Cada línea JSON es un documento independiente y monolingüe. Campos obligatorios, además de `schemaVersion: "1.0.0"`:

- `documentId`, `variantTag`, `script`, `direction`, `genre`.
- `sourceId`, `sourceOwnerId`, `partition` (`development`, `validation` o `test`).
- `text`, `sourceOrigin: "original"`, `recordKind: "single-language"`, `goldBaseLanguages: ["<idioma-base>"]`.
- `rightsBasis: "author-owned"`, `dataClassification`, `piiDisposition`, `sourceAvailable: true`.
- `rightsStatus: "approved"`, `rightsGrantReference`, `rightsReviewReference`.
- `privacyStatus: "approved"`, `privacyReviewReference`.
- `goldReviewStatus: "pending"`, `goldAdjudicated: false` para lotes literarios y dialogales.

Para `dialogue-corpus` se requiere además `turnCount`. Los recursos de literatura/diálogo no pueden declarar anotaciones gold adjudicadas. La familia `gold-evaluation` queda fuera de este CLI y conserva su flujo de revisión y adjudicación específico.

## Controles y significado de la salida

El importador calcula SHA-256 y longitud UTF-8 del archivo exacto, valida su correspondencia con el texto decodificado, exige UTF-8 bien formado, y rechaza material traducido/adaptado/de terceros, variantes incompatibles, IDs o textos duplicados, fuentes cruzadas entre particiones y cambios de titular de una fuente. Por documento ejecuta el observador integrado y devuelve recibos con hash del texto, longitud, estado completo/parcial, familias extraídas, advertencias y omisiones; no devuelve el texto original.

El mínimo estructural por variante que evalúa el motor es: 3 documentos, 3 fuentes independientes, 2 titulares distintos, 2 géneros/registros, presencia de las tres particiones y extracción completa. Cumplir ese mínimo es un control estructural, no prueba por sí solo calidad lingüística ni revisión nativa.

- `review.status: "pending"` se conserva como pendiente. La extracción observada no lo convierte en aprobado.
- Una revisión declarada `approved` exige referencias de al menos dos revisores, fecha UTC canónica y adjudicación; aun así, esta ruta informa `caller-attested-not-authenticated`. No autentica identidades ni firmas.
- El informe tiene `sourceTextIncluded: false`, `sourceCorpusPersisted: false` y `gateEffect: "none"`. Los documentos JSONL se leen y procesan en memoria; no se copian a la carpeta, no se publican en el informe y no se alteran.
- Los identificadores/referencias del manifiesto deben apuntar a expedientes reales del proyecto al usarlo productivamente. Los valores `qa-*` de los tests son fixtures sintéticos y no son expedientes reales.

## Pruebas y puertas

La suite DATA-47 cubre muestras técnicas propias de los 30 idiomas base, metadatos por variante, extracción de tres documentos por lote, privacidad de salida, validación estricta del catálogo, rechazo de variantes incompletas/cruzadas y de origen de terceros, revisión pendiente, UTF-8 estricto, ejecución por archivo y protección contra sobrescritura. Las muestras de prueba no son corpus humano ni gold.

DATA-47 no incrementa:
- `G-DATA-30`: 0/30 hasta que existan corpus originales completos con procedencia, derechos, privacidad y revisión acreditados.
- `G-EXTRACT-30`: 0/30 hasta demostrar extracción integral con material original revisado y evaluación empírica.
- No autoriza la fase de interpretación.

La próxima tarea es incorporar lotes originales auténticos del proyecto por idioma/variante, resolver brechas observadas en sus recibos y completar la revisión humana real. No se inventan autores, consentimientos, titulares, revisores, aprobaciones ni gold para llenar los slots.

## Evidencia CI de DATA-47

GitHub Actions [46810475320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810475320), snapshot `9eceb498dec9ddc5f1725e9510cc21bd765e412e`: Carpeta 2 typecheck/build aprobado, **992/992 tests aprobados, 0 fallidos**, auditoría QA 30/97 aprobada. El workflow global falla solo por un error TypeScript en Carpeta 3 (`3/src/narrative-event-entity-linking.ts:38`, TS1127); no se modificó esa carpeta. La evidencia de 30 idiomas procede de fixtures técnicos sintéticos, no de corpus humano. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.
