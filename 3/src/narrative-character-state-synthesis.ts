import type { NarrativeCrossDocumentCharacterEvolutionReport, CrossDocumentCharacterFacet } from "./narrative-cross-document-character-evolution.js";

export const NARRATIVE_CHARACTER_STATE_SYNTHESIS_VERSION="0.1.0" as const;
export interface CharacterStateEvidenceLink {
 readonly evidenceKey:string;readonly documentId:string;readonly revision:number;readonly start:number;readonly end:number;readonly excerpt:string;
 readonly facetKinds:readonly CrossDocumentCharacterFacet["kind"][];readonly itemIds:readonly string[];
 readonly relation:"same-exact-evidence-across-facet-kinds";
}
export interface CharacterStateSynthesisCheckpoint {
 readonly documentId:string;readonly revision:number;readonly documentOrder:number;
 readonly facetsByKind:Readonly<Record<CrossDocumentCharacterFacet["kind"],readonly CrossDocumentCharacterFacet[]>>;
 readonly evidenceLinks:readonly CharacterStateEvidenceLink[];
 readonly facetCount:number;readonly kindsPresent:readonly CrossDocumentCharacterFacet["kind"][];
 readonly ambiguousFacetCount:number;readonly reviewRequiredFacetCount:number;
}
export interface CharacterStateSynthesisTrack {
 readonly continuityGroupId:string;readonly timelineId:string;
 readonly checkpoints:readonly CharacterStateSynthesisCheckpoint[];
 readonly crossKindEvidenceLinkCount:number;
}
export interface NarrativeCharacterStateSynthesisReport {
 readonly version:typeof NARRATIVE_CHARACTER_STATE_SYNTHESIS_VERSION;readonly projectId:string;
 readonly tracks:readonly CharacterStateSynthesisTrack[];
 readonly counts:Readonly<{tracks:number;checkpoints:number;facets:number;crossKindEvidenceLinks:number;ambiguousFacets:number;reviewRequiredFacets:number;facetsWithoutTimelineId:number}>;
 readonly limitations:readonly string[];
}
const KINDS:readonly CrossDocumentCharacterFacet["kind"][]=["knowledge-observation","goal-decision-signal","action-review","character-impact"];
function evidenceKey(e:CrossDocumentCharacterFacet["evidence"]):string{return JSON.stringify([e.projectId,e.documentId,e.revision,e.start,e.end,e.excerpt]);}
/**
 * Construye checkpoints multidimensionales sin fusionar facetas de tipos distintos.
 * Solo enlaza facetas cuando comparten el mismo tramo de evidencia, exactamente.
 */
