/**
 * RUNTIME-30 cross-layer grammatical evidence.
 *
 * Reconciles reviewed dependency annotations with reviewed morphology at the
 * exact source spans. It never creates dependencies, chooses a homograph, or
 * promotes an unverified token to a grammatical fact.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import type { LanguageMorphologyResult } from "./language-morphology.js";
import type {
  LanguageSyntaxDependency,
  LanguageSyntaxSentenceResult
} from "./language-syntax.js";

export const LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION = "1.6.0" as const;
export const LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION = "0.7.0" as const;

export type LanguageMorphosyntaxEvidenceStatus =
  | "consistent"
  | "ambiguous"
  | "conflict"
  | "unverified";

export type LanguageMorphosyntaxFeatureName = "Number" | "Person" | "Gender" | "Case";

export type LanguageMorphosyntaxFeatureStatus = LanguageMorphosyntaxEvidenceStatus | "not-applicable";

export interface LanguageMorphosyntaxFeatureCompatibility {
  readonly featureName: LanguageMorphosyntaxFeatureName;
  readonly dependentValues: readonly string[];
  readonly headValues: readonly string[];
  readonly status: LanguageMorphosyntaxFeatureStatus;
}

export interface LanguageMorphosyntaxTokenEvidence {
  readonly tokenId: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly surfaceForm: string;
  readonly syntaxUpos: string;
  readonly morphologyTokenStatus: "analyzed" | "ambiguous" | "unmatched" | "missing";
  readonly morphologyCandidateUpos: readonly string[];
  /** Exact reviewed FEATS readings for every morphology candidate; no cross-token rule is inferred here. */
  readonly morphologyAnalyses: readonly {
    readonly upos: string;
    readonly features: Readonly<Record<string, readonly string[]>>;
  }[];
  readonly evidenceStatus: LanguageMorphosyntaxEvidenceStatus;
}

export interface LanguageMorphosyntaxPredicateFeatureEvidence {
  readonly tokenId: number;
  readonly surfaceForm: string;
  readonly syntaxUpos: "VERB" | "AUX";
  readonly status: "analyzed" | "ambiguous" | "conflict" | "unmatched" | "missing";
  readonly morphologyCandidateUpos: readonly string[];
  /** Exact FEATS readings, including Tense/Aspect/Mood/VerbForm/Voice when annotated. */
  readonly analyses: readonly {
    readonly upos: string;
    readonly features: Readonly<Record<string, readonly string[]>>;
  }[];
}

export interface LanguageMorphosyntaxDependencyRelation {
  /** The original reviewed dependency annotation is preserved verbatim. */
  readonly dependency: LanguageSyntaxDependency;
  readonly dependent: LanguageMorphosyntaxTokenEvidence;
  readonly head: LanguageMorphosyntaxTokenEvidence | { readonly kind: "root" };
  readonly status: LanguageMorphosyntaxEvidenceStatus;
  /** Advisory comparison of explicit UD FEATS values for selected dependency types. */
  readonly featureCompatibilityChecks: readonly LanguageMorphosyntaxFeatureCompatibility[];
  /** Verb/AUX head readings survive dependency reconciliation; absent features stay absent. */
  readonly headPredicateFeatures: LanguageMorphosyntaxPredicateFeatureEvidence | null;
}

