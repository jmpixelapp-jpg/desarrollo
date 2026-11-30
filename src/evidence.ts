import type {
  DocumentSnapshot,
  EngineLanguage,
  OperationRequest,
  SourceFormat,
  TextEvidence
} from "./contracts.js";

export const MAX_DOCUMENT_TEXT_UNITS = 2_000_000;
export const MAX_EVIDENCE_EXCERPT_UNITS = 10_000;
export const MAX_REQUEST_DOCUMENTS = 1_000;
export const MAX_REQUEST_OPTIONS_DEPTH = 16;
export const MAX_REQUEST_OPTIONS_ARRAY_ITEMS = 10_000;
export const MAX_REQUEST_OPTIONS_NODES = 100_000;
export const MAX_REQUEST_OPTIONS_STRING_UNITS = 2_000_000;

const LANGUAGES: readonly EngineLanguage[] = ["es", "pt", "en", "und"];
const SOURCE_FORMATS: readonly SourceFormat[] = [
  "txt", "md", "epub", "pdf", "docx", "html", "unknown"
];

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

interface JsonValidationBudget {
  nodes: number;
  stringUnits: number;
}

/**
 * Valida un árbol de datos JSON sin leer propiedades mediante acceso normal.
 * Rechaza getters/setters, huecos, propiedades extra, símbolos y prototipos
 * ejecutables; las referencias compartidas son válidas, los ciclos no.
 */
function isJsonValue(
  value: unknown,
  stack: WeakSet<object>,
  depth: number,
  budget: JsonValidationBudget
): boolean {
  if (depth > MAX_REQUEST_OPTIONS_DEPTH) return false;
  budget.nodes += 1;
  if (budget.nodes > MAX_REQUEST_OPTIONS_NODES) return false;

  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") {
    budget.stringUnits += value.length;
    return budget.stringUnits <= MAX_REQUEST_OPTIONS_STRING_UNITS;
  }
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object" || stack.has(value)) return false;

  let prototype: object | null;
  try {
    prototype = Object.getPrototypeOf(value);
  } catch {
    return false;
  }

  stack.add(value);
  try {
    if (Array.isArray(value)) {
      if (prototype !== Array.prototype ||
          value.length > MAX_REQUEST_OPTIONS_ARRAY_ITEMS) return false;

      const keys = Reflect.ownKeys(value);
      // Una matriz JSON ordinaria solo tiene sus índices y la propiedad length.
      if (keys.length !== value.length + 1 ||
          keys.some(key => typeof key !== "string")) return false;

      for (let index = 0; index < value.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (!descriptor || descriptor.enumerable !== true ||
            !Object.hasOwn(descriptor, "value") ||
            !isJsonValue(descriptor.value, stack, depth + 1, budget)) return false;
      }
      return true;
    }

    if (prototype !== Object.prototype && prototype !== null) return false;
    const keys = Reflect.ownKeys(value);
    for (const key of keys) {
      if (typeof key !== "string" || key.length > 256) return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || descriptor.enumerable !== true ||
          !Object.hasOwn(descriptor, "value")) return false;

      budget.stringUnits += key.length;
      if (budget.stringUnits > MAX_REQUEST_OPTIONS_STRING_UNITS ||
          !isJsonValue(descriptor.value, stack, depth + 1, budget)) return false;
    }
    return true;
  } catch {
    // Objetos hostiles (incluidos proxies que fallan al inspeccionarse) no se aceptan.
    return false;
  } finally {
    stack.delete(value);
  }
}
function requireIdentifier(value: unknown, label: string, maxLength = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new Error(label + " inválido.");
  }
}

export function validateDocumentSnapshot(value: unknown): asserts value is DocumentSnapshot {
  if (!isRecord(value)) throw new Error("La instantánea documental debe ser un objeto plano.");

  requireIdentifier(value.projectId, "projectId");
  requireIdentifier(value.documentId, "documentId");
  if (!Number.isSafeInteger(value.revision) || (value.revision as number) < 0) {
    throw new Error("La revisión documental debe ser un entero seguro no negativo.");
  }
  if (typeof value.text !== "string" || value.text.length > MAX_DOCUMENT_TEXT_UNITS) {
    throw new Error("El texto documental supera el límite o no es una cadena.");
  }
  if (!LANGUAGES.includes(value.language as EngineLanguage)) {
    throw new Error("Idioma documental no admitido.");
  }
  if (!SOURCE_FORMATS.includes(value.sourceFormat as SourceFormat)) {
    throw new Error("Formato de origen documental no admitido.");
  }
  if (value.title !== undefined &&
      (typeof value.title !== "string" || value.title.length > 500)) {
    throw new Error("El título documental no es válido.");
  }
}