export function synthesizeNarrativeCharacterState(input:{readonly evolution:NarrativeCrossDocumentCharacterEvolutionReport}):NarrativeCharacterStateSynthesisReport{
 const evolution=input?.evolution;
 if(!evolution||evolution.version!=="0.1.0"||typeof evolution.projectId!=="string"||
  evolution.projectId.length===0||evolution.projectId.trim()!==evolution.projectId||!Array.isArray(evolution.groups))
  throw new TypeError("Se requiere un informe de evolución interdocumental compatible y con projectId válido.");
 const buckets=new Map<string,{groupId:string;timelineId:string;facets:CrossDocumentCharacterFacet[]}>();
 const seenGroupIds=new Set<string>();
 let facetsWithoutTimelineId=0;
 for(const group of evolution.groups){
  if(!group||typeof group.continuityGroupId!=="string"||group.continuityGroupId.length===0||
    group.continuityGroupId.trim()!==group.continuityGroupId||!Array.isArray(group.documents))
   throw new RangeError("El grupo de continuidad no tiene identidad documental válida.");
  if(seenGroupIds.has(group.continuityGroupId))throw new RangeError("continuityGroupId duplicado en el informe.");
  seenGroupIds.add(group.continuityGroupId);
  const documentOrders=new Map<string,number>();
  const seenDocumentRevisions=new Set<string>();
  for(const doc of group.documents){
   if(!doc||typeof doc.documentId!=="string"||doc.documentId.length===0||doc.documentId.trim()!==doc.documentId||
    !Number.isSafeInteger(doc.revision)||doc.revision<1||!Number.isSafeInteger(doc.documentOrder)||doc.documentOrder<0||
    !Array.isArray(doc.facets))
    throw new RangeError("El checkpoint documental tiene identidad, revisión u orden inválido.");
   const documentKey=doc.documentId+"@"+doc.revision;
   if(seenDocumentRevisions.has(documentKey))throw new RangeError("Checkpoint documental duplicado para el mismo documento y revisión.");
   seenDocumentRevisions.add(documentKey);
   const priorOrder=documentOrders.get(documentKey);
   if(priorOrder!==undefined&&priorOrder!==doc.documentOrder)
    throw new RangeError("Un mismo documento y revisión no puede tener órdenes editoriales contradictorios.");
   documentOrders.set(documentKey,doc.documentOrder);
   for(const facet of doc.facets){
    if(!facet||facet.documentId!==doc.documentId||facet.revision!==doc.revision||facet.documentOrder!==doc.documentOrder||
     !Array.isArray(facet.itemIds)||facet.itemIds.length===0||
     !facet.itemIds.every((id: string)=>typeof id==="string"&&id.length>0&&id.trim()===id)||new Set(facet.itemIds).size!==facet.itemIds.length||
     !Array.isArray(facet.sourceCharacterIds)||facet.sourceCharacterIds.length===0||
     !facet.sourceCharacterIds.every((id: string)=>typeof id==="string"&&id.length>0&&id.trim()===id)||new Set(facet.sourceCharacterIds).size!==facet.sourceCharacterIds.length||
     typeof facet.classification!=="string"||facet.classification.length===0||facet.classification.trim()!==facet.classification||
     !KINDS.includes(facet.kind)||!["supported","ambiguous","review-required"].includes(facet.status)||
     (facet.timelineId!==undefined&&(typeof facet.timelineId!=="string"||facet.timelineId.length===0||facet.timelineId.trim()!==facet.timelineId)))
     throw new RangeError("La faceta no coincide con los metadatos ni con el contrato de anotación de su checkpoint.");
    const e=facet.evidence;
  if(!e||e.projectId!==evolution.projectId||e.documentId!==doc.documentId||e.revision!==doc.revision||
    !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||
    typeof e.excerpt!=="string"||e.excerpt.length!==e.end-e.start)
   throw new RangeError("Evidencia inválida o fuera del documento.");
  if(!facet.timelineId){facetsWithoutTimelineId++;continue;}
    const key=JSON.stringify([group.continuityGroupId,facet.timelineId]);
    const bucket=buckets.get(key)??{groupId:group.continuityGroupId,timelineId:facet.timelineId,facets:[] as CrossDocumentCharacterFacet[]};
    bucket.facets.push(facet);buckets.set(key,bucket);
   }
  }
 }
 const tracks:CharacterStateSynthesisTrack[]=[];
 for(const bucket of buckets.values()){
  const byDoc=new Map<string,CrossDocumentCharacterFacet[]>();
  for(const facet of bucket.facets){const k=JSON.stringify([facet.documentId,facet.revision,facet.documentOrder]);const a=byDoc.get(k)??[];a.push(facet);byDoc.set(k,a);}
  const checkpoints=[...byDoc.values()].map(fs=>{
   const first=fs[0]!,facetsByKind={} as Record<CrossDocumentCharacterFacet["kind"],readonly CrossDocumentCharacterFacet[]>;
   for(const kind of KINDS)facetsByKind[kind]=Object.freeze(fs.filter(f=>f.kind===kind));
   const byEvidence=new Map<string,CrossDocumentCharacterFacet[]>();
   for(const f of fs){const k=evidenceKey(f.evidence),a=byEvidence.get(k)??[];a.push(f);byEvidence.set(k,a);}
   const evidenceLinks:CharacterStateEvidenceLink[]=[];
   for(const [key,items] of byEvidence){
    const kinds=[...new Set(items.map(x=>x.kind))].sort();
    if(kinds.length<2)continue;
    const e=items[0]!.evidence;
    evidenceLinks.push(Object.freeze({evidenceKey:key,documentId:e.documentId,revision:e.revision,start:e.start,end:e.end,excerpt:e.excerpt,
     facetKinds:Object.freeze(kinds),itemIds:Object.freeze([...new Set(items.flatMap(x=>x.itemIds))].sort()),
     relation:"same-exact-evidence-across-facet-kinds"}));
   }
   evidenceLinks.sort((a,b)=>a.start-b.start||a.end-b.end||a.evidenceKey.localeCompare(b.evidenceKey));
   return Object.freeze({documentId:first.documentId,revision:first.revision,documentOrder:first.documentOrder,
    facetsByKind:Object.freeze(facetsByKind),evidenceLinks:Object.freeze(evidenceLinks),facetCount:fs.length,
    kindsPresent:Object.freeze(KINDS.filter(k=>facetsByKind[k].length>0)),
    ambiguousFacetCount:fs.filter(f=>f.status==="ambiguous").length,
    reviewRequiredFacetCount:fs.filter(f=>f.status==="review-required").length});
  }).sort((a,b)=>a.documentOrder-b.documentOrder);
  tracks.push(Object.freeze({continuityGroupId:bucket.groupId,timelineId:bucket.timelineId,checkpoints:Object.freeze(checkpoints),
   crossKindEvidenceLinkCount:checkpoints.reduce((n,c)=>n+c.evidenceLinks.length,0)}));
 }
 tracks.sort((a,b)=>a.continuityGroupId.localeCompare(b.continuityGroupId)||a.timelineId.localeCompare(b.timelineId));
 const checkpoints=tracks.flatMap(t=>t.checkpoints),facets=checkpoints.flatMap(c=>KINDS.flatMap(k=>c.facetsByKind[k]));
 return Object.freeze({version:NARRATIVE_CHARACTER_STATE_SYNTHESIS_VERSION,projectId:evolution.projectId,tracks:Object.freeze(tracks),
  counts:Object.freeze({tracks:tracks.length,checkpoints:checkpoints.length,facets:facets.length,
   crossKindEvidenceLinks:checkpoints.reduce((n,c)=>n+c.evidenceLinks.length,0),
   ambiguousFacets:facets.filter(f=>f.status==="ambiguous").length,
   reviewRequiredFacets:facets.filter(f=>f.status==="review-required").length,facetsWithoutTimelineId}),
  limitations:Object.freeze(["Los checkpoints agrupan facetas por grupo de continuidad revisada, timelineId, documento y revisión; no se fusionan tipos de faceta.",
   "Un enlace entre tipos exige igualdad exacta de projectId, documentId, revision, offsets y excerpt.",
   "Compartir evidencia significa solo que dos anotaciones apuntan al mismo tramo; no demuestra que una dimensión cause, explique o implique otra.",
   "La ausencia de un tipo de faceta en un checkpoint no significa que ese estado no exista en la historia.",
   "No se deduce cronología intradocumental, motivación, intención, aprendizaje, olvido ni cambio psicológico.",
   "No se comparan ni traducen etiquetas; las anotaciones ambiguas y pendientes siguen visibles.",
   "Facetas sin timelineId quedan fuera de los tracks y se contabilizan; no se les inventa una línea temporal.",
   "Este módulo organiza anotaciones existentes; no valida comprensión lingüística en ninguno de los 30 idiomas."])});
}
