export * from "./contracts.js";
export * from "./text-quality.js";
export * from "./style-metrics.js";
export * from "./finding-taxonomy.js";
export * from "./narrative-context.js";
export * from "./narrative-entity-mentions-adapter.js";
export * from "./narrative-pronoun-antecedent-adapter.js";
export * from "./narrative-descriptive-reference-adapter.js";

import type { EngineAreaAdapter } from "./contracts.js";
import { LITERARY_QUALITY_VERSION } from "./text-quality.js";
import { SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS } from "./literary-handler-adapters.js";
import { validateLiteraryOperationRequest } from "./literary-operation-dispatcher.js";
export * from "./literary-operation-dispatcher.js";

/** Capacidades realmente conectadas al registro de handlers integrado. */
export const literaryQualityAdapter: EngineAreaAdapter = Object.freeze({
  areaId: "literary-quality",
  version: LITERARY_QUALITY_VERSION,
  contractVersion: "1.0.0",
  getCapabilities: () => SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS,
  validateRequest: validateLiteraryOperationRequest
});
export * from "./narrative-propositions.js";
export * from "./narrative-relationship-audit.js";
export * from "./narrative-timeline.js";
export * from "./narrative-timeline-finding-adapter.js";
export * from "./character-motivation-audit.js";
export * from "./character-motivation-goal-alignment-audit.js";
export * from "./character-motivation-goal-finding-adapter.js";
export * from "./character-motivation-finding-adapter.js";
export * from "./character-action-audit.js";
export * from "./character-action-finding-adapter.js";
export * from "./narrative-perspective-source-adapter.js";
export * from "./narrative-perspective-audit.js";
export * from "./narrative-perspective-finding-adapter.js";
export * from "./character-knowledge-audit.js";
export * from "./character-knowledge-finding-adapter.js";
export * from "./character-memory-audit.js";
export * from "./character-memory-finding-adapter.js";
export * from "./character-relationship-audit.js";
export * from "./character-development-audit.js";
export * from "./character-dialogue-audit.js";
export * from "./character-dialogue-finding-adapter.js";
export * from "./dialogue-quality-audit.js";
export * from "./dialogue-quality-finding-adapter.js";
export * from "./conversation-flow-audit.js";
export * from "./conversation-flow-finding-adapter.js";
export * from "./narrative-exposition-audit.js";
export * from "./narrative-exposition-finding-adapter.js";
export * from "./narrative-context-gap-audit.js";
export * from "./narrative-context-gap-finding-adapter.js";
export * from "./narrative-preparation-audit.js";
export * from "./narrative-open-thread-finding-adapter.js";
export * from "./narrative-subplot-audit.js";
export * from "./narrative-causality-audit.js";
export * from "./narrative-rhythm-audit.js";
export * from "./narrative-rhythm-finding-adapter.js";
export * from "./narrative-conflict-audit.js";
export * from "./character-narrative-agency-audit.js";
export * from "./character-narrative-agency-finding-adapter.js";
export * from "./character-goal-decision-audit.js";
export * from "./character-goal-decision-finding-adapter.js";
export * from "./character-conflict-interaction-audit.js";
export * from "./character-conflict-interaction-finding-adapter.js";
export * from "./character-consequence-propagation-audit.js";
export * from "./narrative-thread-impact-audit.js";
export * from "./narrative-global-coherence-audit.js";
export * from "./character-consequence-finding-adapter.js";
export * from "./narrative-thread-impact-finding-adapter.js";
export * from "./narrative-causality-finding-adapter.js";
export * from "./narrative-conflict-finding-adapter.js";
export * from "./narrative-preparation-finding-adapter.js";
export * from "./narrative-subplot-finding-adapter.js";

export * from "./character-relationship-finding-adapter.js";

export * from "./character-development-finding-adapter.js";



export * from "./narrative-pronoun-finding-adapter.js";

export * from "./narrative-descriptive-finding-adapter.js";

export * from "./literary-operation-executor.js";

export * from "./literary-document-resolver.js";

export * from "./literary-handler-context.js";

export * from "./literary-handler-adapters.js";

