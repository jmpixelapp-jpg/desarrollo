import type { NarrativeEventCharacterStateBridgeReport, CharacterStateFacet } from "./narrative-event-character-state-bridge.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}

export const NARRATIVE_CROSS_DOCUMENT_CHARACTER_EVOLUTION_VERSION = "0.1.0" as const;
export interface CharacterEvolutionDocumentOrder { readonly documentId:string; readonly revision:number; readonly documentOrder:number; }
export interface CrossDocumentCharacterFacet {
 readonly eventId:string; readonly documentId:string; readonly revision:number; readonly documentOrder:number;
 readonly kind:CharacterStateFacet["kind"]; readonly itemIds:readonly string[]; readonly sourceCharacterIds:readonly string[]; readonly timelineId?:string;
 readonly classification:string; readonly status:"supported"|"ambiguous"|"review-required"; readonly evidence:CharacterStateFacet["evidence"];
}
export interface CrossDocumentCharacterEvolutionGroup {
 readonly continuityGroupId:string; readonly memberScopedCharacterIds:readonly string[];
 readonly documentCount:number; readonly documents:readonly {readonly documentId:string;readonly revision:number;readonly documentOrder:number;readonly facets:readonly CrossDocumentCharacterFacet[]}[];
 readonly facetCount:number; readonly ambiguousFacetCount:number; readonly reviewRequiredFacetCount:number;
}
export interface NarrativeCrossDocumentCharacterEvolutionReport {
 readonly version:typeof NARRATIVE_CROSS_DOCUMENT_CHARACTER_EVOLUTION_VERSION; readonly projectId:string;
 readonly groups:readonly CrossDocumentCharacterEvolutionGroup[];
 readonly counts:Readonly<{reviewedGroups:number;groupsWithMultipleDocuments:number;documents:number;facets:number;ambiguousFacets:number;reviewRequiredFacets:number;unlinkedOrConflictedGroups:number;unmatchedFacets:number}>;
 readonly limitations:readonly string[];
}
/**
 * Distribuye facetas de estado ya anotadas entre grupos de identidad revisados.
 * El orden documental debe ser aportado explícitamente; no se infiere cronología
 * intradocumental ni se deduce evolución psicológica.
 */
