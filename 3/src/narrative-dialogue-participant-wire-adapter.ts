import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";

export const NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_ADAPTER_VERSION = "0.1.0" as const;
export const NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_DIALOGUE_PARTICIPANT_WIRE_DOCUMENTS = 1_000;
export const MAX_DIALOGUE_PARTICIPANT_WIRE_ASSIGNMENTS = 50_000;
export const MAX_DIALOGUE_PARTICIPANT_WIRE_REFERENCES = 50_000;

export interface NarrativeDialogueParticipantWireDocument {
 readonly documentId:string;
 readonly revision:number;
 readonly status:"complete"|"limit-reached";
 readonly processedInterventions:number;
 readonly references:readonly NarrativePronounReference[];
}
export interface NarrativeDialogueParticipantWireAdapterReport {
 readonly version:typeof NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_ADAPTER_VERSION;
 readonly contractVersion:typeof NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_CONTRACT_VERSION;
 readonly status:"complete"|"partial";
 readonly documents:readonly NarrativeDialogueParticipantWireDocument[];
 readonly counts:Readonly<{documents:number;assignments:number;unresolvedPronounReferences:number}>;
 readonly limitations:readonly string[];
}
function record(value:unknown,label:string):Record<string,unknown>{
 if(!value||typeof value!=="object"||Array.isArray(value))throw new TypeError(label+" debe ser un objeto.");
 return value as Record<string,unknown>;
}
function identifier(value:unknown,label:string):string{
 if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256)throw new TypeError(label+" inválido.");
 return value;
}
function integer(value:unknown,label:string,min=0):number{
 if(!Number.isSafeInteger(value)||typeof value!=="number"||value<min)throw new TypeError(label+" inválido.");
 return value;
}
/** Adapts the serialized Area 2 producer envelope without importing Area 2 source code. */
export function adaptNarrativeDialogueParticipantWire(input:{
 readonly projectId:string;
 readonly snapshots:readonly DocumentSnapshot[];
 readonly payload:unknown;
}):NarrativeDialogueParticipantWireAdapterReport{
 const projectId=identifier(input?.projectId,"projectId");
 if(!Array.isArray(input.snapshots)||input.snapshots.length<1||input.snapshots.length>MAX_DIALOGUE_PARTICIPANT_WIRE_DOCUMENTS)throw new RangeError("snapshots fuera de límite.");
 const snapshots=new Map<string,DocumentSnapshot>();
 for(const snapshot of input.snapshots){
  if(!snapshot||snapshot.projectId!==projectId||snapshots.has(snapshot.documentId))throw new RangeError("Snapshots duplicados o de otro proyecto.");
  snapshots.set(snapshot.documentId,snapshot);
 }
 const payload=record(input.payload,"payload");
 if(payload.producer!=="narrative-dialogue-participant-resolution"||payload.contractVersion!==NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_CONTRACT_VERSION||!Array.isArray(payload.documents)||payload.documents.length>MAX_DIALOGUE_PARTICIPANT_WIRE_DOCUMENTS)throw new TypeError("Envelope de participantes de Área 2 incompatible.");
 const seenDocuments=new Set<string>(),seenAssignments=new Set<string>(),seenSpans=new Set<string>();
 const output:NarrativeDialogueParticipantWireDocument[]=[];
 let assignments=0,references=0;
 for(const [docIndex,rawDocument] of payload.documents.entries()){
  const doc=record(rawDocument,"documents["+docIndex+"]");
  const documentId=identifier(doc.documentId,"documentId");
  const revision=integer(doc.revision,"revision");
  const snapshot=snapshots.get(documentId);
  if(!snapshot||snapshot.revision!==revision||seenDocuments.has(documentId))throw new RangeError("El documento del productor no coincide con un snapshot único y vigente.");
  seenDocuments.add(documentId);
  const processedInterventions=integer(doc.processedInterventions,"processedInterventions");
  if((doc.status!=="complete"&&doc.status!=="limit-reached")||!Array.isArray(doc.assignments)||processedInterventions!==doc.assignments.length)throw new TypeError("Resultado de asignaciones del productor inválido.");
  assignments+=doc.assignments.length;
  if(assignments>MAX_DIALOGUE_PARTICIPANT_WIRE_ASSIGNMENTS)throw new RangeError("Demasiadas asignaciones.");
  const refs:NarrativePronounReference[]=[];
  for(const [assignmentIndex,rawAssignment] of doc.assignments.entries()){
   const assignment=record(rawAssignment,"assignments["+assignmentIndex+"]");
   const assignmentId=identifier(assignment.id,"assignment.id");
   if(seenAssignments.has(assignmentId)||assignment.projectId!==projectId||assignment.documentId!==documentId||assignment.revision!==revision||assignment.reviewStatus!=="candidate"||!["direct-dialogue","narrator-reported","unresolved"].includes(String(assignment.participantSource))||!Array.isArray(assignment.unresolvedPronounReferences))throw new RangeError("Asignación incompatible, duplicada o con procedencia incorrecta.");
   seenAssignments.add(assignmentId);
   if(assignment.unresolvedPronounReferences.length&&assignment.participantSource!=="narrator-reported")throw new TypeError("Las referencias de pronombres deben proceder de narrator-reported.");
   for(const [referenceIndex,rawReference] of assignment.unresolvedPronounReferences.entries()){
    const reference=record(rawReference,"unresolvedPronounReferences["+referenceIndex+"]");
    const role=reference.role;
    const pronoun=identifier(reference.pronoun,"pronoun");
    const evidence=record(reference.evidence,"pronoun evidence");
    const start=integer(evidence.start,"evidence.start"),end=integer(evidence.end,"evidence.end",1);
    if((role!=="speaker"&&role!=="addressee")||reference.resolutionStatus!=="unresolved"||evidence.documentId!==documentId||evidence.revision!==revision||(evidence.projectId!==undefined&&evidence.projectId!==projectId)||end<=start||end>snapshot.text.length||snapshot.text.slice(start,end)!==evidence.excerpt||evidence.excerpt!==pronoun)throw new RangeError("La referencia pronominal no coincide con la evidencia literal del snapshot.");
    const span=JSON.stringify([documentId,revision,start,end]);
    if(seenSpans.has(span))throw new RangeError("El productor repite un span pronominal.");
    seenSpans.add(span);references++;
    if(references>MAX_DIALOGUE_PARTICIPANT_WIRE_REFERENCES)throw new RangeError("Demasiadas referencias pronominales.");
    const pronounEvidence:TextEvidence={projectId,documentId,revision,start,end,excerpt:String(evidence.excerpt)};
    refs.push(Object.freeze({findingId:"area2-dialogue-participant:"+assignmentId+":"+referenceIndex,role,pronoun,pronounEvidence,candidates:Object.freeze([]),candidateStatus:"unresolved",resolutionStatus:"not-confirmed",reviewStatus:"candidate"}));
   }
  }
  output.push(Object.freeze({documentId,revision,status:doc.status,processedInterventions,references:Object.freeze(refs)}));
 }
 return Object.freeze({version:NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_ADAPTER_VERSION,contractVersion:NARRATIVE_DIALOGUE_PARTICIPANT_WIRE_CONTRACT_VERSION,status:output.some(item=>item.status==="limit-reached")?"partial":"complete",documents:Object.freeze(output),counts:Object.freeze({documents:output.length,assignments,unresolvedPronounReferences:references}),limitations:Object.freeze(["Solo se importan referencias explícitas que Área 2 dejó unresolved; no se crean antecedentes ni candidatos.","Las referencias se vinculan a snapshots exactos mediante documento, revisión, offsets UTF-16 y excerpt literal.","El estado limit-reached del productor se conserva y marca el informe importado como partial; los datos omitidos no se interpretan como ausentes.","Las referencias importadas permanecen not-confirmed y candidate; la ausencia de candidato no demuestra ausencia de referente.","El adaptador consume el contrato serializado 1.0.0 y no importa código fuente de Área 2."])});
}
