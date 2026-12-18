import test from "node:test";
import assert from "node:assert/strict";
import {NARRATIVE_SUPERVISION_CONTRACT_VERSION,buildNarrativeCharacterMemory} from "../dist/index.js";
const a="Mara escondió la llave bajo el puente antes del amanecer.";
const b="Cuando volvió la tormenta, Leo encontró la llave donde Mara la había dejado.";
const record={contractVersion:NARRATIVE_SUPERVISION_CONTRACT_VERSION,storyId:"character-memory-story-001",language:"es",variantTag:"es-ES",split:"test",
 source:{kind:"original",sourceId:"owned-story-001",licenseId:"PROJECT-ORIGINAL"},
 documents:[{documentId:"chapter-1",revision:1,text:a},{documentId:"chapter-2",revision:3,text:b}],
 questions:[{id:"q1",task:"character-identity",question:"¿Quién escondió la llave?",answerability:"answerable",expectedAnswer:"Mara",
 evidence:[{documentId:"chapter-1",revision:1,start:a.indexOf("Mara"),end:a.indexOf("Mara")+4,excerpt:"Mara",interpretation:"explicit"}],rationale:"El nombre aparece explícitamente."}],
 review:{status:"human-verified",reviewerId:"reviewer-01",reviewedAt:"2026-12-17T12:00:00Z"}};
const m=(text,documentId,revision,mentionId,excerpt,kind,resolution,characterId,antecedentMentionId=null)=>({mentionId,documentId,revision,
 start:text.lastIndexOf(excerpt),end:text.lastIndexOf(excerpt)+excerpt.length,excerpt,kind,resolution,characterId,antecedentMentionId});
test("builds cross-chapter character memory and preserves unresolved mentions",()=>{
 const memory=buildNarrativeCharacterMemory(record,[
  m(a,"chapter-1",1,"mara-1","Mara","name","supported","mara"),
  m(b,"chapter-2",3,"mara-2","Mara","name","candidate","mara","mara-1"),
  m(b,"chapter-2",3,"pronoun-1","la","pronoun","candidate","mara","mara-2"),
  m(b,"chapter-2",3,"leo-1","Leo","name","supported","leo"),
  m(b,"chapter-2",3,"ambiguous-1","la","pronoun","ambiguous",null,"mara-2")
 ]);
 assert.equal(memory.mentionCount,5); assert.equal(memory.resolvedCharacterCount,2);
 assert.equal(memory.unresolvedMentionCount,1); assert.deepEqual(memory.characters[0].documentIds,["chapter-1","chapter-2"]);
 assert.equal(memory.characters[0].supportedMentionCount,1); assert.equal(memory.characters[0].candidateMentionCount,2);
 assert.equal(memory.unresolvedMentions[0].mentionId,"ambiguous-1");
});
test("rejects stale revisions, wrong offsets and duplicate mention IDs",()=>{
 const valid=m(a,"chapter-1",1,"mara-1","Mara","name","supported","mara");
 assert.throws(()=>buildNarrativeCharacterMemory(record,[{...valid,revision:2}]),/revisión/u);
 assert.throws(()=>buildNarrativeCharacterMemory(record,[{...valid,excerpt:"Leo"}]),/extracto exactos/u);
 assert.throws(()=>buildNarrativeCharacterMemory(record,[valid,valid]),/duplicado/u);
});
test("requires antecedents to precede mentions and rejects conflicting identity links",()=>{
 const pronoun=m(b,"chapter-2",3,"pronoun-1","la","pronoun","candidate","mara","missing");
 assert.throws(()=>buildNarrativeCharacterMemory(record,[pronoun]),/debe existir y preceder/u);
 const name=m(a,"chapter-1",1,"name-1","Mara","name","supported","mara");
 const conflict=m(b,"chapter-2",3,"pronoun-2","la","pronoun","candidate","leo","name-1");
 assert.throws(()=>buildNarrativeCharacterMemory(record,[name,conflict]),/otro characterId/u);
});
test("does not force ambiguous mentions into character identities",()=>{
 const ambiguous=m(b,"chapter-2",3,"ambiguous","la","pronoun","ambiguous",null);
 const memory=buildNarrativeCharacterMemory(record,[ambiguous]);
 assert.equal(memory.characters.length,0); assert.equal(memory.unresolvedMentions.length,1);
 assert.equal(memory.unresolvedMentions[0].characterId,null);
});

test("orders mentions by document offsets rather than caller array order",()=>{
 const later=m(a,"chapter-1",1,"later","la","pronoun","candidate","mara","earlier");
 const earlier=m(a,"chapter-1",1,"earlier","Mara","name","supported","mara");
 const memory=buildNarrativeCharacterMemory(record,[later,earlier]);
 assert.deepEqual(memory.characters[0].mentions.map(item=>item.mentionId),["earlier","later"]);
 const badAntecedent={...later,antecedentMentionId:"future"};
 const future=m(a,"chapter-1",1,"future","amanecer","name","supported","mara");
 assert.throws(()=>buildNarrativeCharacterMemory(record,[badAntecedent,future]),/debe existir y preceder/u);
});
