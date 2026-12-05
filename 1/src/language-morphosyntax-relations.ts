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

export const LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION = "0.2.0" as const;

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
  readonly evidenceStatus: LanguageMorphosyntaxEvidenceStatus;
}

export interface LanguageMorphosyntaxDependencyRelation {
  /** The original reviewed dependency annotation is preserved verbatim. */
  readonly dependency: LanguageSyntaxDependency;
  readonly dependent: LanguageMorphosyntaxTokenEvidence;
  readonly head: LanguageMorphosyntaxTokenEvidence | { readonly kind: "root" };
  readonly status: LanguageMorphosyntaxEvidenceStatus;
  /** Advisory comparison of explicit UD FEATS values for selected dependency types. */
  readonly featureCompatibilityChecks: readonly LanguageMorphosyntaxFeatureCompatibility[];
}

export interface LanguageMorphosyntaxCandidateProfile {
  readonly syntaxEntryId: string;
  readonly annotationKind: string;
  readonly status: "complete" | "partial";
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
  "Las comprobaciones de número/persona en nsubj y de número/género/caso en amod o det son diagnósticos conservadores, no reglas universales ni pruebas de agramaticalidad; solo usan rasgos anotados a ambos lados.",
  "Las lecturas morfológicas y las anotaciones sintácticas ambiguas se conservan. Un desacuerdo se marca como ambiguo o conflictivo y nunca se resuelve por mayoría.",
  "Un rasgo no verificable indica ausencia de evidencia comparable; no equivale a una relación falsa ni a un error del texto.",
  "Esta capa no infiere roles semánticos, causalidad, significado contextual, idiomatismos, pragmática ni comprensión narrativa."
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
        const dependency = Object.freeze({
          dependentId: rawDependency.dependentId,
          headId: rawDependency.headId,
          relation: rawDependency.relation
        });
        relations.push(Object.freeze({
          dependency, dependent, head, status, featureCompatibilityChecks
        }));
        dependencyCount++;
        if (status === "consistent") consistentCount++;
        else if (status === "ambiguous") ambiguousCount++;
        else if (status === "conflict") conflictCount++;
        else unverifiedCount++;
      }

      const candidateComplete = relations.length > 0 &&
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
