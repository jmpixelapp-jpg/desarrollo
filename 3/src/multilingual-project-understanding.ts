import { createHash } from "node:crypto";
import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { understandMultilingualDocument, type MultilingualDocumentUnderstandingOptions, type MultilingualDocumentUnderstandingReport } from "./multilingual-document-understanding.js";
import type { NarrativeNeuralSequenceMemorySession } from "./narrative-neural-memory-session.js";
import { analyzeNarrativeDocumentContinuity, type NarrativeDocumentContinuityReport } from "./narrative-document-continuity.js";
import { buildNarrativeWorkContext, type NarrativeWorkContextReport } from "./narrative-work-context.js";
import { auditNarrativeEventChains, type NarrativeEventChainAuditReport } from "./narrative-event-chain-audit.js";
import { traceNarrativeReferenceRelationsAcrossEvents, type NarrativeCrossDocumentEventTraceReport } from "./narrative-cross-document-event-trace.js";
import type { NarrativeReferenceRelationComparisonReport } from "./narrative-reference-relation-comparison.js";
import type { NarrativeReferenceChainCycleAuditReport } from "./narrative-reference-chain-cycle-audit.js";
import type { NarrativeStorylineContextReport } from "./narrative-storyline-context.js";
import { adaptNarrativePronounAntecedents, type NarrativePronounAntecedentAdapterResult, type NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import { adaptNarrativeDialogueParticipantWire, type NarrativeDialogueParticipantWireAdapterReport } from "./narrative-dialogue-participant-wire-adapter.js";
import { analyzeMultilingualComprehensionCandidates, type MultilingualComprehensionCandidatePipelineInput, type MultilingualComprehensionCandidatePipelineReport } from "./multilingual-comprehension-candidate-pipeline.js";
import type { MultilingualAnnotationChannel } from "./multilingual-document-interpretation-ledger.js";
import { buildNarrativeCrossDocumentCausalLinks, type NarrativeCrossDocumentCausalLinkInput, type NarrativeCrossDocumentCausalLinksReport } from "./narrative-cross-document-causal-links.js";
import {
  buildNarrativeProjectCharacterKnowledgeContext,
  type NarrativeProjectCharacterKnowledgeOptions,
  type NarrativeProjectCharacterKnowledgeContextReport
} from "./narrative-project-character-knowledge-context.js";
import { buildNarrativeProjectDialogueContext, type NarrativeProjectDialogueDocumentInput, type NarrativeProjectDialogueContextReport } from "./narrative-project-dialogue-context.js";
import { bridgeNarrativeEventsToDialogue, type NarrativeEventDialogueBridgeReport } from "./narrative-event-dialogue-bridge.js";
import type { CharacterDialogueEventInput } from "./character-dialogue-audit.js";
import { alignNarrativeDialogueWithKnowledge, type NarrativeDialogueKnowledgeAlignmentReport } from "./narrative-dialogue-knowledge-alignment.js";
import { auditNarrativeProjectDialogueExchanges, type NarrativeProjectDialogueExchangeAuditReport } from "./narrative-project-dialogue-exchange-audit.js";
import { auditNarrativeRetrospectiveReframing, type NarrativeInterpretationRevisionInput, type NarrativeRetrospectiveReframingReport } from "./narrative-retrospective-reframing-audit.js";
import { auditNarrativeClaimsByPerspective, type NarrativeClaimPerspectiveInput, type NarrativeClaimPerspectiveAuditReport } from "./narrative-claim-perspective-audit.js";
import { synthesizeNarrativeEventInterpretation, type NarrativeEventInterpretationSynthesisReport } from "./narrative-event-interpretation-synthesis.js";
import { synthesizeNarrativeCharacterArcs, type NarrativeCharacterArcAnnotation, type NarrativeCharacterArcSynthesisReport } from "./narrative-character-arc-synthesis.js";

export const MULTILINGUAL_PROJECT_UNDERSTANDING_VERSION = "0.1.0" as const;
export const MAX_MULTILINGUAL_PROJECT_DOCUMENTS = 1_000;
export const MAX_MULTILINGUAL_PROJECT_ENTITY_MENTIONS = 50_000;
type SupportedLanguage = Exclude<EngineLanguage, "und">;

export interface ProjectEntityMention {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly annotationOrigin: "human-authored" | "synthetic-test";
  readonly evidence: TextEvidence;
}
export interface MultilingualProjectDocumentInput {
  readonly snapshot: DocumentSnapshot;
  readonly entityMentions?: readonly ProjectEntityMention[];
  readonly pronounAntecedents?: readonly NarrativePronounReference[];
  readonly semanticAnnotations?: MultilingualDocumentUnderstandingOptions["semanticAnnotations"];
  readonly comprehensionDrafts?: Omit<MultilingualComprehensionCandidatePipelineInput, "snapshot" | "baseUnderstanding">;
  /** Explicit editorial order required to carry recurrent state across chapters. */
  readonly chapterOrder?: number;
}
export type MultilingualProjectComprehensionReviewItem =
  | Readonly<{documentId:string;revision:number;module:"morphosyntax";task:MultilingualComprehensionCandidatePipelineReport["humanReviewQueue"]["morphosyntax"][number]}>
  | Readonly<{documentId:string;revision:number;module:"pragmatic-figurative";task:MultilingualComprehensionCandidatePipelineReport["humanReviewQueue"]["pragmaticFigurative"][number]}>
  | Readonly<{documentId:string;revision:number;module:"contextual-lexical-senses";task:MultilingualComprehensionCandidatePipelineReport["humanReviewQueue"]["contextualLexicalSenses"][number]}>
  | Readonly<{documentId:string;revision:number;module:"lexical-relations";task:MultilingualComprehensionCandidatePipelineReport["humanReviewQueue"]["lexicalRelations"][number]}>;

export interface MultilingualProjectUnderstandingReport {
  readonly version: typeof MULTILINGUAL_PROJECT_UNDERSTANDING_VERSION;
  readonly projectId: string;
  readonly documents: readonly MultilingualDocumentUnderstandingReport[];
  readonly comprehensionCandidatePipelines?: readonly Readonly<{documentId:string;revision:number;report:MultilingualComprehensionCandidatePipelineReport}>[];
  readonly comprehensionHumanReviewQueue?: readonly MultilingualProjectComprehensionReviewItem[];
  readonly continuity: NarrativeDocumentContinuityReport;
  readonly workContext: NarrativeWorkContextReport;
  readonly eventChainAudit: NarrativeEventChainAuditReport;
  readonly crossDocumentEventTrace?: NarrativeCrossDocumentEventTraceReport;
  readonly crossDocumentCausalLinks: NarrativeCrossDocumentCausalLinksReport;
  readonly characterKnowledgeContext?: NarrativeProjectCharacterKnowledgeContextReport;
  readonly dialogueContext?: NarrativeProjectDialogueContextReport;
  readonly dialogueParticipantAssignments?: NarrativeDialogueParticipantWireAdapterReport;
  readonly pronounAntecedentImports?: readonly NarrativePronounAntecedentAdapterResult[];
  readonly eventDialogueBridge?: NarrativeEventDialogueBridgeReport;
  readonly dialogueExchangeAudit?: NarrativeProjectDialogueExchangeAuditReport;
  readonly dialogueKnowledgeAlignment?: NarrativeDialogueKnowledgeAlignmentReport;
  readonly retrospectiveReframing?: NarrativeRetrospectiveReframingReport;
  readonly claimPerspectiveAudit?: NarrativeClaimPerspectiveAuditReport;
  readonly eventInterpretationSynthesis: NarrativeEventInterpretationSynthesisReport;
  readonly characterArcSynthesis?: NarrativeCharacterArcSynthesisReport;
  readonly languageCounts: Readonly<Partial<Record<SupportedLanguage, number>>>;
  readonly counts: Readonly<{
    documents: number;
    neuralDocuments: number;
    neuralMemoryDocuments: number;
    neuralEvidenceCandidates: number;
    neuralEvidenceAbstentions: number;
    comprehensionCandidateDocuments: number;
    comprehensionCandidateModulesExecuted: number;
    comprehensionHumanReviewTasks: number;
    languages: number;
    entityMentions: number;
    recurringCharacters: number;
    crossDocumentCharacterOccurrences: number;
    ambiguousMentionsExcludedFromContinuity: number;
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
    annotationTasksByChannel: Readonly<Record<MultilingualAnnotationChannel, number>>;
    narrativeEvents: number;
    narrativeTemporalEdges: number;
    narrativeCausalEdges: number;
    narrativeCorrelationEdges: number;
    characterImpacts: number;
    storylineReports: number;
    eventChainNodes: number;
    eventChainTemporalEdges: number;
    eventChainCausalEdges: number;
    eventChainCorrelationEdges: number;
    eventChainBranchingNodes: number;
    eventChainConvergingNodes: number;
    eventChainTemporalCycleComponents: number;
    eventChainEventsInTemporalCycles: number;
    eventChainCausalCycleComponents: number;
    eventChainEventsInCausalCycles: number;
    crossDocumentEventTransitions: number;
    crossDocumentCausalLinks: number;
    crossDocumentCausalLinksSupported: number;
    crossDocumentCausalLinksAmbiguous: number;
    crossDocumentCausalCorrelations: number;
    characterKnowledgeTracks: number;
    characterMemoryTracks: number;
    characterKnowledgeEntries: number;
    characterMemoryEntries: number;
    dialogueDocuments: number;
    interpretedEventDossiers: number;
    characterArcDossiers: number;
    characterArcAnnotations: number;
    characterArcDecisions: number;
    characterArcConsequences: number;
    characterArcUnresolvedRelations: number;
    eventsWithCausalContext: number;
    eventsWithDialogueContext: number;
    eventsWithPerspectiveContext: number;
    eventsRequiringInterpretiveReview: number;
    perspectiveClaimGroups: number;
    sameContextClaimConflicts: number;
    perspectiveClaimVariations: number;
    timelineClaimVariations: number;
    ambiguousClaimGroups: number;
    retrospectiveInterpretationRevisions: number;
    retrospectiveReframingLinks: number;
    retrospectiveContradictionsForReview: number;
    dialogueKnowledgeAlignments: number;
    dialogueKnowledgeCompatibleAcquisitions: number;
    dialogueKnowledgeUnmatched: number;
    dialogueExchangeLinks: number;
    dialogueExchangeLinksAcrossDocuments: number;
    dialogueExchangeProblems: number;
    dialogueUtterancesLocated: number;
    dialogueUtterancesAmbiguous: number;
    dialogueUtterancesUnmatched: number;
    dialogueSpeakerCandidates: number;
    dialoguePronounMatches: number;
    dialogueAmbiguousMatches: number;
    importedParticipantAssignments: number;
    importedUnresolvedPronounReferences: number;
    importedPronounAntecedentFindings: number;
    knowledgeTransfers: number;
    knowledgeTransfersWithPriorSource: number;
    unresolvedKnowledgeTransferSources: number;
    epistemicDivergences: number;
    epistemicTrajectories: number;
    crossDocumentRelationTraces: number;
    crossDocumentRelationTracesWithEventContext: number;
    crossDocumentCycleTraces: number;
    crossDocumentCyclesWithEventContext: number;
  }>;
  readonly limitations: readonly string[];
}
function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}

