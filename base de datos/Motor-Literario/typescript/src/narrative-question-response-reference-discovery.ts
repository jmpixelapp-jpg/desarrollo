/**
 * Descubre referencias textuales explícitas a preguntas y solicitudes.
 *
 * Genera propuestas revisables, nunca asociaciones confirmadas. No usa cercanía,
 * orden ni similitud semántica para elegir un candidato de destino.
 */
import type { TextEvidence } from "./narrative-knowledge";
import type { NarrativeQuestionResponseCandidate } from "./narrative-question-response-discovery";
import type {
  NarrativeDialogueRelationKind,
  NarrativeDialogueAssociationProposal
} from "./narrative-question-response-association";

export interface NarrativeQuestionResponseReferenceInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly candidates: readonly NarrativeQuestionResponseCandidate[];
  readonly baseOffset?: number;
  readonly maxReferences?: number;
}

export interface NarrativeQuestionResponseReferenceCandidate {
  readonly id: string;
  readonly targetKind: "question" | "request";
  readonly relationKind: NarrativeDialogueRelationKind;
  readonly trigger: string;
  readonly evidence: TextEvidence;
  readonly responseCandidateId?: string;
  readonly targetCandidateIds: readonly string[];
  readonly status: "proposal-ready" | "ambiguous-target" | "unresolved-target" | "missing-response-candidate";
  readonly confidence: "medium" | "low";
  readonly reviewStatus: "candidate";
  readonly proposal?: NarrativeDialogueAssociationProposal;
}

export interface NarrativeQuestionResponseReferenceResult {
  readonly references: readonly NarrativeQuestionResponseReferenceCandidate[];
  readonly status: "complete" | "limit-reached";
  readonly scannedSegments: number;
}

export const MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_CANDIDATES = 5_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES = 1_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_SEGMENTS = 30_000;

interface Pattern {
  readonly targetKind: "question" | "request";
  readonly relationKind: NarrativeDialogueRelationKind;
  readonly expression: RegExp;
  readonly confidence: "medium" | "low";
}

const PATTERNS: readonly Pattern[] = [
  { targetKind: "question", relationKind: "answers-question", expression: /\b(?:en\s+respuesta\s+a\s+(?:tu|su|la|esa)\s+pregunta|respecto\s+a\s+lo\s+que\s+me\s+preguntaste|sobre\s+tu\s+pregunta|acerca\s+de\s+la\s+pregunta|como\s+me\s+preguntaste|regarding\s+your\s+question|in\s+answer\s+to\s+(?:your|the)\s+question|as\s+you\s+asked|em\s+resposta\s+à\s+(?:sua|tua|pergunta)|sobre\s+a\s+sua\s+pergunta|como\s+você\s+perguntou)\b/iu, confidence: "medium" },
  { targetKind: "question", relationKind: "clarifies-question", expression: /\b(?:para\s+aclarar\s+tu\s+pregunta|aclarando\s+lo\s+que\s+preguntaste|para\s+responder\s+mejor\s+a\s+tu\s+pregunta|to\s+clarify\s+your\s+question|to\s+answer\s+your\s+question\s+more\s+clearly|para\s+esclarecer\s+sua\s+pergunta)\b/iu, confidence: "medium" },
  { targetKind: "request", relationKind: "responds-to-request", expression: /\b(?:en\s+respuesta\s+a\s+(?:tu|su|la|esa)\s+petici[oó]n|respecto\s+a\s+lo\s+que\s+me\s+pediste|sobre\s+tu\s+pedido|como\s+me\s+solicitaste|por\s+lo\s+que\s+me\s+pediste|in\s+response\s+to\s+(?:your|the)\s+request|as\s+you\s+requested|regarding\s+your\s+request|em\s+resposta\s+ao\s+seu\s+pedido|como\s+você\s+solicitou)\b/iu, confidence: "medium" },
  { targetKind: "request", relationKind: "refuses-request", expression: /\b(?:no\s+puedo\s+acceder\s+a\s+tu\s+petici[oó]n|rechazo\s+tu\s+solicitud|no\s+cumplir[eé]\s+lo\s+que\s+me\s+pediste|cannot\s+comply\s+with\s+your\s+request|must\s+decline\s+your\s+request|n[aã]o\s+posso\s+atender\s+ao\s+seu\s+pedido)\b/iu, confidence: "medium" }
];

