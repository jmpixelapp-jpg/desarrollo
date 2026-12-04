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
/** Locale-independent UTF-16 ordering for reproducible reports across runtimes. */
function compareCanonicalIds(left: string, right: string): number {
 return left < right ? -1 : left > right ? 1 : 0;
}
function requireId(value: unknown, field: string): asserts value is string {
 if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>512) throw new TypeError(field+" debe ser un identificador canónico.");
}
function freezeEvidence(e: TextEvidence): TextEvidence {
 return Object.freeze({
  projectId:e.projectId,
  documentId:e.documentId,
  revision:e.revision,
  start:e.start,
  end:e.end,
  excerpt:e.excerpt,
  ...(e.page===undefined?{}:{page:e.page}),
  ...(e.chapterId===undefined?{}:{chapterId:e.chapterId}),
  ...(e.blockId===undefined?{}:{blockId:e.blockId})
 });
}
function validateEvidence(e: TextEvidence, snapshot: DocumentSnapshot, field: string): void {
 if(!e||e.projectId!==snapshot.projectId||e.documentId!==snapshot.documentId||e.revision!==snapshot.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>snapshot.text.length||
 typeof e.excerpt!=="string") throw new RangeError(field+" no coincide con el texto y revisión del documento.");
 const splitsSurrogatePair=(offset:number)=>offset>0&&offset<snapshot.text.length&&
  snapshot.text.charCodeAt(offset-1)>=0xd800&&snapshot.text.charCodeAt(offset-1)<=0xdbff&&
  snapshot.text.charCodeAt(offset)>=0xdc00&&snapshot.text.charCodeAt(offset)<=0xdfff;
 if(splitsSurrogatePair(e.start)||splitsSurrogatePair(e.end))
  throw new RangeError(field+" divide un par sustituto UTF-16.");
 if(snapshot.text.slice(e.start,e.end)!==e.excerpt)
  throw new RangeError(field+" no coincide con el texto y revisión del documento.");
}
/** Registra decisiones humanas interdocumentales; nunca crea una fusión de entidades. */
export function auditNarrativeCrossDocumentIdentityReviews(input: {
 readonly work: NarrativeWorkContextReport;
 readonly snapshots: readonly DocumentSnapshot[];
 readonly decisions: readonly NarrativeCrossDocumentIdentityDecision[];
}): NarrativeCrossDocumentIdentityReviewReport {
 if(!input?.work||!Array.isArray(input.snapshots)||!Array.isArray(input.decisions)) throw new TypeError("Se requieren contexto de obra, snapshots y decisiones.");
 if(input.decisions.length>MAX_NARRATIVE_CROSS_DOCUMENT_IDENTITY_DECISIONS) throw new RangeError("La cantidad de decisiones excede el presupuesto del informe.");
 const projectId=input.work.projectId; requireId(projectId,"projectId");
 const snapshots=new Map<string,DocumentSnapshot>();
 for(const snapshot of input.snapshots){if(!snapshot||snapshot.projectId!==projectId||snapshots.has(snapshot.documentId)) throw new RangeError("Snapshots incompatibles o duplicados."); snapshots.set(snapshot.documentId,snapshot);}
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
   evidence:Object.freeze([freezeEvidence(d.leftEvidence),freezeEvidence(d.rightEvidence)]) as readonly [TextEvidence,TextEvidence],reviewStatus:"human-review-declared" as const}));
 }
 links.sort((a,b)=>compareCanonicalIds(a.decisionId,b.decisionId));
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

export const NARRATIVE_CROSS_DOCUMENT_IDENTITY_CONSENSUS_VERSION = "0.1.0" as const;
export const NARRATIVE_CROSS_DOCUMENT_IDENTITY_REQUIRED_REVIEWERS = 2 as const;
export const MAX_NARRATIVE_CROSS_DOCUMENT_IDENTITY_DECISIONS = 10_000;

export type NarrativeCrossDocumentIdentityConsensusStatus =
 | "pending-independent-review"
 | "consensus-same-entity"
 | "consensus-different-entities"
 | "consensus-undetermined"
 | "requires-adjudication";

export interface NarrativeCrossDocumentIdentityConsensusPair {
 readonly leftScopedCharacterId: string;
 readonly rightScopedCharacterId: string;
 readonly status: NarrativeCrossDocumentIdentityConsensusStatus;
 readonly reviewerCount: number;
 readonly requiredReviewerCount: typeof NARRATIVE_CROSS_DOCUMENT_IDENTITY_REQUIRED_REVIEWERS;
 readonly decisions: readonly NarrativeCrossDocumentIdentityLink[];
 /** Consensus is editorial evidence only; the product must never merge IDs automatically. */
 readonly entityMergeAllowed: false;
}

