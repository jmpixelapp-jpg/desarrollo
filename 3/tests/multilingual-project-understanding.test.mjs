import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { understandMultilingualProject } from "../dist/multilingual-project-understanding.js";
import { makeNarrativeNeuralSequenceEngine } from "./narrative-neural-test-fixtures.mjs";

const snap=(documentId,text,language="es",revision=1)=>({
 projectId:"project-a",documentId,revision,language,text,sourceFormat:"txt"
});
const ev=(s,start,end)=>({
 projectId:s.projectId,documentId:s.documentId,revision:s.revision,
 start,end,excerpt:s.text.slice(start,end)
});
const storyline=(s,eventId,characterId)=>{
 const evidence=ev(s,0,s.text.length);
 const event={eventId,evidence,cooccurringEntityIds:[characterId],incomingTemporalRelationIds:[],outgoingTemporalRelationIds:[],incomingCausalLinkIds:[],outgoingCausalLinkIds:[],impactIds:[],reviewStatus:"requires-human-review"};
 const character={characterId,cooccurringEventIds:[eventId],sourceImpactIds:[],targetImpactIds:[],identityStatus:"upstream-id-unverified"};
 return {version:"0.1.0",projectId:s.projectId,events:[event],temporalEdges:[],causalEdges:[],characterImpacts:[],characters:[character],counts:{events:1,temporalEdges:0,ambiguousTemporalEdges:0,causalEdges:0,correlationEdges:0,ambiguousCausalEdges:0,characterImpacts:0,ambiguousCharacterImpacts:0,characters:1},limitations:[]};
};

test("runs complete document analysis and cross-document character recurrence without merging offsets",()=>{
 const a=snap("chapter-1","Ana llegó.","es",1);
 const b=snap("chapter-2","Ana volvió.","es",2);
 const report=understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:ev(a,0,3)}]},
  {snapshot:b,entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:ev(b,0,3)}]}
 ]});
 assert.equal(report.counts.documents,2);
 assert.equal(report.counts.languages,1);
 assert.equal(report.counts.recurringCharacters,1);
 assert.equal(report.continuity.recurringCharacters[0].documentCount,2);
 assert.deepEqual(report.continuity.recurringCharacters[0].occurrences.map(x=>x.evidence.documentId),["chapter-1","chapter-2"]);
 assert.ok(report.documents.every(x=>x.projectId==="project-a"));
 assert.ok(report.documents.every(x=>x.sentenceUnits.units.every(unit=>unit.evidence.documentId===x.documentId)));
});

test("runs neural memory across chapters by explicit sequence index, not input array order", () => {
 const engine=makeNarrativeNeuralSequenceEngine();
 const chapter1=snap("chapter-1","Mara encontró una carta y recordó la promesa.");
 const chapter2=snap("chapter-2","Al día siguiente Mara regresó a la casa.");
 const report=understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:chapter2,neuralSequence:{engine,variant:"es-ES",continuityId:"novel-17",sequenceIndex:2}},
  {snapshot:chapter1,neuralSequence:{engine,variant:"es-ES",continuityId:"novel-17",sequenceIndex:1}}
 ]});
 const byId=new Map(report.documents.map(item=>[item.documentId,item]));
 assert.deepEqual(report.documents.map(item=>item.documentId),["chapter-2","chapter-1"]);
 assert.equal(byId.get("chapter-1").neuralSequence?.memoryState?.chaptersSeen,1);
 assert.equal(byId.get("chapter-2").neuralSequence?.memoryState?.chaptersSeen,2);
 assert.equal(byId.get("chapter-2").neuralSequence?.memoryState?.continuityId,"project-a::novel-17");
 assert.equal(Object.keys(byId.get("chapter-2").neuralSequence?.predictions??{}).length,8);
 assert.ok(report.documents.every(item=>item.neuralSequence?.productionEligible===false));
});

