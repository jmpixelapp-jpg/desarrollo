import type { NarrativeDocumentContinuityReport } from "./narrative-document-continuity.js";
import type { NarrativeEventEntityLinkReport } from "./narrative-event-entity-linking.js";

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
  readonly eventLinks:readonly Readonly<{documentId:string;report:NarrativeEventEntityLinkReport}>[];
}):readonly NarrativeCharacterEventTrajectory[]{
  if(!input||!input.continuity||!Array.isArray(input.eventLinks)) throw new TypeError("Se requieren continuidad y enlaces documentales.");
  const byDocument=new Map(input.eventLinks.map(item=>[item.documentId,item.report]));
  return Object.freeze(input.continuity.recurringCharacters.map(character=>{
    const documentOccurrences=Object.freeze(character.occurrences.map(occurrence=>{
      const report=byDocument.get(occurrence.documentId);
      const eventLinks=Object.freeze((report?.links??[])
        .filter(link=>link.entityId===character.entityId&&
          link.mentionEvidence.start===occurrence.evidence.start&&
          link.mentionEvidence.end===occurrence.evidence.end)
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
