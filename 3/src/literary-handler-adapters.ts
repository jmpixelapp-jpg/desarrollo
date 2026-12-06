import type { DocumentSnapshot, EngineFinding, OperationRequest } from "./contracts.js";
import {
  adaptNarrativePronounAntecedents,
  type NarrativePronounAntecedentAdapterResult
} from "./narrative-pronoun-antecedent-adapter.js";
import {
  adaptPronounAntecedentReportToEditorialFindings
} from "./narrative-pronoun-finding-adapter.js";
import {
  adaptNarrativeDescriptiveReferences
} from "./narrative-descriptive-reference-adapter.js";
import {
  adaptNarrativeDescriptiveReferencesToEditorialFindings
} from "./narrative-descriptive-finding-adapter.js";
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
import type { MultilingualAnnotationChannel } from "./multilingual-document-interpretation-ledger.js";
import { understandMultilingualDocument, type MultilingualDocumentSemanticAnnotations } from "./multilingual-document-understanding.js";
import { proposeNarrativeDialogueSpeakers } from "./narrative-dialogue-speaker-candidates.js";
import { compareDialogueSpeakerWithPronounCandidates } from "./narrative-dialogue-reference-context.js";
import { auditNarrativeObjectEventBatch, type NarrativeObjectEventBatchEnvelope } from "./narrative-object-event-batch-adapter.js";
import { auditCharacterConflictInteractions, type CharacterConflictRecordInput, type CharacterConflictInteractionInput } from "./character-conflict-interaction-audit.js";
import { adaptCharacterConflictInteractionReportToEditorialFindings } from "./character-conflict-interaction-finding-adapter.js";
import { auditCharacterDevelopment, type CharacterDevelopmentEventInput } from "./character-development-audit.js";
import { adaptCharacterDevelopmentReportToEditorialFindings } from "./character-development-finding-adapter.js";
import { auditCharacterActionsAgainstMotivations, type CharacterActionReferenceInput } from "./character-action-audit.js";
import { adaptCharacterActionReportToEditorialFindings } from "./character-action-finding-adapter.js";
import { auditCharacterConsequencePropagation, type CharacterConsequenceImpactInput } from "./character-consequence-propagation-audit.js";
import { adaptCharacterConsequenceReportToEditorialFindings } from "./character-consequence-finding-adapter.js";
import { auditCharacterNarrativeAgency, type CharacterAgencyEventInput } from "./character-narrative-agency-audit.js";
import { adaptCharacterNarrativeAgencyReportToEditorialFindings } from "./character-narrative-agency-finding-adapter.js";
import { auditCharacterMotivationProgression, type CharacterMotivationReferenceInput } from "./character-motivation-audit.js";
import { adaptCharacterMotivationReportToEditorialFindings } from "./character-motivation-finding-adapter.js";
import { auditCharacterGoalsDecisionsAndConsequences, type CharacterGoalInput, type CharacterDecisionInput, type CharacterConsequenceInput } from "./character-goal-decision-audit.js";
import { adaptCharacterGoalDecisionReportToEditorialFindings } from "./character-goal-decision-finding-adapter.js";
import { auditCharacterMemoryContinuity, type CharacterMemoryEventInput } from "./character-memory-audit.js";
import { adaptCharacterMemoryReportToEditorialFindings } from "./character-memory-finding-adapter.js";
import { auditCharacterKnowledgeProgression, type CharacterKnowledgeEventInput } from "./character-knowledge-audit.js";
import { adaptCharacterKnowledgeReportToEditorialFindings } from "./character-knowledge-finding-adapter.js";
import { auditCharacterDialogue, type CharacterDialogueEventInput } from "./character-dialogue-audit.js";
import { adaptCharacterDialogueReportToEditorialFindings } from "./character-dialogue-finding-adapter.js";
import { auditConversationFlow, type ConversationFlowTurnInput } from "./conversation-flow-audit.js";
import { adaptConversationFlowReportToEditorialFindings } from "./conversation-flow-finding-adapter.js";
import { auditDialogueQuality, type DialogueQualityUtteranceInput } from "./dialogue-quality-audit.js";
import { adaptDialogueQualityReportToEditorialFindings } from "./dialogue-quality-finding-adapter.js";
import { auditNarrativeContextGaps, type NarrativeContextDependencyInput } from "./narrative-context-gap-audit.js";
import { adaptNarrativeContextGapReportToEditorialFindings } from "./narrative-context-gap-finding-adapter.js";
import { aggregateEditorialFindingBatches, type EditorialFindingBatchSourceInput } from "./editorial-finding-batch.js";
import { createPrioritizedEditorialReport } from "./editorial-finding-report.js";
import type { EditorialFindingValue } from "./finding-taxonomy.js";
import { auditNarrativePerspectives, type NarrativePerspectiveAuditReport, type NarrativePerspectiveEventInput } from "./narrative-perspective-audit.js";
import { adaptNarrativePerspectiveReportToEditorialFindings } from "./narrative-perspective-finding-adapter.js";
import { auditNarrativeTimeline, type NarrativeTimelineReport, type NarrativeTimelineEventInput } from "./narrative-timeline.js";
import { adaptNarrativeTimelineReportToEditorialFindings } from "./narrative-timeline-finding-adapter.js";
import { auditNarrativeCausality, type NarrativeCausalityAuditReport, type NarrativeCausalEventInput, type NarrativeCausalLinkInput } from "./narrative-causality-audit.js";
import { adaptNarrativeCausalityReportToEditorialFindings } from "./narrative-causality-finding-adapter.js";
import { auditCharacterRelationshipProgression, type CharacterRelationshipAuditReport, type CharacterRelationshipEventInput } from "./character-relationship-audit.js";
import { adaptCharacterRelationshipReportToEditorialFindings } from "./character-relationship-finding-adapter.js";
import { auditNarrativeGlobalCoherence } from "./narrative-global-coherence-audit.js";
import { adaptNarrativeGlobalCoherenceTransport } from "./narrative-global-coherence-transport.js";
import {
  adaptNarrativeOpenThreadReportToEditorialFindings,
  type UpstreamOpenThreadAuditReport
} from "./narrative-open-thread-finding-adapter.js";
import {
  analyzeNarrativeAssertionRecurrence,
  type NarrativeAssertionReferenceInput
} from "./narrative-propositions.js";
import { auditNarrativeRelationshipLinks, type NarrativeRelationshipAuditReport, type NarrativeRelationshipAuditInput } from "./narrative-relationship-audit.js";
import { auditNarrativeExposition, type ExpositionBlockInput } from "./narrative-exposition-audit.js";
import { adaptNarrativeExpositionReportToEditorialFindings } from "./narrative-exposition-finding-adapter.js";
import { auditNarrativePreparation, type NarrativePreparationBeatInput } from "./narrative-preparation-audit.js";
import { adaptNarrativePreparationReportToEditorialFindings } from "./narrative-preparation-finding-adapter.js";
import { auditNarrativeSubplots, type NarrativeThreadEventInput } from "./narrative-subplot-audit.js";
import { adaptNarrativeSubplotReportToEditorialFindings } from "./narrative-subplot-finding-adapter.js";
import { auditNarrativeRhythm, type NarrativeRhythmSceneInput } from "./narrative-rhythm-audit.js";
import { adaptNarrativeRhythmReportToEditorialFindings } from "./narrative-rhythm-finding-adapter.js";
import { auditNarrativeConflicts, type NarrativeConflictEventInput } from "./narrative-conflict-audit.js";
import { adaptNarrativeConflictReportToEditorialFindings } from "./narrative-conflict-finding-adapter.js";
import { auditNarrativeThreadImpacts, type NarrativeThreadImpactEventInput, type NarrativeThreadImpactLinkInput } from "./narrative-thread-impact-audit.js";
import { adaptNarrativeThreadImpactReportToEditorialFindings } from "./narrative-thread-impact-finding-adapter.js";
import {
  LITERARY_OPERATION_IDS,
  type LiteraryOperationId,
  type LiteraryOperationHandler,
  type LiteraryOperationHandlerRegistry
} from "./literary-operation-dispatcher.js";

/** Operaciones con handlers integrados en el registro snapshot-first de esta carpeta. */
export const SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS = Object.freeze([

  "text-quality",
  "style-metrics",
  "narrative-entity-recurrence",
  "narrative-assertion-recurrence",
  "narrative-perspective-audit",
  "narrative-relationship-audit",
  "narrative-timeline-audit",
  "character-motivation-audit",
  "character-action-audit",
  "character-knowledge-audit",
  "character-memory-audit",
  "character-relationship-audit",
  "character-dialogue-audit",
  "conversation-flow-audit",
  "dialogue-quality-audit",
  "character-conflict-interaction-audit",
  "character-consequence-propagation-audit",
  "character-narrative-agency-audit",
  "character-goal-decision-audit",
  "narrative-context-gap-audit",
  "narrative-exposition-audit",
  "narrative-preparation-audit",
  "narrative-subplot-audit",
  "narrative-causality-audit",
  "narrative-rhythm-audit",
  "narrative-conflict-audit",
  "narrative-thread-impact-audit",
  "character-development-audit",
  "narrative-open-thread-findings",
  "editorial-prioritized-report",
  "editorial-analysis-workflow",
  "narrative-global-coherence-audit",
  "multilingual-document-understanding",
  "multilingual-document-understanding-batch"

] as const);

export interface SnapshotLiteraryHandlerCoverageReport {
  readonly version: "0.1.0";
  readonly totalOperationCount: number;
  readonly implementedOperationCount: number;
  readonly pendingOperationCount: number;
  readonly implementedOperationIds: readonly LiteraryOperationId[];
  readonly pendingOperationIds: readonly LiteraryOperationId[];
  readonly limitations: readonly string[];
}

/** Expone el hueco real entre el catálogo canónico y los handlers snapshot-first conectados. */
export function getSnapshotLiteraryHandlerCoverage(): SnapshotLiteraryHandlerCoverageReport {
  const implementedOperationIds = Object.freeze([...SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS]) as readonly LiteraryOperationId[];
  const implemented = new Set<LiteraryOperationId>(implementedOperationIds);
  const pendingOperationIds = Object.freeze(LITERARY_OPERATION_IDS.filter(id => !implemented.has(id)));
  return Object.freeze({
    version: "0.1.0",
    totalOperationCount: LITERARY_OPERATION_IDS.length,
    implementedOperationCount: implementedOperationIds.length,
    pendingOperationCount: pendingOperationIds.length,
    implementedOperationIds,
    pendingOperationIds,
    limitations: Object.freeze([
      "Una operación conectada puede seguir requiriendo DTOs upstream explícitos para ejecutarse.",
      "Las operaciones pendientes no tienen handler snapshot-first por defecto y el dispatcher debe rechazarlas sin fallback.",
      "Este informe mide conexión de handlers, no calidad semántica ni cobertura lingüística validada."
    ])
  });
}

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


const narrativePronounReferenceFindingsHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const discovery = request.options?.discovery;
  if (!discovery || typeof discovery !== "object" || Array.isArray(discovery)) {
    throw new TypeError("narrative-pronoun-reference-findings requiere options.discovery como DTO explícito de Carpeta 2.");
  }
  const normalized = adaptNarrativePronounAntecedents({
    snapshot: document,
    discovery
  });
  const adapted = adaptPronounAntecedentReportToEditorialFindings({
    auditId: ("workflow-pronouns:" + request.requestId).slice(0, 160),
    snapshot: document,
    report: normalized
  });
  const partial = normalized.status === "partial" || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    findings: adapted.findings,
    convertedAmbiguousCount: adapted.convertedAmbiguousCount,
    convertedUnresolvedCount: adapted.convertedUnresolvedCount,
    skippedSingleCandidateCount: adapted.skippedSingleCandidateCount,
    limitations: adapted.limitations
  });
  return partial
    ? { executionStatus: "partial" as const, data,
        warnings: [...adapted.warnings], omissions: [...adapted.omissions] }
    : data;
};

const narrativeDescriptiveReferenceFindingsHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const discovery = request.options?.discovery;
  const sourceSnapshots = request.options?.sourceSnapshots;
  if (!discovery || typeof discovery !== "object" || Array.isArray(discovery)) {
    throw new TypeError("narrative-descriptive-reference-findings requiere options.discovery como DTO explícito de Carpeta 2.");
  }
  if (!Array.isArray(sourceSnapshots)) {
    throw new TypeError("narrative-descriptive-reference-findings requiere options.sourceSnapshots con las revisiones históricas de perfiles.");
  }
  const normalized = adaptNarrativeDescriptiveReferences({
    snapshot: document,
    sourceSnapshots: sourceSnapshots as DocumentSnapshot[],
    discovery
  });
  const adapted = adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: ("workflow-descriptions:" + request.requestId).slice(0, 160),
    snapshot: document,
    sourceSnapshots: sourceSnapshots as DocumentSnapshot[],
    report: normalized
  });
  const partial = normalized.status === "partial" || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    findings: adapted.findings,
    convertedAmbiguousCount: adapted.convertedAmbiguousCount,
    skippedSingleCandidateCount: adapted.skippedSingleCandidateCount,
    limitations: adapted.limitations
  });
  return partial
    ? { executionStatus: "partial" as const, data,
        warnings: [...adapted.warnings], omissions: [...adapted.omissions] }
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


const characterRelationshipFindingsHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("character-relationship-findings requiere options.events explícitos.");
  }
  const report: CharacterRelationshipAuditReport = auditCharacterRelationshipProgression({
    requestId: request.requestId,
    snapshot: document,
    events: events as CharacterRelationshipEventInput[]
  });
  const adapted = adaptCharacterRelationshipReportToEditorialFindings({
    auditId: ("character-relationships:" + request.requestId).slice(0, 160),
    snapshot: document,
    report
  });
  const partial = report.excludedAmbiguousEvents > 0 ||
    report.excludedUnorderedEventPairs > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report,
    findings: adapted.findings,
    convertedTransitionCount: adapted.convertedTransitionCount,
    skippedTransitionCount: adapted.skippedTransitionCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const,
    data,
    warnings: [],
    omissions: [
      ...(report.excludedAmbiguousEvents > 0
        ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos relacionales ambiguos."] : []),
      ...(report.excludedUnorderedEventPairs > 0
        ? ["Se excluyeron " + report.excludedUnorderedEventPairs + " pares de eventos sin orden temporal inequívoco."] : []),
      ...(adapted.skippedTransitionCount > 0
        ? ["Se omitieron " + adapted.skippedTransitionCount + " transiciones no convertibles."] : [])
    ]
  } : data;
};


const narrativeCausalityFindingsHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  const links = request.options?.links;
  const coverage = request.options?.coverage;
  if (!Array.isArray(events) || !Array.isArray(links) ||
      (coverage !== "complete-document" && coverage !== "partial")) {
    throw new TypeError("narrative-causality-findings requiere options.events, options.links y coverage explícitos.");
  }
  const report: NarrativeCausalityAuditReport = auditNarrativeCausality({
    requestId: request.requestId, snapshot: document, coverage,
    events: events as NarrativeCausalEventInput[],
    links: links as NarrativeCausalLinkInput[]
  });
  const adapted = adaptNarrativeCausalityReportToEditorialFindings({
    auditId: ("causality:" + request.requestId).slice(0, 160), snapshot: document, report
  });
  const partial = report.excludedAmbiguousEvents > 0 || report.excludedAmbiguousLinks > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings, convertedSignalCount: adapted.convertedSignalCount,
    skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos causales ambiguos."] : []),
      ...(report.excludedAmbiguousLinks > 0 ? ["Se excluyeron " + report.excludedAmbiguousLinks + " vínculos causales ambiguos."] : []),
      ...adapted.omissions
    ]
  } : data;
};


const narrativeTimelineAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("narrative-timeline-audit requiere options.events como lista explícita de eventos anotados.");
  }
  const report: NarrativeTimelineReport = auditNarrativeTimeline({
    requestId: request.requestId,
    snapshot: document,
    events: events as NarrativeTimelineEventInput[]
  });
  const partial = report.excludedAmbiguousEvents > 0;
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report });
  return partial
    ? {
        executionStatus: "partial" as const,
        data,
        warnings: [],
        omissions: ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos temporales ambiguos."]
      }
    : data;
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


type EditorialWorkflowSourceOperation =
  | "narrative-perspective-audit"
  | "narrative-open-thread-findings"
  | "narrative-timeline-audit"
  | "narrative-pronoun-reference-findings"
  | "narrative-descriptive-reference-findings"
  | "narrative-causality-findings"
  | "character-relationship-findings"
  | "character-conflict-interaction-audit"
  | "character-development-audit"
  | "character-action-audit"
  | "character-consequence-propagation-audit"
  | "character-narrative-agency-audit"
  | "character-motivation-audit"
  | "character-goal-decision-audit"
  | "character-memory-audit"
  | "character-knowledge-audit"
  | "character-dialogue-audit"
  | "conversation-flow-audit"
  | "dialogue-quality-audit"
  | "narrative-context-gap-audit";

