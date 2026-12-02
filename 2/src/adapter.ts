import type { EngineAreaAdapter, OperationRequest } from "./contracts.js";
import { validateOperationRequest } from "./evidence.js";

const CAPABILITIES: readonly string[] = Object.freeze([
  "assertion-recurrence.verbatim-sentence",
  "entity-mention-linking.exact-catalog",
  "descriptive-mention-candidates.apposition",
  "descriptive-reference-linking.approved-profiles",
  "pronoun-antecedent-candidates.explicit-references",
  "pronoun-antecedent-candidates.dialogue-participant-assignments",
  "narrative-dialogue-participant-resolution.versioned-envelope-adapter",
  "narrative-dialogue-participant-resolution.host-invocation",
  "narrative-dialogue-participant-resolution.absolute-utf16-span-input",
  "narrative-domain-extraction-audit.host-invocation",
  "narrative-domain-extraction-audit.evidence-coverage-not-semantic-completeness",
  "relative-clause-candidates.explicit-incises",
  "relative-clause-candidates.parenthetical-and-restrictive",
  "shared-subject-candidates.coordinated-predicates",
  "verbal-ellipsis-candidates.prepositional-gapping",
  "implicit-subject-candidates.first-person-onset",
  "implicit-subject-candidates.coordinated-first-person",
  "implicit-subject-candidates.subordinate-first-person",
  "implicit-subject-candidates.principal-subordinate-feature-relations",
  "narrative-extractor-registry.versioned-metadata",
  "narrative-execution-planner.dag-plan-only",
  "narrative-execution-runner.explicit-handler-dispatch",
  "narrative-execution-runner.first-party-handlers",
  "narrative-execution-runner.stage-resource-accounting",
  "narrative-runtime-consumer-audit.versioned-map",
  "narrative-execution-cost-summary.measured-stage-metrics",
  "narrative-object-event-review.explicit-decision-gated",
  "narrative-object-event-review.versioned-dag-decisions",
  "narrative-object-event-mentions.object-action-cooccurrence",
  "narrative-action-relations.explicit-shared-predicate-alignment",
  "narrative-action-relations.candidate-only",
  "narrative-action-relations.explicit-human-review",
  "narrative-action-relations.reviewed-accept-reject-pending",
  "narrative-graph.reviewed-action-object-associations",
  "narrative-graph.evidence-preserving-document-projection",
  "narrative-graph.project-scoped-multi-document-aggregation",
  "narrative-graph.reference-deduplication-by-project-and-kind",
  "narrative-graph.append-only-versioned-history",
  "narrative-graph.document-revision-deltas",
  "narrative-graph.idempotent-history-append",
  "narrative-graph.transactional-host-storage-port",
  "narrative-graph.reviewed-object-events",
  "narrative-graph.object-event-evidence-and-provenance",
  "narrative-graph.multi-document-object-event-aggregation",
  "narrative-graph.project-scoped-reference-deduplication",
  "narrative-graph.versioned-cross-family-envelope.programmatic",
  "source-surface.scalar-script-and-direction-signals",
  "source-surface.grapheme-spans-utf16",
  "source-surface.document-structure",
  "source-surface.orthographic-unit-candidates",
  "source-surface.quote-boundaries",
  "source-surface.numeric-sequences",
  "source-surface.punctuation-spans"
]);

const INPUT_CONTRACTS: readonly string[] = Object.freeze([
  "canonical-text-document.v1.0.0",
  "canonical-book.v1.0.0",
  "canonical-epub-import.v1.0.0",
  "narrative-domain-extraction-audit-evidence.v1.0.0",
  "narrative-object-catalog.v1.0.0",
  "narrative-object-action-lexicon.v1.0.0",
  "narrative-object-context-markers.v1.0.0",
  "narrative-object-event-review-decisions.v1.0.0",
  "narrative.object-event-reviews.v1.0.0",
  "narrative.object-event-graph-projections.v1.0.0",
  "narrative.action-relation-graph-projections.v1.0.0",
  "narrative.action-relation-graphs.v1.0.0",
  "narrative.action-relation-graph-history-state.v1.0.0",
  "narrative.action-relation-review-decisions.v1.0.0",
  "narrative.action-relation-reviews.v1.0.0",
  "narrative.source-document-snapshot-set.v1.0.0"
]);

export class NarrativeIntelligenceAdapter implements EngineAreaAdapter {
  readonly areaId = "narrative-intelligence" as const;
  readonly version = "0.12.28";
  readonly contractVersion = "1.0.0" as const;

  getCapabilities(): readonly string[] {
    return CAPABILITIES;
  }

  getInputContracts(): readonly string[] {
    return INPUT_CONTRACTS;
  }

  validateRequest(request: OperationRequest): void {
    validateOperationRequest(request);
    if (request.operation !== "verbatim-assertion-recurrence" &&
        request.operation !== "entity-mention-linking" &&
        request.operation !== "descriptive-mention-candidates" &&
        request.operation !== "descriptive-reference-linking" &&
        request.operation !== "pronoun-antecedent-candidates" &&
        request.operation !== "relative-clause-candidates" &&
        request.operation !== "shared-subject-candidates" &&
        request.operation !== "verbal-ellipsis-candidates" &&
        request.operation !== "implicit-subject-candidates" &&
        request.operation !== "narrative-entity-recurrence" &&
        request.operation !== "narrative-assertion-recurrence" &&
        request.operation !== "narrative-object-event-mentions" &&
        request.operation !== "narrative-object-event-review" &&
        request.operation !== "narrative-action-relations" &&
        request.operation !== "narrative-action-relation-review" &&
        request.operation !== "narrative-action-relation-graph-projection" &&
        request.operation !== "narrative-action-relation-graph-aggregation" &&
        request.operation !== "narrative-action-relation-graph-history" &&
        request.operation !== "narrative-object-event-graph-projection" &&
        request.operation !== "narrative-object-event-graph-aggregation" &&
        request.operation !== "source-surface-acquisition" &&
        request.operation !== "narrative-execution-plan" &&
        request.operation !== "narrative-execution-run" &&
        request.operation !== "narrative-built-in-handlers" &&
        request.operation !== "narrative-domain-extraction-audit") {
      throw new Error("Operación narrativa no disponible en esta versión: " + request.operation + ".");
    }
  }
}
