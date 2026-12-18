import {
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

/**
 * Adapts event nodes from previously validated, human-reviewed object-event
 * graph projections into retrieval anchors. The graph projection contains
 * accepted events only; the downstream record validator still checks every
 * UTF-16 span against the exact story document/revision before ranking.
 */
export function createNarrativeEvidenceAnchorsFromObjectEventGraphs(
  projections: readonly unknown[],
  expectedProjectId: string
): readonly NarrativeEvidenceAnchor[] {
  if (typeof expectedProjectId !== "string" || !expectedProjectId.trim() || expectedProjectId.length > 256) {
    throw new TypeError("expectedProjectId debe identificar el proyecto narrativo.");
  }
  if (!Array.isArray(projections) || projections.length > 1_000) {
    throw new RangeError("projections debe contener como máximo 1000 grafos.");
  }
  const anchors: NarrativeEvidenceAnchor[] = [];
  const seen = new Set<string>();
  for (const [projectionIndex, raw] of projections.entries()) {
    if (!raw || typeof raw !== "object") {
      throw new TypeError("Proyección de eventos inválida en índice " + projectionIndex + ".");
    }
    const graph = raw as Record<string, unknown>;
    if (graph.contractVersion !== "1.0.0" || graph.projectId !== expectedProjectId ||
        typeof graph.projectId !== "string" || !graph.projectId ||
        typeof graph.documentId !== "string" || !graph.documentId ||
        !Number.isSafeInteger(graph.revision) || !Array.isArray(graph.nodes)) {
      throw new TypeError("La proyección no cumple el contrato de grafo narrativo revisado.");
    }
    for (const node of graph.nodes) {
      if (!node || typeof node !== "object") throw new TypeError("Nodo de grafo inválido.");
      const event = node as Record<string, unknown>;
      if (event.kind !== "object-event") continue;
      const evidence = event.evidence as Record<string, unknown> | null;
      if (event.projectId !== graph.projectId || event.documentId !== graph.documentId ||
          event.revision !== graph.revision || typeof event.eventId !== "string" || !event.eventId ||
          !evidence || evidence.projectId !== graph.projectId ||
          evidence.documentId !== graph.documentId || evidence.revision !== graph.revision ||
          !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
          (evidence.start as number) < 0 || (evidence.end as number) <= (evidence.start as number) ||
          typeof evidence.excerpt !== "string" || !evidence.excerpt) {
        throw new TypeError("El evento revisado no conserva identidad ni evidencia documental exacta.");
      }
      const key = JSON.stringify([graph.documentId, graph.revision, evidence.start, evidence.end]);
      if (seen.has(key)) continue;
      seen.add(key);
      anchors.push(Object.freeze({
        documentId: graph.documentId as string,
        revision: graph.revision as number,
        start: evidence.start as number,
        end: evidence.end as number,
        excerpt: evidence.excerpt,
        source: "event-mention",
        status: "supported"
      }));
      if (anchors.length > 20_000) throw new RangeError("La adaptación supera 20000 anclas.");
    }
  }
  return Object.freeze(anchors.sort((left, right) =>
    left.documentId.localeCompare(right.documentId) || left.revision - right.revision ||
    left.start - right.start || left.end - right.end));
}

export interface NarrativeEvidenceCandidate {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly score: number;
  readonly rank: number;
  readonly supportedAnchorCount: number;
  readonly unconfirmedAnchorCount: number;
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
export interface NarrativeEvidenceRetrievalMetrics {
  readonly split: NarrativeSupervisionSplit;
  /** Todas las preguntas del split seleccionado, incluidas las no respondibles sin evidencia. */
  readonly questionCount: number;
  readonly questionWithEvidenceCount: number;
  readonly questionWithoutEvidenceCount: number;
  readonly answerabilityCounts: Readonly<Record<"answerable" | "insufficient" | "contradictory", number>>;
  readonly evidenceCount: number;
  readonly recallAt1: number;
  readonly recallAt3: number;
  readonly recallAt5: number;
  readonly meanReciprocalRank: number;
  readonly byLanguage: Readonly<Record<string, { readonly questionCount: number; readonly recallAt5: number; readonly meanReciprocalRank: number }>>;
  readonly byVariant: Readonly<Record<string, { readonly questionCount: number; readonly recallAt5: number; readonly meanReciprocalRank: number }>>;
  readonly byTask: Readonly<Record<string, { readonly questionCount: number; readonly recallAt5: number; readonly meanReciprocalRank: number }>>;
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
  maxCandidatesPerDocument: number, anchors: readonly NarrativeEvidenceAnchor[], anchorBoost: number): NarrativeEvidenceCandidate[] {
  const queryTokens = tokens(question.question);
  const queryBigrams = characterBigrams(question.question);
  const candidates: NarrativeEvidenceCandidate[] = [];
  // Index anchors once instead of rescanning the full anchor list for every
  // chapter. The composite key preserves revision isolation for document IDs.
  const anchorsByDocument = new Map<string, NarrativeEvidenceAnchor[]>();
  for (const anchor of anchors) {
    const key = JSON.stringify([anchor.documentId, anchor.revision]);
    const group = anchorsByDocument.get(key);
    if (group) group.push(anchor);
    else anchorsByDocument.set(key, [anchor]);
  }
  for (const document of record.documents) {
    const documentAnchors = anchorsByDocument.get(JSON.stringify([document.documentId, document.revision])) ?? [];
    const sentences: {
      documentId: string; revision: number; start: number; end: number; text: string;
      baseScore: number; matchedAnchors: NarrativeEvidenceAnchor[];
    }[] = [];
    // Reserve part of the budget for document-wide coverage and use the
    // remainder for the strongest lexical matches to the question. Both sets
    // are selected with bounded auxiliary memory; no gold answer is consulted.
    let totalSentenceCount = 0;
    for (const part of segmenter.segment(document.text)) {
      if (part.segment.trim()) totalSentenceCount += 1;
    }
    const selectedCount = Math.min(totalSentenceCount, maxCandidatesPerDocument);
    const coverageCount = selectedCount === 1 ? 1 : Math.max(1, Math.floor(selectedCount / 2));
    const lexicalCount = selectedCount - coverageCount;
    const selectedIndices = new Set<number>();
    if (coverageCount === 1) {
      selectedIndices.add(Math.floor((totalSentenceCount - 1) / 2));
    } else if (coverageCount > 1) {
      for (let slot = 0; slot < coverageCount; slot += 1) {
        selectedIndices.add(Math.floor(slot * (totalSentenceCount - 1) / (coverageCount - 1)));
      }
    }
    // A bounded min-heap retains the best lexical candidates not already
    // selected for coverage. Ties prefer earlier sentence positions.
    const heap: { index: number; score: number }[] = [];
    const isBetter = (left: { index: number; score: number }, right: { index: number; score: number }) =>
      left.score > right.score || (left.score === right.score && left.index < right.index);
    const siftUp = (index: number) => {
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (!isBetter(heap[parent]!, heap[index]!)) break;
        [heap[parent], heap[index]] = [heap[index]!, heap[parent]!];
        index = parent;
      }
    };
    const siftDown = (index: number) => {
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        let worst = index;
        if (left < heap.length && isBetter(heap[worst]!, heap[left]!)) worst = left;
        if (right < heap.length && isBetter(heap[worst]!, heap[right]!)) worst = right;
        if (worst === index) break;
        [heap[index], heap[worst]] = [heap[worst]!, heap[index]!];
        index = worst;
      }
    };
    if (lexicalCount > 0) {
      let index = 0;
      for (const part of segmenter.segment(document.text)) {
        const text = part.segment.trim();
        if (!text) continue;
        if (!selectedIndices.has(index)) {
          const item = { index, score: scoreCandidate(queryTokens, queryBigrams, text) };
          if (heap.length < lexicalCount) {
            heap.push(item);
            siftUp(heap.length - 1);
          } else if (isBetter(item, heap[0]!)) {
            heap[0] = item;
            siftDown(0);
          }
        }
        index += 1;
      }
      for (const item of heap) selectedIndices.add(item.index);
    }
    let sentenceIndex = 0;
    for (const part of segmenter.segment(document.text)) {
      const text = part.segment.trim();
      if (!text) continue;
      const currentIndex = sentenceIndex;
      sentenceIndex += 1;
      if (!selectedIndices.has(currentIndex)) continue;
      const leading = part.segment.length - part.segment.trimStart().length;
      const start = part.index + leading;
      const end = start + text.length;
      sentences.push({
        documentId: document.documentId, revision: document.revision, start, end, text,
        baseScore: scoreCandidate(queryTokens, queryBigrams, text), matchedAnchors: []
      });
    }
    // Selected sentence intervals remain ordered and non-overlapping. Binary search each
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
    for (const sentence of sentences) {
      // Only explicitly supported anchors may influence ranking. Candidate and
      // ambiguous findings remain visible for inspection but cannot reinforce
      // themselves by moving a sentence upward in the result list.
      const supportedAnchorCount = sentence.matchedAnchors.filter(anchor => anchor.status === "supported").length;
      const unconfirmedAnchorCount = sentence.matchedAnchors.length - supportedAnchorCount;
      const boost = Math.min(0.25, supportedAnchorCount * anchorBoost);
      candidates.push({
        documentId: sentence.documentId, revision: sentence.revision,
        start: sentence.start, end: sentence.end, text: sentence.text,
        score: sentence.baseScore + boost, rank: 0,
        supportedAnchorCount, unconfirmedAnchorCount,
        matchedAnchors: Object.freeze(sentence.matchedAnchors.map(anchor => Object.freeze({
          source: anchor.source, status: anchor.status, start: anchor.start,
          end: anchor.end, excerpt: anchor.excerpt
        })))
      });
    }
  }
  return candidates.sort((a, b) => b.score - a.score ||
    a.documentId.localeCompare(b.documentId) || a.start - b.start);
}
function overlaps(candidate: NarrativeEvidenceCandidate, evidence: NarrativeSupervisionEvidence): boolean {
  return candidate.documentId === evidence.documentId && candidate.revision === evidence.revision &&
    candidate.start < evidence.end && evidence.start < candidate.end;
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
  const ranked = sentenceCandidates(record, question, maxCandidatesPerDocument, anchors, anchorBoost);
  const candidates = ranked.slice(0, topK).map((candidate, index) => Object.freeze({ ...candidate, rank: index + 1 }));
  return Object.freeze({
    storyId: record.storyId, questionId, candidateCount: ranked.length,
    candidates: Object.freeze(candidates),
    limitation: "lexical-baseline-not-semantic-understanding"
  });
}

