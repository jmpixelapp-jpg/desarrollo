import type { TextEvidence } from "./narrative-knowledge";
import type { NarrativePronounAntecedentAssessment } from "./narrative-pronoun-antecedent-discovery";

export type NarrativeSyntacticFunction =
  | "subject" | "direct-object" | "indirect-object" | "reflexive"
  | "possessive" | "oblique" | "vocative" | "unknown";

export type NarrativeClauseRelation =
  | "same-clause" | "matrix-to-subordinate" | "subordinate-to-matrix"
  | "coordinated-clauses" | "separate-clauses" | "unknown";

export interface NarrativePronounSyntaxAnnotation {
  readonly pronounEvidence: TextEvidence;
  readonly syntacticFunction: NarrativeSyntacticFunction;
  /** ID de cláusula asignado por un analizador o revisor, no calculado por este módulo. */
  readonly clauseId?: string;
  readonly sentenceId?: string;
  readonly source: "validated-parser" | "human-reviewed";
  readonly status: "validated";
}

export interface NarrativeAntecedentSyntaxAnnotation {
  readonly entityId: string;
  readonly mentionEvidence: TextEvidence;
  readonly syntacticFunction?: NarrativeSyntacticFunction;
  readonly clauseId?: string;
  readonly sentenceId?: string;
  readonly source: "validated-parser" | "human-reviewed";
  readonly status: "validated";
}

export interface NarrativePronounCandidateClauseRelation {
  readonly entityId: string;
  readonly pronounEvidence: TextEvidence;
  readonly antecedentEvidence: TextEvidence;
  /** Relación de cláusulas obtenida de un análisis sintáctico validado. */
  readonly relation: NarrativeClauseRelation;
  readonly source: "validated-parser" | "human-reviewed";
  readonly status: "validated";
}

export interface NarrativePronounSyntacticContextInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly antecedentAssessments: readonly NarrativePronounAntecedentAssessment[];
  readonly pronounSyntax: readonly NarrativePronounSyntaxAnnotation[];
  readonly antecedentSyntax: readonly NarrativeAntecedentSyntaxAnnotation[];
  readonly clauseRelations: readonly NarrativePronounCandidateClauseRelation[];
  readonly baseOffset?: number;
  readonly maxAssessments?: number;
}

export interface NarrativePronounSyntacticCandidateResult {
  readonly entityId: string;
  readonly antecedentEvidence: TextEvidence;
  readonly antecedentFunction?: NarrativeSyntacticFunction;
  readonly clauseRelation: NarrativeClauseRelation | "not-provided";
  readonly structuralContext:
    | "same-clause"
    | "cross-clause"
    | "coordinated"
    | "unknown";
  readonly bindingAssessment:
    | "requires-specialized-binding-analysis"
    | "not-assessed";
  readonly evidenceSource?: "validated-parser" | "human-reviewed";
}

export interface NarrativePronounSyntacticContextAssessment {
  readonly antecedentAssessmentId: string;
  readonly pronounEvidence: TextEvidence;
  readonly pronounFunction: NarrativeSyntacticFunction | "not-provided";
  readonly candidates: readonly NarrativePronounSyntacticCandidateResult[];
  /** La estructura sintáctica no confirma por sí sola la identidad referencial. */
  readonly resolutionStatus: "not-confirmed";
  readonly reviewStatus: "candidate";
}

export interface NarrativePronounSyntacticContextResult {
  readonly assessments: readonly NarrativePronounSyntacticContextAssessment[];
  readonly status: "complete" | "limit-reached";
  readonly processedAssessments: number;
}

export const MAX_NARRATIVE_PRONOUN_SYNTAX_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_PRONOUN_SYNTAX_ASSESSMENTS = 5_000;
export const MAX_NARRATIVE_PRONOUN_SYNTAX_ANNOTATIONS = 20_000;

const FUNCTIONS: readonly NarrativeSyntacticFunction[] = [
  "subject", "direct-object", "indirect-object", "reflexive",
  "possessive", "oblique", "vocative", "unknown"
];
const RELATIONS: readonly NarrativeClauseRelation[] = [
  "same-clause", "matrix-to-subordinate", "subordinate-to-matrix",
  "coordinated-clauses", "separate-clauses", "unknown"
];

function validateEvidence(
  evidence: TextEvidence,
  input: NarrativePronounSyntacticContextInput,
  base: number
): void {
  const start = evidence?.start - base;
  const end = evidence?.end - base;
  if (!evidence || evidence.status === "stale" ||
      evidence.documentId !== input.documentId || evidence.revision !== input.revision ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end <= start || end > input.text.length ||
      input.text.slice(start, end) !== evidence.excerpt) {
    throw new Error("La evidencia sintáctica no coincide con el texto de la revisión vigente.");
  }
}