test("rejects ambiguous neural chapter order and mixed model variants", () => {
 const engine=makeNarrativeNeuralSequenceEngine();
 const a=snap("chapter-1","Mara encontró una carta.");
 const b=snap("chapter-2","Mara regresó a casa.","es",2);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,neuralSequence:{engine,variant:"es-ES",continuityId:"novel-17",sequenceIndex:1}},
  {snapshot:b,neuralSequence:{engine,variant:"es-ES",continuityId:"novel-17",sequenceIndex:1}}
 ]}),/sequenceIndex duplicado/u);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,neuralSequence:{engine,variant:"es-ES",continuityId:"novel-17",sequenceIndex:1}},
  {snapshot:b,neuralSequence:{engine,variant:"es-MX",continuityId:"novel-17",sequenceIndex:2}}
 ]}),/motor, idioma y variante/u);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,neuralSequence:{engine,variant:"es-ES",continuityId:"novel-17"}}
 ]}),/sequenceIndex/u);
});

test("excludes ambiguous character mentions from cross-document recurrence",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Ana volvió.","es",2);
 const report=understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:ev(a,0,3)}]},
  {snapshot:b,entityMentions:[{entityId:"ana",entityKind:"character",status:"ambiguous",annotationOrigin:"human-authored",evidence:ev(b,0,3)}]}
 ]});
 assert.equal(report.counts.recurringCharacters,0);
 assert.equal(report.counts.ambiguousMentionsExcludedFromContinuity,1);
});

test("supports mixed target languages while preserving each document language",()=>{
 const a=snap("chapter-es","Ana llegó.","es");
 const b=snap("chapter-en","She arrived.","en");
 const report=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:b}]});
 assert.equal(report.counts.languages,2);
 assert.equal(report.languageCounts.es,1);
 assert.equal(report.languageCounts.en,1);
 assert.deepEqual(report.documents.map(x=>x.language),["es","en"]);
});

test("rejects duplicate document IDs and cross-project snapshots",()=>{
 const a=snap("chapter-1","Ana llegó.");
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:a}]}),/duplicado/u);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:{...a,projectId:"other"}}]}),/projectId/u);
});

test("rejects a project whose document evidence is from another revision",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const bad={entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:{...ev(a,0,3),revision:9}};
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a,entityMentions:[bad]}]}),/snapshot|evidencia/u);
});


test("consolidates chapter storyline events and edges into the project work context without merging identities",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Ana volvió.","en",2);
 const appendix=snap("appendix","Notas sin acontecimientos.");
 const report=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:b},{snapshot:appendix}],storylineReports:[storyline(a,"event-a","ana"),storyline(b,"event-b","ana")]});
 assert.equal(report.workContext.counts.documents,3);
 assert.equal(report.workContext.counts.events,2);
 assert.deepEqual(report.workContext.documents.find(x=>x.documentId==="appendix").eventIds,[]);
 assert.deepEqual(report.workContext.events.map(x=>x.evidence.documentId),["chapter-1","chapter-2"]);
 assert.equal(report.workContext.characters.length,2);
 assert.ok(report.workContext.characters.every(x=>x.identityStatus==="not-cross-document-verified"));
 assert.equal(report.counts.storylineReports,2);
 assert.equal(report.counts.narrativeEvents,2);
 assert.deepEqual(report.eventInterpretationSynthesis.dossiers.find(x=>x.eventId==="event-a").cooccurringEntityIds,["ana"]);
 assert.equal(report.crossDocumentCausalLinks.counts.links,0);
 assert.ok(report.limitations.some(x=>x.includes("no se inventan enlaces entre capítulos")));
});