interface EditorialWorkflowSourceRequest {
  readonly sourceId: string;
  readonly operation: EditorialWorkflowSourceOperation;
  readonly options: Readonly<Record<string, unknown>>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readPartialHandlerResult(value: unknown): {
  readonly data: unknown;
  readonly partial: boolean;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
} {
  if (!isPlainRecord(value) || value.executionStatus !== "partial") {
    return { data: value, partial: false, warnings: [], omissions: [] };
  }
  if (!Object.prototype.hasOwnProperty.call(value, "data") ||
      !Array.isArray(value.warnings) || value.warnings.some(item => typeof item !== "string") ||
      !Array.isArray(value.omissions) || value.omissions.some(item => typeof item !== "string")) {
    throw new TypeError("Un handler devolvió un sobre parcial inválido.");
  }
  return {
    data: value.data,
    partial: true,
    warnings: value.warnings as string[],
    omissions: value.omissions as string[]
  };
}

/**
 * Ejecuta solo fuentes editoriales enumeradas explícitamente en sourceRequests.
 * El workflow admite únicamente operaciones con adaptador editorial verificable:
 * perspectivas, hilos abiertos, cronología, antecedentes pronominales, referencias descriptivas, causalidad y auditorías de personajes con anotaciones explícitas. No activa analizadores implícitos.
 */
const editorialAnalysisWorkflowHandler: LiteraryOperationHandler = async (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const sourceRequests = request.options?.sourceRequests;
  if (!Array.isArray(sourceRequests) || sourceRequests.length < 1 || sourceRequests.length > 20) {
    throw new TypeError("editorial-analysis-workflow requiere entre 1 y 20 sourceRequests explícitas.");
  }

  const seenSourceIds = new Set<string>();
  const seenOperations = new Set<string>();
  const inputs: EditorialFindingBatchSourceInput[] = [];

  for (let index = 0; index < sourceRequests.length; index += 1) {
    handlerContext.throwIfCancelled();
    const source = sourceRequests[index];
    if (!isPlainRecord(source) ||
        typeof source.sourceId !== "string" || !source.sourceId.trim() ||
        source.sourceId.length > 80 ||
        (source.operation !== "narrative-perspective-audit" &&
          source.operation !== "narrative-open-thread-findings" &&
          source.operation !== "narrative-timeline-audit" &&
          source.operation !== "narrative-pronoun-reference-findings" &&
          source.operation !== "narrative-descriptive-reference-findings" &&
          source.operation !== "narrative-causality-findings" &&
          source.operation !== "character-relationship-findings" &&
          source.operation !== "character-conflict-interaction-audit" &&
          source.operation !== "character-development-audit" &&
          source.operation !== "character-action-audit" &&
          source.operation !== "character-consequence-propagation-audit" &&
          source.operation !== "character-narrative-agency-audit" &&
          source.operation !== "character-motivation-audit" &&
          source.operation !== "character-goal-decision-audit" &&
          source.operation !== "character-memory-audit" &&
          source.operation !== "character-knowledge-audit" &&
          source.operation !== "character-dialogue-audit" &&
          source.operation !== "conversation-flow-audit" &&
          source.operation !== "dialogue-quality-audit" &&
          source.operation !== "narrative-context-gap-audit") ||
        !isPlainRecord(source.options)) {
      throw new TypeError("sourceRequests[" + index + "] debe declarar sourceId, una operación admitida y options.");
    }
    const descriptor = source as unknown as EditorialWorkflowSourceRequest;
    if (seenSourceIds.has(descriptor.sourceId)) {
      throw new RangeError("sourceId duplicado en sourceRequests: " + descriptor.sourceId + ".");
    }
    if (seenOperations.has(descriptor.operation)) {
      throw new RangeError("Una operación fuente solo puede solicitarse una vez por workflow: " + descriptor.operation + ".");
    }
    seenSourceIds.add(descriptor.sourceId);
    seenOperations.add(descriptor.operation);

    const childRequest: OperationRequest = Object.freeze({
      ...request,
      operation: descriptor.operation,
      options: descriptor.options as Record<string, unknown>
    });
    const raw = descriptor.operation === "narrative-perspective-audit"
      ? await narrativePerspectiveAuditHandler(childRequest, handlerContext)
      : descriptor.operation === "narrative-open-thread-findings"
        ? await narrativeOpenThreadFindingsHandler(childRequest, handlerContext)
        : descriptor.operation === "narrative-timeline-audit"
          ? narrativeTimelineAuditHandler(childRequest, handlerContext)
          : descriptor.operation === "narrative-pronoun-reference-findings"
            ? narrativePronounReferenceFindingsHandler(childRequest, handlerContext)
            : descriptor.operation === "narrative-descriptive-reference-findings"
              ? narrativeDescriptiveReferenceFindingsHandler(childRequest, handlerContext)
              : descriptor.operation === "narrative-causality-findings"
                ? narrativeCausalityFindingsHandler(childRequest, handlerContext)
                : descriptor.operation === "character-relationship-findings"
                  ? characterRelationshipFindingsHandler(childRequest, handlerContext)
                  : descriptor.operation === "character-conflict-interaction-audit"
                    ? (() => {
                        const conflictEvents = descriptor.options.conflictEvents;
                        const interactions = descriptor.options.interactions;
                        if (!Array.isArray(conflictEvents) || !Array.isArray(interactions)) {
                          throw new TypeError("character-conflict-interaction-audit requiere options.conflictEvents y options.interactions explícitos.");
                        }
                        const report = auditCharacterConflictInteractions({
                          requestId: request.requestId, snapshot: document,
                          conflictEvents: conflictEvents as CharacterConflictRecordInput[],
                          interactions: interactions as CharacterConflictInteractionInput[]
                        });
                        const adapted = adaptCharacterConflictInteractionReportToEditorialFindings({
                          auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                          snapshot: document, report
                        });
                        const partial = report.excludedAmbiguousItems > 0 || adapted.status === "partial";
                        const data = {
                          status: partial ? "partial" as const : "complete" as const,
                          findings: adapted.findings, limitations: adapted.limitations
                        };
                        return partial ? {
                          executionStatus: "partial" as const, data, warnings: [],
                          omissions: [
                            ...(report.excludedAmbiguousItems > 0 ? ["Se excluyeron " + report.excludedAmbiguousItems + " anotaciones ambiguas de conflicto o interacción."] : []),
                            ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de conflicto no convertibles."] : [])
                          ]
                        } : data;
                      })()
                    : descriptor.operation === "character-action-audit"
                      ? (() => {
                          const references = descriptor.options.references;
                          if (!Array.isArray(references)) {
                            throw new TypeError("character-action-audit requiere options.references explícitos.");
                          }
                          const report = auditCharacterActionsAgainstMotivations({
                            requestId: request.requestId, snapshot: document,
                            references: references as CharacterActionReferenceInput[]
                          });
                          const adapted = adaptCharacterActionReportToEditorialFindings({
                            auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                            snapshot: document, report
                          });
                          const partial = report.excludedAmbiguousActions > 0 || adapted.status === "partial";
                          const data = {
                            status: partial ? "partial" as const : "complete" as const,
                            findings: adapted.findings, limitations: adapted.limitations
                          };
                          return partial ? {
                            executionStatus: "partial" as const, data, warnings: [],
                            omissions: [
                              ...(report.excludedAmbiguousActions > 0 ? ["Se excluyeron " + report.excludedAmbiguousActions + " acciones ambiguas."] : []),
                              ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de acción no convertibles."] : [])
                            ]
                          } : data;
                        })()
                      : descriptor.operation === "character-consequence-propagation-audit"
                        ? (() => {
                            const impacts = descriptor.options.impacts;
                            if (!Array.isArray(impacts)) {
                              throw new TypeError("character-consequence-propagation-audit requiere options.impacts explícitos.");
                            }
                            const report = auditCharacterConsequencePropagation({
                              requestId: request.requestId, snapshot: document,
                              impacts: impacts as CharacterConsequenceImpactInput[]
                            });
                            const adapted = adaptCharacterConsequenceReportToEditorialFindings({
                              auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                              snapshot: document, report
                            });
                            const partial = report.excludedAmbiguousImpacts > 0 || adapted.status === "partial";
                            const data = {
                              status: partial ? "partial" as const : "complete" as const,
                              findings: adapted.findings, limitations: adapted.limitations
                            };
                            return partial ? {
                              executionStatus: "partial" as const, data, warnings: [],
                              omissions: [
                                ...(report.excludedAmbiguousImpacts > 0 ? ["Se excluyeron " + report.excludedAmbiguousImpacts + " impactos ambiguos."] : []),
                                ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de repercusión no convertibles."] : [])
                              ]
                            } : data;
                          })()
                        : descriptor.operation === "character-narrative-agency-audit"
                          ? (() => {
                              const events = descriptor.options.events;
                              const coverage = descriptor.options.coverage;
                              if (!Array.isArray(events) ||
                                  (coverage !== "complete-document" && coverage !== "partial")) {
                                throw new TypeError("character-narrative-agency-audit requiere options.events y coverage explícitos.");
                              }
                              const report = auditCharacterNarrativeAgency({
                                requestId: request.requestId, snapshot: document,
                                coverage, events: events as CharacterAgencyEventInput[]
                              });
                              const adapted = adaptCharacterNarrativeAgencyReportToEditorialFindings({
                                auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                snapshot: document, report
                              });
                              const partial = coverage === "partial" ||
                                report.excludedAmbiguousEvents > 0 || adapted.status === "partial";
                              const data = {
                                status: partial ? "partial" as const : "complete" as const,
                                findings: adapted.findings, limitations: adapted.limitations
                              };
                              return partial ? {
                                executionStatus: "partial" as const, data, warnings: [],
                                omissions: [
                                  ...(coverage === "partial" ? ["La auditoría de agencia recibió cobertura parcial del documento."] : []),
                                  ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de agencia."] : []),
                                  ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de agencia no convertibles."] : [])
                                ]
                              } : data;
                            })()
                          : descriptor.operation === "character-motivation-audit"
                            ? (() => {
                                const references = descriptor.options.references;
                                if (!Array.isArray(references)) {
                                  throw new TypeError("character-motivation-audit requiere options.references explícitas.");
                                }
                                const report = auditCharacterMotivationProgression({
                                  requestId: request.requestId, snapshot: document,
                                  references: references as CharacterMotivationReferenceInput[]
                                });
                                const adapted = adaptCharacterMotivationReportToEditorialFindings({
                                  auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                  snapshot: document, report
                                });
                                const partial = report.excludedAmbiguousReferences > 0 || adapted.status === "partial";
                                const data = {
                                  status: partial ? "partial" as const : "complete" as const,
                                  findings: adapted.findings, limitations: adapted.limitations
                                };
                                return partial ? {
                                  executionStatus: "partial" as const, data, warnings: [],
                                  omissions: [
                                    ...(report.excludedAmbiguousReferences > 0 ? ["Se excluyeron " + report.excludedAmbiguousReferences + " referencias de motivación ambiguas."] : []),
                                    ...(adapted.skippedTransitionCount > 0 ? ["Se omitieron " + adapted.skippedTransitionCount + " transiciones de motivación no convertibles."] : [])
                                  ]
                                } : data;
                              })()
                            : descriptor.operation === "narrative-context-gap-audit"
                              ? (() => {
                                  const dependencies = descriptor.options.dependencies;
                                  if (!Array.isArray(dependencies)) {
                                    throw new TypeError("narrative-context-gap-audit requiere options.dependencies explícitas.");
                                  }
                                  const report = auditNarrativeContextGaps({
                                    requestId: request.requestId, snapshot: document,
                                    dependencies: dependencies as NarrativeContextDependencyInput[]
                                  });
                                  const adapted = adaptNarrativeContextGapReportToEditorialFindings({
                                    auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                    snapshot: document, report
                                  });
                                  const partial = report.excludedAmbiguousDependencies > 0 ||
                                    adapted.skippedSignalCount > 0;
                                  const data = {
                                    status: partial ? "partial" as const : "complete" as const,
                                    findings: adapted.findings, limitations: adapted.limitations
                                  };
                                  return partial ? {
                                    executionStatus: "partial" as const, data, warnings: [],
                                    omissions: [
                                      ...(report.excludedAmbiguousDependencies > 0 ? ["Se excluyeron " + report.excludedAmbiguousDependencies + " dependencias de contexto ambiguas."] : []),
                                      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de contexto no convertibles."] : [])
                                    ]
                                  } : data;
                                })()
                              : descriptor.operation === "conversation-flow-audit"
                              ? (() => {
                                  const turns = descriptor.options.turns;
                                  if (!Array.isArray(turns)) {
                                    throw new TypeError("conversation-flow-audit requiere options.turns explícitos.");
                                  }
                                  const expositionRunThreshold = descriptor.options.expositionRunThreshold;
                                  const nonProgressRunThreshold = descriptor.options.nonProgressRunThreshold;
                                  const report = auditConversationFlow({
                                    requestId: request.requestId, snapshot: document,
                                    turns: turns as ConversationFlowTurnInput[],
                                    ...(expositionRunThreshold === undefined ? {} : { expositionRunThreshold: expositionRunThreshold as number }),
                                    ...(nonProgressRunThreshold === undefined ? {} : { nonProgressRunThreshold: nonProgressRunThreshold as number })
                                  });
                                  const adapted = adaptConversationFlowReportToEditorialFindings({
                                    auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                    snapshot: document, report
                                  });
                                  const partial = report.excludedAmbiguousTurns > 0 || adapted.status === "partial";
                                  const data = {
                                    status: partial ? "partial" as const : "complete" as const,
                                    findings: adapted.findings, limitations: adapted.limitations
                                  };
                                  return partial ? {
                                    executionStatus: "partial" as const, data, warnings: [],
                                    omissions: [
                                      ...(report.excludedAmbiguousTurns > 0 ? ["Se excluyeron " + report.excludedAmbiguousTurns + " turnos ambiguos del flujo conversacional."] : []),
                                      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de flujo conversacional no convertibles."] : [])
                                    ]
                                  } : data;
                                })()
                              : descriptor.operation === "dialogue-quality-audit"
                                ? (() => {
                                    const utterances = descriptor.options.utterances;
                                    if (!Array.isArray(utterances)) {
                                      throw new TypeError("dialogue-quality-audit requiere options.utterances explícitas.");
                                    }
                                    const monologueWordThreshold = descriptor.options.monologueWordThreshold;
                                    const voiceSimilarityThreshold = descriptor.options.voiceSimilarityThreshold;
                                    const report = auditDialogueQuality({
                                      requestId: request.requestId, snapshot: document,
                                      utterances: utterances as DialogueQualityUtteranceInput[],
                                      ...(monologueWordThreshold === undefined ? {} : { monologueWordThreshold: monologueWordThreshold as number }),
                                      ...(voiceSimilarityThreshold === undefined ? {} : { voiceSimilarityThreshold: voiceSimilarityThreshold as number })
                                    });
                                    const adapted = adaptDialogueQualityReportToEditorialFindings({
                                      auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                      snapshot: document, report
                                    });
                                    const partial = report.excludedAmbiguousUtterances > 0 || adapted.status === "partial";
                                    const data = {
                                      status: partial ? "partial" as const : "complete" as const,
                                      findings: adapted.findings, limitations: adapted.limitations
                                    };
                                    return partial ? {
                                      executionStatus: "partial" as const, data, warnings: [],
                                      omissions: [
                                        ...(report.excludedAmbiguousUtterances > 0 ? ["Se excluyeron " + report.excludedAmbiguousUtterances + " intervenciones ambiguas de calidad de diálogo."] : []),
                                        ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de calidad de diálogo no convertibles."] : [])
                                      ]
                                    } : data;
                                  })()
                              : descriptor.operation === "character-dialogue-audit"
                              ? (() => {
                                  const events = descriptor.options.events;
                                  if (!Array.isArray(events)) {
                                    throw new TypeError("character-dialogue-audit requiere options.events explícitos.");
                                  }
                                  const report = auditCharacterDialogue({
                                    requestId: request.requestId, snapshot: document,
                                    events: events as CharacterDialogueEventInput[]
                                  });
                                  const adapted = adaptCharacterDialogueReportToEditorialFindings({
                                    auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                    snapshot: document, report
                                  });
                                  const partial = report.excludedAmbiguousUtterances > 0 ||
                                    adapted.status === "partial";
                                  const data = {
                                    status: partial ? "partial" as const : "complete" as const,
                                    findings: adapted.findings, limitations: adapted.limitations
                                  };
                                  return partial ? {
                                    executionStatus: "partial" as const, data, warnings: [],
                                    omissions: [
                                      ...(report.excludedAmbiguousUtterances > 0 ? ["Se excluyeron " + report.excludedAmbiguousUtterances + " intervenciones ambiguas de diálogo."] : []),
                                      ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de diálogo no convertibles."] : [])
                                    ]
                                  } : data;
                                })()
                              : descriptor.operation === "character-memory-audit"
                              ? (() => {
                                  const events = descriptor.options.events;
                                  if (!Array.isArray(events)) {
                                    throw new TypeError("character-memory-audit requiere options.events explícitos.");
                                  }
                                  const report = auditCharacterMemoryContinuity({
                                    requestId: request.requestId, snapshot: document,
                                    events: events as CharacterMemoryEventInput[]
                                  });
                                  const adapted = adaptCharacterMemoryReportToEditorialFindings({
                                    auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                    snapshot: document, report
                                  });
                                  const partial = report.excludedAmbiguousEvents > 0 ||
                                    report.excludedUnorderedEvents > 0 || adapted.status === "partial";
                                  const data = {
                                    status: partial ? "partial" as const : "complete" as const,
                                    findings: adapted.findings, limitations: adapted.limitations
                                  };
                                  return partial ? {
                                    executionStatus: "partial" as const, data, warnings: [],
                                    omissions: [
                                      ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de memoria."] : []),
                                      ...(report.excludedUnorderedEvents > 0 ? ["Se excluyeron " + report.excludedUnorderedEvents + " eventos de memoria sin orden inequívoco."] : []),
                                      ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de memoria no convertibles."] : [])
                                    ]
                                  } : data;
                                })()
                              : descriptor.operation === "character-knowledge-audit"
                                ? (() => {
                                    const events = descriptor.options.events;
                                    if (!Array.isArray(events)) {
                                      throw new TypeError("character-knowledge-audit requiere options.events explícitos.");
                                    }
                                    const report = auditCharacterKnowledgeProgression({
                                      requestId: request.requestId, snapshot: document,
                                      events: events as CharacterKnowledgeEventInput[]
                                    });
                                    const adapted = adaptCharacterKnowledgeReportToEditorialFindings({
                                      auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                      snapshot: document, report
                                    });
                                    const partial = report.excludedAmbiguousEvents > 0 ||
                                      report.excludedUnorderedEvents > 0 || adapted.status === "partial";
                                    const data = {
                                      status: partial ? "partial" as const : "complete" as const,
                                      findings: adapted.findings, limitations: adapted.limitations
                                    };
                                    return partial ? {
                                      executionStatus: "partial" as const, data, warnings: [],
                                      omissions: [
                                        ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de conocimiento."] : []),
                                        ...(report.excludedUnorderedEvents > 0 ? ["Se excluyeron " + report.excludedUnorderedEvents + " eventos de conocimiento sin orden inequívoco."] : []),
                                        ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de conocimiento no convertibles."] : [])
                                      ]
                                    } : data;
                                  })()
                              : descriptor.operation === "character-goal-decision-audit"
                              ? (() => {
                                  const coverage = descriptor.options.coverage;
                                  const goals = descriptor.options.goals;
                                  const decisions = descriptor.options.decisions;
                                  const consequences = descriptor.options.consequences;
                                  if ((coverage !== "complete-document" && coverage !== "partial") ||
                                      !Array.isArray(goals) || !Array.isArray(decisions) ||
                                      !Array.isArray(consequences)) {
                                    throw new TypeError("character-goal-decision-audit requiere options.coverage, goals, decisions y consequences explícitos.");
                                  }
                                  const report = auditCharacterGoalsDecisionsAndConsequences({
                                    requestId: request.requestId, snapshot: document, coverage,
                                    goals: goals as CharacterGoalInput[],
                                    decisions: decisions as CharacterDecisionInput[],
                                    consequences: consequences as CharacterConsequenceInput[]
                                  });
                                  const adapted = adaptCharacterGoalDecisionReportToEditorialFindings({
                                    auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                                    snapshot: document, report
                                  });
                                  const partial = coverage === "partial" ||
                                    report.excludedAmbiguousItems > 0 || adapted.status === "partial";
                                  const data = {
                                    status: partial ? "partial" as const : "complete" as const,
                                    findings: adapted.findings, limitations: adapted.limitations
                                  };
                                  return partial ? {
                                    executionStatus: "partial" as const, data, warnings: [],
                                    omissions: [
                                      ...(coverage === "partial" ? ["La auditoría de objetivos recibió cobertura parcial del documento."] : []),
                                      ...(report.excludedAmbiguousItems > 0 ? ["Se excluyeron " + report.excludedAmbiguousItems + " elementos ambiguos de objetivos, decisiones o consecuencias."] : []),
                                      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de objetivos no convertibles."] : [])
                                    ]
                                  } : data;
                                })()
                              : (() => {
                                  const events = descriptor.options.events;
                                  if (!Array.isArray(events)) {
                                    throw new TypeError("character-development-audit requiere options.events explícitos.");
                                  }
                        const report = auditCharacterDevelopment({
                          requestId: request.requestId, snapshot: document,
                          events: events as CharacterDevelopmentEventInput[]
                        });
                        const adapted = adaptCharacterDevelopmentReportToEditorialFindings({
                          auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
                          snapshot: document, report
                        });
                        const partial = report.excludedAmbiguousEvents > 0 ||
                          report.excludedUnorderedEventPairs > 0 || adapted.status === "partial";
                        const data = {
                          status: partial ? "partial" as const : "complete" as const,
                          findings: adapted.findings, limitations: adapted.limitations
                        };
                        return partial ? {
                          executionStatus: "partial" as const, data, warnings: [],
                          omissions: [
                            ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de desarrollo."] : []),
                            ...(report.excludedUnorderedEventPairs > 0 ? ["Se excluyeron " + report.excludedUnorderedEventPairs + " pares de eventos sin orden temporal inequívoco."] : []),
                            ...(adapted.skippedTransitionCount > 0 ? ["Se omitieron " + adapted.skippedTransitionCount + " transiciones de desarrollo no convertibles."] : [])
                          ]
                        } : data;
                      })();
    handlerContext.throwIfCancelled();
    const envelope = readPartialHandlerResult(raw);
    if (!isPlainRecord(envelope.data) ||
        (envelope.data.status !== "complete" && envelope.data.status !== "partial")) {
      throw new TypeError("La fuente " + descriptor.sourceId + " devolvió un resultado sin estado verificable.");
    }

    let findings: readonly EngineFinding<EditorialFindingValue>[];
    let status: "complete" | "partial";
    let limitations: readonly string[];
    const warnings = [...envelope.warnings];
    const omissions = [...envelope.omissions];

    if (descriptor.operation === "narrative-perspective-audit") {
      if (!isPlainRecord(envelope.data.report)) {
        throw new TypeError("La fuente de perspectivas no devolvió report.");
      }
      const adapted = adaptNarrativePerspectiveReportToEditorialFindings({
        auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
        snapshot: document,
        report: envelope.data.report as unknown as NarrativePerspectiveAuditReport
      });
      findings = adapted.findings;
      status = envelope.partial || envelope.data.status === "partial" || adapted.status === "partial"
        ? "partial" : "complete";
      limitations = adapted.limitations;
      if (adapted.skippedReviewItemCount > 0) {
        omissions.push("Se omitieron " + adapted.skippedReviewItemCount +
          " elementos de revisión de perspectivas que no superaron la validación del adaptador.");
      }
    } else if (descriptor.operation === "narrative-timeline-audit") {
      if (!isPlainRecord(envelope.data.report)) {
        throw new TypeError("La fuente de cronología no devolvió report.");
      }
      const adapted = adaptNarrativeTimelineReportToEditorialFindings({
        auditId: ("workflow:" + descriptor.sourceId + ":" + request.requestId).slice(0, 160),
        snapshot: document,
        report: envelope.data.report as unknown as NarrativeTimelineReport
      });
      findings = adapted.findings;
      status = envelope.partial || envelope.data.status === "partial" || adapted.status === "partial"
        ? "partial" : "complete";
      limitations = adapted.limitations;
      if (adapted.skippedInversionCount > 0) {
        omissions.push("Se omitieron " + adapted.skippedInversionCount +
          " inversiones temporales que no superaron la validación del adaptador.");
      }
    } else if (descriptor.operation === "character-relationship-findings") {
      if (!Array.isArray(envelope.data.findings) ||
          !Array.isArray(envelope.data.limitations) ||
          envelope.data.limitations.some(item => typeof item !== "string")) {
        throw new TypeError("La fuente de relaciones no devolvió hallazgos y limitaciones válidos.");
      }
      findings = envelope.data.findings as EngineFinding<EditorialFindingValue>[];
      limitations = envelope.data.limitations as string[];
      status = envelope.partial || envelope.data.status === "partial" ? "partial" : "complete";
    } else if (descriptor.operation === "narrative-causality-findings") {
      if (!Array.isArray(envelope.data.findings) || !Array.isArray(envelope.data.limitations) ||
          envelope.data.limitations.some(item => typeof item !== "string")) {
        throw new TypeError("La fuente causal no devolvió hallazgos y limitaciones válidos.");
      }
      findings = envelope.data.findings as EngineFinding<EditorialFindingValue>[];
      limitations = envelope.data.limitations as string[];
      status = envelope.partial || envelope.data.status === "partial" ? "partial" : "complete";
    } else if (descriptor.operation === "narrative-pronoun-reference-findings" ||
               descriptor.operation === "narrative-descriptive-reference-findings") {
      if (!Array.isArray(envelope.data.findings) ||
          !Array.isArray(envelope.data.limitations) ||
          envelope.data.limitations.some(item => typeof item !== "string")) {
        throw new TypeError("La fuente de referencias no devolvió hallazgos y limitaciones válidos.");
      }
      findings = envelope.data.findings as EngineFinding<EditorialFindingValue>[];
      limitations = envelope.data.limitations as string[];
      status = envelope.partial || envelope.data.status === "partial" ? "partial" : "complete";
    } else {
      if (!Array.isArray(envelope.data.findings) ||
          !Array.isArray(envelope.data.limitations) ||
          envelope.data.limitations.some(item => typeof item !== "string")) {
        throw new TypeError("La fuente de hilos abiertos no devolvió hallazgos y limitaciones válidos.");
      }
      findings = envelope.data.findings as EngineFinding<EditorialFindingValue>[];
      limitations = envelope.data.limitations as string[];
      status = envelope.partial || envelope.data.status === "partial" ? "partial" : "complete";
    }

    inputs.push({
      sourceId: descriptor.sourceId,
      result: {
        status,
        findings,
        warnings,
        omissions,
        limitations
      }
    });
  }

  handlerContext.throwIfCancelled();
  const batch = aggregateEditorialFindingBatches(inputs);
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

const narrativeGlobalCoherenceAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const transport = adaptNarrativeGlobalCoherenceTransport(document, request.options?.globalCoherence);
  const report = auditNarrativeGlobalCoherence({
    requestId: request.requestId, snapshot: document,
    observations: transport.observations,
    links: transport.links
  });
  const partial = report.excludedAmbiguousItems > 0;
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    transport: Object.freeze({
      contractVersion: transport.contractVersion,
      producerId: transport.producerId
    }),
    report
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: ["Se excluyeron " + report.excludedAmbiguousItems +
      " observaciones o vínculos ambiguos; no se usaron para formar clusters ni señales."]
  } : data;
};

const multilingualDocumentUnderstandingHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const semanticAnnotations = request.options?.semanticAnnotations;
  const report = understandMultilingualDocument(document, semanticAnnotations === undefined
    ? {}
    : { semanticAnnotations: semanticAnnotations as MultilingualDocumentSemanticAnnotations });
  const narrative = handlerContext.narrative;
  let upstreamEntityMentions: NarrativeEntityMentionsAdapterResult | undefined;
  let upstreamPronounAntecedents: NarrativePronounAntecedentAdapterResult | undefined;
  let dialogueSpeakerCandidates: ReturnType<typeof proposeNarrativeDialogueSpeakers> | undefined;
  let dialogueReferenceContext: ReturnType<typeof compareDialogueSpeakerWithPronounCandidates> | undefined;
  let upstreamObjectEvents: ReturnType<typeof auditNarrativeObjectEventBatch> | undefined;
  const warnings: string[] = [];
  const omissions: string[] = [];

  // Only consume entity mentions when Folder 2 explicitly supplies its DTO.
  // No duplicate extraction or guessed identities are introduced in Area 3.
  if (narrative?.documentIds.includes(document.documentId) &&
      Object.prototype.hasOwnProperty.call(narrative.payload, "entityMentionDiscovery")) {
    const minOccurrences = request.options?.minOccurrences;
    upstreamEntityMentions = adaptNarrativeEntityMentions({
      requestId: request.requestId,
      snapshot: document,
      discovery: narrative.payload.entityMentionDiscovery,
      ...(minOccurrences === undefined ? {} : { minOccurrences: minOccurrences as number })
    });
    warnings.push(...upstreamEntityMentions.warnings);
    omissions.push(...upstreamEntityMentions.omissions);
    dialogueSpeakerCandidates = proposeNarrativeDialogueSpeakers({
      snapshot: document,
      signalReport: report.narrativeSignals,
      entityMentions: upstreamEntityMentions.supportedMentions
    });
  }

  // Antecedent candidates are also an explicit upstream DTO. The adapter
  // validates source spans but deliberately leaves coreference unconfirmed.
  const pronounDiscovery = request.options?.pronounAntecedentDiscovery;
  if (pronounDiscovery !== undefined) {
    upstreamPronounAntecedents = adaptNarrativePronounAntecedents({
      snapshot: document,
      discovery: pronounDiscovery
    });
    warnings.push(...upstreamPronounAntecedents.source.warnings);
    omissions.push(...upstreamPronounAntecedents.source.omissions);
    if (dialogueSpeakerCandidates !== undefined) {
      dialogueReferenceContext = compareDialogueSpeakerWithPronounCandidates({
        snapshot: document,
        references: upstreamPronounAntecedents.references,
        speakerReport: dialogueSpeakerCandidates
      });
    }
  }

  const objectEventBatch = request.options?.narrativeObjectEventBatch;
  if (objectEventBatch !== undefined) {
    upstreamObjectEvents = auditNarrativeObjectEventBatch({
      requestId: request.requestId,
      snapshot: document,
      batch: objectEventBatch as NarrativeObjectEventBatchEnvelope
    });
  }

  const data = Object.freeze({
    ...report,
    ...(upstreamEntityMentions === undefined ? {} : { upstreamEntityMentions }),
    ...(upstreamPronounAntecedents === undefined ? {} : { upstreamPronounAntecedents }),
    ...(dialogueSpeakerCandidates === undefined ? {} : { dialogueSpeakerCandidates }),
    ...(dialogueReferenceContext === undefined ? {} : { dialogueReferenceContext }),
    ...(upstreamObjectEvents === undefined ? {} : { upstreamObjectEvents })
  });
  const partial =
    upstreamEntityMentions?.status === "partial" ||
    upstreamPronounAntecedents?.status === "partial";
  handlerContext.throwIfCancelled();
  return partial
    ? {
        executionStatus: "partial" as const,
        data,
        warnings,
        omissions
      }
    : Object.freeze({
        requestId: request.requestId,
        projectId: request.projectId,
        operation: request.operation,
        status: "complete" as const,
        data,
        warnings: Object.freeze(warnings),
        omissions: Object.freeze(omissions),
        engineVersion: report.version,
        contractVersion: "1.0.0" as const
      });
};



