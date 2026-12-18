import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { CharacterKnowledgeEventInput } from "./character-knowledge-audit.js";
import type { CharacterMemoryEventInput } from "./character-memory-audit.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_CHARACTER_KNOWLEDGE_EVOLUTION_VERSION = "0.1.0" as const;

function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export interface NarrativeKnowledgeEvolutionBinding {
  readonly scopedCharacterId: string;
  readonly continuityGroupId: string;
}
export interface NarrativeKnowledgeEvolutionDocumentOrder {
  readonly documentId: string;
  readonly revision: number;
  /** Orden editorial explícito; no se infiere del nombre, ID ni orden de entrada. */
  readonly documentOrder: number;
}
export interface NarrativeKnowledgeEvolutionEntry {
  readonly entryId: string;
  readonly domain: "knowledge" | "memory";
  readonly continuityGroupId: string;
  readonly sourceCharacterId: string;
  readonly scopedCharacterId: string;
  readonly itemId: string;
  readonly timelineId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly documentOrder: number;
  readonly chronologyOrder: number;
  readonly eventKind: string;
  readonly epistemicOrOriginKind: string;
  readonly useMode?: string;
  readonly sourceId?: string;
  readonly sourceRelation?: "transmitted" | "corroborated" | "contradicted" | "unknown";
  readonly sourceChain?: readonly string[];
  readonly sourceEventId?: string;
  /** Distingue un origen enlazado de una referencia externa aún no resuelta. */
  readonly sourceEventResolution?: "linked-supported" | "linked-ambiguous" | "external-unresolved";
  readonly evidence: TextEvidence;
  readonly sourceStatus: "supported" | "ambiguous";
  readonly sequenceStatus: "ordered" | "order-tie";
}
export interface NarrativeKnowledgeEvolutionTrack {
  readonly trackId: string;
  readonly continuityGroupId: string;
  readonly domain: "knowledge" | "memory";
  readonly itemId: string;
  readonly timelineId: string;
  readonly entries: readonly NarrativeKnowledgeEvolutionEntry[];
  readonly status: "ordered-observations" | "contains-ambiguity" | "contains-order-ties";
}
export interface NarrativeCharacterKnowledgeEvolutionReport {
  readonly version: typeof NARRATIVE_CHARACTER_KNOWLEDGE_EVOLUTION_VERSION;
  readonly projectId: string;
  readonly tracks: readonly NarrativeKnowledgeEvolutionTrack[];
  readonly counts: Readonly<{tracks:number; entries:number; knowledgeEntries:number; memoryEntries:number; ambiguousEntries:number; tiedEntries:number; characters:number; sourceEventLinks:number; linkedSourceEvents:number; ambiguousSourceEvents:number; unresolvedSourceEvents:number}>;
  readonly limitations: readonly string[];
}

function requireId(value: unknown, label: string): asserts value is string {
  if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256) throw new TypeError(label+" debe ser un ID canónico.");
}
function validateEvidence(e: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if(!e||e.projectId!==snapshot.projectId||e.documentId!==snapshot.documentId||e.revision!==snapshot.revision||
    !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||
    e.end>snapshot.text.length||snapshot.text.slice(e.start,e.end)!==e.excerpt) {
    throw new RangeError(label+" no coincide exactamente con el snapshot.");
  }
}
function compare(a:NarrativeKnowledgeEvolutionEntry,b:NarrativeKnowledgeEvolutionEntry):number {
  return a.documentOrder-b.documentOrder||a.chronologyOrder-b.chronologyOrder||
    compareOrdinal(a.documentId,b.documentId)||a.evidence.start-b.evidence.start||compareOrdinal(a.entryId,b.entryId);
}

/**
 * Consolida anotaciones explícitas de conocimiento y memoria a través de documentos.
 * Los órdenes interdocumentales y los enlaces de identidad deben ser declarados por
 * el proceso editorial; el módulo no interpreta texto ni infiere estados mentales.
 */
