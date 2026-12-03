import { foldUnicodeCase } from "./unicode-case-fold.js";
/**
 * LNG-003F: conservative evidence candidates for a bounded set of regional tags.
 *
 * This module never assigns a language or locale and never emits confidence.
 * Markers can occur in quotations, dialogue, examples or discussion of another
 * region; each match is reviewable evidence, not a decision.
 */
import { LANGUAGE_CATALOG, resolveLanguageTag } from "./language-catalog.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import { profileUnicodeScriptAndDirection } from "./unicode-script-profile.js";

export const LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_VARIANT_EVIDENCE_OPERATION = "collect-language-variant-evidence" as const;
export const MAX_LANGUAGE_VARIANT_EVIDENCE_TEXT_UNITS = 256 * 1024;
export const DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS = 16_384;
export const MAX_LANGUAGE_VARIANT_EVIDENCE_TOKENS = 32_768;
export const DEFAULT_LANGUAGE_VARIANT_EVIDENCE_SPANS = 16;
export const MAX_LANGUAGE_VARIANT_EVIDENCE_SPANS = 64;
export const DEFAULT_LANGUAGE_VARIANT_EVIDENCE_CANDIDATES = 16;
export const MAX_LANGUAGE_VARIANT_EVIDENCE_CANDIDATES = 32;

export const EVALUATED_LANGUAGE_VARIANT_TAGS = Object.freeze([
  "en-GB", "en-US", "es-ES", "es-MX", "pt-BR", "pt-PT", "zh-Hans", "zh-Hant"
] as const);
export type LanguageVariantTag = (typeof EVALUATED_LANGUAGE_VARIANT_TAGS)[number];
export type LanguageVariantMarkerKind = "orthographic-marker" | "regional-lexeme";

export interface LanguageVariantEvidenceLimits {
  readonly maxTextUnits?: number;
  readonly maxTokens?: number;
  readonly maxEvidenceSpansPerCandidate?: number;
  readonly maxCandidates?: number;
}
export interface LanguageVariantEvidenceSpan {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly normalizedToken: string;
  readonly markerKind: LanguageVariantMarkerKind;
}
export interface LanguageVariantEvidenceCandidate {
  readonly variantTag: LanguageVariantTag;
  readonly baseLanguage: CataloguedLanguageCode;
  readonly markerKinds: readonly LanguageVariantMarkerKind[];
  readonly distinctMarkerCount: number;
  readonly matchedMarkerOccurrences: number;
  readonly omittedDistinctMarkers: number;
  readonly evidence: readonly LanguageVariantEvidenceSpan[];
}
export interface LanguageVariantAmbiguity {
  readonly baseLanguage: CataloguedLanguageCode;
  readonly competingVariantTags: readonly LanguageVariantTag[];
  readonly reason: "markers-for-multiple-variants-of-the-same-base-language";
}
export interface LanguageVariantEvidenceSuccess {
  readonly schemaVersion: typeof LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_VARIANT_EVIDENCE_OPERATION;
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly blockId: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "variant-evidence-is-not-language-or-locale-detection";
  };
  readonly variantAnalysis: {
    readonly status: "candidate-evidence" | "ambiguous" | "insufficient-evidence";
    readonly evaluatedVariantTags: typeof EVALUATED_LANGUAGE_VARIANT_TAGS;
    readonly notEvaluatedVariantTags: readonly string[];
    readonly candidates: readonly LanguageVariantEvidenceCandidate[];
    readonly ambiguities: readonly LanguageVariantAmbiguity[];
  };
  readonly metrics: {
    readonly tokensExamined: number;
    readonly matchedMarkerOccurrences: number;
    readonly candidateCountBeforeLimit: number;
    readonly omittedCandidates: number;
    readonly omittedEvidenceSpans: number;
    readonly tokenBudgetReached: boolean;
  };
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}
export interface LanguageVariantEvidenceFailure {
  readonly schemaVersion: typeof LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_VARIANT_EVIDENCE_OPERATION;
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly language: LanguageVariantEvidenceSuccess["language"];
  readonly variantAnalysis: {
    readonly status: "insufficient-evidence";
    readonly evaluatedVariantTags: typeof EVALUATED_LANGUAGE_VARIANT_TAGS;
    readonly notEvaluatedVariantTags: readonly string[];
    readonly candidates: readonly [];
    readonly ambiguities: readonly [];
  };
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly offsetUtf16?: number;
  };
}
export type LanguageVariantEvidenceResult =
  | LanguageVariantEvidenceSuccess
  | LanguageVariantEvidenceFailure;