test("integrates audited character knowledge and memory into complete project understanding",()=>{
 const a=snap("chapter-1","Ana descubre la clave.");
 const b=snap("chapter-2","Ana usa la clave.","es",2);
 const report=understandMultilingualProject({
  projectId:"project-a",
  documents:[{snapshot:a},{snapshot:b}],
  storylineReports:[storyline(a,"event-a","ana"),storyline(b,"event-b","ana")],
  characterKnowledgeContext:{
   identityContinuity:{version:"0.1.0",projectId:"project-a",groups:[{
    groupId:"ana",memberScopedCharacterIds:["chapter-1@1::ana","chapter-2@2::ana"],
    acceptedDecisionIds:["review-ana"],conflictingDecisionIds:[],status:"reviewed-continuity"
   }],unresolvedDecisionIds:[],counts:{groups:1,linkedCharacters:2,unlinkedCharacters:0,conflictingGroups:0,unresolvedDecisions:0},limitations:[]},
   documentOrders:[{documentId:"chapter-1",revision:1,documentOrder:1},{documentId:"chapter-2",revision:2,documentOrder:2}],
   bindings:[{scopedCharacterId:"chapter-1@1::ana",continuityGroupId:"ana"},{scopedCharacterId:"chapter-2@2::ana",continuityGroupId:"ana"}],
   knowledgeEvents:[
    {eventId:"learn",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(a,0,a.text.length)},
    {eventId:"use",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"used",epistemicKind:"fact",evidence:ev(b,0,b.text.length)}
   ],
   memoryEvents:[],
   sourceBindings:[]
  }
 });
 assert.equal(report.characterKnowledgeContext.counts.knowledgeTracks,1);
 assert.equal(report.characterKnowledgeContext.counts.knowledgeEntries,2);
 assert.equal(report.counts.characterKnowledgeTracks,1);
 assert.equal(report.counts.characterKnowledgeEntries,2);
});

test("rejects storyline evidence from a different document revision",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const stale=storyline(a,"event-a","ana");
 stale.events[0]={...stale.events[0],evidence:{...stale.events[0].evidence,revision:99}};
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a}],storylineReports:[stale]}),/no coincide exactamente/u);
});

test("rejects causal edges that attempt to connect different project chapters",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Ana volvió.","es",2);
 const first=storyline(a,"event-a","ana");
 first.causalEdges=[{linkId:"cross-chapter",causeEventId:"event-a",effectEventId:"event-b",relation:"causes",status:"supported",evidence:ev(a,0,a.text.length)}];
 const second=storyline(b,"event-b","ana");
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:b}],storylineReports:[first,second]}),/fuera del documento|no inventariados/u);
});

test("keeps all project documents when no precomputed storyline report is supplied",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Ana volvió.","es",2);
 const report=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:b}]});
 assert.equal(report.workContext.documents.length,2);
 assert.equal(report.workContext.counts.events,0);
 assert.equal(report.counts.storylineReports,0);
});


test("accepts explicitly annotated cross-document causality with exact evidence for both events and the relation",()=>{
 const a=snap("chapter-1","Ana tomó la llave.");
 const b=snap("chapter-2","La puerta se abrió.");
 const first=storyline(a,"event-cause","ana");
 const second=storyline(b,"event-effect","ana");
 const result=understandMultilingualProject({
  projectId:"project-a",
  documents:[{snapshot:a},{snapshot:b}],
  storylineReports:[first,second],
  crossDocumentCausalLinks:[{
   linkId:"cause-across-chapters",
   causeEventId:"event-cause",
   effectEventId:"event-effect",
   relation:"causes",
   status:"supported",
   annotationOrigin:"human-authored",
   causeEventEvidence:ev(a,0,a.text.length),
   effectEventEvidence:ev(b,0,b.text.length),
   relationEvidence:ev(a,0,18)
  }]
 });
 assert.equal(result.crossDocumentCausalLinks.counts.links,1);
 assert.equal(result.crossDocumentCausalLinks.counts.supported,1);
 assert.equal(result.counts.crossDocumentCausalLinks,1);
 assert.equal(result.counts.crossDocumentCausalLinksSupported,1);
 assert.equal(result.crossDocumentCausalLinks.links[0].causeEventEvidence.documentId,"chapter-1");
 assert.equal(result.crossDocumentCausalLinks.links[0].effectEventEvidence.documentId,"chapter-2");
 assert.ok(result.crossDocumentCausalLinks.limitations.some(x=>x.includes("anotaciones explícitas")));
});