/**
 * Carries the project's recurrent neural memory across explicitly ordered chapters.
 * Editorial chapter order is supplied by the caller and is never inferred.
 */
export async function understandMultilingualProjectWithNeuralMemory(
  input: Omit<Parameters<typeof understandMultilingualProject>[0], "neuralReports">,
  session: Pick<NarrativeNeuralSequenceMemorySession, "analyzeChapter">
): Promise<MultilingualProjectUnderstandingReport> {
  if (!input || typeof input !== "object" || !session || typeof session.analyzeChapter !== "function") {
    throw new TypeError("Se requieren un proyecto y una sesión de memoria neuronal.");
  }
  canonicalId(input.projectId, "projectId");
  if (!Array.isArray(input.documents) || input.documents.length < 1 ||
      input.documents.length > MAX_MULTILINGUAL_PROJECT_DOCUMENTS) {
    throw new RangeError("documents debe contener entre 1 y 1.000 snapshots.");
  }
  const seenOrders = new Set<string>();
  const ordered = input.documents.map((item, index) => {
    if (!item?.snapshot || item.snapshot.projectId !== input.projectId) {
      throw new TypeError("documents[" + index + "] requiere un snapshot del proyecto correcto.");
    }
    if (typeof item.snapshot.narrativeId !== "string" || !item.snapshot.narrativeId.trim()) {
      throw new TypeError("documents[" + index + "] requiere narrativeId explícito.");
    }
    if (!Number.isSafeInteger(item.chapterOrder) || (item.chapterOrder ?? -1) < 0) {
      throw new TypeError("documents[" + index + "] requiere chapterOrder entero explícito.");
    }
    const narrativeId = item.snapshot.narrativeId;
    canonicalId(narrativeId, "snapshot.narrativeId");
    const orderKey = narrativeId + "\\u001f" + item.chapterOrder;
    if (seenOrders.has(orderKey)) throw new RangeError("chapterOrder duplicado dentro de narrativeId: " + narrativeId);
    seenOrders.add(orderKey);
    return { item, narrativeId, chapterOrder: item.chapterOrder as number };
  }).sort((a, b) => a.narrativeId < b.narrativeId ? -1 : a.narrativeId > b.narrativeId ? 1 :
    a.chapterOrder - b.chapterOrder || (a.item.snapshot.documentId < b.item.snapshot.documentId ? -1 : 1));
  const reports: MultilingualDocumentUnderstandingReport[] = [];
  for (const entry of ordered) {
    reports.push(await session.analyzeChapter(entry.item.snapshot, {
      entityMentions: (entry.item.entityMentions ?? []).map((mention: ProjectEntityMention) => ({
        entityId: mention.entityId, entityKind: mention.entityKind,
        status: mention.status, annotationOrigin: mention.annotationOrigin,
        evidence: mention.evidence
      })),
      ...(entry.item.pronounAntecedents ? { pronounAntecedents: entry.item.pronounAntecedents } : {}),
      ...(entry.item.semanticAnnotations ? { semanticAnnotations: entry.item.semanticAnnotations } : {})
    }));
  }
  return understandMultilingualProject({ ...input, neuralReports: reports });
}

