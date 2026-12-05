import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { NarrativeCrossDocumentCausalLinksReport } from "./narrative-cross-document-causal-links.js";
import type { NarrativeEventDialogueBridgeReport } from "./narrative-event-dialogue-bridge.js";
import type { NarrativeClaimPerspectiveAuditReport } from "./narrative-claim-perspective-audit.js";
import type { NarrativeRetrospectiveReframingReport } from "./narrative-retrospective-reframing-audit.js";
import type { NarrativeProjectDialogueExchangeAuditReport } from "./narrative-project-dialogue-exchange-audit.js";
import type { NarrativeProjectCharacterKnowledgeContextReport } from "./narrative-project-character-knowledge-context.js";
import type { NarrativeReferenceChainContextReport } from "./narrative-reference-chain-context.js";
import type { NarrativeCharacterArcSynthesisReport } from "./narrative-character-arc-synthesis.js";

export const NARRATIVE_EVENT_INTERPRETATION_SYNTHESIS_VERSION = "0.1.0" as const;
export interface NarrativeEventInterpretationDossier {
  readonly eventId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly evidence: NarrativeWorkContextReport["events"][number]["evidence"];
  readonly cooccurringEntityIds: readonly string[];
  readonly previousSourceEventId: string | null;
  readonly nextSourceEventId: string | null;
  readonly incomingTemporalRelations: readonly string[];
  readonly outgoingTemporalRelations: readonly string[];
  readonly incomingCausalLinks: readonly string[];
  readonly outgoingCausalLinks: readonly string[];
  readonly characterImpacts: readonly string[];
  readonly knowledgeObservations: readonly Readonly<{
    entryId: string;
    domain: "knowledge" | "memory";
    continuityGroupId: string;
    sourceCharacterId: string;
    itemId: string;
    timelineId: string;
    documentOrder: number;
    chronologyOrder: number;
    eventKind: string;
    epistemicOrOriginKind: string;
    sourceStatus: "supported" | "ambiguous";
    sequenceStatus: "ordered" | "order-tie";
    sourceEventId?: string;
    sourceRelation?: "transmitted" | "corroborated" | "contradicted" | "unknown";
  }>[];
  readonly characterDecisionConsequenceLinks: readonly Readonly<{
    decisionAnnotationId: string;
    consequenceAnnotationId: string;
    characterId: string;
    timelineId: string;
    decisionEventId: string;
    consequenceEventId: string;
    causalStatus: "annotated-supported" | "annotated-ambiguous" | "annotated-candidate" | "no-explicit-causal-edge";
    causalLinkId?: string;
    causalLinkIds?: readonly string[];
    causalRelation?: string;
    causalEvidences?: readonly NarrativeWorkContextReport["causalEdges"][number]["evidence"][];
    decisionEvidence: NarrativeCharacterArcSynthesisReport["dossiers"][number]["entries"][number]["evidence"];
    consequenceEvidence: NarrativeCharacterArcSynthesisReport["dossiers"][number]["entries"][number]["evidence"];
    causalEvidence?: NarrativeWorkContextReport["causalEdges"][number]["evidence"];
  }>[];
  readonly characterArcEntries: readonly Readonly<{
    annotationId: string;
    characterId: string;
    eventId: string;
    kind: "state-change" | "decision" | "consequence";
    chronologyOrder: number;
    timelineId: string;
    status: "supported" | "ambiguous";
    relationStatus: "linked" | "ambiguous" | "unlinked";
    relatedAnnotationIds: readonly string[];
    description?: string;
    evidence: NarrativeCharacterArcSynthesisReport["dossiers"][number]["entries"][number]["evidence"];
    precedingDialogueContext: readonly Readonly<{
      utteranceId: string;
      speakerId: string;
      recipientId: string;
      timelineId: string;
      eventKind: string;
      matchStatus: string;
      sourceStatus: "supported" | "ambiguous";
      resolutionStatus: string;
      contextStatus: "preceding-supported-dialogue" | "review-required";
      evidence: NarrativeEventDialogueBridgeReport["matches"][number]["utteranceEvidence"];
    }>[];
    precedingKnowledgeContext: readonly Readonly<{
      entryId: string;
      domain: "knowledge" | "memory";
      itemId: string;
      eventKind: string;
      epistemicOrOriginKind: string;
      documentId: string;
      revision: number;
      documentOrder: number;
      chronologyOrder: number;
      scopedCharacterId: string;
      continuityGroupId: string;
      continuityStatus?: "reviewed-continuity" | "identity-conflict" | "unlinked";
      sourceId?: string;
      sourceRelation?: "transmitted" | "corroborated" | "contradicted" | "unknown";
      sourceEventId?: string;
      sourceChain?: readonly string[];
      sourceStatus: "supported" | "ambiguous";
      sequenceStatus: "ordered" | "order-tie";
      contextStatus: "earlier-ordered-observation" | "review-required";
      declaredContradictionStatus: "declared-against-prior-observation" | "no-declared-contradiction" | "review-required";
      itemStateAtDecision: "observed-before-decision" | "forgotten-before-decision" | "rejected-before-decision" | "corrected-before-decision" | "review-required";
      itemEpistemicStateAtDecision: "fact" | "rumor" | "suspicion" | "deception" | "unknown" | "review-required";
      itemStateEvidenceEntryId?: string;
      relatedPriorEntryIds: readonly string[];
      evidence: NarrativeProjectCharacterKnowledgeContextReport["evolution"]["tracks"][number]["entries"][number]["evidence"];
    }>[];
    dialogueKnowledgeTransferContext: readonly Readonly<{
      utteranceId: string;
      knowledgeEntryId: string;
      speakerId: string;
      recipientId: string;
      itemId: string;
      sourceEventId: string;
      sourceRelation: "transmitted";
      contextStatus: "explicit-supported-transfer" | "review-required";
      dialogueEvidence: NarrativeEventDialogueBridgeReport["matches"][number]["utteranceEvidence"];
      knowledgeEvidence: NarrativeProjectCharacterKnowledgeContextReport["evolution"]["tracks"][number]["entries"][number]["evidence"];
    }>[];
  }>[];
  readonly referenceChainFindings: readonly Readonly<{
    findingId: string;
    candidateEntityId: string;
    claimId: string;
    annotationId: string;
    relationKind: string;
    annotationStatus: "supported" | "ambiguous";
    resolutionStatus: "not-confirmed";
    matchedEndpoint: "source" | "target";
    matchedEntityId: string;
    matchedDocumentId: string;
    matchedContinuityStatus: "reviewed-continuity" | "identity-conflict" | "unlinked";
    chainContextStatus: "linked-indirect-claims" | "ambiguous-indirect-claims" | "identity-conflict-context";
    relatedEndpoint: Readonly<{ entityId: string; scopedCharacterId: string; documentId: string; revision: number; continuityGroupId: string; continuityStatus: "reviewed-continuity" | "identity-conflict" | "unlinked" }>;
    sourceEvidence: NarrativeReferenceChainContextReport["items"][number]["linkedIndirectClaims"][number]["sourceEvidence"];
    targetEvidence: NarrativeReferenceChainContextReport["items"][number]["linkedIndirectClaims"][number]["targetEvidence"];
    evidenceDocumentRelation: "same-document" | "cross-document";
  }>[];
  readonly dialogueUtterances: readonly string[];
  readonly dialogueExchangeFindings: readonly Readonly<{
    answerUtteranceId: string;
    questionUtteranceId: string;
    status: NarrativeProjectDialogueExchangeAuditReport["findings"][number]["status"];
    roleInExchange: "answer" | "question";
    relatedDocumentId?: string;
    explanation: string;
  }>[];
  readonly dialogueTurns: readonly Readonly<{
    utteranceId: string;
    speakerId: string;
    recipientId: string;
    timelineId: string;
    eventKind: string;
    matchStatus: string;
    sourceStatus: string;
    resolutionStatus: "not-confirmed";
    utteranceEvidence: NarrativeEventDialogueBridgeReport["matches"][number]["utteranceEvidence"];
  }>[];
  readonly ambiguousDialogueUtterances: readonly string[];
  readonly propositionGroups: readonly string[];
  readonly retrospectiveInterpretations: readonly string[];
  readonly reviewSignals: readonly string[];
}
export interface NarrativeEventInterpretationSynthesisReport {
  readonly version: typeof NARRATIVE_EVENT_INTERPRETATION_SYNTHESIS_VERSION;
  readonly projectId: string;
  readonly dossiers: readonly NarrativeEventInterpretationDossier[];
  readonly counts: Readonly<{
    events: number;
    eventsWithCausalContext: number;
    eventsWithCharacterImpacts: number;
    eventsWithDialogue: number;
    eventsWithPerspectiveClaims: number;
    eventsWithRetrospectiveInterpretation: number;
    eventsWithReferenceChainContext: number;
    eventsWithAmbiguousReferenceChainClaims: number;
    eventsWithIdentityConflictReferenceChains: number;
    eventsWithCharacterArcEntries: number;
    eventsWithCharacterDecisions: number;
    eventsWithCharacterConsequences: number;
    eventsWithAmbiguousCharacterArcEntries: number;
    eventsWithDecisionConsequenceLinks: number;
    eventsWithAnnotatedDecisionConsequenceCausality: number;
    eventsWithAmbiguousDecisionConsequenceCausality: number;
    decisionConsequenceLinksWithoutExplicitCausality: number;
    eventsWithPrecedingKnowledgeContext: number;
    eventsWithPrecedingDialogueContext: number;
    precedingDialogueContextTurns: number;
    ambiguousPrecedingDialogueContextTurns: number;
    precedingKnowledgeContextEntries: number;
    ambiguousPrecedingKnowledgeContextEntries: number;
    explicitDialogueKnowledgeTransferLinks: number;
    eventsWithKnowledgeObservations: number;
    eventsWithAmbiguousKnowledgeObservations: number;
    eventsWithTiedKnowledgeObservations: number;
    eventsRequiringReview: number;
  }>;
  readonly limitations: readonly string[];
}
/**
 * Builds event-centred interpretation dossiers from validated upstream annotations.
 * This is a traceable synthesis index, not an automatic narrative paraphrase or truth engine.
 */