test("preserves ambiguous cross-document causal annotations and separates correlations",()=>{
 const a=snap("chapter-1","La tormenta comenzó.");
 const b=snap("chapter-2","El río creció.");
 const first=storyline(a,"event-a","ana");
 const second=storyline(b,"event-b","ana");
 const result=understandMultilingualProject({
  projectId:"project-a",documents:[{snapshot:a},{snapshot:b}],storylineReports:[first,second],
  crossDocumentCausalLinks:[
   {linkId:"ambiguous-link",causeEventId:"event-a",effectEventId:"event-b",relation:"contributes-to",
    status:"ambiguous",annotationOrigin:"human-authored",causeEventEvidence:ev(a,0,a.text.length),
    effectEventEvidence:ev(b,0,b.text.length),relationEvidence:ev(b,0,12)},
   {linkId:"correlation-link",causeEventId:"event-a",effectEventId:"event-b",relation:"correlates-with",
    status:"supported",annotationOrigin:"synthetic-test",causeEventEvidence:ev(a,0,a.text.length),
    effectEventEvidence:ev(b,0,b.text.length),relationEvidence:ev(a,0,8)}
  ]
 });
 assert.equal(result.crossDocumentCausalLinks.counts.ambiguous,1);
 assert.equal(result.crossDocumentCausalLinks.counts.correlations,1);
 assert.equal(result.counts.crossDocumentCausalLinksAmbiguous,1);
 assert.equal(result.counts.crossDocumentCausalCorrelations,1);
});

test("rejects cross-document causal links with stale, mismatched, or same-document evidence",()=>{
 const a=snap("chapter-1","Ana abrió la puerta.");
 const b=snap("chapter-2","La puerta se abrió.");
 const first=storyline(a,"event-a","ana");
 const second=storyline(b,"event-b","ana");
 const base={linkId:"link",causeEventId:"event-a",effectEventId:"event-b",relation:"causes",
  status:"supported",annotationOrigin:"human-authored",causeEventEvidence:ev(a,0,a.text.length),
  effectEventEvidence:ev(b,0,b.text.length),relationEvidence:ev(a,0,3)};
 const docs=[{snapshot:a},{snapshot:b}];
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:docs,
  storylineReports:[first,second],crossDocumentCausalLinks:[{...base,effectEventEvidence:{...base.effectEventEvidence,revision:99}}]}),/snapshot inventariado/u);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:docs,
  storylineReports:[first,second],crossDocumentCausalLinks:[{...base,relationEvidence:ev(snap("other","texto"),0,5)}]}),/uno de los dos documentos/u);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a}],
  storylineReports:[first],crossDocumentCausalLinks:[{...base,causeEventId:"event-a",effectEventId:"event-a"}]}),/documentos diferentes/u);
});

test("derives event-chain topology while keeping causality and correlation separate",()=>{
 const a=snap("chapter-graph","Ana llegó y la sala cambió.");
 const report=storyline(a,"event-a","ana");
 const first=report.events[0];
 report.events=[first,{...first,eventId:"event-b"},{...first,eventId:"event-c"}];
 report.temporalEdges=[
  {relationId:"temporal-a-b",fromEventId:"event-a",toEventId:"event-b",relation:"after",status:"candidate",referenceEventCandidateIds:["event-a"],evidence:ev(a,0,3)},
  {relationId:"temporal-a-c",fromEventId:"event-a",toEventId:"event-c",relation:"after",status:"ambiguous",referenceEventCandidateIds:["event-a"],evidence:ev(a,0,3)}
 ];
 report.causalEdges=[
  {linkId:"causal-a-b",causeEventId:"event-a",effectEventId:"event-b",relation:"causes",status:"ambiguous",evidence:ev(a,0,3)},
  {linkId:"correlation-b-c",causeEventId:"event-b",effectEventId:"event-c",relation:"correlates-with",status:"supported",evidence:ev(a,0,3)}
 ];
 report.characters=[{...report.characters[0],cooccurringEventIds:["event-a","event-b","event-c"]}];
 const result=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a}],storylineReports:[report]});
 assert.equal(result.eventChainAudit.nodes.length,3);
 assert.equal(result.eventChainAudit.temporalEdges.length,2);
 assert.equal(result.eventChainAudit.nodes.find(x=>x.eventId==="event-a").temporalBranching,"branching");
 assert.equal(result.eventChainAudit.causalEdges.length,1);
 assert.equal(result.eventChainAudit.causalEdges[0].status,"ambiguous");
 assert.equal(result.eventChainAudit.correlationEdges.length,1);
 assert.equal(result.counts.eventChainBranchingNodes,1);
 assert.equal(result.counts.eventChainCorrelationEdges,1);
 assert.equal(result.counts.crossDocumentEventTransitions,0);
});


