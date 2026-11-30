import type { OperationRequest } from "./contracts.js";

export const LITERARY_OPERATION_IDS = Object.freeze([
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

export type LiteraryOperationId = typeof LITERARY_OPERATION_IDS[number];
export type LiteraryOperationHandler = (request: OperationRequest) => unknown | Promise<unknown>;
export type LiteraryOperationHandlerRegistry =
  Readonly<Partial<Record<LiteraryOperationId, LiteraryOperationHandler>>>;

const SUPPORTED_OPERATIONS: ReadonlySet<string> = new Set(LITERARY_OPERATION_IDS);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Creates an isolated immutable copy of JSON-like request data.
 * A handler must never receive mutable references owned by the caller.
 */
function cloneAndFreeze(value: unknown, ancestors: WeakSet<object>, depth = 0): unknown {
  if (value === null || typeof value !== "object") return value;
  if (depth > 64) throw new RangeError("options supera la profundidad máxima de 64 niveles.");
  if (ancestors.has(value)) throw new TypeError("options no puede contener referencias circulares.");

  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) {
    throw new TypeError("options solo admite objetos simples y arreglos serializables.");
  }

  ancestors.add(value);
  const copy: unknown = Array.isArray(value)
    ? value.map(item => cloneAndFreeze(item, ancestors, depth + 1))
    : Object.fromEntries(Object.entries(value).map(([key, item]) => [
        key, cloneAndFreeze(item, ancestors, depth + 1)
      ]));
  ancestors.delete(value);
  return Object.freeze(copy);
}

/** Valida una única solicitud sin ejecutar ninguna operación. */
export function validateLiteraryOperationRequest(request: OperationRequest): void {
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
  if (request.options !== undefined && !isRecord(request.options)) {
    throw new TypeError("options debe ser un objeto de opciones.");
  }
  if (request.budgets !== undefined) {
    if (!isRecord(request.budgets)) throw new TypeError("budgets debe ser un objeto.");
    for (const [key, value] of Object.entries(request.budgets)) {
      if (!["maxTextUnits", "maxItems", "maxDurationMs"].includes(key) ||
          !Number.isSafeInteger(value) || (value as number) < 1) {
        throw new RangeError("budgets." + key + " debe ser un entero positivo admitido.");
      }
    }
  }
}

function freezeRequest(request: OperationRequest): OperationRequest {
  const options = request.options === undefined
    ? undefined
    : cloneAndFreeze(request.options, new WeakSet<object>()) as Record<string, unknown>;
  return Object.freeze({
    requestId: request.requestId,
    projectId: request.projectId,
    documentIds: Object.freeze([...request.documentIds]),
    operation: request.operation,
    ...(options === undefined ? {} : { options }),
    ...(request.budgets === undefined ? {} : { budgets: Object.freeze({ ...request.budgets }) })
  });
}

/**
 * Dispatches exactly the requested operation to its registered handler.
 * No other handler is inspected or invoked and no implicit analysis is started.
 * Nested options are copied and frozen before crossing the handler boundary.
 */
export function dispatchLiteraryOperation(
  request: OperationRequest,
  handlers: LiteraryOperationHandlerRegistry
): unknown | Promise<unknown> {
  validateLiteraryOperationRequest(request);
  if (!handlers || typeof handlers !== "object" || Array.isArray(handlers)) {
    throw new TypeError("handlers debe ser un registro de operaciones.");
  }
  const operation = request.operation as LiteraryOperationId;
  if (!Object.prototype.hasOwnProperty.call(handlers, operation) ||
      typeof handlers[operation] !== "function") {
    throw new RangeError("No hay un handler registrado para la operación solicitada: " + operation + ".");
  }
  return (handlers[operation] as LiteraryOperationHandler)(freezeRequest(request));
}
