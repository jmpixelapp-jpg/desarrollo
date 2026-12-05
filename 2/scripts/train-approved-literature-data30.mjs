#!/usr/bin/env node
/**
 * DATA-185: source-specific auxiliary acquisition and statistical preparation
 * for the exact 30-work CC0/public-domain owner allowlist. Raw text is transient.
 * This pipeline never writes into DATA-30's project-authored corpus.
 */
import { createHash, randomUUID } from "node:crypto";
import {
  mkdir, lstat, realpath, readFile, writeFile, rename, rm
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  observeNarrativeSourceSurface
} from "../dist/index.js";
import {
  assertApprovedTrainingSource,
  EXTERNAL_CORPUS_POLICY_ID
} from "../../1/scripts/external-corpus-policy.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = path.resolve(HERE, "..");
const REPOSITORY_ROOT = path.resolve(AREA_ROOT, "..");
const OWNER_ALLOWLIST = path.resolve(
  AREA_ROOT, "../1/data/external-corpus/authorized-literature-sources-v1.json"
);
export const PRIVATE_ROOT = path.resolve(AREA_ROOT, ".private-training-corpus");
export const DEFAULT_OUTPUT_DIR = path.resolve(
  PRIVATE_ROOT, "data30-approved-literature"
);
export const DATA30_EXTERNAL_TRAINING_POLICY_ID =
  "OWNER-DATA30-CC0-PD-AUXILIARY-TRAINING-2026-12-05";
export const DATA30_EXTERNAL_TRAINING_REGISTRY_ID =
  "DATA30-APPROVED-LITERATURE-AUXILIARY-2026-12-05";
export const DEFAULT_MAX_CODE_POINTS = 12000;
export const MIN_MAX_CODE_POINTS = 4000;
export const MAX_MAX_CODE_POINTS = 50000;
const TRAINING_PERCENT = 75;
const EXPECTED_LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar",
  "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
  "vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const sha256 = value => createHash("sha256").update(value).digest("hex");
