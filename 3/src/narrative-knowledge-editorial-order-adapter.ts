import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { NarrativeWorkDocumentOrderReport } from "./narrative-work-document-order.js";
import type { NarrativeKnowledgeEvolutionDocumentOrder } from "./narrative-character-knowledge-evolution.js";

export const NARRATIVE_KNOWLEDGE_EDITORIAL_ORDER_ADAPTER_VERSION = "0.1.0" as const;

/**
 * Adapta el orden editorial validado de una obra al contrato longitudinal de
 * conocimiento y memoria. Rechaza órdenes parciales: no inventa posiciones.
 */
export function buildNarrativeKnowledgeEvolutionDocumentOrders(input: {
  readonly work: NarrativeWorkContextReport;
  readonly editorialOrder: NarrativeWorkDocumentOrderReport;
}): readonly NarrativeKnowledgeEvolutionDocumentOrder[] {
  const { work, editorialOrder } = input ?? {};
  if (!work || work.version !== "0.1.0" || !Array.isArray(work.documents) ||
      !editorialOrder || editorialOrder.version !== "0.1.0" || !Array.isArray(editorialOrder.orderedDocuments) ||
      !Array.isArray(editorialOrder.missingDocumentIds)) {
    throw new TypeError("Se requieren contexto de obra y orden editorial validados.");
  }
  if (work.projectId !== editorialOrder.projectId) throw new RangeError("El orden editorial pertenece a otro proyecto.");
  if (editorialOrder.status !== "complete" || editorialOrder.missingDocumentIds.length !== 0 ||
      editorialOrder.orderedDocuments.length !== work.documents.length) {
    throw new RangeError("La evolución longitudinal requiere un orden editorial completo; no se asignan posiciones a documentos ausentes.");
  }
  const documents = new Map(work.documents.map(document => [document.documentId, document]));
  if (documents.size !== work.documents.length) throw new RangeError("El inventario de la obra contiene documentos duplicados.");
  const seen = new Set<string>(); const orders = new Set<number>();
  const result: NarrativeKnowledgeEvolutionDocumentOrder[] = [];
  for (const entry of editorialOrder.orderedDocuments) {
    const document = documents.get(entry.documentId);
    if (!document || seen.has(entry.documentId)) throw new RangeError("El orden editorial contiene un documento ajeno o duplicado.");
    if (document.revision !== entry.revision) throw new RangeError("La revisión editorial no coincide con la revisión vigente de la obra.");
    if (!Number.isSafeInteger(entry.documentOrder) || entry.documentOrder < 0 || orders.has(entry.documentOrder)) throw new RangeError("Las posiciones editoriales deben ser enteras, no negativas y únicas.");
    seen.add(entry.documentId); orders.add(entry.documentOrder);
    result.push(Object.freeze({ documentId: entry.documentId, revision: entry.revision, documentOrder: entry.documentOrder }));
  }
  if (seen.size !== documents.size) throw new RangeError("El orden editorial no cubre exactamente el inventario de la obra.");
  return Object.freeze(result);
}