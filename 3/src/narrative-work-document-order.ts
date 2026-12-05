import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_WORK_DOCUMENT_ORDER_VERSION = "0.1.0" as const;

export interface NarrativeWorkDocumentOrderInput {
  readonly documentId: string;
  readonly revision: number;
  /** Posición editorial explícita; no representa cronología diegética. */
  readonly documentOrder: number;
}

export interface NarrativeWorkDocumentOrderEntry extends NarrativeWorkDocumentOrderInput {
  readonly language: string;
  readonly title?: string;
}

export interface NarrativeWorkDocumentOrderReport {
  readonly version: typeof NARRATIVE_WORK_DOCUMENT_ORDER_VERSION;
  readonly projectId: string;
  readonly status: "complete" | "partial";
  readonly orderedDocuments: readonly NarrativeWorkDocumentOrderEntry[];
  readonly missingDocumentIds: readonly string[];
  readonly counts: Readonly<{
    expectedDocuments: number;
    orderedDocuments: number;
    missingDocuments: number;
  }>;
  readonly limitations: readonly string[];
}

function requireId(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(field + " debe ser un identificador canónico.");
  }
}

/**
 * Valida el orden editorial completo o parcial de los documentos de una obra.
 * Nunca deriva el orden desde títulos, IDs, nombres de archivo o el orden de entrada.
 */
export function buildNarrativeWorkDocumentOrder(input: {
  readonly work: NarrativeWorkContextReport;
  readonly orders: readonly NarrativeWorkDocumentOrderInput[];
}): NarrativeWorkDocumentOrderReport {
  if (!input?.work || input.work.version !== "0.1.0" ||
      !Array.isArray(input.work.documents) || !Array.isArray(input.orders)) {
    throw new TypeError("Se requieren un contexto de obra y una lista de órdenes documentales.");
  }
  const { work, orders } = input;
  requireId(work.projectId, "projectId");
  if (work.documents.length === 0 || work.documents.length > 10_000 || orders.length > 10_000) {
    throw new RangeError("La obra debe contener entre 1 y 10.000 documentos y órdenes.");
  }

  const documents = new Map<string, NarrativeWorkContextReport["documents"][number]>();
  for (const document of work.documents) {
    if (!document || typeof document !== "object") throw new TypeError("Documento de obra inválido.");
    requireId(document.documentId, "documentId");
    if (!Number.isSafeInteger(document.revision) || document.revision < 0 ||
        typeof document.language !== "string" || !document.language.trim()) {
      throw new TypeError("Metadatos documentales inválidos.");
    }
    if (documents.has(document.documentId)) throw new RangeError("documentId duplicado en la obra.");
    documents.set(document.documentId, document);
  }

  const seenOrders = new Set<number>();
  const ordered = new Map<string, NarrativeWorkDocumentOrderEntry>();
  for (const [index, order] of orders.entries()) {
    if (!order || typeof order !== "object") throw new TypeError("orders[" + index + "] inválido.");
    requireId(order.documentId, "orders.documentId");
    if (!Number.isSafeInteger(order.revision) || order.revision < 0 ||
        !Number.isSafeInteger(order.documentOrder) || order.documentOrder < 0) {
      throw new TypeError("La revisión y el orden editorial deben ser enteros no negativos.");
    }
    const document = documents.get(order.documentId);
    if (!document) throw new RangeError("El orden referencia un documento ajeno a la obra.");
    if (document.revision !== order.revision) throw new RangeError("El orden referencia una revisión documental distinta.");
    if (ordered.has(order.documentId)) throw new RangeError("Un documento no puede recibir más de un orden editorial.");
    if (seenOrders.has(order.documentOrder)) throw new RangeError("Dos documentos no pueden compartir el mismo orden editorial.");
    seenOrders.add(order.documentOrder);
    ordered.set(order.documentId, Object.freeze({
      documentId: order.documentId,
      revision: order.revision,
      documentOrder: order.documentOrder,
      language: document.language,
      ...(document.title !== undefined ? { title: document.title } : {})
    }));
  }

  const orderedDocuments = [...ordered.values()].sort((a, b) =>
    a.documentOrder - b.documentOrder || a.documentId.localeCompare(b.documentId));
  const missingDocumentIds = [...documents.keys()].filter(id => !ordered.has(id)).sort();
  return Object.freeze({
    version: NARRATIVE_WORK_DOCUMENT_ORDER_VERSION,
    projectId: work.projectId,
    status: missingDocumentIds.length === 0 ? "complete" : "partial",
    orderedDocuments: Object.freeze(orderedDocuments),
    missingDocumentIds: Object.freeze(missingDocumentIds),
    counts: Object.freeze({
      expectedDocuments: documents.size,
      orderedDocuments: orderedDocuments.length,
      missingDocuments: missingDocumentIds.length
    }),
    limitations: Object.freeze([
      "documentOrder representa exclusivamente el orden editorial declarado; no establece el tiempo de la historia.",
      "La función no infiere orden a partir del título, ID, nombre de archivo, fecha de recepción ni posición de entrada.",
      "Un informe partial no debe utilizarse como secuencia global completa; los documentos ausentes quedan explícitos.",
      "El orden debe proceder de metadatos editoriales autorizados y verificables.",
      "La cronología interna, las retrospecciones y las líneas temporales alternativas requieren relaciones narrativas independientes."
    ])
  });
}
