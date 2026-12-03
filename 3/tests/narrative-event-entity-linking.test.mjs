import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals } from "../dist/narrative-signal-analysis.js";
import { linkNarrativeEventEntities } from "../dist/narrative-event-entity-linking.js";

const snapshot={projectId:"synthetic",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:"Mara abrió la puerta. Después, ella salió."};
const report=analyzeNarrativeSignals({requestId:"event-links",snapshot});
const mention=(entityId,start,end,status="supported")=>({entityId,entityKind:"character",status,annotationOrigin:"synthetic-test",evidence:{projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end,excerpt:snapshot.text.slice(start,end)}});

test("links supplied entity mentions to event sentences without assigning semantic roles",()=>{
 const result=linkNarrativeEventEntities({report,entityMentions:[mention("mara",0,4),mention("mara",31,35)]});
 assert.equal(result.linkedEventCount,2);
 assert.equal(result.links.length,2);
 assert.ok(result.links.every(x=>x.relation==="co-occurs-in-sentence" && x.linkBasis==="same-sentence-cooccurrence" && x.semanticRole==="not-assessed"));
 assert.equal(result.links[0].status,"candidate");
});
test("preserves ambiguous upstream identity and rejects cross-document evidence",()=>{
 const ambiguous=linkNarrativeEventEntities({report,entityMentions:[mention("maybe-mara",0,4,"ambiguous")]});
 assert.equal(ambiguous.ambiguousLinkCount,1);
 assert.equal(ambiguous.links[0].status,"ambiguous");
 assert.throws(()=>linkNarrativeEventEntities({report,entityMentions:[{...mention("x",0,4),evidence:{...mention("x",0,4).evidence,documentId:"other"}}]}),/otro snapshot/u);
});
test("does not link mentions outside an event sentence",()=>{
 const result=linkNarrativeEventEntities({report,entityMentions:[mention("outside",0,4)]});
 assert.equal(result.links.length,1);
 assert.equal(result.unlinkedEventCount,1);
});

test("rejects mentions outside every sentence boundary even when document metadata matches",()=>{
 const whitespaceOffset=snapshot.text.indexOf(".")+1;
 assert.equal(snapshot.text[whitespaceOffset]," ");
 assert.throws(
  ()=>linkNarrativeEventEntities({report,entityMentions:[mention("forged-gap",whitespaceOffset,whitespaceOffset+1)]}),
  /no pertenece a una oración/u
 );
});
test("rejects altered mention excerpts before event linking",()=>{
 const altered={...mention("altered",0,4),evidence:{...mention("altered",0,4).evidence,excerpt:"Xara"}};
 assert.throws(
  ()=>linkNarrativeEventEntities({report,entityMentions:[altered]}),
  /no coincide con la oración/u
 );
});
test("rejects event evidence that does not exactly match its indexed source sentence",()=>{
 const forged={...report,eventCandidates:report.eventCandidates.map((event,index)=>index===0?{
  ...event,evidence:{...event.evidence,excerpt:"Xara abrió la puerta."}
 }:event)};
 assert.throws(
  ()=>linkNarrativeEventEntities({report:forged,entityMentions:[mention("mara",0,4)]}),
  /no coincide con su oración de origen/u
 );
});
test("rejects duplicate event identifiers before creating ambiguous links",()=>{
 const first=report.eventCandidates[0];
 const duplicated={...report,eventCandidates:[first,{...report.eventCandidates[1],id:first.id}]};
 assert.throws(
  ()=>linkNarrativeEventEntities({report:duplicated,entityMentions:[mention("mara",0,4)]}),
  /identificador duplicado/u
 );
});

test("keeps competing identities for the same textual mention ambiguous",()=>{
 const result=linkNarrativeEventEntities({report,entityMentions:[
  mention("mara",0,4),mention("other-character",0,4)
 ]});
 assert.equal(result.links.length,2);
 assert.ok(result.links.every(link=>link.status==="ambiguous"));
 assert.equal(result.ambiguousLinkCount,2);
});

test("rejects duplicate entity mention records and non-canonical identifiers",()=>{
 const repeated=mention("mara",0,4);
 assert.throws(()=>linkNarrativeEventEntities({report,entityMentions:[repeated,repeated]}),/mención de entidad idéntica/u);
 const padded=mention(" mara ",0,4);
 assert.throws(()=>linkNarrativeEventEntities({report,entityMentions:[padded]}),/identificador canónico/u);
});

test("rejects mention offsets that split a Unicode surrogate pair", () => {
 const unicodeSnapshot={...snapshot,documentId:"unicode",text:"😀 Mara abrió la puerta."};
 const unicodeReport=analyzeNarrativeSignals({requestId:"unicode-links",snapshot:unicodeSnapshot});
 const broken={entityId:"emoji",entityKind:"character",status:"supported",evidence:{
  projectId:unicodeSnapshot.projectId,documentId:unicodeSnapshot.documentId,
  revision:unicodeSnapshot.revision,start:0,end:1,excerpt:"\ud83d"
 }};
 assert.throws(
  ()=>linkNarrativeEventEntities({report:unicodeReport,entityMentions:[broken]}),
  /límites Unicode/u
 );
});

