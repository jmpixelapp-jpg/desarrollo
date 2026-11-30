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
export type CompleteLiteraryOperationHandlerRegistry =
  Readonly<Record<LiteraryOperationId, LiteraryOperationHandler>>;

const SUPPORTED_OPERATIONS: ReadonlySet<string> = new Set(LITERARY_OPERATION_IDS);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Creates an isolated immutable copy of JSON-like request data.
 * A handler must never receive mutable references owned by the caller.
 */
function cloneAndFreeze(value: unknown, ancestors: WeakSet<object>, depth = 0): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("options solo admite números finitos.");
    return value;
  }
  if (typeof value !== "object") {
    throw new TypeError("options solo admite valores JSON: null, boolean, string, número finito, arreglo u objeto simple.");
  }
  if (depth > 64) throw new RangeError("options supera la profundidad máxima de 64 niveles.");
  if (ancestors.has(value)) throw new TypeError("options no puede contener referencias circulares.");

  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  if (array ? prototype !== Array.prototype : prototype !== Object.prototype && prototype !== null) {
    throw new TypeError("options solo admite objetos simples y arreglos serializables.");
  }
  if (Reflect.ownKeys(value).some(key => typeof key === "symbol")) {
    throw new TypeError("options no admite propiedades Symbol.");
  }

  ancestors.add(value);
  let copy: unknown;
  if (array) {
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Object.keys(descriptors).filter(key => key !== "length");
    if (keys.length !== value.length) {
      throw new TypeError("options no admite arreglos dispersos ni propiedades adicionales.");
    }
    const items: unknown[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !("value" in descriptor) || descriptor.enumerable !== true) {
        throw new TypeError("options no admite huecos ni accesores en arreglos.");
      }
      items.push(cloneAndFreeze(descriptor.value, ancestors, depth + 1));
    }
    copy = items;
  } else {
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const entries: [string, unknown][] = [];
    for (const key of Object.keys(descriptors)) {
      const descriptor = descriptors[key];
      if (descriptor === undefined) {
        throw new TypeError("options contiene un descriptor inexistente.");
      }
      if (!("value" in descriptor) || descriptor.enumerable !== true) {
        throw new TypeError("options no admite accesores ni propiedades no enumerables.");
      }
      entries.push([key, cloneAndFreeze(descriptor.value, ancestors, depth + 1)]);
    }
    copy = Object.fromEntries(entries);
  }
  ancestors.delete(value);
  return Object.freeze(copy);
}

/** Validates and freezes a complete host registry without invoking any handler. */
export function createLiteraryOperationHandlerRegistry(
  handlers: Readonly<Record<string, unknown>>
): CompleteLiteraryOperationHandlerRegistry {
  if (!isRecord(handlers)) throw new TypeError("handlers debe ser un objeto plano de handlers.");
  const unknown = Object.keys(handlers).filter(key => !SUPPORTED_OPERATIONS.has(key));
  if (unknown.length > 0) {
    throw new RangeError("El registro contiene operaciones desconocidas: " + unknown.join(", ") + ".");
  }
  const missing = LITERARY_OPERATION_IDS.filter(id =>
    !Object.prototype.hasOwnProperty.call(handlers, id) ||
    typeof handlers[id] !== "function"
  );
  if (missing.length > 0) {
    throw new RangeError("Faltan handlers válidos para: " + missing.join(", ") + ".");
  }
  const registry = {} as Record<LiteraryOperationId, LiteraryOperationHandler>;
  for (const id of LITERARY_OPERATION_IDS) {
    registry[id] = handlers[id] as LiteraryOperationHandler;
  }
  return Object.freeze(registry);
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