export * from "./editorial-finding-batch.js";

export * from "./finding-adapter-contract.js";

export * from "./editorial-finding-report.js";

export * from "./narrative-object-continuity-audit.js";

export * from "./narrative-object-finding-adapter.js";

export * from "./narrative-object-event-batch-adapter.js";

export * from "./narrative-global-coherence-transport.js";
export * from "./multilingual-surface-analysis.js";
export * from "./multilingual-corpus-readiness.js";
export * from "./multilingual-interpretation-evaluation.js";
export * from "./multilingual-variant-interpretation-evaluation.js";

export * from "./multilingual-corpus-target-variants.js";

export * from "./multilingual-corpus-target-readiness.js";

export * from "./multilingual-corpus-area1-jsonl-adapter.js";

export * from "./multilingual-text-integrity.js";
export * from "./multilingual-source-intake.js";
export * from "./multilingual-punctuation-analysis.js";
export * from "./multilingual-locale-context.js";

export * from "./multilingual-gold-annotation.js";

export * from "./multilingual-locale-review-catalog.js";

export * from "./multilingual-locale-guideline-coverage.js";

export * from "./multilingual-source-intake-batch.js";

export * from "./multilingual-human-response-receipt.js";

export * from "./multilingual-linguistic-review.js";

export * from "./multilingual-corpus-admission.js";

export * from "./narrative-signal-analysis.js";

export * from "./narrative-event-entity-linking.js";

export * from "./narrative-temporal-relation-candidates.js";

export * from "./narrative-document-continuity.js";

export * from "./narrative-pronoun-continuity-context.js";

export * from "./narrative-pronoun-dialogue-bridge.js";

export * from "./narrative-pronoun-event-context.js";

export * from "./narrative-identity-claim-audit.js";
export * from "./narrative-pronoun-context-fusion.js";
export * from "./narrative-pronoun-document-trail.js";
export * from "./narrative-indirect-reference-evidence.js";
export * from "./narrative-pronoun-descriptive-context.js";
export * from "./narrative-descriptive-reference-trails.js";
export * from "./narrative-character-denomination-audit.js";
export * from "./narrative-character-role-timeline.js";
export * from "./narrative-character-relation-timeline.js";
export * from "./narrative-character-context-dossiers.js";
export * from "./narrative-event-context-graph.js";
export * from "./narrative-event-consequence-bridge.js";
export * from "./narrative-storyline-context.js";
export * from "./narrative-work-context.js";

export * from "./narrative-cross-document-causal-links.js";
export * from "./narrative-project-character-knowledge-context.js";
export * from "./narrative-cross-document-identity-review.js";
export * from "./narrative-identity-continuity.js";
export * from "./narrative-cross-document-character-dossiers.js";
export * from "./narrative-indirect-reference-continuity.js";
export * from "./narrative-cross-document-reference-context.js";
export * from "./narrative-denomination-transition-review.js";
export * from "./narrative-descriptive-evolution.js";
export * from "./narrative-character-knowledge-evolution.js";
export * from "./narrative-knowledge-transmission.js";
export * from "./narrative-epistemic-divergence.js";
export * from "./narrative-epistemic-trajectories.js";
export * from "./narrative-global-epistemic-coherence.js";

export * from "./narrative-reference-chain-context.js";

export * from "./narrative-reference-chain-cycle-audit.js";

export * from "./narrative-reference-relation-comparison.js";

export * from "./narrative-global-reference-coherence.js";

export * from "./narrative-cross-document-event-trace.js";

export * from "./narrative-event-chain-audit.js";

export * from "./narrative-event-epistemic-bridge.js";

export * from "./narrative-event-character-state-bridge.js";

export * from "./narrative-cross-document-character-evolution.js";

export * from "./narrative-character-timeline-comparison.js";

export * from "./narrative-character-state-synthesis.js";

export * from "./narrative-proposition-scope-audit.js";

export * from "./multilingual-negation-candidates.js";

export * from "./multilingual-modality-candidates.js";

export * from "./multilingual-proposition-cue-linker.js";

export * from "./multilingual-proposition-operator-audit.js";

