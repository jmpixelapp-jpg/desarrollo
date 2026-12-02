import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";
import type { NarrativeCharacterContextDossierReport, NarrativeCharacterContextDossier } from "./narrative-character-context-dossiers.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_CROSS_DOCUMENT_CHARACTER_DOSSIER_VERSION = "0.1.0" as const;
export interface NarrativeCharacterDossierBinding { readonly scopedCharacterId: string; readonly dossierEntityId: string; }
export interface NarrativeCrossDocumentCharacterGroup {
 readonly groupId: string;
 readonly status: "reviewed-continuity" | "identity-conflict" | "unlinked";
 readonly members: readonly Readonly<{scopedCharacterId:string;documentId:string;revision:number;dossier:NarrativeCharacterContextDossier|null}>[];
 readonly sharedRoleLabels: readonly string[];
 readonly relationSummaryAvailable: boolean;
 readonly eventEvidenceCount: number;
 readonly limitations: readonly string[];
}
export interface NarrativeCrossDocumentCharacterDossierReport {
 readonly version: typeof NARRATIVE_CROSS_DOCUMENT_CHARACTER_DOSSIER_VERSION;
 readonly projectId: string;
 readonly groups: readonly NarrativeCrossDocumentCharacterGroup[];
 readonly counts: Readonly<{groups:number;members:number;membersWithDossiers:number;membersWithoutDossiers:number;identityConflicts:number}>;
 readonly limitations: readonly string[];
}
function evidenceMatches(e:TextEvidence,documentId:string,revision:number,projectId:string):boolean{return !!e&&e.projectId===projectId&&e.documentId===documentId&&e.revision===revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;}
/** Une continuidad ya revisada con dossiers mediante mapeos explícitos; no empareja IDs por similitud. */
export function buildNarrativeCrossDocumentCharacterDossiers(input:{readonly work:NarrativeWorkContextReport;readonly continuity:NarrativeIdentityContinuityReport;readonly dossiers:NarrativeCharacterContextDossierReport;readonly bindings:readonly NarrativeCharacterDossierBinding[]}):NarrativeCrossDocumentCharacterDossierReport{
 if(!input?.work||!input.continuity||!input.dossiers||!Array.isArray(input.bindings)||input.work.projectId!==input.continuity.projectId||input.work.projectId!==input.dossiers.projectId||input.dossiers.version!=="0.1.0"||input.continuity.version!=="0.1.0"||!Array.isArray(input.continuity.groups)||!Array.isArray(input.dossiers.dossiers))throw new RangeError("Work, continuidad y dossiers deben pertenecer al mismo proyecto.");
 const characters=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));if(characters.size!==input.work.characters.length)throw new RangeError("IDs aislados duplicados en contexto de obra.");
 const dossierById=new Map(input.dossiers.dossiers.map(d=>[d.entityId,d]));if(dossierById.size!==input.dossiers.dossiers.length)throw new RangeError("Dossiers con entityId duplicado.");
 const continuityMembers=new Set<string>();for(const group of input.continuity.groups){if(!["reviewed-continuity","identity-conflict","unlinked"].includes(group.status)||!Array.isArray(group.memberScopedCharacterIds)||group.memberScopedCharacterIds.length===0)throw new RangeError("Grupo de continuidad inválido.");for(const id of group.memberScopedCharacterIds){if(!characters.has(id)||continuityMembers.has(id))throw new RangeError("La continuidad contiene un miembro inexistente o repetido.");continuityMembers.add(id);}}if(continuityMembers.size!==characters.size)throw new RangeError("La continuidad no cubre exactamente los personajes del contexto de obra.");
 const bindingByCharacter=new Map<string,NarrativeCharacterContextDossier>();const usedDossiers=new Set<string>();
 for(const binding of input.bindings){
  if(!binding||typeof binding.scopedCharacterId!=="string"||typeof binding.dossierEntityId!=="string"||!binding.scopedCharacterId.trim()||!binding.dossierEntityId.trim())throw new TypeError("Binding explícito inválido.");
  const character=characters.get(binding.scopedCharacterId),dossier=dossierById.get(binding.dossierEntityId);if(!character||!dossier)throw new RangeError("Binding refiere un personaje o dossier inexistente.");
  if(bindingByCharacter.has(binding.scopedCharacterId)||usedDossiers.has(binding.dossierEntityId))throw new RangeError("Binding duplicado: cada personaje y dossier solo puede aparecer una vez.");
  for(const occurrence of dossier.roleTimeline?.occurrences??[])if(!evidenceMatches(occurrence.claim.evidence,character.documentId,character.revision,input.work.projectId))throw new RangeError("Evidencia de rol no corresponde al documento y revisión del personaje vinculado.");
  for(const transition of dossier.roleTimeline?.transitions??[])for(const e of [transition.fromEvidence,transition.toEvidence])if(!evidenceMatches(e,character.documentId,character.revision,input.work.projectId))throw new RangeError("Evidencia de transición de rol incompatible con el personaje vinculado.");
  for(const event of dossier.events)if(!evidenceMatches(event.eventEvidence,character.documentId,character.revision,input.work.projectId))throw new RangeError("La evidencia del acontecimiento debe pertenecer al mismo documento y revisión del personaje vinculado.");
  bindingByCharacter.set(binding.scopedCharacterId,dossier);usedDossiers.add(binding.dossierEntityId);
 }
 const groups=input.continuity.groups.map(group=>{
  const members=group.memberScopedCharacterIds.map((id:string)=>{const c=characters.get(id);if(!c)throw new RangeError("Grupo de continuidad referencia personaje inexistente.");return Object.freeze({scopedCharacterId:id,documentId:c.documentId,revision:c.revision,dossier:bindingByCharacter.get(id)??null});});
  const roleSets=members.map((m:typeof members[number])=>new Set((m.dossier?.roleTimeline?.occurrences??[]).filter((o:{ readonly claim: { readonly status: string; readonly roleLabel: string } })=>o.claim.status==="supported").map((o:{ readonly claim: { readonly status: string; readonly roleLabel: string } })=>o.claim.roleLabel.normalize("NFC").trim())));
  const sharedRoleLabels=roleSets.length>1? [...roleSets[0]!].filter(label=>roleSets.slice(1).every((set:Set<string>)=>set.has(label))).sort():[];
  return Object.freeze({groupId:group.groupId,status:group.status,members:Object.freeze(members),sharedRoleLabels:Object.freeze(sharedRoleLabels),
   relationSummaryAvailable:members.some((m:typeof members[number])=>(m.dossier?.relations.length??0)>0),eventEvidenceCount:members.reduce((n:number,m:typeof members[number])=>n+(m.dossier?.events.length??0),0),
   limitations:Object.freeze(["Las relaciones se muestran solo como disponibilidad de resumen; este informe no verifica equivalencias de relationId ni comparte evidencia de relación entre documentos.",
    "Las etiquetas de rol coincidentes son coincidencias literales NFC, no equivalencias semánticas ni traducciones.",
    "Cada dossier se adjunta mediante binding explícito; no se deduce el enlace entre entityId y scopedCharacterId.",
    "La evidencia de roles y acontecimientos se verifica contra documento y revisión del miembro; los resúmenes de relaciones no exponen aquí sus spans originales.",
    "Los grupos identity-conflict no deben interpretarse como continuidad aceptada aunque incluyan enlaces same-entity revisados."])});
 }).sort((a,b)=>a.groupId.localeCompare(b.groupId));
 const members=groups.reduce((n:number,g:typeof groups[number])=>n+g.members.length,0),membersWithDossiers=groups.reduce((n:number,g:typeof groups[number])=>n+g.members.filter((m:typeof g.members[number])=>m.dossier!==null).length,0);
 return Object.freeze({version:NARRATIVE_CROSS_DOCUMENT_CHARACTER_DOSSIER_VERSION,projectId:input.work.projectId,groups:Object.freeze(groups),
  counts:Object.freeze({groups:groups.length,members,membersWithDossiers,membersWithoutDossiers:members-membersWithDossiers,identityConflicts:groups.filter(g=>g.status==="identity-conflict").length}),
  limitations:Object.freeze(["La continuidad procede exclusivamente del informe de decisiones explícitas revisadas.",
   "Los bindings entre personajes aislados y dossiers deben ser suministrados explícitamente; no se emparejan IDs automáticamente.",
   "No se fusionan personajes ni se confirma continuidad narrativa; se presenta una vista integrada y auditable.",
   "La comparación de roles es literal y no resuelve sinonimia, polisemia o traducción.",
   "Los fixtures sintéticos no constituyen validación lingüística humana."])});
}