export function buildNarrativeCrossDocumentCharacterEvolution(input:{
 readonly work:NarrativeWorkContextReport; readonly continuity:NarrativeIdentityContinuityReport;
 readonly eventState:NarrativeEventCharacterStateBridgeReport; readonly documentOrders:readonly CharacterEvolutionDocumentOrder[];
}):NarrativeCrossDocumentCharacterEvolutionReport {
 if(!input) throw new TypeError("input es obligatorio.");
 const {work,continuity,eventState,documentOrders}=input;
 if(!work||!continuity||!eventState||work.version!=="0.1.0"||continuity.version!=="0.1.0"||!["0.1.0","0.2.0"].includes(eventState.version as string)||
   work.projectId!==continuity.projectId||work.projectId!==eventState.projectId||!Array.isArray(work.documents)||!Array.isArray(work.characters)||!Array.isArray(continuity.groups)||!Array.isArray(documentOrders)||!Array.isArray(eventState.events))
   throw new TypeError("Se requieren informes compatibles del mismo proyecto y órdenes documentales explícitos.");
 const docs=new Map(work.documents.map(d=>[d.documentId,d]));
 if(docs.size!==work.documents.length) throw new RangeError("documentId duplicado en el contexto de obra.");
 const order=new Map<string,number>();
 for(const item of documentOrders){
  const doc=docs.get(item.documentId);
  if(!doc||doc.revision!==item.revision||!Number.isSafeInteger(item.documentOrder)||item.documentOrder<0||order.has(item.documentId))
   throw new RangeError("Cada orden debe corresponder a un documento y revisión exactos, sin duplicados.");
  order.set(item.documentId,item.documentOrder);
 }
 if(order.size!==docs.size||new Set(order.values()).size!==order.size) throw new RangeError("Se requiere un orden editorial único para cada documento.");
 if(!Array.isArray(continuity.groups)||!Array.isArray(work.characters)) throw new TypeError("La continuidad y el contexto de personajes deben contener colecciones válidas.");
 if(work.characters.some(character=>!character||typeof character.scopedCharacterId!=="string"||!character.scopedCharacterId.trim()||character.scopedCharacterId!==character.scopedCharacterId.trim()||
   typeof character.sourceCharacterId!=="string"||!character.sourceCharacterId.trim()||character.sourceCharacterId!==character.sourceCharacterId.trim()||
   !docs.has(character.documentId)||docs.get(character.documentId)!.revision!==character.revision||
   character.scopedCharacterId!==character.documentId+"@"+character.revision+"::"+character.sourceCharacterId))
  throw new RangeError("El inventario de personajes contiene IDs inválidos o no coincide con las revisiones documentales.");
 const sourceCharacterIds=new Set(work.characters.map(character=>character.scopedCharacterId));
 if(sourceCharacterIds.size!==work.characters.length)throw new RangeError("El inventario de personajes contiene IDs duplicados.");
 if(continuity.groups.some(group=>!group||typeof group.groupId!=="string"))throw new TypeError("El informe de continuidad contiene un grupo inválido.");
 const groups=new Map(continuity.groups.map(g=>[g.groupId,g]));
 if(groups.size!==continuity.groups.length) throw new RangeError("groupId duplicado.");
 const scopedToGroup=new Map<string,string>();
 for(const group of continuity.groups){
  if(!group||typeof group.groupId!=="string"||!group.groupId.trim()||group.groupId!==group.groupId.trim()||
    !Array.isArray(group.memberScopedCharacterIds)||!group.memberScopedCharacterIds.length||
    !["reviewed-continuity","identity-conflict","unlinked"].includes(group.status)||
    new Set(group.memberScopedCharacterIds).size!==group.memberScopedCharacterIds.length||
    group.memberScopedCharacterIds.some((id:string)=>typeof id!=="string"||!id.trim()||id!==id.trim()||!sourceCharacterIds.has(id))||
    (group.status==="reviewed-continuity"&&group.memberScopedCharacterIds.length<2)||
    (group.status==="unlinked"&&group.memberScopedCharacterIds.length!==1))
   throw new RangeError("El grupo de continuidad contiene miembros ausentes, estado inválido o cardinalidad incompatible.");
  for(const scoped of group.memberScopedCharacterIds){
   if(scopedToGroup.has(scoped)) throw new RangeError("Un personaje pertenece a más de un grupo de continuidad.");
   scopedToGroup.set(scoped,group.groupId);
  }
 }
 if(scopedToGroup.size!==sourceCharacterIds.size||[...sourceCharacterIds].some(id=>!scopedToGroup.has(id)))
  throw new RangeError("Los grupos de continuidad no particionan exactamente el inventario de personajes.");
 const eligible=[...groups.values()].filter(g=>g.status==="reviewed-continuity");
 const eligibleGroupIds=new Set(eligible.map(g=>g.groupId));
 const byGroup=new Map<string,Map<string,CrossDocumentCharacterFacet[]>>();
 const seenEvents=new Set<string>(); let unmatchedFacets=0;
 for(const event of eventState.events){
  if(!event||typeof event.eventId!=="string"||!event.eventId.trim()||event.eventId!==event.eventId.trim()||event.eventId.length>256||seenEvents.has(event.eventId)||
    !Array.isArray(event.facets)||!event.evidence) throw new RangeError("eventId, evidencia o colección de facetas inválidos o duplicados.");
  seenEvents.add(event.eventId);
  const doc=docs.get(event.evidence.documentId);
  if(!doc||doc.revision!==event.evidence.revision||event.evidence.projectId!==work.projectId||
    !Number.isSafeInteger(event.evidence.start)||!Number.isSafeInteger(event.evidence.end)||event.evidence.start<0||
    event.evidence.end<=event.evidence.start||event.evidence.excerpt.length!==event.evidence.end-event.evidence.start)
   throw new RangeError("La evidencia del evento no coincide con el inventario documental.");
  for(const facet of event.facets){
   if(!facet||!["goal-decision-signal","action-review","character-impact","knowledge-observation"].includes(facet.kind)||
    !["supported","ambiguous","review-required"].includes(facet.status)||typeof facet.classification!=="string"||!facet.classification.trim()||
    !Array.isArray(facet.characterIds)||facet.characterIds.some((id:string)=>typeof id!=="string"||!id.trim()||id!==id.trim())||new Set(facet.characterIds).size!==facet.characterIds.length||
    !Array.isArray(facet.itemIds)||facet.itemIds.length===0||facet.itemIds.some((id:string)=>typeof id!=="string"||!id.trim()||id!==id.trim())||new Set(facet.itemIds).size!==facet.itemIds.length||
    (facet.timelineId!==undefined&&(typeof facet.timelineId!=="string"||!facet.timelineId.trim()||facet.timelineId!==facet.timelineId.trim()))||!facet.evidence||
    facet.evidence.projectId!==work.projectId||facet.evidence.documentId!==event.evidence.documentId||
    facet.evidence.revision!==event.evidence.revision||!Number.isSafeInteger(facet.evidence.start)||
    !Number.isSafeInteger(facet.evidence.end)||facet.evidence.start<0||facet.evidence.end<=facet.evidence.start||
    typeof facet.evidence.excerpt!=="string"||facet.evidence.excerpt.length!==facet.evidence.end-facet.evidence.start)
    throw new TypeError("Faceta de estado inválida o con evidencia fuera del documento del evento.");
   const matched=new Set<string>();
   for(const characterId of facet.characterIds){
    if(groups.has(characterId)){matched.add(characterId);continue;}
    const scoped=event.evidence.documentId+"@"+event.evidence.revision+"::"+characterId;
    const groupId=scopedToGroup.get(scoped); if(groupId) matched.add(groupId);
   }
   const targets=[...matched].filter(id=>eligibleGroupIds.has(id));
   if(targets.length===0){unmatchedFacets++;continue;}
   for(const groupId of targets){
    const perDocument=byGroup.get(groupId)??new Map<string,CrossDocumentCharacterFacet[]>();
    const key=event.evidence.documentId;
    const list=perDocument.get(key)??[];
    list.push(Object.freeze({eventId:event.eventId,documentId:key,revision:event.evidence.revision,documentOrder:order.get(key)!,
      kind:facet.kind,itemIds:Object.freeze([...facet.itemIds]),sourceCharacterIds:Object.freeze([...facet.characterIds]),...(facet.timelineId?{timelineId:facet.timelineId}:{}),
      classification:facet.classification,status:facet.status,evidence:Object.freeze({...facet.evidence})}));
    perDocument.set(key,list);byGroup.set(groupId,perDocument);
   }
  }
 }
 const result=eligible.map(group=>{
  const perDocument=byGroup.get(group.groupId)??new Map<string,CrossDocumentCharacterFacet[]>();
  const documents=[...perDocument.entries()].map(([documentId,facets])=>{
   const d=docs.get(documentId)!;
   facets.sort((a,b)=>a.documentOrder-b.documentOrder||a.evidence.start-b.evidence.start||compareOrdinal(a.eventId,b.eventId)||compareOrdinal(a.kind,b.kind));
   return Object.freeze({documentId,revision:d.revision,documentOrder:order.get(documentId)!,facets:Object.freeze(facets)});
  }).sort((a,b)=>a.documentOrder-b.documentOrder);
  const all=documents.flatMap(d=>d.facets);
  return Object.freeze({continuityGroupId:group.groupId,memberScopedCharacterIds:Object.freeze([...group.memberScopedCharacterIds]),
   documentCount:documents.length,documents:Object.freeze(documents),facetCount:all.length,
   ambiguousFacetCount:all.filter(f=>f.status==="ambiguous").length,reviewRequiredFacetCount:all.filter(f=>f.status==="review-required").length});
 }).sort((a,b)=>compareOrdinal(a.continuityGroupId,b.continuityGroupId));
 const all=result.flatMap(g=>g.documents.flatMap(d=>d.facets));
 return Object.freeze({version:NARRATIVE_CROSS_DOCUMENT_CHARACTER_EVOLUTION_VERSION,projectId:work.projectId,groups:Object.freeze(result),
  counts:Object.freeze({reviewedGroups:result.length,groupsWithMultipleDocuments:result.filter(g=>g.documentCount>1).length,
   documents:new Set(result.flatMap(g=>g.documents.map(d=>d.documentId))).size,facets:all.length,
   ambiguousFacets:all.filter(f=>f.status==="ambiguous").length,reviewRequiredFacets:all.filter(f=>f.status==="review-required").length,
   unlinkedOrConflictedGroups:groups.size-eligible.length,unmatchedFacets}),
  limitations:Object.freeze(["Solo se incluyen grupos con estado reviewed-continuity y más de un personaje documental; grupos unlinked, singleton e identity-conflict no se presentan como evolución confirmada.",
   "La asignación exige coincidencia exacta de IDs scopedCharacterId derivados de documento, revisión y personaje, o el groupId ya explícito en una observación de conocimiento.",
   "Los IDs de grupos elegibles se indexan en un conjunto para evitar recorrer todos los grupos por cada faceta.",
   "Los impactos con dos personajes pueden aparecer en más de un grupo si ambos extremos tienen continuidad revisada; esto conserva la atribución y no prueba interacción causal.",
   "El orden mostrado es editorial y explícito por documento; no se deduce cronología dentro del documento ni causalidad entre documentos.",
   "Las facetas conservan sus estados supported, ambiguous o review-required; no se elevan señales de revisión a hechos.",
   "No se infieren motivaciones, aprendizaje, olvido, cambio psicológico, identidad por nombre ni equivalencia semántica entre idiomas.",
   "La calidad de las decisiones humanas de continuidad y de las anotaciones upstream no se autentica en este módulo.",
   "Este informe organiza anotaciones existentes; no constituye comprensión lingüística validada ni suma idiomas validados de los 30."])});
}
