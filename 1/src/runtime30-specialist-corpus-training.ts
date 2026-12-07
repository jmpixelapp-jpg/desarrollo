/**
 * RUNTIME-30 specialist self-supervised corpus pretraining.
 *
 * Learns privacy-preserving distributional signals for every specialist layer
 * from the same approved training sequences used by the statistical/neural
 * trainers. These are corpus-derived hypotheses, NOT reviewed linguistic
 * annotations and MUST NOT be promoted to production parses without review.
 */
import { Sha256 } from "./sha256.js";
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
import { resolveLanguageTag } from "./language-catalog.js";

export const RUNTIME30_SPECIALIST_CORPUS_SCHEMA = "runtime30-specialist-corpus-pretraining/1.2.0" as const;

export const RUNTIME30_SPECIALIST_TRAINING_LAYERS = [
  "morphology",
  "syntax",
  "grammatical-relations",
  "semantics",
  "semantic-relations",
  "pragmatics",
  "cultural-pragmatics",
  "idioms",
  "ambiguity"
] as const;

export type Runtime30SpecialistTrainingLayer = typeof RUNTIME30_SPECIALIST_TRAINING_LAYERS[number];

export interface Runtime30SpecialistTrainingDocument {
  readonly sourceId: string;
  readonly languageTag: string;
  readonly text: string;
}

export interface Runtime30SpecialistFeature {
  readonly keyHash: string;
  readonly occurrences: number;
  readonly documentSupport: number;
}

export interface Runtime30SpecialistLayerTrainingSummary {
  readonly observations: number;
  readonly distinctFeatureCount: number;
  readonly retainedFeatureCount: number;
  readonly features: readonly Runtime30SpecialistFeature[];
}

export interface Runtime30SpecialistLanguageTrainingSummary {
  readonly languageTag: string;
  readonly sourceCount: number;
  readonly documentCount: number;
  readonly codePointCount: number;
  readonly tokenCount: number;
  readonly tokenizationStrategy: "icu-word-segmentation" | "unicode-codepoint-fallback" | "unicode-letter-number-runs";
  readonly sentenceCount: number;
  readonly layers: Readonly<Record<Runtime30SpecialistTrainingLayer, Runtime30SpecialistLayerTrainingSummary>>;
}

export interface Runtime30SpecialistCorpusTrainingResult {
  readonly schema: typeof RUNTIME30_SPECIALIST_CORPUS_SCHEMA;
  readonly trainingMode: "self-supervised-distributional-pretraining";
  readonly languagesTrained: number;
  readonly documentsTrained: number;
  readonly layersTrained: readonly Runtime30SpecialistTrainingLayer[];
  readonly languages: readonly Runtime30SpecialistLanguageTrainingSummary[];
  readonly privacy: {
    readonly rawTextStored: false;
    readonly literalFeaturesStored: false;
    readonly featureKeysHashed: true;
    readonly outputMustRemainPrivate: true;
  };
  readonly limitations: readonly string[];
}

interface MutableFeature {
  count: number;
  documents: Set<string>;
}
interface MutableLayer {
  observations: number;
  features: Map<string, MutableFeature>;
}
interface MutableLanguage {
  languageTag: string;
  sources: Set<string>;
  documents: Set<string>;
  codePointCount: number;
  tokenCount: number;
  tokenizationStrategy: Runtime30SpecialistLanguageTrainingSummary["tokenizationStrategy"];
  sentenceCount: number;
  layers: Record<Runtime30SpecialistTrainingLayer, MutableLayer>;
}

const MAX_FEATURES_PER_LAYER_LANGUAGE = 20_000;
const RETAINED_FEATURES_PER_LAYER_LANGUAGE = 256;
// Prefer locale-aware ICU word boundaries for every supported language when available.

const FEATURE_ENCODER = new TextEncoder();

function hashFeature(value: string): string {
  // SHA-256 keeps serialized feature keys fixed-width and avoids the practical
  // collision rate of the previous 32-bit FNV index. Literal keys stay in
  // transient memory only and are never returned in the training artifact.
  return new Sha256().update(FEATURE_ENCODER.encode(value)).digestHex();
}

function createLayer(): MutableLayer {
  return { observations: 0, features: new Map() };
}

type Runtime30WordSegmenter = {
  segment(input: string): Iterable<{ readonly segment: string; readonly isWordLike?: boolean }>;
};

const WORD_SEGMENTERS = new Map<string, Runtime30WordSegmenter | null>();