interface MarkerDefinition {
  readonly variantTag: LanguageVariantTag;
  readonly marker: string;
  readonly kind: LanguageVariantMarkerKind;
}
interface IndexedMarker {
  readonly variantTag: LanguageVariantTag;
  readonly baseLanguage: CataloguedLanguageCode;
  readonly kind: LanguageVariantMarkerKind;
}
interface CandidateAccumulator {
  readonly variantTag: LanguageVariantTag;
  readonly baseLanguage: CataloguedLanguageCode;
  readonly distinctMarkers: Set<string>;
  readonly markerKinds: Set<LanguageVariantMarkerKind>;
  readonly evidence: LanguageVariantEvidenceSpan[];
  matchedMarkerOccurrences: number;
  omittedDistinctMarkers: number;
}

const MARKER_DEFINITIONS: readonly MarkerDefinition[] = Object.freeze([
  ...[
    "color", "colors", "colored", "colorful", "center", "centers", "centered",
    "organize", "organized", "organizing", "organization", "realize", "realized",
    "defense", "offense", "traveling", "traveler", "gray", "tire", "aluminum", "curb"
  ].map((marker) => Object.freeze({
    variantTag: "en-US" as const, marker, kind: "orthographic-marker" as const
  })),
  ...[
    "colour", "colours", "coloured", "colourful", "centre", "centres", "centred",
    "organise", "organised", "organising", "organisation", "realise", "realised",
    "defence", "offence", "travelling", "traveller", "grey", "tyre", "aluminium", "kerb"
  ].map((marker) => Object.freeze({
    variantTag: "en-GB" as const, marker, kind: "orthographic-marker" as const
  })),
  ...["ônibus", "trem", "celular", "banheiro", "geladeira", "açougue", "suco"]
    .map((marker) => Object.freeze({
      variantTag: "pt-BR" as const, marker, kind: "regional-lexeme" as const
    })),
  ...["autocarro", "comboio", "telemóvel", "frigorífico", "talho", "sumo"]
    .map((marker) => Object.freeze({
      variantTag: "pt-PT" as const, marker, kind: "regional-lexeme" as const
    })),
  ...["ordenador", "móvil", "zumo", "aparcamiento", "vosotros"]
    .map((marker) => Object.freeze({
      variantTag: "es-ES" as const, marker, kind: "regional-lexeme" as const
    })),
  ...["alberca", "chamarra", "chamaco", "platicar"]
    .map((marker) => Object.freeze({
      variantTag: "es-MX" as const, marker, kind: "regional-lexeme" as const
    }))
]);

const UNDETERMINED = Object.freeze({
  tag: "und" as const,
  status: "undetermined" as const,
  reason: "variant-evidence-is-not-language-or-locale-detection" as const
});
const WORD_PATTERN = /[\p{Letter}\p{Mark}]+/gu;
const LIMITATIONS = Object.freeze([
  "Los marcadores son una allowlist curada para ocho tags; no cubren todas las variantes regionales del catálogo ni todas las diferencias de escritura.",
  "Los indicios zh-Hans/zh-Hant solo se recopilan en bloques Han sin Hiragana, Katakana ni Hangul; los bloques CJK mixtos se dejan sin candidato chino para evitar confundir japonés o coreano.",
  "Una coincidencia puede pertenecer a una cita, diálogo, ejemplo, topónimo o texto sobre otra región.",
  "Los candidatos y contadores no son probabilidades ni confianza calibrada; nunca se elige una variante automáticamente.",
  "La presencia de marcadores de varias variantes no demuestra mezcla lingüística ni variante híbrida.",
  "No se detectan dialectos, sociolectos, cambios de registro, transliteración ni variación morfosintáctica."
]);

