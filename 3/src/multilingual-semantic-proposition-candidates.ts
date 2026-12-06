import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { MultilingualSentenceSegmentationReport } from "./multilingual-sentence-units.js";
import type { VerbalFormScanReport, VerbalFormCandidate } from "./multilingual-verbal-form-candidates.js";

export const MULTILINGUAL_SEMANTIC_PROPOSITION_CANDIDATES_VERSION = "0.1.0" as const;

/**
 * An evidence-grounded proposition hypothesis from raw document text.
 * It deliberately separates predicate detection from syntactic/semantic role
 * assignment: left/right context is evidence, not a claimed subject/object.
 */
export interface SemanticPropositionHypothesis {
  readonly propositionId: string;
  readonly sentenceIndex: number;
  readonly sentenceEvidence: TextEvidence;
  readonly predicateEvidence: TextEvidence;
  readonly predicateClass: VerbalFormCandidate["formClass"];
  readonly predicateLexeme: string;
  readonly leftContextEvidence: TextEvidence | null;
  readonly rightContextEvidence: TextEvidence | null;
  readonly syntacticRoleStatus: "unresolved";
  readonly semanticRoleStatus: "unresolved";
  readonly eventStatus: "not-confirmed";
}

export interface MultilingualSemanticPropositionCandidateReport {
  readonly version: typeof MULTILINGUAL_SEMANTIC_PROPOSITION_CANDIDATES_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: DocumentSnapshot["language"];
  readonly propositions: readonly SemanticPropositionHypothesis[];
  readonly counts: Readonly<{ sentences: number; predicateHypotheses: number; sentencesWithMultiplePredicates: number }>;
  readonly limitations: readonly string[];
}

function evidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({
    projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    start, end, excerpt: snapshot.text.slice(start, end)
  });
}

/**
 * First semantic-kernel layer: turns verb-form evidence found in unannotated
 * text into sentence-bounded proposition hypotheses. It does not claim that
 * a lexical form is functioning as a predicate in context.
 */
export function proposeMultilingualSemanticPropositions(input: {
  readonly snapshot: DocumentSnapshot;
  readonly sentenceUnits: MultilingualSentenceSegmentationReport;
  readonly verbalForms: VerbalFormScanReport;
}): MultilingualSemanticPropositionCandidateReport {
  const { snapshot, sentenceUnits, verbalForms } = input ?? {};
  if (!snapshot || !sentenceUnits || !verbalForms) {
    throw new TypeError("Snapshot, segmentación y candidatos verbales son obligatorios.");
  }
  const belongs = (value: { projectId: string; documentId: string; revision: number }) =>
    value.projectId === snapshot.projectId && value.documentId === snapshot.documentId && value.revision === snapshot.revision;
  if (!belongs(sentenceUnits) || !belongs(verbalForms) ||
      sentenceUnits.language !== snapshot.language || verbalForms.language !== snapshot.language) {
    throw new RangeError("Los informes deben pertenecer al mismo snapshot e idioma.");
  }
  const propositions: SemanticPropositionHypothesis[] = [];
  const sentenceCounts = new Map<number, number>();
  let cursor = 0;
  for (let sentenceIndex = 0; sentenceIndex < sentenceUnits.units.length; sentenceIndex += 1) {
    const sentence = sentenceUnits.units[sentenceIndex]!;
    const start = sentence.evidence.start, end = sentence.evidence.end;
    while (cursor < verbalForms.candidates.length &&
      verbalForms.candidates[cursor]!.evidence.end <= start) cursor += 1;
    const inSentence: VerbalFormCandidate[] = [];
    for (let i = cursor; i < verbalForms.candidates.length; i += 1) {
      const candidate = verbalForms.candidates[i]!;
      if (candidate.evidence.start >= end) break;
      if (candidate.evidence.start >= start && candidate.evidence.end <= end) inSentence.push(candidate);
    }
    sentenceCounts.set(sentenceIndex, inSentence.length);
    for (let predicateIndex = 0; predicateIndex < inSentence.length; predicateIndex += 1) {
      const candidate = inSentence[predicateIndex]!;
      const leftEnd = candidate.evidence.start;
      const rightStart = candidate.evidence.end;
      propositions.push(Object.freeze({
        propositionId: "prop:" + snapshot.documentId + ":" + snapshot.revision + ":" + candidate.evidence.start + ":" + candidate.evidence.end,
        sentenceIndex,
        sentenceEvidence: evidence(snapshot, start, end),
        predicateEvidence: Object.freeze({ ...candidate.evidence }),
        predicateClass: candidate.formClass,
        predicateLexeme: candidate.lexeme,
        leftContextEvidence: leftEnd > start ? evidence(snapshot, start, leftEnd) : null,
        rightContextEvidence: rightStart < end ? evidence(snapshot, rightStart, end) : null,
        syntacticRoleStatus: "unresolved",
        semanticRoleStatus: "unresolved",
        eventStatus: "not-confirmed"
      }));
    }
  }
  return Object.freeze({
    version: MULTILINGUAL_SEMANTIC_PROPOSITION_CANDIDATES_VERSION,
    projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    language: snapshot.language,
    propositions: Object.freeze(propositions),
    counts: Object.freeze({
      sentences: sentenceUnits.units.length,
      predicateHypotheses: propositions.length,
      sentencesWithMultiplePredicates: [...sentenceCounts.values()].filter(count => count > 1).length
    }),
    limitations: Object.freeze([
      "Los predicados son hipótesis derivadas de inventarios de formas verbales; homografía y función contextual pueden producir falsos positivos.",
      "Los contextos izquierdo y derecho conservan evidencia literal; no se etiquetan como sujeto, objeto, agente, paciente ni complemento.",
      "Una hipótesis proposicional no confirma un acontecimiento, estado, hecho, intención, verdad ni relación causal.",
      "La cobertura léxica es desigual entre idiomas y no demuestra comprensión validada de las 30 lenguas o 97 variantes."
    ])
  });
}