function validSource(value: unknown): value is "validated-parser" | "human-reviewed" {
  return value === "validated-parser" || value === "human-reviewed";
}

function validate(input: NarrativePronounSyntacticContextInput): void {
  const max = input?.maxAssessments ?? MAX_NARRATIVE_PRONOUN_SYNTAX_ASSESSMENTS;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_PRONOUN_SYNTAX_TEXT_UNITS ||
      !Array.isArray(input.antecedentAssessments) ||
      input.antecedentAssessments.length > MAX_NARRATIVE_PRONOUN_SYNTAX_ASSESSMENTS ||
      !Array.isArray(input.pronounSyntax) ||
      input.pronounSyntax.length > MAX_NARRATIVE_PRONOUN_SYNTAX_ANNOTATIONS ||
      !Array.isArray(input.antecedentSyntax) ||
      input.antecedentSyntax.length > MAX_NARRATIVE_PRONOUN_SYNTAX_ANNOTATIONS ||
      !Array.isArray(input.clauseRelations) ||
      input.clauseRelations.length > MAX_NARRATIVE_PRONOUN_SYNTAX_ANNOTATIONS ||
      !Number.isSafeInteger(max) || max < 1 || max > MAX_NARRATIVE_PRONOUN_SYNTAX_ASSESSMENTS ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) ||
        input.baseOffset < 0 || input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para evaluar contexto sintáctico pronominal.");
  }
  const base = input.baseOffset ?? 0;
  const assessmentIds = new Set<string>();
  for (const assessment of input.antecedentAssessments) {
    if (!assessment || assessment.projectId !== input.projectId ||
        assessment.documentId !== input.documentId || assessment.revision !== input.revision ||
        typeof assessment.id !== "string" || !assessment.id.trim() ||
        assessmentIds.has(assessment.id) || !Array.isArray(assessment.candidates)) {
      throw new Error("Evaluaciones de antecedentes inválidas o duplicadas.");
    }
    assessmentIds.add(assessment.id);
    validateEvidence(assessment.pronounEvidence, input, base);
    for (const candidate of assessment.candidates) {
      if (!candidate || typeof candidate.entityId !== "string" || !candidate.entityId.trim()) {
        throw new Error("Candidato de antecedente inválido.");
      }
      validateEvidence(candidate.mentionEvidence, input, base);
      if (candidate.pronounEvidence.start !== assessment.pronounEvidence.start ||
          candidate.pronounEvidence.end !== assessment.pronounEvidence.end) {
        throw new Error("La evidencia del pronombre no coincide entre evaluación y candidato.");
      }
    }
  }

  const validPronounKeys = new Set(input.antecedentAssessments.map(item =>
    item.pronounEvidence.start + ":" + item.pronounEvidence.end
  ));
  const validAntecedentKeys = new Set(input.antecedentAssessments.flatMap((item: NarrativePronounAntecedentAssessment) =>
    item.candidates.map((candidate: NarrativePronounAntecedentAssessment["candidates"][number]) => candidate.entityId + ":" +
      candidate.mentionEvidence.start + ":" + candidate.mentionEvidence.end)
  ));

  const pronounKeys = new Set<string>();
  for (const annotation of input.pronounSyntax) {
    if (!annotation || !FUNCTIONS.includes(annotation.syntacticFunction) ||
        annotation.status !== "validated" || !validSource(annotation.source)) {
      throw new Error("Anotación sintáctica del pronombre no validada.");
    }
    validateEvidence(annotation.pronounEvidence, input, base);
    const key = annotation.pronounEvidence.start + ":" + annotation.pronounEvidence.end;
    if (!validPronounKeys.has(key)) throw new Error("La anotación sintáctica no corresponde a un pronombre evaluado.");
    if (pronounKeys.has(key)) throw new Error("Anotación sintáctica pronominal duplicada.");
    pronounKeys.add(key);
  }

  const antecedentKeys = new Set<string>();
  for (const annotation of input.antecedentSyntax) {
    if (!annotation || typeof annotation.entityId !== "string" || !annotation.entityId.trim() ||
        (annotation.syntacticFunction !== undefined && !FUNCTIONS.includes(annotation.syntacticFunction)) ||
        annotation.status !== "validated" || !validSource(annotation.source)) {
      throw new Error("Anotación sintáctica del antecedente no validada.");
    }
    validateEvidence(annotation.mentionEvidence, input, base);
    const key = annotation.entityId + ":" + annotation.mentionEvidence.start + ":" + annotation.mentionEvidence.end;
    if (!validAntecedentKeys.has(key)) throw new Error("La anotación sintáctica no corresponde a un antecedente candidato.");
    if (antecedentKeys.has(key)) throw new Error("Anotación sintáctica del antecedente duplicada.");
    antecedentKeys.add(key);
  }

  const relationKeys = new Set<string>();
  for (const relation of input.clauseRelations) {
    if (!relation || typeof relation.entityId !== "string" || !relation.entityId.trim() ||
        !RELATIONS.includes(relation.relation) || relation.status !== "validated" ||
        !validSource(relation.source)) {
      throw new Error("Relación de cláusulas no validada.");
    }
    validateEvidence(relation.pronounEvidence, input, base);
    validateEvidence(relation.antecedentEvidence, input, base);
    const pronounKey = relation.pronounEvidence.start + ":" + relation.pronounEvidence.end;
    const antecedentKey = relation.entityId + ":" + relation.antecedentEvidence.start + ":" + relation.antecedentEvidence.end;
    if (!validPronounKeys.has(pronounKey) || !validAntecedentKeys.has(antecedentKey)) {
      throw new Error("La relación de cláusulas no corresponde a un par de candidato y pronombre evaluado.");
    }
    const key = [relation.entityId, relation.pronounEvidence.start, relation.antecedentEvidence.start].join(":");
    if (relationKeys.has(key)) throw new Error("Relación sintáctica duplicada.");
    relationKeys.add(key);
  }
}

