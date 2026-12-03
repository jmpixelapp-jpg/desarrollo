import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_CROSS_DOCUMENT_IDENTITY_REVIEW_VERSION = "0.1.0" as const;
export interface NarrativeCrossDocumentIdentityDecision {
 readonly decisionId: string;
 readonly leftScopedCharacterId: string;
 readonly rightScopedCharacterId: string;
 readonly status: "same-entity" | "different-entities" | "undetermined";
 readonly decisionSource: "human";
 readonly reviewerId: string;
 readonly reviewReference: string;
 readonly leftEvidence: TextEvidence;
 readonly rightEvidence: TextEvidence;
}
export interface NarrativeCrossDocumentIdentityLink {
 readonly decisionId: string;
 readonly leftScopedCharacterId: string;
 readonly rightScopedCharacterId: string;
 readonly leftDocumentId: string;
 readonly rightDocumentId: string;
 readonly status: "same-entity" | "different-entities" | "undetermined";
 readonly reviewerId: string;
 readonly reviewReference: string;
 readonly evidence: readonly [TextEvidence, TextEvidence];
 readonly reviewStatus: "human-review-declared";
}
export interface NarrativeCrossDocumentIdentityReviewReport {
 readonly version: typeof NARRATIVE_CROSS_DOCUMENT_IDENTITY_REVIEW_VERSION;
 readonly projectId: string;
 readonly links: readonly NarrativeCrossDocumentIdentityLink[];
 readonly counts: Readonly<{sameEntity:number; differentEntities:number; undetermined:number}>;
 readonly limitations: readonly string[];
}
function requireId(value: unknown, field: string): asserts value is string {
 if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>512) throw new TypeError(field+" debe ser un identificador canónico.");
}
function splitsSurrogatePair(text:string,offset:number):boolean {
 if(offset<=0||offset>=text.length)return false;
 const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);
 return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;
}
function validateEvidence(e: TextEvidence, snapshot: DocumentSnapshot, field: string): void {
 if(!e||e.projectId!==snapshot.projectId||e.documentId!==snapshot.documentId||e.revision!==snapshot.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>snapshot.text.length||
 splitsSurrogatePair(snapshot.text,e.start)||splitsSurrogatePair(snapshot.text,e.end)||
 typeof e.excerpt!=="string"||snapshot.text.slice(e.start,e.end)!==e.excerpt) throw new RangeError(field+" no coincide con el texto y revisión del documento.");
}
/** Registra decisiones humanas interdocumentales; nunca crea una fusión de entidades. */
export function auditNarrativeCrossDocumentIdentityReviews(input: {
 readonly work: NarrativeWorkContextReport;
 readonly snapshots: readonly DocumentSnapshot[];
 readonly decisions: readonly NarrativeCrossDocumentIdentityDecision[];
}): NarrativeCrossDocumentIdentityReviewReport {
 if(!input?.work||!Array.isArray(input.snapshots)||!Array.isArray(input.decisions)) throw new TypeError("Se requieren contexto de obra, snapshots y decisiones.");
 const projectId=input.work.projectId; requireId(projectId,"projectId");
 const snapshots=new Map<string,DocumentSnapshot>();
 for(const [index,snapshot] of input.snapshots.entries()){
  if(!snapshot||typeof snapshot!=="object"||snapshot.projectId!==projectId)throw new RangeError("Todos los snapshots deben pertenecer al proyecto indicado.");
  requireId(snapshot.documentId,"snapshots["+index+"].documentId");
  if(!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||typeof snapshot.text!=="string")throw new TypeError("Cada snapshot debe contener revisión y texto válidos.");
  if(snapshots.has(snapshot.documentId))throw new RangeError("Snapshots incompatibles o duplicados.");
  snapshots.set(snapshot.documentId,snapshot);
 }
 const characters=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));
 if(characters.size!==input.work.characters.length) throw new RangeError("El contexto de obra contiene IDs de personaje aislados duplicados.");
 const decisionIds=new Set<string>(); const reviewedPairs=new Set<string>(); const links:NarrativeCrossDocumentIdentityLink[]=[];
 for(const [index,d] of input.decisions.entries()){
  if(!d||typeof d!=="object") throw new TypeError("Decisión inválida en índice "+index+".");
  requireId(d.decisionId,"decisionId"); requireId(d.leftScopedCharacterId,"leftScopedCharacterId"); requireId(d.rightScopedCharacterId,"rightScopedCharacterId");
  requireId(d.reviewerId,"reviewerId"); requireId(d.reviewReference,"reviewReference");
  if(d.decisionSource!=="human") throw new TypeError("decisionSource debe declarar explícitamente human.");
  if(decisionIds.has(d.decisionId)) throw new RangeError("decisionId duplicado."); decisionIds.add(d.decisionId);
  if(d.leftScopedCharacterId===d.rightScopedCharacterId) throw new RangeError("La revisión debe comparar dos personajes documentales distintos.");
  const pairKey=JSON.stringify([d.leftScopedCharacterId,d.rightScopedCharacterId].sort());
  if(reviewedPairs.has(pairKey)) throw new RangeError("El par de personajes ya tiene una decisión; no se admiten duplicados ni pares invertidos.");
  reviewedPairs.add(pairKey);
  const left=characters.get(d.leftScopedCharacterId),right=characters.get(d.rightScopedCharacterId);
  if(!left||!right) throw new RangeError("La decisión referencia un personaje que no está en el contexto de obra.");
  if(left.documentId===right.documentId) throw new RangeError("La revisión interdocumental requiere documentos distintos.");
  if(!["same-entity","different-entities","undetermined"].includes(d.status)) throw new TypeError("Estado de decisión no admitido.");
  const leftSnapshot=snapshots.get(left.documentId),rightSnapshot=snapshots.get(right.documentId);
  if(!leftSnapshot||!rightSnapshot||leftSnapshot.revision!==left.revision||rightSnapshot.revision!==right.revision) throw new RangeError("Falta el snapshot exacto de uno de los personajes.");
  validateEvidence(d.leftEvidence,leftSnapshot,"leftEvidence"); validateEvidence(d.rightEvidence,rightSnapshot,"rightEvidence");
  links.push(Object.freeze({decisionId:d.decisionId,leftScopedCharacterId:left.scopedCharacterId,rightScopedCharacterId:right.scopedCharacterId,
   leftDocumentId:left.documentId,rightDocumentId:right.documentId,status:d.status,reviewerId:d.reviewerId,reviewReference:d.reviewReference,
   evidence:Object.freeze([d.leftEvidence,d.rightEvidence]) as readonly [TextEvidence,TextEvidence],reviewStatus:"human-review-declared" as const}));
 }
 links.sort((a,b)=>a.decisionId.localeCompare(b.decisionId));
 return Object.freeze({version:NARRATIVE_CROSS_DOCUMENT_IDENTITY_REVIEW_VERSION,projectId,links:Object.freeze(links),
  counts:Object.freeze({sameEntity:links.filter(x=>x.status==="same-entity").length,differentEntities:links.filter(x=>x.status==="different-entities").length,undetermined:links.filter(x=>x.status==="undetermined").length}),
  limitations:Object.freeze(["El módulo registra decisiones declaradas como humanas por el productor; no autentica al revisor ni genera decisiones.",
   "same-entity es una decisión humana trazable, no una fusión destructiva de IDs ni una prueba matemática de identidad.",
   "different-entities y undetermined se conservan como decisiones distintas; undetermined no equivale a different-entities.",
   "Cada decisión requiere evidencia textual exacta de ambos documentos y revisiones.",
   "decisionSource, reviewerId y reviewReference son declaraciones del productor; reviewStatus no constituye autenticación de identidad ni certificación externa de la revisión.",
   "No se resuelven alias, homónimos, cambios de nombre ni identidad a partir de semejanza textual.",
   "El orden de documentos no implica cronología; el vínculo no crea relaciones temporales o causales.",
   "La ausencia de una decisión no significa que dos personajes sean distintos.",
   "La calidad de la decisión humana no se evalúa aquí; el resultado requiere gobierno editorial y auditoría externa."])});
}