import { DOCUMENT_LANGUAGE_CODES } from "./contracts.js";
import {
  NARRATIVE_SUPERVISION_TASKS,
  validateNarrativeSupervisionRecord,
  validateNarrativeSupervisionDataset,
  type NarrativeSupervisionRecord,
  type NarrativeSupervisionQuestion,
  type NarrativeSupervisionEvidence,
  type NarrativeSupervisionSplit
} from "./narrative-supervision.js";

export interface NarrativeEvidenceAnchor {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly source: "entity-mention" | "pronoun-antecedent" | "event-mention";
  readonly status: "supported" | "candidate" | "ambiguous";
}
export interface NarrativeEvidenceCandidate {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly score: number;
  readonly rank: number;
  readonly matchedAnchors: readonly Pick<NarrativeEvidenceAnchor, "source" | "status" | "start" | "end" | "excerpt">[];
}
export interface NarrativeEvidenceRetrievalOptions {
  readonly topK?: number;
  readonly maxCandidatesPerDocument?: number;
  /** Hallazgos de otros analizadores; nunca se interpretan como gold ni como identidad confirmada. */
  readonly anchors?: readonly NarrativeEvidenceAnchor[];
  readonly anchorBoost?: number;
}
export interface NarrativeEvidenceRetrievalResult {
  readonly storyId: string;
  readonly questionId: string;
  readonly candidateCount: number;
  readonly candidates: readonly NarrativeEvidenceCandidate[];
  readonly limitation: "lexical-baseline-not-semantic-understanding";
}
export type NarrativeEvidenceDistanceBand =
  | "single-document"
  | "long-range-within-document"
  | "adjacent-documents"
  | "long-range-documents";

export interface NarrativeEvidenceRetrievalGroupMetrics {
  readonly questionCount: number;
  readonly recallAt1: number;
  readonly recallAt3: number;
  readonly recallAt5: number;
  readonly completeEvidenceQuestionRecallAt1: number;
  readonly completeEvidenceQuestionRecallAt3: number;
  readonly completeEvidenceQuestionRecallAt5: number;
  readonly meanReciprocalRank: number;
}

export interface NarrativeEvidenceRetrievalMetrics {
  readonly split: NarrativeSupervisionSplit;
  readonly targetLanguageCount: number;
  readonly observedLanguageCount: number;
  readonly missingLanguages: readonly string[];
  readonly targetVariantCount: number;
  readonly observedVariantCount: number;
  readonly missingVariants: readonly string[];
  readonly questionCount: number;
  readonly questionWithEvidenceCount: number;
  readonly evidenceCount: number;
  readonly recallAt1: number;
  readonly recallAt3: number;
  readonly recallAt5: number;
  readonly completeEvidenceQuestionRecallAt1: number;
  readonly completeEvidenceQuestionRecallAt3: number;
  readonly completeEvidenceQuestionRecallAt5: number;
  readonly meanReciprocalRank: number;
  readonly crossDocumentQuestionCount: number;
  readonly crossDocumentRecallAt5: number;
  readonly crossDocumentCompleteEvidenceQuestionRecallAt5: number;
  readonly crossDocumentMeanReciprocalRank: number;
  readonly byLanguage: Readonly<Record<string, NarrativeEvidenceRetrievalGroupMetrics>>;
  readonly byVariant: Readonly<Record<string, NarrativeEvidenceRetrievalGroupMetrics>>;
  readonly byTask: Readonly<Record<string, NarrativeEvidenceRetrievalGroupMetrics>>;
  readonly byDocumentDistance: Readonly<Record<NarrativeEvidenceDistanceBand, NarrativeEvidenceRetrievalGroupMetrics>>;
  readonly byInterpretation: Readonly<Record<"explicit" | "inferred", { readonly evidenceCount: number; readonly recallAt5: number }>>;
  readonly limitation: "lexical-baseline-not-semantic-understanding";
}

const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
const stopWords = new Set([
  "a","an","and","are","as","at","be","been","but","by","for","from","in","into","is","it","of","on","or","that","the","their","there","they","this","to","was","were","what","when","where","which","who","why","with",
  "a","al","algo","como","con","cual","cuando","de","del","donde","el","ella","en","era","es","esta","este","la","las","lo","los","más","o","para","por","que","quien","se","su","un","una","y"
]);

