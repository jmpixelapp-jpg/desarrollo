import type { OperationRequest } from "./contracts.js";
import {
  analyzeTextQuality,
  type TextQualityInput
} from "./text-quality.js";
import {
  analyzeStyleMetrics,
  type StyleMetricsInput
} from "./style-metrics.js";
import {
  adaptNarrativeEntityMentions,
  type NarrativeEntityMentionsAdapterResult
} from "./narrative-entity-mentions-adapter.js";
import type { LiteraryHandlerContext } from "./literary-handler-context.js";
import type {
  LiteraryOperationHandler,
  LiteraryOperationHandlerRegistry
} from "./literary-operation-dispatcher.js";

/** Operaciones con handlers integrados en el registro snapshot-first de esta carpeta. */
export const SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS = Object.freeze([
  "text-quality",
  "style-metrics",
  "narrative-entity-recurrence"
] as const);

function requireSingleDocumentContext(
  request: OperationRequest,
  context: unknown
): { context: LiteraryHandlerContext; document: LiteraryHandlerContext["documents"][number] } {
  if (!context || typeof context !== "object" ||
      !Array.isArray((context as LiteraryHandlerContext).documents)) {
    throw new TypeError("La operación requiere un LiteraryHandlerContext con snapshots resueltos.");
  }
  const handlerContext = context as LiteraryHandlerContext;
  if (handlerContext.requestId !== request.requestId) {
    throw new RangeError("El requestId del contexto no coincide con la solicitud.");
  }
  if (handlerContext.documents.length !== 1) {
    throw new RangeError("La operación requiere exactamente un documentId; no se selecciona un documento implícitamente.");
  }
  const document = handlerContext.documents[0];
  if (!document || document.projectId !== request.projectId ||
      document.documentId !== request.documentIds[0]) {
    throw new RangeError("El snapshot no coincide con el proyecto y documentId solicitados.");
  }
  return { context: handlerContext, document };
}

const textQualityHandler: LiteraryOperationHandler = (request, context) => {
  const { document } = requireSingleDocumentContext(request, context);
  const input: TextQualityInput = {
    ...document,
    requestId: request.requestId
  };
  const result = analyzeTextQuality(input);
  // El executor conserva el estado parcial explícito del auditor; no debe
  // convertir una salida truncada en una ejecución completa.
  return result.status === "partial"
    ? {
        executionStatus: "partial" as const,
        data: result,
        warnings: [...result.warnings],
        omissions: [...result.omissions]
      }
    : result;
};

const narrativeEntityRecurrenceHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  const narrative = handlerContext.narrative;
  if (!narrative) {
    throw new TypeError("narrative-entity-recurrence requiere el DTO explícito de Carpeta 2.");
  }
  if (!narrative.documentIds.includes(document.documentId)) {
    throw new RangeError("El DTO de Carpeta 2 no declara el documentId solicitado.");
  }
  if (!Object.prototype.hasOwnProperty.call(narrative.payload, "entityMentionDiscovery")) {
    throw new TypeError("El payload de Carpeta 2 debe incluir entityMentionDiscovery.");
  }
  const minOccurrences = request.options?.minOccurrences;
  if (minOccurrences !== undefined &&
      (!Number.isSafeInteger(minOccurrences) || (minOccurrences as number) < 2 ||
       (minOccurrences as number) > 10_000)) {
    throw new RangeError("options.minOccurrences debe ser un entero entre 2 y 10.000.");
  }
  const result: NarrativeEntityMentionsAdapterResult = adaptNarrativeEntityMentions({
    requestId: request.requestId,
    snapshot: document,
    discovery: narrative.payload.entityMentionDiscovery,
    ...(minOccurrences === undefined ? {} : { minOccurrences: minOccurrences as number })
  });
  return result.status === "partial"
    ? {
        executionStatus: "partial" as const,
        data: result,
        warnings: [...result.warnings],
        omissions: [...result.omissions]
      }
    : result;
};

const styleMetricsHandler: LiteraryOperationHandler = (request, context) => {
  const { document } = requireSingleDocumentContext(request, context);
  const input: StyleMetricsInput = {
    ...document,
    requestId: request.requestId
  };
  return analyzeStyleMetrics(input);
};

/**
 * Registro parcial explícito: solo conecta auditorías que ya tienen un
 * contrato de entrada comprobado. Las demás 25 operaciones permanecen
 * ausentes y el dispatcher las rechaza sin fallback.
 */
export function createSnapshotLiteraryHandlerRegistry(): LiteraryOperationHandlerRegistry {
  return Object.freeze({
    "text-quality": textQualityHandler,
    "style-metrics": styleMetricsHandler,
    "narrative-entity-recurrence": narrativeEntityRecurrenceHandler
  });
}
