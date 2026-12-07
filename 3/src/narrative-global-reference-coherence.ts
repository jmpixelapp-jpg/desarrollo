import type { NarrativeGlobalEpistemicCoherenceReport } from "./narrative-global-epistemic-coherence.js";
import type { NarrativeReferenceRelationComparisonReport } from "./narrative-reference-relation-comparison.js";
import type { NarrativeReferenceChainCycleAuditReport } from "./narrative-reference-chain-cycle-audit.js";
import type { NarrativeReferenceChainContextReport } from "./narrative-reference-chain-context.js";

export const NARRATIVE_GLOBAL_REFERENCE_COHERENCE_VERSION = "0.1.0" as const;
function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}
function requireId(value:unknown,label:string):asserts value is string {
 if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256)throw new TypeError(label+" debe ser un identificador canónico.");
}
function requireIdList(value:unknown,label:string,minimum=0):string[] {
 if(!Array.isArray(value)||value.length<minimum||value.length>100_000)throw new TypeError(label+" debe ser una lista acotada.");
 const seen=new Set<string>();
 for(const id of value){requireId(id,label+"[]");if(seen.has(id))throw new RangeError(label+" contiene identificadores duplicados.");seen.add(id);}
 return value;
}
function requireTextList(value:unknown,label:string,minimum=0):string[] {
 if(!Array.isArray(value)||value.length<minimum||value.length>10_000||value.some(x=>typeof x!=="string"||!x.trim()))throw new TypeError(label+" debe ser una lista de textos no vacíos.");
 return value;
}
export type GlobalReferenceSignalKind = "relation-annotation-variation"|"directed-reference-cycle"|"reciprocal-reference-pattern"|"reference-chain-context";
export interface GlobalReferenceCoherenceSignal {
 readonly signalId:string;
 readonly kind:GlobalReferenceSignalKind;
 readonly entityIds:readonly string[];
 readonly claimIds:readonly string[];
 readonly documentIds:readonly string[];
 readonly detail:readonly string[];
 readonly interpretation:"review-required-not-proven-contradiction";
}
export interface NarrativeGlobalReferenceCoherenceReport {
 readonly version:typeof NARRATIVE_GLOBAL_REFERENCE_COHERENCE_VERSION;
 readonly projectId:string;
 readonly epistemicCoherence:NarrativeGlobalEpistemicCoherenceReport;
 readonly referenceSignals:readonly GlobalReferenceCoherenceSignal[];
 readonly counts:Readonly<{signals:number;relationVariations:number;directedCycles:number;reciprocalPatterns:number;referenceChainContexts:number;identityConflictContexts:number;ambiguousChainContexts:number;uniqueClaims:number}>;
 readonly limitations:readonly string[];
}
/**
 * Integra diferencias anotadas y estructuras de referencia al informe global.
 * Mantiene estos datos como señales separadas; no los convierte en contradicciones ni clusters factuales.
 */