function normalizeToken(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("und");
}
function tokens(value: string): string[] {
  const result: string[] = [];
  for (const raw of value.match(/[\p{L}\p{N}]+/gu) ?? []) {
    const token = normalizeToken(raw);
    if (/\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/u.test(token)) {
      result.push(...Array.from(token));
    } else if (Array.from(token).length > 1 && !stopWords.has(token)) result.push(token);
  }
  return result;
}
function characterBigrams(value: string): Set<string> {
  const chars = Array.from(normalizeToken(value).replace(/[^\p{L}\p{N}]/gu, ""));
  const grams = new Set<string>();
  for (let index = 0; index + 1 < chars.length; index += 1) grams.add(chars[index]! + chars[index + 1]!);
  return grams;
}
function scoreCandidate(questionTokens: readonly string[], questionBigrams: ReadonlySet<string>, text: string): number {
  const candidateTokens = new Set(tokens(text));
  const uniqueQuestionTokens = new Set(questionTokens);
  let overlap = 0;
  for (const token of uniqueQuestionTokens) if (candidateTokens.has(token)) overlap += 1;
  const lexical = uniqueQuestionTokens.size === 0 ? 0 : overlap / uniqueQuestionTokens.size;
  const candidateBigrams = characterBigrams(text);
  let bigramOverlap = 0;
  for (const gram of questionBigrams) if (candidateBigrams.has(gram)) bigramOverlap += 1;
  const character = questionBigrams.size === 0 ? 0 : bigramOverlap / questionBigrams.size;
  return lexical * 0.8 + character * 0.2;
}
function validateAnchors(
  record: NarrativeSupervisionRecord,
  anchors: readonly NarrativeEvidenceAnchor[] | undefined
): readonly NarrativeEvidenceAnchor[] {
  if (anchors === undefined) return [];
  if (!Array.isArray(anchors) || anchors.length > 20_000) {
    throw new RangeError("anchors debe contener como máximo 20000 elementos.");
  }
  const documents = new Map(record.documents.map(document => [document.documentId, document]));
  const seen = new Set<string>();
  return anchors.map((anchor, index) => {
    if (!anchor || !["entity-mention", "pronoun-antecedent", "event-mention"].includes(anchor.source) ||
        !["supported", "candidate", "ambiguous"].includes(anchor.status)) {
      throw new TypeError("Anchor inválido en la posición " + index + ".");
    }
    const document = documents.get(anchor.documentId);
    if (!document || document.revision !== anchor.revision ||
        !Number.isSafeInteger(anchor.start) || !Number.isSafeInteger(anchor.end) ||
        anchor.start < 0 || anchor.end <= anchor.start || anchor.end > document.text.length ||
        typeof anchor.excerpt !== "string" || document.text.slice(anchor.start, anchor.end) !== anchor.excerpt) {
      throw new TypeError("Anchor sin documento/revisión/rango/extracto exactos en la posición " + index + ".");
    }
    const key = JSON.stringify([anchor.documentId, anchor.revision, anchor.start, anchor.end, anchor.source]);
    if (seen.has(key)) throw new TypeError("anchors contiene un duplicado.");
    seen.add(key);
    return Object.freeze({ ...anchor });
  });
}
function sentenceCandidates(record: NarrativeSupervisionRecord, question: NarrativeSupervisionQuestion,
  maxCandidatesPerDocument: number, topK: number, anchors: readonly NarrativeEvidenceAnchor[], anchorBoost: number):
  { readonly candidates: readonly NarrativeEvidenceCandidate[]; readonly candidateCount: number } {
  const queryTokens = tokens(question.question);
  const queryBigrams = characterBigrams(question.question);
  let candidates: NarrativeEvidenceCandidate[] = [];
  let candidateCount = 0;
  // Index anchors once: filtering the complete anchor list for every document
  // made multi-document stories pay O(documentCount * anchorCount) just to
  // partition evidence. The composite key keeps revisions isolated.
  const anchorsByDocument = new Map<string, NarrativeEvidenceAnchor[]>();
  for (const anchor of anchors) {
    const key = anchor.documentId + "\u0000" + anchor.revision;
    const group = anchorsByDocument.get(key);
    if (group) group.push(anchor);
    else anchorsByDocument.set(key, [anchor]);
  }
  for (const document of record.documents) {
    const documentAnchors = anchorsByDocument.get(document.documentId + "\u0000" + document.revision) ?? [];
    let sentenceCount = 0;
    for (const part of segmenter.segment(document.text)) {
      if (part.segment.trim()) sentenceCount += 1;
    }
    // A per-document cap must not silently discard the tail of a long story.
    // Count first, then select evenly spaced indices in a second pass. This
    // bounds retained sentence objects by maxCandidatesPerDocument even when
    // the source document is much larger than the configured limit.
    // Selection depends only on source position, never gold evidence or answers.
    const selectedIndexes = new Set<number>();
    if (sentenceCount <= maxCandidatesPerDocument) {
      for (let index = 0; index < sentenceCount; index += 1) selectedIndexes.add(index);
    } else if (maxCandidatesPerDocument === 1) {
      selectedIndexes.add(Math.floor((sentenceCount - 1) / 2));
    } else {
      for (let index = 0; index < maxCandidatesPerDocument; index += 1) {
        selectedIndexes.add(Math.floor(index * (sentenceCount - 1) / (maxCandidatesPerDocument - 1)));
      }
    }
    const sentences: {
      documentId: string; revision: number; start: number; end: number; text: string;
      baseScore: number; matchedAnchors: NarrativeEvidenceAnchor[];
    }[] = [];
    let sentenceIndex = 0;
    for (const part of segmenter.segment(document.text)) {
      const text = part.segment.trim();
      if (!text) continue;
      if (selectedIndexes.has(sentenceIndex)) {
        const leading = part.segment.length - part.segment.trimStart().length;
        const start = part.index + leading;
        const end = start + text.length;
        sentences.push({
          documentId: document.documentId, revision: document.revision, start, end, text,
          baseScore: scoreCandidate(queryTokens, queryBigrams, text), matchedAnchors: []
        });
      }
      sentenceIndex += 1;
    }
    // Sentence intervals are ordered and non-overlapping. Binary search each
    // anchor's first possible sentence, then visit only actual overlaps.
    for (const anchor of documentAnchors) {
      let low = 0;
      let high = sentences.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (sentences[middle]!.end <= anchor.start) low = middle + 1;
        else high = middle;
      }
      for (let index = low; index < sentences.length && sentences[index]!.start < anchor.end; index += 1) {
        const sentence = sentences[index]!;
        if (anchor.start < sentence.end && sentence.start < anchor.end) sentence.matchedAnchors.push(anchor);
      }
    }
    const documentCandidates: NarrativeEvidenceCandidate[] = [];
    for (const sentence of sentences) {
      // Confidence is preserved: a supported anchor may guide ranking more than
      // a candidate, and an ambiguous anchor contributes only a weak hint.
      const confidenceWeightedBoost = sentence.matchedAnchors.reduce((sum, anchor) => {
        const confidence = anchor.status === "supported" ? 1 :
          anchor.status === "candidate" ? 0.5 : 0.25;
        return sum + anchorBoost * confidence;
      }, 0);
      const boost = Math.min(0.25, confidenceWeightedBoost);
      documentCandidates.push({
        documentId: sentence.documentId, revision: sentence.revision,
        start: sentence.start, end: sentence.end, text: sentence.text,
        score: sentence.baseScore + boost, rank: 0,
        matchedAnchors: Object.freeze(sentence.matchedAnchors.map(anchor => Object.freeze({
          source: anchor.source, status: anchor.status, start: anchor.start,
          end: anchor.end, excerpt: anchor.excerpt
        })))
      });
    }
    candidateCount += documentCandidates.length;
    // Only a document's top K can contribute to the global top K. Merge that
    // bounded slice into the global shortlist instead of retaining every
    // sentence from every document in a potentially 500-document story.
    candidates = [...candidates, ...documentCandidates]
      .sort((a, b) => b.score - a.score ||
        a.documentId.localeCompare(b.documentId) || a.start - b.start)
      .slice(0, topK);
  }
  return Object.freeze({ candidates: Object.freeze(candidates), candidateCount });
}
function overlaps(candidate: NarrativeEvidenceCandidate, evidence: NarrativeSupervisionEvidence): boolean {
  return candidate.documentId === evidence.documentId && candidate.revision === evidence.revision &&
    candidate.start < evidence.end && evidence.start < candidate.end;
}
function sentenceStartOffsets(text: string): number[] {
  const starts: number[] = [];
  for (const part of segmenter.segment(text)) {
    const sentence = part.segment.trim();
    if (!sentence) continue;
    const leading = part.segment.length - part.segment.trimStart().length;
    starts.push(part.index + leading);
  }
  return starts;
}
function sentenceIndexAt(starts: readonly number[], offset: number): number {
  let low = 0;
  let high = starts.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (starts[middle]! <= offset) low = middle + 1;
    else high = middle;
  }
  return Math.max(0, low - 1);
}

