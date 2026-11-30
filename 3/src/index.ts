export * from "./contracts.js";
export * from "./text-quality.js";
export * from "./style-metrics.js";
export * from "./finding-taxonomy.js";
export * from "./narrative-context.js";
export * from "./narrative-entity-mentions-adapter.js";
export * from "./narrative-pronoun-antecedent-adapter.js";
export * from "./narrative-descriptive-reference-adapter.js";

import type { EngineAreaAdapter, OperationRequest } from "./contracts.js";
import { LITERARY_QUALITY_VERSION } from "./text-quality.js";

/** IDs de operaciones respaldadas por funciones exportadas y pruebas del paquete. */
const CAPABILITIES = Object.freeze([
  "text-quality",
  "style-metrics",
  "narrative-assertion-recurrence",
  "narrative-relationship-audit",
  "narrative-timeline-audit",
  "character-motivation-audit",
  "character-action-audit",
  "character-knowledge-audit",
  "character-memory-audit",
  "character-relationship-audit",
  "character-development-audit",
  "character-dialogue-audit",
  "dialogue-quality-audit",
  "conversation-flow-audit",
  "narrative-exposition-audit",
  "narrative-context-gap-audit",
  "narrative-preparation-audit",
  "narrative-subplot-audit",
  "narrative-causality-audit",
  "narrative-rhythm-audit",
  "narrative-conflict-audit",
  "character-narrative-agency-audit",
  "character-goal-decision-audit",
  "character-conflict-interaction-audit",
  "character-consequence-propagation-audit",
  "narrative-thread-impact-audit",
  "narrative-global-coherence-audit"
] as const);
const SUPPORTED_OPERATIONS: ReadonlySet<string> = new Set(CAPABILITIES);

export const literaryQualityAdapter: EngineAreaAdapter = Object.freeze({
  areaId: "literary-quality",
  version: LITERARY_QUALITY_VERSION,
  contractVersion: "1.0.0",
  getCapabilities: () => CAPABILITIES,
  validateRequest(request: OperationRequest): void {
    if (!request || typeof request !== "object") throw new TypeError("La solicitud es obligatoria.");
    if (typeof request.requestId !== "string" || !request.requestId.trim()) {
      throw new TypeError("requestId debe ser un texto no vacío.");
    }
    if (typeof request.projectId !== "string" || !request.projectId.trim()) {
      throw new TypeError("projectId debe ser un texto no vacío.");
    }
    if (!Array.isArray(request.documentIds) || request.documentIds.length === 0 ||
        request.documentIds.some(id => typeof id !== "string" || !id.trim())) {
      throw new TypeError("documentIds debe contener al menos un identificador válido.");
    }
    if (typeof request.operation !== "string" ||
        !SUPPORTED_OPERATIONS.has(request.operation)) {
      throw new RangeError("La operación no está implementada por literary-quality: " + String(request.operation) + ".");
    }
  }
});
export * from "./narrative-propositions.js";
export * from "./narrative-relationship-audit.js";
export * from "./narrative-timeline.js";
export * from "./character-motivation-audit.js";
export * from "./character-action-audit.js";
export * from "./character-knowledge-audit.js";
export * from "./character-memory-audit.js";
export * from "./character-relationship-audit.js";
export * from "./character-development-audit.js";
export * from "./character-dialogue-audit.js";
export * from "./dialogue-quality-audit.js";
export * from "./conversation-flow-audit.js";
export * from "./narrative-exposition-audit.js";
export * from "./narrative-context-gap-audit.js";
export * from "./narrative-preparation-audit.js";
export * from "./narrative-subplot-audit.js";
export * from "./narrative-causality-audit.js";
export * from "./narrative-rhythm-audit.js";
export * from "./narrative-conflict-audit.js";
export * from "./character-narrative-agency-audit.js";
export * from "./character-goal-decision-audit.js";
export * from "./character-conflict-interaction-audit.js";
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
