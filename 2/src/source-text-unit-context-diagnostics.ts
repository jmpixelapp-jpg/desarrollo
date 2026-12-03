import { observeNarrativeTextUnits, type SourceTextUnitKind } from "./source-text-units.js";
import { sha256Utf8 } from "./sha256-utf8.js";

export type CjkResidualLanguage = "zh" | "ja" | "th";

export interface CjkResidualContextOptions {
  readonly maxDocuments?: number;
  readonly maxCodePointsPerDocument?: number;
  readonly maxRecurringPatterns?: number;
  readonly minDocumentFrequency?: number;
}

export interface CjkResidualLanguageMetrics {
  readonly language: CjkResidualLanguage;
  readonly documents: number;
  readonly completeDocuments: number;
  readonly partialDocuments: number;
  readonly processedCodePoints: number;
  readonly candidateCodePoints: number;
  readonly unresolvedCodePoints: number;
  readonly unresolvedRuns: number;
  readonly uniqueResidualPatterns: number;
  readonly recurrentResidualPatterns: number;
  readonly unresolvedCodePointPercent: number;
  readonly unresolvedPer1000ProcessedCodePoints: number;
}

export interface CjkResidualContextPattern {
  readonly language: CjkResidualLanguage;
  readonly leftUnitKind: SourceTextUnitKind | "document-start";
  readonly rightUnitKind: SourceTextUnitKind | "document-end";
  readonly residualLengthBucket: "1-2" | "3-4" | "5-8" | "9-16" | "17+";
  readonly occurrences: number;
  readonly distinctResidualFingerprints: number;
}

export interface CjkRecurringResidualFingerprint {
  readonly language: CjkResidualLanguage;
  /** Exact-surface fingerprint. It is a matching key, not an anonymization guarantee. */
  readonly fingerprint: string;
  readonly documentFrequency: number;
  readonly occurrences: number;
  readonly codePointLength: number;
  readonly contextPatternCount: number;
}

export interface CjkResidualContextDiagnostics {
  readonly schemaVersion: "1.0.0";
  readonly extractor: "narrative-intelligence/cjk-residual-context-diagnostics";
  readonly version: "0.1.0";
  readonly algorithm: "full-source-provisional-lexicon-residual-context-aggregation-2026-12";
  readonly status: "complete" | "partial";
  readonly targetLanguages: readonly CjkResidualLanguage[];
  readonly documentCount: number;
  readonly completeDocuments: number;
  readonly partialDocuments: number;
  readonly languageMetrics: readonly CjkResidualLanguageMetrics[];
  readonly contextPatterns: readonly CjkResidualContextPattern[];
  readonly recurringResiduals: readonly CjkRecurringResidualFingerprint[];
  readonly omittedRecurringPatterns: number;
  readonly sourceTextIncluded: false;
  readonly documentIdentifiersIncluded: false;
  readonly warnings: readonly string[];
}

interface ResidualAggregate {
  readonly language: CjkResidualLanguage;
  readonly fingerprint: string;
  readonly codePointLength: number;
  occurrences: number;
  readonly documents: Set<string>;
  readonly contextPatterns: Set<string>;
}

interface MutableLanguageMetrics {
  documents: number;
  completeDocuments: number;
  partialDocuments: number;
  processedCodePoints: number;
  candidateCodePoints: number;
  unresolvedCodePoints: number;
  unresolvedRuns: number;
  fingerprints: Set<string>;
}

const TARGET_LANGUAGES: readonly CjkResidualLanguage[] = Object.freeze(["zh", "ja", "th"]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readDataProperty(record: Record<string, unknown>, key: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, key);
  } catch {
    throw new TypeError("El snapshot contiene propiedades inaccesibles.");
  }
  if (!descriptor || !Object.hasOwn(descriptor, "value")) {
    throw new TypeError("El snapshot contiene una propiedad ausente o ejecutable: " + key + ".");
  }
  return descriptor.value;
}

function positiveInteger(value: unknown, name: string, fallback: number, maximum: number): number {
  const selected = value === undefined ? fallback : value;
  if (typeof selected !== "number" || !Number.isSafeInteger(selected) || selected < 1 || selected > maximum) {
    throw new RangeError(name + " debe ser un entero entre 1 y " + maximum + ".");
  }
  return selected;
}

function lengthBucket(length: number): CjkResidualContextPattern["residualLengthBucket"] {
  if (length <= 2) return "1-2";
  if (length <= 4) return "3-4";
  if (length <= 8) return "5-8";
  if (length <= 16) return "9-16";
  return "17+";
}

/**
 * Agrega residuos de zh/ja/th sobre documentos completos.
 *
 * Conserva los spans no reconocidos como unidades indivisibles: no intenta
 * dividirlos ni reclasificarlos como palabras. El informe publica longitudes,
 * clases de contexto y huellas exactas SHA-256, nunca superficies ni IDs.
 */