export function integrateNarrativeReferenceCoherenceGlobally(input:{
 readonly epistemicCoherence:NarrativeGlobalEpistemicCoherenceReport;
 readonly relationComparison:NarrativeReferenceRelationComparisonReport;
 readonly cycleAudit:NarrativeReferenceChainCycleAuditReport;
 readonly chainContext?:NarrativeReferenceChainContextReport;
}):NarrativeGlobalReferenceCoherenceReport {
 const base=input?.epistemicCoherence,relations=input?.relationComparison,cycles=input?.cycleAudit,chainContext=input?.chainContext;
 if(!base||!relations||!cycles||base.version!=="0.1.0"||relations.version!=="0.1.0"||cycles.version!=="0.1.0"||(chainContext&&(chainContext.version!=="0.1.0"||!Array.isArray(chainContext.items)))||!Array.isArray(relations.comparisons)||!Array.isArray(cycles.cycles)||!Array.isArray(cycles.reciprocalPatterns))throw new TypeError("Se requieren informes epistemológico, comparativo y de ciclos compatibles.");
 if(!base.projectId||base.projectId!==relations.projectId||base.projectId!==cycles.projectId||(chainContext&&base.projectId!==chainContext.projectId))throw new RangeError("Los tres informes deben pertenecer al mismo proyecto.");
 const signals:GlobalReferenceCoherenceSignal[]=[];
 for(const item of relations.comparisons){
  if(!item||!Array.isArray(item.entityPair)||item.entityPair.length!==2||item.reviewStatus!=="annotation-variation-requires-review-not-proven-contradiction")throw new TypeError("Comparación de relaciones inválida.");
  const entityIds=requireIdList(item.entityPair,"relation.entityPair",2),claimIds=requireIdList(item.claimIds,"relation.claimIds",1),documentIds=requireIdList(item.documentIds,"relation.documentIds",1),details=requireTextList(item.signals,"relation.signals",1);
  if(entityIds[0]===entityIds[1])throw new RangeError("Una comparación requiere dos entidades distintas.");
  signals.push(Object.freeze({signalId:"global-reference:relation:"+entityIds.join("::"),kind:"relation-annotation-variation",entityIds:Object.freeze([...entityIds]),claimIds:Object.freeze([...claimIds]),documentIds:Object.freeze([...documentIds]),detail:Object.freeze([...details]),interpretation:"review-required-not-proven-contradiction"}));
 }
 for(const [index,item] of cycles.cycles.entries()){
  if(!item||item.cycleKind!=="directed-cycle"||item.reviewStatus!=="structural-cycle-not-semantic-contradiction")throw new TypeError("Ciclo estructural inválido.");
  const entityIds=requireIdList(item.entityIds,"cycle.entityIds",2),claimIds=requireIdList(item.claimIds,"cycle.claimIds",1);
  signals.push(Object.freeze({signalId:"global-reference:cycle:"+index+":"+entityIds.join("::"),kind:"directed-reference-cycle",entityIds:Object.freeze([...entityIds]),claimIds:Object.freeze([...claimIds]),documentIds:Object.freeze([]),detail:Object.freeze(["structural-cycle"]),interpretation:"review-required-not-proven-contradiction"}));
 }
 if(chainContext){
  const findingIds=new Set<string>();
  for(const item of chainContext.items){
   if(!item||typeof item.findingId!=="string"||!item.findingId.trim()||findingIds.has(item.findingId)||!Array.isArray(item.linkedIndirectClaims)||!Array.isArray(item.relatedDocumentIds)||!["no-linked-indirect-claims","linked-indirect-claims","ambiguous-indirect-claims","identity-conflict-context"].includes(item.chainContextStatus))throw new TypeError("Contexto de cadena de referencia inválido o duplicado.");
   requireId(item.findingId,"chain.findingId");requireId(item.candidateEntityId,"chain.candidateEntityId");
   const linkedClaims=item.linkedIndirectClaims.map(claim=>{if(!claim||typeof claim!=="object")throw new TypeError("Afirmación de cadena inválida.");requireId(claim.claimId,"chain.claimId");return claim.claimId;});
   const relatedDocuments=requireIdList(item.relatedDocumentIds,"chain.relatedDocumentIds");
   findingIds.add(item.findingId);
   if(item.chainContextStatus!=="no-linked-indirect-claims"){
    if(linkedClaims.length===0)throw new RangeError("Una señal de cadena requiere al menos una afirmación enlazada.");
    signals.push(Object.freeze({signalId:"global-reference:chain-context:"+item.findingId,kind:"reference-chain-context",entityIds:Object.freeze([item.candidateEntityId]),claimIds:Object.freeze([...new Set(linkedClaims)].sort()),documentIds:Object.freeze([...new Set(relatedDocuments)].sort()),detail:Object.freeze([item.chainContextStatus,"resolution-not-confirmed"]),interpretation:"review-required-not-proven-contradiction"}));
   }else if(linkedClaims.length!==0)throw new RangeError("El estado sin afirmaciones no puede contener claims enlazados.");
  }
 }
 for(const [index,item] of cycles.reciprocalPatterns.entries()){
  if(!item||!Array.isArray(item.entityPair)||item.entityPair.length!==2||item.reviewStatus!=="reciprocal-direction-review-not-proven-contradiction")throw new TypeError("Patrón recíproco inválido.");
  const entityIds=requireIdList(item.entityPair,"reciprocal.entityPair",2),forward=requireIdList(item.forwardClaimIds,"reciprocal.forwardClaimIds",1),reverse=requireIdList(item.reverseClaimIds,"reciprocal.reverseClaimIds",1),kinds=requireTextList(item.relationKinds,"reciprocal.relationKinds",1);
  if(entityIds[0]===entityIds[1])throw new RangeError("Un patrón recíproco requiere dos entidades distintas.");
  signals.push(Object.freeze({signalId:"global-reference:reciprocal:"+index+":"+entityIds.join("::"),kind:"reciprocal-reference-pattern",entityIds:Object.freeze([...entityIds]),claimIds:Object.freeze([...forward,...reverse].sort()),documentIds:Object.freeze([]),detail:Object.freeze([...kinds]),interpretation:"review-required-not-proven-contradiction"}));
 }
 signals.sort((a,b)=>compareOrdinal(a.signalId,b.signalId));
 const claimIds=new Set(signals.flatMap(s=>s.claimIds));
 return Object.freeze({version:NARRATIVE_GLOBAL_REFERENCE_COHERENCE_VERSION,projectId:base.projectId,epistemicCoherence:base,referenceSignals:Object.freeze(signals),counts:Object.freeze({signals:signals.length,relationVariations:signals.filter(s=>s.kind==="relation-annotation-variation").length,directedCycles:signals.filter(s=>s.kind==="directed-reference-cycle").length,reciprocalPatterns:signals.filter(s=>s.kind==="reciprocal-reference-pattern").length,referenceChainContexts:signals.filter(s=>s.kind==="reference-chain-context").length,identityConflictContexts:chainContext?.items.filter(x=>x.chainContextStatus==="identity-conflict-context").length??0,ambiguousChainContexts:chainContext?.items.filter(x=>x.chainContextStatus==="ambiguous-indirect-claims").length??0,uniqueClaims:claimIds.size}),limitations:Object.freeze(["Las señales de referencia se añaden junto al informe epistemológico y no se mezclan con los clusters de coherencia global de un solo snapshot.", "Los ciclos y patrones recíprocos describen topología de anotaciones explícitas, no contradicciones semánticas.", "Las variaciones de tipo, dirección, estado o continuidad requieren revisión; no prueban cambio de verdad ni de significado.", "Los documentos no se ordenan cronológicamente y no se infiere evolución temporal sin una secuencia explícita.", "Se conserva el informe epistemológico de entrada sin modificarlo; no se crean ni resuelven identidades o relaciones.", "Los contextos de cadenas indirectas se incorporan como señales pendientes; resolutionStatus not-confirmed no se convierte en correferencia demostrada."])});
}
