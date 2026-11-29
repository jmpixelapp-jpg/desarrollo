import type { TextEvidence } from "./narrative-knowledge";
import type { NarrativePronounAntecedentAssessment } from "./narrative-pronoun-antecedent-discovery";

/** Rasgos de concordancia de una expresión referencial, no atributos de identidad del personaje. */
export type NarrativeGrammaticalGender = "masculine" | "feminine" | "neuter" | "common";
export type NarrativeGrammaticalNumber = "singular" | "plural";

export interface NarrativePronounMorphology {
  readonly pronounEvidence: TextEvidence;
  readonly grammaticalGender?: NarrativeGrammaticalGender;
  readonly grammaticalNumber?: NarrativeGrammaticalNumber;
}

export interface NarrativeEntityGrammaticalProfile {
  readonly entityId: string;
  /** Rasgos de una expresión que el escritor o una capa explícita ha vinculado a esta entidad. */
  readonly grammaticalGender?: NarrativeGrammaticalGender;
  readonly grammaticalNumber?: NarrativeGrammaticalNumber;
  readonly featureEvidence: TextEvidence;
  readonly source: "explicit-text" | "human-reviewed";
  readonly status: "validated";
}

export interface NarrativePronounGrammaticalCompatibilityInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly antecedentAssessments: readonly NarrativePronounAntecedentAssessment[];
  readonly pronounMorphology: readonly NarrativePronounMorphology[];
  readonly entityProfiles: readonly NarrativeEntityGrammaticalProfile[];
  readonly baseOffset?: number;
  readonly maxAssessments?: number;
}

export interface NarrativePronounGrammaticalCandidateResult {
  readonly entityId: string;
  readonly mentionEvidence: TextEvidence;
  readonly profileEvidence?: TextEvidence;
  readonly status: "compatible" | "incompatible" | "insufficient-evidence" | "unprofiled";
  readonly comparedFeatures: readonly ("grammaticalGender" | "grammaticalNumber")[];
  readonly mismatchedFeatures: readonly ("grammaticalGender" | "grammaticalNumber")[];
  readonly source?: "explicit-text" | "human-reviewed";
}

export interface NarrativePronounGrammaticalCompatibilityAssessment {
  readonly antecedentAssessmentId: string;
  readonly pronounEvidence: TextEvidence;
  readonly candidates: readonly NarrativePronounGrammaticalCandidateResult[];
  /** Compatibilidad gramatical no equivale a correferencia confirmada. */
  readonly resolutionStatus: "not-confirmed";
  readonly reviewStatus: "candidate";
}

export interface NarrativePronounGrammaticalCompatibilityResult {
  readonly assessments: readonly NarrativePronounGrammaticalCompatibilityAssessment[];
  readonly status: "complete" | "limit-reached";
  readonly processedAssessments: number;
}

export const MAX_NARRATIVE_PRONOUN_GRAMMAR_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_PRONOUN_GRAMMAR_ASSESSMENTS = 5_000;
export const MAX_NARRATIVE_PRONOUN_GRAMMAR_PROFILES = 10_000;
export const MAX_NARRATIVE_PRONOUN_GRAMMAR_MORPHOLOGY = 5_000;

function validateEvidence(
  evidence: TextEvidence,
  input: NarrativePronounGrammaticalCompatibilityInput,
  base: number
): void {
  const start = evidence?.start - base;
  const end = evidence?.end - base;
  if (!evidence || evidence.status === "stale" ||
      evidence.documentId !== input.documentId || evidence.revision !== input.revision ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end <= start || end > input.text.length ||
      input.text.slice(start, end) !== evidence.excerpt) {
    throw new Error("La evidencia gramatical no coincide con el texto de la revisión vigente.");
  }
}