test("rejects evidence identifiers with surrounding whitespace", () => {
 const padded={...mention("mara",0,4),evidence:{...mention("mara",0,4).evidence,projectId:" synthetic "}};
 assert.throws(
  ()=>linkNarrativeEventEntities({report,entityMentions:[padded]}),
  /mal formada/u
 );
});

test("preserves cross-mention entity-kind conflicts and downgrades every affected link to ambiguous", () => {
 const result=linkNarrativeEventEntities({report,entityMentions:[
  mention("mara",0,4,"supported"),
  {...mention("mara",31,35,"supported"),entityKind:"object"}
 ]});
 assert.deepEqual(result.identityKindConflictEntityIds,["mara"]);
 assert.equal(result.links.length,2);
 assert.ok(result.links.every(link=>link.status==="ambiguous"));
 assert.equal(result.ambiguousLinkCount,2);
});

test("keeps partially overlapping competing entity spans ambiguous", () => {
 const result=linkNarrativeEventEntities({report,entityMentions:[
  mention("mara",0,4,"supported"),
  mention("other-entity",1,4,"supported")
 ]});
 assert.equal(result.links.length,2);
 assert.ok(result.links.every(link=>link.status==="ambiguous"));
 assert.equal(result.overlappingIdentityConflictCount,2);
 assert.equal(result.ambiguousLinkCount,2);
});

test("rejects a report that mixes revisions even when each event matches its own sentence", () => {
 const mixed={
  ...report,
  sentences:report.sentences.map(sentence=>sentence.index===1?{
   ...sentence,evidence:{...sentence.evidence,revision:2}
  }:sentence),
  eventCandidates:report.eventCandidates.map(event=>event.sentenceIndex===1?{
   ...event,evidence:{...event.evidence,revision:2}
  }:event)
 };
 assert.throws(
  ()=>linkNarrativeEventEntities({report:mixed,entityMentions:[]}),
  /mezcla oraciones de snapshots/u
 );
});


test("exposes the exact basis and version of every event-entity link", () => {
 const result=linkNarrativeEventEntities({report,entityMentions:[mention("mara",0,4)]});
 assert.equal(result.links[0].linkBasis,"same-sentence-cooccurrence");
 assert.equal(result.version,"0.3.0");
 assert.ok(result.limitations.some(item=>item.includes("linkBasis identifica la única base")));
});

test("preserves mention provenance on each event-entity link",()=>{const human=mention("mara",0,4);human.annotationOrigin="human-authored";const result=linkNarrativeEventEntities({report,entityMentions:[human]});assert.equal(result.links[0].annotationOrigin,"human-authored");const synthetic=linkNarrativeEventEntities({report,entityMentions:[mention("synthetic",0,4)]});assert.equal(synthetic.links[0].annotationOrigin,"synthetic-test");});
test("rejects a mention without explicit provenance",()=>{const m=mention("missing-origin",0,4);delete m.annotationOrigin;assert.throws(()=>linkNarrativeEventEntities({report,entityMentions:[m]}),/mal formada/u);});

test("indexes mentions by their source sentence before joining event candidates",()=>{
 const firstSentence=report.sentences[0];
 const firstEvent=report.eventCandidates[0];
 const manyEvents=Array.from({length:250},(_,index)=>({...firstEvent,id:"same-sentence-event-"+index}));
 const indexedReport={...report,eventCandidates:manyEvents};
 const secondSentenceMention=mention("second-sentence-only",31,35);
 const result=linkNarrativeEventEntities({report:indexedReport,entityMentions:[secondSentenceMention]});
 assert.equal(result.links.length,0);
 assert.equal(result.linkedEventCount,0);
 assert.equal(result.unlinkedEventCount,250);
 assert.ok(firstSentence.index!==report.sentences[1].index);
});

test("marks every identity participating in nested and chained overlapping spans", () => {
 const result=linkNarrativeEventEntities({report,entityMentions:[
  mention("same-character",0,4),
  mention("same-character",1,3),
  mention("competing-character",2,5)
 ]});
 assert.equal(result.links.length,3);
 assert.ok(result.links.every(link=>link.status==="ambiguous"));
 assert.equal(result.overlappingIdentityConflictCount,3);
});

test("marks all mentions in a chained overlap even when the endpoints do not overlap", () => {
 // A [0,10] and C [11,20] are adjacent; B [5,14] overlaps both.
 // The middle interval must remain active after its first conflict so C is marked too.
 const result=linkNarrativeEventEntities({report,entityMentions:[
  mention("entity-a",0,10),
  mention("entity-b",5,14),
  mention("entity-c",11,20)
 ]});
 assert.equal(result.links.length,3);
 assert.ok(result.links.every(link=>link.status==="ambiguous"));
 assert.equal(result.overlappingIdentityConflictCount,3);
});

test("treats adjacent half-open mention spans as non-overlapping", () => {
 const result=linkNarrativeEventEntities({report,entityMentions:[
  mention("first-entity",0,4),
  mention("second-entity",4,10)
 ]});
 assert.equal(result.links.length,2);
 assert.ok(result.links.every(link=>link.status==="candidate"));
 assert.equal(result.overlappingIdentityConflictCount,0);
});