/**
 * Runs the complete-document interpretation pass for an ordered project document set,
 * then composes cross-document character recurrence from upstream entity IDs.
 * It never merges identities, concatenates offsets, or infers chronology from file order.
 */
export function understandMultilingualProject(input: {
  readonly projectId: string;
  readonly documents: readonly MultilingualProjectDocumentInput[];
  readonly storylineReports?: readonly NarrativeStorylineContextReport[];
  readonly referenceRelationComparison?: NarrativeReferenceRelationComparisonReport;
  readonly referenceChainCycleAudit?: NarrativeReferenceChainCycleAuditReport;
  readonly crossDocumentCausalLinks?: readonly NarrativeCrossDocumentCausalLinkInput[];
  readonly characterKnowledgeContext?: NarrativeProjectCharacterKnowledgeOptions;
  readonly dialogueContext?: readonly NarrativeProjectDialogueDocumentInput[];
  readonly dialogueParticipantAssignments?: unknown;
  readonly pronounAntecedentDiscoveries?: readonly { readonly snapshot: DocumentSnapshot; readonly discovery: unknown }[];
  readonly dialogueEvents?: readonly CharacterDialogueEventInput[];
  readonly interpretationRevisions?: readonly NarrativeInterpretationRevisionInput[];
  readonly perspectiveClaims?: readonly NarrativeClaimPerspectiveInput[];
  readonly characterArcAnnotations?: readonly NarrativeCharacterArcAnnotation[];
  /** Exact neural reports already computed by a recurrent chapter session. */
  readonly neuralReports?: readonly MultilingualDocumentUnderstandingReport[];
}): MultilingualProjectUnderstandingReport {
  if (!input || typeof input !== "object") throw new TypeError("Se requiere un proyecto y sus documentos.");
  canonicalId(input.projectId, "projectId");
  const storylineReports = input.storylineReports ?? [];
  if (!Array.isArray(storylineReports)) throw new TypeError("storylineReports debe ser una lista de informes narrativos por documento.");
  const hasRelationComparison = input.referenceRelationComparison !== undefined;
  const hasReferenceCycleAudit = input.referenceChainCycleAudit !== undefined;
  if (hasRelationComparison !== hasReferenceCycleAudit) {
    throw new TypeError("referenceRelationComparison y referenceChainCycleAudit deben suministrarse juntos.");
  }
  if (!Array.isArray(input.documents) || input.documents.length < 1 ||
      input.documents.length > MAX_MULTILINGUAL_PROJECT_DOCUMENTS) {
    throw new RangeError("documents debe contener entre 1 y 1.000 snapshots.");
  }
  const neuralReportsByDocument = new Map<string, MultilingualDocumentUnderstandingReport>();
  if (input.neuralReports !== undefined) {
    if (!Array.isArray(input.neuralReports) || input.neuralReports.length !== input.documents.length) {
      throw new RangeError("neuralReports debe contener exactamente un informe por snapshot.");
    }
    for (const report of input.neuralReports) {
      if (!report || report.projectId !== input.projectId || neuralReportsByDocument.has(report.documentId)) {
        throw new RangeError("neuralReports contiene proyecto incorrecto o documentId duplicado.");
      }
      neuralReportsByDocument.set(report.documentId, report);
    }
    if (neuralReportsByDocument.size !== input.documents.length) {
      throw new RangeError("neuralReports debe cubrir cada documentId exactamente una vez.");
    }
  }
  const documentIds = new Set<string>();
  let mentionCount = 0;
  const languageCounts: Partial<Record<SupportedLanguage, number>> = {};
  const documents: MultilingualDocumentUnderstandingReport[] = [];
  const comprehensionCandidatePipelines: Array<Readonly<{documentId:string;revision:number;report:MultilingualComprehensionCandidatePipelineReport}>> = [];
  const dialogueParticipantAssignments = input.dialogueParticipantAssignments === undefined ? undefined : adaptNarrativeDialogueParticipantWire({ projectId: input.projectId, snapshots: input.documents.map(item => item.snapshot), payload: input.dialogueParticipantAssignments });
  const importedReferencesByDocument = new Map((dialogueParticipantAssignments?.documents ?? []).map(item => [item.documentId, item.references]));
  if(input.pronounAntecedentDiscoveries!==undefined&&!Array.isArray(input.pronounAntecedentDiscoveries))throw new TypeError("pronounAntecedentDiscoveries debe ser una lista.");
  const pronounAntecedentImports:NarrativePronounAntecedentAdapterResult[]=[];
  const importedCandidateReferencesByDocument=new Map<string,NarrativePronounReference[]>();
  for(const [index,entry] of (input.pronounAntecedentDiscoveries??[]).entries()){
    if(!entry||!entry.snapshot)throw new TypeError("pronounAntecedentDiscoveries["+index+"] debe incluir snapshot.");
    const source=entry.snapshot,expected=input.documents.find(item=>item.snapshot.documentId===source.documentId)?.snapshot;
    if(!expected||source.projectId!==input.projectId||source.revision!==expected.revision||source.language!==expected.language||source.sourceFormat!==expected.sourceFormat||source.text!==expected.text)throw new RangeError("El descubrimiento pronominal no corresponde al snapshot exacto del proyecto.");
    if(importedCandidateReferencesByDocument.has(source.documentId))throw new RangeError("Hay más de un informe pronominal importado para el mismo documento.");
    const report=adaptNarrativePronounAntecedents({snapshot:expected,discovery:entry.discovery});
    pronounAntecedentImports.push(report);
    importedCandidateReferencesByDocument.set(source.documentId,[...report.references]);
  }
  const continuityInputs: Array<{
    snapshot: DocumentSnapshot;
    entityMentions: Array<{entityId:string;entityKind:string;status:"supported"|"ambiguous";evidence:TextEvidence}>;
  }> = [];
  for (let index = 0; index < input.documents.length; index += 1) {
    const item = input.documents[index];
    if (!item || !item.snapshot || typeof item.snapshot !== "object") {
      throw new TypeError("documents[" + index + "] debe contener snapshot.");
    }
    const snapshot = item.snapshot;
    if (snapshot.projectId !== input.projectId) {
      throw new RangeError("Todos los snapshots deben pertenecer al projectId solicitado.");
    }
    canonicalId(snapshot.documentId, "snapshot.documentId");
    if (documentIds.has(snapshot.documentId)) throw new RangeError("documentId duplicado en el proyecto.");
    documentIds.add(snapshot.documentId);
    const mentions = item.entityMentions ?? [];
    if (!Array.isArray(mentions)) throw new TypeError("entityMentions debe ser una lista.");
    mentionCount += mentions.length;
    if (mentionCount > MAX_MULTILINGUAL_PROJECT_ENTITY_MENTIONS) {
      throw new RangeError("El proyecto supera 50.000 menciones de entidad.");
    }
    for (const mention of mentions) {
      if (!mention || typeof mention.entityId !== "string" || !mention.entityId.trim() ||
          typeof mention.entityKind !== "string" || !mention.entityKind.trim() ||
          (mention.status !== "supported" && mention.status !== "ambiguous") ||
          (mention.annotationOrigin !== "human-authored" && mention.annotationOrigin !== "synthetic-test")) {
        throw new TypeError("Mención de entidad de proyecto inválida.");
      }
    }
    const importedReferences = importedReferencesByDocument.get(snapshot.documentId) ?? [];
    const candidateReferences = importedCandidateReferencesByDocument.get(snapshot.documentId) ?? [];
    const explicitReferences = [...(item.pronounAntecedents ?? []), ...importedReferences, ...candidateReferences];
    const pronounSpans = new Set<string>();
    for (const reference of explicitReferences) {
      const key = JSON.stringify([reference.pronounEvidence.documentId, reference.pronounEvidence.revision, reference.pronounEvidence.start, reference.pronounEvidence.end]);
      if (pronounSpans.has(key)) throw new RangeError("Una referencia pronominal aparece tanto en la entrada directa como en el envelope de Área 2.");
      pronounSpans.add(key);
    }
    const neuralReport = neuralReportsByDocument.get(snapshot.documentId);
    if (input.neuralReports !== undefined && !neuralReport) {
      throw new RangeError("Falta el informe neuronal del documentId: " + snapshot.documentId);
    }
    let report: MultilingualDocumentUnderstandingReport;
    if (neuralReport) {
      const snapshotHash = createHash("sha256").update(snapshot.text, "utf8").digest("hex");
      if (neuralReport.revision !== snapshot.revision || neuralReport.language !== snapshot.language ||
          neuralReport.variantTag !== snapshot.variantTag || neuralReport.sourceTextSha256 !== snapshotHash) {
        throw new RangeError("El informe neuronal no corresponde al snapshot exacto del proyecto.");
      }
      report = neuralReport;
    } else {
      report = understandMultilingualDocument(snapshot, {
        entityMentions: mentions,
        pronounAntecedents: explicitReferences,
        semanticAnnotations: item.semanticAnnotations
      });
    }
    documents.push(report);
    if (item.comprehensionDrafts !== undefined) {
      const candidateReport = analyzeMultilingualComprehensionCandidates({ snapshot, baseUnderstanding: report, ...item.comprehensionDrafts });
      comprehensionCandidatePipelines.push(Object.freeze({ documentId: snapshot.documentId, revision: snapshot.revision, report: candidateReport }));
    }
    const language = snapshot.language as SupportedLanguage;
    languageCounts[language] = (languageCounts[language] ?? 0) + 1;
    continuityInputs.push({
      snapshot,
      entityMentions: mentions.map(mention => ({
        entityId: mention.entityId,
        entityKind: mention.entityKind,
        status: mention.status,
        evidence: mention.evidence
      }))
    });
  }
  const continuity = analyzeNarrativeDocumentContinuity({
    projectId: input.projectId,
    documents: continuityInputs
  });
  // Existing per-document storyline annotations are consolidated only after
  // every event/link is checked against the exact snapshot and revision.
  const workContext = buildNarrativeWorkContext({
    snapshots: input.documents.map(item => item.snapshot),
    reports: storylineReports
  });
  const claimPerspectiveAudit = input.perspectiveClaims
    ? auditNarrativeClaimsByPerspective({ projectId: input.projectId, snapshots: input.documents.map(item => item.snapshot), eventAnchors: workContext.events.map(event => ({ eventId: event.eventId, evidence: event.evidence })), claims: input.perspectiveClaims })
    : undefined;
  const retrospectiveReframing = input.interpretationRevisions
    ? auditNarrativeRetrospectiveReframing({ projectId: input.projectId, snapshots: input.documents.map(item => item.snapshot), eventAnchors: workContext.events.map(event => ({ eventId: event.eventId, evidence: event.evidence })), revisions: input.interpretationRevisions })
    : undefined;
  const crossDocumentCausalLinks = buildNarrativeCrossDocumentCausalLinks({
    projectId: input.projectId,
    snapshots: input.documents.map(item => item.snapshot),
    events: workContext.events,
    ...(input.crossDocumentCausalLinks !== undefined ? { links: input.crossDocumentCausalLinks } : {})
  });
  const dialogueKnowledgeAlignment = input.dialogueEvents && input.characterKnowledgeContext
    ? alignNarrativeDialogueWithKnowledge({ projectId: input.projectId, snapshots: input.documents.map(item => item.snapshot), dialogueEvents: input.dialogueEvents, knowledgeEvents: input.characterKnowledgeContext.knowledgeEvents })
    : undefined;
  const dialogueExchangeAudit = input.dialogueEvents
    ? auditNarrativeProjectDialogueExchanges({ projectId: input.projectId, snapshots: input.documents.map(item => item.snapshot), events: input.dialogueEvents })
    : undefined;
  const eventDialogueBridge = input.dialogueEvents
    ? bridgeNarrativeEventsToDialogue({ work: workContext, snapshots: input.documents.map(item => item.snapshot), dialogueEvents: input.dialogueEvents })
    : undefined;
  const dialogueContext = input.dialogueContext
    ? buildNarrativeProjectDialogueContext({ projectId: input.projectId, snapshots: input.documents.map(item => item.snapshot), documents: input.dialogueContext })
    : undefined;
  const characterKnowledgeContext = input.characterKnowledgeContext
    ? buildNarrativeProjectCharacterKnowledgeContext({
        work: workContext,
        snapshots: input.documents.map(item => item.snapshot),
        options: input.characterKnowledgeContext
      })
    : undefined;
  // Adapt the validated project work context to the storyline contract consumed
  // by the existing event-chain audit. The work builder has already verified
  // all evidence against exact source snapshots and rejected cross-document edges.
  const compiledStoryline: NarrativeStorylineContextReport = {
    version: workContext.version,
    projectId: workContext.projectId,
    events: workContext.events,
    temporalEdges: workContext.temporalEdges,
    causalEdges: workContext.causalEdges,
    characterImpacts: workContext.characterImpacts,
    characters: [],
    counts: {
      events: workContext.counts.events,
      temporalEdges: workContext.counts.temporalEdges,
      ambiguousTemporalEdges: workContext.temporalEdges.filter(edge => edge.status === "ambiguous").length,
      causalEdges: workContext.causalEdges.filter(edge => edge.relation !== "correlates-with" && edge.status === "supported").length,
      correlationEdges: workContext.causalEdges.filter(edge => edge.relation === "correlates-with").length,
      ambiguousCausalEdges: workContext.causalEdges.filter(edge => edge.relation !== "correlates-with" && edge.status === "ambiguous").length,
      characterImpacts: workContext.counts.characterImpacts,
      ambiguousCharacterImpacts: workContext.characterImpacts.filter(impact => impact.status === "ambiguous").length,
      characters: workContext.counts.characters
    },
    limitations: workContext.limitations
  };
  const eventChainAudit = auditNarrativeEventChains({ storyline: compiledStoryline });
  const crossDocumentEventTrace = hasRelationComparison
    ? traceNarrativeReferenceRelationsAcrossEvents({
        storyline: compiledStoryline,
        relationComparison: input.referenceRelationComparison!,
        cycleAudit: input.referenceChainCycleAudit!
      })
    : undefined;
  const branchingKinds = new Set(["branching", "mixed-branching"]);
  const convergingKinds = new Set(["converging", "mixed-branching"]);
  const branchingNodes = eventChainAudit.nodes.filter(node =>
    branchingKinds.has(node.temporalBranching) || branchingKinds.has(node.causalBranching)
  ).length;
  const convergingNodes = eventChainAudit.nodes.filter(node =>
    convergingKinds.has(node.temporalBranching) || convergingKinds.has(node.causalBranching)
  ).length;
  const annotationTasksByChannel: Readonly<Record<MultilingualAnnotationChannel, number>> = Object.freeze({
    "entity-mentions": documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.byChannel["entity-mentions"] ?? 0), 0),
    "event-participants": documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.byChannel["event-participants"] ?? 0), 0),
    "clause-relations": documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.byChannel["clause-relations"] ?? 0), 0),
    "participant-concordances": documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.byChannel["participant-concordances"] ?? 0), 0),
    "operator-pairs": documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.byChannel["operator-pairs"] ?? 0), 0),
    "operator-cues": documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.byChannel["operator-cues"] ?? 0), 0)
  });
  const annotationCompletionTasks = documents.reduce((sum, item) => sum + (item.annotationCompletionQueue?.counts.total ?? 0), 0);
  const eventInterpretationSynthesis = synthesizeNarrativeEventInterpretation({ work: workContext, crossDocumentCausalLinks, ...(eventDialogueBridge ? { dialogueBridge: eventDialogueBridge } : {}), ...(claimPerspectiveAudit ? { perspectiveClaims: claimPerspectiveAudit } : {}), ...(retrospectiveReframing ? { retrospectiveReframing } : {}) });
  const characterArcSynthesis = input.characterArcAnnotations
    ? synthesizeNarrativeCharacterArcs({ work: workContext, snapshots: input.documents.map(item => item.snapshot), annotations: input.characterArcAnnotations })
    : undefined;
  const comprehensionHumanReviewQueue: MultilingualProjectComprehensionReviewItem[] = [];
  for (const entry of comprehensionCandidatePipelines) {
    const { documentId, revision, report } = entry;
    for (const task of report.humanReviewQueue.morphosyntax) comprehensionHumanReviewQueue.push(Object.freeze({documentId,revision,module:"morphosyntax",task}));
    for (const task of report.humanReviewQueue.pragmaticFigurative) comprehensionHumanReviewQueue.push(Object.freeze({documentId,revision,module:"pragmatic-figurative",task}));
    for (const task of report.humanReviewQueue.contextualLexicalSenses) comprehensionHumanReviewQueue.push(Object.freeze({documentId,revision,module:"contextual-lexical-senses",task}));
    for (const task of report.humanReviewQueue.lexicalRelations) comprehensionHumanReviewQueue.push(Object.freeze({documentId,revision,module:"lexical-relations",task}));
  }
  const languages = Object.keys(languageCounts) as SupportedLanguage[];
  return Object.freeze({
    version: MULTILINGUAL_PROJECT_UNDERSTANDING_VERSION,
    projectId: input.projectId,
    documents: Object.freeze(documents),
    ...(comprehensionCandidatePipelines.length ? { comprehensionCandidatePipelines: Object.freeze(comprehensionCandidatePipelines) } : {}),
    ...(comprehensionHumanReviewQueue.length ? { comprehensionHumanReviewQueue: Object.freeze(comprehensionHumanReviewQueue) } : {}),
    continuity,
    workContext,
    eventChainAudit,
    ...(crossDocumentEventTrace ? { crossDocumentEventTrace } : {}),
    crossDocumentCausalLinks,
    ...(characterKnowledgeContext ? { characterKnowledgeContext } : {}),
    ...(dialogueContext ? { dialogueContext } : {}),
    ...(dialogueParticipantAssignments ? { dialogueParticipantAssignments } : {}),
    ...(pronounAntecedentImports ? { pronounAntecedentImports: Object.freeze(pronounAntecedentImports) } : {}),
    ...(eventDialogueBridge ? { eventDialogueBridge } : {}),
    ...(dialogueExchangeAudit ? { dialogueExchangeAudit } : {}),
    ...(dialogueKnowledgeAlignment ? { dialogueKnowledgeAlignment } : {}),
    ...(retrospectiveReframing ? { retrospectiveReframing } : {}),
    ...(claimPerspectiveAudit ? { claimPerspectiveAudit } : {}),
    eventInterpretationSynthesis,
    ...(characterArcSynthesis ? { characterArcSynthesis } : {}),
    languageCounts: Object.freeze({ ...languageCounts }),
    counts: Object.freeze({
      documents: documents.length,
      neuralDocuments: documents.filter(item => !!item.neuralEvidence).length,
      neuralMemoryDocuments: documents.filter(item => !!item.neuralMemoryState).length,
      neuralEvidenceCandidates: documents.reduce((sum, item) => sum + (item.counts.neuralEvidenceCandidates ?? 0), 0),
      neuralEvidenceAbstentions: documents.reduce((sum, item) => sum + (item.counts.neuralEvidenceAbstentions ?? 0), 0),
      comprehensionCandidateDocuments: comprehensionCandidatePipelines.length,
      comprehensionCandidateModulesExecuted: comprehensionCandidatePipelines.reduce((sum,item)=>sum+item.report.moduleCoverage.executedModuleCount,0),
      comprehensionHumanReviewTasks: comprehensionCandidatePipelines.reduce((sum,item)=>sum+item.report.humanReviewQueue.totalTaskCount,0),
      languages: languages.length,
      entityMentions: mentionCount,
      recurringCharacters: continuity.recurringCharacters.length,
      crossDocumentCharacterOccurrences: continuity.recurringCharacters.reduce((sum, item) => sum + item.occurrenceCount, 0),
      ambiguousMentionsExcludedFromContinuity: continuity.excludedAmbiguousMentions,
      annotatedDocuments: documents.filter(item => !!item.interpretationLedger).length,
      annotatedPropositions: documents.reduce((sum, item) => sum + (item.interpretationLedger?.counts.propositions ?? 0), 0),
      annotatedEntityMentions: documents.reduce((sum, item) => sum + (item.interpretationLedger?.counts.entityMentions ?? 0), 0),
      annotatedEntities: documents.reduce((sum, item) => sum + (item.interpretationLedger?.counts.entities ?? 0), 0),
      annotatedEventParticipants: documents.reduce((sum, item) => sum + (item.interpretationLedger?.counts.eventParticipants ?? 0), 0),
      annotatedParticipantConcordances: documents.reduce((sum, item) => sum + (item.interpretationLedger?.counts.participantConcordances ?? 0), 0),
      annotatedOperatorPairs: documents.reduce((sum, item) => sum + (item.interpretationLedger?.counts.operatorPairs ?? 0), 0),
      fullyAnnotatedPropositions: documents.reduce((sum, item) => sum + (item.interpretationLedger?.coverage.fullyAnnotatedPropositions ?? 0), 0),
      propositionsWithMissingChannels: documents.reduce((sum, item) => sum + (item.interpretationLedger?.coverage.propositionsWithMissingChannels ?? 0), 0),
      annotationCompletionTasks,
      annotationTasksByChannel,
      narrativeEvents: workContext.counts.events,
      narrativeTemporalEdges: workContext.counts.temporalEdges,
      narrativeCausalEdges: workContext.counts.causalEdges,
      narrativeCorrelationEdges: workContext.counts.correlationEdges,
      characterImpacts: workContext.counts.characterImpacts,
      storylineReports: storylineReports.length,
      eventChainNodes: eventChainAudit.nodes.length,
      eventChainTemporalEdges: eventChainAudit.temporalEdges.length,
      eventChainCausalEdges: eventChainAudit.causalEdges.length,
      eventChainCorrelationEdges: eventChainAudit.correlationEdges.length,
      eventChainBranchingNodes: branchingNodes,
      eventChainConvergingNodes: convergingNodes,
      eventChainTemporalCycleComponents: eventChainAudit.counts.temporalCycleComponents,
      eventChainEventsInTemporalCycles: eventChainAudit.counts.eventsInTemporalCycles,
      eventChainCausalCycleComponents: eventChainAudit.counts.causalCycleComponents,
      eventChainEventsInCausalCycles: eventChainAudit.counts.eventsInCausalCycles,
      crossDocumentEventTransitions: eventChainAudit.counts.crossDocumentEventTransitions,
      crossDocumentCausalLinks: crossDocumentCausalLinks.counts.links,
      crossDocumentCausalLinksSupported: crossDocumentCausalLinks.counts.supported,
      crossDocumentCausalLinksAmbiguous: crossDocumentCausalLinks.counts.ambiguous,
      crossDocumentCausalCorrelations: crossDocumentCausalLinks.counts.correlations,
      characterKnowledgeTracks: characterKnowledgeContext?.counts.knowledgeTracks ?? 0,
      characterMemoryTracks: characterKnowledgeContext?.counts.memoryTracks ?? 0,
      characterKnowledgeEntries: characterKnowledgeContext?.counts.knowledgeEntries ?? 0,
      characterMemoryEntries: characterKnowledgeContext?.counts.memoryEntries ?? 0,
      dialogueDocuments: dialogueContext?.counts.documents ?? 0,
      interpretedEventDossiers: eventInterpretationSynthesis.counts.events,
      characterArcDossiers: characterArcSynthesis?.counts.characters ?? 0,
      characterArcAnnotations: characterArcSynthesis?.counts.annotations ?? 0,
      characterArcDecisions: characterArcSynthesis?.counts.decisions ?? 0,
      characterArcConsequences: characterArcSynthesis?.counts.consequences ?? 0,
      characterArcUnresolvedRelations: characterArcSynthesis?.counts.unresolvedRelations ?? 0,
      eventsWithCausalContext: eventInterpretationSynthesis.counts.eventsWithCausalContext,
      eventsWithDialogueContext: eventInterpretationSynthesis.counts.eventsWithDialogue,
      eventsWithPerspectiveContext: eventInterpretationSynthesis.counts.eventsWithPerspectiveClaims,
      eventsRequiringInterpretiveReview: eventInterpretationSynthesis.counts.eventsRequiringReview,
      perspectiveClaimGroups: claimPerspectiveAudit?.counts.propositions ?? 0,
      sameContextClaimConflicts: claimPerspectiveAudit?.counts.sameContextConflicts ?? 0,
      perspectiveClaimVariations: claimPerspectiveAudit?.counts.perspectiveVariations ?? 0,
      timelineClaimVariations: claimPerspectiveAudit?.counts.timelineVariations ?? 0,
      ambiguousClaimGroups: claimPerspectiveAudit?.counts.ambiguousGroups ?? 0,
      retrospectiveInterpretationRevisions: retrospectiveReframing?.counts.revisions ?? 0,
      retrospectiveReframingLinks: retrospectiveReframing?.counts.linkedRevisions ?? 0,
      retrospectiveContradictionsForReview: retrospectiveReframing?.counts.contradictionsForReview ?? 0,
      dialogueKnowledgeAlignments: dialogueKnowledgeAlignment?.counts.candidateUtterances ?? 0,
      dialogueKnowledgeCompatibleAcquisitions: dialogueKnowledgeAlignment?.counts.compatibleTemporalAlignments ?? 0,
      dialogueKnowledgeUnmatched: dialogueKnowledgeAlignment?.counts.unmatched ?? 0,
      dialogueExchangeLinks: dialogueExchangeAudit?.counts.validLinks ?? 0,
      dialogueExchangeLinksAcrossDocuments: dialogueExchangeAudit?.counts.linkedAcrossDocuments ?? 0,
      dialogueExchangeProblems: dialogueExchangeAudit?.findings.filter(item => item.status !== "linked-question-valid").length ?? 0,
      dialogueUtterancesLocated: eventDialogueBridge?.counts.uniquelyLocated ?? 0,
      dialogueUtterancesAmbiguous: eventDialogueBridge?.counts.ambiguousLocations ?? 0,
      dialogueUtterancesUnmatched: eventDialogueBridge?.counts.unmatched ?? 0,
      dialogueSpeakerCandidates: dialogueContext?.counts.speakerCandidates ?? 0,
      dialoguePronounMatches: dialogueContext?.counts.matchedPronounReferences ?? 0,
      dialogueAmbiguousMatches: dialogueContext?.counts.ambiguousContextMatches ?? 0,
      importedParticipantAssignments: dialogueParticipantAssignments?.counts.assignments ?? 0,
      importedUnresolvedPronounReferences: dialogueParticipantAssignments?.counts.unresolvedPronounReferences ?? 0,
      importedPronounAntecedentFindings: pronounAntecedentImports?.reduce((sum,item)=>sum+item.references.length,0) ?? 0,
      knowledgeTransfers: characterKnowledgeContext?.counts.transmissions ?? 0,
      knowledgeTransfersWithPriorSource: characterKnowledgeContext?.counts.priorSourceAcquisitions ?? 0,
      unresolvedKnowledgeTransferSources: characterKnowledgeContext?.counts.unresolvedTransmissionSources ?? 0,
      epistemicDivergences: characterKnowledgeContext?.counts.epistemicDivergences ?? 0,
      epistemicTrajectories: characterKnowledgeContext?.counts.epistemicTrajectories ?? 0,
      crossDocumentRelationTraces: crossDocumentEventTrace?.counts.relationTraces ?? 0,
      crossDocumentRelationTracesWithEventContext: crossDocumentEventTrace?.counts.relationTracesWithEventContext ?? 0,
      crossDocumentCycleTraces: crossDocumentEventTrace?.counts.cycleTraces ?? 0,
      crossDocumentCyclesWithEventContext: crossDocumentEventTrace?.counts.cyclesWithEventContext ?? 0
    }),
    limitations: Object.freeze([
      "La continuidad entre documentos depende de entityId previamente suministrados; el agregador no descubre ni reconcilia identidades.",
      "El orden de entrada solo conserva el orden de presentación del lote; no demuestra cronología de la historia.",
      "Las coapariciones y relaciones temporales siguen siendo candidatos por documento; no se inventan enlaces entre capítulos: los causales solo aparecen en crossDocumentCausalLinks cuando se suministran anotaciones explícitas con evidencia de ambos extremos y del pasaje relacional.",
      "Cada evidencia mantiene documentId y revision propios; no se concatenan capítulos ni se fabrican offsets globales.",
      "Las menciones ambiguas se excluyen de la recurrencia y no se usan para unir personajes.",
      "Los ledgers semánticos se incluyen solo para documentos con los cinco informes auditados suministrados; los documentos sin bundle permanecen sin interpretación semántica agregada.",
      "Los contadores de anotación y la cobertura incompleta se agregan desde los ledgers validados; ningún canal ausente se completa por inferencia.",
      "Las tareas de anotación se agregan desde annotationCompletionQueue por capítulo y canal; indican trabajo pendiente, no presencia confirmada del fenómeno.",
      "El workContext consolida solo informes narrativos por documento cuya evidencia coincide con el snapshot exacto; documentos sin informe permanecen inventariados sin inferir ausencia de eventos.",
      "Las relaciones temporales y causales locales se conservan dentro del documento de origen; los vínculos causales entre capítulos solo aparecen en crossDocumentCausalLinks cuando se suministran anotaciones explícitas con evidencia de ambos extremos y del pasaje relacional.",
      "eventChainAudit orienta solo after/before explícitos, mantiene causalidad separada de correlación y describe topología de aristas, no confirma una trama ni una cronología humana.",
      ...(crossDocumentEventTrace ? ["crossDocumentEventTrace enlaza variaciones de anotación y ciclos estructurales con los eventos asociados a los mismos IDs upstream; no confirma identidad, contradicción ni causalidad."] : []),
      ...crossDocumentCausalLinks.limitations,
      ...(characterKnowledgeContext ? characterKnowledgeContext.limitations : []),
      ...(dialogueContext ? dialogueContext.limitations : []),
      ...(eventDialogueBridge ? eventDialogueBridge.limitations : []),
      ...(dialogueExchangeAudit ? dialogueExchangeAudit.limitations : []),
      ...(dialogueKnowledgeAlignment ? dialogueKnowledgeAlignment.limitations : []),
      ...(retrospectiveReframing ? retrospectiveReframing.limitations : []),
      ...(claimPerspectiveAudit ? claimPerspectiveAudit.limitations : []),
      ...eventInterpretationSynthesis.limitations,
      ...(characterArcSynthesis ? characterArcSynthesis.limitations : []),
      ...(input.neuralReports ? ["La memoria recurrente sigue el chapterOrder editorial explícito suministrado por el llamador; ese orden no demuestra por sí solo la cronología diegética."] : []),
      "La ejecución sobre 30 códigos y fixtures sintéticos no acredita precisión lingüística ni comprensión humana validada."
    ])
  });
}