const multilingualDocumentUnderstandingBatchHandler: LiteraryOperationHandler = (request, context) => {
  if (!context || typeof context !== "object" ||
      !Array.isArray((context as LiteraryHandlerContext).documents)) {
    throw new TypeError("La operación batch requiere un LiteraryHandlerContext con snapshots resueltos.");
  }
  const handlerContext = context as LiteraryHandlerContext;
  if (handlerContext.requestId !== request.requestId) {
    throw new RangeError("El requestId del contexto no coincide con la solicitud.");
  }
  if (!Array.isArray(request.documentIds) || request.documentIds.length < 1 ||
      request.documentIds.length > 10_000 ||
      request.documentIds.some(id => typeof id !== "string" || !id.trim()) ||
      new Set(request.documentIds).size !== request.documentIds.length) {
    throw new TypeError("El batch requiere entre 1 y 10.000 documentIds únicos y explícitos.");
  }
  if (handlerContext.documents.length !== request.documentIds.length) {
    throw new RangeError("La cantidad de snapshots resueltos no coincide con los documentIds solicitados.");
  }

  const options = (request.options ?? {}) as Record<string, unknown>;
  const entityDiscoveries = options.entityMentionDiscoveriesByDocument;
  const pronounDiscoveries = options.pronounAntecedentDiscoveriesByDocument;
  const objectEventBatches = options.objectEventBatchesByDocument;
  const semanticAnnotationBundles = options.semanticAnnotationsByDocument;
  const validateDiscoveryMap = (value: unknown, label: string): Record<string, unknown> => {
    if (value === undefined) return Object.create(null) as Record<string, unknown>;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(label + " debe ser un objeto indexado por documentId.");
    }
    const map = value as Record<string, unknown>;
    for (const documentId of Object.keys(map)) {
      if (!request.documentIds.includes(documentId)) {
        throw new RangeError(label + " contiene un documentId no solicitado: " + documentId);
      }
    }
    return map;
  };
  const entityMap = validateDiscoveryMap(entityDiscoveries, "entityMentionDiscoveriesByDocument");
  const pronounMap = validateDiscoveryMap(pronounDiscoveries, "pronounAntecedentDiscoveriesByDocument");
  const objectEventMap = validateDiscoveryMap(objectEventBatches, "objectEventBatchesByDocument");
  const semanticAnnotationMap = validateDiscoveryMap(semanticAnnotationBundles, "semanticAnnotationsByDocument");

  const byLanguage: Record<string, {
    documents: number;
    utf16Units: number;
    sentences: number;
    clauseBoundaryHypotheses: number;
    connectiveCandidates: number;
    negationCandidates: number;
    modalityCandidates: number;
    verbalFormCandidates: number;
    quotedDialogueCandidates: number;
    dialogueAttributionCandidates: number;
    pronounReferenceCandidates: number;
    narrativeSentences: number;
    narrativeSignals: number;
    narrativeEventCandidates: number;
    temporalRelationCandidates: number;
    unresolvedTemporalCues: number;
    ambiguousTemporalRelations: number;
    eventLikeSentences: number;
    integrityFindings: number;
    annotatedDocuments: number;
    annotatedPropositions: number;
    annotatedEntityMentions: number;
    annotatedEntities: number;
    annotatedEventParticipants: number;
    annotatedParticipantConcordances: number;
    annotatedOperatorPairs: number;
    fullyAnnotatedPropositions: number;
    propositionsWithMissingChannels: number;
    annotationCompletionTasks: number;
    annotationTasksByChannel: Record<MultilingualAnnotationChannel, number>;
    indexedObjectEvents: number;
    indexedObjects: number;
    objectReviewItems: number;
    excludedAmbiguousObjectEvents: number;
    excludedUnorderedObjectEvents: number;
  }> = {};
  const reports: Array<Record<string, unknown>> = [];
  const warnings: string[] = [];
  const omissions: string[] = [];
  let partial = false;
  const sharedEntityIds = new Map<string, {
    entityId: string;
    entityKind: string;
    mentions: Array<{documentId:string;revision:number;evidence:NarrativeEntityMentionsAdapterResult["supportedMentions"][number]["evidence"]}>;
  }>();

  for (let index = 0; index < request.documentIds.length; index += 1) {
    handlerContext.throwIfCancelled();
    if (handlerContext.remainingMs() <= 0) {
      handlerContext.throwIfCancelled();
      throw new Error("Se agotó el presupuesto de tiempo durante la comprensión por capítulos.");
    }
    const document = handlerContext.documents[index];
    const requestedId = request.documentIds[index];
    if (!document || document.projectId !== request.projectId ||
        document.documentId !== requestedId || typeof document.text !== "string") {
      throw new RangeError("Cada snapshot debe corresponder exactamente al documentId solicitado y al mismo proyecto.");
    }
    const semanticAnnotations = semanticAnnotationMap[requestedId] as MultilingualDocumentSemanticAnnotations | undefined;
    const report = understandMultilingualDocument(document, semanticAnnotations === undefined
      ? {}
      : { semanticAnnotations });
    let upstreamEntityMentions: NarrativeEntityMentionsAdapterResult | undefined;
    let upstreamPronounAntecedents: NarrativePronounAntecedentAdapterResult | undefined;
    let dialogueSpeakerCandidates: ReturnType<typeof proposeNarrativeDialogueSpeakers> | undefined;
    let dialogueReferenceContext: ReturnType<typeof compareDialogueSpeakerWithPronounCandidates> | undefined;
    let upstreamObjectEvents: ReturnType<typeof auditNarrativeObjectEventBatch> | undefined;

    if (Object.prototype.hasOwnProperty.call(entityMap, requestedId)) {
      upstreamEntityMentions = adaptNarrativeEntityMentions({
        requestId: request.requestId + ":" + requestedId,
        snapshot: document,
        discovery: entityMap[requestedId],
        ...(options.minOccurrences === undefined ? {} : { minOccurrences: options.minOccurrences as number })
      });
      warnings.push(...upstreamEntityMentions.warnings);
      omissions.push(...upstreamEntityMentions.omissions);
      partial ||= upstreamEntityMentions.status === "partial";
      dialogueSpeakerCandidates = proposeNarrativeDialogueSpeakers({
        snapshot: document,
        signalReport: report.narrativeSignals,
        entityMentions: upstreamEntityMentions.supportedMentions
      });
      for (const mention of upstreamEntityMentions.supportedMentions) {
        const key = JSON.stringify([mention.entityKind, mention.entityId]);
        const group = sharedEntityIds.get(key) ?? {
          entityId: mention.entityId,
          entityKind: mention.entityKind,
          mentions: []
        };
        group.mentions.push({
          documentId: document.documentId,
          revision: document.revision,
          evidence: mention.evidence
        });
        sharedEntityIds.set(key, group);
      }
    }

    if (Object.prototype.hasOwnProperty.call(pronounMap, requestedId)) {
      upstreamPronounAntecedents = adaptNarrativePronounAntecedents({
        snapshot: document,
        discovery: pronounMap[requestedId]
      });
      warnings.push(...upstreamPronounAntecedents.source.warnings);
      omissions.push(...upstreamPronounAntecedents.source.omissions);
      partial ||= upstreamPronounAntecedents.status === "partial";
      if (dialogueSpeakerCandidates !== undefined) {
        dialogueReferenceContext = compareDialogueSpeakerWithPronounCandidates({
          snapshot: document,
          references: upstreamPronounAntecedents.references,
          speakerReport: dialogueSpeakerCandidates
        });
      }
    }

    if (Object.prototype.hasOwnProperty.call(objectEventMap, requestedId)) {
      upstreamObjectEvents = auditNarrativeObjectEventBatch({
        requestId: request.requestId + ":" + requestedId,
        snapshot: document,
        batch: objectEventMap[requestedId] as NarrativeObjectEventBatchEnvelope
      });
    }

    reports.push(Object.freeze({
      ...report,
      ...(upstreamEntityMentions === undefined ? {} : { upstreamEntityMentions }),
      ...(upstreamPronounAntecedents === undefined ? {} : { upstreamPronounAntecedents }),
      ...(dialogueSpeakerCandidates === undefined ? {} : { dialogueSpeakerCandidates }),
      ...(dialogueReferenceContext === undefined ? {} : { dialogueReferenceContext }),
      ...(upstreamObjectEvents === undefined ? {} : { upstreamObjectEvents })
    }));

    const row = byLanguage[report.language] ??= {
      documents: 0, utf16Units: 0, sentences: 0, clauseBoundaryHypotheses: 0,
      connectiveCandidates: 0, negationCandidates: 0, modalityCandidates: 0,
      verbalFormCandidates: 0, quotedDialogueCandidates: 0,
      dialogueAttributionCandidates: 0, pronounReferenceCandidates: 0,
      narrativeSentences: 0, narrativeSignals: 0, narrativeEventCandidates: 0,
      temporalRelationCandidates: 0, unresolvedTemporalCues: 0, ambiguousTemporalRelations: 0,
      eventLikeSentences: 0, integrityFindings: 0,
      annotatedDocuments: 0, annotatedPropositions: 0, annotatedEntityMentions: 0,
      annotatedEntities: 0, annotatedEventParticipants: 0, annotatedParticipantConcordances: 0,
      annotatedOperatorPairs: 0, fullyAnnotatedPropositions: 0, propositionsWithMissingChannels: 0,
      annotationCompletionTasks: 0,
      annotationTasksByChannel: { "entity-mentions": 0, "event-participants": 0, "clause-relations": 0,
        "participant-concordances": 0, "operator-pairs": 0, "operator-cues": 0 },
      indexedObjectEvents: 0, indexedObjects: 0, objectReviewItems: 0,
      excludedAmbiguousObjectEvents: 0, excludedUnorderedObjectEvents: 0
    };
    row.documents += 1;
    row.utf16Units += report.counts.utf16Units;
    row.sentences += report.counts.sentences;
    row.clauseBoundaryHypotheses += report.counts.clauseBoundaryHypotheses;
    row.connectiveCandidates += report.counts.connectiveCandidates;
    row.negationCandidates += report.counts.negationCandidates;
    row.modalityCandidates += report.counts.modalityCandidates;
    row.verbalFormCandidates += report.counts.verbalFormCandidates;
    row.quotedDialogueCandidates += report.counts.quotedDialogueCandidates;
    row.dialogueAttributionCandidates += report.dialogueAttribution.counts.cueCandidates;
    row.pronounReferenceCandidates += report.counts.pronounReferenceCandidates;
    row.narrativeSentences += report.counts.narrativeSentences;
    row.narrativeSignals += report.counts.narrativeSignals;
    row.narrativeEventCandidates += report.counts.narrativeEventCandidates;
    row.temporalRelationCandidates += report.counts.temporalRelationCandidates;
    row.unresolvedTemporalCues += report.counts.unresolvedTemporalCues;
    row.ambiguousTemporalRelations += report.counts.ambiguousTemporalRelations;
    row.eventLikeSentences += report.counts.eventLikeSentences;
    row.integrityFindings += report.counts.integrityFindings;
    row.annotatedDocuments += report.interpretationLedger === undefined ? 0 : 1;
    row.annotatedPropositions += report.counts.annotatedPropositions;
    row.annotatedEntityMentions += report.counts.annotatedEntityMentions;
    row.annotatedEntities += report.counts.annotatedEntities;
    row.annotatedEventParticipants += report.counts.annotatedEventParticipants;
    row.annotatedParticipantConcordances += report.counts.annotatedParticipantConcordances;
    row.annotatedOperatorPairs += report.counts.annotatedOperatorPairs;
    row.fullyAnnotatedPropositions += report.counts.fullyAnnotatedPropositions;
    row.propositionsWithMissingChannels += report.counts.propositionsWithMissingChannels;
    if (report.annotationCompletionQueue !== undefined) {
      row.annotationCompletionTasks += report.annotationCompletionQueue.counts.total;
      for (const channel of ["entity-mentions", "event-participants", "clause-relations", "participant-concordances", "operator-pairs", "operator-cues"] as const) {
        row.annotationTasksByChannel[channel] += report.annotationCompletionQueue.counts.byChannel[channel];
      }
    }
    if (upstreamObjectEvents !== undefined) {
      row.indexedObjectEvents += upstreamObjectEvents.indexedEvents;
      row.indexedObjects += upstreamObjectEvents.indexedObjects;
      row.objectReviewItems += upstreamObjectEvents.reviewItems.length;
      row.excludedAmbiguousObjectEvents += upstreamObjectEvents.excludedAmbiguousEvents;
      row.excludedUnorderedObjectEvents += upstreamObjectEvents.excludedUnorderedEvents;
    }
  }

  handlerContext.throwIfCancelled();
  const languages = Object.keys(byLanguage).sort();
  const entityIdRecurrenceGroups = [...sharedEntityIds.values()]
    .filter(group => new Set(group.mentions.map(mention => mention.documentId)).size > 1)
    .map(group => Object.freeze({
      entityId: group.entityId,
      entityKind: group.entityKind,
      documentCount: new Set(group.mentions.map(mention => mention.documentId)).size,
      occurrenceCount: group.mentions.length,
      mentions: Object.freeze(group.mentions.map(mention => Object.freeze(mention)))
    }))
    .sort((left,right) => left.entityKind.localeCompare(right.entityKind) || left.entityId.localeCompare(right.entityId));
  const data = Object.freeze({
    mode: "document-batch" as const,
    documentCount: reports.length,
    languageCount: languages.length,
    languages: Object.freeze(languages),
    byLanguage: Object.freeze(byLanguage),
    reports: Object.freeze(reports),
    entityIdRecurrence: Object.freeze({
      status: "same-upstream-entity-id-observed-not-identity-adjudicated" as const,
      groups: Object.freeze(entityIdRecurrenceGroups),
      limitations: Object.freeze([
        "Solo se agrupan IDs de entidad admitidos explícitamente por el productor y suministrados para los capítulos solicitados.",
        "La repetición del mismo ID de origen es continuidad de referencia del productor, no adjudicación independiente de identidad narrativa.",
        "No se fusionan entidades por semejanza nominal, pronombres, nombres de superficie ni proximidad textual.",
        "Menciones ambiguas y rechazadas quedan excluidas de los grupos de continuidad."
      ])
    }),
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions),
    limitations: Object.freeze([
      "Cada documento se analiza de forma independiente y conserva su propio projectId, documentId, revision e idioma.",
      "Los totales por idioma son agregados técnicos de candidatos; no acreditan precisión semántica o revisión nativa.",
      "No se fusionan personajes ni antecedentes entre capítulos fuera de IDs upstream explícitos.",
      "La continuidad narrativa interdocumental requiere evidencia explícita y validación adicional.",
      "La operación incluye candidatos de eventos y relaciones temporales locales; no confirma eventos, agentes ni cronología absoluta y no equivale a comprensión semántica completa.",
      "La continuidad de objetos usa únicamente lotes de eventos explícitos, validados contra cada capítulo; los hallazgos son candidatos editoriales y no infieren posesión, ubicación ni causalidad desde el texto.",
      "Los ledgers semánticos se consumen solo mediante semanticAnnotations o semanticAnnotationsByDocument explícitos y validados contra cada snapshot; la cobertura incompleta se conserva como hueco, no como dato inferido.",
      "Las tareas de anotación que aparecen en byLanguage proceden de la cola por documento; no confirman que los fenómenos solicitados existan en el texto."
    ])
  });

  return partial
    ? { executionStatus: "partial" as const, data, warnings, omissions }
    : Object.freeze({
        requestId: request.requestId,
        projectId: request.projectId,
        operation: request.operation,
        status: "complete" as const,
        data,
        warnings: Object.freeze(warnings),
        omissions: Object.freeze(omissions),
        engineVersion: "0.1.0",
        contractVersion: "1.0.0" as const
      });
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
const characterMotivationAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const references = request.options?.references;
  if (!Array.isArray(references)) {
    throw new TypeError("character-motivation-audit requiere options.references explícitas.");
  }
  const report = auditCharacterMotivationProgression({
    requestId: request.requestId,
    snapshot: document,
    references: references as CharacterMotivationReferenceInput[]
  });
  const adapted = adaptCharacterMotivationReportToEditorialFindings({
    auditId: ("character-motivation:" + request.requestId).slice(0, 160),
    snapshot: document,
    report
  });
  const partial = report.excludedAmbiguousReferences > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report,
    findings: adapted.findings,
    convertedTransitionCount: adapted.convertedTransitionCount,
    skippedTransitionCount: adapted.skippedTransitionCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const,
    data,
    warnings: [],
    omissions: [
      ...(report.excludedAmbiguousReferences > 0
        ? ["Se excluyeron " + report.excludedAmbiguousReferences + " referencias de motivación ambiguas."]
        : []),
      ...(adapted.skippedTransitionCount > 0
        ? ["Se omitieron " + adapted.skippedTransitionCount + " transiciones de motivación no convertibles."]
        : [])
    ]
  } : data;
};

const characterDevelopmentAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("character-development-audit requiere options.events explícitos.");
  }
  const report = auditCharacterDevelopment({
    requestId: request.requestId,
    snapshot: document,
    events: events as CharacterDevelopmentEventInput[]
  });
  const adapted = adaptCharacterDevelopmentReportToEditorialFindings({
    auditId: ("character-development:" + request.requestId).slice(0, 160),
    snapshot: document,
    report
  });
  const partial = report.excludedAmbiguousEvents > 0 ||
    report.excludedUnorderedEventPairs > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report,
    findings: adapted.findings,
    convertedTransitionCount: adapted.convertedTransitionCount,
    skippedTransitionCount: adapted.skippedTransitionCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const,
    data,
    warnings: [],
    omissions: [
      ...(report.excludedAmbiguousEvents > 0
        ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos de desarrollo ambiguos."]
        : []),
      ...(report.excludedUnorderedEventPairs > 0
        ? ["Se excluyeron " + report.excludedUnorderedEventPairs + " pares de eventos sin orden temporal inequívoco."]
        : []),
      ...(adapted.skippedTransitionCount > 0
        ? ["Se omitieron " + adapted.skippedTransitionCount + " transiciones de desarrollo no convertibles."]
        : [])
    ]
  } : data;
};

const characterActionAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const references = request.options?.references;
  if (!Array.isArray(references)) {
    throw new TypeError("character-action-audit requiere options.references explícitas.");
  }
  const report = auditCharacterActionsAgainstMotivations({
    requestId: request.requestId, snapshot: document,
    references: references as CharacterActionReferenceInput[]
  });
  const adapted = adaptCharacterActionReportToEditorialFindings({
    auditId: ("character-action:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousActions > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    convertedReviewItemCount: adapted.convertedReviewItemCount,
    skippedReviewItemCount: adapted.skippedReviewItemCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousActions > 0 ? ["Se excluyeron " + report.excludedAmbiguousActions + " acciones ambiguas."] : []),
      ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de acción no convertibles."] : [])
    ]
  } : data;
};

const characterKnowledgeAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("character-knowledge-audit requiere options.events explícitos.");
  }
  const report = auditCharacterKnowledgeProgression({
    requestId: request.requestId, snapshot: document,
    events: events as CharacterKnowledgeEventInput[]
  });
  const adapted = adaptCharacterKnowledgeReportToEditorialFindings({
    auditId: ("character-knowledge:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousEvents > 0 ||
    report.excludedUnorderedEvents > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    convertedReviewItemCount: adapted.convertedReviewItemCount,
    skippedReviewItemCount: adapted.skippedReviewItemCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de conocimiento."] : []),
      ...(report.excludedUnorderedEvents > 0 ? ["Se excluyeron " + report.excludedUnorderedEvents + " eventos de conocimiento sin orden inequívoco."] : []),
      ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de conocimiento no convertibles."] : [])
    ]
  } : data;
};

const characterMemoryAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("character-memory-audit requiere options.events explícitos.");
  }
  const report = auditCharacterMemoryContinuity({
    requestId: request.requestId, snapshot: document,
    events: events as CharacterMemoryEventInput[]
  });
  const adapted = adaptCharacterMemoryReportToEditorialFindings({
    auditId: ("character-memory:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousEvents > 0 ||
    report.excludedUnorderedEvents > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    convertedReviewItemCount: adapted.convertedReviewItemCount,
    skippedReviewItemCount: adapted.skippedReviewItemCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de memoria."] : []),
      ...(report.excludedUnorderedEvents > 0 ? ["Se excluyeron " + report.excludedUnorderedEvents + " eventos de memoria sin orden inequívoco."] : []),
      ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de memoria no convertibles."] : [])
    ]
  } : data;
};

const characterDialogueAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  if (!Array.isArray(events)) {
    throw new TypeError("character-dialogue-audit requiere options.events explícitos.");
  }
  const report = auditCharacterDialogue({
    requestId: request.requestId, snapshot: document,
    events: events as CharacterDialogueEventInput[]
  });
  const adapted = adaptCharacterDialogueReportToEditorialFindings({
    auditId: ("character-dialogue:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousUtterances > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    convertedReviewItemCount: adapted.convertedReviewItemCount,
    skippedReviewItemCount: adapted.skippedReviewItemCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousUtterances > 0 ? ["Se excluyeron " + report.excludedAmbiguousUtterances + " intervenciones ambiguas de diálogo."] : []),
      ...(adapted.skippedReviewItemCount > 0 ? ["Se omitieron " + adapted.skippedReviewItemCount + " señales de diálogo no convertibles."] : [])
    ]
  } : data;
};

const conversationFlowAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const turns = request.options?.turns;
  if (!Array.isArray(turns)) {
    throw new TypeError("conversation-flow-audit requiere options.turns explícitos.");
  }
  const report = auditConversationFlow({
    requestId: request.requestId, snapshot: document,
    turns: turns as ConversationFlowTurnInput[],
    ...(request.options?.expositionRunThreshold === undefined ? {} : {
      expositionRunThreshold: request.options.expositionRunThreshold as number
    }),
    ...(request.options?.nonProgressRunThreshold === undefined ? {} : {
      nonProgressRunThreshold: request.options.nonProgressRunThreshold as number
    })
  });
  const adapted = adaptConversationFlowReportToEditorialFindings({
    auditId: ("conversation-flow:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousTurns > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousTurns > 0 ? ["Se excluyeron " + report.excludedAmbiguousTurns + " turnos ambiguos del flujo conversacional."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de flujo conversacional no convertibles."] : [])
    ]
  } : data;
};

const dialogueQualityAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const utterances = request.options?.utterances;
  if (!Array.isArray(utterances)) {
    throw new TypeError("dialogue-quality-audit requiere options.utterances explícitas.");
  }
  const report = auditDialogueQuality({
    requestId: request.requestId, snapshot: document,
    utterances: utterances as DialogueQualityUtteranceInput[],
    ...(request.options?.monologueWordThreshold === undefined ? {} : {
      monologueWordThreshold: request.options.monologueWordThreshold as number
    }),
    ...(request.options?.voiceSimilarityThreshold === undefined ? {} : {
      voiceSimilarityThreshold: request.options.voiceSimilarityThreshold as number
    })
  });
  const adapted = adaptDialogueQualityReportToEditorialFindings({
    auditId: ("dialogue-quality:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousUtterances > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousUtterances > 0 ? ["Se excluyeron " + report.excludedAmbiguousUtterances + " intervenciones ambiguas de calidad de diálogo."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de calidad de diálogo no convertibles."] : [])
    ]
  } : data;
};

const characterConflictInteractionAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const conflictEvents = request.options?.conflictEvents;
  const interactions = request.options?.interactions;
  if (!Array.isArray(conflictEvents) || !Array.isArray(interactions)) {
    throw new TypeError("character-conflict-interaction-audit requiere options.conflictEvents y options.interactions explícitos.");
  }
  const report = auditCharacterConflictInteractions({
    requestId: request.requestId, snapshot: document,
    conflictEvents: conflictEvents as CharacterConflictRecordInput[],
    interactions: interactions as CharacterConflictInteractionInput[]
  });
  const adapted = adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: ("character-conflict:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousItems > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousItems > 0 ? ["Se excluyeron " + report.excludedAmbiguousItems + " anotaciones ambiguas de conflicto o interacción."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de conflicto no convertibles."] : [])
    ]
  } : data;
};

const characterConsequencePropagationAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const impacts = request.options?.impacts;
  if (!Array.isArray(impacts)) {
    throw new TypeError("character-consequence-propagation-audit requiere options.impacts explícitos.");
  }
  const report = auditCharacterConsequencePropagation({
    requestId: request.requestId, snapshot: document,
    impacts: impacts as CharacterConsequenceImpactInput[]
  });
  const adapted = adaptCharacterConsequenceReportToEditorialFindings({
    auditId: ("character-consequence:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousImpacts > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousImpacts > 0 ? ["Se excluyeron " + report.excludedAmbiguousImpacts + " impactos ambiguos."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de repercusión no convertibles."] : [])
    ]
  } : data;
};

const characterNarrativeAgencyAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events;
  const coverage = request.options?.coverage;
  if (!Array.isArray(events) || (coverage !== "complete-document" && coverage !== "partial")) {
    throw new TypeError("character-narrative-agency-audit requiere options.events y coverage explícitos.");
  }
  const report = auditCharacterNarrativeAgency({
    requestId: request.requestId, snapshot: document,
    coverage, events: events as CharacterAgencyEventInput[]
  });
  const adapted = adaptCharacterNarrativeAgencyReportToEditorialFindings({
    auditId: ("character-agency:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = coverage === "partial" || report.excludedAmbiguousEvents > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(coverage === "partial" ? ["La auditoría de agencia recibió cobertura parcial del documento."] : []),
      ...(report.excludedAmbiguousEvents > 0 ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos de agencia."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de agencia no convertibles."] : [])
    ]
  } : data;
};

const characterGoalDecisionAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const coverage = request.options?.coverage;
  const goals = request.options?.goals;
  const decisions = request.options?.decisions;
  const consequences = request.options?.consequences;
  if ((coverage !== "complete-document" && coverage !== "partial") ||
      !Array.isArray(goals) || !Array.isArray(decisions) || !Array.isArray(consequences)) {
    throw new TypeError("character-goal-decision-audit requiere options.coverage, goals, decisions y consequences explícitos.");
  }
  const report = auditCharacterGoalsDecisionsAndConsequences({
    requestId: request.requestId, snapshot: document, coverage,
    goals: goals as CharacterGoalInput[],
    decisions: decisions as CharacterDecisionInput[],
    consequences: consequences as CharacterConsequenceInput[]
  });
  const adapted = adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: ("character-goals:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = coverage === "partial" || report.excludedAmbiguousItems > 0 || adapted.status === "partial";
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(coverage === "partial" ? ["La auditoría de objetivos recibió cobertura parcial del documento."] : []),
      ...(report.excludedAmbiguousItems > 0 ? ["Se excluyeron " + report.excludedAmbiguousItems + " elementos ambiguos de objetivos, decisiones o consecuencias."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de objetivos no convertibles."] : [])
    ]
  } : data;
};

const narrativeContextGapAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const dependencies = request.options?.dependencies;
  if (!Array.isArray(dependencies)) {
    throw new TypeError("narrative-context-gap-audit requiere options.dependencies explícitas.");
  }
  const report = auditNarrativeContextGaps({
    requestId: request.requestId, snapshot: document,
    dependencies: dependencies as NarrativeContextDependencyInput[]
  });
  const adapted = adaptNarrativeContextGapReportToEditorialFindings({
    auditId: ("narrative-context:" + request.requestId).slice(0, 160),
    snapshot: document, report
  });
  const partial = report.excludedAmbiguousDependencies > 0 || adapted.skippedSignalCount > 0;
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report, findings: adapted.findings,
    skippedSignalCount: adapted.skippedSignalCount,
    limitations: adapted.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousDependencies > 0 ? ["Se excluyeron " + report.excludedAmbiguousDependencies + " dependencias de contexto ambiguas."] : []),
      ...(adapted.skippedSignalCount > 0 ? ["Se omitieron " + adapted.skippedSignalCount + " señales de contexto no convertibles."] : [])
    ]
  } : data;
};

const narrativeExpositionAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const blocks = request.options?.blocks;
  if (!Array.isArray(blocks)) throw new TypeError("narrative-exposition-audit requiere options.blocks explícitos.");
  const report = auditNarrativeExposition({
    requestId: request.requestId, snapshot: document, blocks: blocks as ExpositionBlockInput[],
    ...(request.options?.minSceneWords === undefined ? {} : { minSceneWords: request.options.minSceneWords as number }),
    ...(request.options?.narrativeDominanceRatio === undefined ? {} : { narrativeDominanceRatio: request.options.narrativeDominanceRatio as number }),
    ...(request.options?.dialogueDominanceRatio === undefined ? {} : { dialogueDominanceRatio: request.options.dialogueDominanceRatio as number })
  });
  const adapted = adaptNarrativeExpositionReportToEditorialFindings({ auditId: ("exposition:" + request.requestId).slice(0,160), snapshot: document, report });
  const partial = report.excludedAmbiguousBlocks > 0 || adapted.status === "partial";
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report, findings: adapted.findings, skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations });
  return partial ? { executionStatus: "partial" as const, data, warnings: adapted.warnings, omissions: adapted.omissions } : data;
};

const narrativePreparationAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const beats = request.options?.beats;
  if (!Array.isArray(beats)) throw new TypeError("narrative-preparation-audit requiere options.beats explícitos.");
  const report = auditNarrativePreparation({ requestId: request.requestId, snapshot: document, beats: beats as NarrativePreparationBeatInput[] });
  const adapted = adaptNarrativePreparationReportToEditorialFindings({ auditId: ("preparation:" + request.requestId).slice(0,160), snapshot: document, report });
  const partial = report.excludedAmbiguousBeats > 0 || adapted.status === "partial";
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report, findings: adapted.findings, skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations });
  return partial ? { executionStatus: "partial" as const, data, warnings: adapted.warnings, omissions: adapted.omissions } : data;
};

const narrativeSubplotAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events, coverage = request.options?.coverage;
  if (!Array.isArray(events) || (coverage !== "complete-document" && coverage !== "partial")) throw new TypeError("narrative-subplot-audit requiere options.events y coverage explícitos.");
  const report = auditNarrativeSubplots({ requestId: request.requestId, snapshot: document, coverage, events: events as NarrativeThreadEventInput[] });
  const adapted = adaptNarrativeSubplotReportToEditorialFindings({ auditId: ("subplot:" + request.requestId).slice(0,160), snapshot: document, report });
  const partial = coverage === "partial" || report.excludedAmbiguousEvents > 0 || adapted.status === "partial";
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report, findings: adapted.findings, skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations });
  return partial ? { executionStatus: "partial" as const, data, warnings: adapted.warnings, omissions: adapted.omissions } : data;
};

const narrativeRhythmAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const scenes = request.options?.scenes;
  if (!Array.isArray(scenes)) throw new TypeError("narrative-rhythm-audit requiere options.scenes explícitas.");
  const report = auditNarrativeRhythm({
    requestId: request.requestId, snapshot: document, scenes: scenes as NarrativeRhythmSceneInput[],
    ...(request.options?.tensionShiftThreshold === undefined ? {} : { tensionShiftThreshold: request.options.tensionShiftThreshold as number }),
    ...(request.options?.longSceneWordThreshold === undefined ? {} : { longSceneWordThreshold: request.options.longSceneWordThreshold as number })
  });
  const adapted = adaptNarrativeRhythmReportToEditorialFindings({ auditId: ("rhythm:" + request.requestId).slice(0,160), snapshot: document, report });
  const partial = report.excludedAmbiguousScenes > 0 || report.excludedAmbiguousBeats > 0 || adapted.status === "partial";
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report, findings: adapted.findings, skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations });
  return partial ? { executionStatus: "partial" as const, data, warnings: adapted.warnings, omissions: adapted.omissions } : data;
};

const narrativeConflictAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events, coverage = request.options?.coverage;
  if (!Array.isArray(events) || (coverage !== "complete-document" && coverage !== "partial")) throw new TypeError("narrative-conflict-audit requiere options.events y coverage explícitos.");
  const report = auditNarrativeConflicts({
    requestId: request.requestId, snapshot: document, coverage, events: events as NarrativeConflictEventInput[],
    ...(request.options?.stallThreshold === undefined ? {} : { stallThreshold: request.options.stallThreshold as number })
  });
  const adapted = adaptNarrativeConflictReportToEditorialFindings({ auditId: ("conflict:" + request.requestId).slice(0,160), snapshot: document, report });
  const partial = coverage === "partial" || report.excludedAmbiguousEvents > 0 || adapted.skippedSignalCount > 0;
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report, findings: adapted.findings, skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations });
  return partial ? { executionStatus: "partial" as const, data, warnings: [], omissions: [...(coverage === "partial" ? ["La auditoría de conflicto recibió cobertura parcial."] : []), ...(report.excludedAmbiguousEvents ? ["Se excluyeron " + report.excludedAmbiguousEvents + " eventos ambiguos."] : [])] } : data;
};

const narrativeThreadImpactAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const events = request.options?.events, links = request.options?.links;
  if (!Array.isArray(events) || !Array.isArray(links)) throw new TypeError("narrative-thread-impact-audit requiere options.events y links explícitos.");
  const report = auditNarrativeThreadImpacts({ requestId: request.requestId, snapshot: document, events: events as NarrativeThreadImpactEventInput[], links: links as NarrativeThreadImpactLinkInput[] });
  const adapted = adaptNarrativeThreadImpactReportToEditorialFindings({ auditId: ("thread-impact:" + request.requestId).slice(0,160), snapshot: document, report });
  const partial = report.excludedAmbiguousItems > 0 || adapted.skippedSignalCount > 0;
  const data = Object.freeze({ status: partial ? "partial" as const : "complete" as const, report, findings: adapted.findings, skippedSignalCount: adapted.skippedSignalCount, limitations: adapted.limitations });
  return partial ? { executionStatus: "partial" as const, data, warnings: [], omissions: [...(report.excludedAmbiguousItems ? ["Se excluyeron " + report.excludedAmbiguousItems + " elementos ambiguos."] : [])] } : data;
};

const narrativeRelationshipAuditHandler: LiteraryOperationHandler = (request, context) => {
  const { context: handlerContext, document } = requireSingleDocumentContext(request, context);
  handlerContext.throwIfCancelled();
  const references = request.options?.references;
  if (!Array.isArray(references)) throw new TypeError("narrative-relationship-audit requiere options.references explícitas.");
  const report: NarrativeRelationshipAuditReport = auditNarrativeRelationshipLinks({
    requestId: request.requestId, snapshot: document,
    references: references as NarrativeRelationshipAuditInput["references"]
  });
  const partial = report.excludedAmbiguousReferences > 0 || report.targetsOutsideInput.length > 0;
  const data = Object.freeze({
    status: partial ? "partial" as const : "complete" as const,
    report,
    findings: Object.freeze([]),
    limitations: report.limitations
  });
  return partial ? {
    executionStatus: "partial" as const, data, warnings: [],
    omissions: [
      ...(report.excludedAmbiguousReferences > 0 ? ["Se excluyeron " + report.excludedAmbiguousReferences + " referencias ambiguas."] : []),
      ...(report.targetsOutsideInput.length > 0 ? ["Hay " + report.targetsOutsideInput.length + " relaciones cuyo destino queda fuera de la entrada analizada."] : [])
    ]
  } : data;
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
    "narrative-relationship-audit": narrativeRelationshipAuditHandler,
    "narrative-timeline-audit": narrativeTimelineAuditHandler,
    "character-motivation-audit": characterMotivationAuditHandler,
    "character-development-audit": characterDevelopmentAuditHandler,
    "character-action-audit": characterActionAuditHandler,
    "character-knowledge-audit": characterKnowledgeAuditHandler,
    "character-memory-audit": characterMemoryAuditHandler,
    "character-relationship-audit": characterRelationshipFindingsHandler,
    "character-dialogue-audit": characterDialogueAuditHandler,
    "conversation-flow-audit": conversationFlowAuditHandler,
    "dialogue-quality-audit": dialogueQualityAuditHandler,
    "character-conflict-interaction-audit": characterConflictInteractionAuditHandler,
    "character-consequence-propagation-audit": characterConsequencePropagationAuditHandler,
    "character-narrative-agency-audit": characterNarrativeAgencyAuditHandler,
    "character-goal-decision-audit": characterGoalDecisionAuditHandler,
    "narrative-context-gap-audit": narrativeContextGapAuditHandler,
    "narrative-exposition-audit": narrativeExpositionAuditHandler,
    "narrative-preparation-audit": narrativePreparationAuditHandler,
    "narrative-subplot-audit": narrativeSubplotAuditHandler,
    "narrative-causality-audit": narrativeCausalityFindingsHandler,
    "narrative-rhythm-audit": narrativeRhythmAuditHandler,
    "narrative-conflict-audit": narrativeConflictAuditHandler,
    "narrative-thread-impact-audit": narrativeThreadImpactAuditHandler,
    "narrative-open-thread-findings": narrativeOpenThreadFindingsHandler,
    "editorial-prioritized-report": editorialPrioritizedReportHandler,
    "editorial-analysis-workflow": editorialAnalysisWorkflowHandler,
    "narrative-global-coherence-audit": narrativeGlobalCoherenceAuditHandler,
    "multilingual-document-understanding": multilingualDocumentUnderstandingHandler,
    "multilingual-document-understanding-batch": multilingualDocumentUnderstandingBatchHandler
  });
}
