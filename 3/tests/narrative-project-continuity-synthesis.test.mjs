import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeProjectContinuitySynthesis } from "../dist/index.js";
const chronology={version:"0.1.0",projectId:"p",eventIndex:[{eventId:"e1",documentId:"d1"}],edges:[{relationId:"r1"}],precedenceCycles:[{eventIds:["e1"],relationIds:["r1"]}],counts:{events:1,withinDocumentEdges:1,crossDocumentEdges:0,ambiguousEdges:0,precedenceCycles:1,eventsInCycles:1},limitations:[]};
const knowledge={version:"0.1.0",projectId:"p",links:[{entryId:"k1",sourceEventId:"e1",documentId:"d1",relationIds:["r1"]}],unlinkedEntryIds:["k2"],counts:{knowledgeEntries:2},limitations:[]};
const states={version:"0.1.0",projectId:"p",tracks:[{continuityGroupId:"g",timelineId:"t",links:[{eventId:"e1",facetKind:"character-impact",itemIds:["i"],evidenceDocumentId:"d1",evidenceRevision:1,checkpointDocumentId:"d1",incomingTemporalRelationIds:[],outgoingTemporalRelationIds:["r1"]}]}],unmatchedEventIds:["e-missing"],counts:{facets:2,linkedFacets:1,unmatchedFacets:1},limitations:[]};
const epistemic={version:"0.1.0",projectId:"p",epistemicSignals:[{signalId:"s1",interpretation:"review-required"},{signalId:"s2",interpretation:"not-comparable"}],globalCoherence:{},counts:{},limitations:[]};
test("consolidates reports and builds an explicit review queue",()=>{const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic});assert.equal(r.counts.events,1);assert.equal(r.counts.knowledgeEntriesLinkedToEvents,1);assert.equal(r.counts.characterStateFacetsWithoutEvent,1);assert.equal(r.counts.epistemicSignals,2);assert.equal(r.counts.temporalRelationsTouchingKnowledgeOrState,1);assert.deepEqual(r.reviewQueue.map(x=>x.kind),["epistemic-not-comparable","epistemic-review","precedence-cycle","unlinked-character-state-event","unlinked-knowledge-entry"]);});
test("rejects reports from different projects",()=>{assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:{...knowledge,projectId:"q"},characterStateChronology:states,epistemicCoherence:epistemic}),/mismo proyecto/u);});
test("rejects dangling event and temporal relation references",()=>{assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:{...knowledge,links:[{...knowledge.links[0],sourceEventId:"missing"}]},characterStateChronology:states,epistemicCoherence:epistemic}),/evento ausente/u);assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:{...knowledge,links:[{...knowledge.links[0],relationIds:["missing"]}]},characterStateChronology:states,epistemicCoherence:epistemic}),/relación temporal ausente/u);});
test("rejects duplicate event and relation identifiers",()=>{assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology:{...chronology,eventIndex:[...chronology.eventIndex,...chronology.eventIndex]},knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic}),/eventos duplicados/u);assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology:{...chronology,edges:[...chronology.edges,...chronology.edges]},knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic}),/relaciones duplicadas/u);});

test("integrates cross-document causal chronology conflicts into review queue",()=>{const causalChronology={version:"0.1.0",projectId:"p",links:[{linkId:"cause-1",causeEventId:"e1",effectEventId:"e2",causeDocumentId:"d1",effectDocumentId:"d2",temporalRelationIds:["r1"],temporalPathScope:"transitive",assessment:"temporal-conflict-review"}],counts:{temporalConflicts:1,unresolvedTemporalOrder:0},limitations:[]};const r=buildNarrativeProjectContinuitySynthesis({chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,causalChronology});assert.equal(r.counts.crossDocumentCausalLinks,1);assert.equal(r.counts.causalTemporalConflicts,1);assert.equal(r.counts.causalTemporalTransitiveChecks,1);assert.ok(r.reviewQueue.some(x=>x.kind==="causal-temporal-conflict"&&x.referenceIds[0]==="cause-1"));});

test("integrates global reference signals as a human review queue",()=>{const referenceCoherence={version:"0.1.0",projectId:"p",referenceSignals:[{signalId:"ref-cycle-1",interpretation:"review-required-not-proven-contradiction",claimIds:["c1"]}],counts:{uniqueClaims:1},limitations:[]};const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,referenceCoherence});assert.equal(r.counts.globalReferenceSignals,1);assert.equal(r.counts.globalReferenceClaims,1);assert.ok(r.reviewQueue.some(x=>x.kind==="global-reference-review"&&x.referenceIds[0]==="ref-cycle-1"));});
test("rejects global reference signals from another project",()=>{const referenceCoherence={version:"0.1.0",projectId:"q",referenceSignals:[],counts:{uniqueClaims:0},limitations:[]};assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,referenceCoherence}),/mismo proyecto/u);});

test("integrates character consequence impacts into project continuity review",()=>{const eventConsequences={version:"0.2.0",projectId:"p",events:[{eventId:"e1",evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:4,excerpt:"event"},characterImpacts:[{impactId:"impact-1",status:"supported"},{impactId:"impact-2",status:"ambiguous"}]}],characterImpactCount:1,ambiguousCharacterImpactCount:1};const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventConsequences});assert.equal(r.counts.eventsWithConsequenceContext,1);assert.equal(r.counts.characterImpacts,2);assert.equal(r.counts.ambiguousCharacterImpacts,1);assert.ok(r.reviewQueue.some(x=>x.kind==="character-consequence-review"&&x.referenceIds.join(",")==="impact-1,impact-2"));assert.equal(r.eventConsequences,eventConsequences);});
test("rejects consequence context whose event document differs from chronology",()=>{const eventConsequences={version:"0.2.0",projectId:"p",events:[{eventId:"e1",evidence:{documentId:"other"},characterImpacts:[]}]};assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventConsequences}),/evento o documento ausente/u);});