const EVALUATED_TAG_SET = new Set<string>(EVALUATED_LANGUAGE_VARIANT_TAGS);
const NOT_EVALUATED_VARIANT_TAGS: readonly string[] = Object.freeze(
  LANGUAGE_CATALOG.flatMap((entry) => entry.variants)
    .filter((tag) => !EVALUATED_TAG_SET.has(tag))
    .sort()
);
const VARIANT_BASE_LANGUAGE = new Map<string, CataloguedLanguageCode>();
for (const entry of LANGUAGE_CATALOG) {
  for (const tag of entry.variants) VARIANT_BASE_LANGUAGE.set(tag, entry.tag);
}

function normalizeMarker(value: string): string {
  return foldUnicodeCase(value);
}
function buildMarkerIndex(): Map<string, readonly IndexedMarker[]> {
  const mutable = new Map<string, IndexedMarker[]>();
  for (const definition of MARKER_DEFINITIONS) {
    const baseLanguage = VARIANT_BASE_LANGUAGE.get(definition.variantTag);
    const resolution = resolveLanguageTag(definition.variantTag);
    if (!baseLanguage || resolution.status !== "catalogued" || !resolution.isVariant ||
        resolution.baseLanguage !== baseLanguage) {
      throw new Error("El índice de marcadores contiene una variante fuera del catálogo.");
    }
    const normalized = normalizeMarker(definition.marker);
    const indexed = mutable.get(normalized) ?? [];
    indexed.push(Object.freeze({
      variantTag: definition.variantTag,
      baseLanguage,
      kind: definition.kind
    }));
    mutable.set(normalized, indexed);
  }
  return new Map([...mutable].map(([marker, entries]) => [
    marker,
    Object.freeze([...entries].sort((a, b) =>
      a.variantTag < b.variantTag ? -1 : a.variantTag > b.variantTag ? 1 : 0
    ))
  ]));
}
const MARKER_INDEX = buildMarkerIndex();

// Han characters that distinguish common simplified/traditional spellings.
// These identify a writing-form candidate only; they do not identify a region.
const ORTHOGRAPHIC_CHARACTER_MARKERS: Readonly<Record<"zh-Hans" | "zh-Hant", readonly string[]>> = Object.freeze({
  "zh-Hans": Object.freeze(["国", "门", "书", "车", "学", "东", "体", "电", "话", "网", "时", "见", "长", "风", "万"]),
  "zh-Hant": Object.freeze(["國", "門", "書", "車", "學", "東", "體", "電", "話", "網", "時", "見", "長", "風", "萬"])
});

function buildOrthographicCharacterIndex(): Map<string, readonly IndexedMarker[]> {
  const mutable = new Map<string, IndexedMarker[]>();
  for (const [rawTag, markers] of Object.entries(ORTHOGRAPHIC_CHARACTER_MARKERS)) {
    const variantTag = rawTag as "zh-Hans" | "zh-Hant";
    const baseLanguage = VARIANT_BASE_LANGUAGE.get(variantTag);
    const resolution = resolveLanguageTag(variantTag);
    if (!baseLanguage || resolution.status !== "catalogued" || !resolution.isVariant ||
        resolution.baseLanguage !== baseLanguage) {
      throw new Error("El índice ortográfico contiene una variante china fuera del catálogo.");
    }
    for (const marker of markers) {
      const current = mutable.get(marker) ?? [];
      current.push(Object.freeze({
        variantTag,
        baseLanguage,
        kind: "orthographic-marker" as const
      }));
      mutable.set(marker, current);
    }
  }
  return new Map([...mutable].map(([marker, entries]) => [
    marker,
    Object.freeze([...entries].sort((a, b) =>
      a.variantTag < b.variantTag ? -1 : a.variantTag > b.variantTag ? 1 : 0
    ))
  ]));
}
const ORTHOGRAPHIC_CHARACTER_INDEX = buildOrthographicCharacterIndex();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validLimit = (value: unknown, min: number, max: number): value is number =>
  isSafeInteger(value) && value >= min && value <= max;
