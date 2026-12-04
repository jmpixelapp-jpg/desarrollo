import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { segmentMultilingualSentenceUnits } from "./multilingual-sentence-units.js";

export const MULTILINGUAL_LEXICAL_RELATION_CANDIDATE_ANALYSIS_VERSION = "0.1.0" as const;
export const MAX_LEXICAL_RELATION_DRAFTS = 1_000;
export const MAX_LEXICAL_RELATION_MATCHES = 50_000;

type Language = Exclude<EngineLanguage, "und">;
export type LexicalSemanticRelation =
  | "contextual-near-synonymy"
  | "gradable-antonymy"
  | "converse-relation";

export interface LexicalRelationExpressionEvidence {
  readonly role: string;
  readonly surfaceForm: string;
  readonly evidence: readonly TextEvidence[];
  readonly sentenceContexts: readonly TextEvidence[];
  readonly occurrenceStatus: "single-occurrence" | "multiple-occurrences";
}

export interface LexicalSemanticRelationCandidate {
  readonly candidateId: string;
  readonly sourceEntryId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly relation: LexicalSemanticRelation;
  readonly conceptId: string | null;
  readonly semanticFrame: string | null;
  readonly expressions: readonly LexicalRelationExpressionEvidence[];
  readonly nuanceNote: string | null;
  readonly interpretationNote: string | null;
  readonly occurrenceAmbiguity: boolean;
  readonly status: "relation-candidate-needs-contextual-review";
  readonly reviewStatus: "awaiting-two-independent-competent-native-reviews";
}

export interface LexicalRelationHumanReviewTask {
  readonly taskId: string;
  readonly responseId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly relation: LexicalSemanticRelation;
  readonly evidence: readonly TextEvidence[];
  readonly requiredReviewers: 2;
  readonly requiresDistinctReviewers: true;
  readonly requiresAdjudicatorOnDisagreement: true;
  readonly requiredQualityDimensions: readonly (
    "grammar" | "lexicalFit" | "naturalness" | "pragmatics" | "regionalFit"
  )[];
  readonly status: "awaiting-two-independent-competent-native-reviews";
  readonly goldStatus: "not-gold";
  readonly admittedToProduct: false;
}

export interface MultilingualLexicalRelationCandidateAnalysisReport {
  readonly version: typeof MULTILINGUAL_LEXICAL_RELATION_CANDIDATE_ANALYSIS_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly productionEligible: false;
  readonly sourceProvenance: "project-authored-original-drafts-pending-review";
  readonly candidates: readonly LexicalSemanticRelationCandidate[];
  readonly humanReviewQueue: readonly LexicalRelationHumanReviewTask[];
  readonly counts: Readonly<{
    suppliedDrafts: number;
    nearSynonymDrafts: number;
    antonymyDrafts: number;
    matchedRelationCandidates: number;
    missingPairExpressions: number;
    ambiguousOccurrenceCandidates: number;
    humanReviewTasks: number;
  }>;
  readonly limitations: readonly string[];
}

interface RecordValue {
  readonly [key: string]: unknown;
}

interface Match {
  readonly start: number;
  readonly end: number;
}

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

const UNSEGMENTED_LANGUAGES = new Set<Language>(["zh", "ja", "th"]);
const ATTACHED_MORPHEME_LANGUAGES = new Set<Language>([
  "ar", "bn", "fa", "hi", "id", "ko", "ta", "tr", "ur"
]);
const WORD_CHARACTER = /[\p{L}\p{M}\p{N}]/u;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
}

function makeEvidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end,
    excerpt: snapshot.text.slice(start, end)
  });
}

function validateSpan(text: string, value: unknown, label: string): void {
  if (!isRecord(value) ||
      !Number.isSafeInteger(value.startUtf16) ||
      !Number.isSafeInteger(value.endUtf16) ||
      (value.startUtf16 as number) < 0 ||
      (value.endUtf16 as number) <= (value.startUtf16 as number) ||
      (value.endUtf16 as number) > text.length ||
      typeof value.text !== "string" ||
      (value.endUtf16 as number) - (value.startUtf16 as number) !== value.text.length ||
      text.slice(value.startUtf16 as number, value.endUtf16 as number) !== value.text) {
    throw new RangeError("El span " + label + " no coincide con el texto de referencia UTF-16.");
  }
}