export function buildNarrativeCharacterKnowledgeEvolution(input:{
  readonly work:NarrativeWorkContextReport;
  readonly continuity:NarrativeIdentityContinuityReport;
  readonly snapshots:readonly DocumentSnapshot[];
  readonly documentOrders:readonly NarrativeKnowledgeEvolutionDocumentOrder[];
  readonly bindings:readonly NarrativeKnowledgeEvolutionBinding[];
  readonly knowledgeEvents:readonly CharacterKnowledgeEventInput[];
  readonly memoryEvents:readonly CharacterMemoryEventInput[];
}):NarrativeCharacterKnowledgeEvolutionReport {
  if(!input?.work||!input.continuity||input.work.version!=="0.1.0"||input.continuity.version!=="0.1.0"||input.work.projectId!==input.continuity.projectId||!Array.isArray(input.work.characters)||!Array.isArray(input.continuity.groups)) throw new RangeError("Se requieren informes compatibles de contexto y continuidad del mismo proyecto.");
  for(const key of ["snapshots","documentOrders","bindings","knowledgeEvents","memoryEvents"] as const) if(!Array.isArray(input[key])) throw new TypeError(key+" debe ser una lista.");
  const projectId=input.work.projectId;
  if(input.snapshots.length>10000||input.documentOrders.length>10000||input.bindings.length>100000||
    input.knowledgeEvents.length+input.memoryEvents.length>20000) throw new RangeError("Se superó el presupuesto de entrada.");
  const snapshots=new Map<string,DocumentSnapshot>();
  for(const s of input.snapshots){
    if(!s||s.projectId!==projectId||!Number.isSafeInteger(s.revision)||s.revision<0||typeof s.text!=="string") throw new RangeError("Snapshot inválido o de otro proyecto.");
    requireId(s.documentId,"documentId");
    if(snapshots.has(s.documentId)) throw new RangeError("Solo se admite una revisión por documento.");
    snapshots.set(s.documentId,s);
  }
  const orderByDocument=new Map<string,number>();
  for(const o of input.documentOrders){
    requireId(o.documentId,"documentOrder.documentId");
    if(!Number.isSafeInteger(o.revision)||o.revision<0||!Number.isSafeInteger(o.documentOrder)||o.documentOrder<0) throw new TypeError("Orden documental o revisión inválidos.");
    const s=snapshots.get(o.documentId);
    if(!s||s.revision!==o.revision||orderByDocument.has(o.documentId)) throw new RangeError("El orden documental debe cubrir documentos y revisiones exactos, sin duplicados.");
    orderByDocument.set(o.documentId,o.documentOrder);
  }
  if(orderByDocument.size!==snapshots.size||new Set(orderByDocument.values()).size!==orderByDocument.size) throw new RangeError("Cada documento necesita un orden editorial único.");
  const groupById=new Map(input.continuity.groups.map(g=>[g.groupId,g]));
  const characterById=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));
  if(groupById.size!==input.continuity.groups.length||characterById.size!==input.work.characters.length) throw new RangeError("El contexto contiene IDs duplicados.");
  const membershipByCharacter=new Map<string,string>();
  for(const group of input.continuity.groups){
    requireId(group.groupId,"groupId");
    if(!["reviewed-continuity","identity-conflict","unlinked"].includes(group.status)||!Array.isArray(group.memberScopedCharacterIds)||group.memberScopedCharacterIds.length===0) throw new TypeError("Grupo de continuidad inválido.");
    const localMembers=new Set<string>();
    for(const id of group.memberScopedCharacterIds){
      requireId(id,"memberScopedCharacterId");
      if(localMembers.has(id)||!characterById.has(id)||membershipByCharacter.has(id)) throw new RangeError("Miembro de continuidad duplicado o ausente del contexto de obra.");
      localMembers.add(id);membershipByCharacter.set(id,group.groupId);
    }
  }
  for(const character of input.work.characters){
    requireId(character.sourceCharacterId,"sourceCharacterId");requireId(character.documentId,"character.documentId");
    if(!Number.isSafeInteger(character.revision)||character.revision<0||character.scopedCharacterId!==character.documentId+"@"+character.revision+"::"+character.sourceCharacterId) throw new RangeError("La identidad acotada del personaje no coincide con sus metadatos documentales.");
  }
  const bindingByCharacter=new Map<string,string>();
  const boundGroups=new Map<string,Set<string>>();
  for(const b of input.bindings){
    requireId(b.scopedCharacterId,"scopedCharacterId");requireId(b.continuityGroupId,"continuityGroupId");
    if(bindingByCharacter.has(b.scopedCharacterId)) throw new RangeError("Binding de personaje duplicado.");
    const character=characterById.get(b.scopedCharacterId),group=groupById.get(b.continuityGroupId);
    if(!character||!group||membershipByCharacter.get(b.scopedCharacterId)!==b.continuityGroupId||!group.memberScopedCharacterIds.includes(b.scopedCharacterId)) throw new RangeError("Binding no respaldado por el contexto y la continuidad.");
    bindingByCharacter.set(b.scopedCharacterId,b.continuityGroupId);
    const set=boundGroups.get(b.continuityGroupId)??new Set<string>();set.add(b.scopedCharacterId);boundGroups.set(b.continuityGroupId,set);
  }
  for(const group of input.continuity.groups) if(group.status!=="identity-conflict"){
    for(const id of group.memberScopedCharacterIds) if(!bindingByCharacter.has(id)) throw new RangeError("Falta binding explícito para un personaje de continuidad no conflictiva.");
  }
  const entries:NarrativeKnowledgeEvolutionEntry[]=[];
  const seenEvents=new Set<string>();
  const add=(domain:"knowledge"|"memory",event:CharacterKnowledgeEventInput|CharacterMemoryEventInput,itemId:string,kind:string,epistemic:string,useMode?:string,sourceId?:string,sourceEventId?:string,sourceChain?:readonly string[],sourceRelation?:"transmitted"|"corroborated"|"contradicted"|"unknown")=>{
    requireId(event.eventId,"eventId");requireId(event.characterId,"characterId");requireId(itemId,"itemId");requireId(event.timelineId,"timelineId");
    if(seenEvents.has(event.eventId)) throw new RangeError("eventId duplicado entre dominios de conocimiento y memoria.");
    seenEvents.add(event.eventId);
    if(sourceEventId!==undefined&&sourceEventId===event.eventId) throw new RangeError("Un evento de memoria no puede referenciarse a sí mismo como origen.");
    if(!Number.isSafeInteger(event.chronologyOrder)||event.chronologyOrder<0||!["supported","ambiguous"].includes(event.status)) throw new TypeError("Orden o estado del evento inválido.");
    const e=event.evidence,s=snapshots.get(e?.documentId);
    if(!s) throw new RangeError("Evento de documento no inventariado.");
    validateEvidence(e,s,"Evidencia de evento");
    const scopedCharacterId=s.documentId+"@"+s.revision+"::"+event.characterId;
    const groupId=bindingByCharacter.get(scopedCharacterId);
    if(!groupId) throw new RangeError("Evento sin binding explícito a continuidad revisada.");
    if(sourceId!==undefined) requireId(sourceId,"sourceId");
    if(sourceRelation!==undefined&&!["transmitted","corroborated","contradicted","unknown"].includes(sourceRelation)) throw new TypeError("sourceRelation no admitida.");
    if(sourceRelation!==undefined&&sourceId===undefined) throw new TypeError("sourceId es obligatorio cuando se declara sourceRelation.");
    if(sourceChain!==undefined){
      if(sourceRelation!==undefined&&sourceRelation!=="transmitted") throw new RangeError("sourceChain solo puede acompañar a una relación transmitted.");
      if(!Array.isArray(sourceChain)||sourceChain.length===0||sourceChain.length>64) throw new RangeError("sourceChain debe ser una ruta no vacía de hasta 64 fuentes.");
      const seenSources=new Set<string>();
      for(const source of sourceChain){
        requireId(source,"sourceChain.sourceId");
        if(seenSources.has(source)) throw new RangeError("sourceChain no puede contener ciclos ni fuentes repetidas.");
        seenSources.add(source);
      }
      if(sourceId===undefined||sourceChain[0]!==sourceId) throw new RangeError("sourceChain debe comenzar en la fuente inmediata declarada en sourceId.");
    }
    if(sourceEventId!==undefined) requireId(sourceEventId,"sourceEventId");
    const sourceEvent=sourceEventId===undefined?undefined:sourceEventsById.get(sourceEventId);
    const sourceEventResolution=sourceEventId===undefined?undefined:sourceEvent===undefined?"external-unresolved":sourceEvent.status==="ambiguous"?"linked-ambiguous":"linked-supported";
    entries.push(Object.freeze({entryId:domain+":"+event.eventId,domain,continuityGroupId:groupId,sourceCharacterId:event.characterId,
      scopedCharacterId,itemId,timelineId:event.timelineId,documentId:s.documentId,revision:s.revision,
      documentOrder:orderByDocument.get(s.documentId)!,chronologyOrder:event.chronologyOrder,eventKind:kind,
      epistemicOrOriginKind:epistemic,...(useMode!==undefined?{useMode}:{}),...(sourceId!==undefined?{sourceId}:{}),...(sourceRelation!==undefined?{sourceRelation}:{}),...(sourceChain?{sourceChain:Object.freeze([...sourceChain])}:{}),...(sourceEventId!==undefined?{sourceEventId,sourceEventResolution:sourceEventResolution!}:{}),evidence:Object.freeze({...e}),sourceStatus:event.status,sequenceStatus:"ordered"}));
  };
  const sourceEventsById=new Map<string,CharacterKnowledgeEventInput|CharacterMemoryEventInput>();
  for(const event of [...input.knowledgeEvents,...input.memoryEvents]){
    if(sourceEventsById.has(event.eventId)) throw new RangeError("eventId duplicado entre dominios de conocimiento y memoria.");
    sourceEventsById.set(event.eventId,event);
  }
  for(const memory of input.memoryEvents){
    if(memory.sourceEventId===memory.eventId) throw new RangeError("Un evento de memoria no puede referenciarse a sí mismo como origen.");
    if(memory.sourceEventId===undefined) continue;
    const source=sourceEventsById.get(memory.sourceEventId);
    if(source&&source.timelineId!==memory.timelineId) throw new RangeError("El acontecimiento de origen y el recuerdo deben pertenecer a la misma línea temporal.");
    if(source&&source.status==="supported"&&memory.status==="supported"&&source.timelineId===memory.timelineId){
      const sourceDocumentOrder=orderByDocument.get(source.evidence.documentId);
      const memoryDocumentOrder=orderByDocument.get(memory.evidence.documentId);
      if(sourceDocumentOrder===undefined||memoryDocumentOrder===undefined) throw new RangeError("El origen o recuerdo apunta a un documento sin orden editorial.");
      const sourceIsNotEarlier=sourceDocumentOrder>memoryDocumentOrder||
        sourceDocumentOrder===memoryDocumentOrder&&source.chronologyOrder>=memory.chronologyOrder;
      if(sourceIsNotEarlier) throw new RangeError("El acontecimiento de origen debe preceder temporalmente al recuerdo según el orden documental y la cronología interna.");
    }
  }
  for(const e of input.knowledgeEvents) add("knowledge",e,e.knowledgeId,e.eventKind,e.epistemicKind,e.useMode,e.sourceId,undefined,e.sourceChain,e.sourceRelation);
  for(const e of input.memoryEvents) add("memory",e,e.memoryId,e.eventKind,e.originKind,e.useMode,e.sourceId,e.sourceEventId,e.sourceChain,e.sourceRelation);
  const sequenceGroups=new Map<string,NarrativeKnowledgeEvolutionEntry[]>();
  for(const e of entries){const identityGroup=groupById.get(e.continuityGroupId)!;const identityPartition=identityGroup.status==="identity-conflict"?e.scopedCharacterId:e.continuityGroupId;const key=JSON.stringify([e.continuityGroupId,identityPartition,e.domain,e.itemId,e.timelineId]);const list=sequenceGroups.get(key)??[];list.push(e);sequenceGroups.set(key,list);}
  const tracks:NarrativeKnowledgeEvolutionTrack[]=[];
  for(const [key,list] of sequenceGroups){
    list.sort(compare);
    const tied=new Set<string>();
    for(let i=1;i<list.length;i++){const a=list[i-1]!,b=list[i]!;if(a.documentOrder===b.documentOrder&&a.chronologyOrder===b.chronologyOrder){tied.add(a.entryId);tied.add(b.entryId);}}
    const finalized=list.map(e=>Object.freeze({...e,sequenceStatus:tied.has(e.entryId)?"order-tie" as const:"ordered" as const}));
    const first=list[0]!;
    const status=finalized.some(e=>e.sourceStatus==="ambiguous")?"contains-ambiguity":finalized.some(e=>e.sequenceStatus==="order-tie")?"contains-order-ties":"ordered-observations";
    tracks.push(Object.freeze({trackId:"knowledge-evolution:"+key,continuityGroupId:first.continuityGroupId,domain:first.domain,itemId:first.itemId,timelineId:first.timelineId,entries:Object.freeze(finalized),status}));
  }
  tracks.sort((a,b)=>compareOrdinal(a.trackId,b.trackId));
  const all=tracks.flatMap(t=>t.entries);
  return Object.freeze({version:NARRATIVE_CHARACTER_KNOWLEDGE_EVOLUTION_VERSION,projectId,tracks:Object.freeze(tracks),
    counts:Object.freeze({tracks:tracks.length,entries:all.length,knowledgeEntries:all.filter(e=>e.domain==="knowledge").length,memoryEntries:all.filter(e=>e.domain==="memory").length,
      ambiguousEntries:all.filter(e=>e.sourceStatus==="ambiguous").length,tiedEntries:all.filter(e=>e.sequenceStatus==="order-tie").length,
      characters:new Set(all.map(e=>e.scopedCharacterId)).size,sourceEventLinks:all.filter(e=>e.sourceEventId!==undefined).length,
      linkedSourceEvents:all.filter(e=>e.sourceEventResolution==="linked-supported").length,
      ambiguousSourceEvents:all.filter(e=>e.sourceEventResolution==="linked-ambiguous").length,
      unresolvedSourceEvents:all.filter(e=>e.sourceEventResolution==="external-unresolved").length}),
    limitations:Object.freeze(["Solo se integran eventos de conocimiento y memoria anotados explícitamente; no se extraen estados mentales del texto.",
      "Los bindings de personaje se aceptan únicamente cuando coinciden con grupos de continuidad ya revisados; los grupos con conflicto de identidad no admiten binding obligatorio.",
      "El orden entre documentos procede de documentOrders y el orden interno de chronologyOrder; ambos son datos editoriales, no inferencias del módulo.",
      "Un empate de orden se marca y no se desempata por offsets, IDs ni orden de entrada.",
      "Las etiquetas acquired/forgotten/formed/recalled y epistemic/origin describen anotaciones de origen, no hechos psicológicos verificados. En memoria, sourceId conserva la identidad declarada de la persona o documento que comunica la información; no demuestra que la fuente exista, sea fiable o haya sido consultada.",
      "sourceRelation se conserva por evento y distingue transmisión, corroboración y contradicción declaradas respecto al mismo itemId; no prueba verdad ni falsedad, y no se mezcla con epistemicKind u originKind.",
      "sourceChain se conserva en cada entrada como una ruta declarada desde la fuente inmediata hasta la fuente original conocida; la evolución no autentica ningún eslabón ni infiere que una fuente intermedia haya consultado la original.",
      "La ausencia de una anotación no demuestra desconocimiento, olvido o ausencia de memoria.",
      "Knowledge IDs y memory IDs deben ser reutilizados deliberadamente por quien anota; el módulo no equipara contenidos por similitud textual.",
      "La evidencia se valida contra el snapshot exacto; la autenticidad y calidad de anotaciones y decisiones humanas no se autentica aquí.",
      "Si sourceEventId resuelve dentro del lote y ambos registros están supported y comparten timelineId, se exige que el evento de origen tenga chronologyOrder anterior; si alguno es ambiguous, la referencia se conserva sin rechazo cronológico. Las referencias externas o de otras líneas temporales quedan sin cotejo cronológico.",
      "Este módulo no constituye validación humana ni comprensión lingüística completa en ninguno de los 30 idiomas."])});
}