/** Ranks source sentences using only the question and narrative documents. expectedAnswer is never read. */
export function retrieveNarrativeEvidence(
  value: unknown,
  questionId: string,
  options: NarrativeEvidenceRetrievalOptions = {}
): NarrativeEvidenceRetrievalResult {
  const record = validateNarrativeSupervisionRecord(value);
  if (typeof questionId !== "string" || questionId.length === 0) throw new TypeError("questionId debe ser texto no vacío.");
  const question = record.questions.find(item => item.id === questionId);
  if (!question) throw new RangeError("No existe la pregunta solicitada en el relato.");
  const topK = options.topK ?? 5;
  const maxCandidatesPerDocument = options.maxCandidatesPerDocument ?? 20_000;
  const anchors = validateAnchors(record, options.anchors);
  const anchorBoost = options.anchorBoost ?? 0.08;
  if (typeof anchorBoost !== "number" || !Number.isFinite(anchorBoost) || anchorBoost < 0 || anchorBoost > 0.25) {
    throw new RangeError("anchorBoost debe estar entre 0 y 0.25.");
  }
  if (!Number.isSafeInteger(topK) || topK < 1 || topK > 100) throw new RangeError("topK debe estar entre 1 y 100.");
  if (!Number.isSafeInteger(maxCandidatesPerDocument) || maxCandidatesPerDocument < 1 || maxCandidatesPerDocument > 100_000) {
    throw new RangeError("maxCandidatesPerDocument debe estar entre 1 y 100000.");
  }
  const ranked = sentenceCandidates(record, question, maxCandidatesPerDocument, topK, anchors, anchorBoost);
  const candidates = ranked.candidates.map((candidate, index) => Object.freeze({ ...candidate, rank: index + 1 }));
  return Object.freeze({
    storyId: record.storyId, questionId, candidateCount: ranked.candidateCount,
    candidates: Object.freeze(candidates),
    limitation: "lexical-baseline-not-semantic-understanding"
  });
}