function wordSegmenterFor(languageTag: string): Runtime30WordSegmenter | null {
  const locale = languageTag.split("-")[0] ?? languageTag;
  if (WORD_SEGMENTERS.has(locale)) return WORD_SEGMENTERS.get(locale) ?? null;
  const intlWithSegmenter = Intl as typeof Intl & {
    Segmenter?: new (locale: string, options: { granularity: "word" }) => Runtime30WordSegmenter;
  };
  if (typeof intlWithSegmenter.Segmenter !== "function") {
    WORD_SEGMENTERS.set(locale, null);
    return null;
  }
  try {
    const segmenter = new intlWithSegmenter.Segmenter(languageTag, { granularity: "word" });
    WORD_SEGMENTERS.set(locale, segmenter);
    return segmenter;
  } catch {
    WORD_SEGMENTERS.set(locale, null);
    return null;
  }
}

function tokenizationStrategy(languageTag: string): Runtime30SpecialistLanguageTrainingSummary["tokenizationStrategy"] {
  const base = languageTag.split("-")[0] ?? "";
  if (wordSegmenterFor(languageTag)) return "icu-word-segmentation";
  return base === "zh" || base === "ja" || base === "th"
    ? "unicode-codepoint-fallback"
    : "unicode-letter-number-runs";
}

function createLanguage(languageTag: string): MutableLanguage {
  return {
    languageTag,
    sources: new Set(),
    documents: new Set(),
    codePointCount: 0,
    tokenCount: 0,
    tokenizationStrategy: tokenizationStrategy(languageTag),
    sentenceCount: 0,
    layers: {
      morphology: createLayer(),
      syntax: createLayer(),
      "grammatical-relations": createLayer(),
      semantics: createLayer(),
      "semantic-relations": createLayer(),
      pragmatics: createLayer(),
      "cultural-pragmatics": createLayer(),
      idioms: createLayer(),
      ambiguity: createLayer()
    }
  };
}

function observe(language: MutableLanguage, layerName: Runtime30SpecialistTrainingLayer,
  feature: string, documentId: string): void {
  const layer = language.layers[layerName];
  layer.observations++;
  // Aggregate by the exact transient feature string so hash collisions can
  // never merge distinct observations. Only the SHA-256 digest is serialized.
  let item = layer.features.get(feature);
  if (!item) {
    if (layer.features.size >= MAX_FEATURES_PER_LAYER_LANGUAGE) return;
    item = { count: 0, documents: new Set() };
    layer.features.set(feature, item);
  }
  item.count++;
  item.documents.add(documentId);
}

function tokenize(text: string, languageTag: string): string[] {
  const base = languageTag.split("-")[0] ?? "";
  const segmenter = wordSegmenterFor(languageTag);
  if (segmenter) {
    return Array.from(segmenter.segment(text))
      .filter(item => item.isWordLike !== false && /[\p{L}\p{M}\p{N}]/u.test(item.segment))
      .map(item => item.segment);
  }
  if (base === "zh" || base === "ja" || base === "th") {
    return Array.from(text).filter(character => /[\p{L}\p{M}\p{N}]/u.test(character));
  }
  return Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+/gu), match => match[0] ?? "");
}

type Runtime30SentenceSegmenter = {
  segment(input: string): Iterable<{ readonly segment: string }>;
};

const SENTENCE_SEGMENTERS = new Map<string, Runtime30SentenceSegmenter | null>();

function sentenceSegmenterFor(languageTag: string): Runtime30SentenceSegmenter | null {
  const locale = languageTag.split("-")[0] ?? languageTag;
  if (SENTENCE_SEGMENTERS.has(locale)) return SENTENCE_SEGMENTERS.get(locale) ?? null;
  const intlWithSegmenter = Intl as typeof Intl & {
    Segmenter?: new (locale: string, options: { granularity: "sentence" }) => Runtime30SentenceSegmenter;
  };
  if (typeof intlWithSegmenter.Segmenter !== "function") {
    SENTENCE_SEGMENTERS.set(locale, null);
    return null;
  }
  try {
    const segmenter = new intlWithSegmenter.Segmenter(languageTag, { granularity: "sentence" });
    SENTENCE_SEGMENTERS.set(locale, segmenter);
    return segmenter;
  } catch {
    SENTENCE_SEGMENTERS.set(locale, null);
    return null;
  }
}

function splitSentences(text: string, languageTag: string): string[] {
  const segmenter = sentenceSegmenterFor(languageTag);
  if (segmenter) {
    return Array.from(segmenter.segment(text), item => item.segment.trim()).filter(Boolean);
  }
  // Conservative Unicode fallback covers common Latin, Arabic, CJK and Indic
  // sentence terminators. It remains a boundary heuristic, not a parser.
  return text.split(/(?<=[.!?。！？؟।॥])(?:\s+|(?=[\p{L}\p{M}\p{N}]))/u)
    .map(value => value.trim()).filter(Boolean);
}

