#!/usr/bin/env node
/**
 * Valida adjudicaciones manuales de la cola CJK contra el tag y la superficie
 * exactos de la cola vigente. Produce solo métricas agregadas; nunca escribe
 * superficies, pasajes, IDs de candidatos ni la identidad declarada del revisor.
 *
 * La competencia y el contexto del revisor son autoatestados, no verificados
 * independientemente. Ninguna decisión promociona términos al léxico.
 */
import { lstat, readFile, mkdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REVIEW_QUEUE = resolve(HERE, "../reports/cjk-residual-candidate-review-queue.json");
export const DEFAULT_DECISIONS_FILE = resolve(HERE, "../.private-training-corpus/cjk-review/decisions.json");
export const DEFAULT_REVIEW_SUMMARY = resolve(HERE, "../reports/cjk-residual-review-decisions-summary.json");
export const PRIVATE_TRAINING_ROOT = resolve(HERE, "../.private-training-corpus");
const MAX_INPUT_BYTES = 16 * 1024 * 1024;
const CLASSIFICATIONS = Object.freeze([
  "lexical-word", "proper-name", "compound", "fragment",
  "tokenization-artifact", "false-positive", "undetermined"
]);
const CONFIDENCE = new Set(["high", "medium", "low"]);
const QUALIFICATIONS = new Set(["native-speaker", "professional-linguist", "domain-expert"]);
const RATIONALE_BY_CLASSIFICATION = Object.freeze({
  "lexical-word": new Set(["contextual-lexical-use", "dictionary-and-context"]),
  "proper-name": new Set(["named-entity-context"]),
  compound: new Set(["compound-boundary-evidence"]),
  fragment: new Set(["incomplete-context", "truncated-source-span"]),
  "tokenization-artifact": new Set(["segmentation-boundary-artifact", "unicode-format-artifact"]),
  "false-positive": new Set(["non-lexical-symbol", "source-noise"]),
  undetermined: new Set(["insufficient-context"])
});

function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

export async function assertPrivateDecisionPath(path) {
  let rootInfo;
  try {
    rootInfo = await lstat(PRIVATE_TRAINING_ROOT);
  } catch (error) {
    if (error?.code === "ENOENT") fail("el workspace .private-training-corpus no existe; el manifiesto debe guardarse fuera de Git.");
    throw error;
  }
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    fail(".private-training-corpus debe ser un directorio regular, no un enlace simbólico.");
  }
  const [privateRoot, decisionFile] = await Promise.all([
    realpath(PRIVATE_TRAINING_ROOT),
    realpath(resolve(path))
  ]);
  if (!within(privateRoot, decisionFile)) {
    fail("el manifiesto de decisiones debe permanecer dentro de .private-training-corpus.");
  }
}

function fail(message) {
  throw new Error("Adjudicación de residuos CJK: " + message);
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function requiredString(value, label, maximum = 256) {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() ||
      value.length > maximum || /[\u0000-\u001f\u007f]/u.test(value)) {
    fail(label + " debe ser una cadena válida.");
  }
  return value;
}

function assertExactKeys(record, required, label) {
  const expected = new Set(required);
  const missing = required.filter(key => !Object.hasOwn(record, key));
  const extra = Object.keys(record).filter(key => !expected.has(key));
  if (missing.length || extra.length) {
    fail(label + " tiene campos ausentes (" + missing.join(", ") +
      ") o campos no admitidos (" + extra.join(", ") + ").");
  }
}

function parseIsoDate(value, label) {
  requiredString(value, label, 40);
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString() !== value) {
    fail(label + " debe ser ISO-8601 UTC canónico.");
  }
  return value;
}

async function readJson(path, label) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_INPUT_BYTES) {
    fail(label + " debe ser un archivo regular no vacío de hasta 16 MiB.");
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(await readFile(path));
  } catch {
    fail(label + " contiene UTF-8 inválido.");
  }
  if (text.startsWith("\uFEFF")) fail(label + " no admite BOM.");
  try {
    return JSON.parse(text);
  } catch {
    fail(label + " no contiene JSON válido.");
  }
}

