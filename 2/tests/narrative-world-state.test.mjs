import test from "node:test";import assert from "node:assert/strict";
import {NARRATIVE_SUPERVISION_CONTRACT_VERSION,buildNarrativeCharacterMemory,buildNarrativeWorldState} from "../dist/index.js";
const first="Mara escondió la llave bajo el puente antes del amanecer.";const second="Leo encontró la llave después de la tormenta y se la devolvió a Mara.";
const record={contractVersion:NARRATIVE_SUPERVISION_CONTRACT_VERSION,storyId:"world-state-story",language:"es",variantTag:"es-ES",split:"test",source:{kind:"original",sourceId:"original-world-state",licenseId:"PROJECT-ORIGINAL"},documents:[{documentId:"chapter-1",revision:1,text:first},{documentId:"chapter-2",revision:1,text:second}],questions:[{id:"q",task:"character-identity",question:"¿Quiénes aparecen?",answerability:"answerable",expectedAnswer:"Mara y Leo",evidence:[{documentId:"chapter-1",revision:1,start:0,end:4,excerpt:"Mara",interpretation:"explicit"}],rationale:"Fixture de prueba."}],review:{status:"human-verified",reviewerId:"fixture-reviewer",reviewedAt:"2026-12-18T00:00:00Z"}};
const mention=(id,doc,content,excerpt,char)=>({mentionId:id,documentId:doc,revision:1,start:content.indexOf(excerpt),end:content.indexOf(excerpt)+excerpt.length,excerpt,kind:"name",resolution:"supported",characterId:char,antecedentMentionId:null});
const memory=buildNarrativeCharacterMemory(record,[mention("mara","chapter-1",first,"Mara","mara"),mention("leo","chapter-2",second,"Leo","leo")]);
const relation=(id,excerpt)=>({relationId:id,subjectCharacterId:"leo",predicate:"devolvió llave a",objectCharacterId:"mara",status:"supported",documentId:"chapter-2",revision:1,start:second.indexOf(excerpt),end:second.indexOf(excerpt)+excerpt.length,excerpt});
const event=(id,sequenceIndex,excerpt,causedByEventIds=[])=>({eventId:id,sequenceIndex,description:"Evento "+id,participantCharacterIds:["mara","leo"],documentId:"chapter-2",revision:1,start:second.indexOf(excerpt),end:second.indexOf(excerpt)+excerpt.length,excerpt,causedByEventIds});
test("builds ordered event timeline and causal links with provenance",()=>{const state=buildNarrativeWorldState(record,memory,[relation("r1","devolvió")],[event("e2",2,"devolvió",["e1"]),event("e1",1,"encontró")]);assert.deepEqual(state.chronology.map(e=>e.eventId),["e1","e2"]);assert.deepEqual(state.causalEdges,[{causeEventId:"e1",effectEventId:"e2"}]);assert.equal(state.unresolvedRelationCount,0);});
test("rejects unknown participants, stale evidence and missing causal events",()=>{assert.throws(()=>buildNarrativeWorldState(record,memory,[{...relation("r","devolvió"),subjectCharacterId:"ghost"}],[]),/personaje desconocido/u);assert.throws(()=>buildNarrativeWorldState(record,memory,[],[{...event("e",0,"devolvió"),revision:2}]),/documento\/revisión\/offsets/u);assert.throws(()=>buildNarrativeWorldState(record,memory,[],[event("e",0,"devolvió",["missing"])]),/inexistente/u);});
test("rejects causal cycles",()=>{assert.throws(()=>buildNarrativeWorldState(record,memory,[],[event("e1",1,"encontró",["e2"]),event("e2",2,"devolvió",["e1"])]),/ciclo/u);});
test("rejects memory from another story",()=>{assert.throws(()=>buildNarrativeWorldState({...record,storyId:"other"},memory,[],[]),/otra historia/u);});

test("rejects a cause that is not earlier than its effect",()=>{assert.throws(()=>buildNarrativeWorldState(record,memory,[],[event("cause",3,"encontró"),event("effect",2,"devolvió",["cause"])]),/debe preceder al efecto/u);});

test("flags only explicit opposite-polarity claims with matching normalized relation keys",()=>{
 const positive={...relation("r-positive","devolvió"),predicate:"  Conoce   a ",subjectCharacterId:"mara",objectCharacterId:"leo",polarity:"positive"};
 const negative={...relation("r-negative","encontró"),predicate:"conoce a",subjectCharacterId:"mara",objectCharacterId:"leo",polarity:"negative",status:"candidate"};
 const unrelated={...relation("r-unrelated","devolvió"),predicate:"conoce a",subjectCharacterId:"leo",objectCharacterId:"mara",polarity:"negative"};
 const state=buildNarrativeWorldState(record,memory,[positive,negative,unrelated],[]);
 assert.equal(state.relationContradictions.length,1);
 assert.equal(state.relationContradictions[0].leftRelationId,"r-negative");
 assert.equal(state.relationContradictions[0].rightRelationId,"r-positive");
 assert.equal(state.relationContradictions[0].status,"candidate-contradiction-not-semantic-proof");
 assert.equal(state.relationContradictions[0].leftEvidence.excerpt,"encontró");
});
test("does not infer contradiction from missing polarity and rejects invalid polarity",()=>{
 const unpolarized={...relation("r-unpolarized","devolvió"),subjectCharacterId:"mara",objectCharacterId:"leo"};
 const state=buildNarrativeWorldState(record,memory,[unpolarized],[]);
 assert.equal(state.relationContradictions.length,0);
 assert.throws(()=>buildNarrativeWorldState(record,memory,[{...unpolarized,polarity:"maybe"}],[]),/Polaridad/u);
});
test("caps combinatorial contradiction pairs instead of unbounded expansion",()=>{
 const many=Array.from({length:448},(_,i)=>({...relation("p"+i,"devolvió"),subjectCharacterId:"mara",objectCharacterId:"leo",predicate:"misma relación",polarity:"positive"}));
 const negatives=Array.from({length:224},(_,i)=>({...relation("n"+i,"encontró"),subjectCharacterId:"mara",objectCharacterId:"leo",predicate:"misma relación",polarity:"negative"}));
 assert.throws(()=>buildNarrativeWorldState(record,memory,[...many,...negatives],[]),/100000 pares/u);
});
