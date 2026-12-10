#!/usr/bin/env node
/**
 * DATA-30 — train the experimental causal subword Transformer on the
 * exact rights-reviewed Wikisource seed. Source text and checkpoint stay
 * in private ephemeral storage; only an aggregate training receipt is public.
 */
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile, lstat, realpath } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  trainMultilingualSubwordTokenizer, selectBalancedTokenizerDocuments
} from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordTransformer, generateNeuralSubwordTransformerText,
  serializeNeuralSubwordTransformer
} from "./neural-subword-language-model.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFEST = resolve(HERE, "../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json");
const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus/wikimedia-wikisource");
const ALLOWED_TRANSCRIPTION_LICENSES = new Set(["cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0", "cc0-1.0"]);
function invariant(condition, message) { if (!condition) throw new Error("DATA-30 Wikisource neural training: " + message); }
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function parseJsonl(value) {
  const lines = value.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  invariant(lines.length > 0 && lines.every(line => line.trim()), "JSONL vacío o con líneas vacías.");
  return lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new SyntaxError("JSONL inválido en la línea " + (index + 1) + "."); }
  });
}
function manifestLanguages(manifest) {
  return [...new Set(manifest.pages.map(page => page.baseLanguage))].sort();
}
export function validateWikisourceTrainingInputs({ manifest, acquisitionReport, records }) {
  invariant(manifest?.datasetId === "wikimedia-wikisource" &&
    manifest.reviewPolicy === "assistant-ai-evidence-review" &&
    manifest.reviewAssurance === "assistant-ai-reviewed-not-human-or-legal-certification" &&
    Array.isArray(manifest.pages) && manifest.pages.length > 0,
  "manifiesto Wikisource inválido o con garantía de revisión no declarada.");
  invariant(acquisitionReport?.status === "prepared-external-candidates-not-independent-rights-certification" &&
    acquisitionReport.pagesPrepared === manifest.pages.length &&
    acquisitionReport.languageCount === manifestLanguages(manifest).length &&
    acquisitionReport.privacy?.sourceTextIncluded === false &&
    acquisitionReport.privacy?.individualDocumentIdsIncluded === false &&
    acquisitionReport.privacy?.individualHashesIncluded === false,
  "el recibo de adquisición no corresponde al manifiesto o no respeta privacidad.");
  invariant(Array.isArray(records) && records.length === manifest.pages.length,
    "el número de documentos no coincide con las páginas revisadas.");
  const byPin = new Map(manifest.pages.map(page =>
    [page.sourceEdition + ":" + page.expectedPageId + ":" + page.expectedRevisionId, page]));
  const seen = new Set();
  const languages = new Set();
  const licenseCounts = {};
  const documents = [];
  for (const record of records) {
    invariant(record?.datasetId === "wikimedia-wikisource" &&
      record.datasetVersion === manifest.datasetVersion && record.textType === "document" &&
      typeof record.text === "string" && Array.from(record.text).length >= 120,
    "registro fuera del snapshot, no documental o demasiado corto.");
    invariant(record.languageTag === record.baseLanguage &&
      record.wikisource?.sourceEdition === record.baseLanguage &&
      record.wikisource?.workLicense === "public-domain",
    "no se admite inferencia de variante ni obra sin dominio público declarado.");
    invariant(/^https:\/\//u.test(record.sourceUrl || "") &&
      /^[a-f0-9]{64}$/u.test(record.textSha256 || "") && sha256(record.text) === record.textSha256,
    "URL o SHA-256 del texto inválidos.");
    const review = record.wikisource?.rightsReview;
    invariant(review?.status === "approved" && review.reviewMethod === "assistant-ai-evidence-review" &&
      review.reviewerReference === "assistant-ai" && review.confidence === "high" &&
      review.assurance !== "human-independent-or-legal-certification",
    "falta revisión asistida por IA o se ha presentado como certificación independiente.");
    const license = String(record.license || "").toLowerCase();
    invariant(ALLOWED_TRANSCRIPTION_LICENSES.has(license),
      "licencia de transcripción no permitida: " + license);
    invariant(record.attributionRequired === license.startsWith("cc-by"),
      "la obligación de atribución no coincide con la licencia.");
    const pin = record.wikisource.reviewedSourcePin;
    const key = record.wikisource.sourceEdition + ":" + pin?.expectedPageId + ":" + pin?.expectedRevisionId;
    const page = byPin.get(key);
    invariant(page && pin.status === "exact-match" &&
      record.wikisource.pageId === page.expectedPageId &&
      record.wikisource.revisionId === page.expectedRevisionId &&
      record.wikisource.transcriptionLicense === license &&
      page.expectedTranscriptionLicenseId === license,
    "la página, revisión o licencia no coincide exactamente con el manifiesto.");
    invariant(!seen.has(key), "página/revisión duplicada.");
    seen.add(key);
    languages.add(record.baseLanguage);
    licenseCounts[license] = (licenseCounts[license] ?? 0) + 1;
    documents.push({
      text: record.text, language: record.baseLanguage, variant: record.languageTag,
      split: "train", documentId: record.sourceRecordId, sourceId: "wikimedia-wikisource"
    });
  }
  const expectedLanguages = manifestLanguages(manifest);
  invariant(expectedLanguages.length === 30 && languages.size === 30 &&
    expectedLanguages.every(language => languages.has(language)),
  "el snapshot de entrenamiento debe contener los 30 idiomas base exactos.");
  return { documents, licenseCounts, languages: expectedLanguages };
}
export function trainWikisourceNeuralSubwordSeed(input, options = {}) {
  const validated = validateWikisourceTrainingInputs(input);
  const tokenizerDocuments = selectBalancedTokenizerDocuments(validated.documents, {
    maxPerLanguage: options.maxPerLanguage ?? 48
  });
  const tokenizer = trainMultilingualSubwordTokenizer(tokenizerDocuments, {
    maxVocabulary: options.maxVocabulary ?? 768,
    maxMergeOperations: options.maxMergeOperations ?? 128,
    minPairFrequency: 2
  });
  const model = trainNeuralSubwordTransformer(tokenizer, validated.documents, {
    embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 1,
    learningRate: 0.01, maxSamples: 1200, perDocumentLimit: 16,
    perLocaleSampleLimit: 32, seed: 30121027,
    ...options.model
  });
  const generationChecks = [];
  for (const language of validated.languages) {
    const document = validated.documents.find(item => item.language === language);
    const prompt = Array.from(document.text).slice(0, 24).join("");
    const generated = generateNeuralSubwordTransformerText(tokenizer, model, prompt, {
      maxTokens: 8, temperature: 0.85, seed: 30121027
    });
    generationChecks.push({ language, generatedNewText: generated.length > prompt.length });
  }
  return {
    tokenizer, model,
    report: {
      status: "trained-from-real-public-domain-wikisource-seed-experimental",
      datasetId: "wikimedia-wikisource",
      datasetVersion: input.manifest.datasetVersion,
      trainingDocuments: validated.documents.length,
      baseLanguageCount: validated.languages.length,
      baseLanguages: validated.languages,
      exactRegionalVariantCoverage: false,
      licenseCounts: validated.licenseCounts,
      tokenizer: {
        version: tokenizer.version, vocabularySize: tokenizer.vocabulary.length,
        mergeOperations: tokenizer.merges.length,
        trainingDocuments: tokenizer.training.documents,
        balancingStrategy: tokenizer.training.balancingStrategy
      },
      model: {
        version: model.version, architecture: model.architecture,
        trainingSamples: model.training.samples, epochs: model.training.epochs,
        lossByEpoch: model.training.lossByEpoch,
        samplesByLocale: model.training.samplesByLocale,
        samplingStrategy: model.training.samplingStrategy
      },
      generationChecks,
      evaluation: {
        heldOutEvaluation: false,
        reason: "35 pinned pages across 30 languages are train-only; no independent held-out split is fabricated."
      },
      assurance: "assistant-ai-rights-review-not-human-independent-review-or-legal-certification",
      comprehensionClaim: false,
      productionEligible: false,
      rawTextPublished: false,
      checkpointPublished: false
    }
  };
}
async function writePrivateFile(root, name, content) {
  const absoluteRoot = resolve(root);
  const rootInfo = await lstat(absoluteRoot).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  invariant(!rootInfo || (rootInfo.isDirectory() && !rootInfo.isSymbolicLink()),
    "la raíz privada no es un directorio seguro.");
  await mkdir(absoluteRoot, { recursive: true, mode: 0o700 });
  const realRoot = await realpath(absoluteRoot);
  const target = resolve(realRoot, name);
  invariant(relative(realRoot, target).split(sep)[0] !== "..", "ruta de salida fuera del workspace privado.");
  await writeFile(target, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return target;
}
export async function main(argv = process.argv.slice(2)) {
  const manifestPath = resolve(argv[0] || DEFAULT_MANIFEST);
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const root = resolve(process.env.DATA30_WIKISOURCE_PRIVATE_ROOT || PRIVATE_ROOT, manifest.datasetVersion);
  const preparedPath = resolve(root, "prepared-training.jsonl");
  const reportPath = resolve(process.env.DATA30_WIKISOURCE_ACQUISITION_REPORT || resolve(HERE, "../.private-training-corpus/wikisource-report.json"));
  const [prepared, acquisition] = await Promise.all([
    readFile(preparedPath, "utf8"), readFile(reportPath, "utf8")
  ]);
  const result = trainWikisourceNeuralSubwordSeed({
    manifest, acquisitionReport: JSON.parse(acquisition), records: parseJsonl(prepared)
  });
  const checkpoint = serializeNeuralSubwordTransformer(result.model);
  const checkpointSha256 = createHash("sha256").update(checkpoint, "utf8").digest("hex");
  const checkpointPath = await writePrivateFile(root, "neural-subword-transformer.json", checkpoint);
  const report = {
    ...result.report,
    checkpoint: { sha256: checkpointSha256, bytes: Buffer.byteLength(checkpoint), privatePath: "neural-subword-transformer.json" }
  };
  const finalReportPath = await writePrivateFile(root, "neural-subword-training-report.json", JSON.stringify(report, null, 2) + "\n");
  process.stdout.write(JSON.stringify({ ...report, checkpoint: { ...report.checkpoint, privatePath: undefined }, reportPath: finalReportPath }, null, 2) + "\n");
  return { report, checkpointPath, reportPath: finalReportPath };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { process.stderr.write((error?.message || "Error desconocido.") + "\n"); process.exitCode = 1; });
}