export interface NarrativeCrossDocumentIdentityConsensusReport {
 readonly version: typeof NARRATIVE_CROSS_DOCUMENT_IDENTITY_CONSENSUS_VERSION;
 readonly projectId: string;
 readonly pairs: readonly NarrativeCrossDocumentIdentityConsensusPair[];
 readonly counts: Readonly<{
  pairCount: number;
  pendingIndependentReview: number;
  consensusSameEntity: number;
  consensusDifferentEntities: number;
  consensusUndetermined: number;
  requiresAdjudication: number;
 }>;
 readonly limitations: readonly string[];
}

/**
 * Aggregates independent human declarations for cross-document character identity.
 * A single review remains pending; two or more distinct reviewers must agree.
 * Disagreement is never resolved by majority vote and never triggers an entity merge.
 */
export function auditNarrativeCrossDocumentIdentityReviewConsensus(input: {
 readonly work: NarrativeWorkContextReport;
 readonly snapshots: readonly DocumentSnapshot[];
 readonly decisions: readonly NarrativeCrossDocumentIdentityDecision[];
}): NarrativeCrossDocumentIdentityConsensusReport {
 if(!input?.work||!Array.isArray(input.snapshots)||!Array.isArray(input.decisions)) {
  throw new TypeError("Se requieren contexto de obra, snapshots y decisiones.");
 }
 if(input.decisions.length>MAX_NARRATIVE_CROSS_DOCUMENT_IDENTITY_DECISIONS) {
  throw new RangeError("La cantidad de decisiones excede el presupuesto del informe.");
 }
 const projectId=input.work.projectId;
 requireId(projectId,"projectId");
 const snapshots=new Map<string,DocumentSnapshot>();
 for(const snapshot of input.snapshots) {
  if(!snapshot||snapshot.projectId!==projectId||typeof snapshot.documentId!=="string"||
     snapshots.has(snapshot.documentId)) {
   throw new RangeError("Snapshots incompatibles o duplicados.");
  }
  snapshots.set(snapshot.documentId,snapshot);
 }
 if(!Array.isArray(input.work.characters)) throw new TypeError("El contexto de obra debe contener una lista de personajes.");
 const characters=new Map(input.work.characters.map(character=>[character.scopedCharacterId,character]));
 if(characters.size!==input.work.characters.length) {
  throw new RangeError("El contexto de obra contiene IDs de personaje aislados duplicados.");
 }

 const decisionIds=new Set<string>();
 const groups=new Map<string,{
  leftScopedCharacterId:string;
  rightScopedCharacterId:string;
  reviewerIds:Set<string>;
  decisions:NarrativeCrossDocumentIdentityLink[];
 }>();

 for(const [index,d] of input.decisions.entries()) {
  if(!d||typeof d!=="object") throw new TypeError("Decisión inválida en índice "+index+".");
  requireId(d.decisionId,"decisionId");
  requireId(d.leftScopedCharacterId,"leftScopedCharacterId");
  requireId(d.rightScopedCharacterId,"rightScopedCharacterId");
  requireId(d.reviewerId,"reviewerId");
  requireId(d.reviewReference,"reviewReference");
  if(d.decisionSource!=="human") throw new TypeError("decisionSource debe declarar explícitamente human.");
  if(decisionIds.has(d.decisionId)) throw new RangeError("decisionId duplicado.");
  decisionIds.add(d.decisionId);
  if(d.leftScopedCharacterId===d.rightScopedCharacterId) {
   throw new RangeError("La revisión debe comparar dos personajes documentales distintos.");
  }
  if(!["same-entity","different-entities","undetermined"].includes(d.status)) {
   throw new TypeError("Estado de decisión no admitido.");
  }
  const left=characters.get(d.leftScopedCharacterId);
  const right=characters.get(d.rightScopedCharacterId);
  if(!left||!right) throw new RangeError("La decisión referencia un personaje que no está en el contexto de obra.");
  if(left.documentId===right.documentId) {
   throw new RangeError("La revisión interdocumental requiere documentos distintos.");
  }
  const leftSnapshot=snapshots.get(left.documentId);
  const rightSnapshot=snapshots.get(right.documentId);
  if(!leftSnapshot||!rightSnapshot||leftSnapshot.revision!==left.revision||
     rightSnapshot.revision!==right.revision) {
   throw new RangeError("Falta el snapshot exacto de uno de los personajes.");
  }
  validateEvidence(d.leftEvidence,leftSnapshot,"leftEvidence");
  validateEvidence(d.rightEvidence,rightSnapshot,"rightEvidence");

  const orderedIds=[d.leftScopedCharacterId,d.rightScopedCharacterId].sort(compareCanonicalIds);
  const pairKey=JSON.stringify(orderedIds);
  let group=groups.get(pairKey);
  if(!group) {
   group={
    leftScopedCharacterId:orderedIds[0]!,
    rightScopedCharacterId:orderedIds[1]!,
    reviewerIds:new Set<string>(),
    decisions:[]
   };
   groups.set(pairKey,group);
  }
  if(group.reviewerIds.has(d.reviewerId)) {
   throw new RangeError("Un mismo revisor no puede emitir dos decisiones para el mismo par, aunque invierta el orden.");
  }
  group.reviewerIds.add(d.reviewerId);

  const originalLink:NarrativeCrossDocumentIdentityLink=Object.freeze({
   decisionId:d.decisionId,
   leftScopedCharacterId:left.scopedCharacterId,
   rightScopedCharacterId:right.scopedCharacterId,
   leftDocumentId:left.documentId,
   rightDocumentId:right.documentId,
   status:d.status,
   reviewerId:d.reviewerId,
   reviewReference:d.reviewReference,
   evidence:Object.freeze([freezeEvidence(d.leftEvidence),freezeEvidence(d.rightEvidence)]) as readonly [TextEvidence,TextEvidence],
   reviewStatus:"human-review-declared" as const
  });
  const normalizedLink=originalLink.leftScopedCharacterId===group.leftScopedCharacterId
   ? originalLink
   : Object.freeze({
      ...originalLink,
      leftScopedCharacterId:originalLink.rightScopedCharacterId,
      rightScopedCharacterId:originalLink.leftScopedCharacterId,
      leftDocumentId:originalLink.rightDocumentId,
      rightDocumentId:originalLink.leftDocumentId,
      evidence:Object.freeze([originalLink.evidence[1],originalLink.evidence[0]]) as readonly [TextEvidence,TextEvidence]
     });
  group.decisions.push(normalizedLink);
 }

 const pairs:NarrativeCrossDocumentIdentityConsensusPair[]=[...groups.values()]
  .map(group=>{
   const decisions=[...group.decisions].sort((a,b)=>
    compareCanonicalIds(a.reviewerId,b.reviewerId)||compareCanonicalIds(a.decisionId,b.decisionId)
   );
   let status:NarrativeCrossDocumentIdentityConsensusStatus;
   if(group.reviewerIds.size<NARRATIVE_CROSS_DOCUMENT_IDENTITY_REQUIRED_REVIEWERS) {
    status="pending-independent-review";
   } else {
    const declaredStatuses=new Set(decisions.map(decision=>decision.status));
    if(declaredStatuses.size!==1) status="requires-adjudication";
    else {
     const onlyStatus=decisions[0]!.status;
     status=onlyStatus==="same-entity"?"consensus-same-entity"
      :onlyStatus==="different-entities"?"consensus-different-entities"
      :"consensus-undetermined";
    }
   }
   return Object.freeze({
    leftScopedCharacterId:group.leftScopedCharacterId,
    rightScopedCharacterId:group.rightScopedCharacterId,
    status,
    reviewerCount:group.reviewerIds.size,
    requiredReviewerCount:NARRATIVE_CROSS_DOCUMENT_IDENTITY_REQUIRED_REVIEWERS,
    decisions:Object.freeze(decisions),
    entityMergeAllowed:false as const
   });
  })
  .sort((a,b)=>
   compareCanonicalIds(a.leftScopedCharacterId,b.leftScopedCharacterId)||
   compareCanonicalIds(a.rightScopedCharacterId,b.rightScopedCharacterId)
  );

 const countStatus=(status:NarrativeCrossDocumentIdentityConsensusStatus)=>pairs.filter(pair=>pair.status===status).length;
 return Object.freeze({
  version:NARRATIVE_CROSS_DOCUMENT_IDENTITY_CONSENSUS_VERSION,
  projectId,
  pairs:Object.freeze(pairs),
  counts:Object.freeze({
   pairCount:pairs.length,
   pendingIndependentReview:countStatus("pending-independent-review"),
   consensusSameEntity:countStatus("consensus-same-entity"),
   consensusDifferentEntities:countStatus("consensus-different-entities"),
   consensusUndetermined:countStatus("consensus-undetermined"),
   requiresAdjudication:countStatus("requires-adjudication")
  }),
  limitations:Object.freeze([
   "El quorum requiere dos IDs de revisor distintos por par; sus identidades y competencias siguen siendo declaraciones no autenticadas.",
   "Una única decisión nunca se presenta como consenso; queda pendiente de revisión independiente.",
   "El desacuerdo no se resuelve por mayoría. El par queda en requires-adjudication hasta recibir una adjudicación externa al módulo.",
   "El consenso undetermined conserva explícitamente la incertidumbre y no equivale a different-entities.",
   "Ningún consenso permite fusionar personajes, reescribir IDs, unir cronologías ni alterar el contexto de obra.",
   "Cada decisión conserva dos evidencias exactas, ligadas a los snapshots y revisiones indicados.",
   "La calidad editorial de las decisiones requiere revisión humana competente y gobierno del proyecto."
  ])
 });
}
