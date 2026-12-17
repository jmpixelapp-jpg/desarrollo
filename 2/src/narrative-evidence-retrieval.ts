import {
  validateNarrativeSupervisionRecord,
  validateNarrativeSupervisionDataset,
  type NarrativeSupervisionRecord,
  type NarrativeSupervisionQuestion,
  type NarrativeSupervisionEvidence,
  type NarrativeSupervisionSplit
} from "./narrative-supervision.js";

export interface NarrativeEvidenceCandidate {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly score: number;
  readonly rank: number;
}
export interface NarrativeEvidenceRetrievalOptions {
  readonly topK?: number;
  readonly maxCandidatesPerDocument?: number;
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
  readonly questionCount: number;
  readonly questionWithEvidenceCount: number;
  readonly evidenceCount: number;
  readonly recallAt1: number;
  readonly recallAt3: number;
  readonly recallAt5: number;
  readonly meanReciprocalRank: number;
  readonly byLanguage: Readonly<Record<string, { readonly questionCount: number; readonly recallAt5: number; readonly meanReciprocalRank: number }>>;
  readonly byVariant: Readonly<Record<string, { readonly questionCount: number; readonly recallAt5: number; readonly meanReciprocalRank: number }>>;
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
    if (Array.from(token).length > 1 && !stopWords.has(token)) result.push(token);
    else if (/\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/u.test(token)) {
      result.push(...Array.from(token));
    }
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
function sentenceCandidates(record: NarrativeSupervisionRecord, question: NarrativeSupervisionQuestion,
  maxCandidatesPerDocument: number): NarrativeEvidenceCandidate[] {
  const queryTokens = tokens(question.question);
  const queryBigrams = characterBigrams(question.question);
  const candidates: NarrativeEvidenceCandidate[] = [];
  for (const document of record.documents) {
    let count = 0;
    for (const part of segmenter.segment(document.text)) {
      const text = part.segment.trim();
      if (!text) continue;
      const leading = part.segment.length - part.segment.trimStart().length;
      const start = part.index + leading;
      const end = start + text.length;
      candidates.push({
        documentId: document.documentId, revision: document.revision, start, end, text,
        score: scoreCandidate(queryTokens, queryBigrams, text), rank: 0
      });
      count += 1;
      if (count >= maxCandidatesPerDocument) break;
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
  if (!Number.isSafeInteger(topK) || topK < 1 || topK > 100) throw new RangeError("topK debe estar entre 1 y 100.");
  if (!Number.isSafeInteger(maxCandidatesPerDocument) || maxCandidatesPerDocument < 1 || maxCandidatesPerDocument > 100_000) {
    throw new RangeError("maxCandidatesPerDocument debe estar entre 1 y 100000.");
  }
  const ranked = sentenceCandidates(record, question, maxCandidatesPerDocument);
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
  const interpretationTotals = { explicit: 0, inferred: 0 };
  const interpretationHits = { explicit: 0, inferred: 0 };
  let evidenceCount = 0;
  for (const record of records) {
    for (const question of record.questions) {
      if (question.evidence.length === 0) continue;
      const result = retrieveNarrativeEvidence(record, question.id, { topK });
      const evidence = question.evidence;
      evidenceCount += evidence.length;
      for (const item of evidence) interpretationTotals[item.interpretation] += 1;
      const hitsAt = (k: number) => {
        const found = result.candidates.slice(0, k);
        const hits = evidence.filter(item => found.some(candidate => overlaps(candidate, item)));
        for (const hit of hits) interpretationHits[hit.interpretation] += 0;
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
        language: record.language, variant: record.variantTag, evidence,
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
  for (const language of new Set(scores.map(item => item.language))) byLanguage[language] = summarize(scores.filter(item => item.language === language));
  for (const variant of new Set(scores.map(item => item.variant))) byVariant[variant] = summarize(scores.filter(item => item.variant === variant));
  const questionCount = scores.length;
  const recall = (k: number) => questionCount ? scores.reduce((sum, item) => sum + item.recallAt(k), 0) / questionCount : 0;
  return Object.freeze({
    split, questionCount, questionWithEvidenceCount: questionCount, evidenceCount,
    recallAt1: recall(1), recallAt3: recall(3), recallAt5: recall(5),
    meanReciprocalRank: questionCount ? scores.reduce((sum, item) => sum + item.reciprocalRank, 0) / questionCount : 0,
    byLanguage: Object.freeze(byLanguage), byVariant: Object.freeze(byVariant),
    byInterpretation: Object.freeze({
      explicit: Object.freeze({ evidenceCount: interpretationTotals.explicit,
        recallAt5: interpretationTotals.explicit ? interpretationHits.explicit / interpretationTotals.explicit : 0 }),
      inferred: Object.freeze({ evidenceCount: interpretationTotals.inferred,
        recallAt5: interpretationTotals.inferred ? interpretationHits.inferred / interpretationTotals.inferred : 0 })
    }),
    limitation: "lexical-baseline-not-semantic-understanding"
  });
}