const validId = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean =>
  Object.keys(value).every((key) => allowed.includes(key));

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  offsetUtf16?: number
): LanguageVariantEvidenceFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION,
    operation: LANGUAGE_VARIANT_EVIDENCE_OPERATION,
    status,
    source: null,
    language: UNDETERMINED,
    variantAnalysis: Object.freeze({
      status: "insufficient-evidence",
      evaluatedVariantTags: EVALUATED_LANGUAGE_VARIANT_TAGS,
      notEvaluatedVariantTags: NOT_EVALUATED_VARIANT_TAGS,
      candidates: Object.freeze([]) as readonly [],
      ambiguities: Object.freeze([]) as readonly []
    }),
    error: Object.freeze({ code, message, ...(offsetUtf16 === undefined ? {} : { offsetUtf16 }) })
  });
}

/** Collects regional-variant clues for eight catalogue tags; language stays undetermined. */
export function collectLanguageVariantEvidenceCandidates(input: unknown): LanguageVariantEvidenceResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "blockId", "startUtf16",
    "documentTextLengthUtf16", "text", "limits"
  ])) {
    return failure("rejected", "invalid-input", "La entrada contiene campos ausentes o no admitidos.");
  }
  const { projectId, documentId, revision, blockId, startUtf16, text } = input;
  if (!validId(projectId) || !validId(documentId) || !validId(blockId, 2_048) ||
      !isSafeInteger(revision) || revision < 0 || !isSafeInteger(startUtf16) || startUtf16 < 0 ||
      typeof text !== "string") {
    return failure("rejected", "invalid-source", "Proyecto, documento, revisión, bloque, offset o texto inválidos.");
  }
  if (input.limits !== undefined && !isRecord(input.limits)) {
    return failure("rejected", "invalid-limits", "limits debe ser un objeto.");
  }
  const limits = isRecord(input.limits) ? input.limits : {};
  if (!onlyKeys(limits, ["maxTextUnits", "maxTokens", "maxEvidenceSpansPerCandidate", "maxCandidates"])) {
    return failure("rejected", "invalid-limits", "limits contiene opciones desconocidas.");
  }
  const maxTextUnits = limits.maxTextUnits ?? MAX_LANGUAGE_VARIANT_EVIDENCE_TEXT_UNITS;
  const maxTokens = limits.maxTokens ?? DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS;
  const maxEvidenceSpans = limits.maxEvidenceSpansPerCandidate ?? DEFAULT_LANGUAGE_VARIANT_EVIDENCE_SPANS;
  const maxCandidates = limits.maxCandidates ?? DEFAULT_LANGUAGE_VARIANT_EVIDENCE_CANDIDATES;
  if (!validLimit(maxTextUnits, 1, MAX_LANGUAGE_VARIANT_EVIDENCE_TEXT_UNITS) ||
      text.length > maxTextUnits ||
      !validLimit(maxTokens, 1, MAX_LANGUAGE_VARIANT_EVIDENCE_TOKENS) ||
      !validLimit(maxEvidenceSpans, 0, MAX_LANGUAGE_VARIANT_EVIDENCE_SPANS) ||
      !validLimit(maxCandidates, 1, MAX_LANGUAGE_VARIANT_EVIDENCE_CANDIDATES)) {
    return failure("rejected", "invalid-budget", "Uno o más límites exceden los rangos permitidos.");
  }

  const scriptResult = profileUnicodeScriptAndDirection({
    projectId,
    documentId,
    revision,
    blockId,
    startUtf16,
    ...(input.documentTextLengthUtf16 === undefined
      ? {}
      : { documentTextLengthUtf16: input.documentTextLengthUtf16 }),
    text,
    limits: { maxTextUnits }
  });
  if (scriptResult.status !== "complete") {
    return failure(
      scriptResult.status === "unavailable" ? "unavailable" : "rejected",
      scriptResult.error.code,
      scriptResult.error.message,
      scriptResult.error.offsetUtf16
    );
  }

  const observedScripts = new Set(scriptResult.writingSystem.scripts.map(item => item.code));
  const allowHanVariantEvidence = observedScripts.has("Hani") &&
    !observedScripts.has("Hira") &&
    !observedScripts.has("Kana") &&
    !observedScripts.has("Hang");

  const accumulators = new Map<LanguageVariantTag, CandidateAccumulator>();
  const ensureCandidate = (entry: IndexedMarker): CandidateAccumulator => {
    const existing = accumulators.get(entry.variantTag);
    if (existing) return existing;
    const created: CandidateAccumulator = {
      variantTag: entry.variantTag,
      baseLanguage: entry.baseLanguage,
      distinctMarkers: new Set<string>(),
      markerKinds: new Set<LanguageVariantMarkerKind>(),
      evidence: [],
      matchedMarkerOccurrences: 0,
      omittedDistinctMarkers: 0
    };
    accumulators.set(entry.variantTag, created);
    return created;
  };

  const matcher = new RegExp(WORD_PATTERN.source, "gu");
  let tokensExamined = 0;
  let matchedMarkerOccurrences = 0;
  let tokenBudgetReached = false;
  let match: RegExpExecArray | null;
  while ((match = matcher.exec(text)) !== null) {
    if (tokensExamined >= maxTokens) {
      tokenBudgetReached = true;
      break;
    }
    tokensExamined++;
    const literal = match[0];
    const normalized = normalizeMarker(literal);
    const matched = MARKER_INDEX.get(normalized);
    const absoluteStart = scriptResult.source.startUtf16 + match.index;

    if (matched) {
      matchedMarkerOccurrences++;
      for (const entry of matched) {
        const candidate = ensureCandidate(entry);
        candidate.matchedMarkerOccurrences++;
        candidate.markerKinds.add(entry.kind);
        if (candidate.distinctMarkers.has(normalized)) continue;
        candidate.distinctMarkers.add(normalized);
        if (candidate.evidence.length < maxEvidenceSpans) {
          candidate.evidence.push(Object.freeze({
            startUtf16: absoluteStart,
            endUtf16: absoluteStart + literal.length,
            text: literal,
            normalizedToken: normalized,
            markerKind: entry.kind
          }));
        } else {
          candidate.omittedDistinctMarkers++;
        }
      }
    }

    // Search each Unicode code point inside the matched source token so CJK
    // writing-form clues are found without spaces and retain exact UTF-16 spans.
    for (let localOffset = 0; localOffset < literal.length;) {
      const codePoint = literal.codePointAt(localOffset);
      if (codePoint === undefined) break;
      const character = String.fromCodePoint(codePoint);
      const characterMatches = allowHanVariantEvidence
        ? ORTHOGRAPHIC_CHARACTER_INDEX.get(character)
        : undefined;
      if (characterMatches) {
        matchedMarkerOccurrences++;
        for (const entry of characterMatches) {
          const candidate = ensureCandidate(entry);
          candidate.matchedMarkerOccurrences++;
          candidate.markerKinds.add(entry.kind);
          if (!candidate.distinctMarkers.has(character)) {
            candidate.distinctMarkers.add(character);
            if (candidate.evidence.length < maxEvidenceSpans) {
              candidate.evidence.push(Object.freeze({
                startUtf16: absoluteStart + localOffset,
                endUtf16: absoluteStart + localOffset + character.length,
                text: character,
                normalizedToken: character,
                markerKind: entry.kind
              }));
            } else {
              candidate.omittedDistinctMarkers++;
            }
          }
        }
      }
      localOffset += codePoint > 0xffff ? 2 : 1;
    }
  }

  const ranked = [...accumulators.values()].sort((left, right) => {
    const distinct = right.distinctMarkers.size - left.distinctMarkers.size;
    if (distinct !== 0) return distinct;
    const occurrences = right.matchedMarkerOccurrences - left.matchedMarkerOccurrences;
    if (occurrences !== 0) return occurrences;
    return left.variantTag < right.variantTag ? -1 : left.variantTag > right.variantTag ? 1 : 0;
  });
  const omittedCandidates = Math.max(0, ranked.length - maxCandidates);
  const selected = ranked.slice(0, maxCandidates);
  const omittedEvidenceSpans = selected.reduce((sum, candidate) => sum + candidate.omittedDistinctMarkers, 0);
  const partial = tokenBudgetReached || omittedCandidates > 0 || omittedEvidenceSpans > 0;
  const candidates: LanguageVariantEvidenceCandidate[] = selected.map((candidate) => Object.freeze({
    variantTag: candidate.variantTag,
    baseLanguage: candidate.baseLanguage,
    markerKinds: Object.freeze([...candidate.markerKinds].sort()),
    distinctMarkerCount: candidate.distinctMarkers.size,
    matchedMarkerOccurrences: candidate.matchedMarkerOccurrences,
    omittedDistinctMarkers: candidate.omittedDistinctMarkers,
    evidence: Object.freeze([...candidate.evidence])
  }));

  const tagsByBase = new Map<CataloguedLanguageCode, LanguageVariantTag[]>();
  for (const candidate of ranked) {
    const tags = tagsByBase.get(candidate.baseLanguage) ?? [];
    tags.push(candidate.variantTag);
    tagsByBase.set(candidate.baseLanguage, tags);
  }
  const ambiguities: LanguageVariantAmbiguity[] = [...tagsByBase]
    .filter(([, tags]) => tags.length > 1)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([baseLanguage, tags]) => Object.freeze({
      baseLanguage,
      competingVariantTags: Object.freeze([...tags].sort()),
      reason: "markers-for-multiple-variants-of-the-same-base-language" as const
    }));

  const warnings = [
    "No se asigna idioma ni variante: los marcadores solo producen evidencia candidata.",
    "Los marcadores pueden aparecer en citas, ejemplos, diálogo o texto que describe otra región."
  ];
  if (ambiguities.length > 0) warnings.push("Se detectaron marcadores de varias variantes de una misma lengua; se conserva la ambigüedad.");
  if (tokenBudgetReached) warnings.push("Se alcanzó el presupuesto de tokens; la evaluación de variantes puede estar incompleta.");
  if (omittedCandidates > 0) warnings.push("Se omitieron candidatos por el límite configurado.");
  if (omittedEvidenceSpans > 0) warnings.push("Se limitaron spans de evidencia; los contadores incluyen las coincidencias omitidas.");

  const analysisStatus = ambiguities.length > 0
    ? "ambiguous"
    : candidates.length > 0
      ? "candidate-evidence"
      : "insufficient-evidence";

  return Object.freeze({
    schemaVersion: LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION,
    operation: LANGUAGE_VARIANT_EVIDENCE_OPERATION,
    status: partial ? "partial" : "complete",
    source: Object.freeze({
      projectId: scriptResult.source.projectId,
      documentId: scriptResult.source.documentId,
      revision: scriptResult.source.revision,
      blockId: scriptResult.source.blockId,
      startUtf16: scriptResult.source.startUtf16,
      endUtf16: scriptResult.source.endUtf16,
      textLengthUtf16: scriptResult.source.textLengthUtf16
    }),
    language: UNDETERMINED,
    variantAnalysis: Object.freeze({
      status: analysisStatus,
      evaluatedVariantTags: EVALUATED_LANGUAGE_VARIANT_TAGS,
      notEvaluatedVariantTags: NOT_EVALUATED_VARIANT_TAGS,
      candidates: Object.freeze(candidates),
      ambiguities: Object.freeze(ambiguities)
    }),
    metrics: Object.freeze({
      tokensExamined,
      matchedMarkerOccurrences,
      candidateCountBeforeLimit: ranked.length,
      omittedCandidates,
      omittedEvidenceSpans,
      tokenBudgetReached
    }),
    warnings: Object.freeze(warnings),
    limitations: LIMITATIONS
  });
}
