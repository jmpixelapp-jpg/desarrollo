import type { TextEvidence } from "./narrative-knowledge";

/**
 * Anotación morfológica ya validada por un parser lingüístico o una revisión
 * humana. Este módulo no analiza formas verbales a partir de listas de palabras.
 */
export interface NarrativeVerbMorphologyAnnotation {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly sentenceId: string;
  readonly clauseId: string;
  readonly language: "es" | "pt" | "en";
  readonly lemma: string;
  readonly surface: string;
  readonly person: 1 | 2 | 3 | null;
  readonly number: "singular" | "plural" | null;
  readonly mood: "indicative" | "subjunctive" | "imperative" |
    "infinitive" | "gerund" | "participle" | "unknown";
  readonly tense: "present" | "past" | "future" | "conditional" | "non-finite" | "unknown";
  readonly voice: "active" | "passive" | "middle" | "unknown";
  readonly source: "validated-parser" | "human-reviewed";
  readonly status: "validated";
  readonly evidence: TextEvidence;
}

/** Rasgos de concordancia de una mención candidata, no de la identidad del personaje. */
export interface NarrativeSubjectAgreementProfile {
  readonly entityId: string;
  readonly language: "es" | "pt" | "en";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly sentenceId: string;
  readonly clauseId: string;
  readonly person: 1 | 2 | 3;
  readonly number: "singular" | "plural";
  readonly source: "validated-parser" | "human-reviewed";
  readonly status: "validated";
  readonly evidence: TextEvidence;
}

export interface NarrativeVerbSubjectCompatibilityInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly baseOffset?: number;
  readonly verb: NarrativeVerbMorphologyAnnotation;
  readonly subjectCandidates: readonly NarrativeSubjectAgreementProfile[];
}

export interface NarrativeVerbSubjectCompatibilityAssessment {
  readonly candidateEntityId: string;
  readonly sentenceId: string;
  readonly clauseId: string;
  readonly status: "compatible" | "incompatible" | "insufficient-evidence" | "not-applicable";
  readonly reason:
    | "person-and-number-agree"
    | "person-mismatch"
    | "number-mismatch"
    | "person-and-number-mismatch"
    | "missing-verb-person"
    | "missing-verb-number"
    | "non-finite-verb"
    | "imperative-requires-addressee-analysis"
    | "unknown-morphology"
    | "language-mismatch";
  readonly verbEvidence: TextEvidence;
  readonly subjectEvidence: TextEvidence;
  readonly resolutionStatus: "not-confirmed";
}

export const MAX_NARRATIVE_VERB_SUBJECT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_VERB_SUBJECT_CANDIDATES = 10_000;

function validateEvidence(
  evidence: TextEvidence,
  input: NarrativeVerbSubjectCompatibilityInput,
  label: string
): void {
  const base = input.baseOffset ?? 0;
  const start = evidence?.start - base;
  const end = evidence?.end - base;
  if (!evidence || evidence.documentId !== input.documentId ||
      evidence.revision !== input.revision || evidence.status === "stale" ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end <= start || end > input.text.length ||
      input.text.slice(start, end) !== evidence.excerpt) {
    throw new Error("La evidencia de " + label + " no coincide con el texto de la revisión vigente.");
  }
}