interface QuestionScore {
  readonly language: string;
  readonly variant: string;
  readonly task: string;
  readonly distanceBand: NarrativeEvidenceDistanceBand;
  readonly reciprocalRank: number;
  readonly recallAt1: number;
  readonly recallAt3: number;
  readonly recallAt5: number;
  readonly completeEvidenceAt1: number;
  readonly completeEvidenceAt3: number;
  readonly completeEvidenceAt5: number;
}
function summarize(items: readonly QuestionScore[]): NarrativeEvidenceRetrievalGroupMetrics {
  const count = items.length;
  const mean = (select: (item: QuestionScore) => number) =>
    count ? items.reduce((sum, item) => sum + select(item), 0) / count : 0;
  return Object.freeze({
    questionCount: count,
    recallAt1: mean(item => item.recallAt1),
    recallAt3: mean(item => item.recallAt3),
    recallAt5: mean(item => item.recallAt5),
    completeEvidenceQuestionRecallAt1: mean(item => item.completeEvidenceAt1),
    completeEvidenceQuestionRecallAt3: mean(item => item.completeEvidenceAt3),
    completeEvidenceQuestionRecallAt5: mean(item => item.completeEvidenceAt5),
    meanReciprocalRank: mean(item => item.reciprocalRank)
  });
}

