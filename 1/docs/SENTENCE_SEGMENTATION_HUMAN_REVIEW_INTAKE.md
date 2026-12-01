# LNG-011B.29 — Expediente de revisión humana doble y adjudicación para segmentación de oraciones

**Área:** 1 — Ingesta  
**Fuente candidata:** `sentence-segmentation-97-v0.1.0`  
**Alcance:** 30 idiomas · 97 variantes · 194 muestras  
**Estado del expediente:** plantilla vacía; no se han recibido revisiones humanas en esta entrega.

## 1. Propósito

El kit prepara cada muestra para revisión independiente por dos personas competentes en el idioma y variante. Cada formulario queda ligado al hash SHA-256 del texto fuente exacto, a su `sampleId` y a su etiqueta BCP 47. Una edición del texto invalida la referencia anterior y obliga a generar un nuevo expediente.

Las respuestas se reciben aparte como JSONL. El auditor compara las dos decisiones y sus límites. Si las decisiones o los spans difieren, el caso pasa a `adjudication-required` y requiere una tercera persona, distinta de los dos revisores, con competencia y evidencia documentadas.

## 2. Crear el kit de trabajo

El kit vacío ya está versionado en el repositorio y se puede regenerar/verificar con:

`npm --prefix 1 run create:sentence-segmentation-review-kit`

El comando crea los archivos si no existen; si ya existen, verifica que sean idénticos y no los sobrescribe. Si el contenido difiere, se detiene para preservar evidencia. Archivos del kit:

- `data/own-language-packs/drafts/sentence-segmentation-review-kit-v0.1.0/review-templates.jsonl`: 194 expedientes, dos espacios de revisión humana por muestra;
- `data/own-language-packs/drafts/sentence-segmentation-review-kit-v0.1.0/registry.json`: hash del archivo fuente, hash/bytes del kit, conteo de variantes y estado.

Los 194 expedientes publicados contienen espacios `awaiting-human-review`. Son marcadores vacíos: no son firmas, revisiones ni evidencia de aprobación. No registrar nombres, correos ni identificadores personales en estos archivos; usar referencias opacas y custodiar sus correspondencias fuera del repositorio.

## 3. Formato de cada respuesta de revisor

Un JSON por línea:

```json
{
  "recordType": "review",
  "schemaVersion": "1.0.0",
  "sampleId": "en-en-sentence-01",
  "variantTag": "en",
  "sourceTextSha256": "<SHA-256 exacto mostrado en la plantilla>",
  "reviewerReference": "reviewer:opaque-001",
  "competenceEvidenceReference": "competence:record-001",
  "reviewedAt": "2026-12-01T18:00:00.000Z",
  "independenceDeclaration": true,
  "decision": "accept",
  "sentenceSpans": [
    { "startUtf16": 0, "endUtf16": 53, "text": "<fragmento exacto del texto fuente>" },
    { "startUtf16": 54, "endUtf16": 96, "text": "<fragmento exacto del texto fuente>" }
  ],
  "reviewEvidenceReference": "evidence:review-001"
}
```

Los offsets se expresan en unidades UTF-16 sobre el texto fuente exacto. Para `accept`, los spans deben coincidir con la propuesta. Para `revise`, incluir los spans corregidos. Para `reject`, no enviar spans. Cada muestra requiere exactamente dos revisores distintos; ambos deben declarar independencia, registrar una fecha UTC válida y proporcionar referencias de competencia y evidencia no vacías. Los valores de muestra del bloque son ilustrativos; los offsets reales deben copiarse del expediente correspondiente, nunca de este ejemplo.

## 4. Formato de adjudicación

Solo se envía una adjudicación cuando existe desacuerdo entre dos revisiones:

```json
{
  "recordType": "adjudication",
  "schemaVersion": "1.0.0",
  "sampleId": "en-en-sentence-01",
  "variantTag": "en",
  "sourceTextSha256": "<mismo SHA-256 de la fuente>",
  "adjudicatorReference": "adjudicator:opaque-001",
  "competenceEvidenceReference": "competence:adjudicator-001",
  "adjudicatedAt": "2026-12-01T19:00:00.000Z",
  "outcome": "revise",
  "sentenceSpans": [
    { "startUtf16": 0, "endUtf16": 53, "text": "<fragmento exacto>" },
    { "startUtf16": 54, "endUtf16": 96, "text": "<fragmento exacto>" }
  ],
  "reason": "Explicación concreta de la decisión y de la evidencia revisada.",
  "evidenceReference": "adjudication:evidence-001"
}
```

El adjudicador no puede ser ninguno de los dos revisores. Un resultado `accept` conserva los spans fuente; `revise` registra la nueva segmentación; `reject` descarta el caso. La razón y la referencia de evidencia son obligatorias.

## 5. Auditar respuestas recibidas

`npm --prefix 1 run audit:sentence-segmentation-reviews -- --reviews <ruta-dentro-de-1/reviews.jsonl> --adjudications <ruta-dentro-de-1/adjudications.jsonl>`

`--adjudications` es opcional cuando no hay desacuerdos. El auditor comprueba IDs, variantes, hash de fuente, cantidad de revisores, independencia declarada, fechas, referencias, límites UTF-16, spans sin solapamientos ni texto perdido, y separación del adjudicador. Rechaza respuestas que apunten a una versión distinta del texto.

El informe distingue muestras sin revisiones, con un solo revisor, con consenso pendiente de aceptación del proyecto, con desacuerdo pendiente, adjudicadas pendientes de aceptación y rechazadas.

## 6. Límite de aprobación

El auditor nunca emite `gold`, nunca modifica manifiestos y siempre devuelve `approvedGoldCount=0`, `packageIntegration=false` y `gData30Effect=none`. Incluso dos revisores coincidentes o una adjudicación resuelta requieren aceptación editorial/legal del proyecto, verificación de derechos y el proceso posterior de incorporación. Los tests prueban consistencia del expediente, no la identidad o competencia real de las personas.

## 7. Pruebas

`tests/sentence-segmentation-review-intake.test.mjs` cubre creación de 194 espacios vacíos, estado 0 revisiones, consenso doble, desacuerdo y tercera persona adjudicadora, hash obsoleto, revisor duplicado, fecha inválida, offsets incorrectos e independencia del adjudicador.

**Resultado esperado al crear el kit:** 194 plantillas, 388 espacios de revisión, 0 revisiones humanas recibidas y 0 aprobaciones gold. Esto facilita la recepción real, pero no simula ni declara que ya haya ocurrido.
