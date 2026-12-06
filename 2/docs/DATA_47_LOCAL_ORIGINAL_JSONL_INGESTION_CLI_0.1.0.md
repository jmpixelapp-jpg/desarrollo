> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** los estados `pending-human-review` y los gates descritos en esta versión reflejan un diseño legado. No se exige revisión humana/nativa para evaluar idioma, variante o calidad: esa evaluación la realiza el asistente de IA según DATA-189. Los controles de autoría, titularidad, derechos, privacidad y autenticidad de las firmas siguen siendo independientes. El CLI y sus recibos todavía deben migrar el estado lingüístico a evidencia DATA-189; no se debe declarar un recurso lingüísticamente validado solo por superar el preflight estructural.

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

Para recibir los bytes originales en el workspace privado y ejecutar el preflight de los 194 slots:

```sh
npm --prefix 2 run prepare:original-intake
npm --prefix 2 run ingest:source-corpus-jsonl -- --manifest ./manifests/es-ES-literary.json --input ./corpus/es-ES-literary.jsonl --store-private-intake
npm --prefix 2 run audit:original-intake -- --project-id motor-literario-local
```

La opción `--store-private-intake` exige un workspace ya preparado, un lote de una sola variante y un slot vacío. Puede indicarse `--workspace RUTA` para un staging privado alternativo. No sobrescribe un `documents.jsonl` recibido ni un `resource.json` existente.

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
    "relativePath": "corpora/es-ES/literary-corpus.jsonl",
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
- El informe siempre tiene `sourceTextIncluded: false` y `gateEffect: "none"`. En modo de análisis normal también declara `sourceCorpusPersisted: false` y solo procesa bytes en memoria.
- Con `--store-private-intake`, los bytes originales se guardan en el slot vacío correspondiente dentro de `2/.private-source-intake/targets/<tag>/<family>/`. El CLI crea `resource.json` con byteLength/SHA-256 calculados y conserva el archivo `documents.jsonl` exacto; el informe indica `sourceCorpusPersisted: true` y resume el resultado del preflight sin incluir textos.
- La persistencia privada requiere `resource.variantTags` exactamente igual a `[resource.languageTag]` y `resource.relativePath` canónico: `corpora/<tag>/<family>.jsonl`. Por tanto, se importa una variante por recurso/slot. El modo de análisis sin persistencia puede validar lotes con más de una variante.
- El workspace privado no se sube a Git. La recepción solo copia los bytes a staging local; no modifica el texto ni lo convierte en gold. Un slot estructuralmente completo queda `pending-human-review` mientras su revisión siga pending.
- Los identificadores/referencias del manifiesto deben apuntar a expedientes reales del proyecto al usarlo productivamente. Los valores `qa-*` de los tests son fixtures sintéticos y no son expedientes reales.

## Pruebas y puertas

La suite DATA-47 recorre los 30 idiomas y los 97 tags, con tres documentos sintéticos por variante; verifica manifiestos, extracción y metadatos. También comprueba rechazo de variantes incompletas/cruzadas y de origen de terceros, revisión pendiente, UTF-8 estricto, privacidad de salida y el recorrido completo de recepción en un workspace temporal: 194 slots preparados, copia exacta a un slot vacío, generación de resource.json, preflight pendiente de revisión humana y rechazo de una segunda escritura. Las muestras de prueba no son corpus humano ni gold.

DATA-47 no incrementa:
- `G-DATA-30`: 0/30 hasta que existan corpus originales completos con procedencia, derechos, privacidad y revisión acreditados.
- `G-EXTRACT-30`: 0/30 hasta demostrar extracción integral con material original revisado y evaluación empírica.
- No autoriza la fase de interpretación.

La próxima tarea es incorporar lotes originales auténticos del proyecto por idioma/variante, resolver brechas observadas en sus recibos y completar la revisión humana real. No se inventan autores, consentimientos, titulares, revisores, aprobaciones ni gold para llenar los slots.

## Evidencia CI de DATA-47

GitHub Actions [46811599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811599466), snapshot `f98180c56361efc4a8d442093a570cc169d723bd`: Carpeta 2 typecheck/build aprobado, **993/993 tests aprobados, 0 fallidos**, auditoría QA 30/97 aprobada. La suite incluye las 97 variantes y la escritura privada de extremo a extremo en workspace temporal. El workflow global falla solo por un error TypeScript en Carpeta 3 (`3/src/narrative-event-entity-linking.ts:38`, TS1127); no se modificó esa carpeta. La evidencia de 30 idiomas procede de fixtures técnicos sintéticos, no de corpus humano. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.

## Revalidación posterior de DATA-47

### Revalidación de Área 2 en HEAD posterior — 2026-12-02

La ejecución [46811853566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811853566), sobre el HEAD `c89e4de91f329f5c1624a43b6fd80adfb8e6ba39`, volvió a confirmar:
- Typecheck/build independiente de `2/`: success.
- Suite de `2/`: **993 tests, 993 pass, 0 fail, 0 skipped**.
- Auditoría del piloto QA 30 idiomas/97 variantes: success.

La integración de `2/` con `3/` no terminó porque el typecheck de `3/` falló en módulos ajenos a esta entrega (`narrative-document-continuity.ts`, `narrative-pronoun-continuity-context.ts`, `narrative-pronoun-dialogue-bridge.ts` y `narrative-pronoun-event-context.ts`). No se modificó `3/`. Esta evidencia confirma el estado de Área 2 en un HEAD posterior; no acredita corpus humano productivo. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.
