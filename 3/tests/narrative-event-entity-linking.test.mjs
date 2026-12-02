import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals } from "../dist/narrative-signal-analysis.js";
import { linkNarrativeEventEntities } from "../dist/narrative-event-entity-linking.js";

const snapshot={projectId:"synthetic",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:"Mara abrió la puerta. Después, ella salió."};
const report=analyzeNarrativeSignals({requestId:"event-links",snapshot});
const mention=(entityId,start,end,status="supported")=>({entityId,entityKind:"character",status,evidence:{projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end,excerpt:snapshot.text.slice(start,end)}});

test("links supplied entity mentions to event sentences without assigning semantic roles",()=>{
 const result=linkNarrativeEventEntities({report,entityMentions:[mention("mara",0,4),mention("mara",29,33)]});
 assert.equal(result.linkedEventCount,2);
 assert.equal(result.links.length,2);
 assert.ok(result.links.every(x=>x.relation==="co-occurs-in-sentence" && x.semanticRole==="not-assessed"));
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