export function validateOperationRequest(value: unknown): asserts value is OperationRequest {
  if (!isRecord(value)) throw new Error("La solicitud de operación debe ser un objeto plano.");
  if (!isJsonValue(value, new WeakSet<object>(), 0, { nodes: 0, stringUnits: 0 })) {
    throw new Error("La solicitud debe contener exclusivamente datos JSON serializables y acotados.");
  }
  requireIdentifier(value.requestId, "requestId");
  requireIdentifier(value.projectId, "projectId");
  requireIdentifier(value.operation, "operation", 120);

  if (!Array.isArray(value.documentIds) ||
      value.documentIds.length < 1 ||
      value.documentIds.length > MAX_REQUEST_DOCUMENTS) {
    throw new Error("La solicitud debe identificar entre 1 y 1000 documentos.");
  }
  const ids = new Set<string>();
  for (const id of value.documentIds) {
    requireIdentifier(id, "documentId");
    if (ids.has(id)) throw new Error("La solicitud contiene documentIds duplicados.");
    ids.add(id);
  }

  if (value.options !== undefined) {
    if (!isRecord(value.options) || !isJsonValue(value.options, new WeakSet<object>(), 0)) {
      throw new Error("options debe contener exclusivamente datos JSON serializables y acotados.");
    }
  }

  if (value.budgets !== undefined) {
    if (!isRecord(value.budgets)) throw new Error("budgets debe ser un objeto plano.");
    const allowed: Readonly<Record<string, number>> = {
      maxTextUnits: MAX_DOCUMENT_TEXT_UNITS,
      maxItems: 10_000,
      maxDurationMs: 120_000
    };
    for (const [key, budget] of Object.entries(value.budgets)) {
      const ceiling = allowed[key];
      if (ceiling === undefined || !Number.isSafeInteger(budget) ||
          (budget as number) < 1 || (budget as number) > ceiling) {
        throw new Error("Presupuesto desconocido o fuera de límites: " + key + ".");
      }
    }
  }
}

/** Comprueba que la evidencia pertenece exactamente a la revisión y al texto recibidos. */
export function validateTextEvidence(
  snapshot: DocumentSnapshot,
  value: unknown
): asserts value is TextEvidence {
  validateDocumentSnapshot(snapshot);
  if (!isRecord(value)) throw new Error("La evidencia debe ser un objeto plano.");

  if (value.documentId !== snapshot.documentId ||
      value.revision !== snapshot.revision ||
      !Number.isSafeInteger(value.start) ||
      !Number.isSafeInteger(value.end) ||
      (value.start as number) < 0 ||
      (value.end as number) <= (value.start as number) ||
      (value.end as number) > snapshot.text.length ||
      typeof value.excerpt !== "string" ||
      value.excerpt.length > MAX_EVIDENCE_EXCERPT_UNITS ||
      value.end !== (value.start as number) + value.excerpt.length) {
    throw new Error("La evidencia pertenece a otra revisión, tiene offsets inválidos o supera el límite.");
  }
  if (value.status !== undefined) {
    if (value.status !== "stale") throw new Error("Estado histórico de evidencia desconocido.");
    throw new Error("Una evidencia obsoleta no puede respaldar una afirmación de la revisión vigente.");
  }
  if (snapshot.text.slice(value.start as number, value.end as number) !== value.excerpt) {
    throw new Error("El fragmento de evidencia no coincide literalmente con el texto de origen.");
  }
}

export function createTextEvidence(
  snapshot: DocumentSnapshot,
  start: number,
  end: number
): TextEvidence {
  validateDocumentSnapshot(snapshot);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end <= start || end > snapshot.text.length ||
      end - start > MAX_EVIDENCE_EXCERPT_UNITS) {
    throw new Error("Rango de evidencia fuera de los límites permitidos.");
  }
  const evidence: TextEvidence = {
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end,
    excerpt: snapshot.text.slice(start, end)
  };
  validateTextEvidence(snapshot, evidence);
  return evidence;
}
