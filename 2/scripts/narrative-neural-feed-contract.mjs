import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const NARRATIVE_NEURAL_FEED_SCHEMA_VERSION = "1.0.0";
export const NARRATIVE_NEURAL_TASKS = Object.freeze(["character","memory","event","dialogue","reference","temporal","causal","coherence"]);
export const NARRATIVE_NEURAL_LABELS = Object.freeze({
  character: Object.freeze(["character-mention","no-character-mention"]),
  memory: Object.freeze(["recurring-entity","non-recurring-entity"]),
  event: Object.freeze(["explicit-event","no-explicit-event"]),
  dialogue: Object.freeze(["direct-dialogue","no-direct-dialogue"]),
  reference: Object.freeze(["explicit-reference","no-explicit-reference"]),
  temporal: Object.freeze(["temporal-anchor","no-temporal-anchor"]),
  causal: Object.freeze(["explicit-causal-link","no-explicit-causal-link"]),
  coherence: Object.freeze(["explicit-cohesion-cue","no-explicit-cohesion-cue"])
});
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REGISTRY_PATH = resolve(ROOT, "data/external-training-sources/registry.json");
const MAX_SOURCE_BYTES = 2_000_000_000;
const MAX_EXAMPLES = 25_000;
const ENGINE_TEXT_LIMIT = 16_384;
export const RECOMMENDED_NARRATIVE_NEURAL_CONFIG = Object.freeze({
  inputSize:128, hiddenSize:32, epochs:8, learningRate:0.02, seed:3012026
});
const ENGINE_BUDGET_LIMIT = 1_500_000_000;