function segments(text: string): { start: number; end: number; text: string }[] {
  const output: { start: number; end: number; text: string }[] = [];
  const lines = /[^\n]+/gu;
  for (const line of text.matchAll(lines)) {
    const sentence = /[^.!?]+(?:[.!?]+|$)/gu;
    for (const part of line[0].matchAll(sentence)) {
      const raw = part[0];
      const left = raw.search(/\S/u);
      const end = raw.trimEnd().length;
      if (left >= 0 && end > left) output.push({
        start: line.index! + part.index! + left,
        end: line.index! + part.index! + end,
        text: raw.slice(left, end)
      });
    }
  }
  return output;
}

function validate(input: NarrativeQuestionResponseReferenceInput): void {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_TEXT_UNITS ||
      !Array.isArray(input.candidates) || input.candidates.length > MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_CANDIDATES ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
        input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length)) ||
      !Number.isSafeInteger(input.maxReferences ?? MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES) ||
      (input.maxReferences ?? MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES) < 1 ||
      (input.maxReferences ?? MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES) > MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES) {
    throw new Error("Contexto inválido para descubrir referencias a preguntas y solicitudes.");
  }
  const ids = new Set<string>();
  const base = input.baseOffset ?? 0;
  for (const candidate of input.candidates) {
    if (!candidate || !candidate.id || ids.has(candidate.id) ||
        candidate.projectId !== input.projectId || candidate.documentId !== input.documentId ||
        candidate.revision !== input.revision) {
      throw new Error("Candidato duplicado o ajeno al proyecto, documento o revisión.");
    }
    ids.add(candidate.id);
    for (const evidence of [candidate.evidence, candidate.triggerEvidence]) {
      const start = evidence.start - base;
      const end = evidence.end - base;
      if (evidence.status === "stale" || evidence.documentId !== input.documentId ||
          evidence.revision !== input.revision || !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(end) || start < 0 || end < start || end > input.text.length ||
          input.text.slice(start, end) !== evidence.excerpt || !evidence.excerpt.length) {
        throw new Error("La evidencia de un candidato no coincide con el texto fuente vigente.");
      }
    }
  }
}

export function discoverNarrativeQuestionResponseReferences(
  input: NarrativeQuestionResponseReferenceInput
): NarrativeQuestionResponseReferenceResult {
  validate(input);
  const base = input.baseOffset ?? 0;
  const max = input.maxReferences ?? MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES;
  const allSegments = segments(input.text);
  const scanned = allSegments.slice(0, MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_SEGMENTS);
  const references: NarrativeQuestionResponseReferenceCandidate[] = [];
  const responseCandidates = input.candidates.filter(item => item.kind === "response");
  const targets = input.candidates.filter(item => item.kind === "question" || item.kind === "request");

  for (const segment of scanned) {
    for (const pattern of PATTERNS) {
      pattern.expression.lastIndex = 0;
      const match = pattern.expression.exec(segment.text);
      if (!match) continue;
      if (references.length >= max) break;
      const compatibleTargets = targets.filter(item => item.kind === pattern.targetKind);
      const matchingResponses = responseCandidates.filter(item =>
        item.evidence.start >= base + segment.start && item.evidence.start < base + segment.end);
      const response = matchingResponses.length === 1 ? matchingResponses[0] : undefined;
      const start = base + segment.start + match.index;
      const end = start + match[0].length;
      const evidence: TextEvidence = {
        documentId: input.documentId, revision: input.revision,
        start, end, excerpt: match[0]
      };
      const status = !response ? "missing-response-candidate" as const :
        compatibleTargets.length === 0 ? "unresolved-target" as const :
        compatibleTargets.length > 1 ? "ambiguous-target" as const : "proposal-ready" as const;
      const id = `question-response-reference:${input.documentId}:${start}:${pattern.relationKind}`;
      const proposal = status === "proposal-ready" ? {
        id, questionOrRequestCandidateIds: [compatibleTargets[0]!.id],
        responseCandidateId: response!.id, relationKind: pattern.relationKind,
        provenance: "text-explicit-reference" as const, evidence
      } : undefined;
      references.push({
        id, targetKind: pattern.targetKind, relationKind: pattern.relationKind,
        trigger: match[0], evidence, ...(response ? { responseCandidateId: response.id } : {}),
        targetCandidateIds: compatibleTargets.map(item => item.id),
        status, confidence: pattern.confidence, reviewStatus: "candidate",
        ...(proposal ? { proposal } : {})
      });
    }
    if (references.length >= max) break;
  }
  return {
    references,
    status: allSegments.length > MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCE_SEGMENTS ||
      references.length >= max && allSegments.length > scanned.length ? "limit-reached" : "complete",
    scannedSegments: scanned.length
  };
}
