#!/usr/bin/env node
/**
 * Synthetic-only benchmark for the RUNTIME-30 approved-lexicon adapter.
 * Compares one direct document pass with the complete adapter path:
 * preflight, exact-locale package validation and the final pass with entries.
 * No external text, corpus, network request or persistent user content is used.
 */
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import {
  processLanguageDocument,
  processLanguageDocumentWithApprovedLexiconPackages
} from "../dist/index.js";

const TIMESTAMP = "2026-12-04T00:00:00.000Z";
const LANGUAGE_TAG = "de-DE";
const BASE_LANGUAGE = "de";
const LEMMAS = Object.freeze([
  "Apfel", "Baum", "Buch", "Dorf", "Erde", "Fenster", "Garten", "Haus",
  "Insel", "Junge", "Karte", "Lampe", "Mutter", "Nacht", "Straße", "Wasser"
]);
const TEXT_LINE = "Die Straße führt vom Haus zum Garten. Am Fenster liegt ein Buch neben einer Karte. " +
  "Ein Apfel ruht auf dem Tisch, während der Zug das Dorf verlässt.\n";

const utf8 = value => new TextEncoder().encode(value);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const percentile95 = values => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.ceil(values.length * 0.95) - 1)];

function createApprovedSyntheticPackage() {
  const resourceId = "benchmark-own-de-lexicon-de-DE";
  const variantTags = [BASE_LANGUAGE, LANGUAGE_TAG];
  const rows = variantTags.flatMap(variantTag => LEMMAS.map((lemma, index) => ({
    schemaVersion: "1.0.0",
    entryId: resourceId + "-" + variantTag + "-" + String(index + 1).padStart(3, "0"),
    conceptId: "DE_BENCH_TERM_" + String(index + 1).padStart(3, "0"),
    languageTag: BASE_LANGUAGE,
    variantTag,
    lemma,
    partOfSpeech: "noun",
    glossEs: "término sintético " + (index + 1),
    definitionEs: "Definición original creada exclusivamente para el benchmark " + (index + 1),
    authorship: "project-original-synthetic-benchmark",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: "approved-native-speaker-review",
    reviewerReferences: ["benchmark-reviewer-a", "benchmark-reviewer-b"],
    reviewEvidenceReference: "synthetic-benchmark:" + variantTag + ":" + (index + 1),
    reviewedAt: TIMESTAMP
  })));
  const bytes = utf8(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const manifest = {
    schemaVersion: "1.0.0",
    packageId: "benchmark-own-de-lexicon-package",
    packageVersion: "1.0.0",
    baseLanguage: BASE_LANGUAGE,
    displayName: "Léxico sintético exclusivo de benchmark",
    targetVariantTags: variantTags,
    createdAt: TIMESTAMP,
    ownerReference: "project",
    resources: [{
      resourceId,
      family: "lexicon",
      relativePath: "resources/benchmark-de-DE.jsonl",
      format: "jsonl",
      byteLength: bytes.byteLength,
      sha256: sha256(bytes),
      languageTag: BASE_LANGUAGE,
      variantTags,
      observedScripts: ["Latn"],
      direction: "ltr",
      origin: "project-authored",
      rightsHolderReference: "project",
      rightsGrantReference: "project-original:synthetic-benchmark",
      creatorReference: "project-original:synthetic-benchmark",
      sourceReference: "project-original:synthetic-benchmark",
      createdAt: TIMESTAMP,
      privacyStatus: "non-personal",
      review: {
        status: "approved",
        reviewerReferences: ["benchmark-reviewer-a", "benchmark-reviewer-b"],
        evidenceReference: "synthetic-benchmark:package-review",
        reviewedAt: TIMESTAMP
      }
    }]
  };
  return { languageTag: LANGUAGE_TAG, manifest, assets: [{ resourceId, bytes }] };
}

function makeDocument(targetBytes) {
  let text = "";
  while (Buffer.byteLength(text, "utf8") < targetBytes) text += TEXT_LINE;
  const bytes = utf8(text);
  return {
    projectId: "runtime-30-lexicon-benchmark",
    documentId: "synthetic-" + targetBytes,
    revision: 1,
    fileName: "synthetic-benchmark.txt",
    bytes,
    languageTag: LANGUAGE_TAG
  };
}

function measureSync(run, iterations) {
  run();
  const durations = [];
  let last;
  for (let i = 0; i < iterations; i++) {
    const started = performance.now();
    last = run();
    durations.push(performance.now() - started);
  }
  return { durations, medianMs: median(durations), p95Ms: percentile95(durations), last };
}

async function measureAsync(run, iterations) {
  await run();
  const durations = [];
  let last;
  for (let i = 0; i < iterations; i++) {
    const started = performance.now();
    last = await run();
    durations.push(performance.now() - started);
  }
  return { durations, medianMs: median(durations), p95Ms: percentile95(durations), last };
}

async function main() {
  const lexiconPackage = createApprovedSyntheticPackage();
  const iterations = 7;
  const targets = [2 * 1024, 16 * 1024, 64 * 1024];
  const scenarios = [];

  for (const targetBytes of targets) {
    const document = makeDocument(targetBytes);
    const direct = measureSync(
      () => processLanguageDocument(document),
      iterations
    );
    const adapted = await measureAsync(
      () => processLanguageDocumentWithApprovedLexiconPackages({
        document,
        lexiconPackages: [lexiconPackage]
      }),
      iterations
    );

    if (direct.last.status === "rejected" || direct.last.status === "unavailable" ||
        direct.last.source?.reconstructionExact !== true) {
      throw new Error("La pasada directa no pudo reconstruir el documento sintético.");
    }
    if (adapted.last.status !== "complete" ||
        adapted.last.document?.source.reconstructionExact !== true ||
        adapted.last.lexiconCoverage.loadedPackageCount !== 1 ||
        adapted.last.lexiconCoverage.loadedEntryCount !== LEMMAS.length * 2) {
      throw new Error("El adaptador no cargó el paquete sintético aprobado de forma íntegra.");
    }

    scenarios.push({
      targetBytes,
      documentBytes: document.bytes.byteLength,
      iterations,
      directRuntime: {
        medianMs: Number(direct.medianMs.toFixed(3)),
        p95Ms: Number(direct.p95Ms.toFixed(3))
      },
      approvedLexiconAdapter: {
        medianMs: Number(adapted.medianMs.toFixed(3)),
        p95Ms: Number(adapted.p95Ms.toFixed(3)),
        loadedEntryCount: adapted.last.lexiconCoverage.loadedEntryCount
      },
      overhead: {
        medianMs: Number((adapted.medianMs - direct.medianMs).toFixed(3)),
        ratio: direct.medianMs > 0
          ? Number((adapted.medianMs / direct.medianMs).toFixed(3))
          : null,
        percent: direct.medianMs > 0
          ? Number(((adapted.medianMs / direct.medianMs - 1) * 100).toFixed(2))
          : null
      }
    });
  }

  process.stdout.write(JSON.stringify({
    benchmark: "runtime-30-approved-lexicon-adapter-overhead",
    status: "passed",
    node: process.version,
    languageTag: LANGUAGE_TAG,
    package: "project-authored synthetic fixture only",
    iterations,
    scenarios,
    evidence: "direct runtime versus preflight + package validation + approved-entry runtime pass",
    externalCorpusAccessed: false,
    externalTextUsed: false,
    sourceBytesPersisted: false,
    rawDocumentTextPrinted: false,
    interpretation: "Measurement only; no performance threshold or gold-language approval is inferred."
  }, null, 2) + "\n");
}

main().catch(error => {
  process.stderr.write(JSON.stringify({
    benchmark: "runtime-30-approved-lexicon-adapter-overhead",
    status: "failed",
    message: String(error?.message ?? error)
  }) + "\n");
  process.exitCode = 1;
});