test("rejects duplicate impact identifiers in consequence integration",()=>{const eventConsequences={version:"0.2.0",projectId:"p",events:[{eventId:"e1",evidence:{documentId:"d1"},characterImpacts:[{impactId:"same",status:"supported"},{impactId:"same",status:"ambiguous"}]}]};assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventConsequences}),/impactId ausente, duplicado/u);});

test("integrates reviewed cross-document character identity evolution only through exact chronology facet keys",()=>{const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d1@1::c1","d2@1::c2"],documentCount:1,documents:[{documentId:"d1",revision:1,documentOrder:0,facets:[{eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"character-impact",itemIds:["i"],timelineId:"t",status:"ambiguous",evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"}}]}]}],counts:{},limitations:[]};const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution});assert.equal(r.counts.identityEvolutionGroups,1);assert.equal(r.counts.identityEvolutionFacets,1);assert.equal(r.counts.identityEvolutionFacetsLinkedToChronology,1);assert.equal(r.counts.ambiguousIdentityEvolutionFacets,1);assert.equal(r.characterEvolution,characterEvolution);});
test("rejects identity evolution facets without exact state chronology correspondence",()=>{const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",documents:[{documentId:"d1",revision:1,documentOrder:0,facets:[{eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"character-impact",itemIds:["different"],timelineId:"t",status:"supported",evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"}}]}]}]};assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution}),/correspondencia exacta/u);});

test("rejects identity evolution evidence from a stale document revision",()=>{const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",documents:[{documentId:"d1",revision:1,documentOrder:0,facets:[{eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"character-impact",itemIds:["i"],timelineId:"t",status:"supported",evidence:{projectId:"p",documentId:"d1",revision:2,start:0,end:1,excerpt:"x"}}]}]}]};assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution}),/documento, revisión/u);});

test("cross-checks indirect reference claims against exact scoped character identity IDs without resolving identity",()=>{const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d1@1::c1","d2@1::c2"],documents:[]}]};const evidence={projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"};const referenceChainContext={version:"0.1.0",projectId:"p",items:[{findingId:"f1",pronounDocumentId:"d1",candidateEntityId:"entity-1",candidateContextDocuments:["d1"],linkedIndirectClaims:[{claimId:"claim-1",annotationId:"ann-1",relationKind:"part-whole",annotationStatus:"ambiguous",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:"entity-1",matchedDocumentId:"d1",matchedContinuityStatus:"reviewed-continuity",relatedEndpoint:{entityId:"entity-2",scopedCharacterId:"d2@1::c2",documentId:"d2",revision:1,continuityGroupId:"g",continuityStatus:"reviewed-continuity"},sourceEvidence:evidence,targetEvidence:{...evidence,documentId:"d2"},evidencePairVerified:true,evidenceDocumentRelation:"cross-document"}],relatedDocumentIds:["d1","d2"],chainContextStatus:"ambiguous-indirect-claims",resolutionStatus:"not-confirmed"}]};const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution,referenceChainContext});assert.equal(r.counts.referenceChainContexts,1);assert.equal(r.counts.linkedIndirectClaims,1);assert.equal(r.counts.referenceClaimsMatchedToIdentityGroups,1);assert.equal(r.counts.referenceClaimsWithIdentityConflict,0);assert.equal(r.counts.referenceClaimsWithoutIdentityGroup,0);assert.ok(r.reviewQueue.some(x=>x.kind==="reference-chain-identity-review"&&x.referenceIds[0]==="claim-1"));assert.equal(r.referenceChainContext,referenceChainContext);});
test("keeps indirect reference identity conflicts and unmatched scoped IDs in human review",()=>{const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d1@1::c1"],documents:[]}]};const evidence={projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"};const claim=(claimId,scopedCharacterId,continuityStatus)=>({claimId,annotationId:"ann-"+claimId,relationKind:"part-whole",annotationStatus:"supported",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:"entity-1",matchedDocumentId:"d1",matchedContinuityStatus:continuityStatus,relatedEndpoint:{entityId:"entity-2",scopedCharacterId,documentId:"d2",revision:1,continuityGroupId:"g",continuityStatus},sourceEvidence:evidence,targetEvidence:{...evidence,documentId:"d2"},evidencePairVerified:true,evidenceDocumentRelation:"cross-document"});const referenceChainContext={version:"0.1.0",projectId:"p",items:[{findingId:"f1",pronounDocumentId:"d1",candidateEntityId:"entity-1",candidateContextDocuments:["d1"],linkedIndirectClaims:[claim("conflict","d1@1::c1","identity-conflict"),claim("unmatched","d9@1::c9","unlinked")],relatedDocumentIds:["d1","d2","d9"],chainContextStatus:"identity-conflict-context",resolutionStatus:"not-confirmed"}]};const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution,referenceChainContext});assert.equal(r.counts.referenceClaimsMatchedToIdentityGroups,1);assert.equal(r.counts.referenceClaimsWithIdentityConflict,1);assert.equal(r.counts.referenceClaimsWithoutIdentityGroup,1);assert.deepEqual(r.reviewQueue.find(x=>x.kind==="reference-chain-identity-review").referenceIds,["conflict","unmatched"]);});
test("rejects indirect reference claims that claim confirmed resolution",()=>{const evidence={projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"};const referenceChainContext={version:"0.1.0",projectId:"p",items:[{findingId:"f1",pronounDocumentId:"d1",candidateEntityId:"entity-1",candidateContextDocuments:["d1"],linkedIndirectClaims:[{claimId:"claim-1",annotationId:"ann-1",relationKind:"part-whole",annotationStatus:"supported",resolutionStatus:"confirmed",matchedEndpoint:"source",matchedEntityId:"entity-1",matchedDocumentId:"d1",matchedContinuityStatus:"unlinked",relatedEndpoint:{entityId:"entity-2",scopedCharacterId:"d2@1::c2",documentId:"d2",revision:1,continuityGroupId:"g",continuityStatus:"unlinked"},sourceEvidence:evidence,targetEvidence:{...evidence,documentId:"d2"},evidencePairVerified:true,evidenceDocumentRelation:"cross-document"}],relatedDocumentIds:["d1","d2"],chainContextStatus:"linked-indirect-claims",resolutionStatus:"not-confirmed"}]};assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,referenceChainContext}),/procedencia o estado de resolución/u);});


test("rejects indirect references whose reviewed identity group conflicts with the indexed scoped character",()=>{
 const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"actual-group",memberScopedCharacterIds:["d2@1::c2"],documents:[]}]};
 const evidence={projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"};
 const referenceChainContext={version:"0.1.0",projectId:"p",items:[{findingId:"f-group-mismatch",pronounDocumentId:"d1",candidateEntityId:"entity-1",candidateContextDocuments:["d1"],linkedIndirectClaims:[{claimId:"claim-group-mismatch",annotationId:"ann-1",relationKind:"part-whole",annotationStatus:"supported",resolutionStatus:"not-confirmed",evidencePairVerified:true,matchedEndpoint:"source",matchedEntityId:"entity-1",matchedDocumentId:"d1",matchedContinuityStatus:"reviewed-continuity",relatedEndpoint:{entityId:"entity-2",scopedCharacterId:"d2@1::c2",documentId:"d2",revision:1,continuityGroupId:"different-group",continuityStatus:"reviewed-continuity"},sourceEvidence:evidence,targetEvidence:{...evidence,documentId:"d2"},evidenceDocumentRelation:"cross-document"}],relatedDocumentIds:["d1","d2"],chainContextStatus:"linked-indirect-claims",resolutionStatus:"not-confirmed"}]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution,referenceChainContext}),/no coincide con el grupo de identidad indexado/u);
});

