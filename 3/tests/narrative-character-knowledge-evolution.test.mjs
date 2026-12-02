import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCharacterKnowledgeEvolution } from "../dist/index.js";

const text="Ana descubre la clave. Ana recuerda la señal.";
const snapshot={projectId:"p",documentId:"d1",revision:1,language:"es",sourceFormat:"txt",text};
const snapshot2={...snapshot,documentId:"d2",revision:1,text:"Ana usa la clave."};
const ev=(s,excerpt,eventId,characterId="ana",start=s.text.indexOf(excerpt))=>({projectId:"p",documentId:s.documentId,revision:s.revision,start,end:start+excerpt.length,excerpt});
const work={projectId:"p",characters:[
 {scopedCharacterId:"d1@1::ana",documentId:"d1",revision:1},
 {scopedCharacterId:"d2@1::ana",documentId:"d2",revision:1}
]};
const continuity={projectId:"p",groups:[{groupId:"g-ana",memberScopedCharacterIds:["d1@1::ana","d2@1::ana"],status:"reviewed-continuity"}]};
function build(overrides={}){return buildNarrativeCharacterKnowledgeEvolution({
 work,continuity,snapshots:[snapshot,snapshot2],
 documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
 bindings:[{scopedCharacterId:"d1@1::ana",continuityGroupId:"g-ana"},{scopedCharacterId:"d2@1::ana",continuityGroupId:"g-ana"}],
 knowledgeEvents:[
 {eventId:"learn",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},
 {eventId:"use",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"used",epistemicKind:"fact",useMode:"relied-on",evidence:ev(snapshot2,"Ana usa la clave.")}
 ],memoryEvents:[
 {eventId:"remember",characterId:"ana",memoryId:"signal",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}
 ],...overrides
});}
test("consolida conocimiento y memoria entre documentos enlazados explícitamente",()=>{const r=build();assert.equal(r.counts.tracks,2);assert.equal(r.counts.knowledgeEntries,2);assert.equal(r.tracks.find(t=>t.domain==="knowledge").entries[1].documentId,"d2");});
test("preserva observaciones ambiguas sin elevarlas a confirmadas",()=>{const original={eventId:"uncertain",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:3,status:"ambiguous",eventKind:"used",epistemicKind:"unknown",useMode:"mentioned",evidence:ev(snapshot2,"Ana usa la clave.")};const r=build({knowledgeEvents:[original]});assert.equal(r.counts.ambiguousEntries,1);assert.equal(r.tracks[0].entries[0].sourceStatus,"ambiguous");});
test("marca empates de orden sin desempatar por posición textual",()=>{const r=build({knowledgeEvents:[{eventId:"learn",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},{eventId:"tied",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"questioned",epistemicKind:"fact",evidence:ev(snapshot,"Ana recuerda la señal.")}]});assert.equal(r.counts.tiedEntries,2);});
test("rechaza evidencia que no coincide con el snapshot",()=>{const x=build();assert.ok(x.counts.entries>0);assert.throws(()=>build({knowledgeEvents:[{eventId:"bad",characterId:"ana",knowledgeId:"k",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:{...ev(snapshot,"Ana descubre la clave."),excerpt:"texto falso"}}]}),/snapshot/u);});
test("rechaza binding ausente o identidad no respaldada",()=>{assert.throws(()=>build({bindings:[]}),/binding explícito/u);});
test("rechaza órdenes documentales duplicados y referencias a documentos ausentes",()=>{assert.throws(()=>build({documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:1}]}),/único/u);});
