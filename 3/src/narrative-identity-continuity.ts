import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { NarrativeCrossDocumentIdentityReviewReport } from "./narrative-cross-document-identity-review.js";

export const NARRATIVE_IDENTITY_CONTINUITY_VERSION = "0.1.0" as const;
export interface NarrativeIdentityContinuityGroup {
 readonly groupId: string;
 readonly memberScopedCharacterIds: readonly string[];
 readonly acceptedDecisionIds: readonly string[];
 readonly conflictingDecisionIds: readonly string[];
 readonly status: "reviewed-continuity" | "identity-conflict" | "unlinked";
}
export interface NarrativeIdentityContinuityReport {
 readonly version: typeof NARRATIVE_IDENTITY_CONTINUITY_VERSION;
 readonly projectId: string;
 readonly groups: readonly NarrativeIdentityContinuityGroup[];
 readonly unresolvedDecisionIds: readonly string[];
 readonly counts: Readonly<{groups:number; linkedCharacters:number; unlinkedCharacters:number; conflictingGroups:number; unresolvedDecisions:number}>;
 readonly limitations: readonly string[];
}
function requireCanonicalId(value:unknown,label:string):asserts value is string{
 if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>512)throw new TypeError(label+" debe ser un identificador canónico.");
}
function validateLinkEvidence(evidence:unknown,projectId:string,documentId:string,revision:number,label:string):void{
 if(!evidence||typeof evidence!=="object")throw new TypeError(label+" debe contener evidencia.");
 const e=evidence as {projectId?:unknown;documentId?:unknown;revision?:unknown;start?:unknown;end?:unknown;excerpt?:unknown};
 if(e.projectId!==projectId||e.documentId!==documentId||e.revision!==revision||
  !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||(e.start as number)<0||(e.end as number)<=(e.start as number)||
  typeof e.excerpt!=="string"||e.excerpt.length!==(e.end as number)-(e.start as number))
  throw new RangeError(label+" no corresponde al proyecto, documento, revisión y rango declarados.");
}
/** Agrupa solo enlaces same-entity declarados; conserva IDs y detecta contradicciones internas. */
export function buildNarrativeIdentityContinuity(input: {
 readonly work: NarrativeWorkContextReport;
 readonly review: NarrativeCrossDocumentIdentityReviewReport;
}): NarrativeIdentityContinuityReport {
 if(!input?.work||!input.review||input.work.projectId!==input.review.projectId) throw new RangeError("Contexto y revisión deben pertenecer al mismo proyecto.");
 if(input.review.version!=="0.1.0") throw new RangeError("La versión del informe de revisión de identidad no es compatible.");
 if(!input.review.counts||typeof input.review.counts!=="object") throw new TypeError("El informe de revisión no contiene contadores verificables.");
 const ids=input.work.characters.map(c=>c.scopedCharacterId);
 if(new Set(ids).size!==ids.length) throw new RangeError("El contexto de obra contiene IDs de personaje duplicados.");
 if(!Array.isArray(input.review.links)) throw new TypeError("El informe de revisión no contiene una lista de enlaces.");
 const characterById=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));
 const parent=new Map(ids.map(id=>[id,id]));
 const find=(id:string):string=>{let current=id;const path:string[]=[];while(true){const p=parent.get(current);if(p===undefined) throw new RangeError("La revisión referencia un personaje ausente del contexto de obra.");if(p===current)break;path.push(current);current=p;}for(const member of path)parent.set(member,current);return current;};
 const union=(a:string,b:string)=>{const ra=find(a),rb=find(b);if(ra===rb)return;const first=ra<rb?ra:rb,second=ra<rb?rb:ra;parent.set(second,first);};
 const observedCounts={sameEntity:0,differentEntities:0,undetermined:0};
 const decisionIds=new Set<string>(); const pairs=new Set<string>();
 for(const [index,link] of input.review.links.entries()){
  if(!link||typeof link!=="object")throw new TypeError("Enlace de revisión inválido en índice "+index+".");
  requireCanonicalId(link.decisionId,"decisionId");requireCanonicalId(link.leftScopedCharacterId,"leftScopedCharacterId");requireCanonicalId(link.rightScopedCharacterId,"rightScopedCharacterId");
  requireCanonicalId(link.reviewerId,"reviewerId");requireCanonicalId(link.reviewReference,"reviewReference");
  if(link.reviewStatus!=="human-review-declared") throw new RangeError("La revisión contiene un estado de revisión no admitido.");
  if(!["same-entity","different-entities","undetermined"].includes(link.status)) throw new TypeError("La revisión contiene un estado de identidad no admitido.");
  observedCounts[link.status==="same-entity"?"sameEntity":link.status==="different-entities"?"differentEntities":"undetermined"]++;
  if(decisionIds.has(link.decisionId)) throw new RangeError("decisionId duplicado en el informe de revisión."); decisionIds.add(link.decisionId);
  const pair=JSON.stringify([link.leftScopedCharacterId,link.rightScopedCharacterId].sort());
  if(pairs.has(pair)) throw new RangeError("El informe contiene más de una decisión para el mismo par."); pairs.add(pair);
  find(link.leftScopedCharacterId); find(link.rightScopedCharacterId);
  const left=characterById.get(link.leftScopedCharacterId)!;const right=characterById.get(link.rightScopedCharacterId)!;
  if(left.documentId===right.documentId||link.leftDocumentId!==left.documentId||link.rightDocumentId!==right.documentId) throw new RangeError("Los extremos documentales de la decisión no coinciden con los personajes inventariados.");
  if(!Array.isArray(link.evidence)||link.evidence.length!==2)throw new RangeError("Cada enlace debe conservar las dos evidencias documentales.");
  validateLinkEvidence(link.evidence[0],input.work.projectId,left.documentId,left.revision,"evidence[0]");
  validateLinkEvidence(link.evidence[1],input.work.projectId,right.documentId,right.revision,"evidence[1]");
  if(link.status==="same-entity") union(link.leftScopedCharacterId,link.rightScopedCharacterId);
 }
 for(const key of ["sameEntity","differentEntities","undetermined"] as const){
  if(!Number.isSafeInteger(input.review.counts[key])||input.review.counts[key]!==observedCounts[key])
   throw new RangeError("Los contadores del informe de revisión no coinciden con sus decisiones: "+key+".");
 }
 const members=new Map<string,string[]>();
 for(const id of ids){const root=find(id);const list=members.get(root)??[];list.push(id);members.set(root,list);}
 const acceptedByRoot=new Map<string,string[]>(); const conflictsByRoot=new Map<string,string[]>(); const unresolved:string[]=[];
 for(const link of input.review.links){
  const root=find(link.leftScopedCharacterId);
  if(link.status==="same-entity"){const list=acceptedByRoot.get(root)??[];list.push(link.decisionId);acceptedByRoot.set(root,list);}
  else if(link.status==="different-entities"&&find(link.leftScopedCharacterId)===find(link.rightScopedCharacterId)){const list=conflictsByRoot.get(root)??[];list.push(link.decisionId);conflictsByRoot.set(root,list);}
  else if(link.status==="undetermined") unresolved.push(link.decisionId);
 }
 const groups=[...members.entries()].map(([root,memberIds])=>{
  memberIds.sort();const accepted=(acceptedByRoot.get(root)??[]).sort();const conflicts=(conflictsByRoot.get(root)??[]).sort();
  const status=conflicts.length?"identity-conflict":memberIds.length>1?"reviewed-continuity":"unlinked";
  return Object.freeze({groupId:"identity-group:"+memberIds[0],memberScopedCharacterIds:Object.freeze(memberIds),acceptedDecisionIds:Object.freeze(accepted),conflictingDecisionIds:Object.freeze(conflicts),status});
 }).sort((a,b)=>a.groupId.localeCompare(b.groupId));
 const linkedCharacters=groups.filter(g=>g.status!=="unlinked").reduce((n,g)=>n+g.memberScopedCharacterIds.length,0);
 return Object.freeze({version:NARRATIVE_IDENTITY_CONTINUITY_VERSION,projectId:input.work.projectId,groups:Object.freeze(groups),
  unresolvedDecisionIds:Object.freeze(unresolved.sort()),
  counts:Object.freeze({groups:groups.length,linkedCharacters,unlinkedCharacters:ids.length-linkedCharacters,conflictingGroups:groups.filter(g=>g.status==="identity-conflict").length,unresolvedDecisions:unresolved.length}),
  limitations:Object.freeze(["Solo las decisiones same-entity declaradas en el informe de revisión conectan personajes; no se infiere identidad por texto ni por nombres.",
   "Los IDs originales por documento y revisión se conservan; los grupos son vistas derivadas y no sustituyen ni fusionan registros fuente.",
   "Una decisión different-entities dentro de un componente conectado genera identity-conflict y bloquea su interpretación como continuidad limpia.",
   "Las decisiones undetermined se conservan como pendientes y nunca conectan ni separan personajes.",
   "La transitividad de same-entity es una consolidación estructural de decisiones revisadas, no una verificación independiente de identidad.",
   "La integridad y autenticidad de las decisiones humanas depende del proceso editorial externo; este módulo no autentica revisores.",
   "Los grupos singleton no demuestran que el personaje sea único en la obra; solo indican ausencia de enlaces aceptados en esta entrada."])});
}