const relationComparisonFixture={
 version:"0.1.0",projectId:"project-a",
 comparisons:[{
  entityPair:["ana","bob"],claimIds:["claim-a","claim-b"],documentIds:["chapter-1","chapter-2"],
  relationKinds:["kinship","alliance"],directions:["forward","reverse"],annotationStatuses:["supported"],
  signals:["relation-kind-variation"],
  reviewStatus:"annotation-variation-requires-review-not-proven-contradiction"
 }],
 counts:{contexts:2,uniqueClaims:2,entityPairs:1,pairsWithSignals:1,relationKindVariations:1,oppositeDirectionPairs:0,annotationStatusVariations:0,endpointBindingVariations:0},
 limitations:[]
};
const referenceCycleFixture={
 version:"0.1.0",projectId:"project-a",
 cycles:[{entityIds:["ana","bob"],claimIds:["claim-a","claim-b"],cycleKind:"directed-cycle",reviewStatus:"structural-cycle-not-semantic-contradiction"}],
 reciprocalPatterns:[],
 counts:{contexts:2,uniqueClaims:2,cyclicComponents:1,entitiesInCycles:2,reciprocalPatterns:0,ambiguousClaimsInCycles:0,identityConflictClaimsInCycles:0},
 limitations:[]
};

test("traces cross-document relation variations and structural cycles to project event context",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Bob respondió.","en",2);
 const report=understandMultilingualProject({
  projectId:"project-a",
  documents:[{snapshot:a},{snapshot:b}],
  storylineReports:[storyline(a,"event-a","ana"),storyline(b,"event-b","bob")],
  referenceRelationComparison:relationComparisonFixture,
  referenceChainCycleAudit:referenceCycleFixture
 });
 assert.equal(report.crossDocumentEventTrace.counts.relationTraces,1);
 assert.equal(report.crossDocumentEventTrace.counts.relationTracesWithEventContext,1);
 assert.deepEqual(report.crossDocumentEventTrace.relationTraces[0].leftContext.eventIds,["event-a"]);
 assert.deepEqual(report.crossDocumentEventTrace.relationTraces[0].rightContext.eventIds,["event-b"]);
 assert.equal(report.crossDocumentEventTrace.relationTraces[0].interpretation,"cross-document-context-linked-review-required");
 assert.deepEqual(report.crossDocumentEventTrace.cycleTraces[0].eventIds,["event-a","event-b"]);
 assert.equal(report.crossDocumentEventTrace.cycleTraces[0].interpretation,"structural-cycle-with-event-context-review-required");
 assert.equal(report.counts.crossDocumentRelationTracesWithEventContext,1);
 assert.equal(report.counts.crossDocumentCyclesWithEventContext,1);
 assert.ok(report.limitations.some(x=>x.includes("no confirma identidad, contradicción ni causalidad")));
});

test("requires relation comparison and cycle audit as a pair",()=>{
 const a=snap("chapter-1","Ana llegó.");
 assert.throws(()=>understandMultilingualProject({
  projectId:"project-a",documents:[{snapshot:a}],
  referenceRelationComparison:relationComparisonFixture
 }),/deben suministrarse juntos/u);
});

test("rejects cross-document reference traces from a different project",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Bob respondió.","en",2);
 assert.throws(()=>understandMultilingualProject({
  projectId:"project-a",documents:[{snapshot:a},{snapshot:b}],
  referenceRelationComparison:{...relationComparisonFixture,projectId:"project-b"},
  referenceChainCycleAudit:referenceCycleFixture
 }),/mismo proyecto/u);
});