test("rejects indirect references marked unlinked when their scoped character is already indexed",()=>{
 const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d2@1::c2"],documents:[]}]};
 const evidence={projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"};
 const referenceChainContext={version:"0.1.0",projectId:"p",items:[{findingId:"f-unlinked-mismatch",pronounDocumentId:"d1",candidateEntityId:"entity-1",candidateContextDocuments:["d1"],linkedIndirectClaims:[{claimId:"claim-unlinked-mismatch",annotationId:"ann-2",relationKind:"part-whole",annotationStatus:"supported",resolutionStatus:"not-confirmed",evidencePairVerified:true,matchedEndpoint:"source",matchedEntityId:"entity-1",matchedDocumentId:"d1",matchedContinuityStatus:"unlinked",relatedEndpoint:{entityId:"entity-2",scopedCharacterId:"d2@1::c2",documentId:"d2",revision:1,continuityGroupId:"g",continuityStatus:"unlinked"},sourceEvidence:evidence,targetEvidence:{...evidence,documentId:"d2"},evidenceDocumentRelation:"cross-document"}],relatedDocumentIds:["d1","d2"],chainContextStatus:"linked-indirect-claims",resolutionStatus:"not-confirmed"}]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution,referenceChainContext}),/ya pertenece a un grupo de identidad indexado/u);
});


test("rejects a scoped character identifier duplicated inside one evolution group",()=>{
 const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d2@1::c2","d2@1::c2"],documents:[]}]};
 const referenceChainContext={version:"0.1.0",projectId:"p",items:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution,referenceChainContext}),/scopedCharacterId aparece duplicado/u);
});

test("rejects indirect reference claims whose endpoint documents do not match the paired evidence",()=>{
 const evidence={projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"};
 const referenceChainContext={version:"0.1.0",projectId:"p",items:[{findingId:"f-evidence-mismatch",pronounDocumentId:"d1",candidateEntityId:"entity-1",candidateContextDocuments:["d1"],linkedIndirectClaims:[{claimId:"claim-evidence-mismatch",annotationId:"ann-1",relationKind:"part-whole",annotationStatus:"supported",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:"entity-1",matchedDocumentId:"d1",matchedContinuityStatus:"unlinked",relatedEndpoint:{entityId:"entity-2",scopedCharacterId:"d2@1::c2",documentId:"d2",revision:1,continuityGroupId:"g",continuityStatus:"unlinked"},sourceEvidence:evidence,targetEvidence:{...evidence,documentId:"d3"},evidencePairVerified:true,evidenceDocumentRelation:"cross-document"}],relatedDocumentIds:["d1","d2"],chainContextStatus:"linked-indirect-claims",resolutionStatus:"not-confirmed"}]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,referenceChainContext}),/procedencia o estado de resolución/u);
});

