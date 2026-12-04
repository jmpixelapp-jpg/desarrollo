# Revisión humana de segmentación de palabras — 30 idiomas / 97 variantes

**Estado:** kit de revisión preparado; no implica que se hayan recibido revisiones humanas ni que exista léxico gold.  
**Alcance:** 194 muestras originales sintéticas (dos por variante BCP 47), 388 espacios de revisión independientes.  
**Regla de datos:** no se importan corpus, diccionarios, listas de palabras, traducciones ni anotaciones de terceros. Las muestras actuales son borradores originales asistidos y siguen pendientes de revisión.

## 1. Generar el kit de revisión

Desde la raíz del repositorio:

```bash
npm run create:word-segmentation-review-kit --prefix 1
```

Crea, sin sobrescribir versiones divergentes:

- `1/data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0/review-templates.jsonl`
- `1/data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0/registry.json`

El registro identifica el hash SHA-256 de la fuente y de las plantillas. Cada muestra contiene el texto original de prueba, la variante exacta, offsets UTF-16 candidatos y dos slots vacíos. Un slot vacío no se cuenta como una revisión.

## 2. Entregar anotaciones independientes

Cada revisión se guarda como un objeto JSON por línea en `reviews.jsonl`. Debe completar:

- `recordType: "review"` y `schemaVersion: "1.0.0"`;
- `sampleId`, `variantTag` y `sourceTextSha256` copiados de la plantilla;
- `reviewerReference`, un identificador opaco no personal;
- `competenceEvidenceReference`, referencia verificable de competencia lingüística;
- `reviewedAt`, fecha UTC canónica `YYYY-MM-DDTHH:mm:ss.sssZ`;
- `independenceDeclaration: true`;
- `decision: "accept" | "revise" | "reject"`;
- `wordSpans` para `accept` y `revise`, y `reviewEvidenceReference`.

Los spans usan offsets UTF-16 sobre el texto literal de la plantilla. No normalizar, traducir, corregir ni reescribir el texto al anotar. No dejar letras o números sin clasificar; no introducir offsets dentro de un par sustituto. La decisión `accept` conserva exactamente los spans candidatos; una corrección requiere `revise`.

Los dos revisores de una misma muestra deben ser personas distintas y trabajar independientemente. No incluir nombres reales, correos, teléfonos, documentos, direcciones ni otros datos personales en las referencias. La evidencia de competencia y revisión se cita mediante referencias opacas a un registro controlado separado.

## 3. Resolver desacuerdos

Cuando los dos revisores discrepan en decisión o spans, una tercera persona adjudicadora distinta de ambos puede aportar un objeto en `adjudications.jsonl` con:

- `recordType: "adjudication"`, `schemaVersion: "1.0.0"`;
- `sampleId`, `variantTag` y `sourceTextSha256` exactos;
- `adjudicatorReference`, `competenceEvidenceReference`, `adjudicatedAt`;
- `outcome: "accept" | "revise" | "reject"`;
- `wordSpans` cuando corresponda, `reason` y `evidenceReference`.

El adjudicador debe ser distinto de ambos revisores. Una adjudicación tampoco equivale por sí misma a aprobación gold ni a integración del paquete.

## 4. Auditar la cobertura

Colocar los ficheros JSONL bajo `1/` y ejecutar desde la raíz:

```bash
npm run audit:word-segmentation-reviews --prefix 1 -- --reviews data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0/reviews.jsonl --adjudications data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0/adjudications.jsonl
```

Si todavía no hay adjudicaciones, se puede omitir `--adjudications`. El auditor verifica el hash de la fuente, variante y muestra, identidad opaca, fechas, independencia, duplicados, spans, offsets y adjudicación. Además, contrasta cada muestra con el registro maestro: idioma base, etiqueta BCP 47 exacta, cantidad por variante y modo de tokenización. No deriva el idioma base cortando la etiqueta (por ejemplo, `nb`/`nn` se vinculan a la base `no` mediante el registro explícito).

El JSON resultante incluye:

- `coverageByLanguage`: 30 filas, una por idioma base;
- `coverageByVariant`: 97 filas, una por etiqueta BCP 47 exacta;
- `reviewSlotsRequired`, `reviewSlotsFilled` y `reviewSlotsRemaining`;
- muestras con dos revisores independientes, consensos, desacuerdos pendientes y adjudicaciones pendientes de aceptación;
- `reviewCoverageStatus`: `not-started`, `in-progress` o `two-independent-reviews-complete`.

Cada variante tiene dos muestras y requiere cuatro espacios de revisión (dos personas por muestra). El informe no expone las referencias de los revisores.

## 5. Puertas que no se pueden saltar

- Dos revisiones idénticas producen `two-reviewer-consensus-awaiting-project-acceptance`, no gold.
- Dos revisiones distintas producen `adjudication-required`; la adjudicación produce `adjudicated-awaiting-project-acceptance`, no gold.
- `approvedGoldCount` permanece en cero y `packageIntegration` en false hasta una aceptación posterior explícita del proyecto.
- Los ejemplos actuales son muestras sintéticas originales; no son corpus empírico, datos de producción ni evidencia de calidad representativa.
- La cobertura del kit no se suma a RUNTIME-30, DATA-30 ni a la aceptación lingüística de los 30 idiomas.
- Los recursos de terceros solo pueden consultarse legalmente como referencia para desarrollo independiente, de acuerdo con `/AGENTS.md` y `PROJECT_PERMISSIONS.md`. No se descargan, reutilizan como fixtures, evalúan ni entrenan.

## 6. Pruebas del contrato

```bash
npm run verify:word-segmentation-review-intake --prefix 1
```

Las pruebas cubren los 194 templates, los 97 locales, los 388 slots vacíos, ausencia de revisiones, consenso, desacuerdo, adjudicación independiente, hashes obsoletos, spans inválidos, aislamiento simplificado/tradicional y rechazo de campos con datos personales.
