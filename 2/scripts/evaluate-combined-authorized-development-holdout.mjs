#!/usr/bin/env node
/**
 * DATA-200 — private within-document 80/20 diagnostic holdout.
 * Same-work suffixes are scored against a temporary profile trained only on
 * each document's prefix. This is not an independent-work or gold evaluation.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { observeNarrativeSourceSurface } from "../dist/index.js";
import { scoreAuthorizedDevelopmentText } from "./score-authorized-development-profile.mjs";
import {
  auditAuthorizedDevelopmentProfile,
  trainAuthorizedDevelopmentProfile
} from "./train-authorized-development-profile.mjs";
import {
  auditCombinedAuthorizedDevelopmentProfile,
  DATA197_PROFILE_PATH,
  DEFAULT_DATA197_WORKSPACE
} from "./train-combined-authorized-development-profile.mjs";

const MAX_INDEX_BYTES = 4 * 1024 * 1024;
const MAX_PROFILE_BYTES = 64 * 1024 * 1024;
const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const MAX_OBSERVATION_CODEPOINTS = 200_000;
const MAX_OBSERVATION_CHUNKS = 64;
const MIN_TRAIN_CODEPOINTS = 2_000;
const MIN_HOLDOUT_CODEPOINTS = 1_000;
const TRAIN_RATIO = 0.8;
const EVALUATION_PROFILE_PATH = "derived/within-document-holdout-profile.json";

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function isWithin(root, candidate) {
  const p = relative(resolve(root), resolve(candidate));
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function safeSourceId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{2,127}$/u.test(value) ||
      value === "." || value === "..") {
    throw new Error("sourceId no es un identificador DATA-200 seguro.");
  }
  return value;
}
function safeRelativePath(value, label) {
  if (typeof value !== "string" || !value || value.startsWith("/") ||
      value.includes("\\") || value.includes(":") ||
      value.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error(label + " no es una ruta relativa segura.");
  }
  return value;
}
function strictUtf8(bytes, label) {
  let value;
  try { value = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
  if (value.startsWith("\uFEFF") || value.trim().length === 0) {
    throw new Error(label + " está vacío o contiene BOM UTF-8.");
  }
  return value;
}
async function readRegularFile(root, relativePath, maxBytes, label) {
  const candidate = resolve(root, safeRelativePath(relativePath, label + " path"));
  if (!isWithin(root, candidate)) throw new Error(label + " sale del workspace.");
  const info = await lstat(candidate, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() ||
      info.size <= 0n || info.size > BigInt(maxBytes)) {
    throw new Error(label + " debe ser archivo regular no vacío dentro del límite.");
  }
  const actual = await realpath(candidate);
  if (!isWithin(root, actual)) throw new Error(label + " resuelve fuera del workspace.");
  const bytes = await readFile(actual);
  return Object.freeze({ bytes, text: strictUtf8(bytes, label), byteLength: bytes.length });
}
function splitIntoUnits(text, languageBase) {
  const paragraphs = text.split(/\n[ \t]*\n+/u).filter(part => part.trim().length > 0);
  if (paragraphs.length >= 2) return { units: paragraphs, separator: "\n\n", level: "paragraph" };
  const lines = text.split(/(?<=\n)/u).filter(part => part.trim().length > 0);
  if (lines.length >= 2) return { units: lines, separator: "", level: "line" };
  const segmenter = new Intl.Segmenter(languageBase, { granularity: "sentence" });
  const sentences = [...segmenter.segment(text)].map(item => item.segment)
    .filter(part => part.trim().length > 0);
  if (sentences.length >= 2) return { units: sentences, separator: "", level: "sentence" };
  return { units: [], separator: "", level: "unavailable" };
}
function splitWithinDocument(text, languageBase) {
  const { units, separator, level } = splitIntoUnits(text, languageBase);
  if (units.length < 2) return Object.freeze({ ok: false, reason: "insufficient-structural-boundaries", level });
  const lengths = units.map(unit => Array.from(unit).length);
  const total = lengths.reduce((sum, count) => sum + count, 0);
  const target = total * TRAIN_RATIO;
  let prefix = 0, best = null;
  for (let index = 1; index < units.length; index += 1) {
    prefix += lengths[index - 1];
    const holdout = total - prefix;
    if (prefix < MIN_TRAIN_CODEPOINTS || holdout < MIN_HOLDOUT_CODEPOINTS) continue;
    const distance = Math.abs(prefix - target);
    if (!best || distance < best.distance) best = { index, distance };
  }
  if (!best) return Object.freeze({ ok: false, reason: "segments-below-minimum-size", level });
  const trainingText = units.slice(0, best.index).join(separator).trim();
  const holdoutText = units.slice(best.index).join(separator).trim();
  const trainingCodePoints = Array.from(trainingText).length;
  const holdoutCodePoints = Array.from(holdoutText).length;
  if (trainingCodePoints < MIN_TRAIN_CODEPOINTS || holdoutCodePoints < MIN_HOLDOUT_CODEPOINTS) {
    return Object.freeze({ ok: false, reason: "segments-below-minimum-size", level });
  }
  return Object.freeze({
    ok: true, level, trainingText, holdoutText, trainingCodePoints, holdoutCodePoints,
    trainingRatio: trainingCodePoints / (trainingCodePoints + holdoutCodePoints)
  });
}
function chunkAtGraphemeBoundaries(text) {
  if (typeof Intl.Segmenter !== "function") throw new Error("Intl.Segmenter es obligatorio para DATA-200.");
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const chunks = [];
  let start = 0, count = 0;
  for (const item of segmenter.segment(text)) {
    const size = Array.from(item.segment).length;
    if (size > MAX_OBSERVATION_CODEPOINTS) throw new Error("Grafema individual superior al límite DATA-200.");
    if (count > 0 && count + size > MAX_OBSERVATION_CODEPOINTS) {
      chunks.push(text.slice(start, item.index));
      start = item.index;
      count = 0;
    }
    count += size;
    if (chunks.length >= MAX_OBSERVATION_CHUNKS) throw new Error("El texto supera el máximo de chunks DATA-200.");
  }
  if (start < text.length || chunks.length === 0) chunks.push(text.slice(start));
  return chunks;
}
function combineFit(values) {
  for (const status of ["mismatch", "mixed", "partial", "unverifiable"]) {
    if (values.includes(status)) return status;
  }
  return "consistent";
}
async function observeSegment(text, sourceId, languageBase, role) {
  const chunks = chunkAtGraphemeBoundaries(text);
  const language = [], script = [], direction = [];
  let complete = true, omissionCount = 0, warningCount = 0, observedCodePoints = 0;
  for (let index = 0; index < chunks.length; index += 1) {
    const result = observeNarrativeSourceSurface({
      projectId: "area2-data200-within-document-holdout",
      documentId: sourceId + ":" + role + "-" + (index + 1),
      revision: 0,
      language: languageBase,
      text: chunks[index],
      sourceFormat: "txt"
    }, { maxCodePoints: MAX_OBSERVATION_CODEPOINTS });
    if (result.status !== "complete") complete = false;
    language.push(result.languageFit?.status ?? "unverifiable");
    script.push(result.languageFit?.scriptStatus ?? "unverifiable");
    direction.push(result.languageFit?.directionStatus ?? "unverifiable");
    omissionCount += result.omissions?.length ?? 0;
    warningCount += result.warnings?.length ?? 0;
    observedCodePoints += result.counts?.codePoints ?? 0;
  }
  if (observedCodePoints !== Array.from(text).length) {
    throw new Error("La observación DATA-200 no reconcilia los puntos de código.");
  }
  return Object.freeze({
    complete, omissionCount, warningCount, observedCodePoints,
    languageFit: combineFit(language), scriptFit: combineFit(script),
    directionFit: combineFit(direction), chunkCount: chunks.length
  });
}
function diagnosticsReasons(result) {
  const reasons = [];
  if (!result.complete) reasons.push("incomplete-observation");
  if (result.omissionCount !== 0) reasons.push("observation-omissions");
  if (result.languageFit !== "consistent") reasons.push("language-fit-not-consistent");
  if (result.scriptFit !== "consistent") reasons.push("script-fit-not-consistent");
  if (result.directionFit !== "consistent") reasons.push("direction-fit-not-consistent");
  return reasons;
}
async function readProfileSource(workspaceRoot, trainingSource) {
  const sourceId = safeSourceId(trainingSource.sourceId);
  const sourceRoot = resolve(workspaceRoot, sourceId);
  if (!isWithin(workspaceRoot, sourceRoot)) throw new Error("sourceId DATA-200 fuera del workspace.");
  const directoryInfo = await lstat(sourceRoot, { bigint: true });
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) {
    throw new Error("El directorio de una fuente entrenada DATA-200 no es regular.");
  }
  const rootReal = await realpath(sourceRoot);
  if (!isWithin(workspaceRoot, rootReal)) throw new Error("La fuente DATA-200 resuelve fuera del workspace.");
  const manifestFile = await readRegularFile(rootReal, "manifest.json", 2 * 1024 * 1024,
    "Manifiesto DATA-200");
  const manifest = JSON.parse(manifestFile.text);
  if (manifest.sourceId !== sourceId ||
      manifest.resource?.baseLanguage !== trainingSource.languageBase ||
      manifest.resource?.languageTag !== trainingSource.languageTag) {
    throw new Error("El manifiesto DATA-200 no coincide con la fuente que figura en el perfil.");
  }
  const retrieval = manifest.resource?.retrieval;
  if (!retrieval || !Number.isSafeInteger(retrieval.byteLength) ||
      !/^[a-f0-9]{64}$/u.test(String(retrieval.sha256 ?? ""))) {
    throw new Error("El recibo de texto fuente no es válido para DATA-200.");
  }
  const sourceFile = await readRegularFile(rootReal, retrieval.relativePath, MAX_SOURCE_BYTES,
    "Texto fuente DATA-200");
  if (sourceFile.byteLength !== retrieval.byteLength ||
      sha256(sourceFile.bytes) !== retrieval.sha256 ||
      sourceFile.byteLength !== trainingSource.sourceByteLength ||
      retrieval.sha256 !== trainingSource.sourceTextSha256) {
    throw new Error("El texto fuente DATA-200 no coincide con el SHA-256 del perfil auditado.");
  }
  return Object.freeze({ manifest, text: sourceFile.text });
}
async function writeTrainingSegment(workspace, sourceId, manifest, trainingText) {
  const sourceRoot = resolve(workspace, sourceId);
  await mkdir(sourceRoot, { recursive: true, mode: 0o700 });
  const bytes = Buffer.from(trainingText, "utf8");
  const updatedManifest = structuredClone(manifest);
  updatedManifest.resource.retrieval = {
    ...updatedManifest.resource.retrieval,
    relativePath: "prepared-data200-training-segment.txt",
    byteLength: bytes.length,
    sha256: sha256(bytes)
  };
  updatedManifest.resource.withinDocumentHoldout = {
    protocol: "DATA-200-80-20-structural-segment",
    segmentRole: "training-prefix-only",
    originalSourceTextSha256: manifest.resource.retrieval.sha256,
    splitBoundary: "paragraph-line-or-sentence",
    trainingRatio: TRAIN_RATIO
  };
  await writeFile(resolve(sourceRoot, "manifest.json"),
    JSON.stringify(updatedManifest, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  await writeFile(resolve(sourceRoot, "prepared-data200-training-segment.txt"), bytes,
    { flag: "wx", mode: 0o600 });
}
function scoreHoldoutText(model, text) {
  const chunks = chunkAtGraphemeBoundaries(text);
  const accumulators = new Map();
  for (const chunk of chunks) {
    const scored = scoreAuthorizedDevelopmentText(model, chunk);
    for (const item of scored.comparisons) {
      let bucket = accumulators.get(item.languageBase);
      if (!bucket) {
        bucket = { weightedScore: 0, windows: 0, codePoints: 0, ngramWindows: 0 };
        accumulators.set(item.languageBase, bucket);
      }
      const weight = Math.max(1, item.ngramWindows);
      bucket.weightedScore += item.score * weight;
      bucket.windows += weight;
      bucket.codePoints += item.codePoints;
      bucket.ngramWindows += item.ngramWindows;
    }
  }
  const comparisons = [...accumulators.entries()]
    .map(([languageBase, item]) => ({
      languageBase,
      score: item.weightedScore / item.windows,
      codePoints: item.codePoints,
      ngramWindows: item.ngramWindows
    }))
    .sort((a, b) => b.score - a.score || a.languageBase.localeCompare(b.languageBase))
    .map((item, index) => ({ rank: index + 1, ...item }));
  if (comparisons.length === 0) {
    throw new Error("DATA-200 no obtuvo puntuaciones para el segmento reservado.");
  }
  return Object.freeze({
    status: "chunked-reference-profile-comparison-only",
    chunkCount: chunks.length,
    comparedLanguageCount: comparisons.length,
    comparisons: Object.freeze(comparisons.map(item => Object.freeze(item)))
  });
}
function calculateMetrics(samples) {
  const byLanguage = new Map();
  for (const sample of samples) {
    let bucket = byLanguage.get(sample.languageBase);
    if (!bucket) bucket = { languageBase: sample.languageBase, sampleCount: 0, top1CorrectCount: 0, rankTotal: 0 };
    bucket.sampleCount += 1;
    bucket.rankTotal += sample.expectedRank;
    if (sample.expectedRank === 1) bucket.top1CorrectCount += 1;
    byLanguage.set(sample.languageBase, bucket);
  }
  const perLanguage = [...byLanguage.values()].sort((a, b) => a.languageBase.localeCompare(b.languageBase))
    .map(item => ({
      languageBase: item.languageBase,
      sampleCount: item.sampleCount,
      top1CorrectCount: item.top1CorrectCount,
      top1Accuracy: item.top1CorrectCount / item.sampleCount,
      meanExpectedRank: item.rankTotal / item.sampleCount
    }));
  const top1CorrectCount = samples.filter(item => item.expectedRank === 1).length;
  return Object.freeze({
    evaluatedSourceCount: samples.length,
    evaluatedLanguageCount: byLanguage.size,
    top1CorrectCount,
    top1Accuracy: top1CorrectCount / samples.length,
    meanExpectedRank: samples.reduce((sum, item) => sum + item.expectedRank, 0) / samples.length,
    meanReciprocalRank: samples.reduce((sum, item) => sum + 1 / item.expectedRank, 0) / samples.length,
    perLanguage: Object.freeze(perLanguage)
  });
}
export async function evaluateCombinedAuthorizedDevelopmentHoldout({
  workspace = DEFAULT_DATA197_WORKSPACE
} = {}) {
  const absolute = resolve(workspace);
  const directoryInfo = await lstat(absolute, { bigint: true });
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) {
    throw new Error("Workspace DATA-197 inexistente o inseguro para DATA-200.");
  }
  const workspaceRoot = await realpath(absolute);
  const audited = await auditCombinedAuthorizedDevelopmentProfile({ workspace: workspaceRoot });
  if (audited.status !== "combined-profile-audit-passed") throw new Error("La auditoría DATA-197 no autorizó DATA-200.");
  const indexFile = await readRegularFile(workspaceRoot, "index.json", MAX_INDEX_BYTES, "Índice combinado DATA-200");
  JSON.parse(indexFile.text);
  const profileFile = await readRegularFile(workspaceRoot, DATA197_PROFILE_PATH, MAX_PROFILE_BYTES, "Perfil DATA-197 para DATA-200");
  if (sha256(profileFile.bytes) !== audited.profileSha256) throw new Error("El perfil DATA-197 cambió después de la auditoría.");
  const baseProfile = JSON.parse(profileFile.text);
  if (!Array.isArray(baseProfile.trainingSources) || baseProfile.trainingSources.length < 2) {
    throw new Error("DATA-200 necesita al menos dos fuentes entrenadas.");
  }
  const temporaryWorkspace = await mkdtemp(resolve(tmpdir(), "data200-within-document-holdout-"));
  const selected = [];
  const excluded = [];
  const holdoutSegments = [];
  try {
    for (const trainingSource of baseProfile.trainingSources) {
      const original = await readProfileSource(workspaceRoot, trainingSource);
      const split = splitWithinDocument(original.text, trainingSource.languageBase);
      if (!split.ok) {
        excluded.push({ sourceId: trainingSource.sourceId, reasonCodes: [split.reason] });
        continue;
      }
      const trainingDiagnostics = await observeSegment(split.trainingText, trainingSource.sourceId, trainingSource.languageBase, "training");
      const holdoutDiagnostics = await observeSegment(split.holdoutText, trainingSource.sourceId, trainingSource.languageBase, "holdout");
      const reasons = [
        ...diagnosticsReasons(trainingDiagnostics).map(code => "training-" + code),
        ...diagnosticsReasons(holdoutDiagnostics).map(code => "holdout-" + code)
      ];
      if (reasons.length > 0) {
        excluded.push({ sourceId: trainingSource.sourceId, reasonCodes: reasons });
        continue;
      }
      await writeTrainingSegment(temporaryWorkspace, trainingSource.sourceId, original.manifest, split.trainingText);
      selected.push({
        sourceId: trainingSource.sourceId,
        baseLanguage: trainingSource.languageBase,
        languageTag: trainingSource.languageTag,
        sourceLocale: original.manifest.resource.sourceLocale ?? trainingSource.languageTag,
        complete: trainingDiagnostics.complete,
        omissionCount: trainingDiagnostics.omissionCount,
        languageFit: trainingDiagnostics.languageFit,
        scriptFit: trainingDiagnostics.scriptFit,
        directionFit: trainingDiagnostics.directionFit
      });
      holdoutSegments.push({
        sourceId: trainingSource.sourceId,
        languageBase: trainingSource.languageBase,
        text: split.holdoutText,
        codePoints: split.holdoutCodePoints,
        trainingCodePoints: split.trainingCodePoints,
        trainingRatio: split.trainingRatio,
        splitLevel: split.level,
        trainingWarnings: trainingDiagnostics.warningCount,
        holdoutWarnings: holdoutDiagnostics.warningCount
      });
    }
    const languages = new Set(selected.map(item => item.baseLanguage));
    if (selected.length < 2 || languages.size < 2) {
      throw new Error("DATA-200 no tiene suficientes fuentes/idiomas con segmentos completos y consistentes.");
    }
    const trained = await trainAuthorizedDevelopmentProfile({
      workspace: temporaryWorkspace,
      summaries: selected,
      outputRelativePath: EVALUATION_PROFILE_PATH
    });
    const verified = await auditAuthorizedDevelopmentProfile({
      workspace: temporaryWorkspace,
      summaries: selected,
      expectedSha256: trained.profileSha256,
      profileRelativePath: EVALUATION_PROFILE_PATH
    });
    if (verified.status !== "profile-audit-passed") throw new Error("El perfil temporal DATA-200 no pasó la auditoría.");
    const evaluationProfileFile = await readRegularFile(temporaryWorkspace, EVALUATION_PROFILE_PATH,
      MAX_PROFILE_BYTES, "Perfil temporal DATA-200");
    if (sha256(evaluationProfileFile.bytes) !== trained.profileSha256) throw new Error("SHA-256 del perfil temporal DATA-200 cambió.");
    const evaluationProfile = JSON.parse(evaluationProfileFile.text);
    const samples = [];
    let totalHoldoutCodePoints = 0, totalWarnings = 0;
    for (const sample of holdoutSegments) {
      const scored = scoreHoldoutText(evaluationProfile, sample.text);
      const expected = scored.comparisons.find(item => item.languageBase === sample.languageBase);
      if (!expected) {
        excluded.push({ sourceId: sample.sourceId, reasonCodes: ["expected-language-not-in-evaluation-profile"] });
        continue;
      }
      samples.push({
        sourceId: sample.sourceId,
        languageBase: sample.languageBase,
        expectedRank: expected.rank,
        topRankedLanguage: scored.comparisons[0]?.languageBase ?? null,
        codePoints: sample.codePoints,
        trainingCodePoints: sample.trainingCodePoints,
        trainingRatio: sample.trainingRatio,
        splitLevel: sample.splitLevel
      });
      totalHoldoutCodePoints += sample.codePoints;
      totalWarnings += sample.trainingWarnings + sample.holdoutWarnings;
    }
    if (samples.length < 2) throw new Error("DATA-200 produjo menos de dos segmentos puntuables.");
    return Object.freeze({
      status: "within-document-holdout-evaluated",
      protocol: "DATA-200-80-20-within-document-structural-boundary",
      profileAuditStatus: audited.status,
      evaluationProfileAuditStatus: verified.status,
      originalTrainedSourceCount: audited.trainedSourceCount,
      evaluatedSourceCount: samples.length,
      evaluatedLanguageCount: new Set(samples.map(item => item.languageBase)).size,
      evaluatedLanguages: Object.freeze([...new Set(samples.map(item => item.languageBase))].sort()),
      totalHoldoutCodePoints,
      totalSegmentWarnings: totalWarnings,
      excludedSourceCount: excluded.length,
      exclusions: Object.freeze(excluded),
      evaluationProfileSha256: trained.profileSha256,
      metrics: calculateMetrics(samples),
      independentWorkHoldout: false,
      independentAuthorHoldout: false,
      goldEvaluation: false,
      nativeValidation: false,
      calibratedProbability: false,
      privacy: Object.freeze({
        holdoutTextStored: false,
        holdoutTextPrinted: false,
        holdoutTextReturned: false,
        temporaryTrainingSegmentsRemoved: true,
        temporaryProfileRemoved: true
      }),
      limitations: Object.freeze([
        "Cada holdout pertenece al mismo documento/autor cuyo prefijo entrenó el perfil temporal.",
        "No mide generalización a otras obras, autores, géneros, períodos, dialectos o variantes.",
        "No es gold, validación nativa ni evaluación de comprensión.",
        "Los scores son referencias ortográficas relativas, no probabilidades calibradas ni asignaciones de idioma.",
        "Los sufijos largos se puntúan en bloques Unicode de hasta 200.000 puntos y se agregan ponderando por ventanas n-grama."
      ])
    });
  } finally {
    await rm(temporaryWorkspace, { recursive: true, force: true });
  }
}
export function parseData200Arguments(argv) {
  const values = new Map();
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") return Object.freeze({ help: true });
    const match = /^--workspace=(.*)$/u.exec(arg);
    if (!match || !match[1].trim() || values.has("workspace")) {
      throw new TypeError("Argumento DATA-200 inválido o repetido: " + arg);
    }
    values.set("workspace", match[1]);
  }
  return Object.freeze({ help: false, workspace: resolve(values.get("workspace") ?? DEFAULT_DATA197_WORKSPACE) });
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseData200Arguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-200 — holdout interno 80/20 por párrafo/línea/oración sobre las mismas obras.\n" +
      "npm --prefix 2 run evaluate:combined-authorized-development-holdout -- [--workspace=RUTA]\n" +
      "No equivale a evaluación independiente, gold ni validación nativa.\n"
    );
    return 0;
  }
  const result = await evaluateCombinedAuthorizedDevelopmentHoldout(args);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write("DATA-200 ERROR: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