function validateDraft(row: unknown, snapshot: DocumentSnapshot, seen: Set<string>): asserts row is RecordValue {
  if (!isRecord(row) ||
      !nonEmpty(row.entryId) ||
      seen.has(row.entryId) ||
      row.schemaVersion !== "0.1.0" ||
      row.languageCode !== snapshot.language ||
      row.languageTag !== snapshot.language ||
      row.variantTag !== snapshot.language ||
      row.family !== "lexical-semantics" ||
      row.annotationStatus !== "candidate" ||
      row.sourcePolicy !== "no-third-party-dataset-used" ||
      row.packageIntegration !== false ||
      !isRecord(row.authorship) ||
      row.authorship.status !== "assistant-authored-original-draft" ||
      row.authorship.writtenSpecificallyFor !== "Motor Literario" ||
      row.authorship.translatedFrom !== null ||
      row.authorship.externalTextCopied !== false ||
      !isRecord(row.review) ||
      row.review.nativeSpeakerStatus !== "pending" ||
      row.review.goldStatus !== "not-gold") {
    throw new TypeError("Borrador de relación léxica inválido, de otro idioma o no elegible para producción.");
  }
  seen.add(row.entryId);
}

function findMatches(snapshot: DocumentSnapshot, phrase: string): readonly Match[] {
  if (!phrase) return Object.freeze([]);
  const language = snapshot.language as Language;
  const expression = new RegExp(escapeRegExp(phrase.normalize("NFC")), "giu");
  const matches: Match[] = [];
  let match: RegExpExecArray | null;
  while ((match = expression.exec(snapshot.text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? Array.from(snapshot.text.slice(0, start)).at(-1) : undefined;
    const after = end < snapshot.text.length ? Array.from(snapshot.text.slice(end))[0] : undefined;
    const boundary = !(before && WORD_CHARACTER.test(before)) && !(after && WORD_CHARACTER.test(after));
    if (boundary || UNSEGMENTED_LANGUAGES.has(language) || ATTACHED_MORPHEME_LANGUAGES.has(language)) {
      matches.push(Object.freeze({ start, end }));
      if (matches.length > MAX_LEXICAL_RELATION_MATCHES) {
        throw new RangeError("El análisis supera el máximo de 50.000 coincidencias de relación.");
      }
    }
    if (match[0].length === 0) expression.lastIndex++;
  }
  return Object.freeze(matches);
}

function contextFor(
  units: ReturnType<typeof segmentMultilingualSentenceUnits>["units"],
  match: Match,
  snapshot: DocumentSnapshot
): TextEvidence {
  return units.find(unit => unit.evidence.start <= match.start && unit.evidence.end >= match.end)?.evidence ??
    makeEvidence(snapshot, match.start, match.end);
}

function reviewTask(
  candidate: LexicalSemanticRelationCandidate,
  evidence: readonly TextEvidence[]
): LexicalRelationHumanReviewTask {
  return Object.freeze({
    taskId: "native-review:" + candidate.candidateId,
    responseId: candidate.candidateId,
    language: candidate.language,
    variantTag: candidate.variantTag,
    relation: candidate.relation,
    evidence,
    requiredReviewers: 2,
    requiresDistinctReviewers: true,
    requiresAdjudicatorOnDisagreement: true,
    requiredQualityDimensions: Object.freeze([
      "grammar", "lexicalFit", "naturalness", "pragmatics", "regionalFit"
    ] as const),
    status: "awaiting-two-independent-competent-native-reviews",
    goldStatus: "not-gold",
    admittedToProduct: false
  });
}

/**
 * Detects documented lexical relations in a target document. It requires both
 * members of a pair to be present, preserves their separate contexts and does
 * not turn a project-authored relation label into confirmed semantic truth.
 */
export function analyzeMultilingualLexicalRelationCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly drafts: readonly unknown[];
}): MultilingualLexicalRelationCandidateAnalysisReport {
  const snapshot = input?.snapshot;
  if (!snapshot || typeof snapshot.text !== "string" ||
      !nonEmpty(snapshot.projectId) || !nonEmpty(snapshot.documentId) ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.language !== "string" || snapshot.language === "und") {
    throw new TypeError("Se requiere un snapshot documental de uno de los 30 idiomas.");
  }
  if (snapshot.text.length > 2_000_000) throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  if (!Array.isArray(input.drafts) || input.drafts.length === 0 || input.drafts.length > MAX_LEXICAL_RELATION_DRAFTS) {
    throw new RangeError("Se requieren entre 1 y 1.000 borradores de relaciones léxicas.");
  }

  const units = segmentMultilingualSentenceUnits(snapshot).units;
  const seen = new Set<string>();
  const candidates: LexicalSemanticRelationCandidate[] = [];
  const tasks: LexicalRelationHumanReviewTask[] = [];
  let nearSynonymDrafts = 0;
  let antonymyDrafts = 0;
  let missingPairExpressions = 0;

  for (const draft of input.drafts) {
    validateDraft(draft, snapshot, seen);
    const row = draft;
    let relation: LexicalSemanticRelation;
    let expressionInputs: Array<{ role: string; surfaceForm: string; referenceSpans: readonly unknown[] }>;
    if (row.sampleKind === "contextual-near-synonym-pair" &&
        row.relationType === "contextual-near-synonymy" &&
        Array.isArray(row.pairExpressions) && row.pairExpressions.length === 2 &&
        Array.isArray(row.exampleVariants) && row.exampleVariants.length === 2) {
      relation = "contextual-near-synonymy";
      nearSynonymDrafts++;
      expressionInputs = row.exampleVariants.map((variant, index) => {
        if (!isRecord(variant) || !nonEmpty(variant.surfaceForm) || !isRecord(variant.surfaceSpan) ||
            !isRecord(variant.sentenceSpan) || typeof variant.sentence !== "string") {
          throw new TypeError("La pareja de sinonimia contextual contiene una variante inválida.");
        }
        validateSpan(variant.sentence, variant.sentenceSpan, "sentenceSpan");
        validateSpan(variant.sentence, variant.surfaceSpan, "surfaceSpan");
        if (variant.surfaceSpan.text !== variant.surfaceForm) {
          throw new RangeError("La expresión de sinonimia no coincide con su forma superficial.");
        }
        return {
          role: (Array.isArray(row.expressionRoles) ? row.expressionRoles[index] : undefined) ??
            variant.variantId ?? (index === 0 ? "near-synonym-a" : "near-synonym-b"),
          surfaceForm: variant.surfaceForm,
          referenceSpans: [variant.surfaceSpan]
        };
      });
    } else if ((row.sampleKind === "gradable-antonym-pair" || row.sampleKind === "converse-predicate-pair") &&
        Array.isArray(row.relationExpressions) && row.relationExpressions.length === 2 &&
        Array.isArray(row.expressionSpans) && row.expressionSpans.length === 2 &&
        typeof row.sentence === "string" && isRecord(row.sentenceSpan)) {
      relation = row.sampleKind === "gradable-antonym-pair" ? "gradable-antonymy" : "converse-relation";
      antonymyDrafts++;
      validateSpan(row.sentence, row.sentenceSpan, "sentenceSpan");
      const relationExpressions = row.relationExpressions as readonly unknown[];
      const expressionSpans = row.expressionSpans as readonly unknown[];
      expressionInputs = relationExpressions.map((surfaceForm: unknown, index: number) => {
        const expressionSpan = expressionSpans[index];
        if (!nonEmpty(surfaceForm) || !isRecord(expressionSpan)) {
          throw new TypeError("La pareja de antonimia o conversión contiene una expresión inválida.");
        }
        validateSpan(row.sentence as string, expressionSpan, "expressionSpan-" + index);
        if (expressionSpan.text !== surfaceForm) {
          throw new RangeError("La expresión semántica no coincide con su span.");
        }
        return {
          role: index === 0 ? "relation-member-a" : "relation-member-b",
          surfaceForm,
          referenceSpans: [expressionSpan]
        };
      });
    } else {
      throw new TypeError("Tipo de relación léxica no reconocido.");
    }

    const expressions: LexicalRelationExpressionEvidence[] = expressionInputs.map(item => {
      const matches = findMatches(snapshot, item.surfaceForm);
      return Object.freeze({
        role: String(item.role),
        surfaceForm: item.surfaceForm,
        evidence: Object.freeze(matches.map(match => makeEvidence(snapshot, match.start, match.end))),
        sentenceContexts: Object.freeze(matches.map(match => contextFor(units, match, snapshot))),
        occurrenceStatus: matches.length > 1 ? "multiple-occurrences" as const : "single-occurrence" as const
      });
    });
    if (expressions.some(expression => expression.evidence.length === 0)) {
      missingPairExpressions++;
      continue;
    }
    const allEvidence = expressions.flatMap(expression => expression.evidence);
    const candidate = Object.freeze({
      candidateId: "lexical-relation:" + row.entryId + ":" + allEvidence[0]!.start,
      sourceEntryId: row.entryId as string,
      language: snapshot.language as Language,
      variantTag: row.variantTag as string,
      relation,
      conceptId: nonEmpty(row.conceptId) ? row.conceptId : null,
      semanticFrame: nonEmpty(row.semanticFrame) ? row.semanticFrame : null,
      expressions: Object.freeze(expressions),
      nuanceNote: nonEmpty(row.nuanceNoteEs) ? row.nuanceNoteEs : null,
      interpretationNote: nonEmpty(row.interpretationNoteEs) ? row.interpretationNoteEs : null,
      occurrenceAmbiguity: expressions.some(expression => expression.occurrenceStatus === "multiple-occurrences"),
      status: "relation-candidate-needs-contextual-review" as const,
      reviewStatus: "awaiting-two-independent-competent-native-reviews" as const
    });
    candidates.push(candidate);
    tasks.push(reviewTask(candidate, allEvidence));
  }

  return Object.freeze({
    version: MULTILINGUAL_LEXICAL_RELATION_CANDIDATE_ANALYSIS_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language as Language,
    productionEligible: false,
    sourceProvenance: "project-authored-original-drafts-pending-review",
    candidates: Object.freeze(candidates),
    humanReviewQueue: Object.freeze(tasks),
    counts: Object.freeze({
      suppliedDrafts: input.drafts.length,
      nearSynonymDrafts,
      antonymyDrafts,
      matchedRelationCandidates: candidates.length,
      missingPairExpressions,
      ambiguousOccurrenceCandidates: candidates.filter(item => item.occurrenceAmbiguity).length,
      humanReviewTasks: tasks.length
    }),
    limitations: Object.freeze([
      "Las relaciones proceden de borradores propios no revisados y solo se emiten si ambos miembros léxicos aparecen en el documento.",
      "La sinonimia es aproximada y contextual; nunca se declara equivalencia absoluta ni intercambiabilidad universal.",
      "La antonimia graduable no significa contradicción lógica; los conversos expresan perspectivas relacionales distintas.",
      "La presencia de dos formas no demuestra que se refieran al mismo concepto, participante o marco en el documento; se conserva como candidato.",
      "La búsqueda de formas es superficial; la flexión productiva, derivación y segmentación morfológica plena siguen pendientes.",
      "Las coincidencias repetidas se marcan como ambiguas por ocurrencia y requieren enlace contextual adicional.",
      "Cada relación requiere dos revisiones independientes competentes y adjudicación en caso de desacuerdo; no se admite automáticamente al producto."
    ])
  });
}
