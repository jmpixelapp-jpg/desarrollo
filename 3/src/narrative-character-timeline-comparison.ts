import type { NarrativeCrossDocumentCharacterEvolutionReport, CrossDocumentCharacterFacet } from "./narrative-cross-document-character-evolution.js";

export const NARRATIVE_CHARACTER_TIMELINE_COMPARISON_VERSION="0.1.0" as const;
export interface CharacterTimelineCheckpoint {
 readonly documentId:string;readonly revision:number;readonly documentOrder:number;
 readonly facetIds:readonly string[];readonly classifications:readonly string[];
 readonly statuses:readonly CrossDocumentCharacterFacet["status"][];
 readonly evidence:readonly CrossDocumentCharacterFacet["evidence"][];
}
export interface CharacterTimelineTransition {
 readonly from:CharacterTimelineCheckpoint;readonly to:CharacterTimelineCheckpoint;
 readonly result:"labels-unchanged"|"classification-labels-differ"|"review-statuses-differ"|"both-labels-and-statuses-differ";
 readonly comparison:"annotation-label-comparison-only";
}
export interface CharacterTimelineTrack {
 readonly continuityGroupId:string;readonly timelineId:string;readonly facetKind:CrossDocumentCharacterFacet["kind"];
 readonly checkpoints:readonly CharacterTimelineCheckpoint[];readonly transitions:readonly CharacterTimelineTransition[];
 readonly comparableTransitionCount:number;readonly differingTransitionCount:number;readonly ambiguousCheckpointCount:number;
}
export interface NarrativeCharacterTimelineComparisonReport {
 readonly version:typeof NARRATIVE_CHARACTER_TIMELINE_COMPARISON_VERSION;readonly projectId:string;
 readonly tracks:readonly CharacterTimelineTrack[];
 readonly counts:Readonly<{tracks:number;checkpoints:number;transitions:number;differingTransitions:number;ambiguousCheckpoints:number;facetsWithoutTimelineId:number}>;
 readonly limitations:readonly string[];
}
function stable<T extends string>(values:readonly T[]):T[]{return [...new Set(values)].sort() as T[];}
function checkpointSignature(values:readonly string[]):string{return JSON.stringify(stable(values));}
/**
 * Compara etiquetas anotadas entre checkpoints documentales de una misma
 * continuidad revisada y timeline explícito. No interpreta la diferencia como
 * cambio real del personaje ni presupone identidad semántica de las etiquetas.
 */