test("surfaces temporal and causal cycle-review metrics in the project report",()=>{
 const a=snap("cycle-chapter","Ana llegó y volvió.");
 const report=storyline(a,"event-a","ana");
 const first=report.events[0];
 report.events=[first,{...first,eventId:"event-b"}];
 report.temporalEdges=[
  {relationId:"time-a-b",fromEventId:"event-a",toEventId:"event-b",relation:"after",status:"candidate",referenceEventCandidateIds:["event-a"],evidence:ev(a,0,3)},
  {relationId:"time-b-a",fromEventId:"event-b",toEventId:"event-a",relation:"after",status:"ambiguous",referenceEventCandidateIds:["event-b"],evidence:ev(a,4,7)}
 ];
 report.causalEdges=[
  {linkId:"cause-a-b",causeEventId:"event-a",effectEventId:"event-b",relation:"causes",status:"supported",evidence:ev(a,0,3)},
  {linkId:"cause-b-a",causeEventId:"event-b",effectEventId:"event-a",relation:"contributes-to",status:"ambiguous",evidence:ev(a,4,7)}
 ];
 report.characters=[{...report.characters[0],cooccurringEventIds:["event-a","event-b"]}];
 const result=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a}],storylineReports:[report]});
 assert.equal(result.eventChainAudit.counts.temporalCycleComponents,1);
 assert.equal(result.eventChainAudit.counts.eventsInTemporalCycles,2);
 assert.equal(result.eventChainAudit.counts.causalCycleComponents,1);
 assert.equal(result.eventChainAudit.counts.eventsInCausalCycles,2);
 assert.equal(result.counts.eventChainTemporalCycleComponents,1);
 assert.equal(result.counts.eventChainEventsInTemporalCycles,2);
 assert.equal(result.counts.eventChainCausalCycleComponents,1);
 assert.equal(result.counts.eventChainEventsInCausalCycles,2);
});


test("integrates perspective-aware claim auditing into complete project understanding",()=>{
 const s=snap("chapter-perspective","La lámpara estaba encendida. Ana afirmó que estaba apagada.");
 const report=understandMultilingualProject({
  projectId:"project-a",
  documents:[{snapshot:s}],
  storylineReports:[storyline(s,"lamp-event","ana")],
  perspectiveClaims:[
   {claimId:"claim-narrator",propositionId:"lamp-state",eventId:"lamp-event",perspectiveId:"narrator",timelineId:"present",polarity:"affirmed",status:"supported",evidence:ev(s,0,28)},
   {claimId:"claim-ana",propositionId:"lamp-state",eventId:"lamp-event",perspectiveId:"ana",timelineId:"present",polarity:"negated",status:"supported",evidence:ev(s,29,s.text.length)}
  ]
 });
 assert.equal(report.claimPerspectiveAudit.groups[0].status,"perspective-variation");
 assert.equal(report.counts.perspectiveClaimGroups,1);
 assert.equal(report.counts.sameContextClaimConflicts,0);
});