export * from "./multilingual-predicate-frame-audit.js";

export * from "./multilingual-proposition-frame-integration.js";

export * from "./multilingual-dependency-relation-audit.js";

export * from "./multilingual-clause-relation-audit.js";

export * from "./multilingual-clause-graph-audit.js";

export * from "./multilingual-proposition-entity-bridge.js";

export * from "./multilingual-entity-dependency-bridge.js";

export * from "./multilingual-event-participant-bridge.js";

export * from "./multilingual-event-frame-concordance.js";

export * from "./multilingual-document-interpretation-ledger.js";

export * from "./multilingual-sentence-units.js";

export * from "./multilingual-connective-candidates.js";

export * from "./multilingual-clause-fragment-candidates.js";

export * from "./multilingual-verbal-form-candidates.js";

export * from "./multilingual-verb-fragment-linker.js";

export * from "./multilingual-fragment-cue-audit.js";

export * from "./multilingual-verb-frame-bridge.js";

export * from "./multilingual-document-understanding.js";
export * from "./multilingual-document-reading-context.js";
export * from "./multilingual-dialogue-attribution-candidates.js";
export * from "./multilingual-pronoun-reference-candidates.js";

export * from "./multilingual-causal-fragment-bridge.js";
export * from "./multilingual-project-understanding.js";
export * from "./narrative-dialogue-speaker-candidates.js";
export * from "./narrative-dialogue-reference-context.js";
export * from "./multilingual-gold-disagreement-audit.js";
export * from "./multilingual-gold-adjudication-readiness.js";
export * from "./multilingual-clause-hypothesis-audit.js";
export * from "./multilingual-interpretation-coverage-audit.js";

export * from "./narrative-project-dialogue-context.js";

export * from "./narrative-event-dialogue-bridge.js";

export * from "./narrative-project-dialogue-exchange-audit.js";

export * from "./narrative-dialogue-knowledge-alignment.js";

export * from "./narrative-retrospective-reframing-audit.js";

export * from "./narrative-claim-perspective-audit.js";

export * from "./narrative-event-interpretation-synthesis.js";

export * from "./narrative-character-arc-synthesis.js";
export * from "./multilingual-morphosyntax-candidate-analysis.js";
export * from "./multilingual-pragmatic-figurative-candidate-analysis.js";
export * from "./multilingual-contextual-lexical-sense-analysis.js";
export * from "./multilingual-lexical-relation-candidate-analysis.js";
export * from "./multilingual-comprehension-candidate-pipeline.js";

export * from "./narrative-work-document-order.js";

export * from "./narrative-cross-document-temporal-audit.js";

export * from "./narrative-work-chronology-synthesis.js";

export * from "./narrative-knowledge-editorial-order-adapter.js";

export * from "./narrative-knowledge-chronology-bridge.js";

export * from "./narrative-character-state-chronology-bridge.js";

export * from "./narrative-project-continuity-synthesis.js";

export * from "./narrative-causal-chronology-bridge.js";

export * from "./narrative-dialogue-participant-wire-adapter.js";

export * from "./narrative-character-evolution-integration.js";

export * from "./narrative-neural-engine.js";
export * from "./narrative-neural-training-budget.js";

export * from "./narrative-neural-evidence-adapter.js";

export * from "./narrative-neural-multitask-training.js";

export * from "./narrative-neural-sequence-engine.js";
export * from "./narrative-neural-joint-memory-training.js";
export * from "./narrative-neural-relation-pair-adapter.js";
export * from "./narrative-neural-sequence-evidence-adapter.js";

export * from "./narrative-neural-external-package.js";

export * from "./narrative-neural-sequence-multitask-training.js";

export * from "./narrative-neural-calibration-scoring.js";


export * from "./narrative-neural-relation-pair-engine.js";
export * from "./narrative-neural-relation-evidence-adapter.js";
export * from "./narrative-neural-relation-human-gold-evaluation.js";
export * from "./narrative-neural-human-gold-evaluation.js";

export * from "./narrative-neural-human-gold-memory-evaluation.js";
export * from "./narrative-neural-task-diagnostics.js";
