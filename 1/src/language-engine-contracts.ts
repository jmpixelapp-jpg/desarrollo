/**
 * RUNTIME-30 — contratos neutrales para los tres motores cooperantes.
 *
 * Este módulo define el límite tipado entre motores. No implementa un modelo
 * neuronal ni convierte puntuaciones en probabilidades. Cada motor debe
 * entregar evidencia trazable y el reconciliador debe conservar alternativas.
 */

export type Runtime30EngineKind = "statistical" | "neural" | "linguistic-specialist";

export type Runtime30Layer =
  | "orthography"
  | "morphology"
  | "syntax"
  | "semantics"
  | "grammatical-relations"
  | "semantic-relations"
  | "pragmatics"
  | "idioms"
  | "cultural-pragmatics"
  | "ambiguity"
  | "integration";

export type Runtime30EvidenceStatus =
  | "supported"
  | "candidate"
  | "contradicted"
  | "abstained"
  | "unavailable";

export interface Runtime30Span {
  /** UTF-16 offsets, matching the current TypeScript runtime APIs. */
  readonly start: number;
  readonly end: number;
}

export interface Runtime30Evidence<TPayload = unknown> {
  readonly evidenceId: string;
  readonly engine: Runtime30EngineKind;
  readonly engineVersion: string;
  readonly languageTag: string;
  readonly layer: Runtime30Layer;
  readonly status: Runtime30EvidenceStatus;
  readonly span?: Runtime30Span;
  readonly payload: TPayload;
  /** Raw ranking score; it is not a probability unless explicitly calibrated. */
  readonly score?: number;
  readonly scoreMeaning: string;
  readonly sourceKind: "project-owned" | "authorized-statistical-profile" | "ai-reference" | "runtime-observation";
  readonly resourceVersion?: string;
  readonly provenance: readonly string[];
  readonly alternatives?: readonly TPayload[];
  readonly uncertainty?: string;
  readonly abstentionReason?: string;
}

export interface Runtime30EngineRequest {
  readonly text: string;
  readonly languageTag: string;
  readonly contextBefore?: string;
  readonly contextAfter?: string;
  readonly requestedLayers: readonly Runtime30Layer[];
}

export interface Runtime30EngineResponse {
  readonly engine: Runtime30EngineKind;
  readonly engineVersion: string;
  readonly evidence: readonly Runtime30Evidence[];
  readonly diagnostics: readonly string[];
}

export interface Runtime30StatisticalEngine {
  readonly kind: "statistical";
  analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse>;
}

export interface Runtime30NeuralEngine {
  readonly kind: "neural";
  readonly modelId: string;
  readonly modelVersion: string;
  analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse>;
}

export interface Runtime30LinguisticSpecialistEngine {
  readonly kind: "linguistic-specialist";
  analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse>;
}

export interface Runtime30EngineBundle {
  readonly statistical: Runtime30StatisticalEngine;
  readonly neural?: Runtime30NeuralEngine;
  readonly linguisticSpecialist: Runtime30LinguisticSpecialistEngine;
}

export interface Runtime30ReconciliationResult {
  /** All evidence is retained; reconciliation must not erase disagreement. */
  readonly evidence: readonly Runtime30Evidence[];
  readonly selectedEvidenceIds: readonly string[];
  readonly unresolvedEvidenceIds: readonly string[];
  readonly status: "resolved" | "ambiguous" | "insufficient-evidence";
  readonly explanation: string;
}

/**
 * Conservative baseline reconciliation contract.
 *
 * It deliberately does not pick a winner from raw scores. Evidence is resolved
 * only when exactly one supported item exists and no supported contradiction
 * exists for the same layer and overlapping span. Otherwise it remains
 * ambiguous or insufficient. Domain-specific linguistic reconciliation can
 * refine this policy without dropping the original evidence ledger.
 */
export function reconcileRuntime30Evidence(
  evidence: readonly Runtime30Evidence[],
): Runtime30ReconciliationResult {
  const supported = evidence.filter((item) => item.status === "supported");
  const contradicted = evidence.filter((item) => item.status === "contradicted");
  const conflicts = new Set<string>();

  // Evidence from different layers is complementary, not contradictory.
  // Only readings for the same language/layer and overlapping spans compete.
  for (let leftIndex = 0; leftIndex < supported.length; leftIndex++) {
    const left = supported[leftIndex];
    if (left === undefined) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < supported.length; rightIndex++) {
      const right = supported[rightIndex];
      if (right === undefined) continue;
      if (sameEvidenceScope(left, right) && spansOverlap(left.span, right.span)) {
        conflicts.add(left.evidenceId);
        conflicts.add(right.evidenceId);
      }
    }
    for (const counter of contradicted) {
      if (sameEvidenceScope(left, counter) && spansOverlap(left.span, counter.span)) {
        conflicts.add(left.evidenceId);
        conflicts.add(counter.evidenceId);
      }
    }
  }

  if (conflicts.size > 0) {
    return {
      evidence,
      selectedEvidenceIds: [],
      unresolvedEvidenceIds: evidence.map((item) => item.evidenceId),
      status: "ambiguous",
      explanation: "Competing readings or contradictory evidence overlap within the same language and analysis layer; all evidence remains unresolved.",
    };
  }

  if (supported.length > 0) {
    const selectedIds = supported.map((item) => item.evidenceId);
    const selected = new Set(selectedIds);
    return {
      evidence,
      selectedEvidenceIds: selectedIds,
      unresolvedEvidenceIds: evidence
        .filter((item) => !selected.has(item.evidenceId))
        .map((item) => item.evidenceId),
      status: "resolved",
      explanation: "All supported evidence is non-conflicting within its language, layer and span; independent layers may be selected together.",
    };
  }

  return {
    evidence,
    selectedEvidenceIds: [],
    unresolvedEvidenceIds: evidence.map((item) => item.evidenceId),
    status: "insufficient-evidence",
    explanation: "No evidence reached supported status; abstention is preserved.",
  };
}

function sameEvidenceScope(left: Runtime30Evidence, right: Runtime30Evidence): boolean {
  return left.layer === right.layer && left.languageTag === right.languageTag;
}

function spansOverlap(left?: Runtime30Span, right?: Runtime30Span): boolean {
  if (left === undefined || right === undefined) return true;
  return left.start < right.end && right.start < left.end;
}