test("imports Area 2 unresolved dialogue participant pronouns with exact snapshot evidence",()=>{
 const s=snap("chapter-dialogue","Ana dijo que él volvería.");
 const start=s.text.indexOf("él"),end=start+2;
 const payload={producer:"narrative-dialogue-participant-resolution",contractVersion:"1.0.0",documents:[{documentId:s.documentId,revision:s.revision,status:"complete",processedInterventions:1,assignments:[{id:"assignment-1",projectId:s.projectId,documentId:s.documentId,revision:s.revision,participantSource:"narrator-reported",reviewStatus:"candidate",unresolvedPronounReferences:[{role:"speaker",pronoun:"él",evidence:{documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)},resolutionStatus:"unresolved"}]}]}]};
 const report=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:s}],dialogueParticipantAssignments:payload});
 assert.equal(report.dialogueParticipantAssignments.counts.assignments,1);
 assert.equal(report.dialogueParticipantAssignments.counts.unresolvedPronounReferences,1);
 assert.equal(report.counts.importedParticipantAssignments,1);
 assert.equal(report.counts.importedUnresolvedPronounReferences,1);
 const imported=report.documents[0].dialogueReferenceContext;
 assert.equal(imported.unmatchedReferenceCount,1);
 assert.equal(imported.items.length,0);
 assert.equal(report.dialogueParticipantAssignments.documents[0].references[0].resolutionStatus,"not-confirmed");
 assert.equal(report.dialogueParticipantAssignments.documents[0].references[0].candidateStatus,"unresolved");
});
test("rejects Area 2 dialogue participant evidence from a stale revision",()=>{
 const s=snap("chapter-stale","Ana dijo que él volvería.");
 const start=s.text.indexOf("él"),end=start+2;
 const payload={producer:"narrative-dialogue-participant-resolution",contractVersion:"1.0.0",documents:[{documentId:s.documentId,revision:s.revision,status:"complete",processedInterventions:1,assignments:[{id:"assignment-1",projectId:s.projectId,documentId:s.documentId,revision:s.revision,participantSource:"narrator-reported",reviewStatus:"candidate",unresolvedPronounReferences:[{role:"speaker",pronoun:"él",evidence:{documentId:s.documentId,revision:0,start,end,excerpt:s.text.slice(start,end)},resolutionStatus:"unresolved"}]}]}]};
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:s}],dialogueParticipantAssignments:payload}),/revisión|snapshot/u);
});

test("preserves partial producer status instead of treating omitted dialogue assignments as absent",()=>{
 const s=snap("chapter-limited","Ana habló.");
 const payload={producer:"narrative-dialogue-participant-resolution",contractVersion:"1.0.0",documents:[{documentId:s.documentId,revision:s.revision,status:"limit-reached",processedInterventions:0,assignments:[]}]};
 const report=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:s}],dialogueParticipantAssignments:payload});
 assert.equal(report.dialogueParticipantAssignments.status,"partial");
 assert.equal(report.dialogueParticipantAssignments.documents[0].status,"limit-reached");
 assert.equal(report.dialogueParticipantAssignments.documents[0].processedInterventions,0);
});

test("project orchestration runs candidate comprehension on the same document report and exposes review work",async()=>{
 const file=resolve(dirname(fileURLToPath(import.meta.url)),"../../1/data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
 const rows=(await readFile(file,"utf8")).trim().split(/\r?\n/u).map(line=>JSON.parse(line));
 const morph=rows.find(row=>row.entryId==="own-ms-en-001");
 assert.ok(morph);
 const s=snap("chapter-candidates","The books are on the table.","en",4);
 const report=understandMultilingualProject({projectId:s.projectId,documents:[{snapshot:s,comprehensionDrafts:{morphosyntaxDrafts:[morph]}}]});
 assert.equal(report.comprehensionCandidatePipelines.length,1);
 assert.equal(report.comprehensionCandidatePipelines[0].documentId,s.documentId);
 assert.equal(report.comprehensionCandidatePipelines[0].revision,s.revision);
 assert.equal(report.comprehensionCandidatePipelines[0].report.baseUnderstanding,report.documents[0]);
 assert.equal(report.comprehensionCandidatePipelines[0].report.moduleCoverage.executedModuleCount,1);
 assert.equal(report.counts.comprehensionCandidateDocuments,1);
 assert.equal(report.counts.comprehensionCandidateModulesExecuted,1);
 assert.equal(report.counts.comprehensionHumanReviewTasks,report.comprehensionCandidatePipelines[0].report.humanReviewQueue.totalTaskCount);
 assert.equal(report.comprehensionHumanReviewQueue.length,report.counts.comprehensionHumanReviewTasks);
 assert.ok(report.comprehensionHumanReviewQueue.every(item=>item.documentId===s.documentId&&item.revision===s.revision&&item.module==="morphosyntax"));
 assert.equal(report.comprehensionCandidatePipelines[0].report.productionEligible,false);
});