/**
 * Añade contexto sintáctico documentado a los candidatos existentes.
 * No deduce funciones sintácticas, no aplica reglas universales de binding
 * y nunca confirma ni elimina candidatos por su posición en la oración.
 */
export function assessNarrativePronounSyntacticContext(
  input: NarrativePronounSyntacticContextInput
): NarrativePronounSyntacticContextResult {
  validate(input);
  const max = input.maxAssessments ?? MAX_NARRATIVE_PRONOUN_SYNTAX_ASSESSMENTS;
  const pronounByKey = new Map(input.pronounSyntax.map(item => [
    item.pronounEvidence.start + ":" + item.pronounEvidence.end, item
  ]));
  const antecedentByKey = new Map(input.antecedentSyntax.map(item => [
    item.entityId + ":" + item.mentionEvidence.start + ":" + item.mentionEvidence.end, item
  ]));
  const relationByKey = new Map(input.clauseRelations.map(item => [
    [item.entityId, item.pronounEvidence.start, item.antecedentEvidence.start].join(":"), item
  ]));
  const processed = input.antecedentAssessments.slice(0, max);
  const assessments = processed.map(assessment => {
    const pronounKey = assessment.pronounEvidence.start + ":" + assessment.pronounEvidence.end;
    const pronoun = pronounByKey.get(pronounKey);
    const candidates = assessment.candidates.map((candidate: NarrativePronounAntecedentAssessment["candidates"][number]) => {
      const antecedentKey = candidate.entityId + ":" + candidate.mentionEvidence.start + ":" +
        candidate.mentionEvidence.end;
      const antecedent = antecedentByKey.get(antecedentKey);
      const relation = relationByKey.get([
        candidate.entityId, assessment.pronounEvidence.start, candidate.mentionEvidence.start
      ].join(":"));
      const evidenceSource = relation?.source ?? antecedent?.source;
      const structuralContext = relation?.relation === "same-clause" ? "same-clause" as const :
        relation?.relation === "coordinated-clauses" ? "coordinated" as const :
        relation && relation.relation !== "unknown" ? "cross-clause" as const : "unknown" as const;
      return {
        entityId: candidate.entityId,
        antecedentEvidence: candidate.mentionEvidence,
        ...(antecedent?.syntacticFunction !== undefined ? { antecedentFunction: antecedent.syntacticFunction } : {}),
        clauseRelation: relation?.relation ?? "not-provided" as const,
        structuralContext,
        bindingAssessment: pronoun?.syntacticFunction === "reflexive"
          ? "requires-specialized-binding-analysis" as const : "not-assessed" as const,
        ...(evidenceSource ? { evidenceSource } : {})
      };
    });
    return {
      antecedentAssessmentId: assessment.id,
      pronounEvidence: assessment.pronounEvidence,
      pronounFunction: pronoun?.syntacticFunction ?? "not-provided" as const,
      candidates,
      resolutionStatus: "not-confirmed" as const,
      reviewStatus: "candidate" as const
    };
  });
  return {
    assessments,
    status: input.antecedentAssessments.length > max ? "limit-reached" : "complete",
    processedAssessments: processed.length
  };
}
