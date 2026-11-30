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
import { aggregateEditorialFindingBatches, type EditorialFindingBatchSourceInput } from "./editorial-finding-batch.js";
import { createPrioritizedEditorialReport } from "./editorial-finding-report.js";
import { auditNarrativePerspectives, type NarrativePerspectiveEventInput } from "./narrative-perspective-audit.js";
import {
  adaptNarrativeOpenThreadReportToEditorialFindings,
  type UpstreamOpenThreadAuditReport
} from "./narrative-open-thread-finding-adapter.js";
import {
  analyzeNarrativeAssertionRecurrence,
  type NarrativeAssertionReferenceInput
} from "./narrative-propositions.js";
import type {
  LiteraryOperationHandler,
  LiteraryOperationHandlerRegistry
} from "./literary-operation-dispatcher.js";

/** Operaciones con handlers integrados en el registro snapshot-first de esta carpeta. */
export const SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS = Object.freeze([
  "text-quality",
  "style-metrics",
  "narrative-entity-recurrence",
  "narrative-assertion-recurrence",
  "narrative-perspective-audit",
  "narrative-open-thread-findings",
  "editorial-prioritized-report"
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

const narrativeAssertionRecurrenceHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  const narrative = handlerContext.narrative;
  if (!narrative) {
    throw new TypeError("narrative-assertion-recurrence requiere el DTO explícito de Carpeta 2.");
  }
  if (!narrative.documentIds.includes(document.documentId)) {
    throw new RangeError("El DTO de Carpeta 2 no declara el documentId solicitado.");
  }
  const discovery = narrative.payload.assertionDiscovery;
  if (!discovery || typeof discovery !== "object" || Array.isArray(discovery)) {
    throw new TypeError("El payload de Carpeta 2 debe incluir assertionDiscovery.");
  }
  const dto = discovery as Record<string, unknown>;
  if (dto.status !== "complete" && dto.status !== "partial") {
    throw new TypeError("assertionDiscovery.status debe ser complete o partial.");
  }
  if (!Array.isArray(dto.references) || dto.references.length > 10_000) {
    throw new TypeError("assertionDiscovery.references debe ser una lista de hasta 10.000 elementos.");
  }
  const readMessages = (value: unknown, label: string): string[] => {
    if (!Array.isArray(value) || value.length > 1_000 ||
        value.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
      throw new TypeError(label + " debe ser una lista acotada de mensajes.");
    }
    return value as string[];
  };
  const upstreamWarnings = readMessages(dto.warnings, "assertionDiscovery.warnings");
  const upstreamOmissions = readMessages(dto.omissions, "assertionDiscovery.omissions");
  const minOccurrences = request.options?.minOccurrences;
  if (minOccurrences !== undefined &&
      (!Number.isSafeInteger(minOccurrences) || (minOccurrences as number) < 2 ||
       (minOccurrences as number) > 10_000)) {
    throw new RangeError("options.minOccurrences debe ser un entero entre 2 y 10.000.");
  }
  const report = analyzeNarrativeAssertionRecurrence({
    requestId: request.requestId,
    snapshot: document,
    references: dto.references as NarrativeAssertionReferenceInput[],
    ...(minOccurrences === undefined ? {} : { minOccurrences: minOccurrences as number })
  });
  const partial = dto.status === "partial" || report.excludedAmbiguousReferences > 0;
  const omissions = [...upstreamOmissions];
  if (report.excludedAmbiguousReferences > 0) {
    omissions.push("Se excluyeron " + report.excludedAmbiguousReferences +
      " referencias de afirmaciones ambiguas.");
  }
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    source: Object.freeze({
      status: dto.status,
      warnings: Object.freeze(upstreamWarnings),
      omissions: Object.freeze(omissions)
    }),
    report
  });
  return partial
    ? {
        executionStatus: "partial" as const,
        data,
        warnings: [...upstreamWarnings],
        omissions
      }
    : data;
};


const narrativePerspectiveAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { document } = requireSingleDocumentContext(request, context);
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("narrative-perspective-audit requiere options.events como lista explícita de anotaciones.");
  }
  const report = auditNarrativePerspectives({
    requestId: request.requestId,
    snapshot: document,
    events: events as NarrativePerspectiveEventInput[]
  });
  const partial = report.excludedAmbiguousEvents > 0 || report.excludedUnorderedEvents > 0;
  const warnings = report.excludedUnorderedEvents > 0
    ? ["Se excluyeron " + report.excludedUnorderedEvents + " eventos cuyo orden relativo es indeterminado."]
    : [];
  const omissions = report.excludedAmbiguousEvents > 0
    ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos de perspectiva ambiguos."]
    : [];
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report });
  return partial ? { executionStatus: "partial" as const, data, warnings, omissions } : data;
};


const narrativeOpenThreadFindingsHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const report = request.options?.report;
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    throw new TypeError("narrative-open-thread-findings requiere options.report como DTO explícito de auditoría upstream.");
  }
  const result = adaptNarrativeOpenThreadReportToEditorialFindings({
    auditId: request.requestId,
    snapshot: document,
    report: report as UpstreamOpenThreadAuditReport
  });
  const data = Object.freeze({
    status: result.status,
    findings: result.findings,
    convertedAssessmentCount: result.convertedAssessmentCount,
    skippedAssessmentCount: result.skippedAssessmentCount,
    limitations: result.limitations
  });
  return result.status === "partial"
    ? {
        executionStatus: "partial" as const,
        data,
        warnings: [...result.warnings],
        omissions: [...result.omissions]
      }
    : data;
};


const editorialPrioritizedReportHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const sources = request.options?.sources;
  if (!Array.isArray(sources)) {
    throw new TypeError("editorial-prioritized-report requiere options.sources como lista explícita de resultados editoriales.");
  }
  const batch = aggregateEditorialFindingBatches(sources as EditorialFindingBatchSourceInput[]);
  handlerContext.throwIfCancelled();
  const report = createPrioritizedEditorialReport(batch);
  const data = Object.freeze({ batch, report });
  if (batch.status === "partial") {
    return {
      executionStatus: "partial" as const,
      data,
      warnings: batch.warnings.map(item => item.sourceId + ": " + item.message),
      omissions: batch.omissions.map(item => item.sourceId + ": " + item.message)
    };
  }
  return data;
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
 * contrato de entrada comprobado. Las demás operaciones no conectadas permanecen
 * ausentes y el dispatcher las rechaza sin fallback.
 */
export function createSnapshotLiteraryHandlerRegistry(): LiteraryOperationHandlerRegistry {
  return Object.freeze({
    "text-quality": textQualityHandler,
    "style-metrics": styleMetricsHandler,
    "narrative-entity-recurrence": narrativeEntityRecurrenceHandler,
    "narrative-assertion-recurrence": narrativeAssertionRecurrenceHandler,
    "narrative-perspective-audit": narrativePerspectiveAuditHandler,
    "narrative-open-thread-findings": narrativeOpenThreadFindingsHandler,
    "editorial-prioritized-report": editorialPrioritizedReportHandler
  });
}
