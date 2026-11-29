/**
 * Descubrimiento de preguntas narrativas e intervenciones de respuesta.
 *
 * Extrae señales textuales revisables; no empareja preguntas y respuestas por
 * proximidad ni por tema. Una pregunta sin asociación explícita permanece
 * abierta para revisión y nunca se declara automáticamente sin respuesta.
 */
import type { TextEvidence } from "./narrative-knowledge";

export type NarrativeQuestionKind = "direct" | "indirect" | "rhetorical-candidate" | "self-question-candidate";
export type NarrativeResponseKind =
  | "direct-answer-candidate"
  | "partial-answer-candidate"
  | "evasive-response-candidate"
  | "negative-response-candidate"
  | "clarification-candidate"
  | "non-answer-candidate"
  | "unspecified-response";

export interface NarrativeQuestionResponseCandidate {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly kind: "question" | "request" | "response";
  readonly questionKind?: NarrativeQuestionKind;
  readonly requestKind?: "request-candidate" | "directive-candidate";
  readonly responseKind?: NarrativeResponseKind;
  readonly trigger: string;
  readonly evidence: TextEvidence;
  readonly triggerEvidence: TextEvidence;
  readonly epistemicFrame: "narrator-reported" | "direct-dialogue-or-quote" | "uncertain";
  readonly associationStatus: "not-assessed";
  readonly confidence: "medium" | "low";
  readonly reviewStatus: "candidate";
}

export interface NarrativeQuestionResponseDiscoveryInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly baseOffset?: number;
  readonly maxCandidates?: number;
}

export interface NarrativeQuestionResponseDiscoveryResult {
  readonly candidates: readonly NarrativeQuestionResponseCandidate[];
  readonly status: "complete" | "limit-reached";
  readonly scannedSegments: number;
}

export const MAX_NARRATIVE_QUESTION_RESPONSE_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_SEGMENTS = 30_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_CANDIDATES = 1_000;

interface Segment { start: number; end: number; text: string }
interface Signal {
  kind: "question" | "request" | "response";
  subtype: NarrativeQuestionKind | NarrativeResponseKind | "request-candidate" | "directive-candidate";
  expression: RegExp;
  confidence: "medium" | "low";
}

const INDIRECT_QUESTION = /\b(?:pregunt[oó]|pregunta|preguntaba|quiso\s+saber|quer[ií]a\s+saber|se\s+pregunt[oó]|wondered|asked|quis\s+saber|perguntou|perguntava)\s+(?:si|que|qu[eé]|qui[eé]n|d[oó]nde|cu[aá]ndo|c[oó]mo|por\s+qu[eé]|whether|if|what|who|where|when|how)\b/iu;
const SIGNALS: readonly Signal[] = [
  { kind: "question", subtype: "indirect", expression: INDIRECT_QUESTION, confidence: "medium" },
  { kind: "question", subtype: "rhetorical-candidate", expression: /\b(?:¿?acaso|¿?qui[eé]n\s+(?:podr[ií]a|puede)\s+decir|what\s+else\s+could|who\s+could\s+possibly)\b/iu, confidence: "low" },
  { kind: "question", subtype: "self-question-candidate", expression: /\b(?:se\s+pregunt[oó]|me\s+pregunt[eé]|se\s+preguntaba|I\s+wondered|perguntou-se)\b/iu, confidence: "low" },
  { kind: "request", subtype: "request-candidate", expression: /\b(?:pid[ií]o|pidi[oó]|solicit[oó]|rog[oó]|suplic[oó]|asked\s+(?:him|her|them|me|us)\s+to|requested\s+that|pediu|solicitou|rogou)\b/iu, confidence: "medium" },
  { kind: "request", subtype: "directive-candidate", expression: /\b(?:orden[oó]|mand[oó]|exigi[oó]|instruy[oó]|ordered|commanded|instructed|mandou|ordenou|exigiu)\b/iu, confidence: "medium" },
  { kind: "response", subtype: "negative-response-candidate", expression: /\b(?:neg[oó]|lo\s+neg[oó]|se\s+neg[oó]\s+a|no\s+es\s+cierto|de\s+ning[uú]n\s+modo|denied|refused|not\s+at\s+all|negou|recusou|de\s+modo\s+algum)\b/iu, confidence: "medium" },
  { kind: "response", subtype: "clarification-candidate", expression: /\b(?:quiero\s+decir|es\s+decir|me\s+explico|para\s+ser\s+preciso|what\s+I\s+mean|to\s+clarify|quer\s+dizer|ou\s+seja)\b/iu, confidence: "medium" },
  { kind: "response", subtype: "evasive-response-candidate", expression: /\b(?:no\s+respondi[oó]|evadi[oó]\s+la\s+pregunta|cambi[oó]\s+de\s+tema|guard[oó]\s+silencio|no\s+quiso\s+contestar|avoided\s+the\s+question|changed\s+the\s+subject|ficou\s+em\s+sil[eê]ncio)\b/iu, confidence: "medium" },
  { kind: "response", subtype: "partial-answer-candidate", expression: /\b(?:en\s+parte|solo\s+pudo\s+responder|respondi[oó]\s+parcialmente|a\s+medias|partly\s+answered|partially\s+answered|em\s+parte|respondeu\s+parcialmente)\b/iu, confidence: "medium" },
  { kind: "response", subtype: "non-answer-candidate", expression: /\b(?:no\s+dijo\s+nada|no\s+contest[oó]|permaneci[oó]\s+callad[oa]|no\s+hubo\s+respuesta|remained\s+silent|said\s+nothing|n[aã]o\s+respondeu)\b/iu, confidence: "medium" },
  { kind: "response", subtype: "direct-answer-candidate", expression: /\b(?:respondi(?:ó|eron|a|an)|contest(?:ó|aron|aba|aban|a|an)|replic(?:ó|aron|aba|aban|a|an)|contestou|respondeu|responderam|answered|replied|responded)\b/iu, confidence: "medium" }
];

