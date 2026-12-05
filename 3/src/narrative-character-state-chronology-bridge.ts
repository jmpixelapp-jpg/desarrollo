import type { NarrativeWorkChronologySynthesisReport } from "./narrative-work-chronology-synthesis.js";
import type { NarrativeCharacterStateSynthesisReport } from "./narrative-character-state-synthesis.js";

export const NARRATIVE_CHARACTER_STATE_CHRONOLOGY_BRIDGE_VERSION="0.1.0" as const;
export interface CharacterStateChronologyFacetLink {
 readonly continuityGroupId:string; readonly timelineId:string; readonly checkpointDocumentId:string;
 readonly eventId:string; readonly facetKind:string; readonly itemIds:readonly string[];
 readonly evidenceDocumentId:string; readonly evidenceRevision:number;
 readonly incomingTemporalRelationIds:readonly string[]; readonly outgoingTemporalRelationIds:readonly string[];
 readonly participatesInPrecedenceCycle:boolean; readonly cycleRelationIds:readonly string[];
}
export interface CharacterStateChronologyTrackLink {
 readonly continuityGroupId:string; readonly timelineId:string;
 readonly links:readonly CharacterStateChronologyFacetLink[];
 readonly crossKindEvidenceLinkCount:number;
}
export interface NarrativeCharacterStateChronologyBridgeReport {
 readonly version:typeof NARRATIVE_CHARACTER_STATE_CHRONOLOGY_BRIDGE_VERSION; readonly projectId:string;
 readonly tracks:readonly CharacterStateChronologyTrackLink[];
 readonly unmatchedEventIds:readonly string[];
 readonly counts:Readonly<{tracks:number;facets:number;linkedFacets:number;unmatchedFacets:number;facetsInPrecedenceCycles:number;crossKindEvidenceLinks:number;distinctTemporalRelations:number}>;
 readonly limitations:readonly string[];
}
const KINDS=["knowledge-observation","goal-decision-signal","action-review","character-impact"] as const;
function canonicalId(value:unknown):value is string{return typeof value==="string"&&value.length>0&&value.trim()===value&&value.length<=256;}
/** Adds temporal context to existing character-state facets through their explicit eventId. */
export function buildNarrativeCharacterStateChronologyBridge(input:{
 readonly chronology:NarrativeWorkChronologySynthesisReport;
 readonly characterStates:NarrativeCharacterStateSynthesisReport;
}):NarrativeCharacterStateChronologyBridgeReport {
 const {chronology,characterStates}=input??{};
 if(!chronology||chronology.version!=="0.1.0"||!Array.isArray(chronology.eventIndex)||!Array.isArray(chronology.edges)||!Array.isArray(chronology.precedenceCycles)||
 !characterStates||characterStates.version!=="0.1.0"||!Array.isArray(characterStates.tracks)) throw new TypeError("Compatible chronology and character-state reports are required.");
 if(chronology.projectId!==characterStates.projectId) throw new RangeError("Reports belong to different projects.");
 const events=new Map<string,string>();
 const indexedIncoming=new Map<string,readonly string[]>(),indexedOutgoing=new Map<string,readonly string[]>();
 for(const event of chronology.eventIndex){
  if(!event||!canonicalId(event.eventId)||!canonicalId(event.documentId)||
    !Array.isArray(event.incomingRelationIds)||!Array.isArray(event.outgoingRelationIds)||
    !event.incomingRelationIds.every(canonicalId)||!event.outgoingRelationIds.every(canonicalId)||
    new Set(event.incomingRelationIds).size!==event.incomingRelationIds.length||
    new Set(event.outgoingRelationIds).size!==event.outgoingRelationIds.length)
   throw new TypeError("Invalid chronology event index entry.");
  if(events.has(event.eventId)) throw new RangeError("Duplicate eventId in chronology index.");
  events.set(event.eventId,event.documentId);
  indexedIncoming.set(event.eventId,event.incomingRelationIds);
  indexedOutgoing.set(event.eventId,event.outgoingRelationIds);
 }
 const incoming=new Map<string,string[]>(),outgoing=new Map<string,string[]>();
 const relationIds=new Set<string>(),edgeByRelationId=new Map<string,(typeof chronology.edges)[number]>();
 for(const edge of chronology.edges){
  if(!edge||!canonicalId(edge.relationId)||!canonicalId(edge.fromEventId)||!canonicalId(edge.toEventId)||
    !canonicalId(edge.fromDocumentId)||!canonicalId(edge.toDocumentId)||
    !events.has(edge.fromEventId)||!events.has(edge.toEventId)) throw new RangeError("Temporal edge references a missing or invalid event.");
  if(events.get(edge.fromEventId)!==edge.fromDocumentId||events.get(edge.toEventId)!==edge.toDocumentId) throw new RangeError("Temporal edge document does not match event index.");
  if(relationIds.has(edge.relationId)) throw new RangeError("Duplicate temporal relationId.");
  relationIds.add(edge.relationId);edgeByRelationId.set(edge.relationId,edge);
  outgoing.set(edge.fromEventId,[...(outgoing.get(edge.fromEventId)??[]),edge.relationId]);
  incoming.set(edge.toEventId,[...(incoming.get(edge.toEventId)??[]),edge.relationId]);
 }
 for(const eventId of events.keys()){
  const actualIn=[...(incoming.get(eventId)??[])].sort(),actualOut=[...(outgoing.get(eventId)??[])].sort();
  if(JSON.stringify(actualIn)!==JSON.stringify([...indexedIncoming.get(eventId)!].sort())||
     JSON.stringify(actualOut)!==JSON.stringify([...indexedOutgoing.get(eventId)!].sort()))
   throw new RangeError("Chronology event index relation lists do not match the edge set.");
 }
 const cycleRelations=new Set<string>();
 for(const cycle of chronology.precedenceCycles){
  if(!cycle||!Array.isArray(cycle.eventIds)||!Array.isArray(cycle.relationIds)||
    cycle.eventIds.length<2||cycle.relationIds.length!==cycle.eventIds.length-1||
    cycle.eventIds[0]!==cycle.eventIds.at(-1)||
    !cycle.eventIds.every((id:string)=>canonicalId(id)&&events.has(id))||
    !cycle.relationIds.every(canonicalId)||new Set(cycle.relationIds).size!==cycle.relationIds.length)
   throw new RangeError("Invalid precedence cycle metadata.");
  for(let i=0;i<cycle.relationIds.length;i++){
   const edge=edgeByRelationId.get(cycle.relationIds[i]!);
   if(!edge||edge.fromEventId!==cycle.eventIds[i]||edge.toEventId!==cycle.eventIds[i+1])
    throw new RangeError("Precedence cycle relation does not match its event path.");
   cycleRelations.add(edge.relationId);
  }
 }
 const tracks:CharacterStateChronologyTrackLink[]=[]; const unmatched=new Set<string>();
 const seenFacetIds=new Set<string>(); const usedRelations=new Set<string>();
 let facets=0,linkedFacets=0,facetsInCycles=0,crossKindEvidenceLinks=0;
 for(const track of characterStates.tracks){
  if(!track||!Array.isArray(track.checkpoints)) throw new TypeError("Invalid character-state track.");
  const links:CharacterStateChronologyFacetLink[]=[];
  for(const checkpoint of track.checkpoints){
   if(!checkpoint||!checkpoint.facetsByKind||!Array.isArray(checkpoint.evidenceLinks)) throw new TypeError("Invalid character-state checkpoint.");
   crossKindEvidenceLinks+=checkpoint.evidenceLinks.length;
   for(const kind of KINDS){
    const list=checkpoint.facetsByKind[kind];
    if(!Array.isArray(list)) throw new TypeError("Missing facet collection in checkpoint.");
    for(const facet of list){
     facets++;
     const identity=JSON.stringify([track.continuityGroupId,track.timelineId,facet.eventId,facet.kind,facet.itemIds,facet.evidence.documentId,facet.evidence.revision,facet.evidence.start,facet.evidence.end]);
     if(seenFacetIds.has(identity)) throw new RangeError("Duplicate character-state facet.");
     seenFacetIds.add(identity);
     if(facet.kind!==kind||facet.documentId!==checkpoint.documentId||facet.revision!==checkpoint.revision||facet.documentOrder!==checkpoint.documentOrder||
       facet.evidence.projectId!==chronology.projectId||facet.evidence.documentId!==facet.documentId||facet.evidence.revision!==facet.revision||
       !Number.isSafeInteger(facet.evidence.start)||!Number.isSafeInteger(facet.evidence.end)||facet.evidence.start<0||facet.evidence.end<=facet.evidence.start||
       typeof facet.evidence.excerpt!=="string"||facet.evidence.excerpt.length!==facet.evidence.end-facet.evidence.start)
       throw new RangeError("Facet evidence or checkpoint metadata is inconsistent.");
     const documentId=events.get(facet.eventId);
     if(documentId===undefined){unmatched.add(facet.eventId);continue;}
     if(documentId!==facet.documentId) throw new RangeError("Facet event belongs to a different document.");
     const ins=[...(incoming.get(facet.eventId)??[])].sort(),outs=[...(outgoing.get(facet.eventId)??[])].sort();
     const cycleRelationIds=[...new Set([...ins,...outs])].filter(id=>cycleRelations.has(id)).sort();
     [...ins,...outs].forEach(id=>usedRelations.add(id));
     if(cycleRelationIds.length)facetsInCycles++;
     links.push(Object.freeze({continuityGroupId:track.continuityGroupId,timelineId:track.timelineId,checkpointDocumentId:checkpoint.documentId,eventId:facet.eventId,facetKind:facet.kind,itemIds:Object.freeze([...facet.itemIds]),evidenceDocumentId:facet.evidence.documentId,evidenceRevision:facet.evidence.revision,incomingTemporalRelationIds:Object.freeze(ins),outgoingTemporalRelationIds:Object.freeze(outs),participatesInPrecedenceCycle:cycleRelationIds.length>0,cycleRelationIds:Object.freeze(cycleRelationIds)}));
     linkedFacets++;
    }
   }
  }
  links.sort((a,b)=>a.eventId.localeCompare(b.eventId)||a.facetKind.localeCompare(b.facetKind)||a.itemIds.join("|").localeCompare(b.itemIds.join("|")));
  tracks.push(Object.freeze({continuityGroupId:track.continuityGroupId,timelineId:track.timelineId,links:Object.freeze(links),crossKindEvidenceLinkCount:track.crossKindEvidenceLinkCount}));
 }
 tracks.sort((a,b)=>a.continuityGroupId.localeCompare(b.continuityGroupId)||a.timelineId.localeCompare(b.timelineId));
 const unmatchedEventIds=[...unmatched].sort();
 return Object.freeze({version:NARRATIVE_CHARACTER_STATE_CHRONOLOGY_BRIDGE_VERSION,projectId:chronology.projectId,tracks:Object.freeze(tracks),unmatchedEventIds:Object.freeze(unmatchedEventIds),
 counts:Object.freeze({tracks:tracks.length,facets,linkedFacets,unmatchedFacets:facets-linkedFacets,facetsInPrecedenceCycles:facetsInCycles,crossKindEvidenceLinks,distinctTemporalRelations:usedRelations.size}),
 limitations:Object.freeze(["The bridge uses only the explicit eventId already attached to each character-state facet.","Event links add temporal context; they do not prove that a temporal relation caused a character-state change.","Candidate and ambiguous relations retain their original status; cycle participation is a review signal.","Evidence and checkpoint document/revision must agree; no event is inferred from textual proximity.","Cross-kind evidence links remain exact-evidence associations, not causal or psychological explanations."])});
}