const sha256Utf8 = value => sha256(Buffer.from(value, "utf8"));
const within = (parent, candidate) => {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === "" ||
    (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
};
function fail(message, code = "DATA30_EXTERNAL_TRAINING_FAILED") {
  throw Object.assign(new Error(message), { code });
}
function sourceLicense(source) {
  return source.collectionLicense ?? source.workLicense ?? "";
}
function validateRegistry(registry) {
  if (!registry || typeof registry !== "object" || Array.isArray(registry) ||
      registry.schemaVersion !== "1.0.0" ||
      registry.registryId !== "RUNTIME-30-LITERATURE-TRAINING-2026-12-05" ||
      registry.policyId !== EXTERNAL_CORPUS_POLICY_ID ||
      registry.requiredLanguageCount !== 30 ||
      registry.sources?.length !== 30 ||
      registry.trainingAllowed !== true ||
      registry.modelCreationAllowed !== true ||
      registry.derivedProfileCreationAllowed !== true ||
      registry.rawTextPersistenceAllowed !== false ||
      registry.rawTextPrintedAllowed !== false ||
      registry.rawTextUploadedAllowed !== false ||
      registry.rawTextCommittedAllowed !== false) {
    fail("La allowlist canónica de 30 obras no cumple su contrato vigente.", "SOURCE_REGISTRY_INVALID");
  }
  const languages = registry.sources.map(source => source?.languageBase);
  if (new Set(languages).size !== 30 ||
      EXPECTED_LANGUAGES.some((language, index) => languages[index] !== language)) {
    fail("La allowlist no contiene exactamente los 30 idiomas base en el orden canónico.", "SOURCE_LANGUAGE_COVERAGE_INVALID");
  }
  const ids = new Set();
  for (const source of registry.sources) {
    if (ids.has(source.sourceId)) fail("Hay sourceId duplicado en la allowlist.", "SOURCE_REGISTRY_INVALID");
    ids.add(source.sourceId);
    assertApprovedTrainingSource(source);
  }
  return registry;
}


function normalizeTrainingText(value, languageBase) {
  const canonical = value.normalize("NFC");
  try {
    return canonical.toLocaleLowerCase(languageBase);
  } catch {
    return canonical.toLowerCase();
  }
}
function createCharacterNgramAccumulator() {
  return { totalRecords: 0, languages: new Map() };
}
function addCharacterNgramRecord(accumulator, record) {
  if (!accumulator || !(accumulator.languages instanceof Map) ||
      typeof record?.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(record.languageBase) ||
      typeof record.sourceLanguageCode !== "string" || !/^[a-z]{3,4}$/u.test(record.sourceLanguageCode) ||
      typeof record.text !== "string" || record.text.trim().length === 0) {
    throw new TypeError("Registro n-grama DATA-30 sin idioma, código fuente o texto válido.");
  }
  const bucket = accumulator.languages.get(record.languageBase) ?? {
    languageBase: record.languageBase,
    sourceLanguageCodes: new Set(),
    sources: new Set(),
    recordCount: 0,
    totalCodePoints: 0,
    licenses: new Map(),
    counts: new Map([[1,new Map()],[2,new Map()],[3,new Map()]])
  };
  const characters = Array.from(normalizeTrainingText(record.text, record.languageBase));
  bucket.recordCount++;
  bucket.totalCodePoints += characters.length;
  bucket.sourceLanguageCodes.add(record.sourceLanguageCode);
  if (typeof record.source === "string") bucket.sources.add(record.source);
  if (typeof record.license === "string") {
    bucket.licenses.set(record.license, (bucket.licenses.get(record.license) ?? 0) + 1);
  }
  for (const order of [1,2,3]) {
    const counts = bucket.counts.get(order);
    for (let index = 0; index + order <= characters.length; index++) {
      const gram = characters.slice(index, index + order).join("");
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
  }
  accumulator.languages.set(record.languageBase, bucket);
  accumulator.totalRecords++;
  return accumulator;
}
function finalizeCharacterNgramModel(accumulator, { alpha = 0.1, manifestSha256 = null } = {}) {
  if (!accumulator || !(accumulator.languages instanceof Map) || accumulator.totalRecords < 1) {
    throw new Error("No hay registros válidos para el perfil auxiliar DATA-30.");
  }
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 10) throw new RangeError("alpha no válido.");
  if (manifestSha256 !== null && !/^[a-f0-9]{64}$/u.test(manifestSha256)) {
    throw new TypeError("manifestSha256 debe ser SHA-256 hexadecimal.");
  }
  const languages = [...accumulator.languages.values()].sort((a,b)=>a.languageBase.localeCompare(b.languageBase))
    .map(bucket => {
      const orders = {};
      for (const order of [1,2,3]) {
        const hashed = new Map();
        for (const [gram,count] of bucket.counts.get(order)) {
          const key = sha256(order + "\u0000" + gram);
          hashed.set(key,(hashed.get(key)??0)+count);
        }
        const entries = [...hashed.entries()].sort(([a],[b])=>a.localeCompare(b));
        orders[String(order)] = {
          order,
          totalNgrams: entries.reduce((sum,item)=>sum+item[1],0),
          vocabularySize: entries.length,
          countsBySha256: Object.fromEntries(entries)
        };
      }
      return {
        languageBase: bucket.languageBase,
        sourceLanguageCodes: [...bucket.sourceLanguageCodes].sort(),
        sources: [...bucket.sources].sort(),
        licenses: Object.fromEntries([...bucket.licenses.entries()].sort(([a],[b])=>a.localeCompare(b))),
        recordCount: bucket.recordCount,
        totalCodePoints: bucket.totalCodePoints,
        orders
      };
    });
  return {
    schemaVersion: "data30-hashed-character-ngram-profile/0.1.0",
    modelType: "hashed-unicode-character-ngram-frequency-profile",
    modelScope: "DATA-30 external auxiliary source-development profile",
    normalization: "Unicode NFC followed by locale-aware lowercase using Node.js ICU; source text remains unchanged",
    normalizationRuntime: {
      node: process.versions.node,
      icu: process.versions.icu ?? null,
      unicode: process.versions.unicode ?? null
    },
    tokenization: "Unicode code points; no language-specific word tokenizer",
    ngramOrders: [1,2,3],
    smoothing: { method: "additive", alpha },
    totalRecords: accumulator.totalRecords,
    languageCount: languages.length,
    manifestSha256,
    languages,
    privacy: {
      rawSourceTextStored: false,
      rawSourceTextPrinted: false,
      ngramStringsStored: false,
      ngramKeys: "SHA-256 of order + NUL + normalized Unicode code-point n-gram",
      outputMustRemainPrivate: true
    },
    limitations: [
      "Statistical orthographic profile only; not a neural, semantic, syntactic, morphological or translation model.",
      "Source composition, era, genre, dialect and register affect character distributions.",
      "Same-work holdout is not independent gold or human validation."
    ]
  };
}
function scoreTextWithCharacterNgramProfiles(model, value) {
  if (model?.schemaVersion !== "data30-hashed-character-ngram-profile/0.1.0" ||
      !Array.isArray(model.languages) || !Array.isArray(model.ngramOrders)) {
    throw new TypeError("Perfil auxiliar DATA-30 no admitido.");
  }
  const weights = {1:0.2,2:0.3,3:0.5};
  return model.languages.map(language => {
    const characters = Array.from(normalizeTrainingText(value,language.languageBase));
    const perOrder = {};
    let weighted = 0, weightTotal = 0;
    for (const order of model.ngramOrders) {
      const profile = language.orders[String(order)];
      const denominator = profile.totalNgrams + model.smoothing.alpha * (profile.vocabularySize + 1);
      let logTotal = 0, count = 0;
      for (let i=0;i+order<=characters.length;i++) {
        const gram = characters.slice(i,i+order).join("");
        const key = sha256(order + "\u0000" + gram);
        logTotal += Math.log(((profile.countsBySha256[key]??0)+model.smoothing.alpha)/denominator);
        count++;
      }
      if(count>0) {
        const score = logTotal/count;
        perOrder[String(order)] = score;
        weighted += score*weights[order];
        weightTotal += weights[order];
      }
    }
    return {
      languageBase: language.languageBase,
      score: weightTotal>0?weighted/weightTotal:null,
      perOrder,
      codePoints: characters.length
    };
  });
}

export function parseApprovedLiteratureData30Options(args = []) {
  let maxCodePoints = DEFAULT_MAX_CODE_POINTS;
  let outputDir = DEFAULT_OUTPUT_DIR;
  const seen = new Set();
  let help = false;
  for (const arg of args) {
    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }
    const match = /^--(max-code-points|output-dir)=(.*)$/u.exec(arg);
    if (!match || seen.has(match[1])) {
      fail("Opciones admitidas: --max-code-points=N y --output-dir=PATH.", "INVALID_ARGUMENT");
    }
    seen.add(match[1]);
    if (match[1] === "max-code-points") maxCodePoints = Number(match[2]);
    else outputDir = path.resolve(match[2]);
  }
  if (!Number.isSafeInteger(maxCodePoints) ||
      maxCodePoints < MIN_MAX_CODE_POINTS || maxCodePoints > MAX_MAX_CODE_POINTS) {
    fail("max-code-points debe estar entre 4000 y 50000.", "INVALID_ARGUMENT");
  }
  if (!within(PRIVATE_ROOT, outputDir)) {
    fail("La salida debe permanecer dentro de 2/.private-training-corpus/.", "OUTPUT_PATH_NOT_PRIVATE");
  }
  return Object.freeze({ maxCodePoints, outputDir, help });
}