export function synthesizeNarrativeEventInterpretation(input: {
  readonly work: NarrativeWorkContextReport;
  readonly crossDocumentCausalLinks?: NarrativeCrossDocumentCausalLinksReport;
  readonly dialogueBridge?: NarrativeEventDialogueBridgeReport;
  readonly perspectiveClaims?: NarrativeClaimPerspectiveAuditReport;
  readonly retrospectiveReframing?: NarrativeRetrospectiveReframingReport;
  readonly dialogueExchanges?: NarrativeProjectDialogueExchangeAuditReport;
  readonly characterKnowledgeContext?: NarrativeProjectCharacterKnowledgeContextReport;
  readonly referenceChainContext?: NarrativeReferenceChainContextReport;
  readonly characterArcs?: NarrativeCharacterArcSynthesisReport;
}): NarrativeEventInterpretationSynthesisReport {
  const work=input?.work;
  if(!work||work.version!=="0.1.0"||!Array.isArray(work.events)||!Array.isArray(work.temporalEdges)||
    !Array.isArray(work.causalEdges)||!Array.isArray(work.characterImpacts)) {
    throw new TypeError("Se requiere un contexto de obra narrativo válido.");
  }
  const projectId=work.projectId;
  const optional=[input.crossDocumentCausalLinks,input.dialogueBridge,input.perspectiveClaims,input.retrospectiveReframing,input.dialogueExchanges,input.characterKnowledgeContext,input.referenceChainContext,input.characterArcs].filter(Boolean) as Array<{projectId:string}>;
  if(optional.some(report=>report.projectId!==projectId)) throw new RangeError("Los informes de síntesis deben pertenecer al mismo proyecto.");
  const eventIds=new Set(work.events.map(event=>event.eventId));
  if(eventIds.size!==work.events.length) throw new RangeError("El contexto de obra contiene eventId duplicados.");
  const assertUniqueIds=(ids:readonly string[],label:string)=>{
    if(new Set(ids).size!==ids.length) throw new RangeError(label+" contiene identificadores duplicados.");
  };
  assertUniqueIds(work.temporalEdges.map(edge=>edge.relationId),"Las relaciones temporales");
  assertUniqueIds(work.causalEdges.map(edge=>edge.linkId),"Los vínculos causales");
  assertUniqueIds(work.characterImpacts.map(impact=>impact.impactId),"Los impactos de personajes");
  for(const edge of work.temporalEdges){
    if(!eventIds.has(edge.fromEventId)||!eventIds.has(edge.toEventId)||
       edge.referenceEventCandidateIds.some(eventId=>!eventIds.has(eventId))){
      throw new RangeError("Una relación temporal referencia un acontecimiento ausente.");
    }
  }
  for(const edge of work.causalEdges){
    if(!eventIds.has(edge.causeEventId)||!eventIds.has(edge.effectEventId)){
      throw new RangeError("Un vínculo causal interno referencia un acontecimiento ausente.");
    }
  }
  for(const impact of work.characterImpacts){
    if(!eventIds.has(impact.eventId)){
      throw new RangeError("Un impacto de personaje referencia un acontecimiento ausente.");
    }
  }
  const dialogueUtteranceIds=new Set<string>();
  for(const match of input.dialogueBridge?.matches??[]){
    if(dialogueUtteranceIds.has(match.utteranceId)){
      throw new RangeError("El puente de diálogo contiene utteranceId duplicados.");
    }
    dialogueUtteranceIds.add(match.utteranceId);
    if(match.eventCandidateIds.some(eventId=>!eventIds.has(eventId))){
      throw new RangeError("Un turno de diálogo apunta a un acontecimiento ausente.");
    }
  }
  for(const group of input.perspectiveClaims?.groups??[]){
    if(group.eventIds.some(eventId=>!eventIds.has(eventId))){
      throw new RangeError("Un grupo de perspectiva apunta a un acontecimiento ausente.");
    }
  }
  const externalCausal=input.crossDocumentCausalLinks?.links??[];
  for(const link of externalCausal) if(!eventIds.has(link.causeEventId)||!eventIds.has(link.effectEventId)) throw new RangeError("Un vínculo causal externo apunta a un acontecimiento ausente.");
  const indexBy=<T,>(items:readonly T[],keyOf:(item:T)=>string):Map<string,T[]>=>{
    const index=new Map<string,T[]>();
    for(const item of items){const key=keyOf(item);const bucket=index.get(key);if(bucket)bucket.push(item);else index.set(key,[item]);}
    return index;
  };
  const temporalIncoming=indexBy(work.temporalEdges,edge=>edge.toEventId);
  const temporalOutgoing=indexBy(work.temporalEdges,edge=>edge.fromEventId);
  const causalIncoming=indexBy(work.causalEdges,edge=>edge.effectEventId);
  const causalOutgoing=indexBy(work.causalEdges,edge=>edge.causeEventId);
  const externalIncoming=indexBy(externalCausal,edge=>edge.effectEventId);
  const externalOutgoing=indexBy(externalCausal,edge=>edge.causeEventId);
  const impactsByEvent=indexBy(work.characterImpacts,impact=>impact.eventId);
  const dialogueByEvent=new Map<string,NonNullable<typeof input.dialogueBridge>["matches"][number][]>();
  for(const match of input.dialogueBridge?.matches??[]) for(const eventId of new Set(match.eventCandidateIds)){
    const bucket=dialogueByEvent.get(eventId);if(bucket)bucket.push(match);else dialogueByEvent.set(eventId,[match]);
  }
  // Cross-event transfer lookup: a character may acquire information in one chapter
  // and make a decision in a later event, within the same document revision.
  const dialogueByDocumentTimelineParticipant=new Map<string,NonNullable<typeof input.dialogueBridge>["matches"][number][]>();
  const dialogueDocumentParticipantKey=(projectId:string,documentId:string,revision:number,timelineId:string,characterId:string)=>
    projectId+"\u0000"+documentId+"\u0000"+revision+"\u0000"+timelineId+"\u0000"+characterId;
  for(const match of input.dialogueBridge?.matches??[]) for(const characterId of new Set([match.speakerId,match.recipientId])){
    const key=dialogueDocumentParticipantKey(match.utteranceEvidence.projectId,match.utteranceEvidence.documentId,match.utteranceEvidence.revision,match.timelineId,characterId);
    const bucket=dialogueByDocumentTimelineParticipant.get(key);
    if(bucket)bucket.push(match);else dialogueByDocumentTimelineParticipant.set(key,[match]);
  }
  const claimsByEvent=new Map<string,NonNullable<typeof input.perspectiveClaims>["groups"][number][]>();
  for(const group of input.perspectiveClaims?.groups??[]) for(const eventId of new Set(group.eventIds)){
    const bucket=claimsByEvent.get(eventId);if(bucket)bucket.push(group);else claimsByEvent.set(eventId,[group]);
  }
  const revisionsByEvent=indexBy(input.retrospectiveReframing?.findings??[],finding=>finding.targetEventId);
  const externalCausalByEvent=new Map<string,typeof externalCausal[number][]>();
  for(const edge of externalCausal) for(const eventId of new Set([edge.causeEventId,edge.effectEventId])){
    const bucket=externalCausalByEvent.get(eventId);if(bucket)bucket.push(edge);else externalCausalByEvent.set(eventId,[edge]);
  }
  const allKnowledgeEntries=(input.characterKnowledgeContext?.evolution.tracks??[]).flatMap(track=>track.entries);
  const knowledgeByDocumentRevision=new Map<string,typeof allKnowledgeEntries>();
  const knowledgeByCharacterTimelineDocumentRevision=new Map<string,typeof allKnowledgeEntries>();
  const knowledgeByCharacterTimelineDocumentRevisionItem=new Map<string,typeof allKnowledgeEntries>();
  const knowledgeByContinuityTimeline=new Map<string,typeof allKnowledgeEntries>();
  const knowledgeContextKey=(documentId:string,revision:number,characterId:string,timelineId:string)=>
    documentId+"\u0000"+revision+"\u0000"+characterId+"\u0000"+timelineId;
  const knowledgeItemContextKey=(documentId:string,revision:number,characterId:string,timelineId:string,domain:string,itemId:string)=>
    knowledgeContextKey(documentId,revision,characterId,timelineId)+"\u0000"+domain+"\u0000"+itemId;
  for(const entry of allKnowledgeEntries){
    const documentKey=entry.documentId+"\u0000"+entry.revision;
    const documentBucket=knowledgeByDocumentRevision.get(documentKey);
    if(documentBucket)documentBucket.push(entry);else knowledgeByDocumentRevision.set(documentKey,[entry]);
    const contextKey=knowledgeContextKey(entry.documentId,entry.revision,entry.scopedCharacterId,entry.timelineId);
    const contextBucket=knowledgeByCharacterTimelineDocumentRevision.get(contextKey);
    if(contextBucket)contextBucket.push(entry);else knowledgeByCharacterTimelineDocumentRevision.set(contextKey,[entry]);
    const itemKey=knowledgeItemContextKey(entry.documentId,entry.revision,entry.scopedCharacterId,entry.timelineId,entry.domain,entry.itemId);
    const itemBucket=knowledgeByCharacterTimelineDocumentRevisionItem.get(itemKey);
    if(itemBucket)itemBucket.push(entry);else knowledgeByCharacterTimelineDocumentRevisionItem.set(itemKey,[entry]);
    const continuityKey=entry.continuityGroupId+"\u0000"+entry.timelineId;
    const continuityBucket=knowledgeByContinuityTimeline.get(continuityKey);
    if(continuityBucket)continuityBucket.push(entry);else knowledgeByContinuityTimeline.set(continuityKey,[entry]);
  }
  // Explicit transmission provenance index: event + timeline + receiving character.
  const transmissionKnowledgeByEventTimelineRecipient=new Map<string,typeof allKnowledgeEntries>();
  const transmissionKnowledgeKey=(eventId:string,timelineId:string,recipientId:string)=>
    eventId+"\u0000"+timelineId+"\u0000"+recipientId;
  for(const entry of allKnowledgeEntries){
    if(entry.domain!=="knowledge"||entry.sourceRelation!=="transmitted"||!entry.sourceEventId) continue;
    const key=transmissionKnowledgeKey(entry.sourceEventId,entry.timelineId,entry.scopedCharacterId);
    const bucket=transmissionKnowledgeByEventTimelineRecipient.get(key);
    if(bucket)bucket.push(entry);else transmissionKnowledgeByEventTimelineRecipient.set(key,[entry]);
  }
  const characterEntriesByEvent=new Map<string,{characterId:string;entry:NonNullable<typeof input.characterArcs>["dossiers"][number]["entries"][number]}[]>();
  const characterEntriesById=new Map<string,Map<string,NonNullable<typeof input.characterArcs>["dossiers"][number]["entries"][number]>>();
  for(const character of input.characterArcs?.dossiers??[]){
    if(characterEntriesById.has(character.characterId)) {
      throw new RangeError("La síntesis de arcos contiene dossiers duplicados para un personaje.");
    }
    const byId=new Map<string,NonNullable<typeof input.characterArcs>["dossiers"][number]["entries"][number]>();
    for(const entry of character.entries){
      if(byId.has(entry.annotationId)) {
        throw new RangeError("La síntesis de arcos contiene annotationId duplicados para un personaje.");
      }
      byId.set(entry.annotationId,entry);
      const bucket=characterEntriesByEvent.get(entry.eventId);
      const value={characterId:character.characterId,entry};
      if(bucket)bucket.push(value);else characterEntriesByEvent.set(entry.eventId,[value]);
    }
    characterEntriesById.set(character.characterId,byId);
  }
  const eventsById=new Map(work.events.map(event=>[event.eventId,event]));
  const causalByEventPair=new Map<string,typeof work.causalEdges[number][]>();
  for(const edge of work.causalEdges){
    const key=edge.causeEventId+"\u0000"+edge.effectEventId;
    const bucket=causalByEventPair.get(key);
    if(bucket)bucket.push(edge);else causalByEventPair.set(key,[edge]);
  }
  const exchangesByDocumentRevision=new Map<string,Array<NonNullable<typeof input.dialogueExchanges>["findings"][number]>>();
  for(const finding of input.dialogueExchanges?.findings??[]){
    const keys=new Set([finding.answerEvidence.documentId+"\u0000"+finding.answerEvidence.revision,...(finding.questionEvidence?[finding.questionEvidence.documentId+"\u0000"+finding.questionEvidence.revision]:[])]);
    for(const key of keys){const bucket=exchangesByDocumentRevision.get(key);if(bucket){if(!bucket.includes(finding))bucket.push(finding);}else exchangesByDocumentRevision.set(key,[finding]);}
  }
  const referenceClaimsByDocumentRevision=new Map<string,Array<{
    context:NonNullable<typeof input.referenceChainContext>["items"][number];
    claim:NonNullable<typeof input.referenceChainContext>["items"][number]["linkedIndirectClaims"][number];
  }>>();
  for(const context of input.referenceChainContext?.items??[]) for(const claim of context.linkedIndirectClaims){
    const matchedEvidence=claim.matchedEndpoint==="source"?claim.sourceEvidence:claim.targetEvidence;
    const key=matchedEvidence.documentId+"\u0000"+matchedEvidence.revision;
    const bucket=referenceClaimsByDocumentRevision.get(key);
    const value={context,claim};
    if(bucket)bucket.push(value);else referenceClaimsByDocumentRevision.set(key,[value]);
  }
  const dossiers: NarrativeEventInterpretationDossier[] = [];
  for(const event of work.events) {
    const evidenceContainedByEvent=(evidence:{projectId:string;documentId:string;revision:number;start:number;end:number;excerpt:string})=>{
      const relativeStart=evidence.start-event.evidence.start;
      const relativeEnd=evidence.end-event.evidence.start;
      return evidence.projectId===projectId&&evidence.documentId===event.evidence.documentId&&
        evidence.revision===event.evidence.revision&&Number.isSafeInteger(relativeStart)&&
        Number.isSafeInteger(relativeEnd)&&relativeStart>=0&&relativeEnd>relativeStart&&
        relativeEnd<=event.evidence.excerpt.length&&
        event.evidence.excerpt.slice(relativeStart,relativeEnd)===evidence.excerpt;
    };
    const incomingTemporal=(temporalIncoming.get(event.eventId)??[]).map(edge=>edge.relationId);
    const outgoingTemporal=(temporalOutgoing.get(event.eventId)??[]).map(edge=>edge.relationId);
    const incomingCausal=[...(causalIncoming.get(event.eventId)??[]).map(edge=>edge.linkId),
      ...(externalIncoming.get(event.eventId)??[]).map(edge=>edge.linkId)];
    const outgoingCausal=[...(causalOutgoing.get(event.eventId)??[]).map(edge=>edge.linkId),
      ...(externalOutgoing.get(event.eventId)??[]).map(edge=>edge.linkId)];
    const impacts=(impactsByEvent.get(event.eventId)??[]).map(impact=>impact.impactId);
    const dialogue=dialogueByEvent.get(event.eventId)??[];
    const claims=claimsByEvent.get(event.eventId)??[];
    const exchangeCandidates=exchangesByDocumentRevision.get(event.evidence.documentId+"\u0000"+event.evidence.revision)??[];
    const exchanges=exchangeCandidates.flatMap(finding=>{
      const contains=(evidence:{documentId:string;revision:number;start:number;end:number})=>
        evidence.documentId===event.evidence.documentId&&evidence.revision===event.evidence.revision&&
        event.evidence.start<=evidence.start&&event.evidence.end>=evidence.end;
      const matchesAnswer=contains(finding.answerEvidence);
      const matchesQuestion=!!finding.questionEvidence&&contains(finding.questionEvidence);
      return [
        ...(matchesAnswer?[{answerUtteranceId:finding.answerUtteranceId,questionUtteranceId:finding.questionUtteranceId,status:finding.status,roleInExchange:"answer" as const,...(finding.questionDocumentId?{relatedDocumentId:finding.questionDocumentId}:{}),explanation:finding.explanation}]:[]),
        ...(matchesQuestion?[{answerUtteranceId:finding.answerUtteranceId,questionUtteranceId:finding.questionUtteranceId,status:finding.status,roleInExchange:"question" as const,relatedDocumentId:finding.answerDocumentId,explanation:finding.explanation}]:[])
      ];
    });
    const revisions=revisionsByEvent.get(event.eventId)??[];
    const eventCharacterEntries=characterEntriesByEvent.get(event.eventId)??[];
    const characterArcEntries=eventCharacterEntries
      .filter(({entry})=>entry.eventId===event.eventId)
      .filter(({entry})=>{
        const evidence=entry.evidence;
        const relativeStart=evidence.start-event.evidence.start;
        const relativeEnd=evidence.end-event.evidence.start;
        return evidence.projectId===projectId&&evidence.documentId===event.evidence.documentId&&
          evidence.revision===event.evidence.revision&&relativeStart>=0&&relativeEnd<=event.evidence.excerpt.length&&
          event.evidence.excerpt.slice(relativeStart,relativeEnd)===evidence.excerpt;
      })
      .map(({entry,characterId})=>Object.freeze({
        annotationId:entry.annotationId,characterId,eventId:entry.eventId,kind:entry.kind,
        chronologyOrder:entry.chronologyOrder,timelineId:entry.timelineId,status:entry.status,
        relationStatus:entry.relationStatus,relatedAnnotationIds:Object.freeze([...entry.relatedAnnotationIds]),
        ...(entry.description!==undefined?{description:entry.description}:{}),evidence:entry.evidence,
        precedingDialogueContext:Object.freeze(entry.kind==="decision"?(dialogueByDocumentTimelineParticipant.get(
          dialogueDocumentParticipantKey(projectId,entry.evidence.documentId,entry.evidence.revision,entry.timelineId,characterId))??[])
          .filter(match=>match.utteranceEvidence.projectId===projectId&&
            match.utteranceEvidence.documentId===entry.evidence.documentId&&
            match.utteranceEvidence.revision===entry.evidence.revision&&
            match.utteranceEvidence.end<=entry.evidence.start&&
            (match.speakerId===characterId||match.recipientId===characterId))
          .sort((a,b)=>a.utteranceEvidence.start-b.utteranceEvidence.start||a.utteranceId.localeCompare(b.utteranceId))
          .map(match=>Object.freeze({
            utteranceId:match.utteranceId,speakerId:match.speakerId,recipientId:match.recipientId,
            timelineId:match.timelineId,eventKind:match.eventKind,matchStatus:match.matchStatus,
            sourceStatus:match.sourceStatus,resolutionStatus:match.resolutionStatus,
            contextStatus:match.matchStatus==="unique-containing-event"&&match.sourceStatus==="supported"?
              "preceding-supported-dialogue" as const:"review-required" as const,
            evidence:match.utteranceEvidence
          }))):[]),
        precedingKnowledgeContext:Object.freeze(entry.kind==="decision"?(()=>{
          const scopedCharacterId=entry.evidence.documentId+"@"+entry.evidence.revision+"::"+characterId;
          const localEntries=knowledgeByCharacterTimelineDocumentRevision.get(
            knowledgeContextKey(entry.evidence.documentId,entry.evidence.revision,scopedCharacterId,entry.timelineId))??[];
          const continuityIds=[...new Set(localEntries.map(item=>item.continuityGroupId))];
          const reviewedContinuity=localEntries.length>0&&localEntries.every(item=>item.continuityStatus==="reviewed-continuity");
          const stableSourceCharacter=localEntries.length>0&&localEntries.every(item=>
            item.sourceCharacterId===localEntries[0]!.sourceCharacterId);
          // Cross-document context requires reviewed continuity and the same stable
          // source-character identity; a reused continuityGroupId must never leak
          // another character's knowledge into this decision.
          const candidates=continuityIds.length===1&&reviewedContinuity&&stableSourceCharacter?
            (knowledgeByContinuityTimeline.get(continuityIds[0]+"\u0000"+entry.timelineId)??[]).filter(observation=>
              (observation.documentOrder<localEntries[0]!.documentOrder&&observation.continuityStatus==="reviewed-continuity"&&
                observation.sourceCharacterId===localEntries[0]!.sourceCharacterId)||
              (observation.documentId===entry.evidence.documentId&&observation.revision===entry.evidence.revision&&
                observation.chronologyOrder<entry.chronologyOrder)):
            localEntries.filter(observation=>observation.chronologyOrder<entry.chronologyOrder);
          return candidates
          .sort((a,b)=>a.documentOrder-b.documentOrder||a.chronologyOrder-b.chronologyOrder||a.entryId.localeCompare(b.entryId))
          .map(observation=>{
            const orderedItemObservations=candidates
              .filter(candidate=>candidate.domain===observation.domain&&candidate.itemId===observation.itemId)
              .sort((a,b)=>a.documentOrder-b.documentOrder||a.chronologyOrder-b.chronologyOrder||a.entryId.localeCompare(b.entryId));
            const latestItemObservation=orderedItemObservations[orderedItemObservations.length-1];
            const latestOrderTied=!!latestItemObservation&&(latestItemObservation.sequenceStatus!=="ordered"||
              orderedItemObservations.filter(candidate=>candidate.documentOrder===latestItemObservation.documentOrder&&
                candidate.chronologyOrder===latestItemObservation.chronologyOrder).length>1);
            const itemStateAtDecision: "observed-before-decision" | "forgotten-before-decision" | "rejected-before-decision" | "corrected-before-decision" | "review-required" =
              !latestItemObservation||latestOrderTied||latestItemObservation.sourceStatus!=="supported"||
              !["acquired","used","forgotten","rejected","corrected"].includes(latestItemObservation.eventKind) ? "review-required" :
              latestItemObservation.eventKind==="forgotten" ? "forgotten-before-decision" :
              latestItemObservation.eventKind==="rejected" ? "rejected-before-decision" :
              latestItemObservation.eventKind==="corrected" ? "corrected-before-decision" : "observed-before-decision";
            const epistemicKinds=["fact","rumor","suspicion","deception","unknown"];
            const itemEpistemicStateAtDecision: "fact" | "rumor" | "suspicion" | "deception" | "unknown" | "review-required" =
              !latestItemObservation||latestOrderTied||latestItemObservation.sourceStatus!=="supported"||
              !epistemicKinds.includes(latestItemObservation.epistemicOrOriginKind) ? "review-required" :
              latestItemObservation.epistemicOrOriginKind as "fact" | "rumor" | "suspicion" | "deception" | "unknown";
            const priorSameItem=observation.sourceRelation==="contradicted"?
              (knowledgeByContinuityTimeline.get(observation.continuityGroupId+"\u0000"+entry.timelineId)??[])
                .filter(prior=>prior.entryId!==observation.entryId&&prior.sourceCharacterId===observation.sourceCharacterId&&
                  prior.domain===observation.domain&&prior.itemId===observation.itemId&&
                  ((prior.documentOrder<observation.documentOrder&&prior.continuityStatus==="reviewed-continuity"&&observation.continuityStatus==="reviewed-continuity")||
                    (prior.documentId===observation.documentId&&prior.revision===observation.revision&&
                      prior.chronologyOrder<observation.chronologyOrder)))):[];
            const orderedPrior=priorSameItem.filter(prior=>prior.sourceStatus==="supported"&&prior.sequenceStatus==="ordered");
            const relatedPriorEntryIds=Object.freeze(orderedPrior.map(prior=>prior.entryId).sort());
            const declaredContradictionStatus=observation.sourceRelation==="contradicted"?
              (observation.sourceStatus==="supported"&&observation.sequenceStatus==="ordered"&&relatedPriorEntryIds.length>0?
                "declared-against-prior-observation" as const:"review-required" as const):
              "no-declared-contradiction" as const;
            return Object.freeze({
            entryId:observation.entryId,domain:observation.domain,itemId:observation.itemId,
            eventKind:observation.eventKind,epistemicOrOriginKind:observation.epistemicOrOriginKind,
            documentId:observation.documentId,revision:observation.revision,documentOrder:observation.documentOrder,
            chronologyOrder:observation.chronologyOrder,scopedCharacterId:observation.scopedCharacterId,
            continuityGroupId:observation.continuityGroupId,
            ...(observation.continuityStatus!==undefined?{continuityStatus:observation.continuityStatus}:{}),
            ...(observation.sourceId!==undefined?{sourceId:observation.sourceId}:{}),
            ...(observation.sourceRelation!==undefined?{sourceRelation:observation.sourceRelation}:{}),
            ...(observation.sourceEventId!==undefined?{sourceEventId:observation.sourceEventId}:{}),
            ...(observation.sourceChain!==undefined?{sourceChain:observation.sourceChain}:{}),
            sourceStatus:observation.sourceStatus,sequenceStatus:observation.sequenceStatus,
            contextStatus:observation.sourceStatus==="supported"&&observation.sequenceStatus==="ordered"?
              "earlier-ordered-observation" as const:"review-required" as const,
            declaredContradictionStatus,itemStateAtDecision,itemEpistemicStateAtDecision,
            ...(latestItemObservation?{itemStateEvidenceEntryId:latestItemObservation.entryId}:{}),
            relatedPriorEntryIds,evidence:observation.evidence
          });})():[])
,
        dialogueKnowledgeTransferContext:Object.freeze(entry.kind==="decision"?(dialogueByDocumentTimelineParticipant.get(
          dialogueDocumentParticipantKey(projectId,entry.evidence.documentId,entry.evidence.revision,entry.timelineId,characterId))??[])
          .filter(match=>entry.status==="supported"&&match.recipientId===characterId&&match.matchStatus==="unique-containing-event"&&
            match.sourceStatus==="supported"&&match.utteranceEvidence.projectId===projectId&&
            match.utteranceEvidence.documentId===entry.evidence.documentId&&
            match.utteranceEvidence.revision===entry.evidence.revision&&match.utteranceEvidence.start<entry.evidence.start)
          .flatMap(match=>match.eventCandidateIds.flatMap(sourceEventId=>(transmissionKnowledgeByEventTimelineRecipient.get(
            transmissionKnowledgeKey(sourceEventId,entry.timelineId,entry.evidence.documentId+"@"+entry.evidence.revision+"::"+characterId))??[])
            .filter(observation=>observation.documentId===entry.evidence.documentId&&
              observation.revision===entry.evidence.revision&&observation.sourceEventId===sourceEventId&&
              observation.sourceRelation==="transmitted"&&observation.scopedCharacterId===entry.evidence.documentId+"@"+entry.evidence.revision+"::"+match.recipientId&&
              observation.chronologyOrder<entry.chronologyOrder&&observation.evidence.start>=match.utteranceEvidence.end&&
              observation.evidence.end<=entry.evidence.start)
            .map(observation=>Object.freeze({
              utteranceId:match.utteranceId,knowledgeEntryId:observation.entryId,
              speakerId:match.speakerId,recipientId:match.recipientId,itemId:observation.itemId,
              sourceEventId:observation.sourceEventId!,sourceRelation:"transmitted" as const,
              contextStatus:observation.sourceStatus==="supported"&&observation.sequenceStatus==="ordered"?
                "explicit-supported-transfer" as const:"review-required" as const,
              dialogueEvidence:match.utteranceEvidence,knowledgeEvidence:observation.evidence
            }))))):[])
      }))
      .sort((a,b)=>a.chronologyOrder-b.chronologyOrder||a.characterId.localeCompare(b.characterId)||a.annotationId.localeCompare(b.annotationId));
    const characterDecisionConsequenceLinks=characterArcEntries
      .filter(decision=>decision.kind==="decision")
      .flatMap(decision=>decision.relatedAnnotationIds.flatMap(annotationId=>{
        const consequence=characterEntriesById.get(decision.characterId)?.get(annotationId);
        if(consequence?.kind!=="consequence") return [];
        if(!consequence||consequence.timelineId!==decision.timelineId) return [];
        const consequenceEvent=eventsById.get(consequence.eventId);
        if(!consequenceEvent) return [];
        const consequenceEvidence=consequence.evidence;
        const relativeStart=consequenceEvidence.start-consequenceEvent.evidence.start;
        const relativeEnd=consequenceEvidence.end-consequenceEvent.evidence.start;
        if(consequenceEvidence.projectId!==projectId||consequenceEvidence.documentId!==consequenceEvent.evidence.documentId||
          consequenceEvidence.revision!==consequenceEvent.evidence.revision||relativeStart<0||
          relativeEnd>consequenceEvent.evidence.excerpt.length||
          consequenceEvent.evidence.excerpt.slice(relativeStart,relativeEnd)!==consequenceEvidence.excerpt) return [];
        const causalEdges=causalByEventPair.get(decision.eventId+"\u0000"+consequence.eventId)??[];
        const causalStatus=causalEdges.length===0?"no-explicit-causal-edge" as const:
          causalEdges.every(edge=>edge.status==="supported")?"annotated-supported" as const:
          causalEdges.some(edge=>edge.status==="ambiguous")?"annotated-ambiguous" as const:
          "annotated-candidate" as const;
        return [Object.freeze({
          decisionAnnotationId:decision.annotationId,consequenceAnnotationId:consequence.annotationId,
          characterId:decision.characterId,timelineId:decision.timelineId,
          decisionEventId:decision.eventId,consequenceEventId:consequence.eventId,causalStatus,
          ...(causalEdges.length?{
            causalLinkId:causalEdges[0].linkId,
            causalLinkIds:Object.freeze(causalEdges.map(edge=>edge.linkId)),
            causalRelation:causalEdges[0].relation,
            causalEvidence:causalEdges[0].evidence,
            causalEvidences:Object.freeze(causalEdges.map(edge=>edge.evidence))
          }:{}),
          decisionEvidence:decision.evidence,consequenceEvidence:consequenceEvidence
        })];
      }))
      .sort((a,b)=>a.decisionAnnotationId.localeCompare(b.decisionAnnotationId)||a.consequenceAnnotationId.localeCompare(b.consequenceAnnotationId));
    const referenceChainFindings=(referenceClaimsByDocumentRevision.get(event.evidence.documentId+"\u0000"+event.evidence.revision)??[])
      .flatMap(({context,claim})=>{
        const matchedEvidence=claim.matchedEndpoint==="source"?claim.sourceEvidence:claim.targetEvidence;
        if(!evidenceContainedByEvent(matchedEvidence)||context.chainContextStatus==="no-linked-indirect-claims") return [];
        return [Object.freeze({findingId:context.findingId,candidateEntityId:context.candidateEntityId,claimId:claim.claimId,
          annotationId:claim.annotationId,relationKind:claim.relationKind,annotationStatus:claim.annotationStatus,
          resolutionStatus:claim.resolutionStatus,matchedEndpoint:claim.matchedEndpoint,matchedEntityId:claim.matchedEntityId,
          matchedDocumentId:claim.matchedDocumentId,matchedContinuityStatus:claim.matchedContinuityStatus,
          chainContextStatus:context.chainContextStatus,relatedEndpoint:Object.freeze({...claim.relatedEndpoint}),
          sourceEvidence:claim.sourceEvidence,targetEvidence:claim.targetEvidence,
          evidenceDocumentRelation:claim.evidenceDocumentRelation})];
      }).sort((a,b)=>a.findingId.localeCompare(b.findingId)||a.claimId.localeCompare(b.claimId));
    const knowledgeObservations=(knowledgeByDocumentRevision.get(event.evidence.documentId+"\u0000"+event.evidence.revision)??[])
      .filter(entry=>evidenceContainedByEvent(entry.evidence))
      .map(entry=>Object.freeze({entryId:entry.entryId,domain:entry.domain,continuityGroupId:entry.continuityGroupId,
        sourceCharacterId:entry.sourceCharacterId,itemId:entry.itemId,timelineId:entry.timelineId,
        documentOrder:entry.documentOrder,chronologyOrder:entry.chronologyOrder,eventKind:entry.eventKind,
        epistemicOrOriginKind:entry.epistemicOrOriginKind,sourceStatus:entry.sourceStatus,sequenceStatus:entry.sequenceStatus,
        ...(entry.sourceEventId!==undefined?{sourceEventId:entry.sourceEventId}:{}),
        ...(entry.sourceRelation!==undefined?{sourceRelation:entry.sourceRelation}:{})}))
      .sort((a,b)=>a.documentOrder-b.documentOrder||a.chronologyOrder-b.chronologyOrder||a.entryId.localeCompare(b.entryId));
    const signals:string[]=[];
    if(event.reviewStatus==="requires-human-review") signals.push("event-source-review-required");
    if(referenceChainFindings.some(entry=>entry.annotationStatus==="ambiguous")) signals.push("indirect-reference-annotation-ambiguous");
    if(referenceChainFindings.some(entry=>entry.chainContextStatus==="identity-conflict-context"||entry.matchedContinuityStatus==="identity-conflict"||entry.relatedEndpoint.continuityStatus==="identity-conflict")) signals.push("indirect-reference-identity-conflict");
    if(knowledgeObservations.some(entry=>entry.sourceStatus==="ambiguous")) signals.push("character-knowledge-observation-ambiguous");
    if(knowledgeObservations.some(entry=>entry.sequenceStatus==="order-tie")) signals.push("character-knowledge-observation-order-tie");
    if(characterArcEntries.some(entry=>entry.precedingKnowledgeContext.some(observation=>observation.contextStatus==="review-required"))) signals.push("character-decision-prior-knowledge-review-required");
    if(characterArcEntries.some(entry=>entry.dialogueKnowledgeTransferContext.some(link=>link.contextStatus==="review-required"))) signals.push("dialogue-knowledge-transfer-review-required");
    if(characterArcEntries.some(entry=>entry.precedingDialogueContext.some(turn=>turn.contextStatus==="review-required"))) signals.push("character-decision-prior-dialogue-review-required");
    if(characterDecisionConsequenceLinks.some(link=>link.causalStatus==="annotated-ambiguous"||link.causalStatus==="annotated-candidate")) signals.push("character-decision-consequence-causality-review-required");
    if(dialogue.some(match=>match.matchStatus==="ambiguous-containing-events")) signals.push("dialogue-event-location-ambiguous");
    if(dialogue.some(match=>match.matchStatus==="unmatched")) signals.push("dialogue-event-location-unmatched");
    if(exchanges.some(exchange=>exchange.status!=="linked-question-valid")) signals.push("dialogue-exchange-review-required");
    if(claims.some(group=>group.status==="same-context-polarity-conflict")) signals.push("same-context-claim-conflict");
    if(claims.some(group=>["ambiguous-claims","insufficient-context","event-binding-mismatch"].includes(group.status))) signals.push("claim-context-unresolved");
    if(revisions.some(finding=>finding.status!=="linked-revision"&&finding.status!=="contradiction-requires-review")) signals.push("retrospective-revision-unresolved");
    if(revisions.some(finding=>finding.status==="contradiction-requires-review")) signals.push("retrospective-contradiction-review");
    if((externalCausalByEvent.get(event.eventId)??[]).some(edge=>edge.status==="ambiguous")) signals.push("cross-document-causality-ambiguous");
    dossiers.push(Object.freeze({
      eventId:event.eventId,documentId:event.evidence.documentId,revision:event.evidence.revision,evidence:event.evidence,
      cooccurringEntityIds:Object.freeze([...event.cooccurringEntityIds].sort()),
      previousSourceEventId:event.previousSourceEventId,nextSourceEventId:event.nextSourceEventId,
      incomingTemporalRelations:Object.freeze(incomingTemporal.sort()),outgoingTemporalRelations:Object.freeze(outgoingTemporal.sort()),
      incomingCausalLinks:Object.freeze(incomingCausal.sort()),outgoingCausalLinks:Object.freeze(outgoingCausal.sort()),
      characterImpacts:Object.freeze(impacts.sort()),
      knowledgeObservations:Object.freeze(knowledgeObservations),
      referenceChainFindings:Object.freeze(referenceChainFindings),
      characterArcEntries:Object.freeze(characterArcEntries),
      characterDecisionConsequenceLinks:Object.freeze(characterDecisionConsequenceLinks),
      dialogueUtterances:Object.freeze(dialogue.filter(match=>match.matchStatus==="unique-containing-event").map(match=>match.utteranceId).sort()),
      dialogueExchangeFindings:Object.freeze(exchanges.map(exchange=>Object.freeze(exchange)).sort((a,b)=>a.answerUtteranceId.localeCompare(b.answerUtteranceId)||a.roleInExchange.localeCompare(b.roleInExchange))),
      dialogueTurns:Object.freeze(dialogue.map(match=>Object.freeze({
        utteranceId:match.utteranceId,speakerId:match.speakerId,recipientId:match.recipientId,
        timelineId:match.timelineId,eventKind:match.eventKind,matchStatus:match.matchStatus,
        sourceStatus:match.sourceStatus,resolutionStatus:match.resolutionStatus,
        utteranceEvidence:match.utteranceEvidence
      })).sort((a,b)=>a.utteranceEvidence.start-b.utteranceEvidence.start||a.utteranceId.localeCompare(b.utteranceId))),
      ambiguousDialogueUtterances:Object.freeze(dialogue.filter(match=>match.matchStatus!=="unique-containing-event").map(match=>match.utteranceId).sort()),
      propositionGroups:Object.freeze(claims.map(group=>group.propositionId).sort()),
      retrospectiveInterpretations:Object.freeze(revisions.map(finding=>finding.interpretationId).sort()),
      reviewSignals:Object.freeze([...new Set(signals)].sort())
    }));
  }
  dossiers.sort((a,b)=>a.documentId.localeCompare(b.documentId)||a.evidence.start-b.evidence.start||a.eventId.localeCompare(b.eventId));
  const count=(predicate:(d:NarrativeEventInterpretationDossier)=>boolean)=>dossiers.filter(predicate).length;
  return Object.freeze({
    version:NARRATIVE_EVENT_INTERPRETATION_SYNTHESIS_VERSION,projectId,dossiers:Object.freeze(dossiers),
    counts:Object.freeze({
      events:dossiers.length,
      eventsWithCausalContext:count(d=>d.incomingCausalLinks.length+d.outgoingCausalLinks.length>0),
      eventsWithCharacterImpacts:count(d=>d.characterImpacts.length>0),
      eventsWithDialogue:count(d=>d.dialogueUtterances.length+d.ambiguousDialogueUtterances.length>0),
      eventsWithPerspectiveClaims:count(d=>d.propositionGroups.length>0),
      eventsWithRetrospectiveInterpretation:count(d=>d.retrospectiveInterpretations.length>0),
      eventsWithReferenceChainContext:count(d=>d.referenceChainFindings.length>0),
      eventsWithAmbiguousReferenceChainClaims:count(d=>d.referenceChainFindings.some(entry=>entry.annotationStatus==="ambiguous")),
      eventsWithIdentityConflictReferenceChains:count(d=>d.referenceChainFindings.some(entry=>entry.chainContextStatus==="identity-conflict-context"||entry.matchedContinuityStatus==="identity-conflict"||entry.relatedEndpoint.continuityStatus==="identity-conflict")),
      eventsWithCharacterArcEntries:count(d=>d.characterArcEntries.length>0),
      eventsWithCharacterDecisions:count(d=>d.characterArcEntries.some(entry=>entry.kind==="decision")),
      eventsWithCharacterConsequences:count(d=>d.characterArcEntries.some(entry=>entry.kind==="consequence")),
      eventsWithAmbiguousCharacterArcEntries:count(d=>d.characterArcEntries.some(entry=>entry.status==="ambiguous"||entry.relationStatus==="ambiguous"||entry.relationStatus==="unlinked")),
      eventsWithDecisionConsequenceLinks:count(d=>d.characterDecisionConsequenceLinks.length>0),
      eventsWithAnnotatedDecisionConsequenceCausality:count(d=>d.characterDecisionConsequenceLinks.some(link=>link.causalStatus==="annotated-supported")),
      eventsWithAmbiguousDecisionConsequenceCausality:count(d=>d.characterDecisionConsequenceLinks.some(link=>link.causalStatus==="annotated-ambiguous"||link.causalStatus==="annotated-candidate")),
      decisionConsequenceLinksWithoutExplicitCausality:dossiers.reduce((n,d)=>n+d.characterDecisionConsequenceLinks.filter(link=>link.causalStatus==="no-explicit-causal-edge").length,0),
      eventsWithPrecedingKnowledgeContext:count(d=>d.characterArcEntries.some(entry=>entry.kind==="decision"&&entry.precedingKnowledgeContext.length>0)),
      eventsWithPrecedingDialogueContext:count(d=>d.characterArcEntries.some(entry=>entry.kind==="decision"&&entry.precedingDialogueContext.length>0)),
      precedingDialogueContextTurns:dossiers.reduce((n,d)=>n+d.characterArcEntries.reduce((m,e)=>m+e.precedingDialogueContext.length,0),0),
      ambiguousPrecedingDialogueContextTurns:dossiers.reduce((n,d)=>n+d.characterArcEntries.reduce((m,e)=>m+e.precedingDialogueContext.filter(x=>x.contextStatus==="review-required").length,0),0),
      precedingKnowledgeContextEntries:dossiers.reduce((n,d)=>n+d.characterArcEntries.reduce((m,e)=>m+e.precedingKnowledgeContext.length,0),0),
      explicitDialogueKnowledgeTransferLinks:dossiers.reduce((n,d)=>n+d.characterArcEntries.reduce((m,e)=>m+e.dialogueKnowledgeTransferContext.length,0),0),
      ambiguousPrecedingKnowledgeContextEntries:dossiers.reduce((n,d)=>n+d.characterArcEntries.reduce((m,e)=>m+e.precedingKnowledgeContext.filter(x=>x.contextStatus==="review-required").length,0),0),
      eventsWithKnowledgeObservations:count(d=>d.knowledgeObservations.length>0),
      eventsWithAmbiguousKnowledgeObservations:count(d=>d.knowledgeObservations.some(entry=>entry.sourceStatus==="ambiguous")),
      eventsWithTiedKnowledgeObservations:count(d=>d.knowledgeObservations.some(entry=>entry.sequenceStatus==="order-tie")),
      eventsRequiringReview:count(d=>d.reviewSignals.length>0)
    }),
    limitations:Object.freeze([
      "Los expedientes organizan relaciones ya anotadas; no generan un resumen semántico libre del acontecimiento.",
      "Los enlaces temporales y causales conservan el tipo y estado originales; sucesión no equivale a causalidad.",
      "Las entidades coocurrentes solo indican presencia vinculada al evento; no asignan rol semántico, identidad estable entre capítulos ni estados mentales.",
      "Los turnos ambiguos no se atribuyen a un acontecimiento único.",
      "El expediente conserva hablante, destinatario, tipo de intervención y evidencia; estos IDs son anotaciones, no identidades ni actos comunicativos verificados.",
      "Los enlaces explícitos pregunta-respuesta se proyectan a cada acontecimiento solo cuando la evidencia de ese extremo queda contenida en su span; la validez estructural no acredita pertinencia semántica de la respuesta.",
      "Las observaciones de conocimiento y memoria se proyectan solo cuando su evidencia queda contenida en el span del acontecimiento y coincide documento/revisión; el vínculo no implica causalidad ni atribuye por sí solo un estado mental.",
      "Las cadenas de referencia indirecta se proyectan solo si la evidencia del extremo coincidente queda contenida en el acontecimiento con proyecto, documento y revisión exactos; se conservan candidatos, estado ambiguo y conflictos de identidad sin resolver correferencia ni causalidad.",
      "Las decisiones, cambios de estado y consecuencias de arcos de personaje se proyectan solo con evento, personaje y evidencia ya anotados; no se infieren motivos, causalidad ni evolución psicológica a partir de la secuencia.",
      "Una relación entre anotaciones de decisión y consecuencia solo se considera causal si existe además una arista explícita causa→efecto entre sus acontecimientos; sin esa arista se registra como relación no causal, nunca se infiere causa por cronología.",
      "Las observaciones previas de conocimiento/memoria se adjuntan a decisiones solo si comparten personaje, timeline, documento y revisión y tienen orden cronológico anterior; son contexto candidato, no evidencia de motivo ni causa de la decisión.",
      "Un diálogo solo se enlaza con adquisición de conocimiento cuando existe una anotación supported de transmisión que declara sourceEventId, destinatario/personaje, timeline, documento y revisión compatibles, y la evidencia de adquisición sigue al turno; el enlace no demuestra comprensión, aceptación ni uso de la información.",
      "Los turnos de diálogo anteriores a una decisión se adjuntan solo si comparten personaje participante, timeline, documento y revisión; los turnos ambiguos permanecen marcados para revisión y la precedencia no demuestra influencia sobre la decisión.",
      "sourceEventId se conserva como procedencia declarada, no como vínculo causal; las observaciones ambiguas o con empate de orden activan revisión.",
      "Los conflictos de afirmaciones y las relecturas retrospectivas permanecen sujetos a revisión humana.",
      "La síntesis no decide verdad, intención, fiabilidad narrativa ni comprensión efectiva del lector o personaje."
    ])
  });
}