test("orders the complete project review queue by locale-independent ordinal order",()=>{
 const causalChronology={version:"0.1.0",projectId:"p",links:[{linkId:"cause-1",causeEventId:"e1",effectEventId:"e2",causeDocumentId:"d1",effectDocumentId:"d2",temporalRelationIds:["r1"],assessment:"temporal-conflict-review"}],counts:{temporalConflicts:1,unresolvedTemporalOrder:0},limitations:[]};
 const referenceCoherence={version:"0.1.0",projectId:"p",referenceSignals:[{signalId:"ref-1",interpretation:"review-required-not-proven-contradiction",claimIds:["c1"]}],counts:{uniqueClaims:1},limitations:[]};
 const r=buildNarrativeProjectContinuitySynthesis({chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,causalChronology,referenceCoherence});
 assert.deepEqual(r.reviewQueue.map(x=>x.kind),[
  "causal-temporal-conflict","epistemic-not-comparable","epistemic-review",
  "global-reference-review","precedence-cycle","unlinked-character-state-event","unlinked-knowledge-entry"
 ]);
});

test("rejects empty or repeated unlinked knowledge entry identifiers",()=>{
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:{...knowledge,unlinkedEntryIds:["orphan","orphan"]},characterStateChronology:states,epistemicCoherence:epistemic}),/duplicada/u);
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:{...knowledge,unlinkedEntryIds:[""]},characterStateChronology:states,epistemicCoherence:epistemic}),/ID no vacío/u);
});


test("integra dossiers de interpretación por acontecimiento y expone señales de revisión sin promoverlas a hechos",()=>{
 const eventInterpretation={version:"0.1.0",projectId:"p",dossiers:[
  {eventId:"e1",documentId:"d1",revision:1,evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"},
   reviewSignals:["ambiguous-speaker-attribution","unresolved-retrospective-claim"]},
  {eventId:"e2",documentId:"d2",revision:1,evidence:{projectId:"p",documentId:"d2",revision:1,start:0,end:5,excerpt:"event"},
   reviewSignals:[]}
 ],counts:{events:2,eventsRequiringReview:1},limitations:[]};
 const r=buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventInterpretation
 });
 assert.equal(r.counts.eventInterpretationDossiers,2);
 assert.equal(r.counts.eventsWithIntegratedInterpretation,2);
 assert.equal(r.counts.eventInterpretationReviewSignals,2);
 assert.equal(r.counts.eventsRequiringInterpretationReview,1);
 assert.equal(r.eventInterpretation,eventInterpretation);
 assert.ok(r.reviewQueue.some(x=>x.kind==="event-interpretation-review"&&
  x.referenceIds.join(",")==="e1::ambiguous-speaker-attribution,e1::unresolved-retrospective-claim"));
});

test("rejects event interpretation dossiers with missing event or stale evidence revision",()=>{
 const base={version:"0.1.0",projectId:"p",dossiers:[
  {eventId:"e1",documentId:"d1",revision:1,evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"},reviewSignals:[]}
 ],counts:{},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({
  chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,
  eventInterpretation:{...base,dossiers:[{...base.dossiers[0],eventId:"missing"}]}
 }),/evento\/documento ausente/u);
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({
  chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,
  eventInterpretation:{...base,dossiers:[{...base.dossiers[0],evidence:{...base.dossiers[0].evidence,revision:2}}]}
 }),/evidencia\/estado inválido/u);
});


test("integra relaciones temporales interdocumentales como revisión sin promover candidatos a hechos",()=>{
 const crossDocumentTemporalAudit={version:"0.1.0",projectId:"p",relations:[
  {relationId:"cross-time-1",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}}
 ],cycles:[],counts:{annotations:1,crossDocumentRelations:1,ambiguous:0,precedenceCycles:0},limitations:[]};
 const r=buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentTemporalAudit
 });
 assert.equal(r.counts.crossDocumentTemporalAnnotations,1);
 assert.equal(r.counts.ambiguousCrossDocumentTemporalAnnotations,0);
 assert.equal(r.counts.crossDocumentTemporalCycles,0);
 assert.equal(r.crossDocumentTemporalAudit,crossDocumentTemporalAudit);
 assert.ok(r.reviewQueue.some(x=>x.kind==="cross-document-temporal-review"&&x.referenceIds[0]==="cross-time-1"));
});

test("valida que los ciclos interdocumentales cierren con las aristas before/after exactas",()=>{
 const crossDocumentTemporalAudit={version:"0.1.0",projectId:"p",relations:[
  {relationId:"cross-time-a",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}},
  {relationId:"cross-time-b",fromEventId:"e2",toEventId:"e1",fromDocumentId:"d2",toDocumentId:"d1",relation:"before",status:"ambiguous",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d2",revision:1,start:0,end:5,excerpt:"event"}}
 ],cycles:[{eventIds:["e1","e2","e1"],relationIds:["cross-time-a","cross-time-b"]}],
 counts:{annotations:2,crossDocumentRelations:2,ambiguous:1,precedenceCycles:1},limitations:[]};
 const r=buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentTemporalAudit
 });
 assert.equal(r.counts.crossDocumentTemporalCycles,1);
 assert.equal(r.counts.ambiguousCrossDocumentTemporalAnnotations,1);
 assert.ok(r.reviewQueue.some(x=>x.kind==="cross-document-temporal-review"&&x.referenceIds.join(",")==="cross-time-a,cross-time-b"));
});