function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function layerSummary(layer: MutableLayer): Runtime30SpecialistLayerTrainingSummary {
  const features = [...layer.features.entries()]
    .map(([literalFeature, item]) => ({
      keyHash: hashFeature(literalFeature),
      occurrences: item.count,
      documentSupport: item.documents.size
    }))
    // Prefer evidence replicated across independent documents before raw
    // within-document frequency. This reduces the chance that a long/repetitive
    // work dominates the compact profile with one-off local patterns.
    .sort((left, right) =>
      right.documentSupport - left.documentSupport ||
      right.occurrences - left.occurrences ||
      compareOrdinal(left.keyHash, right.keyHash)
    )
    .slice(0, RETAINED_FEATURES_PER_LAYER_LANGUAGE);
  return Object.freeze({
    observations: layer.observations,
    distinctFeatureCount: layer.features.size,
    retainedFeatureCount: features.length,
    features: Object.freeze(features.map(item => Object.freeze(item)))
  });
}

/**
 * All nine specialist learning objectives are updated during one traversal
 * of the same approved, training-only documents. The held-out sequences must
 * never be passed to this function.
 */
export function trainRuntime30SpecialistCorpusProfiles(
  documents: readonly Runtime30SpecialistTrainingDocument[]
): Runtime30SpecialistCorpusTrainingResult {
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new TypeError("Specialist pretraining requires non-empty approved training documents.");
  }
  const languages = new Map<string, MutableLanguage>();
  const seenDocuments = new Set<string>();

  for (const document of documents) {
    if (!document || typeof document.sourceId !== "string" || !document.sourceId.trim() ||
        typeof document.languageTag !== "string" || !document.languageTag ||
        typeof document.text !== "string" || !document.text.trim()) {
      throw new TypeError("Specialist pretraining document metadata and text are required.");
    }
    const languageResolution = resolveLanguageTag(document.languageTag);
    if (languageResolution.status !== "catalogued" || languageResolution.canonicalTag !== document.languageTag) {
      throw new TypeError("Specialist pretraining requires an exact canonical RUNTIME-30 language tag.");
    }
    // One approved work can be split into several legitimate training
    // segments. Identify a document by source, language and exact text digest:
    // this preserves distinct segments while rejecting a repeated segment.
    const documentId = document.sourceId + ":" + document.languageTag + ":" +
      hashFeature(normalizeUnicodeCanonical(document.text, "NFC"));
    if (seenDocuments.has(documentId)) throw new TypeError("Duplicate specialist training document.");
    seenDocuments.add(documentId);
    let language: MutableLanguage | undefined = languages.get(document.languageTag);
    if (language === undefined) {
      const createdLanguage: MutableLanguage = createLanguage(document.languageTag);
      languages.set(document.languageTag, createdLanguage);
      language = createdLanguage;
    }
    language.sources.add(document.sourceId);
    language.documents.add(documentId);
    language.codePointCount += Array.from(document.text).length;

    const sentences = splitSentences(document.text, document.languageTag);
    language.sentenceCount += sentences.length;
    for (const sentence of sentences) {
      const tokens = tokenize(sentence, document.languageTag);
      if (tokens.length === 0) continue;
      language.tokenCount += tokens.length;

      // Morphology: recurring character prefixes/suffixes as unlabelled candidates.
      for (const token of tokens) {
        const points = Array.from(token);
        for (let width = 2; width <= Math.min(4, points.length - 1); width++) {
          observe(language, "morphology", "pre:" + points.slice(0, width).join(""), documentId);
          observe(language, "morphology", "suf:" + points.slice(-width).join(""), documentId);
        }
      }
      // For scripts without whitespace-delimited words, retain within-sentence
      // character-sequence candidates instead of silently leaving morphology untrained.
      if (["zh", "ja", "th"].includes(document.languageTag.split("-")[0] ?? "")) {
        const scriptUnits = Array.from(sentence).filter(character => /[\p{L}\p{M}\p{N}]/u.test(character));
        for (let width = 2; width <= 4 && width <= scriptUnits.length; width++) {
          for (let index = 0; index + width <= scriptUnits.length; index++) {
            observe(language, "morphology", "script-sequence:" + scriptUnits.slice(index, index + width).join(""), documentId);
          }
        }
      }

      // Syntax: sentence-length and position patterns, plus local word order.
      observe(language, "syntax", "sentence-length:" + Math.min(32, tokens.length), documentId);
      observe(language, "syntax", "sentence-initial:" + tokens[0], documentId);
      observe(language, "syntax", "sentence-final:" + tokens[tokens.length - 1], documentId);
      for (let index = 0; index < tokens.length - 1; index++) {
        observe(language, "syntax", "adjacent:" + tokens[index] + ">" + tokens[index + 1], documentId);
      }

      // Grammatical relations: directional distance-bounded co-occurrence hypotheses.
      for (let left = 0; left < tokens.length; left++) {
        for (let distance = 1; distance <= 3 && left + distance < tokens.length; distance++) {
          observe(language, "grammatical-relations",
            "distance-" + distance + ":" + tokens[left] + ">" + tokens[left + distance], documentId);
        }
      }

      // Semantics: sentence-local distributional co-occurrence.
      const unique = [...new Set(tokens)].slice(0, 80);
      for (let left = 0; left < unique.length; left++) {
        for (let right = left + 1; right < unique.length; right++) {
          const a = unique[left] ?? "";
          const b = unique[right] ?? "";
          observe(language, "semantics", a < b ? a + "|" + b : b + "|" + a, documentId);
        }
      }

      // Semantic relations: ordered co-occurrence with a bounded positional cue.
      for (let left = 0; left < tokens.length; left++) {
        for (let right = left + 1; right < Math.min(tokens.length, left + 5); right++) {
          observe(language, "semantic-relations",
            "ordered-" + (right - left) + ":" + tokens[left] + ">" + tokens[right], documentId);
        }
      }

      // Pragmatics: observed sentence boundaries and punctuation contexts only.
      const first = tokens[0] ?? "";
      const last = tokens[tokens.length - 1] ?? "";
      const ending = /[?؟]/u.test(sentence) ? "question" :
        /[!！]/u.test(sentence) ? "exclamation" :
        /[…]/u.test(sentence) ? "ellipsis" : "statement-or-unmarked";
      observe(language, "pragmatics", "opening:" + first, documentId);
      observe(language, "pragmatics", "closing:" + last + ":" + ending, documentId);
      // Locale-conditioned distributional cues are candidates only; they do not
      // encode or assert a cultural norm, stereotype or community-wide meaning.
      observe(language, "cultural-pragmatics", "locale-context:" + first + ":" + last + ":" + ending, documentId);

      // Idioms: repeated contiguous multi-token sequences, without assigning idiomatic meaning.
      for (let width = 2; width <= 4 && width <= tokens.length; width++) {
        for (let index = 0; index + width <= tokens.length; index++) {
          observe(language, "idioms", "ngram:" + tokens.slice(index, index + width).join(" "), documentId);
        }
      }

      // Ambiguity: same surface form observed with distinct left/right contexts.
      for (let index = 0; index < tokens.length; index++) {
        const token = tokens[index] ?? "";
        const left = tokens[index - 1] ?? "^";
        const right = tokens[index + 1] ?? "$";
        observe(language, "ambiguity", "context:" + token + ":" + left + ":" + right, documentId);
      }
    }
  }

  const summaries = [...languages.values()].sort((a, b) => compareOrdinal(a.languageTag, b.languageTag))
    .map(language => Object.freeze({
      languageTag: language.languageTag,
      sourceCount: language.sources.size,
      documentCount: language.documents.size,
      codePointCount: language.codePointCount,
      tokenCount: language.tokenCount,
      tokenizationStrategy: language.tokenizationStrategy,
      sentenceCount: language.sentenceCount,
      layers: Object.freeze({
        morphology: layerSummary(language.layers.morphology),
        syntax: layerSummary(language.layers.syntax),
        "grammatical-relations": layerSummary(language.layers["grammatical-relations"]),
        semantics: layerSummary(language.layers.semantics),
        "semantic-relations": layerSummary(language.layers["semantic-relations"]),
        pragmatics: layerSummary(language.layers.pragmatics),
        "cultural-pragmatics": layerSummary(language.layers["cultural-pragmatics"]),
        idioms: layerSummary(language.layers.idioms),
        ambiguity: layerSummary(language.layers.ambiguity)
      })
    }));

  return Object.freeze({
    schema: RUNTIME30_SPECIALIST_CORPUS_SCHEMA,
    trainingMode: "self-supervised-distributional-pretraining",
    languagesTrained: summaries.length,
    documentsTrained: seenDocuments.size,
    layersTrained: RUNTIME30_SPECIALIST_TRAINING_LAYERS,
    languages: Object.freeze(summaries),
    privacy: Object.freeze({
      rawTextStored: false,
      literalFeaturesStored: false,
      featureKeysHashed: true,
      outputMustRemainPrivate: true
    }),
    limitations: Object.freeze([
      "These are corpus-derived self-supervised distributional signals, not gold morphological, syntactic, semantic, pragmatic or cultural annotations.",
      "Idiomaticity, grammatical function, semantic roles and cultural meaning cannot be inferred reliably from co-occurrence alone.",
      "Cultural-pragmatics features are locale-conditioned distributional observations only; they are not cultural interpretations or generalizations about communities.",
      "Feature keys use SHA-256 digests, but hashes are not anonymization and common short features may be dictionary-guessed; keep every checkpoint private and access-controlled.",
      "The profile is a pretraining input for reviewed specialist-resource development and does not by itself authorize production linguistic claims."
    ])
  });
}