function countMatches(value, pattern) {
  return [...String(value).matchAll(pattern)].length;
}
function buildSourceSnapshot(source, sample) {
  return {
    projectId: "data30-approved-external-literature-development",
    documentId: "external-" + source.sourceId,
    revision: 1,
    language: source.languageBase,
    sourceFormat: "txt",
    title: source.title,
    text: sample
  };
}
function summarizeSurface(source, sample, acquired) {
  const snapshot = buildSourceSnapshot(source, sample);
  const observed = observeNarrativeSourceSurface(snapshot, {
    maxCodePoints: Math.max(1, Array.from(sample).length)
  });
  const codePoints = Array.from(sample).length;
  const quality = {
    empty: sample.trim().length === 0,
    replacementCharacterCount: countMatches(sample, /\uFFFD/gu),
    nulCharacterCount: countMatches(sample, /\u0000/gu),
    controlCharacterCount: countMatches(sample, /[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu),
    malformedSurrogateCount: observed.counts.malformedSurrogates,
    duplicateSampleSha256: null
  };
  return {
    languageBase: source.languageBase,
    languageName: source.languageName,
    sourceId: source.sourceId,
    title: source.title,
    author: source.author,
    sourceType: source.sourceType,
    sourceLocale: source.locale ?? null,
    sourceLanguageDescription: source.expectedLanguage ?? source.languageName,
    exactLocaleDeclared: typeof source.locale === "string",
    workLicense: source.workLicense,
    collectionLicense: source.collectionLicense ?? null,
    rightsJurisdiction: source.rightsJurisdiction ?? "United States",
    sourceUrl: acquired.sourceUrl,
    rightsProofUrl: acquired.proofUrl,
    rawSourceSha256: acquired.rawSha256,
    normalizedTextSha256: acquired.textSha256,
    sampleSha256: sha256Utf8(sample),
    rawSourceBytes: acquired.rawBytes,
    sampleUtf8Bytes: Buffer.byteLength(sample, "utf8"),
    sampledCodePoints: codePoints,
    sampledUtf16Units: sample.length,
    ocr: acquired.ocr ?? null,
    observer: {
      sourceSurfaceVersion: observed.version,
      status: observed.status,
      processedTextUnits: observed.processedTextUnits,
      declaredLanguage: observed.declaredLanguage,
      declaredDirection: observed.declaredDirection,
      languageFitStatus: observed.languageFit.status,
      orthographicEvidenceStatus: observed.orthographicEvidence.processingStatus,
      orthographicAssessmentStatus: observed.orthographicEvidence.assessment.status,
      counts: observed.counts,
      sourceStructureVersion: observed.sourceStructure.version,
      structureCounts: observed.sourceStructure.counts,
      quoteObservationVersion: observed.quoteBoundaries.version,
      quoteCounts: {
        quotedSpans: observed.quoteBoundaries.quotedSpans.length,
        openCandidates: observed.quoteBoundaries.openCandidates.length,
        delimiters: observed.quoteBoundaries.delimiters.length,
        unmatchedClosingCount: observed.quoteBoundaries.unmatchedClosingCount,
        maximumNestingDepth: observed.quoteBoundaries.maximumNestingDepth
      },
      numericObservationVersion: observed.numericSequences.version,
      numericCounts: {
        digitCount: observed.numericSequences.digitCount,
        ideographicNumeralCount: observed.numericSequences.ideographicNumeralCount,
        numericSymbolCount: observed.numericSequences.numericSymbolCount,
        candidates: observed.numericSequences.candidates.length,
        bySystem: observed.numericSequences.countsByNumericSystem
      },
      punctuationObservationVersion: observed.punctuation.version,
      punctuationCounts: {
        markCount: observed.punctuation.markCount,
        uniqueMarkCount: observed.punctuation.uniqueMarkCount,
        malformedSurrogateCount: observed.punctuation.malformedSurrogateCount,
        byRole: observed.punctuation.countsByRole
      },
      mixedScriptUnitCount: observed.mixedScriptUnits.length,
      scriptRunCount: observed.scriptRuns.length,
      warningLayerCounts: observed.warningLayerCounts
    },
    quality
  };
}

async function ensurePrivateOutputDirectory(outputDir) {
  const resolved = path.resolve(outputDir);
  if (!within(PRIVATE_ROOT, resolved)) {
    fail("La salida debe permanecer dentro de 2/.private-training-corpus/.", "OUTPUT_PATH_NOT_PRIVATE");
  }
  await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  await mkdir(resolved, { recursive: true, mode: 0o700 });
  const privateInfo = await lstat(PRIVATE_ROOT);
  const outputInfo = await lstat(resolved);
  if (privateInfo.isSymbolicLink() || !privateInfo.isDirectory() ||
      outputInfo.isSymbolicLink() || !outputInfo.isDirectory()) {
    fail("La salida privada debe usar directorios físicos no simbólicos.", "OUTPUT_PATH_NOT_PRIVATE");
  }
  const [privateReal, outputReal] = await Promise.all([realpath(PRIVATE_ROOT), realpath(resolved)]);
  if (!within(privateReal, outputReal)) {
    fail("La ruta física de salida escapa del workspace privado.", "OUTPUT_PATH_NOT_PRIVATE");
  }
  return outputReal;
}
async function writePrivateAtomic(directory, filename, content) {
  const target = path.resolve(directory, filename);
  if (!within(directory, target)) fail("Nombre de artefacto no válido.", "OUTPUT_PATH_NOT_PRIVATE");
  const temporary = path.resolve(directory, filename + "." + process.pid + "." + randomUUID() + ".tmp");
  try {
    await writeFile(temporary, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

function evaluateHoldout(profile, holdouts) {
  const perLanguage = [];
  const confusion = new Map();
  let top1Correct = 0;
  let top3Correct = 0;
  let scored = 0;
  for (const languageBase of EXPECTED_LANGUAGES) {
    const text = holdouts.get(languageBase);
    if (typeof text !== "string" || text.length === 0) {
      fail("Falta el holdout transitorio de " + languageBase + ".", "HOLDOUT_INCOMPLETE");
    }
    const ranked = scoreTextWithCharacterNgramProfiles(profile, text)
      .filter(item => Number.isFinite(item.score))
      .sort((left, right) => right.score - left.score ||
        left.languageBase.localeCompare(right.languageBase));
    const top = ranked[0];
    if (ranked.length !== 30 || !top) {
      fail("La puntuación holdout no produjo 30 perfiles.", "HOLDOUT_SCORING_INCOMPLETE");
    }
    const expectedRank = ranked.findIndex(item => item.languageBase === languageBase) + 1;
    const correctTop1 = top.languageBase === languageBase;
    const correctTop3 = ranked.slice(0, 3).some(item => item.languageBase === languageBase);
    if (correctTop1) top1Correct++;
    if (correctTop3) top3Correct++;
    scored++;
    const key = languageBase + "->" + top.languageBase;
    confusion.set(key, (confusion.get(key) ?? 0) + 1);
    perLanguage.push({
      languageBase,
      rankedTop1: top.languageBase,
      correctTop1,
      correctTop3,
      rankOfExpectedLanguage: expectedRank,
      top1Score: Number(top.score.toFixed(8)),
      expectedScore: Number(ranked.find(item => item.languageBase === languageBase).score.toFixed(8))
    });
    holdouts.delete(languageBase);
  }
  return {
    status: scored === 30 ? "complete" : "partial",
    method: "final-25-percent-of-each-allowlisted-source-sample-held-out-by-code-point",
    scope: "same-work internal holdout; not independent gold or human validation",
    recordsEvaluated: scored,
    languagesEvaluated: perLanguage.length,
    top1Accuracy: Number((top1Correct / Math.max(1, scored)).toFixed(6)),
    top3Recall: Number((top3Correct / Math.max(1, scored)).toFixed(6)),
    confusionPairs: [...confusion.entries()].map(([pair, count]) => {
      const [expectedLanguage, predictedLanguage] = pair.split("->");
      return { expectedLanguage, predictedLanguage, count };
    }).sort((left, right) => left.expectedLanguage.localeCompare(right.expectedLanguage)),
    perLanguage,
    independentGoldValidation: false,
    independentHumanReview: false,
    rawTextStored: false,
    rawTextPrinted: false
  };
}

export async function trainApprovedLiteratureData30(options = {}, dependencies = {}) {
  const maxCodePoints = options.maxCodePoints ?? DEFAULT_MAX_CODE_POINTS;
  if (!Number.isSafeInteger(maxCodePoints) ||
      maxCodePoints < MIN_MAX_CODE_POINTS || maxCodePoints > MAX_MAX_CODE_POINTS) {
    fail("maxCodePoints debe estar entre 4000 y 50000.", "INVALID_ARGUMENT");
  }
  const registry = validateRegistry(
    dependencies.registry ?? JSON.parse(await readFile(OWNER_ALLOWLIST, "utf8"))
  );
  const accumulator = createCharacterNgramAccumulator();
  const sourceRows = [];
  const trainingCoverage = new Set();
  const sourceIds = new Set();
  const holdouts = new Map();
  const duplicateSamples = new Map();
  let sampledCodePoints = 0;
  let totalSourceBytes = 0;

  const onAcquiredSample = async (source, sample, acquired) => {
    if (typeof sample !== "string" || Array.from(sample).length < 4000) {
      fail("La muestra real de " + source?.languageBase + " es demasiado corta.", "SOURCE_SAMPLE_TOO_SHORT");
    }
    const canonical = registry.sources.find(item => item.sourceId === source?.sourceId);
    if (!canonical || JSON.stringify(canonical) !== JSON.stringify(source)) {
      fail("La fuente no coincide exactamente con la allowlist canónica.", "SOURCE_NOT_ALLOWLISTED");
    }
    assertApprovedTrainingSource(source);
    if (sourceIds.has(source.sourceId) || trainingCoverage.has(source.languageBase)) {
      fail("La fuente o idioma aparece más de una vez.", "DUPLICATE_SOURCE");
    }
    const license = sourceLicense(source);
    if (!license || typeof acquired?.rawSha256 !== "string" ||
        !/^[a-f0-9]{64}$/u.test(acquired.rawSha256) ||
        typeof acquired?.textSha256 !== "string" ||
        !/^[a-f0-9]{64}$/u.test(acquired.textSha256) ||
        !Number.isSafeInteger(acquired?.rawBytes) || acquired.rawBytes < 1) {
      fail("Faltan hashes o metadatos de adquisición verificados.", "SOURCE_PROVENANCE_INCOMPLETE");
    }

    let transientSample = sample;
    try {
      const metrics = summarizeSurface(source, transientSample, acquired);
      const sampleHash = metrics.sampleSha256;
      if (duplicateSamples.has(sampleHash)) {
        metrics.quality.duplicateSampleSha256 = sampleHash;
        duplicateSamples.set(sampleHash, [...duplicateSamples.get(sampleHash), source.languageBase]);
      } else {
        duplicateSamples.set(sampleHash, [source.languageBase]);
      }

      const points = Array.from(transientSample);
      const trainingLength = Math.floor(points.length * TRAINING_PERCENT / 100);
      const trainText = points.slice(0, trainingLength).join("");
      const holdoutText = points.slice(trainingLength).join("");
      if (Array.from(trainText).length < 3000 || Array.from(holdoutText).length < 1000) {
        fail("La partición train/holdout quedó por debajo del mínimo.", "TRAIN_HOLDOUT_SPLIT_INVALID");
      }
      addCharacterNgramRecord(accumulator, {
        languageBase: source.languageBase,
        sourceLanguageCode: source.iso6393,
        text: trainText,
        source: source.sourceId,
        license
      });
      holdouts.set(source.languageBase, holdoutText);
      trainingCoverage.add(source.languageBase);
      sourceIds.add(source.sourceId);
      sampledCodePoints += points.length;
      totalSourceBytes += acquired.rawBytes;
      sourceRows.push(metrics);
      if (typeof dependencies.onProgress === "function") {
        await dependencies.onProgress(Object.freeze({
          event: "source-prepared",
          languageBase: source.languageBase,
          sourceId: source.sourceId,
          sampledCodePoints: metrics.sampledCodePoints,
          rawSourceBytes: metrics.rawSourceBytes,
          sourceType: metrics.sourceType,
          ocrUnreviewed: metrics.ocr?.unreviewed === true,
          completedSources: sourceRows.length,
          expectedSources: 30
        }));
      }
      // Remove transient references before returning to the outer acquisition loop.
      transientSample = "";
    } finally {
      transientSample = "";
    }
  };

  let validateImpl = dependencies.validateImpl;
  if (typeof validateImpl !== "function") {
    const acquisition = await import("../../1/scripts/acquire-train-approved-literature-runtime30.mjs");
    validateImpl = acquisition.validateApprovedLiteratureRuntime30;
  }
  const validation = await validateImpl(
    { maxCodePoints },
    {
      ...(dependencies.validationDependencies ?? {}),
      registry,
      onAcquiredSample
    }
  );
  if (sourceRows.length !== 30 || sourceIds.size !== 30 ||
      trainingCoverage.size !== 30 ||
      EXPECTED_LANGUAGES.some(language => !trainingCoverage.has(language))) {
    fail("La adquisición/preparación real no completó exactamente 30/30 idiomas.",
      "DATA30_ACQUISITION_INCOMPLETE");
  }
  if (validation?.languagesWithTemporaryText !== 30 ||
      validation?.languagesRuntimeValidated !== 30 ||
      validation?.trainingPerformed !== false) {
    fail("La validación del importador no confirmó las 30 fuentes y el recorrido runtime.",
      "SOURCE_RUNTIME_VALIDATION_INCOMPLETE");
  }
  if (accumulator.languages.size !== 30 || accumulator.totalRecords !== 30) {
    fail("La preparación estadística no produjo exactamente un registro por idioma.",
      "DATA30_TRAINING_COVERAGE_INVALID");
  }

  const sourceMetadataCanonical = JSON.stringify(sourceRows);
  const provenanceSha256 = sha256(sourceMetadataCanonical);
  const profile = finalizeCharacterNgramModel(accumulator, { alpha: 0.1, manifestSha256: provenanceSha256 });
  profile.modelScope = "DATA-30 external auxiliary source-development profile";
  profile.trainingPurpose = "source-acquisition and Unicode orthographic preparation diagnostics only";
  profile.policyId = DATA30_EXTERNAL_TRAINING_POLICY_ID;
  profile.sourceRegistryId = DATA30_EXTERNAL_TRAINING_REGISTRY_ID;
  profile.trainingSourcePolicyId = EXTERNAL_CORPUS_POLICY_ID;
  profile.productIncorporationAllowed = false;
  profile.rawSourceTextStored = false;
  profile.rawSourceTextPrinted = false;
  profile.rawSourceTextUploaded = false;
  profile.rawSourceTextCommitted = false;

  const holdoutEvaluation = evaluateHoldout(profile, holdouts);
  const profileJson = JSON.stringify(profile, null, 2) + "\n";
  const profileSha256 = sha256(profileJson);
  const duplicateSampleGroups = [...duplicateSamples.entries()]
    .filter(([, languages]) => languages.length > 1)
    .map(([sampleSha256, languages]) => ({ sampleSha256, languages: [...languages].sort() }));
  const exactLocaleCount = sourceRows.filter(item => item.exactLocaleDeclared).length;
  const report = {
    schemaVersion: "data30-approved-external-literature-training-report/0.1.0",
    reportId: DATA30_EXTERNAL_TRAINING_REGISTRY_ID,
    status: "complete-30-language-external-auxiliary-training",
    createdAt: new Date().toISOString(),
    policyId: DATA30_EXTERNAL_TRAINING_POLICY_ID,
    sourceTrainingPolicyId: EXTERNAL_CORPUS_POLICY_ID,
    sourceRegistryId: registry.registryId,
    sourceRegistrySha256: sha256(JSON.stringify(registry)),
    sourceCount: sourceRows.length,
    baseLanguageCount: trainingCoverage.size,
    exactSourceLocaleCount: exactLocaleCount,
    targetVariantCoverageCount: 0,
    sampledCodePoints,
    totalSourceBytes,
    trainingRecordCount: accumulator.totalRecords,
    trainingCodePoints: profile.languages.reduce((sum, language) => sum + language.totalCodePoints, 0),
    profileSha256,
    profileBytes: Buffer.byteLength(profileJson, "utf8"),
    holdoutEvaluation,
    duplicateSampleGroups,
    sources: sourceRows,
    validation: {
      runtimeValidationStatus: validation.status,
      languagesWithTemporaryText: validation.languagesWithTemporaryText,
      languagesRuntimeValidated: validation.languagesRuntimeValidated,
      trainingPerformedByRuntimeValidator: validation.trainingPerformed,
      runtimeLayerCoverage: validation.layerCoverage ?? null
    },
    provenance: {
      sourceMetadataSha256: provenanceSha256,
      allThirtySourcesMatchedCanonicalAllowlist: true,
      rawSourceTextPersisted: false,
      rawSourceTextPrinted: false,
      rawSourceTextUploaded: false,
      rawSourceTextCommitted: false
    },
    classification: {
      externalAuxiliaryMaterial: true,
      projectAuthoredCorpus: false,
      humanAuthorshipByProject: false,
      gold: false,
      independentHumanReview: false,
      productIncorporationAllowed: false,
      data30OwnedCorpusEffect: "none",
      data30VariantCoverageEffect: "none"
    },
    limitations: [
      "Solo se emplean las 30 obras exactas fijadas en la allowlist CC0/dominio público; no se habilitan fuentes nuevas ni adaptadores genéricos.",
      "Una obra por idioma base no acredita diversidad de género, dialecto, época o registro.",
      "Las etiquetas regionales solo se informan cuando la fuente declara un locale explícito; no se infieren variantes regionales.",
      "El perfil de n-gramas es un baseline estadístico ortográfico; no es un modelo neuronal ni una herramienta de comprensión semántica.",
      "El holdout procede de la misma obra fuente y no constituye gold ni validación humana independiente.",
      "Los resultados externos no se mezclan con escritos originales del proyecto, corpus humano propio, QA sintético o gold."
    ]
  };

  let artifacts = null;
  if (options.writeArtifacts !== false) {
    const outputDir = await ensurePrivateOutputDirectory(options.outputDir ?? DEFAULT_OUTPUT_DIR);
    await writePrivateAtomic(outputDir, "hashed-character-ngram-profile.json", profileJson);
    await writePrivateAtomic(outputDir, "training-report.json", JSON.stringify(report, null, 2) + "\n");
    artifacts = {
      outputDirectory: outputDir,
      profileFile: "hashed-character-ngram-profile.json",
      reportFile: "training-report.json"
    };
  }
  return Object.freeze({ status: report.status, report, profile, artifacts });
}

export function approvedLiteratureData30Usage() {
  return [
    "DATA-30 auxiliary acquisition/training from the exact 30-source CC0/public-domain allowlist",
    "node scripts/train-approved-literature-data30.mjs [--max-code-points=12000] [--output-dir=.private-training-corpus/data30-approved-literature]",
    "Raw source text is transient only; private outputs contain hashed n-grams, provenance and aggregate diagnostics.",
    "External records never enter the project-authored DATA-30 corpus or its 97-tag coverage."
  ].join("\n");
}

async function main(argv = process.argv.slice(2)) {
  const parsed = parseApprovedLiteratureData30Options(argv);
  if (parsed.help) {
    process.stdout.write(approvedLiteratureData30Usage() + "\n");
    return;
  }
  const result = await trainApprovedLiteratureData30(parsed, {
    onProgress: progress => process.stderr.write(JSON.stringify(progress) + "\\n")
  });
  process.stdout.write(JSON.stringify({
    status: result.status,
    sourceCount: result.report.sourceCount,
    baseLanguageCount: result.report.baseLanguageCount,
    exactSourceLocaleCount: result.report.exactSourceLocaleCount,
    sampledCodePoints: result.report.sampledCodePoints,
    trainingCodePoints: result.report.trainingCodePoints,
    holdoutTop1Accuracy: result.report.holdoutEvaluation.top1Accuracy,
    duplicateSampleGroupCount: result.report.duplicateSampleGroups.length,
    profileSha256: result.report.profileSha256,
    rawSourceTextPersisted: false,
    data30OwnedCorpusEffect: "none",
    artifacts: result.artifacts
  }, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write(JSON.stringify({
      code: error?.code ?? "DATA30_EXTERNAL_TRAINING_FAILED",
      message: String(error?.message ?? error)
    }) + "\n");
    process.exitCode = 1;
  });
}
