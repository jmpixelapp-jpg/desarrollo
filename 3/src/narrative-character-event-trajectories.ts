import type { TextEvidence } from "./contracts.js";
import type { NarrativeDocumentContinuityReport } from "./narrative-document-continuity.js";
import type { NarrativeEventEntityLink, NarrativeEventEntityLinkReport } from "./narrative-event-entity-linking.js";

function isReadonlyArray<T>(value:unknown):value is readonly T[]{ return Array.isArray(value); }
function validEvidence(evidence:TextEvidence,projectId:string,documentId:string,revision:number):boolean{
  return !!evidence&&evidence.projectId===projectId&&evidence.documentId===documentId&&
    evidence.revision===revision&&Number.isSafeInteger(evidence.start)&&Number.isSafeInteger(evidence.end)&&
    evidence.start>=0&&evidence.end>evidence.start&&typeof evidence.excerpt==="string"&&
    evidence.excerpt.length===evidence.end-evidence.start;
}

export interface NarrativeCharacterEventTrajectoryDocument {
  readonly documentId:string;
  readonly documentOrder:number;
  readonly mentionEvidence:NarrativeDocumentContinuityReport["recurringCharacters"][number]["occurrences"][number]["evidence"];
  readonly annotationOrigin:"human-authored"|"synthetic-test"|"unspecified";
  readonly eventLinks:readonly Readonly<{
    eventId:string;
    status:"candidate"|"ambiguous";
    eventEvidence:NarrativeEventEntityLinkReport["links"][number]["eventEvidence"];
    annotationOrigin:"human-authored"|"synthetic-test"|"unspecified";
    semanticRole:"not-assessed";
  }>[];
}
export interface NarrativeCharacterEventTrajectory {
  readonly entityId:string;
  readonly identityStatus:"upstream-id-unverified";
  readonly documentOccurrences:readonly NarrativeCharacterEventTrajectoryDocument[];
  readonly eventLinkCount:number;
  readonly candidateEventLinkCount:number;
  readonly ambiguousEventLinkCount:number;
  readonly documentsWithoutEventLink:number;
}
/** Agrupa enlaces de evento por ID upstream y rango exacto de cada mención recurrente. */
export function buildNarrativeCharacterEventTrajectories(input:{
  readonly continuity:NarrativeDocumentContinuityReport;
  readonly eventLinks:readonly Readonly<{documentId:string;revision:number;report:NarrativeEventEntityLinkReport}>[];
}):readonly NarrativeCharacterEventTrajectory[]{
  if(!input||!input.continuity||!isReadonlyArray<Readonly<{documentId:string;revision:number;report:NarrativeEventEntityLinkReport}>>(input.eventLinks)) throw new TypeError("Se requieren continuidad y enlaces documentales.");
  const continuity=input.continuity;
  if(!isReadonlyArray<NarrativeDocumentContinuityReport["recurringCharacters"][number]>(continuity.recurringCharacters)||typeof continuity.projectId!=="string"||!continuity.projectId.trim())
    throw new TypeError("El informe de continuidad no contiene proyecto y personajes válidos.");
  const byDocument=new Map<string,NarrativeEventEntityLinkReport>();
  for(const item of input.eventLinks){
    if(!item||typeof item.documentId!=="string"||!item.documentId.trim()||
      !Number.isSafeInteger(item.revision)||item.revision<0||!item.report||
      item.report.projectId!==continuity.projectId||item.report.documentId!==item.documentId||
      item.report.revision!==item.revision||!isReadonlyArray<NarrativeEventEntityLink>(item.report.links)||byDocument.has(item.documentId))
      throw new RangeError("Cada informe de enlaces debe ser único y coincidir con proyecto, documento y revisión.");
    for(const link of item.report.links){
      if(!link||typeof link.eventId!=="string"||!link.eventId.trim()||
        (link.status!=="candidate"&&link.status!=="ambiguous")||
        link.semanticRole!=="not-assessed"||
        !["human-authored","synthetic-test","unspecified"].includes(link.annotationOrigin)||
        !validEvidence(link.eventEvidence,continuity.projectId,item.documentId,item.revision)||
        !validEvidence(link.mentionEvidence,continuity.projectId,item.documentId,item.revision))
        throw new RangeError("Un enlace contiene evidencia fuera del proyecto, documento o revisión declarados.");
    }
    byDocument.set(item.documentId,item.report);
  }
  const entityIds=new Set<string>();
  return Object.freeze(continuity.recurringCharacters.map(character=>{
    if(!character||typeof character.entityId!=="string"||!character.entityId.trim()||entityIds.has(character.entityId)||
      character.identityStatus!=="upstream-id-unverified"||!Array.isArray(character.occurrences))
      throw new TypeError("Personaje recurrente inválido o duplicado.");
    entityIds.add(character.entityId);
    const documentOccurrences=Object.freeze(character.occurrences.map(occurrence=>{
      if(!occurrence||typeof occurrence.documentId!=="string"||!Number.isSafeInteger(occurrence.documentOrder)||
        occurrence.documentOrder<0||!occurrence.evidence||!validEvidence(occurrence.evidence,continuity.projectId,occurrence.documentId,occurrence.evidence.revision)||
        !["human-authored","synthetic-test","unspecified"].includes(occurrence.annotationOrigin))
        throw new RangeError("La aparición del personaje no contiene evidencia documental y procedencia coherentes.");
      const report=byDocument.get(occurrence.documentId);
      if(report&&report.revision!==occurrence.evidence.revision)
        throw new RangeError("La aparición y el informe de eventos pertenecen a revisiones distintas.");
      const eventLinks=Object.freeze((report?.links??[])
        .filter(link=>link.entityId===character.entityId&&
          link.mentionEvidence.projectId===occurrence.evidence.projectId&&
          link.mentionEvidence.documentId===occurrence.evidence.documentId&&
          link.mentionEvidence.revision===occurrence.evidence.revision&&
          link.mentionEvidence.start===occurrence.evidence.start&&
          link.mentionEvidence.end===occurrence.evidence.end&&
          link.mentionEvidence.excerpt===occurrence.evidence.excerpt)
        .map(link=>Object.freeze({eventId:link.eventId,status:link.status,eventEvidence:link.eventEvidence,
          annotationOrigin:link.annotationOrigin,semanticRole:link.semanticRole})));
      return Object.freeze({documentId:occurrence.documentId,documentOrder:occurrence.documentOrder,
        mentionEvidence:occurrence.evidence,annotationOrigin:occurrence.annotationOrigin,eventLinks});
    }));
    const links=documentOccurrences.flatMap(item=>item.eventLinks);
    return Object.freeze({entityId:character.entityId,identityStatus:character.identityStatus,documentOccurrences,
      eventLinkCount:links.length,candidateEventLinkCount:links.filter(link=>link.status==="candidate").length,
      ambiguousEventLinkCount:links.filter(link=>link.status==="ambiguous").length,
      documentsWithoutEventLink:documentOccurrences.filter(item=>item.eventLinks.length===0).length});
  }));
}