function fail(message) { throw new Error(message); }
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
function canonical(value) { return typeof value === "string" && value.length > 0 && value.trim() === value; }
function normalizeLicense(value) {
  const normalized = String(value ?? "").trim().toLowerCase().replace(/\s+/gu, "-");
  const known = new Set(["cc-by-4.0","cc-by-3.0","cc0-1.0","cc-by-sa-4.0","public-domain"]);
  return known.has(normalized) ? normalized : "unknown";
}
function isHttps(value) {
  if (typeof value !== "string") return false;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
export function assignWorkSplit(sourceId, workId) {
  const bucket = Number.parseInt(sha256(sourceId + ":" + workId).slice(0,8), 16) % 100;
  return bucket < 80 ? "train" : bucket < 90 ? "calibration" : "test";
}
function purposeForSplit(split) {
  return split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
}
async function loadRegistry() {
  const bytes = await readFile(REGISTRY_PATH);
  let registry;
  try { registry = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes)); }
  catch { fail("El registro de fuentes externas no es JSON UTF-8 válido."); }
  if (registry?.schemaVersion !== "1.0.0" || registry?.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES" ||
      !Array.isArray(registry.sources)) fail("El registro de fuentes externas no cumple el contrato.");
  return registry;
}
function resolveRights(sourceRecord, registry) {
  if (!canonical(sourceRecord.datasetId) || !canonical(sourceRecord.datasetVersion)) fail("Falta datasetId/datasetVersion.");
  const entry = registry.sources.find(item => item.datasetId === sourceRecord.datasetId);
  if (!entry) fail("Fuente no registrada: " + sourceRecord.datasetId);
  const policy = assertArea2ExternalDatasetAllowed(sourceRecord.datasetId, "training", {
    datasetVersion: sourceRecord.datasetVersion
  });
  const actualLicense = normalizeLicense(sourceRecord.license);
  if (actualLicense === "unknown" || actualLicense !== normalizeLicense(policy.license) ||
      actualLicense !== normalizeLicense(entry.license)) fail("La licencia del registro no coincide con la aprobación vigente.");
  const evidenceUrl = sourceRecord.rightsEvidenceUrl ?? entry.rightsEvidenceUrl ??
    entry.datasetEvidence?.paperUrl ?? entry.datasetUrl;
  if (!isHttps(evidenceUrl) || !String(entry.status ?? "").startsWith("approved-") ||
      !isHttps(sourceRecord.sourceUrl)) fail("Derechos, aprobación o URLs HTTPS incompletos.");
  return {
    origin:"external-corpus", sourceId:sourceRecord.datasetId,
    release:sourceRecord.datasetVersion, licenseId:actualLicense,
    rightsVerified:true, rightsEvidenceUrl:evidenceUrl,
    ...(sourceRecord.jurisdiction ?? entry.jurisdiction
      ? {jurisdiction:sourceRecord.jurisdiction ?? entry.jurisdiction} : {})
  };
}
function validateReview(review) {
  if (!isRecord(review) || review.status !== "accepted" || review.method !== "assistant-reviewed" ||
      review.reviewer !== "assistant" || !Number.isFinite(review.confidence) ||
      review.confidence < 0.8 || review.confidence > 1 || !canonical(review.rationale)) {
    fail("Se exige revisión aceptada del asistente, confianza >=0.8 y justificación.");
  }
}
export function buildNarrativeNeuralExample(sourceRecord, annotation, catalog, registry) {
  if (!isRecord(sourceRecord) || !isRecord(annotation)) fail("Fuente/anotación deben ser objetos.");
  if (!canonical(sourceRecord.sourceRecordId) || !canonical(sourceRecord.text) ||
      !canonical(sourceRecord.datasetId) || !canonical(sourceRecord.datasetVersion)) fail("Registro fuente incompleto.");
  if (sourceRecord.textSha256 && sourceRecord.textSha256 !== sha256(sourceRecord.text)) fail("SHA-256 de texto fuente discordante.");
  if (!NARRATIVE_NEURAL_TASKS.includes(annotation.task)) fail("Tarea neuronal no admitida.");
  if (!NARRATIVE_NEURAL_LABELS[annotation.task].includes(annotation.label)) fail("Etiqueta fuera del vocabulario de tarea.");
  validateReview(annotation.review);
  const language = sourceRecord.baseLanguage ?? sourceRecord.language;
  const variant = sourceRecord.languageTag ?? sourceRecord.variant ?? language;
  if (!canonical(language) || !canonical(variant) || annotation.language !== language || annotation.variant !== variant) {
    fail("Idioma/tag de anotación no coincide exactamente con la fuente.");
  }
  const languagePackage = catalog.packages.get(language);
  if (!languagePackage || !languagePackage.targetVariantTags.includes(variant)) fail("Variante fuera del catálogo DATA-30 30/97.");
  const workId = annotation.workId ?? sourceRecord.workId ?? sourceRecord.sourceRecordId;
  if (!canonical(workId) || !Number.isSafeInteger(annotation.sequenceIndex) || annotation.sequenceIndex < 0) {
    fail("workId/sequenceIndex inválidos.");
  }
  const {segmentStart,segmentEnd,evidenceStart,evidenceEnd} = annotation;
  for (const [value,name] of [[segmentStart,"segmentStart"],[segmentEnd,"segmentEnd"],[evidenceStart,"evidenceStart"],[evidenceEnd,"evidenceEnd"]]) {
    if (!Number.isSafeInteger(value) || value < 0) fail(name + " debe ser entero no negativo.");
  }
  if (segmentEnd <= segmentStart || segmentEnd > sourceRecord.text.length ||
      segmentEnd-segmentStart > ENGINE_TEXT_LIMIT) fail("Segmento fuera de límites o superior a 16.384 UTF-16.");
  if (evidenceEnd <= evidenceStart || evidenceStart < segmentStart || evidenceEnd > segmentEnd ||
      !canonical(annotation.evidenceText) ||
      sourceRecord.text.slice(evidenceStart,evidenceEnd) !== annotation.evidenceText) fail("Evidencia no coincide con substring/offsets.");
  const split = assignWorkSplit(sourceRecord.datasetId,workId);
  if (annotation.split !== undefined && annotation.split !== split) fail("Partición declarada distinta de la partición determinista por obra.");
  const rights = resolveRights(sourceRecord,registry);
  const compositeWorkId = sourceRecord.datasetId + ":" + workId;
  const id = sha256([sourceRecord.datasetId,sourceRecord.datasetVersion,sourceRecord.sourceRecordId,
    annotation.task,annotation.label,segmentStart,segmentEnd,evidenceStart,evidenceEnd].join("|"));
  return {
    example:{
      id, task:annotation.task, text:sourceRecord.text.slice(segmentStart,segmentEnd),
      label:annotation.label, language, variant,
      continuity:{continuityId:compositeWorkId,sequenceIndex:annotation.sequenceIndex,sequenceOffset:segmentStart},
      provenance:{...rights,workId:compositeWorkId,purpose:purposeForSplit(split),split}
    },
    audit:{
      annotationId:annotation.annotationId ?? id, sourceRecordId:sourceRecord.sourceRecordId,
      workId:compositeWorkId,task:annotation.task,label:annotation.label,language,variant,split,
      evidenceStart,evidenceEnd,evidenceText:annotation.evidenceText,review:annotation.review
    }
  };
}
function countBy(rows,key) {
  const counts={};
  for (const row of rows) counts[row[key]]=(counts[row[key]]??0)+1;
  return Object.fromEntries(Object.entries(counts).sort(([a],[b])=>a.localeCompare(b)));
}
function toJsonl(rows) { return rows.map(row=>JSON.stringify(row)).join("\n")+(rows.length?"\n":""); }
async function writePrivateFile(path,value) {
  await mkdir(dirname(path),{recursive:true,mode:0o700});
  await writeFile(path,value,{encoding:"utf8",flag:"wx",mode:0o600});
}
export async function exportNarrativeNeuralFeed({sourceRecords,annotations,outputDir,catalog,registry}={}) {
  if (!Array.isArray(sourceRecords)||!Array.isArray(annotations)||typeof outputDir!=="string") {
    throw new TypeError("Se requieren sourceRecords, annotations y outputDir.");
  }
  const resolvedCatalog=catalog??await loadArea2SourceCorpusTargetCatalog();
  const resolvedRegistry=registry??await loadRegistry();
  const sourceMap=new Map();
  for (const source of sourceRecords) {
    if (!canonical(source.sourceRecordId)||sourceMap.has(source.sourceRecordId)) fail("sourceRecordId ausente/duplicado.");
    sourceMap.set(source.sourceRecordId,source);
  }
  const annotationIds=new Set(),workSplits=new Map(),built=[],rejected={};
  for (const annotation of annotations) {
    const annotationId=annotation.annotationId??[annotation.sourceRecordId,annotation.task,annotation.label,annotation.segmentStart,annotation.segmentEnd].join(":");
    if (annotationIds.has(annotationId)) fail("ID de anotación duplicado.");
    annotationIds.add(annotationId);
    const source=sourceMap.get(annotation.sourceRecordId);
    if (!source) { rejected["source-record-not-found"]=(rejected["source-record-not-found"]??0)+1; continue; }
    try {
      const item=buildNarrativeNeuralExample(source,annotation,resolvedCatalog,resolvedRegistry);
      const prior=workSplits.get(item.audit.workId);
      if (prior&&prior!==item.audit.split) fail("Una obra quedó dividida entre particiones.");
      workSplits.set(item.audit.workId,item.audit.split);
      built.push(item);
    } catch (error) {
      const reason=error instanceof Error?error.message:"unknown-validation-error";
      rejected[reason]=(rejected[reason]??0)+1;
    }
  }
  const train=built.filter(item=>item.example.provenance.split==="train");
  const labelsByTask=new Map();
  for (const item of train) {
    const labels=labelsByTask.get(item.example.task)??new Set();
    labels.add(item.example.label); labelsByTask.set(item.example.task,labels);
  }
  const trainableTasks=new Set([...labelsByTask.entries()].filter(([,labels])=>labels.size>=2).map(([task])=>task));
  const eligible=built.filter(item=>trainableTasks.has(item.example.task));
  const excludedTaskExamples=built.length-eligible.length;
  const trainExamples=eligible.filter(item=>item.example.provenance.split==="train").map(item=>item.example);
  const calibrationExamples=eligible.filter(item=>item.example.provenance.split==="calibration").map(item=>item.example);
  const testExamples=eligible.filter(item=>item.example.provenance.split==="test").map(item=>item.example);
  if (trainExamples.length<2||trainExamples.length>MAX_EXAMPLES||trainableTasks.size===0) {
    fail("No hay tareas con dos clases entrenables o se excedió el máximo de 25.000 ejemplos.");
  }
  const cfg=RECOMMENDED_NARRATIVE_NEURAL_CONFIG;
  const estimatedTrainingBudget=trainExamples.length*cfg.inputSize*cfg.hiddenSize*cfg.epochs;
  if (estimatedTrainingBudget>ENGINE_BUDGET_LIMIT) fail("La configuración recomendada excede el presupuesto del motor.");
  const all=[...trainExamples,...calibrationExamples,...testExamples];
  const report={
    schemaVersion:NARRATIVE_NEURAL_FEED_SCHEMA_VERSION,status:"validated-assistant-reviewed-feed",
    exampleCount:all.length,trainCount:trainExamples.length,calibrationCount:calibrationExamples.length,testCount:testExamples.length,
    trainableTasks:[...trainableTasks].sort(),excludedTaskExamples,
    taskCounts:countBy(all,"task"),
    labelCounts:Object.fromEntries([...trainableTasks].sort().map(task=>[task,countBy(all.filter(item=>item.task===task),"label")])),
    languageCounts:countBy(all,"language"),variantCounts:countBy(all,"variant"),
    splitByWorkVerified:true,workCount:workSplits.size,rejectedCounts:rejected,
    recommendedConfig:cfg,estimatedTrainingBudget,engineBudgetLimit:ENGINE_BUDGET_LIMIT,
    sourceTextIncludedInReport:false,annotationEvidenceIncludedInReport:false,
    humanAuthoredGoldClaimed:false,syntheticExamplesIncluded:false
  };
  const dir=resolve(outputDir);
  await mkdir(dir,{recursive:true,mode:0o700});
  await writePrivateFile(resolve(dir,"train.jsonl"),toJsonl(trainExamples));
  await writePrivateFile(resolve(dir,"calibration.jsonl"),toJsonl(calibrationExamples));
  await writePrivateFile(resolve(dir,"test.jsonl"),toJsonl(testExamples));
  await writePrivateFile(resolve(dir,"annotation-audit.jsonl"),toJsonl(eligible.map(item=>item.audit)));
  await writePrivateFile(resolve(dir,"feed-report.json"),JSON.stringify(report,null,2)+"\n");
  return report;
}