test("rechaza ciclos interdocumentales que no corresponden a las aristas auditadas",()=>{
 const crossDocumentTemporalAudit={version:"0.1.0",projectId:"p",relations:[
  {relationId:"cross-time-1",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}},
  {relationId:"cross-time-2",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}}
 ],cycles:[{eventIds:["e1","e2","e1"],relationIds:["cross-time-1","cross-time-2"]}],
 counts:{annotations:2,crossDocumentRelations:2,ambiguous:0,precedenceCycles:1},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentTemporalAudit
 }),/ciclo temporal interdocumental no coincide/u);
});


test("rechaza conteos temporales que no coinciden con el contenido del informe",()=>{
 const crossDocumentTemporalAudit={version:"0.1.0",projectId:"p",relations:[
  {relationId:"cross-time-1",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}}
 ],cycles:[],counts:{annotations:2,crossDocumentRelations:1,ambiguous:0,precedenceCycles:0},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentTemporalAudit
 }),/conteos del informe temporal interdocumental no coinciden/u);
});

test("rechaza ciclos temporales no simples aunque sus aristas cierren",()=>{
 const crossDocumentTemporalAudit={version:"0.1.0",projectId:"p",relations:[
  {relationId:"cross-time-a",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}},
  {relationId:"cross-time-b",fromEventId:"e2",toEventId:"e1",fromDocumentId:"d2",toDocumentId:"d1",relation:"before",status:"ambiguous",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d2",revision:1,start:0,end:5,excerpt:"event"}}
 ],cycles:[{eventIds:["e1","e2","e1","e1"],relationIds:["cross-time-a","cross-time-b","cross-time-b"]}],
 counts:{annotations:2,crossDocumentRelations:2,ambiguous:1,precedenceCycles:1},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentTemporalAudit
 }),/ruta cerrada de eventos válida/u);
});


test("rechaza ciclos temporales duplicados aunque cada ruta individual sea válida",()=>{
 const relations=[
  {relationId:"duplicate-cycle-a",fromEventId:"e1",toEventId:"e2",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}},
  {relationId:"duplicate-cycle-b",fromEventId:"e2",toEventId:"e1",fromDocumentId:"d2",toDocumentId:"d1",relation:"before",status:"candidate",normalizedBeforeEdge:true,
   evidence:{projectId:"p",documentId:"d2",revision:1,start:0,end:5,excerpt:"event"}}
 ];
 const cycle={eventIds:["e1","e2","e1"],relationIds:["duplicate-cycle-a","duplicate-cycle-b"]};
 const crossDocumentTemporalAudit={version:"0.1.0",projectId:"p",relations,cycles:[cycle,cycle],
  counts:{annotations:2,crossDocumentRelations:2,ambiguous:0,precedenceCycles:2},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentTemporalAudit
 }),/repite un ciclo/u);
});


test("integra trazas de relación, tiempo y causalidad entre documentos en la continuidad del proyecto",()=>{
 const crossDocumentEventTrace={
  version:"0.1.0",projectId:"p",
  relationTraces:[{traceId:"trace-rel-1",entityPair:["A","B"],claimIds:["claim-1"],sourceDocumentIds:["d1","d2"],signals:["relation-shift"],
   leftContext:{entityId:"A",eventIds:[],cooccurringEventIds:[],impactEventIds:[],eventEvidence:[],impactIds:[],impactEvidence:[],sourceImpactIds:[],targetImpactIds:[]},
   rightContext:{entityId:"B",eventIds:[],cooccurringEventIds:[],impactEventIds:[],eventEvidence:[],impactIds:[],impactEvidence:[],sourceImpactIds:[],targetImpactIds:[]},
   sharedEventIds:[],sharedCooccurrenceEventIds:[],interpretation:"no-event-context-found"}],
  cycleTraces:[],
  temporalTraces:[{relationId:"trace-time-1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}}],
  causalTraces:[{linkId:"trace-cause-1",causeEventId:"e1",effectEventId:"e2",relation:"causes",status:"ambiguous",evidence:{projectId:"p",documentId:"d2",revision:1,start:0,end:5,excerpt:"event"}}],
  counts:{relationTraces:1,relationTracesWithEventContext:0,cycleTraces:0,cyclesWithEventContext:0,temporalTraces:1,causalTraces:1,uniqueEvents:0,uniqueClaims:1,uniqueImpacts:0},
  limitations:[]
 };
 const r=buildNarrativeProjectContinuitySynthesis({
  chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},
  knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentEventTrace
 });
 assert.equal(r.counts.crossDocumentRelationEventTraces,1);
 assert.equal(r.counts.crossDocumentTemporalEventTraces,1);
 assert.equal(r.counts.crossDocumentCausalEventTraces,1);
 assert.equal(r.crossDocumentEventTrace,crossDocumentEventTrace);
 assert.ok(r.reviewQueue.some(x=>x.kind==="cross-document-event-trace-review"&&x.referenceIds.join(",")==="trace-cause-1,trace-rel-1,trace-time-1"));
});

test("rechaza trazas interdocumentales cuyos eventos no existen en la cronología",()=>{
 const crossDocumentEventTrace={version:"0.1.0",projectId:"p",relationTraces:[],cycleTraces:[],
  temporalTraces:[{relationId:"trace-time-missing",fromEventId:"e1",toEventId:"missing",relation:"before",status:"candidate",evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"}}],
  causalTraces:[],counts:{relationTraces:0,relationTracesWithEventContext:0,cycleTraces:0,cyclesWithEventContext:0,temporalTraces:1,causalTraces:0,uniqueEvents:0,uniqueClaims:0,uniqueImpacts:0},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentEventTrace}),/eventos ausentes en la cronología/u);
});

test("rechaza conteos únicos de trazas que no coinciden con sus referencias",()=>{
 const crossDocumentEventTrace={version:"0.1.0",projectId:"p",relationTraces:[],cycleTraces:[],temporalTraces:[],causalTraces:[],
  counts:{relationTraces:0,relationTracesWithEventContext:0,cycleTraces:0,cyclesWithEventContext:0,temporalTraces:0,causalTraces:0,uniqueEvents:0,uniqueClaims:1,uniqueImpacts:0},limitations:[]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentEventTrace}),/totales únicos del trazado/u);
});


