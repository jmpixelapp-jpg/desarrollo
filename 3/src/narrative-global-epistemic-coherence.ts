import type {NarrativeGlobalCoherenceAuditReport} from "./narrative-global-coherence-audit.js";
import type {NarrativeEpistemicTrajectoryReport,EpistemicTrajectoryFinding,EpistemicTrajectoryCheckpoint} from "./narrative-epistemic-trajectories.js";
import type {TextEvidence} from "./contracts.js";

export const NARRATIVE_GLOBAL_EPISTEMIC_COHERENCE_VERSION="0.1.0" as const;
function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;} 
export type GlobalEpistemicTrajectorySignalKind=
 |"epistemic-states-converge"|"epistemic-states-diverge"|"epistemic-states-remain-different"
 |"epistemic-history-ambiguous"|"epistemic-history-insufficient"|"epistemic-identity-conflict";
export interface GlobalEpistemicTrajectorySignal {
 readonly signalId:string;readonly kind:GlobalEpistemicTrajectorySignalKind;
 readonly knowledgeId:string;readonly timelineId:string;
 readonly leftContinuityGroupId:string;readonly rightContinuityGroupId:string;
 readonly entryIds:readonly string[];readonly documentIds:readonly string[];
 readonly checkpoints:readonly Readonly<{documentOrder:number;comparable:boolean;sameAnnotationState:boolean;evidence:readonly TextEvidence[]}>[];
 readonly interpretation:"review-required"|"not-comparable";
}
export interface NarrativeGlobalEpistemicCoherenceReport {
 readonly version:typeof NARRATIVE_GLOBAL_EPISTEMIC_COHERENCE_VERSION;readonly projectId:string;
 readonly globalCoherence:NarrativeGlobalCoherenceAuditReport;
 readonly epistemicSignals:readonly GlobalEpistemicTrajectorySignal[];
 readonly counts:Readonly<{signals:number;reviewRequired:number;notComparable:number;converged:number;diverged:number;persistentlyDifferent:number}>;
 readonly limitations:readonly string[];
}
function mapKind(f:EpistemicTrajectoryFinding):GlobalEpistemicTrajectorySignalKind{
 switch(f.status){
  case "annotation-states-converge":return "epistemic-states-converge";
  case "annotation-states-diverge":return "epistemic-states-diverge";
  case "annotation-states-remain-different":return "epistemic-states-remain-different";
  case "identity-conflict":return "epistemic-identity-conflict";
  case "ambiguous-or-tied-history":return "epistemic-history-ambiguous";
  default:return "epistemic-history-insufficient";
 }
}
/**
 * Añade al informe global señales epistemológicas longitudinales entre documentos.
 * El vínculo de proyecto con el informe global debe ser declarado por el anfitrión:
 * el informe global heredado no contiene projectId propio.
 */
export function integrateNarrativeEpistemicTrajectoriesIntoGlobalCoherence(input:{
 readonly globalCoherence:NarrativeGlobalCoherenceAuditReport;
 readonly globalCoherenceProjectId:string;
 readonly trajectories:NarrativeEpistemicTrajectoryReport;
}):NarrativeGlobalEpistemicCoherenceReport{
 if(!input?.globalCoherence||!input.trajectories)throw new TypeError("Se requieren ambos informes.");
 if(typeof input.globalCoherenceProjectId!=="string"||!input.globalCoherenceProjectId.trim())throw new TypeError("globalCoherenceProjectId debe declararse.");
 if(input.globalCoherenceProjectId!==input.trajectories.projectId)throw new RangeError("El proyecto del informe global no coincide con las trayectorias.");
 for(const finding of input.trajectories.findings){
  if(!finding||!Array.isArray(finding.checkpoints))throw new TypeError("Hallazgo de trayectoria epistemológica inválido.");
  for(const checkpoint of finding.checkpoints){
   for(const evidence of [checkpoint.leftEvidence,checkpoint.rightEvidence]){
    if(!evidence||evidence.projectId!==input.globalCoherenceProjectId||typeof evidence.documentId!=="string"||
      !Number.isSafeInteger(evidence.revision)||evidence.revision<0||!Number.isSafeInteger(evidence.start)||
      !Number.isSafeInteger(evidence.end)||evidence.start<0||evidence.end<=evidence.start||
      typeof evidence.excerpt!=="string"||evidence.excerpt.length!==evidence.end-evidence.start)
     throw new RangeError("La evidencia de trayectoria no coincide con el proyecto declarado.");
   }
  }
 }
 const signals:GlobalEpistemicTrajectorySignal[]=input.trajectories.findings.map(f=>{
  const kind=mapKind(f),usable=f.checkpoints.filter(c=>c.comparable||f.status==="ambiguous-or-tied-history"||f.status==="identity-conflict");
  const checkpoints=usable.map(c=>Object.freeze({documentOrder:c.documentOrder,comparable:c.comparable,sameAnnotationState:c.sameAnnotationState,
   evidence:Object.freeze([Object.freeze({...c.leftEvidence}),Object.freeze({...c.rightEvidence})])}));
  const entryIds=[...new Set(usable.flatMap(c=>[c.leftEntryId,c.rightEntryId]))].sort();
  const documentIds=[...new Set(usable.flatMap(c=>[c.leftEvidence.documentId,c.rightEvidence.documentId]))].sort();
  return Object.freeze({signalId:"global-epistemic:"+f.findingId,kind,knowledgeId:f.knowledgeId,timelineId:f.timelineId,
   leftContinuityGroupId:f.leftContinuityGroupId,rightContinuityGroupId:f.rightContinuityGroupId,
   entryIds:Object.freeze(entryIds),documentIds:Object.freeze(documentIds),checkpoints:Object.freeze(checkpoints),
   interpretation:f.status==="identity-conflict"||f.status==="ambiguous-or-tied-history"||f.status==="insufficient-comparable-history"?"not-comparable" as const:"review-required" as const});
 });
 signals.sort((a,b)=>compareOrdinal(a.signalId,b.signalId));
 return Object.freeze({version:NARRATIVE_GLOBAL_EPISTEMIC_COHERENCE_VERSION,projectId:input.trajectories.projectId,
  globalCoherence:input.globalCoherence,epistemicSignals:Object.freeze(signals),counts:Object.freeze({signals:signals.length,
   reviewRequired:signals.filter(s=>s.interpretation==="review-required").length,notComparable:signals.filter(s=>s.interpretation==="not-comparable").length,
   converged:signals.filter(s=>s.kind==="epistemic-states-converge").length,diverged:signals.filter(s=>s.kind==="epistemic-states-diverge").length,
   persistentlyDifferent:signals.filter(s=>s.kind==="epistemic-states-remain-different").length}),
  limitations:Object.freeze(["El informe global heredado no incluye projectId; el anfitrión declara explícitamente globalCoherenceProjectId y este debe coincidir con el informe de trayectorias.",
   "Las señales longitudinales complementan el informe global y no se mezclan con sus clusters de un solo snapshot documental.",
   "La convergencia y divergencia describen solo etiquetas de anotación, nunca comprensión semántica ni estados mentales demostrados.",
   "Las señales de identidad conflictiva, historia ambigua o evidencia insuficiente no son comparables y requieren revisión.",
   "Las evidencias se conservan con sus propios documentId y revision; no se reescriben como evidencia de un único documento.",
   "No se infiere contradicción factual, verdad, engaño, causalidad ni desconocimiento a partir de diferencias o ausencias."])});
}
