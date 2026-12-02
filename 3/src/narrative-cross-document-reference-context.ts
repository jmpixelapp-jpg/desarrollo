import type { DocumentSnapshot } from "./contracts.js";
import type { NarrativeDescriptiveReferenceTrailReport } from "./narrative-descriptive-reference-trails.js";
import type { NarrativePronounDocumentTrailReport } from "./narrative-pronoun-document-trail.js";
import type { NarrativeDescriptiveTrailOccurrence } from "./narrative-descriptive-reference-trails.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";

export const NARRATIVE_CROSS_DOCUMENT_REFERENCE_CONTEXT_VERSION = "0.1.0" as const;
export interface NarrativeReferenceGroupBinding { readonly entityId: string; readonly continuityGroupId: string; }
export interface NarrativeCrossDocumentReferenceContextItem {
 readonly findingId: string;
 readonly pronounDocumentId: string;
 readonly candidateEntityId: string;
 readonly candidateMentionVerified: boolean;
 readonly identityContextStatus: "reviewed-group-context" | "unverified-group-context" | "identity-conflict";
 readonly continuityGroupId: string;
 readonly pronounOccurrences: readonly Readonly<{documentId:string;documentOrder:number;evidence:Readonly<{projectId:string;documentId:string;revision:number;start:number;end:number;excerpt:string}>}>[];
 readonly descriptiveOccurrences: readonly Readonly<{
  findingId: string; documentId: string; documentOrder: number; surface: string;
  status: "candidate" | "ambiguous"; evidence: Readonly<{projectId:string;documentId:string;revision:number;start:number;end:number;excerpt:string}>;
  reviewIds: readonly string[];
 }>[];
 readonly contextResolutionStatus: "not-confirmed";
}
export interface NarrativeCrossDocumentReferenceContextReport {
 readonly version: typeof NARRATIVE_CROSS_DOCUMENT_REFERENCE_CONTEXT_VERSION;
 readonly projectId: string;
 readonly items: readonly NarrativeCrossDocumentReferenceContextItem[];
 readonly counts: Readonly<{pronounCandidates:number;withDescriptiveContext:number;withoutDescriptiveContext:number;ambiguousDescriptiveOccurrences:number;reviewedGroupContexts:number;unverifiedGroupContexts:number;identityConflictContexts:number}>;
 readonly limitations: readonly string[];
}
function canonical(value: unknown,label:string): asserts value is string {
 if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256) throw new TypeError(label+" debe ser un identificador canónico.");
}
function key(projectId:string,documentId:string,revision:number):string{return JSON.stringify([projectId,documentId,revision]);}
function checkEvidence(e:unknown,snapshots:Map<string,DocumentSnapshot>,projectId:string,label:string): asserts e is {projectId:string;documentId:string;revision:number;start:number;end:number;excerpt:string} {
 if(!e||typeof e!=="object") throw new TypeError(label+" no contiene evidencia.");
 const v=e as Record<string,unknown>;const snapshot=snapshots.get(key(String(v.projectId),String(v.documentId),Number(v.revision)));
 if(v.projectId!==projectId||!snapshot||!Number.isSafeInteger(v.start)||!Number.isSafeInteger(v.end)||(v.start as number)<0||(v.end as number)<=(v.start as number)||(v.end as number)>snapshot.text.length||typeof v.excerpt!=="string"||snapshot.text.slice(v.start as number,v.end as number)!==v.excerpt) throw new RangeError(label+" no coincide con el snapshot exacto.");
 const split=(offset:number)=>offset>0&&offset<snapshot.text.length&&snapshot.text.charCodeAt(offset-1)>=0xd800&&snapshot.text.charCodeAt(offset-1)<=0xdbff&&snapshot.text.charCodeAt(offset)>=0xdc00&&snapshot.text.charCodeAt(offset)<=0xdfff;
 if(split(v.start as number)||split(v.end as number)) throw new RangeError(label+" divide un par sustituto Unicode.");
}
export function buildNarrativeCrossDocumentReferenceContext(input:{
 readonly snapshots:readonly DocumentSnapshot[];
 readonly descriptive:NarrativeDescriptiveReferenceTrailReport;
 readonly pronouns:NarrativePronounDocumentTrailReport;
 readonly work:NarrativeWorkContextReport;
 readonly continuity:NarrativeIdentityContinuityReport;
 readonly bindings:readonly NarrativeReferenceGroupBinding[];
}):NarrativeCrossDocumentReferenceContextReport {
 if(!input||!Array.isArray(input.snapshots)||input.snapshots.length<1||input.snapshots.length>1_000||!Array.isArray(input.bindings)||!input.descriptive||!Array.isArray(input.descriptive.trails)||!input.pronouns||!Array.isArray(input.pronouns.items)||!input.work||!Array.isArray(input.work.characters)||!input.continuity||!Array.isArray(input.continuity.groups)||input.descriptive.version!=="0.1.0"||input.pronouns.version!=="0.1.0"||input.work.version!=="0.1.0"||input.continuity.version!=="0.1.0"||input.descriptive.projectId!==input.work.projectId||input.continuity.projectId!==input.work.projectId) throw new RangeError("Los informes y snapshots deben pertenecer a la misma versión y proyecto.");
 const projectId=input.work.projectId;const snapshots=new Map<string,DocumentSnapshot>();const snapshotDocuments=new Set<string>();
 for(const s of input.snapshots){if(!s||s.projectId!==projectId||typeof s.text!=="string")throw new RangeError("Snapshot inválido o de otro proyecto.");const k=key(s.projectId,s.documentId,s.revision);if(snapshots.has(k)||snapshotDocuments.has(s.documentId))throw new RangeError("Snapshot o documento duplicado.");snapshots.set(k,s);snapshotDocuments.add(s.documentId);}
 if(snapshots.size!==input.descriptive.documentCount)throw new RangeError("El inventario de snapshots no coincide con el número de documentos del rastro descriptivo.");
 const orderToDocument=new Map<number,string>();
 for(const trail of input.descriptive.trails){for(const occurrence of trail.occurrences){const known=orderToDocument.get(occurrence.documentOrder);if(known!==undefined&&known!==occurrence.documentId)throw new RangeError("El orden documental descriptivo es inconsistente.");orderToDocument.set(occurrence.documentOrder,occurrence.documentId);checkEvidence(occurrence.evidence,snapshots,projectId,"descriptive occurrence");}}
 for(const item of input.pronouns.items){for(const candidate of item.candidates){for(const occurrence of candidate.occurrences){const known=orderToDocument.get(occurrence.documentOrder);if(known!==undefined&&known!==occurrence.documentId)throw new RangeError("El orden de los rastros no coincide.");checkEvidence(occurrence.evidence,snapshots,projectId,"pronoun occurrence");}}}
 const groups=new Map(input.continuity.groups.map(g=>[g.groupId,g]));if(groups.size!==input.continuity.groups.length)throw new RangeError("groupId de continuidad duplicado.");
 const characterById=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));if(characterById.size!==input.work.characters.length)throw new RangeError("Personajes duplicados en contexto de obra.");const seenMembers=new Set<string>();
 for(const g of input.continuity.groups){if(!g||typeof g.groupId!=="string"||!g.groupId.trim()||!["reviewed-continuity","identity-conflict","unlinked"].includes(g.status)||!Array.isArray(g.memberScopedCharacterIds)||g.memberScopedCharacterIds.length===0)throw new TypeError("Grupo de continuidad inválido.");for(const id of g.memberScopedCharacterIds){if(!characterById.has(id)||seenMembers.has(id))throw new RangeError("Miembro de continuidad inexistente o repetido.");seenMembers.add(id);}}
 if(seenMembers.size!==characterById.size)throw new RangeError("La continuidad no cubre exactamente los personajes de la obra.");const bindingByEntity=new Map<string,string>();for(const b of input.bindings){canonical(b.entityId,"binding.entityId");canonical(b.continuityGroupId,"binding.continuityGroupId");if(bindingByEntity.has(b.entityId)||!groups.has(b.continuityGroupId))throw new RangeError("Binding duplicado o grupo inexistente.");bindingByEntity.set(b.entityId,b.continuityGroupId);}
 const descriptiveByEntity=new Map(input.descriptive.trails.map(t=>[t.entityId,t]));const items:NarrativeCrossDocumentReferenceContextItem[]=[];let ambiguous=0,reviewed=0,unverified=0,conflict=0,withContext=0;
 const seenFindings=new Set<string>();
 for(const pronoun of input.pronouns.items){canonical(pronoun.findingId,"findingId");if(seenFindings.has(pronoun.findingId))throw new RangeError("findingId pronominal duplicado.");seenFindings.add(pronoun.findingId);
  for(const candidate of pronoun.candidates as NarrativePronounDocumentTrailReport["items"][number]["candidates"]){canonical(candidate.entityId,"candidate.entityId");if(!Array.isArray(candidate.occurrences))throw new TypeError("Rastro pronominal de candidato inválido.");if(!candidate.candidateMentionVerified)continue;if(!candidate.occurrences.some((o:NarrativePronounDocumentTrailReport["items"][number]["candidates"][number]["occurrences"][number])=>o.exactCandidateMention&&o.documentId===pronoun.pronounDocumentId))throw new RangeError("La mención candidata exacta no está verificada en el documento del pronombre.");
   const exactPronounOccurrences=candidate.occurrences.filter((o:NarrativePronounDocumentTrailReport["items"][number]["candidates"][number]["occurrences"][number])=>o.exactCandidateMention&&o.documentId===pronoun.pronounDocumentId);const groupId=bindingByEntity.get(candidate.entityId);if(!groupId)throw new RangeError("Falta binding explícito del candidato pronominal a un grupo revisado.");const group=groups.get(groupId)!;
   const memberDocuments=new Set(group.memberScopedCharacterIds.map((id:string)=>{const c=characterById.get(id)!;return key(projectId,c.documentId,c.revision);}));
   if(!memberDocuments.has(key(projectId,pronoun.pronounDocumentId,candidate.occurrences.find((o:NarrativePronounDocumentTrailReport["items"][number]["candidates"][number]["occurrences"][number])=>o.exactCandidateMention)!.evidence.revision)))throw new RangeError("El grupo enlazado no contiene el documento y revisión de la mención candidata.");const descriptiveTrail=descriptiveByEntity.get(candidate.entityId);const occurrences=(descriptiveTrail?.occurrences??[]).filter((o:NarrativeDescriptiveTrailOccurrence)=>o.documentId!==pronoun.pronounDocumentId);
   for(const o of occurrences as readonly NarrativeDescriptiveTrailOccurrence[]){const matchingSnapshot=snapshots.get(key(projectId,o.documentId,o.evidence.revision));if(!matchingSnapshot||!memberDocuments.has(key(projectId,o.documentId,o.evidence.revision)))throw new RangeError("La mención descriptiva no está cubierta por un miembro del grupo enlazado.");}
   if(occurrences.length)withContext++;
   if(occurrences.some((o:NarrativeDescriptiveTrailOccurrence)=>o.status==="ambiguous"))ambiguous++;
   const identityContextStatus=group.status==="identity-conflict"?"identity-conflict" as const:group.status==="reviewed-continuity"?"reviewed-group-context" as const:"unverified-group-context" as const;
   if(identityContextStatus==="identity-conflict")conflict++;else if(identityContextStatus==="reviewed-group-context")reviewed++;else unverified++;
   items.push(Object.freeze({findingId:pronoun.findingId,pronounDocumentId:pronoun.pronounDocumentId,candidateEntityId:candidate.entityId,candidateMentionVerified:true,identityContextStatus,continuityGroupId:groupId,pronounOccurrences:Object.freeze(exactPronounOccurrences.map((o:NarrativePronounDocumentTrailReport["items"][number]["candidates"][number]["occurrences"][number])=>Object.freeze({documentId:o.documentId,documentOrder:o.documentOrder,evidence:Object.freeze({...o.evidence})}))),descriptiveOccurrences:Object.freeze(occurrences.map((o:NarrativeDescriptiveTrailOccurrence)=>Object.freeze({...o,evidence:Object.freeze({...o.evidence}),reviewIds:Object.freeze([...o.reviewIds])}))),contextResolutionStatus:"not-confirmed"}));
  }
 }
 return Object.freeze({version:NARRATIVE_CROSS_DOCUMENT_REFERENCE_CONTEXT_VERSION,projectId,items:Object.freeze(items),counts:Object.freeze({pronounCandidates:items.length,withDescriptiveContext:withContext,withoutDescriptiveContext:items.length-withContext,ambiguousDescriptiveOccurrences:ambiguous,reviewedGroupContexts:reviewed,unverifiedGroupContexts:unverified,identityConflictContexts:conflict}),limitations:Object.freeze(["El cruce descriptivo-pronominal usa únicamente el mismo entityId upstream y un binding explícito al grupo de continuidad; no se empareja por forma, nombre o similitud.", "El grupo revisado aporta contexto documental, no demuestra que el pronombre tenga como antecedente una descripción de otro documento.", "Las menciones ambiguas se conservan como ambiguas y nunca se elevan a supported.", "Los grupos unlinked e identity-conflict se exponen con estados distintos y no se presentan como continuidad limpia.", "Las apariciones de documentos distintos son contexto longitudinal, nunca antecedentes pronominales nuevos.", "Las menciones pronominales exactas verificadas se devuelven con evidencia y orden documental para conservar la trazabilidad del candidato.", "Todos los resultados permanecen not-confirmed; no se fusionan identidades ni se resuelve correferencia."])});
}