test("valida alineación de evidencias e intersecciones de eventos en trazas de relaciones",()=>{
 const evidence=(documentId)=>({projectId:"p",documentId,revision:1,start:0,end:5,excerpt:"event"});
 const context=(entityId,eventId,documentId)=>({entityId,eventIds:[eventId],cooccurringEventIds:[eventId],impactEventIds:[],eventEvidence:[evidence(documentId)],impactIds:[],impactEvidence:[],sourceImpactIds:[],targetImpactIds:[]});
 const relationTrace={traceId:"trace-context-1",entityPair:["A","B"],claimIds:["claim-1"],sourceDocumentIds:["d1","d2"],signals:[],
  leftContext:context("A","e1","d1"),rightContext:context("B","e2","d2"),
  sharedEventIds:[],sharedCooccurrenceEventIds:[],interpretation:"cross-document-context-linked-review-required"};
 const crossDocumentEventTrace={version:"0.1.0",projectId:"p",relationTraces:[relationTrace],cycleTraces:[],temporalTraces:[],causalTraces:[],
  counts:{relationTraces:1,relationTracesWithEventContext:1,cycleTraces:0,cyclesWithEventContext:0,temporalTraces:0,causalTraces:0,uniqueEvents:2,uniqueClaims:1,uniqueImpacts:0},limitations:[]};
 const input={chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentEventTrace};
 assert.equal(buildNarrativeProjectContinuitySynthesis(input).counts.crossDocumentRelationEventTraces,1);
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({...input,crossDocumentEventTrace:{...crossDocumentEventTrace,relationTraces:[{...relationTrace,sharedEventIds:["e1"]}]}}),/intersecciones y la interpretación/u);
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({...input,crossDocumentEventTrace:{...crossDocumentEventTrace,relationTraces:[{...relationTrace,leftContext:{...relationTrace.leftContext,eventEvidence:[evidence("d2")]}}]}}),/Evidencia del trazado interdocumental/u);
});


test("valida orden y procedencia documental de evidencias en ciclos de referencias",()=>{
 const crossDocumentEventTrace={version:"0.1.0",projectId:"p",relationTraces:[],
  cycleTraces:[{traceId:"trace-cycle-1",entityIds:["A","B"],claimIds:["claim-cycle"],eventIds:["e1","e2"],evidence:[
   {projectId:"p",documentId:"d1",revision:1,start:0,end:5,excerpt:"event"},
   {projectId:"p",documentId:"d2",revision:1,start:0,end:5,excerpt:"event"}],
   interpretation:"structural-cycle-with-event-context-review-required"}],
  temporalTraces:[],causalTraces:[],
  counts:{relationTraces:0,relationTracesWithEventContext:0,cycleTraces:1,cyclesWithEventContext:1,temporalTraces:0,causalTraces:0,uniqueEvents:2,uniqueClaims:1,uniqueImpacts:0},limitations:[]};
 const input={chronology:{...chronology,eventIndex:[...chronology.eventIndex,{eventId:"e2",documentId:"d2"}]},knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,crossDocumentEventTrace};
 assert.equal(buildNarrativeProjectContinuitySynthesis(input).counts.crossDocumentCycleEventTraces,1);
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({...input,crossDocumentEventTrace:{...crossDocumentEventTrace,cycleTraces:[{...crossDocumentEventTrace.cycleTraces[0],evidence:[...crossDocumentEventTrace.cycleTraces[0].evidence].reverse()}]}}),/evidencia o interpretación del ciclo/u);
});

test("rejects cross-document character evolution evidence with a different project or malformed span",()=>{
 const base={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d1@1::c1","d2@1::c2"],documentCount:1,documents:[{documentId:"d1",revision:1,documentOrder:0,facets:[{eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"character-impact",itemIds:["i"],timelineId:"t",status:"supported",evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:1,excerpt:"x"}}]}],facetCount:1,ambiguousFacetCount:0,reviewRequiredFacetCount:0}]};
 const wrongProject=structuredClone(base);wrongProject.groups[0].documents[0].facets[0].evidence.projectId="other";
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution:wrongProject}),/documento, revisión, orden o evidencia/u);
 const badSpan=structuredClone(base);badSpan.groups[0].documents[0].facets[0].evidence.end=2;
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution:badSpan}),/documento, revisión, orden o evidencia/u);
});
test("rejects inconsistent cross-document character evolution aggregate counts",()=>{
 const characterEvolution={version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",memberScopedCharacterIds:["d1@1::c1","d2@1::c2"],documentCount:2,documents:[{documentId:"d1",revision:1,documentOrder:0,facets:[]}],facetCount:0,ambiguousFacetCount:0,reviewRequiredFacetCount:0}]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution}),/documentCount/u);
});

test("rejects a scoped character assigned to two continuity groups without reference-chain input",()=>{
 const characterEvolution={version:"0.1.0",projectId:"p",groups:[
  {continuityGroupId:"g1",memberScopedCharacterIds:["d1@1::c1"],documents:[]},
  {continuityGroupId:"g2",memberScopedCharacterIds:["d1@1::c1"],documents:[]}
 ]};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,characterEvolution}),/duplicado entre grupos/u);
});

