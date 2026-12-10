import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/narrative-neural-external-package.js";

const TASKS = Object.freeze(["character","memory","event","dialogue","reference","temporal","causal","coherence"]);
const LABELS = new Set(["signal-present","signal-absent"]);
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = value => typeof value === "string" && value.trim().length > 0 && value === value.trim();
const isHttps = value => typeof value === "string" && /^https:\/\//u.test(value);
const fail = (line,message) => { throw new TypeError("DATA-30 neural feed, línea "+line+": "+message); };

/**
 * Adapts DATA-195 evidence-backed feed envelopes to the strict Area 3 model
 * package. Only externally sourced rows are accepted here; DATA-77 originals
 * remain under the existing project-original pipeline.
 */
export function adaptNarrativeNeuralFeedRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 100000) {
    throw new RangeError("El feed DATA-195 debe contener entre 1 y 100.000 filas.");
  }
  const ids = new Set(), workSplits = new Map(), examples = [];
  const annotationCounts = { "source-annotation": 0, weak: 0 };
  const byTask = Object.create(null), bySplit = Object.create(null);
  for (let index = 0; index < rows.length; index += 1) {
    const line = index + 1, row = rows[index];
    if (!isObject(row) || row.schemaVersion !== "data30-neural-feed-example/1.0.0" ||
        !isObject(row.example) || !isObject(row.evidence) || !isObject(row.annotationProvenance)) {
      fail(line,"envelope DATA-195, evidence o annotationProvenance inválido.");
    }
    const example = row.example, evidence = row.evidence, annotation = row.annotationProvenance;
    if (!isText(example.id) || ids.has(example.id)) fail(line,"ID vacío o duplicado.");
    ids.add(example.id);
    if (!isText(example.text) || example.text.length > 16384 ||
        !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start || evidence.end > example.text.length ||
        typeof evidence.text !== "string" || example.text.slice(evidence.start,evidence.end) !== evidence.text) {
      fail(line,"evidencia no coincide exactamente con el span UTF-16 del texto.");
    }
    if (!TASKS.includes(example.task) || !LABELS.has(example.label)) {
      fail(line,"la versión actual del motor requiere una de las ocho tareas y etiquetas binarias signal-present/signal-absent.");
    }
    if (example.provenance?.origin !== "external-corpus") {
      fail(line,"este adaptador solo admite filas externas; los originales de DATA-77 tienen su pipeline separado.");
    }
    if (!isObject(annotation) || !["weak","source-annotation"].includes(annotation.status) ||
        !isText(annotation.method) || !isText(annotation.licenseId) ||
        annotation.rightsVerified !== true || !isHttps(annotation.rightsEvidenceUrl) ||
        !isText(annotation.reviewerReference) || !/^\d{4}-\d{2}-\d{2}$/u.test(annotation.reviewedAt ?? "")) {
      fail(line,"procedencia/licencia de anotación incompleta.");
    }
    const reviewer = annotation.reviewerReference.toLowerCase();
    if (annotation.status === "source-annotation" &&
        (reviewer.includes("assistant") || reviewer.includes("ai-generated") || reviewer === "automated")) {
      fail(line,"una anotación automatizada no puede declararse source-annotation.");
    }
    if (row.rightsManifest?.annotationLicenseId !== annotation.licenseId) {
      fail(line,"la licencia de anotación no coincide con el manifiesto de derechos.");
    }
    const provenance = example.provenance;
    if (!isObject(provenance) || !isText(provenance.workId) ||
        !["train","calibration","test"].includes(provenance.split)) {
      fail(line,"procedencia o partición inválida.");
    }
    const previousSplit = workSplits.get(provenance.workId);
    if (previousSplit && previousSplit !== provenance.split) {
      fail(line,"una obra aparece en más de una partición.");
    }
    workSplits.set(provenance.workId,provenance.split);
    if (!example.continuity || example.continuity.continuityId !== provenance.workId ||
        !Number.isSafeInteger(example.continuity.sequenceIndex) || example.continuity.sequenceIndex < 0 ||
        (example.continuity.sequenceOffset !== undefined &&
          (!Number.isSafeInteger(example.continuity.sequenceOffset) || example.continuity.sequenceOffset < 0))) {
      fail(line,"continuidad de capítulo/obra inválida.");
    }
    examples.push({
      ...example,
      annotationProvenance: annotation,
      rightsManifest: row.rightsManifest,
      ...(row.variantReview ? { variantReview: row.variantReview } : {})
    });
    annotationCounts[annotation.status] += 1;
    byTask[example.task] = (byTask[example.task] ?? 0) + 1;
    bySplit[provenance.split] = (bySplit[provenance.split] ?? 0) + 1;
  }
  const accepted = [...validateNarrativeNeuralRightsReviewedExternalPackage(examples)];
  return Object.freeze({
    examples: Object.freeze(accepted),
    report: Object.freeze({
      status: "data195-evidence-backed-feed-admitted",
      schemaVersion: "data30-neural-feed-example/1.0.0",
      examples: accepted.length,
      workCount: workSplits.size,
      sourceCount: new Set(accepted.map(item => item.provenance.sourceId)).size,
      annotationCounts: Object.freeze(annotationCounts),
      examplesByTask: Object.freeze(byTask),
      examplesBySplit: Object.freeze(bySplit),
      rawTextPublished: false,
      limitations: Object.freeze([
        "Los spans de evidencia se verifican literalmente; la validación estructural no autentica la identidad del revisor.",
        "source-annotation conserva la declaración de procedencia y no se eleva automáticamente a gold humano independiente.",
        "La arquitectura actual requiere etiquetas binarias signal-present/signal-absent para las ocho tareas."
      ])
    })
  });
}

export function parseNarrativeNeuralFeedJsonl(source) {
  if (typeof source !== "string" || !source.trim()) throw new TypeError("El JSONL DATA-195 está vacío.");
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.some(line => !line.trim())) throw new TypeError("El JSONL DATA-195 contiene líneas vacías.");
  return lines.map((line,index) => {
    try { return JSON.parse(line); }
    catch { throw new SyntaxError("JSONL DATA-195 inválido en la línea "+(index+1)+"."); }
  });
}