function candidateKey(tag, surface) {
  return tag + "\u0000" + surface;
}

function buildQueueIndex(queue, catalog) {
  if (!isPlainRecord(queue) || queue.schemaVersion !== "1.0.0" ||
      queue.reportId !== "AREA2-CJK-RESIDUAL-CANDIDATE-REVIEW-QUEUE" ||
      !Array.isArray(queue.byTag) || queue.byTag.length === 0) {
    fail("la cola debe ser DATA-111/114 con candidatos separados por tag.");
  }
  const expectedTags = new Set(catalog.targets
    .filter(item => ["zh", "ja", "th"].includes(item.baseLanguage))
    .map(item => item.languageTag));
  const seenTags = new Set();
  const byCandidate = new Map();
  const tagCounts = new Map();
  for (const tagReport of queue.byTag) {
    if (!isPlainRecord(tagReport) || typeof tagReport.tag !== "string" ||
        typeof tagReport.baseLanguage !== "string" || !expectedTags.has(tagReport.tag) ||
        catalog.packages.get(tagReport.baseLanguage)?.targetVariantTags.includes(tagReport.tag) !== true ||
        seenTags.has(tagReport.tag) || !Array.isArray(tagReport.candidates)) {
      fail("la cola contiene un tag CJK desconocido, duplicado o incompleto.");
    }
    const target = catalog.targets.find(item => item.languageTag === tagReport.tag);
    if (!target || target.baseLanguage !== tagReport.baseLanguage) fail("baseLanguage no coincide con el catálogo para " + tagReport.tag + ".");
    seenTags.add(tagReport.tag);
    let count = 0;
    for (const item of tagReport.candidates) {
      if (!isPlainRecord(item) || typeof item.surface !== "string" ||
          !item.surface || item.reviewStatus !== "pending-native-linguistic-review") {
        fail("la cola contiene un candidato inválido o ya alterado.");
      }
      const key = candidateKey(tagReport.tag, item.surface);
      if (byCandidate.has(key)) fail("la cola contiene una superficie duplicada dentro del mismo tag.");
      byCandidate.set(key, { tag: tagReport.tag, baseLanguage: tagReport.baseLanguage });
      count += 1;
    }
    tagCounts.set(tagReport.tag, count);
  }
  if (seenTags.size !== expectedTags.size || [...expectedTags].some(tag => !seenTags.has(tag))) {
    fail("la cola no cubre los tags CJK objetivo completos del catálogo.");
  }
  if (queue.policy?.automaticLexiconInsertion !== false ||
      queue.policy?.approvedLexiconInsertions !== 0 ||
      queue.privacy?.sourceTextIncluded !== false ||
      queue.privacy?.documentIdsIncluded !== false) {
    fail("la cola no conserva la política de revisión manual y privacidad.");
  }
  return { byCandidate, tagCounts };
}

function emptyTagMetric(tag, candidateCount) {
  const classifications = Object.fromEntries(CLASSIFICATIONS.map(name => [name, 0]));
  return { tag, candidateCount, reviewedCount: 0, pendingCount: candidateCount, byClassification: classifications };
}