function splitSegments(text: string): Segment[] {
  const result: Segment[] = [];
  const linePattern = /[^\n]+/gu;
  for (const line of text.matchAll(linePattern)) {
    const lineText = line[0];
    // Preserve interrogative punctuation in each sentence; semicolons remain internal.
    const boundary = /[^.!?]+(?:[.!?]+|$)/gu;
    for (const part of lineText.matchAll(boundary)) {
      const raw = part[0];
      const left = raw.search(/\S/u);
      const right = raw.trimEnd().length;
      if (left < 0 || right <= left) continue;
      result.push({ start: line.index! + part.index! + left, end: line.index! + part.index! + right, text: raw.slice(left, right) });
    }
  }
  return result;
}

function validate(input: NarrativeQuestionResponseDiscoveryInput): void {
  const max = input?.maxCandidates ?? MAX_NARRATIVE_QUESTION_RESPONSE_CANDIDATES;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_QUESTION_RESPONSE_TEXT_UNITS ||
      !Number.isSafeInteger(max) || max < 1 || max > MAX_NARRATIVE_QUESTION_RESPONSE_CANDIDATES ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) ||
        input.baseOffset < 0 || input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para descubrir preguntas y respuestas narrativas.");
  }
}

export function discoverNarrativeQuestionsAndResponses(
  input: NarrativeQuestionResponseDiscoveryInput
): NarrativeQuestionResponseDiscoveryResult {
  validate(input);
  const base = input.baseOffset ?? 0;
  const max = input.maxCandidates ?? MAX_NARRATIVE_QUESTION_RESPONSE_CANDIDATES;
  const segments = splitSegments(input.text);
  const candidates: NarrativeQuestionResponseCandidate[] = [];
  let status: "complete" | "limit-reached" = segments.length > MAX_NARRATIVE_QUESTION_RESPONSE_SEGMENTS ? "limit-reached" : "complete";
  const scanned = segments.slice(0, MAX_NARRATIVE_QUESTION_RESPONSE_SEGMENTS);
  for (const segment of scanned) {
    const matches: { signal: Signal; index: number; value: string }[] = [];
    if (/[?？]/u.test(segment.text)) {
      const index = segment.text.search(/[?？]/u);
      matches.push({
        signal: { kind: "question", subtype: "direct", expression: /[?？]/u, confidence: "medium" },
        index, value: segment.text[index]!
      });
    }
    for (const signal of SIGNALS) {
      signal.expression.lastIndex = 0;
      const match = signal.expression.exec(segment.text);
      if (match) matches.push({ signal, index: match.index, value: match[0] });
    }
    // A sentence may contain a question and a reporting verb; preserve both only
    // when their classes differ. Duplicate question labels are collapsed below.
    const unique = new Map<string, typeof matches[number]>();
    for (const match of matches) {
      const key = match.signal.kind + ":" + match.signal.subtype;
      if (!unique.has(key)) unique.set(key, match);
    }
    for (const match of unique.values()) {
      if (candidates.length >= max) { status = "limit-reached"; break; }
      const start = segment.start;
      const end = segment.end;
      const triggerStart = segment.start + match.index;
      const triggerEnd = triggerStart + match.value.length;
      const evidence: TextEvidence = {
        documentId: input.documentId, revision: input.revision,
        start: base + start, end: base + end, excerpt: segment.text
      };
      const triggerEvidence: TextEvidence = {
        documentId: input.documentId, revision: input.revision,
        start: base + triggerStart, end: base + triggerEnd, excerpt: match.value
      };
      const questionKind = match.signal.kind === "question" ? match.signal.subtype as NarrativeQuestionKind : undefined;
      const requestKind = match.signal.kind === "request" ? match.signal.subtype as "request-candidate" | "directive-candidate" : undefined;
      const responseKind = match.signal.kind === "response" ? match.signal.subtype as NarrativeResponseKind : undefined;
      const epistemicFrame = /[«»“”"—]/u.test(segment.text)
        ? "direct-dialogue-or-quote" as const
        : /\b(?:pregunt[oó]|respondi[oó]|contest[oó]|dijo|dijeron|responded|answered|asked)\b/iu.test(segment.text)
          ? "narrator-reported" as const : "uncertain" as const;
      candidates.push({
        id: `question-response:${input.documentId}:${base + start}:${match.signal.kind}:${match.signal.subtype}`,
        projectId: input.projectId, documentId: input.documentId, revision: input.revision,
        kind: match.signal.kind,
        ...(questionKind ? { questionKind } : {}),
        ...(requestKind ? { requestKind } : {}),
        ...(responseKind ? { responseKind } : {}),
        trigger: match.value, evidence, triggerEvidence, epistemicFrame,
        associationStatus: "not-assessed",
        confidence: match.signal.confidence, reviewStatus: "candidate"
      });
    }
    if (status === "limit-reached") break;
  }
  if (segments.length > MAX_NARRATIVE_QUESTION_RESPONSE_SEGMENTS) status = "limit-reached";
  return { candidates, status, scannedSegments: scanned.length };
}
