import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const snap=(language,text,overrides={})=>({
 projectId:"p",documentId:"d",revision:7,language,text,sourceFormat:"txt",...overrides
});

test("composes event candidates, temporal relations and upstream entity cooccurrence",()=>{
 const text="She went. Later she ran.";
 const mention={entityId:"character-she",entityKind:"character",status:"supported",
  annotationOrigin:"synthetic-test",
  evidence:{projectId:"p",documentId:"d",revision:7,start:0,end:3,excerpt:"She"}};
 const report=understandMultilingualDocument(snap("en",text),{entityMentions:[mention]});
 assert.ok(report.narrativeSignals.eventCandidates.length>=2);
 assert.ok(report.temporalRelations.relations.length>=1);
 assert.ok(report.eventEntityLinks.links.some(link=>link.entityId==="character-she"&&
  link.relation==="co-occurs-in-sentence"&&link.semanticRole==="not-assessed"));
 assert.ok(report.eventContextGraph.events.length>=2);
 assert.ok(report.eventContextGraph.temporalRelationCount>=1);
 assert.ok(report.eventContextGraph.syntheticEntityCooccurrenceCount>=1);
});

test("rejects entity mentions from another snapshot",()=>{
 const mention={entityId:"character-1",entityKind:"character",status:"supported",
  annotationOrigin:"human-authored",
  evidence:{projectId:"p",documentId:"other",revision:7,start:0,end:3,excerpt:"Ana"}};
 assert.throws(()=>understandMultilingualDocument(snap("es","Ana salió."),{entityMentions:[mention]}),
  /snapshot|oración|documental/u);
});

test("connects causal connective to fragments without asserting cause and effect",()=>{
 const report=understandMultilingualDocument(snap("es","Ana fue porque Luis fue."));
 assert.ok(report.causalFragments.candidates.length>=1);
 assert.ok(report.causalFragments.candidates.every(item=>item.connectiveKind==="causal"&&item.orientation==="unresolved"));
 assert.ok(report.causalFragments.candidates.some(item=>item.connectiveEvidence.excerpt==="porque"));
 assert.ok(report.counts.causalFragmentCandidates>=1);
});

test("keeps temporal relations, causal cues and participant roles distinct",()=>{
 const report=understandMultilingualDocument(snap("es","Ana salió. Después corrió porque llovía."));
 assert.ok(report.temporalRelations.relations.every(item=>
  ["after","before","sequence-unspecified","simultaneous","unresolved"].includes(item.relation)));
 assert.ok(report.eventContextGraph.events.every(event=>
  event.participants.every(participant=>participant.semanticRole==="not-assessed")));
 assert.equal(report.narrativeCueCounts.causal,1);
});

test("corroborates an in-quote speaker pronoun against a character speaker candidate without resolving it",()=>{
 const text="Ana dijo: “Yo volveré”.";
 const snapshot=snap("es",text);
 const evidence=(start,end)=>({projectId:"p",documentId:"d",revision:7,start,end,excerpt:text.slice(start,end)});
 const reference={findingId:"pronoun-1",role:"speaker",pronoun:"Yo",pronounEvidence:evidence(11,13),
  candidates:[{entityId:"ana",entityKind:"character",matchedForm:"Ana",matchType:"canonical-name",
   matchTypeVerification:"upstream-unverified",mentionEvidence:evidence(0,3),distanceInUtf16:8,
   grammaticalCompatibility:"not-assessed"}],
  candidateStatus:"single-candidate",resolutionStatus:"not-confirmed",reviewStatus:"candidate"};
 const report=understandMultilingualDocument(snapshot,{
  entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",
   annotationOrigin:"human-authored",evidence:evidence(0,3)}],
  pronounAntecedents:[reference]
 });
 assert.equal(report.dialogueSpeakers.candidateCount,1);
 assert.equal(report.dialogueSpeakers.candidates[0].speakerEntityId,"ana");
 assert.equal(report.dialogueReferenceContext.agreeingContextCount,1);
 assert.equal(report.dialogueReferenceContext.items[0].resolutionStatus,"not-confirmed");
});

test("keeps ambiguous character speaker proposals in the ambiguous count",()=>{
 const text="Ana dijo: “Hola”.";
 const report=understandMultilingualDocument(snap("es",text),{
  entityMentions:[{entityId:"ana-candidate",entityKind:"character",status:"ambiguous",
   annotationOrigin:"synthetic-test",
   evidence:{projectId:"p",documentId:"d",revision:7,start:0,end:3,excerpt:"Ana"}}]
 });
 assert.equal(report.dialogueSpeakers.ambiguousCount,1);
 assert.equal(report.dialogueSpeakers.candidates[0].status,"ambiguous");
 assert.equal(report.dialogueSpeakers.candidates[0].resolutionStatus,"not-confirmed");
});


test("preserves Folder 2 extractor provenance in event cooccurrence instead of mislabeling it human-authored",()=>{
 const text="Mara entered. Mara spoke.";
 const snapshot=snap("en",text);
 const mention=(start)=>({entityId:"mara",entityKind:"character",status:"supported",
  annotationOrigin:"upstream-extractor",
  evidence:{projectId:"p",documentId:"d",revision:7,start,end:start+4,excerpt:"Mara"}});
 const report=understandMultilingualDocument(snapshot,{entityMentions:[mention(0),mention(14)]});
 assert.equal(report.eventEntityLinks.links.length,2);
 assert.ok(report.eventEntityLinks.links.every(link=>link.annotationOrigin==="upstream-extractor"));
 assert.equal(report.eventContextGraph.upstreamEntityCooccurrenceCount,2);
 assert.equal(report.eventContextGraph.humanAuthoredEntityCooccurrenceCount,0);
 assert.equal(report.eventContextGraph.syntheticEntityCooccurrenceCount,0);
});