function validate(input: NarrativeVerbSubjectCompatibilityInput): void {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_VERB_SUBJECT_TEXT_UNITS ||
      !Array.isArray(input.subjectCandidates) ||
      input.subjectCandidates.length > MAX_NARRATIVE_VERB_SUBJECT_CANDIDATES ||
      (input.baseOffset !== undefined &&
        (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
          input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para evaluar concordancia verbal.");
  }

  const verb = input.verb;
  if (!verb || verb.projectId !== input.projectId ||
      verb.documentId !== input.documentId || verb.revision !== input.revision ||
      typeof verb.id !== "string" || !verb.id.trim() ||
      typeof verb.sentenceId !== "string" || !verb.sentenceId.trim() ||
      typeof verb.clauseId !== "string" || !verb.clauseId.trim() ||
      !["es", "pt", "en"].includes(verb.language) ||
      typeof verb.lemma !== "string" || !verb.lemma.trim() ||
      typeof verb.surface !== "string" || !verb.surface.trim() ||
      ![1, 2, 3, null].includes(verb.person) ||
      !["singular", "plural", null].includes(verb.number) ||
      !["indicative", "subjunctive", "imperative", "infinitive", "gerund", "participle", "unknown"].includes(verb.mood) ||
      !["present", "past", "future", "conditional", "non-finite", "unknown"].includes(verb.tense) ||
      !["active", "passive", "middle", "unknown"].includes(verb.voice) ||
      !["validated-parser", "human-reviewed"].includes(verb.source) ||
      verb.status !== "validated") {
    throw new Error("La anotación morfológica debe estar validada y completa.");
  }
  validateEvidence(verb.evidence, input, "verbo");
  if (verb.evidence.excerpt !== verb.surface) {
    throw new Error("La forma verbal debe coincidir exactamente con su evidencia.");
  }
  if (["infinitive", "gerund", "participle"].includes(verb.mood) &&
      (verb.person !== null || verb.number !== null || verb.tense !== "non-finite")) {
    throw new Error("Una forma no finita no puede declarar persona, número ni tiempo finito.");
  }
  if (["indicative", "subjunctive", "imperative"].includes(verb.mood) &&
      verb.tense === "non-finite") {
    throw new Error("Una forma finita no puede declararse como tiempo no finito.");
  }

  const ids = new Set<string>();
  for (const candidate of input.subjectCandidates) {
    if (!candidate || candidate.projectId !== input.projectId ||
        candidate.documentId !== input.documentId || candidate.revision !== input.revision ||
        typeof candidate.entityId !== "string" || !candidate.entityId.trim() || ids.has(candidate.entityId) ||
        !["es", "pt", "en"].includes(candidate.language) ||
        typeof candidate.sentenceId !== "string" || !candidate.sentenceId.trim() ||
        typeof candidate.clauseId !== "string" || !candidate.clauseId.trim() ||
        ![1, 2, 3].includes(candidate.person) ||
        !["singular", "plural"].includes(candidate.number) ||
        !["validated-parser", "human-reviewed"].includes(candidate.source) ||
        candidate.status !== "validated") {
      throw new Error("El perfil del sujeto debe estar validado, ser único y pertenecer al mismo documento y revisión.");
    }
    ids.add(candidate.entityId);
    validateEvidence(candidate.evidence, input, "sujeto candidato");
  }
}

/**
 * Compara rasgos morfológicos ya validados. No descubre sujetos nulos, no
 * selecciona antecedentes y nunca confirma la identidad de un participante.
 */
export function assessNarrativeVerbSubjectCompatibility(
  input: NarrativeVerbSubjectCompatibilityInput
): readonly NarrativeVerbSubjectCompatibilityAssessment[] {
  validate(input);
  const verb = input.verb;
  return input.subjectCandidates.map(candidate => {
    const base = {
      candidateEntityId: candidate.entityId,
      sentenceId: verb.sentenceId,
      clauseId: verb.clauseId,
      verbEvidence: verb.evidence,
      subjectEvidence: candidate.evidence,
      resolutionStatus: "not-confirmed" as const
    };
    if (candidate.language !== verb.language) {
      return { ...base, status: "insufficient-evidence", reason: "language-mismatch" } as const;
    }
    if (verb.mood === "imperative") {
      return { ...base, status: "not-applicable", reason: "imperative-requires-addressee-analysis" } as const;
    }
    if (["infinitive", "gerund", "participle"].includes(verb.mood) || verb.tense === "non-finite") {
      return { ...base, status: "not-applicable", reason: "non-finite-verb" } as const;
    }
    if (verb.mood === "unknown" || verb.tense === "unknown") {
      return { ...base, status: "insufficient-evidence", reason: "unknown-morphology" } as const;
    }
    if (verb.person === null) {
      return { ...base, status: "insufficient-evidence", reason: "missing-verb-person" } as const;
    }
    if (verb.number === null) {
      return { ...base, status: "insufficient-evidence", reason: "missing-verb-number" } as const;
    }
    const personMismatch = verb.person !== candidate.person;
    const numberMismatch = verb.number !== candidate.number;
    if (personMismatch && numberMismatch) {
      return { ...base, status: "incompatible", reason: "person-and-number-mismatch" } as const;
    }
    if (personMismatch) {
      return { ...base, status: "incompatible", reason: "person-mismatch" } as const;
    }
    if (numberMismatch) {
      return { ...base, status: "incompatible", reason: "number-mismatch" } as const;
    }
    return { ...base, status: "compatible", reason: "person-and-number-agree" } as const;
  });
}