export interface LanguageMorphosyntaxClauseSpanEvidence {
  readonly text: string;
  readonly role: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

export type LanguageMorphosyntaxClauseDependencyAlignmentStatus =
  | "within-same-clause"
  | "crosses-clause-boundary"
  | "root-attachment"
  | "partial-token-overlap"
  | "outside-annotated-clauses";

export interface LanguageMorphosyntaxClauseDependencyAlignment {
  readonly dependency: LanguageSyntaxDependency;
  /** Innermost clause spans containing the dependent token, zero-based in the source annotation. */
  readonly dependentClauseIndexes: readonly number[];
  /** Innermost clause spans containing the head token; empty for the artificial root. */
  readonly headClauseIndexes: readonly number[];
  readonly status: LanguageMorphosyntaxClauseDependencyAlignmentStatus;
}

export type LanguageMorphosyntaxClauseConnectorAlignmentStatus =
  | "not-present"
  | "within-clause"
  | "between-clauses"
  | "partial-clause-overlap"
  | "outside-annotated-clauses";

export interface LanguageMorphosyntaxClauseEvidence {
  readonly relation?: string;
  readonly construction?: string;
  readonly clauses: readonly LanguageMorphosyntaxClauseSpanEvidence[];
  readonly connector?: LanguageMorphosyntaxClauseSpanEvidence;
  readonly connectorClauseIndexes: readonly number[];
  readonly connectorAlignmentStatus: LanguageMorphosyntaxClauseConnectorAlignmentStatus;
  /** Geometric alignment of original dependency arcs to clause spans; no edges are inferred. */
  readonly dependencyAlignment: readonly LanguageMorphosyntaxClauseDependencyAlignment[];
  readonly provenance: {
    readonly sourceReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
    readonly resourceSha256: string;
  };
}

export interface LanguageMorphosyntaxCandidateProfile {
  readonly syntaxEntryId: string;
  readonly annotationKind: string;
  readonly status: "complete" | "partial";
  /** Exact reviewed clause relation evidence; null when the syntax entry has none. */
  readonly clauseEvidence: LanguageMorphosyntaxClauseEvidence | null;
  readonly relations: readonly LanguageMorphosyntaxDependencyRelation[];
  readonly coverage: {
    readonly dependencyCount: number;
    readonly consistentCount: number;
    readonly ambiguousCount: number;
    readonly conflictCount: number;
    readonly unverifiedCount: number;
    readonly complete: boolean;
  };
}

export interface LanguageMorphosyntaxRelationsSuccess {
  readonly schemaVersion: typeof LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION;
  readonly operation: "reconcile-language-morphosyntax";
  readonly status: "complete" | "partial";
  readonly language: {
    readonly tag: string;
    readonly baseLanguage: string;
    readonly resolution: "exact-variant";
  };
  readonly source: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly candidates: readonly LanguageMorphosyntaxCandidateProfile[];
  readonly coverage: {
    readonly syntaxCandidateCount: number;
    readonly dependencyCount: number;
    readonly consistentCount: number;
    readonly ambiguousCount: number;
    readonly conflictCount: number;
    readonly unverifiedCount: number;
    readonly complete: boolean;
  };
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageMorphosyntaxRelationsUnavailable {
  readonly schemaVersion: typeof LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION;
  readonly operation: "reconcile-language-morphosyntax";
  readonly status: "unavailable";
  readonly language: {
    readonly tag: string;
    readonly baseLanguage: string;
    readonly resolution: "exact-variant";
  };
  readonly source: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly candidates: readonly [];
  readonly coverage: {
    readonly syntaxCandidateCount: 0;
    readonly dependencyCount: 0;
    readonly consistentCount: 0;
    readonly ambiguousCount: 0;
    readonly conflictCount: 0;
    readonly unverifiedCount: 0;
    readonly complete: false;
  };
  readonly warning: "no-matching-reviewed-syntax-annotation";
  readonly limitations: readonly string[];
}

export interface LanguageMorphosyntaxRelationsFailure {
  readonly schemaVersion: typeof LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION;
  readonly operation: "reconcile-language-morphosyntax";
  readonly status: "rejected";
  readonly language: null;
  readonly source: null;
  readonly candidates: readonly [];
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export type LanguageMorphosyntaxRelationsResult =
  | LanguageMorphosyntaxRelationsSuccess
  | LanguageMorphosyntaxRelationsUnavailable
  | LanguageMorphosyntaxRelationsFailure;

const LIMITATIONS = Object.freeze([
  "La reconciliación compara UPOS y, en relaciones seleccionadas, comprueba compatibilidad entre rasgos UD FEATS explícitos de las formas morfológicas y sus extremos sintácticos.",
  "Cada extremo de dependencia conserva todas las lecturas morfológicas FEATS revisadas (incluidos Tense, Aspect, Mood, VerbForm, Voice y rasgos específicos); la conservación no convierte esos rasgos en reglas universales de concordancia.",
  "Las comprobaciones de número/persona en nsubj y de número/género/caso en amod o det son diagnósticos conservadores, no reglas universales ni pruebas de agramaticalidad; solo usan rasgos anotados a ambos lados.",
  "Las lecturas morfológicas y las anotaciones sintácticas ambiguas se conservan. Un desacuerdo se marca como ambiguo o conflictivo y nunca se resuelve por mayoría.",
  "Un rasgo no verificable indica ausencia de evidencia comparable; no equivale a una relación falsa ni a un error del texto.",
  "Las relaciones de cláusula, conectores y spans se preservan solo cuando vienen explícitamente anotados y revisados en el recurso sintáctico exacto; no se infieren ni se reinterpretan.",
  "Esta capa no infiere causalidad, roles semánticos, significado contextual, idiomatismos, pragmática ni comprensión narrativa."
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function rejected(code: string, message: string): LanguageMorphosyntaxRelationsFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION,
    engineVersion: LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION,
    operation: "reconcile-language-morphosyntax",
    status: "rejected",
    language: null,
    source: null,
    candidates: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function syntaxUnavailable(
  locale: { readonly canonicalTag: string; readonly baseLanguage: string },
  startUtf16: number,
  text: string
): LanguageMorphosyntaxRelationsUnavailable {
  return Object.freeze({
    schemaVersion: LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION,
    engineVersion: LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION,
    operation: "reconcile-language-morphosyntax",
    status: "unavailable",
    language: Object.freeze({
      tag: locale.canonicalTag,
      baseLanguage: locale.baseLanguage,
      resolution: "exact-variant"
    }),
    source: Object.freeze({
      startUtf16,
      endUtf16: startUtf16 + text.length,
      textLengthUtf16: text.length
    }),
    candidates: Object.freeze([]) as readonly [],
    coverage: Object.freeze({
      syntaxCandidateCount: 0,
      dependencyCount: 0,
      consistentCount: 0,
      ambiguousCount: 0,
      conflictCount: 0,
      unverifiedCount: 0,
      complete: false
    }),
    warning: "no-matching-reviewed-syntax-annotation",
    limitations: LIMITATIONS
  });
}

interface PreparedMorphologyAnalysis {
  readonly upos: string;
  readonly features: Readonly<Record<string, readonly string[]>>;
}

interface PreparedMorphologyToken {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly surfaceForm: string;
  readonly status: "analyzed" | "ambiguous" | "unmatched";
  readonly candidateUpos: readonly string[];
  readonly analyses: readonly PreparedMorphologyAnalysis[];
}

interface PreparedSyntaxToken {
  readonly id: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly upos: string;
}

function preserveMorphologyAnalyses(
  morphology: PreparedMorphologyToken | undefined
): LanguageMorphosyntaxTokenEvidence["morphologyAnalyses"] {
  if (morphology === undefined) return Object.freeze([]);
  return Object.freeze(morphology.analyses.map(analysis => {
    const features: Record<string, readonly string[]> = {};
    for (const [name, values] of Object.entries(analysis.features).sort(([a], [b]) => a.localeCompare(b))) {
      features[name] = Object.freeze([...values]);
    }
    return Object.freeze({ upos: analysis.upos, features: Object.freeze(features) });
  }));
}

function reconcileToken(
  token: PreparedSyntaxToken,
  morphologyBySpan: ReadonlyMap<string, PreparedMorphologyToken>
): LanguageMorphosyntaxTokenEvidence {
  const key = token.startUtf16 + ":" + token.endUtf16 + ":" + token.text;
  const morphology = morphologyBySpan.get(key);
  if (morphology === undefined || morphology.status === "unmatched" ||
      morphology.candidateUpos.length === 0) {
    return Object.freeze({
      tokenId: token.id,
      startUtf16: token.startUtf16,
      endUtf16: token.endUtf16,
      surfaceForm: token.text,
      syntaxUpos: token.upos,
      morphologyTokenStatus: morphology?.status ?? "missing",
      morphologyCandidateUpos: Object.freeze([...(morphology?.candidateUpos ?? [])]),
      morphologyAnalyses: preserveMorphologyAnalyses(morphology),
      evidenceStatus: "unverified"
    });
  }

  const matches = morphology.candidateUpos.filter(upos => upos === token.upos).length;
  const evidenceStatus: LanguageMorphosyntaxEvidenceStatus =
    matches === morphology.candidateUpos.length
      ? "consistent"
      : matches > 0
        ? "ambiguous"
        : "conflict";

  return Object.freeze({
    tokenId: token.id,
    startUtf16: token.startUtf16,
    endUtf16: token.endUtf16,
    surfaceForm: token.text,
    syntaxUpos: token.upos,
    morphologyTokenStatus: morphology.status,
    morphologyCandidateUpos: Object.freeze([...morphology.candidateUpos]),
    morphologyAnalyses: preserveMorphologyAnalyses(morphology),
    evidenceStatus
  });
}

function featureValuesForToken(
  token: PreparedSyntaxToken,
  featureName: LanguageMorphosyntaxFeatureName,
  morphologyBySpan: ReadonlyMap<string, PreparedMorphologyToken>
): readonly (readonly string[])[] {
  const key = token.startUtf16 + ":" + token.endUtf16 + ":" + token.text;
  const morphology = morphologyBySpan.get(key);
  if (morphology === undefined || morphology.status === "unmatched") return Object.freeze([]);
  return Object.freeze(morphology.analyses
    .filter(analysis => analysis.upos === token.upos)
    .map(analysis => analysis.features[featureName] ?? Object.freeze([])));
}

function predicateFeatureEvidenceForToken(
  token: PreparedSyntaxToken,
  morphologyBySpan: ReadonlyMap<string, PreparedMorphologyToken>
): LanguageMorphosyntaxPredicateFeatureEvidence | null {
  if (token.upos !== "VERB" && token.upos !== "AUX") return null;
  const key = token.startUtf16 + ":" + token.endUtf16 + ":" + token.text;
  const morphology = morphologyBySpan.get(key);
  if (morphology === undefined) {
    return Object.freeze({
      tokenId: token.id, surfaceForm: token.text, syntaxUpos: token.upos,
      status: "missing", morphologyCandidateUpos: Object.freeze([]), analyses: Object.freeze([])
    });
  }
  const analyses = preserveMorphologyAnalyses(morphology);
  const compatible = morphology.analyses.filter(analysis => analysis.upos === token.upos);
  const status: LanguageMorphosyntaxPredicateFeatureEvidence["status"] =
    morphology.status === "unmatched" ? "unmatched" :
    compatible.length === 0 ? "conflict" :
    morphology.status === "ambiguous" || compatible.length !== morphology.analyses.length ? "ambiguous" :
    "analyzed";
  return Object.freeze({
    tokenId: token.id, surfaceForm: token.text, syntaxUpos: token.upos, status,
    morphologyCandidateUpos: Object.freeze([...morphology.candidateUpos]), analyses
  });
}

function aggregateFeatureStatus(statuses: readonly LanguageMorphosyntaxFeatureStatus[]): LanguageMorphosyntaxFeatureStatus {
  const applicable = statuses.filter(status => status !== "not-applicable");
  if (applicable.length === 0) return "not-applicable";
  const unique = new Set(applicable);
  if (unique.has("consistent") && unique.has("conflict")) return "ambiguous";
  if (unique.has("unverified") && unique.size > 1) return "ambiguous";
  if (unique.has("unverified")) return "unverified";
  if (unique.has("ambiguous")) return "ambiguous";
  if (unique.has("conflict")) return "conflict";
  if (statuses.includes("not-applicable")) return "ambiguous";
  return "consistent";
}

function compareAnnotatedFeature(
  featureName: LanguageMorphosyntaxFeatureName,
  dependent: PreparedSyntaxToken,
  head: PreparedSyntaxToken,
  morphologyBySpan: ReadonlyMap<string, PreparedMorphologyToken>
): LanguageMorphosyntaxFeatureCompatibility {
  const dependentCandidates = featureValuesForToken(dependent, featureName, morphologyBySpan);
  const headCandidates = featureValuesForToken(head, featureName, morphologyBySpan);
  const dependentValues = [...new Set(dependentCandidates.flat())].sort();
  const headValues = [...new Set(headCandidates.flat())].sort();
  const pairStatuses: LanguageMorphosyntaxFeatureStatus[] = [];
  if (dependentCandidates.length === 0 || headCandidates.length === 0) {
    pairStatuses.push("unverified");
  } else {
    for (const left of dependentCandidates) {
      for (const right of headCandidates) {
        if (left.length === 0 && right.length === 0) pairStatuses.push("not-applicable");
        else if (left.length === 0 || right.length === 0) pairStatuses.push("not-applicable");
        else pairStatuses.push(left.some(value => right.includes(value)) ? "consistent" : "conflict");
      }
    }
  }
  return Object.freeze({
    featureName,
    dependentValues: Object.freeze(dependentValues),
    headValues: Object.freeze(headValues),
    status: aggregateFeatureStatus(pairStatuses)
  });
}

function featureCompatibilityForDependency(
  relation: string,
  dependent: PreparedSyntaxToken,
  head: PreparedSyntaxToken | null,
  morphologyBySpan: ReadonlyMap<string, PreparedMorphologyToken>
): readonly LanguageMorphosyntaxFeatureCompatibility[] {
  if (head === null) return Object.freeze([]);
  const baseRelation = relation.split(":")[0];
  let features: readonly LanguageMorphosyntaxFeatureName[] = [];
  if (baseRelation === "nsubj" && ["NOUN", "PROPN", "PRON"].includes(dependent.upos) &&
      ["VERB", "AUX"].includes(head.upos)) {
    features = dependent.upos === "PRON" ? ["Number", "Person"] : ["Number"];
  } else if (baseRelation === "amod" && dependent.upos === "ADJ" &&
      ["NOUN", "PROPN", "PRON"].includes(head.upos)) {
    features = ["Number", "Gender", "Case"];
  } else if (baseRelation === "det" && dependent.upos === "DET" &&
      ["NOUN", "PROPN", "PRON"].includes(head.upos)) {
    features = ["Number", "Gender", "Case"];
  }
  return Object.freeze(features.map(feature =>
    compareAnnotatedFeature(feature, dependent, head, morphologyBySpan)
  ));
}

function relationStatus(
  dependent: LanguageMorphosyntaxTokenEvidence,
  head: LanguageMorphosyntaxTokenEvidence | { readonly kind: "root" }
): LanguageMorphosyntaxEvidenceStatus {
  const statuses = [dependent.evidenceStatus];
  if (!("kind" in head)) statuses.push(head.evidenceStatus);
  if (statuses.includes("conflict")) return "conflict";
  if (statuses.includes("ambiguous")) return "ambiguous";
  if (statuses.includes("unverified")) return "unverified";
  return "consistent";
}

function innermostClauseMembership(
  token: LanguageMorphosyntaxTokenEvidence,
  clauses: readonly LanguageMorphosyntaxClauseSpanEvidence[]
): { readonly clauseIndexes: readonly number[]; readonly partialOverlap: boolean } {
  const containing: { readonly index: number; readonly width: number }[] = [];
  let partialOverlap = false;
  for (let index = 0; index < clauses.length; index++) {
    const clause = clauses[index];
    // Keep the indexed lookup safe with noUncheckedIndexedAccess enabled.
    if (clause === undefined) continue;
    const overlaps = token.startUtf16 < clause.endUtf16 && token.endUtf16 > clause.startUtf16;
    const contains = token.startUtf16 >= clause.startUtf16 && token.endUtf16 <= clause.endUtf16;
    if (contains) containing.push({ index, width: clause.endUtf16 - clause.startUtf16 });
    else if (overlaps) partialOverlap = true;
  }
  if (containing.length === 0) {
    return { clauseIndexes: Object.freeze([]), partialOverlap };
  }
  const minimumWidth = Math.min(...containing.map(item => item.width));
  return {
    clauseIndexes: Object.freeze(containing
      .filter(item => item.width === minimumWidth)
      .map(item => item.index)),
    partialOverlap
  };
}

function alignConnectorToClauses(
  connector: LanguageMorphosyntaxClauseSpanEvidence | undefined,
  clauses: readonly LanguageMorphosyntaxClauseSpanEvidence[]
): {
  readonly clauseIndexes: readonly number[];
  readonly status: LanguageMorphosyntaxClauseConnectorAlignmentStatus;
} {
  if (connector === undefined) {
    return { clauseIndexes: Object.freeze([]), status: "not-present" };
  }
  const containing: { readonly index: number; readonly width: number }[] = [];
  const partialIndexes: number[] = [];
  for (let index = 0; index < clauses.length; index++) {
    const clause = clauses[index];
    if (clause === undefined) continue;
    const overlaps = connector.startUtf16 < clause.endUtf16 &&
      connector.endUtf16 > clause.startUtf16;
    const contains = connector.startUtf16 >= clause.startUtf16 &&
      connector.endUtf16 <= clause.endUtf16;
    if (contains) containing.push({ index, width: clause.endUtf16 - clause.startUtf16 });
    else if (overlaps) partialIndexes.push(index);
  }
  if (partialIndexes.length > 0) {
    return {
      clauseIndexes: Object.freeze([
        ...new Set([...containing.map(item => item.index), ...partialIndexes])
      ].sort((left, right) => left - right)),
      status: "partial-clause-overlap"
    };
  }
  if (containing.length > 0) {
    const minimumWidth = Math.min(...containing.map(item => item.width));
    return {
      clauseIndexes: Object.freeze(containing
        .filter(item => item.width === minimumWidth)
        .map(item => item.index)),
      status: "within-clause"
    };
  }

  // Coordinating connectors frequently sit in the gap between two clause
  // spans. They still have a determinate geometric relation to both clauses.
  const preceding = clauses
    .map((clause, index) => ({ clause, index }))
    .filter(item => item.clause !== undefined &&
      item.clause.endUtf16 <= connector.startUtf16);
  const following = clauses
    .map((clause, index) => ({ clause, index }))
    .filter(item => item.clause !== undefined &&
      item.clause.startUtf16 >= connector.endUtf16);
  if (preceding.length > 0 && following.length > 0) {
    const nearestPrecedingEnd = Math.max(...preceding.map(item => item.clause.endUtf16));
    const nearestFollowingStart = Math.min(...following.map(item => item.clause.startUtf16));
    const precedingIndexes = preceding
      .filter(item => item.clause.endUtf16 === nearestPrecedingEnd)
      .map(item => item.index);
    const followingIndexes = following
      .filter(item => item.clause.startUtf16 === nearestFollowingStart)
      .map(item => item.index);
    const betweenIndexes = [...new Set([...precedingIndexes, ...followingIndexes])]
      .sort((left, right) => {
        const leftClause = clauses[left];
        const rightClause = clauses[right];
        if (leftClause === undefined || rightClause === undefined) return left - right;
        return leftClause.startUtf16 - rightClause.startUtf16 || left - right;
      });
    return {
      clauseIndexes: Object.freeze(betweenIndexes),
      status: "between-clauses"
    };
  }

  return { clauseIndexes: Object.freeze([]), status: "outside-annotated-clauses" };
}

function alignDependenciesToClauses(
  relations: readonly LanguageMorphosyntaxDependencyRelation[],
  clauses: readonly LanguageMorphosyntaxClauseSpanEvidence[]
): readonly LanguageMorphosyntaxClauseDependencyAlignment[] {
  return Object.freeze(relations.map(relation => {
    const dependent = innermostClauseMembership(relation.dependent, clauses);
    const headIsRoot = "kind" in relation.head;
    const head = headIsRoot
      ? { clauseIndexes: Object.freeze([]) as readonly number[], partialOverlap: false }
      : innermostClauseMembership(relation.head, clauses);
    let status: LanguageMorphosyntaxClauseDependencyAlignmentStatus;
    if (dependent.partialOverlap || head.partialOverlap) {
      status = "partial-token-overlap";
    } else if (headIsRoot) {
      status = dependent.clauseIndexes.length > 0
        ? "root-attachment"
        : "outside-annotated-clauses";
    } else if (dependent.clauseIndexes.length > 0 && head.clauseIndexes.length > 0) {
      const common = dependent.clauseIndexes.some(index => head.clauseIndexes.includes(index));
      status = common ? "within-same-clause" : "crosses-clause-boundary";
    } else {
      status = "outside-annotated-clauses";
    }
    return Object.freeze({
      dependency: relation.dependency,
      dependentClauseIndexes: dependent.clauseIndexes,
      headClauseIndexes: head.clauseIndexes,
      status
    });
  }));
}

function prepareClauseEvidence(
  rawCandidate: unknown,
  sentence: LanguageSyntaxSentenceResult
): LanguageMorphosyntaxClauseEvidence | null | LanguageMorphosyntaxRelationsFailure {
  if (!isRecord(rawCandidate)) {
    return rejected("invalid-syntax-clause-candidate",
      "El candidato de cláusula no es un objeto verificable.");
  }
  const rawClauses = rawCandidate.clauses === undefined ? [] : rawCandidate.clauses;
  if (!Array.isArray(rawClauses) || rawClauses.length > 32) {
    return rejected("invalid-syntax-clause-spans",
      "Las cláusulas deben ser un array acotado de spans explícitos.");
  }

  const prepareSpan = (raw: unknown): LanguageMorphosyntaxClauseSpanEvidence | null => {
    if (!isRecord(raw) || typeof raw.text !== "string" || raw.text.length === 0 ||
        raw.text.length > 4096 || typeof raw.role !== "string" || raw.role.length === 0 ||
        raw.role.length > 128 || raw.role.trim() !== raw.role ||
        !safeInteger(raw.startUtf16) || !safeInteger(raw.endUtf16) ||
        raw.startUtf16 < sentence.startUtf16 || raw.endUtf16 > sentence.endUtf16 ||
        raw.endUtf16 <= raw.startUtf16 ||
        raw.endUtf16 - raw.startUtf16 !== raw.text.length) return null;
    const localStart = raw.startUtf16 - sentence.startUtf16;
    const localEnd = raw.endUtf16 - sentence.startUtf16;
    if (sentence.text.slice(localStart, localEnd) !== raw.text) return null;
    return Object.freeze({
      text: raw.text,
      role: raw.role,
      startUtf16: raw.startUtf16,
      endUtf16: raw.endUtf16
    });
  };

  const clauses: LanguageMorphosyntaxClauseSpanEvidence[] = [];
  for (const rawClause of rawClauses) {
    const clause = prepareSpan(rawClause);
    if (clause === null) {
      return rejected("syntax-clause-source-span-mismatch",
        "Un span de cláusula no coincide con el texto fuente y sus offsets UTF-16.");
    }
    clauses.push(clause);
  }

  // Clause spans may be nested, but must not cross one another.
  const ordered = [...clauses].sort((left, right) =>
    left.startUtf16 - right.startUtf16 || right.endUtf16 - left.endUtf16
  );
  let previousEnd = -1;
  for (const clause of ordered) {
    if (clause.startUtf16 < previousEnd && clause.endUtf16 > previousEnd) {
      return rejected("crossing-syntax-clause-spans",
        "Los spans de cláusula se cruzan sin anidarse.");
    }
    previousEnd = Math.max(previousEnd, clause.endUtf16);
  }

  let connector: LanguageMorphosyntaxClauseSpanEvidence | undefined;
  if (rawCandidate.connector !== undefined) {
    const prepared = prepareSpan(rawCandidate.connector);
    if (prepared === null) {
      return rejected("syntax-clause-connector-source-span-mismatch",
        "El conector no coincide con el texto fuente y sus offsets UTF-16.");
    }
    connector = prepared;
  }

  const relation = rawCandidate.relation;
  const construction = rawCandidate.construction;
  if (relation !== undefined &&
      (typeof relation !== "string" || !/^[a-z][a-z0-9:_-]{0,63}$/u.test(relation))) {
    return rejected("invalid-syntax-clause-relation",
      "La etiqueta de relación entre cláusulas no es válida.");
  }
  if (construction !== undefined &&
      (typeof construction !== "string" || construction.length === 0 ||
       construction.length > 128 || construction.trim() !== construction)) {
    return rejected("invalid-syntax-clause-construction",
      "La etiqueta de construcción sintáctica no es válida.");
  }

  const hasClauseEvidence = clauses.length > 0 || connector !== undefined;
  if (!hasClauseEvidence) return null;
  if (connector !== undefined && (relation === undefined || clauses.length === 0)) {
    return rejected("incomplete-syntax-clause-evidence",
      "Un conector explícito requiere una relación y spans de cláusula.");
  }

  const provenance = rawCandidate.provenance;
  if (!isRecord(provenance) ||
      typeof provenance.sourceReference !== "string" || provenance.sourceReference.length === 0 ||
      provenance.sourceReference.length > 2048 || provenance.sourceReference.trim() !== provenance.sourceReference ||
      typeof provenance.reviewEvidenceReference !== "string" || provenance.reviewEvidenceReference.length === 0 ||
      provenance.reviewEvidenceReference.length > 2048 || provenance.reviewEvidenceReference.trim() !== provenance.reviewEvidenceReference ||
      !Array.isArray(provenance.reviewerReferences) ||
      provenance.reviewerReferences.length !== 2 ||
      !provenance.reviewerReferences.every(item =>
        typeof item === "string" && item.length > 0 && item.length <= 128 && item.trim() === item) ||
      new Set(provenance.reviewerReferences).size !== 2 ||
      typeof provenance.reviewedAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(provenance.reviewedAt) ||
      !Number.isFinite(Date.parse(provenance.reviewedAt)) ||
      new Date(Date.parse(provenance.reviewedAt)).toISOString() !== provenance.reviewedAt ||
      typeof provenance.resourceSha256 !== "string" ||
      !/^[a-f0-9]{64}$/u.test(provenance.resourceSha256)) {
    return rejected("invalid-syntax-clause-provenance",
      "La evidencia de cláusula requiere procedencia y referencias de revisión verificables.");
  }

  const connectorAlignment = alignConnectorToClauses(connector, clauses);
  return Object.freeze({
    ...(relation === undefined ? {} : { relation }),
    ...(construction === undefined ? {} : { construction }),
    clauses: Object.freeze(clauses),
    ...(connector === undefined ? {} : { connector }),
    connectorClauseIndexes: connectorAlignment.clauseIndexes,
    connectorAlignmentStatus: connectorAlignment.status,
    dependencyAlignment: Object.freeze([]),
    provenance: Object.freeze({
      sourceReference: provenance.sourceReference,
      reviewEvidenceReference: provenance.reviewEvidenceReference,
      reviewerReferences: Object.freeze([...provenance.reviewerReferences]),
      reviewedAt: provenance.reviewedAt,
      resourceSha256: provenance.resourceSha256
    })
  });
}

/**
 * Reconciles one exact syntax sentence with optional exact morphology output.
 * All inputs originate from the approved package loaders and analyzers; this
 * boundary nevertheless validates spans and references before joining them.
 */
export function reconcileLanguageMorphosyntax(input: unknown): LanguageMorphosyntaxRelationsResult {
  try {
    if (!isRecord(input) ||
        Object.keys(input).some(key => !["languageTag", "sentence", "morphology"].includes(key)) ||
        typeof input.languageTag !== "string" ||
        !isRecord(input.sentence)) {
      return rejected("invalid-morphosyntax-input",
        "Se requieren un tag exacto, una oración sintáctica y, opcionalmente, un resultado morfológico.");
    }

    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") {
      return rejected("unsupported-morphosyntax-locale",
        "El tag lingüístico no está catalogado en RUNTIME-30.");
    }

    const sentence = input.sentence as unknown as LanguageSyntaxSentenceResult;
    if (!safeInteger(sentence.index) || !safeInteger(sentence.startUtf16) ||
        !safeInteger(sentence.endUtf16) || sentence.startUtf16 < 0 ||
        sentence.endUtf16 < sentence.startUtf16 || typeof sentence.text !== "string" ||
        sentence.endUtf16 - sentence.startUtf16 !== sentence.text.length ||
        !["analyzed", "ambiguous", "unmatched"].includes(sentence.status) ||
        !Array.isArray(sentence.candidates)) {
      return rejected("invalid-syntax-sentence",
        "La oración sintáctica tiene offsets, estado o candidatos inválidos.");
    }

    if (sentence.status === "unmatched") {
      if (sentence.candidates.length !== 0) {
        return rejected("syntax-status-candidate-mismatch",
          "Una oración marcada unmatched no puede contener candidatos sintácticos.");
      }
      return syntaxUnavailable(locale, sentence.startUtf16, sentence.text);
    }
    if (sentence.candidates.length === 0) {
      return rejected("missing-syntax-candidates",
        "Una oración analizada o ambigua debe conservar al menos un candidato.");
    }

    const morphologyBySpan = new Map<string, PreparedMorphologyToken>();
    let morphologyAvailable = false;
    if (input.morphology !== undefined) {
      if (!isRecord(input.morphology) ||
          !["complete", "partial", "unavailable", "rejected"].includes(String(input.morphology.status))) {
        return rejected("invalid-morphology-result", "El resultado morfológico no tiene un estado válido.");
      }
      if (input.morphology.status === "rejected") {
        return rejected("morphology-analysis-rejected",
          "No se puede reconciliar una entrada rechazada por el analizador morfológico.");
      }
      if (input.morphology.status === "complete" || input.morphology.status === "partial") {
        const language = input.morphology.language;
        if (!isRecord(language) || language.tag !== locale.canonicalTag ||
            !Array.isArray(input.morphology.tokens)) {
          return rejected("morphology-locale-or-token-mismatch",
            "La morfología debe pertenecer al mismo tag exacto y contener tokens.");
        }
        morphologyAvailable = true;
        for (const rawToken of input.morphology.tokens) {
          if (!isRecord(rawToken) ||
              !safeInteger(rawToken.startUtf16) || !safeInteger(rawToken.endUtf16) ||
              rawToken.startUtf16 < sentence.startUtf16 ||
              rawToken.endUtf16 > sentence.endUtf16 ||
              rawToken.endUtf16 <= rawToken.startUtf16 ||
              typeof rawToken.surfaceForm !== "string" ||
              rawToken.surfaceForm.length !== rawToken.endUtf16 - rawToken.startUtf16 ||
              !["analyzed", "ambiguous", "unmatched"].includes(String(rawToken.status)) ||
              !Array.isArray(rawToken.candidates)) {
            return rejected("invalid-morphology-token",
              "Un token morfológico tiene estado, texto o span inválido.");
          }
          const localStart = rawToken.startUtf16 - sentence.startUtf16;
          const localEnd = rawToken.endUtf16 - sentence.startUtf16;
          if (sentence.text.slice(localStart, localEnd) !== rawToken.surfaceForm) {
            return rejected("morphology-source-span-mismatch",
              "El span morfológico no coincide exactamente con el texto de la oración.");
          }
          const analyses: PreparedMorphologyAnalysis[] = [];
          for (const candidate of rawToken.candidates) {
            if (!isRecord(candidate) || typeof candidate.upos !== "string" ||
                candidate.upos.length === 0 || !isRecord(candidate.features)) {
              return rejected("invalid-morphology-candidate",
                "Una lectura morfológica debe contener UPOS y un mapa FEATS válido.");
            }
            const features: Record<string, readonly string[]> = {};
            for (const [featureName, rawValues] of Object.entries(candidate.features)) {
              if (!/^[A-Z][A-Za-z0-9]*$/u.test(featureName) ||
                  !Array.isArray(rawValues) || rawValues.length === 0 ||
                  !rawValues.every(value => typeof value === "string" && value.length > 0)) {
                return rejected("invalid-morphology-feature-map",
                  "Un mapa morfológico FEATS contiene una categoría o valores inválidos.");
              }
              features[featureName] = Object.freeze([...new Set(rawValues)].sort());
            }
            analyses.push(Object.freeze({
              upos: candidate.upos,
              features: Object.freeze(features)
            }));
          }
          const candidateUpos = analyses.map(analysis => analysis.upos);
          if (rawToken.status === "analyzed" && analyses.length === 0) {
            return rejected("missing-morphology-analysis",
              "Un token morfológico analyzed debe conservar al menos una lectura.");
          }
          const key = rawToken.startUtf16 + ":" + rawToken.endUtf16 + ":" + rawToken.surfaceForm;
          if (morphologyBySpan.has(key)) {
            return rejected("duplicate-morphology-span",
              "Hay más de un resultado morfológico para el mismo span de token.");
          }
          morphologyBySpan.set(key, Object.freeze({
            startUtf16: rawToken.startUtf16,
            endUtf16: rawToken.endUtf16,
            surfaceForm: rawToken.surfaceForm,
            status: rawToken.status as PreparedMorphologyToken["status"],
            candidateUpos: Object.freeze([...new Set(candidateUpos)].sort()),
            analyses: Object.freeze(analyses)
          }));
        }
      }
    }

    const candidateProfiles: LanguageMorphosyntaxCandidateProfile[] = [];
    let dependencyCount = 0;
    let consistentCount = 0;
    let ambiguousCount = 0;
    let conflictCount = 0;
    let unverifiedCount = 0;

    for (const rawCandidate of sentence.candidates) {
      if (!isRecord(rawCandidate) || typeof rawCandidate.entryId !== "string" ||
          rawCandidate.entryId.length === 0 || typeof rawCandidate.annotationKind !== "string" ||
          !Array.isArray(rawCandidate.tokens) || !Array.isArray(rawCandidate.dependencies)) {
        return rejected("invalid-syntax-candidate",
          "Un candidato sintáctico no cumple el contrato de tokens y dependencias.");
      }
      const clauseEvidence = prepareClauseEvidence(rawCandidate, sentence);
      if (clauseEvidence !== null && "status" in clauseEvidence) return clauseEvidence;
      const syntaxTokens = new Map<number, PreparedSyntaxToken>();
      for (const rawToken of rawCandidate.tokens) {
        if (!isRecord(rawToken) || !safeInteger(rawToken.id) || rawToken.id <= 0 ||
            !safeInteger(rawToken.startUtf16) || !safeInteger(rawToken.endUtf16) ||
            rawToken.startUtf16 < sentence.startUtf16 ||
            rawToken.endUtf16 > sentence.endUtf16 ||
            rawToken.endUtf16 <= rawToken.startUtf16 ||
            typeof rawToken.text !== "string" ||
            rawToken.text.length !== rawToken.endUtf16 - rawToken.startUtf16 ||
            typeof rawToken.upos !== "string" || rawToken.upos.length === 0 ||
            syntaxTokens.has(rawToken.id)) {
          return rejected("invalid-syntax-token",
            "Un token sintáctico tiene ID, categoría o span inválido.");
        }
        const localStart = rawToken.startUtf16 - sentence.startUtf16;
        const localEnd = rawToken.endUtf16 - sentence.startUtf16;
        if (sentence.text.slice(localStart, localEnd) !== rawToken.text) {
          return rejected("syntax-source-span-mismatch",
            "El span sintáctico no coincide exactamente con el texto de la oración.");
        }
        syntaxTokens.set(rawToken.id, {
          id: rawToken.id,
          startUtf16: rawToken.startUtf16,
          endUtf16: rawToken.endUtf16,
          text: rawToken.text,
          upos: rawToken.upos
        });
      }

      const relations: LanguageMorphosyntaxDependencyRelation[] = [];
      const seenDependencies = new Set<string>();
      for (const rawDependency of rawCandidate.dependencies) {
        if (!isRecord(rawDependency) || !safeInteger(rawDependency.dependentId) ||
            !safeInteger(rawDependency.headId) || rawDependency.dependentId <= 0 ||
            rawDependency.headId < 0 || rawDependency.headId === rawDependency.dependentId ||
            typeof rawDependency.relation !== "string" ||
            rawDependency.relation.length === 0 ||
            !syntaxTokens.has(rawDependency.dependentId) ||
            (rawDependency.headId !== 0 && !syntaxTokens.has(rawDependency.headId))) {
          return rejected("invalid-syntax-dependency",
            "Una dependencia referencia tokens inexistentes o contiene IDs/relación inválidos.");
        }
        const dependencyKey = rawDependency.dependentId + ":" +
          rawDependency.headId + ":" + rawDependency.relation;
        if (seenDependencies.has(dependencyKey)) {
          return rejected("duplicate-syntax-dependency",
            "El candidato repite una misma dependencia.");
        }
        seenDependencies.add(dependencyKey);
        const dependent = reconcileToken(
          syntaxTokens.get(rawDependency.dependentId) as PreparedSyntaxToken,
          morphologyBySpan
        );
        const head = rawDependency.headId === 0
          ? Object.freeze({ kind: "root" as const })
          : reconcileToken(
              syntaxTokens.get(rawDependency.headId) as PreparedSyntaxToken,
              morphologyBySpan
            );
        const status = relationStatus(dependent, head);
        const dependentSyntax = syntaxTokens.get(rawDependency.dependentId) as PreparedSyntaxToken;
        const headSyntax = rawDependency.headId === 0
          ? null
          : syntaxTokens.get(rawDependency.headId) as PreparedSyntaxToken;
        const featureCompatibilityChecks = featureCompatibilityForDependency(
          rawDependency.relation,
          dependentSyntax,
          headSyntax,
          morphologyBySpan
        );
        const headPredicateFeatures = headSyntax === null
          ? null
          : predicateFeatureEvidenceForToken(headSyntax, morphologyBySpan);
        const dependency = Object.freeze({
          dependentId: rawDependency.dependentId,
          headId: rawDependency.headId,
          relation: rawDependency.relation
        });
        relations.push(Object.freeze({
          dependency, dependent, head, status, featureCompatibilityChecks, headPredicateFeatures
        }));
        dependencyCount++;
        if (status === "consistent") consistentCount++;
        else if (status === "ambiguous") ambiguousCount++;
        else if (status === "conflict") conflictCount++;
        else unverifiedCount++;
      }

      const clauseEvidenceWithDependencies = clauseEvidence === null
        ? null
        : Object.freeze({
            ...clauseEvidence,
            dependencyAlignment: alignDependenciesToClauses(relations, clauseEvidence.clauses)
          });
      const hasPartialClauseAlignment =
        (clauseEvidenceWithDependencies?.dependencyAlignment.some(item =>
          item.status === "partial-token-overlap"
        ) ?? false) ||
        clauseEvidenceWithDependencies?.connectorAlignmentStatus === "partial-clause-overlap";
      const candidateComplete = !hasPartialClauseAlignment && relations.length > 0 &&
        relations.every(relation =>
          relation.status === "consistent" &&
          relation.featureCompatibilityChecks.every(check =>
            check.status === "consistent" || check.status === "not-applicable"
          )
        );
      candidateProfiles.push(Object.freeze({
        syntaxEntryId: rawCandidate.entryId,
        annotationKind: rawCandidate.annotationKind,
        status: candidateComplete ? "complete" : "partial",
        clauseEvidence: clauseEvidenceWithDependencies,
        relations: Object.freeze(relations),
        coverage: Object.freeze({
          dependencyCount: relations.length,
          consistentCount: relations.filter(item => item.status === "consistent").length,
          ambiguousCount: relations.filter(item => item.status === "ambiguous").length,
          conflictCount: relations.filter(item => item.status === "conflict").length,
          unverifiedCount: relations.filter(item => item.status === "unverified").length,
          complete: candidateComplete
        })
      }));
    }

    const complete = sentence.status === "analyzed" &&
      candidateProfiles.length === 1 &&
      candidateProfiles.every(candidate => candidate.coverage.complete);
    const warnings: string[] = [];
    if (!morphologyAvailable) warnings.push("morphology-resource-not-available-for-cross-check");
    if (sentence.status === "ambiguous" || candidateProfiles.length > 1) {
      warnings.push("multiple-reviewed-syntax-analyses-preserved");
    }
    if (dependencyCount === 0) warnings.push("syntax-candidate-has-no-dependency-edges");
    if (unverifiedCount > 0) warnings.push("some-dependency-endpoints-lack-exact-morphology-evidence");
    if (candidateProfiles.some(candidate =>
      candidate.clauseEvidence?.dependencyAlignment.some(item =>
        item.status === "partial-token-overlap"
      )
    )) warnings.push("some-dependency-tokens-partially-overlap-clause-boundaries");
    if (candidateProfiles.some(candidate =>
      candidate.clauseEvidence?.connectorAlignmentStatus === "partial-clause-overlap"
    )) warnings.push("some-clause-connectors-partially-overlap-clause-boundaries");
    if (ambiguousCount > 0) warnings.push("morphology-or-syntax-evidence-remains-ambiguous");
    if (conflictCount > 0) warnings.push("syntax-and-morphology-upos-evidence-conflicts");
    const featureChecks = candidateProfiles.flatMap(candidate =>
      candidate.relations.flatMap(relation => relation.featureCompatibilityChecks)
    );
    if (featureChecks.some(check => check.status === "conflict")) {
      warnings.push("explicit-morphology-feature-values-conflict-across-dependency-endpoints");
    }
    if (featureChecks.some(check => check.status === "ambiguous")) {
      warnings.push("explicit-morphology-feature-compatibility-remains-ambiguous");
    }
    if (featureChecks.some(check => check.status === "unverified")) {
      warnings.push("some-dependency-feature-comparisons-lack-bilateral-annotations");
    }

    return Object.freeze({
      schemaVersion: LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION,
      engineVersion: LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION,
      operation: "reconcile-language-morphosyntax",
      status: complete ? "complete" : "partial",
      language: Object.freeze({
        tag: locale.canonicalTag,
        baseLanguage: locale.baseLanguage,
        resolution: "exact-variant"
      }),
      source: Object.freeze({
        startUtf16: sentence.startUtf16,
        endUtf16: sentence.endUtf16,
        textLengthUtf16: sentence.text.length
      }),
      candidates: Object.freeze(candidateProfiles),
      coverage: Object.freeze({
        syntaxCandidateCount: candidateProfiles.length,
        dependencyCount,
        consistentCount,
        ambiguousCount,
        conflictCount,
        unverifiedCount,
        complete
      }),
      warnings: Object.freeze(warnings),
      limitations: LIMITATIONS
    });
  } catch {
    return rejected("morphosyntax-processing-failed",
      "No se pudo reconciliar de forma segura la evidencia morfológica y sintáctica.");
  }
}
