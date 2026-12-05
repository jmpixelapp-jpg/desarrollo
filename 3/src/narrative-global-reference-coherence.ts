import type { NarrativeGlobalEpistemicCoherenceReport } from "./narrative-global-epistemic-coherence.js";
import type { NarrativeReferenceRelationComparisonReport } from "./narrative-reference-relation-comparison.js";
import type { NarrativeReferenceChainCycleAuditReport } from "./narrative-reference-chain-cycle-audit.js";
import type { NarrativeReferenceChainContextReport } from "./narrative-reference-chain-context.js";

export const NARRATIVE_GLOBAL_REFERENCE_COHERENCE_VERSION = "0.1.0" as const;
function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}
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
  if(!item||!Array.isArray(item.entityPair)||item.entityPair.length!==2||!Array.isArray(item.claimIds)||!Array.isArray(item.documentIds)||!Array.isArray(item.signals)||item.reviewStatus!=="annotation-variation-requires-review-not-proven-contradiction")throw new TypeError("Comparación de relaciones inválida.");
  signals.push(Object.freeze({signalId:"global-reference:relation:"+item.entityPair.join("::"),kind:"relation-annotation-variation",entityIds:Object.freeze([...item.entityPair]),claimIds:Object.freeze([...item.claimIds]),documentIds:Object.freeze([...item.documentIds]),detail:Object.freeze([...item.signals]),interpretation:"review-required-not-proven-contradiction"}));
 }
 for(const [index,item] of cycles.cycles.entries()){
  if(!item||item.cycleKind!=="directed-cycle"||item.reviewStatus!=="structural-cycle-not-semantic-contradiction")throw new TypeError("Ciclo estructural inválido.");
  signals.push(Object.freeze({signalId:"global-reference:cycle:"+index+":"+item.entityIds.join("::"),kind:"directed-reference-cycle",entityIds:Object.freeze([...item.entityIds]),claimIds:Object.freeze([...item.claimIds]),documentIds:Object.freeze([]),detail:Object.freeze(["structural-cycle"]),interpretation:"review-required-not-proven-contradiction"}));
 }
 if(chainContext){
  const findingIds=new Set<string>();
  for(const item of chainContext.items){
   if(!item||typeof item.findingId!=="string"||!item.findingId.trim()||findingIds.has(item.findingId)||!Array.isArray(item.linkedIndirectClaims)||!Array.isArray(item.relatedDocumentIds))throw new TypeError("Contexto de cadena de referencia inválido o duplicado.");
   findingIds.add(item.findingId);
   if(item.chainContextStatus!=="no-linked-indirect-claims"){
    const claims=item.linkedIndirectClaims.map(claim=>claim.claimId);
    signals.push(Object.freeze({signalId:"global-reference:chain-context:"+item.findingId,kind:"reference-chain-context",entityIds:Object.freeze([item.candidateEntityId]),claimIds:Object.freeze([...new Set(claims)].sort()),documentIds:Object.freeze([...new Set(item.relatedDocumentIds)].sort()),detail:Object.freeze([item.chainContextStatus,"resolution-not-confirmed"]),interpretation:"review-required-not-proven-contradiction"}));
   }
  }
 }
 for(const [index,item] of cycles.reciprocalPatterns.entries()){
  if(!item||!Array.isArray(item.entityPair)||!Array.isArray(item.forwardClaimIds)||!Array.isArray(item.reverseClaimIds)||item.reviewStatus!=="reciprocal-direction-review-not-proven-contradiction")throw new TypeError("Patrón recíproco inválido.");
  signals.push(Object.freeze({signalId:"global-reference:reciprocal:"+index+":"+item.entityPair.join("::"),kind:"reciprocal-reference-pattern",entityIds:Object.freeze([...item.entityPair]),claimIds:Object.freeze([...item.forwardClaimIds,...item.reverseClaimIds].sort()),documentIds:Object.freeze([]),detail:Object.freeze([...item.relationKinds]),interpretation:"review-required-not-proven-contradiction"}));
 }
 signals.sort((a,b)=>compareOrdinal(a.signalId,b.signalId));
 const claimIds=new Set(signals.flatMap(s=>s.claimIds));
 return Object.freeze({version:NARRATIVE_GLOBAL_REFERENCE_COHERENCE_VERSION,projectId:base.projectId,epistemicCoherence:base,referenceSignals:Object.freeze(signals),counts:Object.freeze({signals:signals.length,relationVariations:signals.filter(s=>s.kind==="relation-annotation-variation").length,directedCycles:signals.filter(s=>s.kind==="directed-reference-cycle").length,reciprocalPatterns:signals.filter(s=>s.kind==="reciprocal-reference-pattern").length,referenceChainContexts:signals.filter(s=>s.kind==="reference-chain-context").length,identityConflictContexts:chainContext?.items.filter(x=>x.chainContextStatus==="identity-conflict-context").length??0,ambiguousChainContexts:chainContext?.items.filter(x=>x.chainContextStatus==="ambiguous-indirect-claims").length??0,uniqueClaims:claimIds.size}),limitations:Object.freeze(["Las señales de referencia se añaden junto al informe epistemológico y no se mezclan con los clusters de coherencia global de un solo snapshot.", "Los ciclos y patrones recíprocos describen topología de anotaciones explícitas, no contradicciones semánticas.", "Las variaciones de tipo, dirección, estado o continuidad requieren revisión; no prueban cambio de verdad ni de significado.", "Los documentos no se ordenan cronológicamente y no se infiere evolución temporal sin una secuencia explícita.", "Se conserva el informe epistemológico de entrada sin modificarlo; no se crean ni resuelven identidades o relaciones.", "Los contextos de cadenas indirectas se incorporan como señales pendientes; resolutionStatus not-confirmed no se convierte en correferencia demostrada."])});
}