test("integrates memory-to-event provenance and unresolved epistemic entries into project review",()=>{
 const eventEpistemicBridge={
  version:"0.2.0",projectId:"p",
  observations:[{
   domain:"knowledge",eventId:"e1",entryId:"knowledge:origin",continuityGroupId:"g",itemId:"knowledge-1",timelineId:"t",
   eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"ambiguous",
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:4,excerpt:"text"},
   incomingTemporalEdgeIds:[],outgoingTemporalEdgeIds:[],incomingCausalEdgeIds:[],outgoingCausalEdgeIds:[],
   temporalEdges:[],causalEdges:[]
  },{
   domain:"memory",eventId:"e1",entryId:"memory-entry",continuityGroupId:"g",itemId:"memory-1",timelineId:"t",
   eventKind:"recalled",epistemicOrOriginKind:"told-by-other",sourceStatus:"supported",
   sourceEventId:"origin",sourceEventEntryId:"knowledge:origin",sourceEventDomain:"knowledge",sourceEventResolution:"linked-ambiguous",sourceEventChainEventId:"e1",
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:4,excerpt:"text"},
   incomingTemporalEdgeIds:[],outgoingTemporalEdgeIds:[],incomingCausalEdgeIds:[],outgoingCausalEdgeIds:[],
   temporalEdges:[],causalEdges:[]
  }],
  comparisons:[],unmatchedEntryIds:["missing-entry"],
  counts:{events:1,knowledgeEntries:2,memoryEntries:1,matchedObservations:1,matchedMemoryObservations:1,
   unmatchedEntries:1,trajectoryCheckpoints:0,eventComparisons:0,ambiguousObservations:1,ambiguousMemoryOrigins:1,
   unresolvedMemoryOrigins:0,memoryOriginsWithSourceEvent:1,memoryOriginsLinkedToNarrativeEvent:1,memoryOriginsWithoutNarrativeEvent:0}
 };
 const r=buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventEpistemicBridge});
 assert.equal(r.counts.eventMemoryObservations,1);
 assert.equal(r.counts.eventMemoryOriginsLinkedToNarrativeEvent,1);
 assert.equal(r.counts.eventEpistemicUnmatchedEntries,1);
 assert.ok(r.reviewQueue.some(x=>x.kind==="event-epistemic-review"&&x.referenceIds.includes("memory-entry::origin")&&x.referenceIds.includes("missing-entry")));
 assert.equal(r.eventEpistemicBridge,eventEpistemicBridge);
 const inconsistentBridge=structuredClone(eventEpistemicBridge);
 inconsistentBridge.observations[1].sourceEventResolution="linked-supported";
 inconsistentBridge.counts.ambiguousMemoryOrigins=0;
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventEpistemicBridge:inconsistentBridge}),/resolución de origen no coincide/u);
 const falselyExternalBridge=structuredClone(eventEpistemicBridge);
 falselyExternalBridge.observations[1].sourceEventResolution="external-unresolved";
 delete falselyExternalBridge.observations[1].sourceEventChainEventId;
 falselyExternalBridge.counts.ambiguousMemoryOrigins=0;
 falselyExternalBridge.counts.unresolvedMemoryOrigins=1;
 falselyExternalBridge.counts.memoryOriginsLinkedToNarrativeEvent=0;
 falselyExternalBridge.counts.memoryOriginsWithoutNarrativeEvent=1;
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventEpistemicBridge:falselyExternalBridge}),/observación epistémica no coincide|referencia externa no resuelta no puede corresponder/u);
 const forgedComparisonBridge=structuredClone(eventEpistemicBridge);
 forgedComparisonBridge.observations.push({...forgedComparisonBridge.observations[0],entryId:"knowledge:second",eventKind:"questioned"});
 forgedComparisonBridge.counts.knowledgeEntries=3;
 forgedComparisonBridge.counts.matchedObservations=2;
 forgedComparisonBridge.counts.ambiguousObservations=2;
 forgedComparisonBridge.counts.trajectoryCheckpoints=1;
 forgedComparisonBridge.counts.eventComparisons=1;
 forgedComparisonBridge.comparisons=[{findingId:"finding-1",knowledgeId:"knowledge-1",timelineId:"t",status:"annotation-states-diverge",
  leftEventId:"e1",rightEventId:"e1",leftEntryId:"knowledge:origin",rightEntryId:"knowledge:second",
  sameAnnotationState:true,comparable:true}];
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventEpistemicBridge:forgedComparisonBridge}),/comparación epistémica no coincide/u);
});
test("detects an explicitly reversed multi-chapter memory origin without promoting it to a semantic contradiction",()=>{
 const eventEpistemicBridge={
  version:"0.2.0",projectId:"p",
  observations:[{
   domain:"knowledge",eventId:"e3",entryId:"knowledge:origin",continuityGroupId:"g",itemId:"knowledge-1",timelineId:"t",
   eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"supported",
   evidence:{projectId:"p",documentId:"d3",revision:1,start:0,end:4,excerpt:"text"},
   incomingTemporalEdgeIds:["r2"],outgoingTemporalEdgeIds:[],incomingCausalEdgeIds:[],outgoingCausalEdgeIds:[],
   temporalEdges:[],causalEdges:[]
  },{
   domain:"memory",eventId:"e1",entryId:"memory-entry",continuityGroupId:"g",itemId:"memory-1",timelineId:"t",
   eventKind:"recalled",epistemicOrOriginKind:"remembered",sourceStatus:"supported",
   sourceEventId:"origin",sourceEventEntryId:"knowledge:origin",sourceEventDomain:"knowledge",sourceEventResolution:"linked-supported",sourceEventChainEventId:"e3",
   evidence:{projectId:"p",documentId:"d1",revision:1,start:0,end:4,excerpt:"text"},
   incomingTemporalEdgeIds:[],outgoingTemporalEdgeIds:["r1"],incomingCausalEdgeIds:[],outgoingCausalEdgeIds:[],
   temporalEdges:[],causalEdges:[]
  }],
  comparisons:[],unmatchedEntryIds:[],
  counts:{events:3,knowledgeEntries:1,memoryEntries:1,matchedObservations:1,matchedMemoryObservations:1,
   unmatchedEntries:0,trajectoryCheckpoints:0,eventComparisons:0,ambiguousObservations:0,ambiguousMemoryOrigins:0,
   unresolvedMemoryOrigins:0,memoryOriginsWithSourceEvent:1,memoryOriginsLinkedToNarrativeEvent:1,memoryOriginsWithoutNarrativeEvent:0}
 };
 const threeChapterChronology={
  ...chronology,
  eventIndex:[{eventId:"e1",documentId:"d1"},{eventId:"e2",documentId:"d2"},{eventId:"e3",documentId:"d3"}],
  edges:[
   {relationId:"r1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate"},
   {relationId:"r2",fromEventId:"e2",toEventId:"e3",relation:"before",status:"ambiguous"}
  ]
 };
 const input={chronology:threeChapterChronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventEpistemicBridge};
 const inverted=buildNarrativeProjectContinuitySynthesis(input);
 assert.equal(inverted.counts.memoryOriginsWithTemporalInversion,1);
 assert.equal(inverted.counts.memoryOriginsWithAmbiguousTemporalInversion,1);
 assert.ok(inverted.reviewQueue.some(x=>x.kind==="memory-origin-temporal-review"&&
  ["memory-entry","e3","r1","r2"].every(id=>x.referenceIds.includes(id))));
 const consistent=buildNarrativeProjectContinuitySynthesis({...input,chronology:{
  ...threeChapterChronology,
  edges:[
   {relationId:"r1",fromEventId:"e3",toEventId:"e2",relation:"before",status:"candidate"},
   {relationId:"r2",fromEventId:"e2",toEventId:"e1",relation:"before",status:"candidate"}
  ]
 }});
 assert.equal(consistent.counts.memoryOriginsWithTemporalInversion,0);
 assert.equal(consistent.counts.memoryOriginsWithAmbiguousTemporalInversion,0);
 const candidateOnly=buildNarrativeProjectContinuitySynthesis({...input,chronology:{...threeChapterChronology,edges:threeChapterChronology.edges.map(edge=>({...edge,status:"candidate"}))}});
 assert.equal(candidateOnly.counts.memoryOriginsWithTemporalInversion,1);
 assert.equal(candidateOnly.counts.memoryOriginsWithAmbiguousTemporalInversion,0);
 assert.ok(!consistent.reviewQueue.some(x=>x.kind==="memory-origin-temporal-review"));
});
test("rejects event-epistemic observations whose event evidence belongs to another document",()=>{
 const eventEpistemicBridge={version:"0.2.0",projectId:"p",observations:[{
  domain:"knowledge",eventId:"e1",entryId:"k1",continuityGroupId:"g",itemId:"k",timelineId:"t",
  eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"supported",
  evidence:{projectId:"p",documentId:"other",revision:1,start:0,end:4,excerpt:"text"},
  incomingTemporalEdgeIds:[],outgoingTemporalEdgeIds:[],incomingCausalEdgeIds:[],outgoingCausalEdgeIds:[],temporalEdges:[],causalEdges:[]
 }],comparisons:[],unmatchedEntryIds:[],counts:{events:1,knowledgeEntries:1,memoryEntries:0,matchedObservations:1,matchedMemoryObservations:0,unmatchedEntries:0,trajectoryCheckpoints:0,eventComparisons:0,ambiguousObservations:0,ambiguousMemoryOrigins:0,unresolvedMemoryOrigins:0,memoryOriginsWithSourceEvent:0,memoryOriginsLinkedToNarrativeEvent:0,memoryOriginsWithoutNarrativeEvent:0}};
 assert.throws(()=>buildNarrativeProjectContinuitySynthesis({chronology,knowledgeChronology:knowledge,characterStateChronology:states,epistemicCoherence:epistemic,eventEpistemicBridge}),/índice de eventos, proyecto o evidencia/u);
});
