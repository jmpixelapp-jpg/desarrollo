import type {TextEvidence} from "./contracts.js";
import type {NarrativeCharacterKnowledgeEvolutionReport,NarrativeKnowledgeEvolutionEntry} from "./narrative-character-knowledge-evolution.js";
import type {NarrativeIdentityContinuityReport} from "./narrative-identity-continuity.js";

export const NARRATIVE_EPISTEMIC_TRAJECTORY_VERSION="0.2.0" as const;
export type EpistemicTrajectoryStatus="annotation-states-remain-different"|"annotation-states-converge"|"annotation-states-diverge"|"insufficient-comparable-history"|"ambiguous-or-tied-history"|"identity-conflict";
export interface EpistemicTrajectoryCheckpoint {
 readonly documentOrder:number;readonly chronologyOrder:number;readonly leftChronologyOrder:number;readonly rightChronologyOrder:number;readonly leftEntryId:string;readonly rightEntryId:string;
 readonly leftEventKind:string;readonly rightEventKind:string;
 readonly leftEpistemicKind:string;readonly rightEpistemicKind:string;
 readonly leftSourceStatus:"supported"|"ambiguous";readonly rightSourceStatus:"supported"|"ambiguous";
 readonly leftSourceId?:string;readonly rightSourceId?:string;
 readonly leftSourceChain?:readonly string[];readonly rightSourceChain?:readonly string[];
 readonly leftSourceRelation?:"transmitted"|"corroborated"|"contradicted"|"unknown";readonly rightSourceRelation?:"transmitted"|"corroborated"|"contradicted"|"unknown";
 readonly leftEvidence:TextEvidence;readonly rightEvidence:TextEvidence;
 readonly comparable:boolean;readonly sameAnnotationState:boolean;readonly sameDeclaredProvenance:boolean;
}
export interface EpistemicTrajectoryFinding {
 readonly findingId:string;readonly knowledgeId:string;readonly timelineId:string;
 readonly leftContinuityGroupId:string;readonly rightContinuityGroupId:string;
 readonly status:EpistemicTrajectoryStatus;readonly checkpoints:readonly EpistemicTrajectoryCheckpoint[];
 readonly firstComparableDifference?:number;readonly firstComparableDifferenceChronologyOrder?:number;readonly firstComparableAgreement?:number;readonly firstComparableAgreementChronologyOrder?:number;
}
export interface NarrativeEpistemicTrajectoryReport {
 readonly version:typeof NARRATIVE_EPISTEMIC_TRAJECTORY_VERSION;readonly projectId:string;
 readonly findings:readonly EpistemicTrajectoryFinding[];
 readonly counts:Readonly<{pairs:number;converged:number;diverged:number;persistentlyDifferent:number;ambiguous:number;insufficient:number;identityConflicts:number}>;
 readonly limitations:readonly string[];
}
function sameState(a:NarrativeKnowledgeEvolutionEntry,b:NarrativeKnowledgeEvolutionEntry):boolean{return a.eventKind===b.eventKind&&a.epistemicOrOriginKind===b.epistemicOrOriginKind;}
function sameDeclaredProvenance(a:NarrativeKnowledgeEvolutionEntry,b:NarrativeKnowledgeEvolutionEntry):boolean{return a.sourceId===b.sourceId&&a.sourceRelation===b.sourceRelation&&((a.sourceChain===undefined&&b.sourceChain===undefined)||(a.sourceChain!==undefined&&b.sourceChain!==undefined&&a.sourceChain.length===b.sourceChain.length&&a.sourceChain.every((id,index)=>id===b.sourceChain![index])));}
function cmp(a:NarrativeKnowledgeEvolutionEntry,b:NarrativeKnowledgeEvolutionEntry):number{return a.documentOrder-b.documentOrder||a.chronologyOrder-b.chronologyOrder;}
/**
 * Convierte secuencias de anotaciones ya consolidadas en trayectorias comparables.
 * "Convergencia" y "divergencia" describen etiquetas, nunca cambios psicológicos inferidos.
 */