export function validateCjkResidualReviewDecisions(queue, decisionsFile, catalog) {
  const queueIndex = buildQueueIndex(queue, catalog);
  if (!isPlainRecord(decisionsFile) || decisionsFile.schemaVersion !== "1.0.0" ||
      decisionsFile.contractId !== "AREA2-CJK-RESIDUAL-HUMAN-REVIEW-DECISIONS") {
    fail("el manifiesto de decisiones no cumple el contrato 1.0.0.");
  }
  if (decisionsFile.queueReportId !== queue.reportId ||
      decisionsFile.queueSourceReportId !== queue.sourceReportId) {
    fail("las decisiones no pertenecen exactamente a la cola y al reporte minero indicados.");
  }
  assertExactKeys(decisionsFile, [
    "schemaVersion", "contractId", "queueReportId", "queueSourceReportId",
    "reviewedAt", "reviewer", "decisions"
  ], "el manifiesto de decisiones");
  const reviewedAt = parseIsoDate(decisionsFile.reviewedAt, "reviewedAt");
  const reviewer = decisionsFile.reviewer;
  if (!isPlainRecord(reviewer)) fail("falta el bloque reviewer.");
  assertExactKeys(reviewer, ["reviewerId", "qualificationAttestation", "languageTags"], "reviewer");
  const reviewerId = requiredString(reviewer.reviewerId, "reviewerId", 128);
  if (!/^[a-z0-9][a-z0-9._-]{2,127}$/iu.test(reviewerId)) fail("reviewerId debe ser un alias opaco, no un correo.");
  if (!QUALIFICATIONS.has(reviewer.qualificationAttestation)) {
    fail("qualificationAttestation debe indicar native-speaker, professional-linguist o domain-expert.");
  }
  if (!Array.isArray(reviewer.languageTags) || reviewer.languageTags.length === 0 ||
      reviewer.languageTags.some(tag => typeof tag !== "string" || !catalog.targets.some(item => item.languageTag === tag)) ||
      new Set(reviewer.languageTags).size !== reviewer.languageTags.length) {
    fail("reviewer.languageTags debe contener tags canónicos y únicos del catálogo.");
  }
  if (!Array.isArray(decisionsFile.decisions)) fail("decisions debe ser una lista.");
  const decisionsSeen = new Set();
  const tagMetrics = new Map([...queueIndex.tagCounts].map(([tag, count]) => [tag, emptyTagMetric(tag, count)]));
  let reviewedCount = 0;
  let highConfidencePositiveCount = 0;
  for (let index = 0; index < decisionsFile.decisions.length; index += 1) {
    const decision = decisionsFile.decisions[index];
    if (!isPlainRecord(decision)) fail("decisions[" + index + "] debe ser un objeto plano.");
    assertExactKeys(decision, [
      "tag", "surface", "classification", "confidence", "rationaleCode",
      "privateSourceContextReviewed", "contextDocumentCount"
    ], "decisions[" + index + "]");
    const tag = requiredString(decision.tag, "decision.tag", 128);
    const surface = requiredString(decision.surface, "decision.surface", 128);
    const key = candidateKey(tag, surface);
    const candidate = queueIndex.byCandidate.get(key);
    if (!candidate) fail("una decisión no corresponde a una superficie exacta de la cola vigente.");
    if (decisionsSeen.has(key)) fail("una superficie/tag tiene más de una decisión.");
    decisionsSeen.add(key);
    if (!reviewer.languageTags.includes(tag)) fail("el revisor no declaró competencia para el tag exacto " + tag + ".");
    if (!CLASSIFICATIONS.includes(decision.classification)) fail("clasificación no admitida.");
    if (!CONFIDENCE.has(decision.confidence)) fail("confidence debe ser high, medium o low.");
    if (!RATIONALE_BY_CLASSIFICATION[decision.classification].has(decision.rationaleCode)) {
      fail("rationaleCode no es compatible con la clasificación.");
    }
    if (decision.privateSourceContextReviewed !== true ||
        !Number.isSafeInteger(decision.contextDocumentCount) ||
        decision.contextDocumentCount < 1 || decision.contextDocumentCount > 10000) {
      fail("cada decisión exige revisión de contexto en corpus privado y al menos un documento consultado.");
    }
    if (["lexical-word", "proper-name", "compound"].includes(decision.classification) &&
        decision.confidence !== "high") {
      fail("las clasificaciones léxicas positivas requieren confianza alta; no se aceptan como aprobaciones medias.");
    }
    const metric = tagMetrics.get(tag);
    metric.reviewedCount += 1;
    metric.pendingCount -= 1;
    metric.byClassification[decision.classification] += 1;
    reviewedCount += 1;
    if (["lexical-word", "proper-name", "compound"].includes(decision.classification) &&
        decision.confidence === "high") highConfidencePositiveCount += 1;
  }
  const byTag = [...tagMetrics.values()].sort((a, b) => a.tag.localeCompare(b.tag));
  const candidateCount = [...queueIndex.tagCounts.values()].reduce((sum, value) => sum + value, 0);
  const pendingCount = candidateCount - reviewedCount;
  const byClassification = Object.fromEntries(CLASSIFICATIONS.map(name => [
    name, byTag.reduce((sum, item) => sum + item.byClassification[name], 0)
  ]));
  return {
    schemaVersion: "1.0.0",
    reportId: "AREA2-CJK-RESIDUAL-HUMAN-REVIEW-SUMMARY",
    queueReportId: queue.reportId,
    queueSourceReportId: queue.sourceReportId ?? null,
    reviewedAt,
    status: pendingCount === 0 ? "all-candidates-have-decisions" : reviewedCount > 0 ? "partially-reviewed" : "awaiting-review",
    totals: {
      candidateCount,
      reviewedCount,
      pendingCount,
      byClassification,
      highConfidencePositiveClassifications: highConfidencePositiveCount
    },
    byTag,
    reviewerEvidence: {
      reviewerCount: 1,
      qualificationAttestation: "self-attested-not-independently-verified",
      contextReviewAttestation: "self-attested-not-independently-verified",
      languageTagsDeclared: [...reviewer.languageTags].sort(),
      reviewerIdentityIncluded: false
    },
    privacy: {
      candidateSurfacesIncluded: false,
      sourceTextsIncluded: false,
      sourceDocumentIdsIncluded: false,
      reviewerIdsIncluded: false,
      freeTextNotesIncluded: false
    },
    policy: {
      automaticLexiconInsertion: false,
      lexiconPromotionAllowed: false,
      productEligibility: false,
      data30InventoryEffect: "none",
      gateEffect: "none",
      phase2Interpretation: "blocked"
    },
    limitations: [
      "Las afirmaciones de competencia y consulta de contexto proceden del revisor y no se verifican de forma independiente por este importador.",
      "Una clasificación léxica es una adjudicación provisional para revisión posterior, no una aprobación de diccionario ni una inserción automática.",
      "El resumen agregado no conserva superficies ni notas; el fichero de decisiones debe permanecer fuera de Git y con acceso restringido."
    ]
  };
}

