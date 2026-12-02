import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCharacterKnowledgeEvolution } from "../dist/index.js";

const text="Ana descubre la clave. Ana recuerda la señal.";
const snapshot={projectId:"p",documentId:"d1",revision:1,language:"es",sourceFormat:"txt",text};
const snapshot2={...snapshot,documentId:"d2",revision:1,text:"Ana usa la clave."};
const ev=(s,excerpt,eventId,characterId="ana",start=s.text.indexOf(excerpt))=>({projectId:"p",documentId:s.documentId,revision:s.revision,start,end:start+excerpt.length,excerpt});
const work={version:"0.1.0",projectId:"p",characters:[
 {scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},
 {scopedCharacterId:"d2@1::ana",sourceCharacterId:"ana",documentId:"d2",revision:1}
]};
const continuity={version:"0.1.0",projectId:"p",groups:[{groupId:"g-ana",memberScopedCharacterIds:["d1@1::ana","d2@1::ana"],status:"reviewed-continuity"}]};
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

test("rechaza metadatos documentales que contradicen el ID acotado del personaje",()=>{const bad={...work,characters:[{...work.characters[0],documentId:"d2"},work.characters[1]]};assert.throws(()=>build({work:bad}),/identidad acotada/u);});
test("rechaza personajes duplicados en grupos de continuidad distintos",()=>{const bad={...continuity,groups:[{...continuity.groups[0],groupId:"g-one"},{...continuity.groups[0],groupId:"g-two"}]};assert.throws(()=>build({continuity:bad,bindings:[{scopedCharacterId:"d1@1::ana",continuityGroupId:"g-one"},{scopedCharacterId:"d2@1::ana",continuityGroupId:"g-one"}]}),/Miembro de continuidad duplicado/u);});
test("rechaza miembros de continuidad que no existen en el contexto de obra",()=>{const bad={...continuity,groups:[{...continuity.groups[0],memberScopedCharacterIds:["d1@1::ana","missing"]}]};assert.throws(()=>build({continuity:bad}),/Miembro de continuidad duplicado o ausente/u);});
test("rechaza versiones incompatibles de los informes de entrada",()=>{assert.throws(()=>build({work:{...work,version:"9.0.0"}}),/informes compatibles/u);});

test("rejects event ID collisions across knowledge and memory domains",()=>{const knowledgeEvents=[{eventId:"shared",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"shared",characterId:"ana",memoryId:"signal",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"formed",originKind:"personal-experience",evidence:ev(snapshot,"Ana recuerda la señal.")}];assert.throws(()=>build({knowledgeEvents,memoryEvents}),/eventId duplicado entre dominios/u);});
test("rejects a memory event that names itself as its source event",()=>{const memoryEvents=[{eventId:"remember",characterId:"ana",memoryId:"signal",sourceEventId:"remember",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];assert.throws(()=>build({memoryEvents}),/no puede referenciarse a sí mismo/u);});

test("rejects a source event that occurs after its memory in the same timeline",()=>{const knowledgeEvents=[{eventId:"origin",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:5,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"origin",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];assert.throws(()=>build({knowledgeEvents,memoryEvents}),/debe preceder temporalmente/u);});
test("accepts a prior source event and preserves unresolved external source IDs",()=>{const knowledgeEvents=[{eventId:"origin",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"origin",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];const resolved=build({knowledgeEvents,memoryEvents});assert.equal(resolved.tracks.find(t=>t.domain==="memory").entries[0].sourceEventId,"origin");const external=build({memoryEvents:[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"external-narrative-event",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}]});assert.equal(external.tracks.find(t=>t.domain==="memory").entries[0].sourceEventId,"external-narrative-event");});