export function diagnoseCjkResidualContexts(
  snapshotValues: readonly unknown[],
  options: CjkResidualContextOptions = {}
): CjkResidualContextDiagnostics {
  if (!Array.isArray(snapshotValues)) throw new TypeError("snapshotValues debe ser un arreglo.");
  if (!isPlainRecord(options)) throw new TypeError("Las opciones deben ser un objeto plano.");

  const maxDocuments = positiveInteger(
    Object.hasOwn(options, "maxDocuments") ? readDataProperty(options as Record<string, unknown>, "maxDocuments") : undefined,
    "maxDocuments", 20_000, 100_000
  );
  const maxCodePointsPerDocument = positiveInteger(
    Object.hasOwn(options, "maxCodePointsPerDocument") ? readDataProperty(options as Record<string, unknown>, "maxCodePointsPerDocument") : undefined,
    "maxCodePointsPerDocument", 250_000, 500_000
  );
  const maxRecurringPatterns = positiveInteger(
    Object.hasOwn(options, "maxRecurringPatterns") ? readDataProperty(options as Record<string, unknown>, "maxRecurringPatterns") : undefined,
    "maxRecurringPatterns", 100, 1_000
  );
  const minDocumentFrequency = positiveInteger(
    Object.hasOwn(options, "minDocumentFrequency") ? readDataProperty(options as Record<string, unknown>, "minDocumentFrequency") : undefined,
    "minDocumentFrequency", 2, 100_000
  );

  if (snapshotValues.length > maxDocuments) {
    throw new RangeError("snapshotValues supera maxDocuments.");
  }

  const metrics = new Map<CjkResidualLanguage, MutableLanguageMetrics>();
  for (const language of TARGET_LANGUAGES) {
    metrics.set(language, {
      documents: 0, completeDocuments: 0, partialDocuments: 0,
      processedCodePoints: 0, candidateCodePoints: 0, unresolvedCodePoints: 0,
      unresolvedRuns: 0, fingerprints: new Set()
    });
  }

  const residuals = new Map<string, ResidualAggregate>();
  const contextCounts = new Map<string, {
    language: CjkResidualLanguage;
    leftUnitKind: SourceTextUnitKind | "document-start";
    rightUnitKind: SourceTextUnitKind | "document-end";
    residualLengthBucket: CjkResidualContextPattern["residualLengthBucket"];
    occurrences: number;
    fingerprints: Set<string>;
  }>();
  const seenDocuments = new Set<string>();
  let completeDocuments = 0;
  let partialDocuments = 0;

  for (const snapshotValue of snapshotValues) {
    if (!isPlainRecord(snapshotValue)) throw new TypeError("Cada snapshot debe ser un objeto plano.");
    const languageValue = readDataProperty(snapshotValue, "language");
    if (typeof languageValue !== "string" || !TARGET_LANGUAGES.includes(languageValue as CjkResidualLanguage)) {
      const received = typeof languageValue === "string" ? languageValue : "<non-string>";
      throw new RangeError("El diagnóstico solo admite zh, ja y th; recibido: " + received + ".");
    }
    const language = languageValue as CjkResidualLanguage;
    const projectId = readDataProperty(snapshotValue, "projectId");
    const documentId = readDataProperty(snapshotValue, "documentId");
    const revision = readDataProperty(snapshotValue, "revision");
    const text = readDataProperty(snapshotValue, "text");
    if (typeof projectId !== "string" || !projectId.trim() ||
        typeof documentId !== "string" || !documentId.trim() ||
        typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0 ||
        typeof text !== "string") {
      throw new TypeError("El snapshot contiene identidad, revisión o texto inválidos.");
    }
    const documentKey = [language, projectId, documentId, String(revision)].join("\u0000");
    if (seenDocuments.has(documentKey)) throw new TypeError("Hay snapshots duplicados para el mismo documento y revisión.");
    seenDocuments.add(documentKey);

    const sourceCodePoints = Array.from(text).length;
    const result = observeNarrativeTextUnits(snapshotValue, { maxCodePoints: maxCodePointsPerDocument });
    const languageMetric = metrics.get(language)!;
    languageMetric.documents += 1;
    languageMetric.processedCodePoints += result.processedCodePointCount;
    languageMetric.candidateCodePoints += result.wordCandidates.reduce(
      (total, unit) => total + Array.from(unit.surface).length, 0
    );
    languageMetric.unresolvedCodePoints += result.unresolvedRuns.reduce(
      (total, unit) => total + Array.from(unit.surface).length, 0
    );
    languageMetric.unresolvedRuns += result.unresolvedRuns.length;
    if (result.status === "complete") {
      languageMetric.completeDocuments += 1;
      completeDocuments += 1;
    } else {
      languageMetric.partialDocuments += 1;
      partialDocuments += 1;
    }

    for (const run of result.unresolvedRuns) {
      const codePointLength = Array.from(run.surface).length;
      const fingerprint = sha256Utf8(language + "\u0000" + run.surface);
      languageMetric.fingerprints.add(fingerprint);
      const key = language + "\u0000" + fingerprint;
      let aggregate = residuals.get(key);
      if (!aggregate) {
        aggregate = {
          language, fingerprint, codePointLength, occurrences: 0,
          documents: new Set(), contextPatterns: new Set()
        };
        residuals.set(key, aggregate);
      }
      aggregate.occurrences += 1;
      aggregate.documents.add(documentKey);

      const previous = result.units[run.ordinal - 1];
      const next = result.units[run.ordinal + 1];
      const leftUnitKind = previous?.kind ?? "document-start";
      const rightUnitKind = next?.kind ?? "document-end";
      const bucket = lengthBucket(codePointLength);
      const contextKey = [language, leftUnitKind, rightUnitKind, bucket].join("|");
      let context = contextCounts.get(contextKey);
      if (!context) {
        context = {
          language, leftUnitKind, rightUnitKind, residualLengthBucket: bucket,
          occurrences: 0, fingerprints: new Set()
        };
        contextCounts.set(contextKey, context);
      }
      context.occurrences += 1;
      context.fingerprints.add(fingerprint);
      aggregate.contextPatterns.add(contextKey);
    }

    // Guard against future changes in the observer that accidentally stop
    // accounting for the text suffix: a complete result must cover the source.
    if (result.status === "complete" && result.processedTextUnits !== text.length) {
      throw new Error("El observador marcó completo un documento sin cubrir toda la superficie fuente.");
    }
    if (result.processedCodePointCount > sourceCodePoints) {
      throw new Error("El observador reportó más puntos de código procesados que los presentes en el texto.");
    }
  }

  const languageMetrics = TARGET_LANGUAGES
    .filter(language => metrics.get(language)!.documents > 0)
    .map(language => {
      const item = metrics.get(language)!;
      return Object.freeze({
        language, documents: item.documents,
        completeDocuments: item.completeDocuments, partialDocuments: item.partialDocuments,
        processedCodePoints: item.processedCodePoints,
        candidateCodePoints: item.candidateCodePoints,
        unresolvedCodePoints: item.unresolvedCodePoints,
        unresolvedRuns: item.unresolvedRuns,
        uniqueResidualPatterns: item.fingerprints.size,
        recurrentResidualPatterns: [...residuals.values()].filter(
          entry => entry.language === language && entry.documents.size >= minDocumentFrequency
        ).length,
        unresolvedCodePointPercent: item.processedCodePoints
          ? Number((item.unresolvedCodePoints * 100 / item.processedCodePoints).toFixed(2)) : 0,
        unresolvedPer1000ProcessedCodePoints: item.processedCodePoints
          ? Number((item.unresolvedCodePoints * 1000 / item.processedCodePoints).toFixed(2)) : 0
      } satisfies CjkResidualLanguageMetrics);
    });

  const contextPatterns = [...contextCounts.values()]
    .sort((a, b) => b.occurrences - a.occurrences ||
      a.language.localeCompare(b.language) ||
      a.residualLengthBucket.localeCompare(b.residualLengthBucket))
    .map(item => Object.freeze({
      language: item.language, leftUnitKind: item.leftUnitKind, rightUnitKind: item.rightUnitKind,
      residualLengthBucket: item.residualLengthBucket, occurrences: item.occurrences,
      distinctResidualFingerprints: item.fingerprints.size
    }));

  const recurrent = [...residuals.values()]
    .filter(item => item.documents.size >= minDocumentFrequency)
    .sort((a, b) => b.documents.size - a.documents.size ||
      b.occurrences - a.occurrences || a.language.localeCompare(b.language) ||
      a.fingerprint.localeCompare(b.fingerprint));
  const recurringResiduals = recurrent.slice(0, maxRecurringPatterns).map(item => Object.freeze({
    language: item.language, fingerprint: item.fingerprint,
    documentFrequency: item.documents.size, occurrences: item.occurrences,
    codePointLength: item.codePointLength, contextPatternCount: item.contextPatterns.size
  }));

  return Object.freeze({
    schemaVersion: "1.0.0",
    extractor: "narrative-intelligence/cjk-residual-context-diagnostics",
    version: "0.1.0",
    algorithm: "full-source-provisional-lexicon-residual-context-aggregation-2026-12",
    status: partialDocuments > 0 ? "partial" : "complete",
    targetLanguages: TARGET_LANGUAGES,
    documentCount: snapshotValues.length,
    completeDocuments, partialDocuments,
    languageMetrics: Object.freeze(languageMetrics),
    contextPatterns: Object.freeze(contextPatterns),
    recurringResiduals: Object.freeze(recurringResiduals),
    omittedRecurringPatterns: Math.max(0, recurrent.length - recurringResiduals.length),
    sourceTextIncluded: false,
    documentIdentifiersIncluded: false,
    warnings: Object.freeze([
      "Los tramos no resueltos permanecen indivisos; este informe no propone límites de palabra.",
      "Las huellas SHA-256 permiten comparar superficies exactas, pero no constituyen anonimización criptográfica.",
      "La frecuencia documental y el contexto son señales de priorización, no pruebas de que un tramo sea una palabra.",
      "Los porcentajes se calculan sobre puntos de código procesados, no sobre palabras ni grafemas."
    ])
  });
}