function parseArguments(argv) {
  const options = {
    queue: DEFAULT_REVIEW_QUEUE, decisions: DEFAULT_DECISIONS_FILE,
    output: DEFAULT_REVIEW_SUMMARY, write: true, help: false
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help") { options.help = true; continue; }
    if (token === "--no-write") { options.write = false; continue; }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta ruta para " + token + ".");
    if (token === "--queue") options.queue = resolve(value);
    else if (token === "--decisions") options.decisions = resolve(value);
    else if (token === "--output") options.output = resolve(value);
    else throw new Error("Opción no admitida: " + token);
    index += 1;
  }
  return options;
}

export async function runCjkResidualDecisionIntakeCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "Validador de adjudicaciones humanas de residuos CJK\n" +
      "Uso: node scripts/ingest-cjk-residual-review-decisions.mjs --queue PATH --decisions PRIVATE_JSON [--output PATH] [--no-write]\n" +
      "Exige tag/superficie exactos de la cola, competencia declarada para el tag y consulta de contexto privado.\n" +
      "El resumen omite superficies, textos, IDs y alias de revisores. No promueve candidatos al léxico.\n"
    );
    return 0;
  }
  const queue = await readJson(options.queue, "La cola CJK");
  await assertPrivateDecisionPath(options.decisions);
  const decisions = await readJson(options.decisions, "El manifiesto privado de decisiones");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const summary = validateCjkResidualReviewDecisions(queue, decisions, catalog);
  if (options.write) {
    await mkdir(dirname(options.output), { recursive: true });
    await writeFile(options.output, JSON.stringify(summary, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  }
  io.stdout.write(JSON.stringify({
    reportId: summary.reportId,
    status: summary.status,
    reviewedCount: summary.totals.reviewedCount,
    pendingCount: summary.totals.pendingCount,
    automaticLexiconInsertion: false,
    output: options.write ? options.output : null
  }) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCjkResidualDecisionIntakeCli().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido al validar decisiones CJK.") + "\n");
    process.exitCode = 2;
  });
}