interface QuestionScore {
  readonly language: string;
  readonly variant: string;
  readonly task: NarrativeSupervisionQuestion["task"];
  readonly evidence: readonly NarrativeSupervisionEvidence[];
  readonly reciprocalRank: number;
  readonly recallAt: (k: number) => number;
}
function summarize(items: readonly QuestionScore[]) {
  const count = items.length;
  return Object.freeze({
    questionCount: count,
    recallAt5: count ? items.reduce((sum, item) => sum + item.recallAt(5), 0) / count : 0,
    meanReciprocalRank: count ? items.reduce((sum, item) => sum + item.reciprocalRank, 0) / count : 0
  });
}

/** Evaluates only the selected split; no expected answer text enters retrieval or ranking. */
export function evaluateNarrativeEvidenceRetrieval(
  values: readonly unknown[],
  options: { readonly split?: NarrativeSupervisionSplit; readonly topK?: number } = {}
): NarrativeEvidenceRetrievalMetrics {
  validateNarrativeSupervisionDataset(values);
  const split = options.split ?? "test";
  if (split !== "train" && split !== "calibration" && split !== "test") throw new TypeError("split no válido.");
  const topK = options.topK ?? 5;
  if (!Number.isSafeInteger(topK) || topK < 5 || topK > 100) throw new RangeError("topK debe estar entre 5 y 100 para informar Recall@5.");
  const records = values.map(validateNarrativeSupervisionRecord).filter(record => record.split === split);
  const scores: QuestionScore[] = [];
  const answerabilityCounts = { answerable: 0, insufficient: 0, contradictory: 0 };
  let questionWithoutEvidenceCount = 0;
  const interpretationTotals = { explicit: 0, inferred: 0 };
  const interpretationHits = { explicit: 0, inferred: 0 };
  let evidenceCount = 0;
  for (const record of records) {
    for (const question of record.questions) {
      answerabilityCounts[question.answerability] += 1;
      if (question.evidence.length === 0) {
        questionWithoutEvidenceCount += 1;
        continue;
      }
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
      const recallAt5 = hitsAt(5);
      for (const item of evidence) {
        if (result.candidates.slice(0, 5).some(candidate => overlaps(candidate, item))) {
          interpretationHits[item.interpretation] += 1;
        }
      }
      scores.push({
        language: record.language, variant: record.variantTag, task: question.task, evidence,
        reciprocalRank: firstRank ? 1 / firstRank : 0,
        recallAt: (k: number) => k === 1
          ? evidence.filter(item => result.candidates.slice(0, 1).some(candidate => overlaps(candidate, item))).length / evidence.length
          : k === 3
            ? evidence.filter(item => result.candidates.slice(0, 3).some(candidate => overlaps(candidate, item))).length / evidence.length
            : recallAt5
      });
    }
  }
  const byLanguage: Record<string, ReturnType<typeof summarize>> = Object.create(null);
  const byVariant: Record<string, ReturnType<typeof summarize>> = Object.create(null);
  const byTask: Record<string, ReturnType<typeof summarize>> = Object.create(null);
  for (const language of new Set(scores.map(item => item.language))) byLanguage[language] = summarize(scores.filter(item => item.language === language));
  for (const variant of new Set(scores.map(item => item.variant))) byVariant[variant] = summarize(scores.filter(item => item.variant === variant));
  for (const task of new Set(scores.map(item => item.task))) byTask[task] = summarize(scores.filter(item => item.task === task));
  const questionWithEvidenceCount = scores.length;
  const questionCount = records.reduce((sum, record) => sum + record.questions.length, 0);
  const recall = (k: number) => questionWithEvidenceCount
    ? scores.reduce((sum, item) => sum + item.recallAt(k), 0) / questionWithEvidenceCount : 0;
  return Object.freeze({
    split, questionCount, questionWithEvidenceCount, questionWithoutEvidenceCount,
    answerabilityCounts: Object.freeze({ ...answerabilityCounts }), evidenceCount,
    recallAt1: recall(1), recallAt3: recall(3), recallAt5: recall(5),
    meanReciprocalRank: questionWithEvidenceCount
      ? scores.reduce((sum, item) => sum + item.reciprocalRank, 0) / questionWithEvidenceCount : 0,
    byLanguage: Object.freeze(byLanguage), byVariant: Object.freeze(byVariant), byTask: Object.freeze(byTask),
    byInterpretation: Object.freeze({
      explicit: Object.freeze({ evidenceCount: interpretationTotals.explicit,
        recallAt5: interpretationTotals.explicit ? interpretationHits.explicit / interpretationTotals.explicit : 0 }),
      inferred: Object.freeze({ evidenceCount: interpretationTotals.inferred,
        recallAt5: interpretationTotals.inferred ? interpretationHits.inferred / interpretationTotals.inferred : 0 })
    }),
    limitation: "lexical-baseline-not-semantic-understanding"
  });
}
