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
test("accepts a prior source event and preserves unresolved external source IDs",()=>{const knowledgeEvents=[{eventId:"origin",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"origin",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];const resolved=build({knowledgeEvents,memoryEvents});assert.equal(resolved.tracks.find(t=>t.domain==="memory").entries[0].sourceEventId,"origin");assert.equal(resolved.tracks.find(t=>t.domain==="memory").entries[0].sourceEventResolution,"linked-supported");assert.equal(resolved.counts.sourceEventLinks,1);assert.equal(resolved.counts.linkedSourceEvents,1);const external=build({memoryEvents:[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"external-narrative-event",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}]});assert.equal(external.tracks.find(t=>t.domain==="memory").entries[0].sourceEventId,"external-narrative-event");assert.equal(external.tracks.find(t=>t.domain==="memory").entries[0].sourceEventResolution,"external-unresolved");assert.equal(external.counts.unresolvedSourceEvents,1);});

test("does not reject a memory based on an ambiguous later source event",()=>{const knowledgeEvents=[{eventId:"uncertain-origin",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:5,status:"ambiguous",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"uncertain-origin",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];const result=build({knowledgeEvents,memoryEvents});assert.equal(result.tracks.find(t=>t.domain==="memory").entries[0].sourceEventId,"uncertain-origin");assert.equal(result.tracks.find(t=>t.domain==="knowledge").entries[0].sourceStatus,"ambiguous");assert.equal(result.tracks.find(t=>t.domain==="memory").entries[0].sourceEventResolution,"linked-ambiguous");assert.equal(result.counts.ambiguousSourceEvents,1);});
test("does not reject an ambiguous memory based on a later supported source event",()=>{const knowledgeEvents=[{eventId:"origin",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:5,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"uncertain-recall",characterId:"ana",memoryId:"signal",sourceEventId:"origin",timelineId:"main",chronologyOrder:4,status:"ambiguous",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];const result=build({knowledgeEvents,memoryEvents});assert.equal(result.tracks.find(t=>t.domain==="memory").entries[0].sourceStatus,"ambiguous");});

test("separa recuerdos con el mismo memoryId cuando la identidad del grupo está en conflicto",()=>{const conflictingWork={...work,characters:[{scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::bea",sourceCharacterId:"bea",documentId:"d2",revision:1}]};const conflictingContinuity={version:"0.1.0",projectId:"p",groups:[{groupId:"g-conflict",memberScopedCharacterIds:["d1@1::ana","d2@1::bea"],status:"identity-conflict"}]};const memoryEvents=[{eventId:"ana-recall",characterId:"ana",memoryId:"shared-memory",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",evidence:ev(snapshot,"Ana recuerda la señal.")},{eventId:"bea-recall",characterId:"bea",memoryId:"shared-memory",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",evidence:ev(snapshot2,"Ana usa la clave.")}];const result=build({work:conflictingWork,continuity:conflictingContinuity,bindings:[{scopedCharacterId:"d1@1::ana",continuityGroupId:"g-conflict"},{scopedCharacterId:"d2@1::bea",continuityGroupId:"g-conflict"}],knowledgeEvents:[],memoryEvents});const tracks=result.tracks.filter(t=>t.domain==="memory");assert.equal(tracks.length,2);assert.deepEqual(tracks.map(t=>t.entries[0].sourceCharacterId).sort(),["ana","bea"]);assert.ok(tracks.every(t=>t.entries.length===1));});
test("separa conocimiento de personajes con identidad en conflicto aunque compartan knowledgeId y cronología",()=>{
 const conflictingWork={...work,characters:[
  {scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},
  {scopedCharacterId:"d2@1::bea",sourceCharacterId:"bea",documentId:"d2",revision:1}
 ]};
 const conflictingContinuity={version:"0.1.0",projectId:"p",groups:[
  {groupId:"g-conflict",memberScopedCharacterIds:["d1@1::ana","d2@1::bea"],status:"identity-conflict"}
 ]};
 const knowledgeEvents=[
  {eventId:"ana-learns",characterId:"ana",knowledgeId:"shared-fact",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},
  {eventId:"bea-learns",characterId:"bea",knowledgeId:"shared-fact",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot2,"Ana usa la clave.")}
 ];
 const result=build({
  work:conflictingWork,continuity:conflictingContinuity,
  bindings:[
   {scopedCharacterId:"d1@1::ana",continuityGroupId:"g-conflict"},
   {scopedCharacterId:"d2@1::bea",continuityGroupId:"g-conflict"}
  ],knowledgeEvents,memoryEvents:[]
 });
 const tracks=result.tracks.filter(t=>t.domain==="knowledge");
 assert.equal(tracks.length,2);
 assert.deepEqual(tracks.map(t=>t.entries[0].sourceCharacterId).sort(),["ana","bea"]);
 assert.ok(tracks.every(t=>t.entries.length===1));
});

test("mantiene la consolidación de recuerdos entre documentos con continuidad revisada",()=>{const result=build({knowledgeEvents:[],memoryEvents:[{eventId:"recall-one",characterId:"ana",memoryId:"same",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"formed",originKind:"personal-experience",evidence:ev(snapshot,"Ana recuerda la señal.")},{eventId:"recall-two",characterId:"ana",memoryId:"same",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",evidence:ev(snapshot2,"Ana usa la clave.")}]});const tracks=result.tracks.filter(t=>t.domain==="memory");assert.equal(tracks.length,1);assert.equal(tracks[0].entries.length,2);});

test("a memory reference to another character's event does not merge identities or imply shared experience",()=>{const twoCharacterWork={...work,characters:[{scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::bea",sourceCharacterId:"bea",documentId:"d2",revision:1}]};const twoGroups={version:"0.1.0",projectId:"p",groups:[{groupId:"g-ana",memberScopedCharacterIds:["d1@1::ana"],status:"unlinked"},{groupId:"g-bea",memberScopedCharacterIds:["d2@1::bea"],status:"unlinked"}]};const knowledgeEvents=[{eventId:"ana-event",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"bea-memory",characterId:"bea",memoryId:"bea-memory-id",sourceEventId:"ana-event",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"told-by-other",useMode:"mentioned",evidence:ev(snapshot2,"Ana usa la clave.")}];const result=build({work:twoCharacterWork,continuity:twoGroups,bindings:[{scopedCharacterId:"d1@1::ana",continuityGroupId:"g-ana"},{scopedCharacterId:"d2@1::bea",continuityGroupId:"g-bea"}],knowledgeEvents,memoryEvents});const knowledge=result.tracks.find(t=>t.domain==="knowledge");const memory=result.tracks.find(t=>t.domain==="memory");assert.equal(knowledge.entries[0].sourceCharacterId,"ana");assert.equal(memory.entries[0].sourceCharacterId,"bea");assert.equal(memory.entries[0].sourceEventId,"ana-event");assert.notEqual(knowledge.continuityGroupId,memory.continuityGroupId);assert.equal(result.counts.tracks,2);});

test("preserves declared teller and document source IDs separately from source event IDs",()=>{const memoryEvents=[{eventId:"told-memory",characterId:"ana",memoryId:"told",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"formed",originKind:"told-by-other",sourceId:"character:bea",evidence:ev(snapshot,"Ana recuerda la señal.")},{eventId:"document-memory",characterId:"ana",memoryId:"document",timelineId:"main",chronologyOrder:3,status:"supported",eventKind:"formed",originKind:"document",sourceId:"document:letter-7",evidence:ev(snapshot2,"Ana usa la clave.")}];const result=build({memoryEvents});const entries=result.tracks.filter(t=>t.domain==="memory").flatMap(t=>t.entries);assert.equal(entries.find(e=>e.itemId==="told").sourceId,"character:bea");assert.equal(entries.find(e=>e.itemId==="document").sourceId,"document:letter-7");assert.equal(entries.find(e=>e.itemId==="told").sourceEventId,undefined);});

test("carries indirect source chains into narrative evolution without treating relays as verified",()=>{const memoryEvents=[{eventId:"relay",characterId:"ana",memoryId:"relay-memory",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"formed",originKind:"told-by-other",sourceId:"character:bea",sourceChain:["character:bea","character:carlos","document:archive-3"],evidence:ev(snapshot,"Ana recuerda la señal.")}];const result=build({memoryEvents});const entry=result.tracks.find(t=>t.domain==="memory").entries[0];assert.deepEqual(entry.sourceChain,["character:bea","character:carlos","document:archive-3"]);assert.equal(entry.sourceId,"character:bea");});


test("carries source relation into narrative evolution without changing epistemic kind",()=>{const knowledgeEvents=[{eventId:"learn",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"rumor",sourceId:"speaker:bea",sourceRelation:"transmitted",evidence:ev(snapshot,"Ana descubre la clave.")},{eventId:"challenge",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"questioned",epistemicKind:"rumor",sourceId:"document:log",sourceRelation:"contradicted",evidence:ev(snapshot2,"Ana usa la clave.")}];const result=build({knowledgeEvents,memoryEvents:[]});const entries=result.tracks.find(t=>t.domain==="knowledge").entries;assert.deepEqual(entries.map(x=>x.sourceRelation),["transmitted","contradicted"]);assert.ok(entries.every(x=>x.epistemicOrOriginKind==="rumor"));});


test("rejects a source chain that does not begin at its declared immediate source",()=>{
 const memoryEvents=[{eventId:"bad-root",characterId:"ana",memoryId:"bad-root",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"formed",originKind:"told-by-other",sourceId:"character:bea",sourceRelation:"transmitted",sourceChain:["character:carlos","document:archive"],evidence:ev(snapshot,"Ana recuerda la señal.")}];
 assert.throws(()=>build({memoryEvents}),/comenzar en la fuente inmediata/u);
});

test("rejects cycles, duplicate sources and malformed source-chain IDs",()=>{
 const base={eventId:"bad-chain",characterId:"ana",memoryId:"bad-chain",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"formed",originKind:"told-by-other",sourceId:"character:bea",sourceRelation:"transmitted",evidence:ev(snapshot,"Ana recuerda la señal.")};
 assert.throws(()=>build({memoryEvents:[{...base,sourceChain:["character:bea","character:carlos","character:bea"]}]}),/ciclos ni fuentes repetidas/u);
 assert.throws(()=>build({memoryEvents:[{...base,sourceChain:["character:bea","character:bea"]}]}),/ciclos ni fuentes repetidas/u);
 assert.throws(()=>build({memoryEvents:[{...base,sourceChain:["character:bea",""]}]}),/ID canónico/u);
});


test("produce la misma secuencia de conocimiento al permutar eventos con IDs Unicode",()=>{
 const events=[
  {eventId:"event-a",characterId:"ana",knowledgeId:"item-a",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},
  {eventId:"event-Z",characterId:"ana",knowledgeId:"item-Z",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},
  {eventId:"event-ä",characterId:"ana",knowledgeId:"item-ä",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}
 ];
 const first=build({knowledgeEvents:events,memoryEvents:[]});
 const second=build({knowledgeEvents:[...events].reverse(),memoryEvents:[]});
 assert.deepEqual(first.tracks.map(x=>x.trackId),second.tracks.map(x=>x.trackId));
 assert.deepEqual(first.tracks.map(x=>x.entries.map(e=>e.entryId)),second.tracks.map(x=>x.entries.map(e=>e.entryId)));
});


test("produce la misma secuencia al permutar eventos con IDs Unicode",()=>{
 const events=[
  {eventId:"event-a",characterId:"ana",knowledgeId:"item-a",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},
  {eventId:"event-Z",characterId:"ana",knowledgeId:"item-Z",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")},
  {eventId:"event-ä",characterId:"ana",knowledgeId:"item-ä",timelineId:"main",chronologyOrder:4,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}
 ];
 const first=build({knowledgeEvents:events,memoryEvents:[]});
 const second=build({knowledgeEvents:[...events].reverse(),memoryEvents:[]});
 assert.deepEqual(first.tracks.map(x=>x.trackId),second.tracks.map(x=>x.trackId));
 assert.deepEqual(first.tracks.map(x=>x.entries.map(e=>e.entryId)),second.tracks.map(x=>x.entries.map(e=>e.entryId)));
});

test("accepts a source event in an earlier chapter even when its local chronology number is larger",()=>{
 const knowledgeEvents=[{eventId:"origin-earlier-chapter",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:9,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];
 const memoryEvents=[{eventId:"recall-later-chapter",characterId:"ana",memoryId:"signal",sourceEventId:"origin-earlier-chapter",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot2,"Ana usa la clave.")}];
 const report=build({knowledgeEvents,memoryEvents});
 assert.equal(report.tracks.find(track=>track.domain==="memory").entries[0].sourceEventId,"origin-earlier-chapter");
});

test("rejects a source event in a later chapter even when its local chronology number is smaller",()=>{
 const knowledgeEvents=[{eventId:"origin-later-chapter",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot2,"Ana usa la clave.")}];
 const memoryEvents=[{eventId:"recall-earlier-chapter",characterId:"ana",memoryId:"signal",sourceEventId:"origin-later-chapter",timelineId:"main",chronologyOrder:9,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];
 assert.throws(()=>build({knowledgeEvents,memoryEvents}),/orden documental y la cronología interna/u);
});

test("does not promote an ambiguous source event to a resolved supported memory origin",()=>{const knowledgeEvents=[{eventId:"ambiguous-origin",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"ambiguous",eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"ambiguous-origin",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot2,"Ana usa la clave.")}];const result=build({knowledgeEvents,memoryEvents});const entry=result.tracks.find(t=>t.domain==="memory").entries[0];assert.equal(entry.sourceEventResolution,"linked-ambiguous");assert.equal(entry.sourceEventId,"ambiguous-origin");});


test("counts distinct scoped characters rather than continuity groups",()=>{
 const conflictingWork={...work,characters:[
  {scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},
  {scopedCharacterId:"d2@1::bea",sourceCharacterId:"bea",documentId:"d2",revision:1}
 ]};
 const conflictingContinuity={version:"0.1.0",projectId:"p",groups:[
  {groupId:"g-conflict",memberScopedCharacterIds:["d1@1::ana","d2@1::bea"],status:"identity-conflict"}
 ]};
 const memoryEvents=[
  {eventId:"ana-memory",characterId:"ana",memoryId:"ana-memory",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"formed",originKind:"personal-experience",evidence:ev(snapshot,"Ana recuerda la señal.")},
  {eventId:"bea-memory",characterId:"bea",memoryId:"bea-memory",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"formed",originKind:"personal-experience",evidence:ev(snapshot2,"Ana usa la clave.")}
 ];
 const result=build({work:conflictingWork,continuity:conflictingContinuity,bindings:[
  {scopedCharacterId:"d1@1::ana",continuityGroupId:"g-conflict"},
  {scopedCharacterId:"d2@1::bea",continuityGroupId:"g-conflict"}
 ],knowledgeEvents:[],memoryEvents});
 assert.equal(result.counts.characters,2);
});


test("rejects linked source events from a different narrative timeline",()=>{
 for(const sourceStatus of ["supported","ambiguous"]){
  const knowledgeEvents=[{eventId:"origin",characterId:"ana",knowledgeId:"key",timelineId:"alternate",chronologyOrder:1,status:sourceStatus,eventKind:"acquired",epistemicKind:"fact",evidence:ev(snapshot,"Ana descubre la clave.")}];
  const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"origin",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];
  assert.throws(()=>build({knowledgeEvents,memoryEvents}),/misma línea temporal/u);
 }
});

test("keeps external source event IDs unresolved rather than assigning a timeline",()=>{
 const memoryEvents=[{eventId:"recall",characterId:"ana",memoryId:"signal",sourceEventId:"external-event",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(snapshot,"Ana recuerda la señal.")}];
 const result=build({knowledgeEvents:[],memoryEvents});
 assert.equal(result.tracks.find(t=>t.domain==="memory").entries[0].sourceEventResolution,"external-unresolved");
});