/** Evaluates only the selected split; no expected answer text enters retrieval or ranking. */
export function evaluateNarrativeEvidenceRetrieval(
  values: readonly unknown[],
  options: {
    readonly split?: NarrativeSupervisionSplit;
    readonly topK?: number;
    readonly expectedVariantTags?: readonly string[];
  } = {}
): NarrativeEvidenceRetrievalMetrics {
  validateNarrativeSupervisionDataset(values);
  const split = options.split ?? "test";
  if (split !== "train" && split !== "calibration" && split !== "test") throw new TypeError("split no válido.");
  const topK = options.topK ?? 5;
  if (!Number.isSafeInteger(topK) || topK < 5 || topK > 100) throw new RangeError("topK debe estar entre 5 y 100 para informar Recall@5.");
  const records = values.map(validateNarrativeSupervisionRecord).filter(record => record.split === split);
  const expectedVariantTags = options.expectedVariantTags === undefined
    ? [...new Set(records.map(record => record.variantTag))].sort((a, b) => a.localeCompare(b))
    : [...options.expectedVariantTags];
  if ((options.expectedVariantTags !== undefined && expectedVariantTags.length === 0) ||
      expectedVariantTags.length > 97 ||
      expectedVariantTags.some(tag => typeof tag !== "string" || tag.length === 0 || tag.trim() !== tag || tag.length > 128) ||
      new Set(expectedVariantTags.map(tag => tag.toLowerCase())).size !== expectedVariantTags.length) {
    throw new TypeError("expectedVariantTags debe contener etiquetas únicas y válidas.");
  }
  const expectedVariantSet = new Set(expectedVariantTags);
  for (const record of records) {
    if (!expectedVariantSet.has(record.variantTag)) {
      throw new TypeError("La variante de evaluación no pertenece al catálogo esperado: " + record.variantTag);
    }
  }
  const scores: QuestionScore[] = [];
  const interpretationTotals = { explicit: 0, inferred: 0 };
  const interpretationHits = { explicit: 0, inferred: 0 };
  let evidenceCount = 0;

  for (const record of records) {
    const documentOrder = new Map<string, number>(record.documents.map((document, index) => [document.documentId, index] as const));
    const sentenceStartsByDocument = new Map(record.documents.map(document =>
      [document.documentId, sentenceStartOffsets(document.text)] as const
    ));
    for (const question of record.questions) {
      if (question.evidence.length === 0) continue;
      const result = retrieveNarrativeEvidence(record, question.id, { topK });
      const evidence = question.evidence;
      evidenceCount += evidence.length;
      for (const item of evidence) interpretationTotals[item.interpretation] += 1;
      const hitsAt = (k: number) => {
        const found = result.candidates.slice(0, k);
        const hits = evidence.filter(item => found.some(candidate => overlaps(candidate, item)));
        return hits.length / evidence.length;
      };
      let firstRank = 0;
      for (const candidate of result.candidates) {
        if (evidence.some(item => overlaps(candidate, item))) { firstRank = candidate.rank; break; }
      }
      for (const item of evidence) {
        if (result.candidates.slice(0, 5).some(candidate => overlaps(candidate, item))) {
          interpretationHits[item.interpretation] += 1;
        }
      }

      // Distance follows both canonical document order and sentence order.
      // A same-document gap of five or more sentence positions is long-range,
      // rather than being hidden inside the local-retrieval bucket.
      const evidencePositions = evidence.map(item => ({
        documentIndex: documentOrder.get(item.documentId)!,
        sentenceIndex: sentenceIndexAt(sentenceStartsByDocument.get(item.documentId)!, item.start)
      }));
      const evidenceDocumentIndexes = [...new Set(
        evidencePositions.map(item => item.documentIndex)
      )].sort((a, b) => a - b);
      const documentGap = evidenceDocumentIndexes.length > 1
        ? evidenceDocumentIndexes.at(-1)! - evidenceDocumentIndexes[0]!
        : 0;
      const sentenceGap = evidencePositions.length > 1
        ? Math.max(...evidencePositions.map(item => item.sentenceIndex)) -
          Math.min(...evidencePositions.map(item => item.sentenceIndex))
        : 0;
      const distanceBand: NarrativeEvidenceDistanceBand = evidenceDocumentIndexes.length > 1
        ? documentGap === 1 ? "adjacent-documents" : "long-range-documents"
        : sentenceGap >= 5 ? "long-range-within-document" : "single-document";
      const completeAt = (k: number) => evidence.every(item =>
        result.candidates.slice(0, k).some(candidate => overlaps(candidate, item))
      ) ? 1 : 0;

      scores.push({
        language: record.language,
        variant: record.variantTag,
        task: question.task,
        distanceBand,
        reciprocalRank: firstRank ? 1 / firstRank : 0,
        recallAt1: hitsAt(1),
        recallAt3: hitsAt(3),
        recallAt5: hitsAt(5),
        completeEvidenceAt1: completeAt(1),
        completeEvidenceAt3: completeAt(3),
        completeEvidenceAt5: completeAt(5)
      });
    }
  }

  const groupBy = (
    key: "language" | "variant" | "task",
    expectedValues: readonly string[]
  ) => {
    const result: Record<string, NarrativeEvidenceRetrievalGroupMetrics> = Object.create(null);
    const observed = new Set(scores.map(item => item[key]));
    for (const value of expectedValues) {
      result[value] = summarize(scores.filter(item => item[key] === value));
    }
    for (const value of observed) {
      if (!(value in result)) result[value] = summarize(scores.filter(item => item[key] === value));
    }
    return Object.freeze(result);
  };
  const byDocumentDistance = Object.freeze({
    "single-document": summarize(scores.filter(item => item.distanceBand === "single-document")),
    "long-range-within-document": summarize(scores.filter(item => item.distanceBand === "long-range-within-document")),
    "adjacent-documents": summarize(scores.filter(item => item.distanceBand === "adjacent-documents")),
    "long-range-documents": summarize(scores.filter(item => item.distanceBand === "long-range-documents"))
  });
  const crossDocument = summarize(scores.filter(item =>
    item.distanceBand === "adjacent-documents" || item.distanceBand === "long-range-documents"
  ));
  const questionCount = scores.length;
  const overall = summarize(scores);
  const observedLanguages = new Set(scores.map(item => item.language));
  const observedVariants = new Set(scores.map(item => item.variant));

  return Object.freeze({
    split,
    targetLanguageCount: DOCUMENT_LANGUAGE_CODES.length,
    observedLanguageCount: observedLanguages.size,
    missingLanguages: Object.freeze(DOCUMENT_LANGUAGE_CODES.filter(language => !observedLanguages.has(language))),
    targetVariantCount: expectedVariantTags.length,
    observedVariantCount: observedVariants.size,
    missingVariants: Object.freeze(expectedVariantTags.filter(variant => !observedVariants.has(variant))),
    questionCount,
    questionWithEvidenceCount: questionCount,
    evidenceCount,
    recallAt1: overall.recallAt1,
    recallAt3: overall.recallAt3,
    recallAt5: overall.recallAt5,
    completeEvidenceQuestionRecallAt1: overall.completeEvidenceQuestionRecallAt1,
    completeEvidenceQuestionRecallAt3: overall.completeEvidenceQuestionRecallAt3,
    completeEvidenceQuestionRecallAt5: overall.completeEvidenceQuestionRecallAt5,
    meanReciprocalRank: overall.meanReciprocalRank,
    crossDocumentQuestionCount: crossDocument.questionCount,
    crossDocumentRecallAt5: crossDocument.recallAt5,
    crossDocumentCompleteEvidenceQuestionRecallAt5: crossDocument.completeEvidenceQuestionRecallAt5,
    crossDocumentMeanReciprocalRank: crossDocument.meanReciprocalRank,
    byLanguage: groupBy("language", DOCUMENT_LANGUAGE_CODES),
    byVariant: groupBy("variant", expectedVariantTags),
    byTask: groupBy("task", NARRATIVE_SUPERVISION_TASKS),
    byDocumentDistance,
    byInterpretation: Object.freeze({
      explicit: Object.freeze({
        evidenceCount: interpretationTotals.explicit,
        recallAt5: interpretationTotals.explicit ? interpretationHits.explicit / interpretationTotals.explicit : 0
      }),
      inferred: Object.freeze({
        evidenceCount: interpretationTotals.inferred,
        recallAt5: interpretationTotals.inferred ? interpretationHits.inferred / interpretationTotals.inferred : 0
      })
    }),
    limitation: "lexical-baseline-not-semantic-understanding"
  });
}