export function compareNarrativeCharacterTimelineLabels(input:{readonly evolution:NarrativeCrossDocumentCharacterEvolutionReport}):NarrativeCharacterTimelineComparisonReport{
 if(!input?.evolution||input.evolution.version!=="0.1.0"||typeof input.evolution.projectId!=="string"||
   !input.evolution.projectId.trim()||!Array.isArray(input.evolution.groups))
  throw new TypeError("Se requiere un informe de evolución interdocumental compatible.");
 const buckets=new Map<string,{groupId:string;timelineId:string;kind:CrossDocumentCharacterFacet["kind"];facets:CrossDocumentCharacterFacet[]}>();
 let facetsWithoutTimelineId=0;
 const documentKeys=new Set<string>();
 const documentOrders=new Map<number,string>();
 for(const group of input.evolution.groups){
  if(!group||typeof group.continuityGroupId!=="string"||!group.continuityGroupId.trim()||!Array.isArray(group.documents))
   throw new TypeError("Grupo de continuidad inválido.");
  for(const doc of group.documents){
   if(!doc||typeof doc.documentId!=="string"||!doc.documentId.trim()||!Number.isSafeInteger(doc.revision)||doc.revision<0||
     !Number.isSafeInteger(doc.documentOrder)||doc.documentOrder<0||!Array.isArray(doc.facets))
    throw new RangeError("Checkpoint documental inválido.");
   const documentKey=JSON.stringify([doc.documentId,doc.revision]);
   const priorOrder=documentOrders.get(doc.documentOrder);
   if(priorOrder!==undefined&&priorOrder!==documentKey)
    throw new RangeError("El orden editorial debe ser único entre documentos.");
   documentOrders.set(doc.documentOrder,documentKey);
   const groupDocumentKey=JSON.stringify([group.continuityGroupId,doc.documentId,doc.revision]);
   if(documentKeys.has(groupDocumentKey))throw new RangeError("Documento duplicado dentro del mismo grupo de continuidad.");
   documentKeys.add(groupDocumentKey);
   for(const facet of doc.facets){
    const e=facet?.evidence;
    if(!facet||facet.documentId!==doc.documentId||facet.revision!==doc.revision||facet.documentOrder!==doc.documentOrder||
      !Array.isArray(facet.itemIds)||!facet.itemIds.every((id:unknown)=>typeof id==="string"&&id.trim())||
      !Array.isArray(facet.sourceCharacterIds)||!facet.sourceCharacterIds.every((id:unknown)=>typeof id==="string"&&id.trim())||
      typeof facet.classification!=="string"||
      !["knowledge-observation","goal-decision-signal","action-review","character-impact"].includes(facet.kind)||
      !["supported","ambiguous","review-required"].includes(facet.status))
     throw new RangeError("La faceta no coincide con los metadatos de su checkpoint.");
    if(!e||e.projectId!==input.evolution.projectId||e.documentId!==doc.documentId||e.revision!==doc.revision||
      !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||
      typeof e.excerpt!=="string"||e.end-e.start!==e.excerpt.length)
     throw new RangeError("La faceta no conserva evidencia coherente con su checkpoint.");
    if(facet.timelineId===undefined){facetsWithoutTimelineId++;continue;}
    if(typeof facet.timelineId!=="string"||!facet.timelineId.trim())
     throw new RangeError("timelineId debe ser una cadena no vacía.");
    const key=JSON.stringify([group.continuityGroupId,facet.timelineId,facet.kind]);
    const bucket=buckets.get(key)??{groupId:group.continuityGroupId,timelineId:facet.timelineId,kind:facet.kind,facets:[] as CrossDocumentCharacterFacet[]};
    bucket.facets.push(facet);buckets.set(key,bucket);
   }
  }
 }
 const tracks:CharacterTimelineTrack[]=[];
 for(const bucket of buckets.values()){
  const perDoc=new Map<string,CrossDocumentCharacterFacet[]>();
  for(const facet of bucket.facets){const key=facet.documentId+"@"+facet.revision;const list=perDoc.get(key)??[];list.push(facet);perDoc.set(key,list);}
  const checkpoints=[...perDoc.values()].map(fs=>{
   const first=fs[0]!;
   return Object.freeze({documentId:first.documentId,revision:first.revision,documentOrder:first.documentOrder,
    facetIds:Object.freeze(stable(fs.flatMap(f=>f.itemIds))),classifications:Object.freeze(stable(fs.map(f=>f.classification))),
    statuses:Object.freeze(stable(fs.map(f=>f.status))),evidence:Object.freeze(fs.map(f=>Object.freeze({...f.evidence})))});
  }).sort((a,b)=>a.documentOrder-b.documentOrder);
  const transitions:CharacterTimelineTransition[]=[];
  for(let i=1;i<checkpoints.length;i++){
   const from=checkpoints[i-1]!,to=checkpoints[i]!;
   const classificationDiff=checkpointSignature(from.classifications)!==checkpointSignature(to.classifications);
   const statusDiff=checkpointSignature(from.statuses)!==checkpointSignature(to.statuses);
   const result=classificationDiff&&statusDiff?"both-labels-and-statuses-differ":classificationDiff?"classification-labels-differ":statusDiff?"review-statuses-differ":"labels-unchanged";
   transitions.push(Object.freeze({from,to,result,comparison:"annotation-label-comparison-only"}));
  }
  tracks.push(Object.freeze({continuityGroupId:bucket.groupId,timelineId:bucket.timelineId,facetKind:bucket.kind,
   checkpoints:Object.freeze(checkpoints),transitions:Object.freeze(transitions),comparableTransitionCount:transitions.length,
   differingTransitionCount:transitions.filter(t=>t.result!=="labels-unchanged").length,
   ambiguousCheckpointCount:checkpoints.filter(c=>c.statuses.includes("ambiguous")).length}));
 }
 tracks.sort((a,b)=>a.continuityGroupId.localeCompare(b.continuityGroupId)||a.timelineId.localeCompare(b.timelineId)||a.facetKind.localeCompare(b.facetKind));
 const all=tracks.flatMap(t=>t.transitions);
 return Object.freeze({version:NARRATIVE_CHARACTER_TIMELINE_COMPARISON_VERSION,projectId:input.evolution.projectId,tracks:Object.freeze(tracks),
  counts:Object.freeze({tracks:tracks.length,checkpoints:tracks.reduce((n,t)=>n+t.checkpoints.length,0),transitions:all.length,
   differingTransitions:all.filter(t=>t.result!=="labels-unchanged").length,
   ambiguousCheckpoints:tracks.reduce((n,t)=>n+t.ambiguousCheckpointCount,0),facetsWithoutTimelineId}),
  limitations:Object.freeze(["Solo se comparan facetas que ya pertenecen a grupos de continuidad revisada y contienen el mismo timelineId explícito y tipo de faceta.",
   "Las etiquetas se comparan como cadenas exactas; no se evalúa equivalencia semántica, traducción ni paráfrasis.",
   "Una diferencia de clasificación o estado de revisión es una diferencia de anotación, no prueba cambio psicológico, aprendizaje, olvido o contradicción.",
   "No se comparan facetas sin timelineId; no se inventa un eje temporal a partir del orden de capítulos.",
   "Los checkpoints agrupan facetas del mismo documento y revisión; varias etiquetas se conservan como conjuntos sin imponer secuencia interna.",
   "El orden entre documentos es editorial y procede del módulo anterior; no acredita fechas de los acontecimientos.",
   "Los estados ambiguous y review-required se conservan y no se elevan a hechos.",
   "El informe compara anotaciones existentes y no acredita comprensión lingüística validada en ninguno de los 30 idiomas."])});
}