export function auditNarrativeEpistemicTrajectories(input:{
 readonly evolution:NarrativeCharacterKnowledgeEvolutionReport;
 readonly continuity:NarrativeIdentityContinuityReport;
}):NarrativeEpistemicTrajectoryReport{
 if(!input?.evolution||!input.continuity||input.evolution.version!=="0.1.0"||input.continuity.version!=="0.1.0"||!Array.isArray(input.evolution.tracks)||!Array.isArray(input.continuity.groups)||input.evolution.projectId!==input.continuity.projectId)throw new RangeError("Se requieren informes compatibles de evolución y continuidad del mismo proyecto.");
 const groups=new Map(input.continuity.groups.map(g=>[g.groupId,g]));
 if(groups.size!==input.continuity.groups.length)throw new RangeError("groupId duplicado en continuidad.");
 for(const group of input.continuity.groups){
  if(typeof group.groupId!=="string"||!group.groupId.trim()||group.groupId!==group.groupId.trim()||
   !["reviewed-continuity","identity-conflict","unlinked"].includes(group.status)||
   !Array.isArray(group.memberScopedCharacterIds)||group.memberScopedCharacterIds.length===0||
   group.memberScopedCharacterIds.some((id: string)=>typeof id!=="string"||!id.trim()||id!==id.trim())||
   new Set(group.memberScopedCharacterIds).size!==group.memberScopedCharacterIds.length)
   throw new RangeError("Grupo de continuidad inválido o con miembros duplicados.");
 }
 const seenEntryIds=new Set<string>(),seenTrackIds=new Set<string>();
 for(const track of input.evolution.tracks){
  if(!track||!["knowledge","memory"].includes(track.domain)||!Array.isArray(track.entries))throw new TypeError("Pista de evolución inválida.");
  if(typeof track.trackId!=="string"||!track.trackId.trim()||track.trackId!==track.trackId.trim()||seenTrackIds.has(track.trackId))throw new RangeError("trackId inválido o duplicado.");
  seenTrackIds.add(track.trackId);
  const g=groups.get(track.continuityGroupId);if(!g)throw new RangeError("La pista referencia un grupo de continuidad ausente.");
  if(typeof track.itemId!=="string"||!track.itemId.trim()||track.itemId!==track.itemId.trim()||
   typeof track.timelineId!=="string"||!track.timelineId.trim()||track.timelineId!==track.timelineId.trim())throw new TypeError("Identidad de pista inválida.");
  for(const e of track.entries){
   if(!e||e.domain!==track.domain||e.continuityGroupId!==track.continuityGroupId||e.itemId!==track.itemId||e.timelineId!==track.timelineId)throw new RangeError("La entrada no coincide con la identidad de su pista.");
   if(typeof e.entryId!=="string"||!e.entryId.trim()||e.entryId!==e.entryId.trim()||seenEntryIds.has(e.entryId))throw new RangeError("entryId inválido o duplicado.");
   seenEntryIds.add(e.entryId);
   for(const [value,label] of [[e.sourceCharacterId,"sourceCharacterId"],[e.documentId,"documentId"],[e.scopedCharacterId,"scopedCharacterId"],[e.eventKind,"eventKind"],[e.epistemicOrOriginKind,"epistemicOrOriginKind"]] as const)
    if(typeof value!=="string"||!value.trim()||value!==value.trim())throw new TypeError(label+" inválido.");
   if(!Number.isSafeInteger(e.revision)||e.revision<0||e.scopedCharacterId!==e.documentId+"@"+e.revision+"::"+e.sourceCharacterId||
    !g.memberScopedCharacterIds.includes(e.scopedCharacterId))throw new RangeError("La entrada no pertenece al personaje acotado del grupo de continuidad.");
   if(e.sourceId!==undefined&&(typeof e.sourceId!=="string"||!e.sourceId.trim()||e.sourceId!==e.sourceId.trim())||
    e.sourceRelation!==undefined&&(!["transmitted","corroborated","contradicted","unknown"].includes(e.sourceRelation)||e.sourceId===undefined)||
    e.sourceChain!==undefined&&(!Array.isArray(e.sourceChain)||e.sourceChain.length===0||e.sourceChain.length>64||e.sourceId===undefined||e.sourceChain[0]!==e.sourceId||new Set(e.sourceChain).size!==e.sourceChain.length||e.sourceChain.some((id: string)=>typeof id!=="string"||!id.trim()||id!==id.trim())))
    throw new RangeError("La procedencia de la anotación de evolución es inválida.");
   if(!["supported","ambiguous"].includes(e.sourceStatus)||!["ordered","order-tie"].includes(e.sequenceStatus)||
    !Number.isSafeInteger(e.documentOrder)||e.documentOrder<0||!Number.isSafeInteger(e.chronologyOrder)||e.chronologyOrder<0||
    !e.evidence||e.evidence.projectId!==input.evolution.projectId||e.evidence.documentId!==e.documentId||e.evidence.revision!==e.revision||
    !Number.isSafeInteger(e.evidence.start)||!Number.isSafeInteger(e.evidence.end)||e.evidence.start<0||e.evidence.end<=e.evidence.start||
    typeof e.evidence.excerpt!=="string"||e.evidence.excerpt.length!==e.evidence.end-e.evidence.start)
    throw new RangeError("La evidencia o el orden de la entrada de evolución son inválidos.");
  }
 }
 const buckets=new Map<string,Map<string,NarrativeKnowledgeEvolutionEntry[]>>();
 for(const track of input.evolution.tracks){
  if(track.domain!=="knowledge")continue;
  const g=groups.get(track.continuityGroupId);if(!g)throw new RangeError("La trayectoria referencia un grupo de continuidad ausente.");
  const key=JSON.stringify([track.itemId,track.timelineId]);
  const chars=buckets.get(key)??new Map<string,NarrativeKnowledgeEvolutionEntry[]>();
  if(chars.has(track.continuityGroupId))throw new RangeError("Hay más de una pista para el mismo personaje, conocimiento y línea temporal.");
  chars.set(track.continuityGroupId,[...track.entries]);buckets.set(key,chars);
 }
 const findings:EpistemicTrajectoryFinding[]=[];
 for(const [key,byCharacter] of buckets){
  const ids=[...byCharacter.keys()].sort();
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   const leftId=ids[i]!,rightId=ids[j]!,lg=groups.get(leftId)!,rg=groups.get(rightId)!;
   const left=byCharacter.get(leftId)!.slice().sort(cmp),right=byCharacter.get(rightId)!.slice().sort(cmp);
   if(left.length===0||right.length===0)continue;
   const checkpoints:EpistemicTrajectoryCheckpoint[]=[];
   const orders=[...new Set([...left,...right].map(e=>JSON.stringify([e.documentOrder,e.chronologyOrder])))].map(s=>JSON.parse(s) as [number,number]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   let previousLeft:NarrativeKnowledgeEvolutionEntry|undefined,previousRight:NarrativeKnowledgeEvolutionEntry|undefined;
   let leftIndex=0,rightIndex=0;
   for(const [documentOrder,chronologyOrder] of orders){
    while(leftIndex<left.length){
     const candidate=left[leftIndex]!;
     if(candidate.documentOrder>documentOrder||(candidate.documentOrder===documentOrder&&candidate.chronologyOrder>chronologyOrder))break;
     previousLeft=candidate;leftIndex++;
    }
    while(rightIndex<right.length){
     const candidate=right[rightIndex]!;
     if(candidate.documentOrder>documentOrder||(candidate.documentOrder===documentOrder&&candidate.chronologyOrder>chronologyOrder))break;
     previousRight=candidate;rightIndex++;
    }
    if(!previousLeft||!previousRight)continue;
    const tied=previousLeft.sequenceStatus==="order-tie"||previousRight.sequenceStatus==="order-tie";
    const ambiguous=previousLeft.sourceStatus==="ambiguous"||previousRight.sourceStatus==="ambiguous";
    const comparable=!tied&&!ambiguous&&lg.status!=="identity-conflict"&&rg.status!=="identity-conflict";
    checkpoints.push(Object.freeze({documentOrder,chronologyOrder,leftChronologyOrder:previousLeft.chronologyOrder,rightChronologyOrder:previousRight.chronologyOrder,leftEntryId:previousLeft.entryId,rightEntryId:previousRight.entryId,
     leftEventKind:previousLeft.eventKind,rightEventKind:previousRight.eventKind,leftEpistemicKind:previousLeft.epistemicOrOriginKind,
     rightEpistemicKind:previousRight.epistemicOrOriginKind,leftSourceStatus:previousLeft.sourceStatus,rightSourceStatus:previousRight.sourceStatus,
     leftEvidence:Object.freeze({...previousLeft.evidence}),rightEvidence:Object.freeze({...previousRight.evidence}),
     ...(previousLeft.sourceId!==undefined?{leftSourceId:previousLeft.sourceId}:{}),...(previousRight.sourceId!==undefined?{rightSourceId:previousRight.sourceId}:{}),
      ...(previousLeft.sourceChain!==undefined?{leftSourceChain:Object.freeze([...previousLeft.sourceChain])}:{}),...(previousRight.sourceChain!==undefined?{rightSourceChain:Object.freeze([...previousRight.sourceChain])}:{}),
     ...(previousLeft.sourceRelation!==undefined?{leftSourceRelation:previousLeft.sourceRelation}:{}),...(previousRight.sourceRelation!==undefined?{rightSourceRelation:previousRight.sourceRelation}:{}),
     comparable,sameAnnotationState:sameState(previousLeft,previousRight),sameDeclaredProvenance:sameDeclaredProvenance(previousLeft,previousRight)}));
   }
   const valid=checkpoints.filter(c=>c.comparable),firstDifference=valid.find(c=>!c.sameAnnotationState),firstAgreement=valid.find(c=>c.sameAnnotationState);
   const hasAmbiguous=checkpoints.some(c=>!c.comparable);
   const conflict=lg.status==="identity-conflict"||rg.status==="identity-conflict";
   const latestComparable=valid.at(-1);
   const status:EpistemicTrajectoryStatus=conflict?"identity-conflict":valid.length<2?(hasAmbiguous?"ambiguous-or-tied-history":"insufficient-comparable-history"):
    latestComparable?.sameAnnotationState
      ?"annotation-states-converge"
      :firstAgreement?"annotation-states-diverge":"annotation-states-remain-different";
   findings.push(Object.freeze({findingId:"epistemic-trajectory:"+key+":"+leftId+":"+rightId,
    knowledgeId:left[0]!.itemId,timelineId:left[0]!.timelineId,leftContinuityGroupId:leftId,rightContinuityGroupId:rightId,status,
    checkpoints:Object.freeze(checkpoints),...(firstDifference?{firstComparableDifference:firstDifference.documentOrder,firstComparableDifferenceChronologyOrder:firstDifference.chronologyOrder}:{}),
    ...(firstAgreement?{firstComparableAgreement:firstAgreement.documentOrder,firstComparableAgreementChronologyOrder:firstAgreement.chronologyOrder}:{})}));
  }
 }
 findings.sort((a,b)=>a.findingId.localeCompare(b.findingId));
 return Object.freeze({version:NARRATIVE_EPISTEMIC_TRAJECTORY_VERSION,projectId:input.evolution.projectId,findings:Object.freeze(findings),
  counts:Object.freeze({pairs:findings.length,converged:findings.filter(f=>f.status==="annotation-states-converge").length,
   diverged:findings.filter(f=>f.status==="annotation-states-diverge").length,persistentlyDifferent:findings.filter(f=>f.status==="annotation-states-remain-different").length,
   ambiguous:findings.filter(f=>f.status==="ambiguous-or-tied-history").length,insufficient:findings.filter(f=>f.status==="insufficient-comparable-history").length,
   identityConflicts:findings.filter(f=>f.status==="identity-conflict").length}),
  limitations:Object.freeze(["Solo compara pistas del dominio knowledge con itemId y timelineId compartidos explícitamente.",
   "La convergencia o divergencia se refiere exclusivamente a igualdad de eventKind y epistemicOrOriginKind anotados, no al significado de frases ni a estados mentales.",
   "El orden editorial y cronológico proviene de las anotaciones de evolución; empates y observaciones ambiguas no se consideran comparables.",
   "La ausencia de una entrada no significa desconocimiento, olvido ni desacuerdo.",
   "Los grupos con conflicto de identidad quedan clasificados como identity-conflict.",
   "Este análisis no decide verdad, engaño, fiabilidad ni causalidad, y no reemplaza revisión humana."])});
}