function validate(input: NarrativePronounGrammaticalCompatibilityInput): void {
  const max = input?.maxAssessments ?? MAX_NARRATIVE_PRONOUN_GRAMMAR_ASSESSMENTS;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_PRONOUN_GRAMMAR_TEXT_UNITS ||
      !Array.isArray(input.antecedentAssessments) ||
      input.antecedentAssessments.length > MAX_NARRATIVE_PRONOUN_GRAMMAR_ASSESSMENTS ||
      !Array.isArray(input.pronounMorphology) ||
      input.pronounMorphology.length > MAX_NARRATIVE_PRONOUN_GRAMMAR_MORPHOLOGY ||
      !Array.isArray(input.entityProfiles) ||
      input.entityProfiles.length > MAX_NARRATIVE_PRONOUN_GRAMMAR_PROFILES ||
      !Number.isSafeInteger(max) || max < 1 || max > MAX_NARRATIVE_PRONOUN_GRAMMAR_ASSESSMENTS ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) ||
        input.baseOffset < 0 || input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para evaluar concordancia pronominal.");
  }

  const base = input.baseOffset ?? 0;
  const assessmentIds = new Set<string>();
  for (const assessment of input.antecedentAssessments) {
    if (!assessment || assessment.projectId !== input.projectId ||
        assessment.documentId !== input.documentId || assessment.revision !== input.revision ||
        typeof assessment.id !== "string" || !assessment.id.trim() ||
        assessmentIds.has(assessment.id) || !Array.isArray(assessment.candidates)) {
      throw new Error("Las evaluaciones de antecedentes deben ser únicas y pertenecer al mismo contexto.");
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
        throw new Error("La evidencia pronominal del candidato no coincide con su evaluación.");
      }
    }
  }

  const morphologyKeys = new Set<string>();
  for (const item of input.pronounMorphology) {
    if (!item || (item.grammaticalGender !== undefined &&
        !["masculine", "feminine", "neuter", "common"].includes(item.grammaticalGender)) ||
        (item.grammaticalNumber !== undefined &&
        !["singular", "plural"].includes(item.grammaticalNumber)) ||
        (item.grammaticalGender === undefined && item.grammaticalNumber === undefined)) {
      throw new Error("Los rasgos del pronombre deben ser explícitos y contener al menos un dato.");
    }
    validateEvidence(item.pronounEvidence, input, base);
    const key = item.pronounEvidence.start + ":" + item.pronounEvidence.end;
    if (morphologyKeys.has(key)) throw new Error("Morfología pronominal duplicada.");
    morphologyKeys.add(key);
  }

  const profileKeys = new Set<string>();
  for (const profile of input.entityProfiles) {
    if (!profile || typeof profile.entityId !== "string" || !profile.entityId.trim() ||
        profile.status !== "validated" ||
        !["explicit-text", "human-reviewed"].includes(profile.source) ||
        (profile.grammaticalGender !== undefined &&
        !["masculine", "feminine", "neuter", "common"].includes(profile.grammaticalGender)) ||
        (profile.grammaticalNumber !== undefined &&
        !["singular", "plural"].includes(profile.grammaticalNumber)) ||
        (profile.grammaticalGender === undefined && profile.grammaticalNumber === undefined)) {
      throw new Error("Perfil gramatical inválido o no validado.");
    }
    validateEvidence(profile.featureEvidence, input, base);
    const key = profile.entityId;
    if (profileKeys.has(key)) throw new Error("Hay más de un perfil validado para la misma entidad; resuelva el conflicto antes de evaluar.");
    profileKeys.add(key);
  }
}

/**
 * Compara únicamente rasgos gramaticales validados que el anfitrión aporta.
 * Nunca deduce género/número del nombre propio, del sexo del personaje ni de la cercanía.
 */
export function assessNarrativePronounGrammaticalCompatibility(
  input: NarrativePronounGrammaticalCompatibilityInput
): NarrativePronounGrammaticalCompatibilityResult {
  validate(input);
  const max = input.maxAssessments ?? MAX_NARRATIVE_PRONOUN_GRAMMAR_ASSESSMENTS;
  const profiles = new Map(input.entityProfiles.map(profile => [profile.entityId, profile]));
  const morphology = new Map(input.pronounMorphology.map(item => [
    item.pronounEvidence.start + ":" + item.pronounEvidence.end, item
  ]));
  const processed = input.antecedentAssessments.slice(0, max);
  const assessments = processed.map(assessment => {
    const key = assessment.pronounEvidence.start + ":" + assessment.pronounEvidence.end;
    const pronoun = morphology.get(key);
    const candidates = assessment.candidates.map(candidate => {
      const profile = profiles.get(candidate.entityId);
      if (!profile) {
        return {
          entityId: candidate.entityId, mentionEvidence: candidate.mentionEvidence,
          status: "unprofiled" as const, comparedFeatures: [], mismatchedFeatures: []
        };
      }
      const comparedFeatures: ("grammaticalGender" | "grammaticalNumber")[] = [];
      const mismatchedFeatures: ("grammaticalGender" | "grammaticalNumber")[] = [];
      if (pronoun?.grammaticalGender !== undefined && profile.grammaticalGender !== undefined) {
        comparedFeatures.push("grammaticalGender");
        if (pronoun.grammaticalGender !== profile.grammaticalGender) mismatchedFeatures.push("grammaticalGender");
      }
      if (pronoun?.grammaticalNumber !== undefined && profile.grammaticalNumber !== undefined) {
        comparedFeatures.push("grammaticalNumber");
        if (pronoun.grammaticalNumber !== profile.grammaticalNumber) mismatchedFeatures.push("grammaticalNumber");
      }
      const status = mismatchedFeatures.length > 0 ? "incompatible" as const :
        comparedFeatures.length > 0 ? "compatible" as const : "insufficient-evidence" as const;
      return {
        entityId: candidate.entityId, mentionEvidence: candidate.mentionEvidence,
        profileEvidence: profile.featureEvidence, status, comparedFeatures, mismatchedFeatures,
        source: profile.source
      };
    });
    return {
      antecedentAssessmentId: assessment.id,
      pronounEvidence: assessment.pronounEvidence,
      candidates,
      resolutionStatus: "not-confirmed" as const,
      reviewStatus: "candidate" as const
    };
  });
  return {
    assessments, status: input.antecedentAssessments.length > max ? "limit-reached" : "complete",
    processedAssessments: processed.length
  };
}
