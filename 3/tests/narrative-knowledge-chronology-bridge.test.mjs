import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeKnowledgeChronologyBridge } from "../dist/index.js";
const chronology={version:"0.1.0",projectId:"p",eventIndex:[{eventId:"e1",documentId:"c1"},{eventId:"e2",documentId:"c2"}],edges:[{relationId:"r1",fromEventId:"e1",toEventId:"e2",fromDocumentId:"c1",toDocumentId:"c2",relation:"before",status:"candidate",scope:"cross-document",evidence:{projectId:"p",documentId:"c1",revision:1,start:0,end:1,excerpt:"x"}}],precedenceCycles:[]};
const entry=(entryId,documentId,sourceEventId)=>({entryId,domain:"knowledge",documentId,revision:1,sourceEventId,evidence:{projectId:"p",documentId,revision:1,start:0,end:1,excerpt:"x"}});
const evolution={version:"0.1.0",projectId:"p",tracks:[{domain:"knowledge",entries:[entry("k1","c1","e1"),entry("k2","c2","e2"),entry("k3","c1",undefined)]},{domain:"memory",entries:[entry("m1","c1","e1")]}]};
test("links entries through explicit event references",()=>{const r=buildNarrativeKnowledgeChronologyBridge({chronology,evolution});assert.equal(r.counts.linkedEntries,2);assert.equal(r.counts.unlinkedEntries,1);assert.deepEqual(r.links.find(x=>x.entryId==="k1").outgoingRelationIds,["r1"]);assert.deepEqual(r.unlinkedEntryIds,["k3"]);});
test("marks cycle relations for linked entries",()=>{const r=buildNarrativeKnowledgeChronologyBridge({chronology:{...chronology,precedenceCycles:[{eventIds:["e1","e2"],relationIds:["r1"]}]},evolution});assert.equal(r.counts.entriesInPrecedenceCycles,2);});
test("rejects project mismatch, missing event and cross-document link",()=>{assert.throws(()=>buildNarrativeKnowledgeChronologyBridge({chronology,evolution:{...evolution,projectId:"x"}}),/proyectos distintos/u);assert.throws(()=>buildNarrativeKnowledgeChronologyBridge({chronology,evolution:{...evolution,tracks:[{domain:"knowledge",entries:[entry("bad","c1","missing")]}]}}),/no existe/u);assert.throws(()=>buildNarrativeKnowledgeChronologyBridge({chronology,evolution:{...evolution,tracks:[{domain:"knowledge",entries:[entry("bad","c2","e1")]}]}}),/otro documento/u);});
test("excludes memory entries from knowledge links",()=>{const r=buildNarrativeKnowledgeChronologyBridge({chronology,evolution:{...evolution,tracks:[{domain:"memory",entries:[entry("m1","c1","e1")]}]}});assert.equal(r.counts.knowledgeEntries,0);assert.equal(r.links.length,0);});

test("rejects duplicate temporal relation IDs and dangling cycle relations",()=>{
 const duplicate={...chronology,edges:[...chronology.edges,{...chronology.edges[0],fromEventId:"e2",toEventId:"e1",fromDocumentId:"c2",toDocumentId:"c1"}]};
 assert.throws(()=>buildNarrativeKnowledgeChronologyBridge({chronology:duplicate,evolution}),/relationId vacío o duplicado/u);
 const dangling={...chronology,precedenceCycles:[{eventIds:["e1","e2"],relationIds:["missing-relation"]}]};
 assert.throws(()=>buildNarrativeKnowledgeChronologyBridge({chronology:dangling,evolution}),/relación inexistente/u);
});
test("sorts linked and unlinked entries by locale-independent ordinal IDs",()=>{
 const entries=[entry("ä","c1","e1"),entry("a","c1","e1"),entry("Z","c1","e1"),entry("unlinked-ä","c1",undefined),entry("unlinked-a","c1",undefined)];
 const r=buildNarrativeKnowledgeChronologyBridge({chronology,evolution:{...evolution,tracks:[{domain:"knowledge",entries}]}});
 assert.deepEqual(r.links.map(x=>x.entryId),["Z","a","ä"]);
 assert.deepEqual(r.unlinkedEntryIds,["unlinked-a","unlinked-ä"]);
});
