import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeCharacterKnowledgeLedger } from "../dist/index.js";

function record(overrides={}) {
  return {
    id:"k-1",workId:"story-1",characterId:"mara",propositionId:"door-open",
    proposition:"La puerta está abierta.",stance:"knows",
    acquiredAtSequenceIndex:2,evidenceSequenceIndex:1,evidenceId:"span-17",
    channel:"witnessed",confidence:0.95,
    ...overrides
  };
}

test("knowledge is unavailable before the character acquires its supporting evidence",()=>{
  const ledger=new NarrativeCharacterKnowledgeLedger([record()]);
  assert.equal(ledger.knowledgeAt("story-1","mara",0).length,0);
  assert.equal(ledger.knowledgeAt("story-1","mara",1).length,0);
  assert.equal(ledger.knowledgeAt("story-1","mara",2).length,1);
  assert.equal(ledger.knowledgeAt("story-1","mara",99).length,1);
});

test("rejects future evidence and requires a source character for reported knowledge",()=>{
  assert.throws(()=>new NarrativeCharacterKnowledgeLedger([
    record({evidenceSequenceIndex:3,acquiredAtSequenceIndex:2})
  ]),/Fuga temporal/u);
  assert.throws(()=>new NarrativeCharacterKnowledgeLedger([
    record({channel:"told",sourceCharacterId:undefined})
  ]),/sourceCharacterId/u);
  assert.doesNotThrow(()=>new NarrativeCharacterKnowledgeLedger([
    record({channel:"told",sourceCharacterId:"ana"})
  ]));
});

test("preserves changing beliefs and reports unresolved opposition without overwriting history",()=>{
  const ledger=new NarrativeCharacterKnowledgeLedger([
    record({id:"belief-1",stance:"believes",acquiredAtSequenceIndex:2}),
    record({id:"belief-2",stance:"rejects",acquiredAtSequenceIndex:5,evidenceSequenceIndex:4,
      evidenceId:"span-42",channel:"read",confidence:0.8})
  ]);
  assert.equal(ledger.knowledgeAt("story-1","mara",3).length,1);
  assert.equal(ledger.knowledgeAt("story-1","mara",5).length,2);
  const earlyConflicts=ledger.conflictsAt("story-1",3);
  const laterConflicts=ledger.conflictsAt("story-1",5);
  assert.equal(earlyConflicts.length,0);
  assert.equal(laterConflicts.length,1);
  assert.equal(laterConflicts[0].status,"unresolved-opposing-attributions");
  assert.equal(laterConflicts[0].earlier.id,"belief-1");
  assert.equal(laterConflicts[0].later.id,"belief-2");
  assert.equal(ledger.all().length,2,"a later correction must not erase the earlier belief");
});

test("does not mistake different characters' perspectives for one character contradiction",()=>{
  const ledger=new NarrativeCharacterKnowledgeLedger([
    record({id:"mara-knows",characterId:"mara",stance:"knows"}),
    record({id:"ana-rejects",characterId:"ana",stance:"rejects"})
  ]);
  assert.equal(ledger.conflictsAt("story-1",2).length,0);
});

test("is append-only, immutable, and rejects duplicate or semantically reused identifiers",()=>{
  const original=new NarrativeCharacterKnowledgeLedger([record()]);
  const extended=original.append(record({id:"k-2",acquiredAtSequenceIndex:3,evidenceSequenceIndex:3,
    evidenceId:"span-18",channel:"inferred"}));
  assert.equal(original.size,1);
  assert.equal(extended.size,2);
  assert.ok(Object.isFrozen(extended.all()));
  assert.ok(Object.isFrozen(extended.all()[0]));
  assert.throws(()=>original.append(record()),/duplicado/u);
  assert.throws(()=>new NarrativeCharacterKnowledgeLedger([
    record(),record({id:"k-2",proposition:"La puerta está cerrada."})
  ]),/propositionId/u);
});

test("validates confidence and narrative positions",()=>{
  assert.throws(()=>new NarrativeCharacterKnowledgeLedger([record({confidence:1.1})]),/confianza/u);
  assert.throws(()=>new NarrativeCharacterKnowledgeLedger([record({acquiredAtSequenceIndex:-1})]),/índice narrativo/u);
  assert.throws(()=>new NarrativeCharacterKnowledgeLedger([record({propositionId:" bad"})]),/propositionId/u);
});
