import type { NarrativeWorkChronologySynthesisReport } from "./narrative-work-chronology-synthesis.js";
import type { NarrativeCharacterKnowledgeEvolutionReport } from "./narrative-character-knowledge-evolution.js";

export const NARRATIVE_KNOWLEDGE_CHRONOLOGY_BRIDGE_VERSION = "0.1.0" as const;
function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}
export interface NarrativeKnowledgeChronologyLink {
 readonly entryId:string; readonly sourceEventId:string; readonly documentId:string;
 readonly incomingRelationIds:readonly string[]; readonly outgoingRelationIds:readonly string[];
 readonly relationIds:readonly string[]; readonly participatesInPrecedenceCycle:boolean;
 readonly cycleRelationIds:readonly string[];
}
export interface NarrativeKnowledgeChronologyBridgeReport {
 readonly version:typeof NARRATIVE_KNOWLEDGE_CHRONOLOGY_BRIDGE_VERSION; readonly projectId:string;
 readonly links:readonly NarrativeKnowledgeChronologyLink[]; readonly unlinkedEntryIds:readonly string[];
 readonly counts:Readonly<{knowledgeEntries:number;linkedEntries:number;unlinkedEntries:number;entriesInPrecedenceCycles:number;distinctTemporalRelations:number}>;
 readonly limitations:readonly string[];
}
/** Relaciona conocimiento con eventos solo mediante sourceEventId explícito. */
export function buildNarrativeKnowledgeChronologyBridge(input:{
 readonly chronology:NarrativeWorkChronologySynthesisReport;
 readonly evolution:NarrativeCharacterKnowledgeEvolutionReport;
}):NarrativeKnowledgeChronologyBridgeReport {
 const {chronology,evolution}=input??{};
 if(!chronology||chronology.version!=="0.1.0"||!Array.isArray(chronology.eventIndex)||!Array.isArray(chronology.edges)||!Array.isArray(chronology.precedenceCycles)||
 !evolution||evolution.version!=="0.1.0"||!Array.isArray(evolution.tracks)) throw new TypeError("Se requieren informes válidos.");
 if(chronology.projectId!==evolution.projectId) throw new RangeError("Los informes pertenecen a proyectos distintos.");
 const docs=new Map(chronology.eventIndex.map(e=>[e.eventId,e.documentId]));
 if(docs.size!==chronology.eventIndex.length) throw new RangeError("eventId duplicado en índice cronológico.");
 const incoming=new Map<string,string[]>(),outgoing=new Map<string,string[]>(),relationIdsSeen=new Set<string>();
 for(const edge of chronology.edges){
  if(!edge.relationId||relationIdsSeen.has(edge.relationId)) throw new RangeError("relationId vacío o duplicado en cronología.");
  relationIdsSeen.add(edge.relationId);
  if(!docs.has(edge.fromEventId)||!docs.has(edge.toEventId)) throw new RangeError("Relación temporal con eventos ausentes.");
  if(docs.get(edge.fromEventId)!==edge.fromDocumentId||docs.get(edge.toEventId)!==edge.toDocumentId) throw new RangeError("Documentos de relación no coinciden con índice.");
  outgoing.set(edge.fromEventId,[...(outgoing.get(edge.fromEventId)??[]),edge.relationId]);
  incoming.set(edge.toEventId,[...(incoming.get(edge.toEventId)??[]),edge.relationId]);
 }
 const cycleIds=new Set(chronology.precedenceCycles.flatMap(c=>c.relationIds));
 for(const id of cycleIds) if(!relationIdsSeen.has(id)) throw new RangeError("Ciclo cronológico referencia una relación inexistente.");
 const links:NarrativeKnowledgeChronologyLink[]=[],unlinked:string[]=[],seen=new Set<string>(),relations=new Set<string>();
 let knowledgeEntries=0;
 for(const track of evolution.tracks){if(track.domain!=="knowledge")continue;for(const entry of track.entries){
  knowledgeEntries++;if(seen.has(entry.entryId))throw new RangeError("entryId duplicado.");seen.add(entry.entryId);
  if(entry.evidence.projectId!==chronology.projectId||entry.evidence.documentId!==entry.documentId||entry.evidence.revision!==entry.revision)throw new RangeError("Evidencia de conocimiento incompatible.");
  if(!entry.sourceEventId){unlinked.push(entry.entryId);continue;}
  const documentId=docs.get(entry.sourceEventId);
  if(documentId===undefined)throw new RangeError("sourceEventId no existe en cronología.");
  if(documentId!==entry.documentId)throw new RangeError("sourceEventId pertenece a otro documento.");
  const ins=[...(incoming.get(entry.sourceEventId)??[])].sort(),outs=[...(outgoing.get(entry.sourceEventId)??[])].sort();
  const relationIds=[...new Set([...ins,...outs])].sort();relationIds.forEach(id=>relations.add(id));
  const cycleRelationIds=relationIds.filter(id=>cycleIds.has(id));
  links.push(Object.freeze({entryId:entry.entryId,sourceEventId:entry.sourceEventId,documentId,incomingRelationIds:Object.freeze(ins),outgoingRelationIds:Object.freeze(outs),relationIds:Object.freeze(relationIds),participatesInPrecedenceCycle:cycleRelationIds.length>0,cycleRelationIds:Object.freeze(cycleRelationIds)}));
 }}
 links.sort((a,b)=>compareOrdinal(a.entryId,b.entryId));unlinked.sort(compareOrdinal);
 return Object.freeze({version:NARRATIVE_KNOWLEDGE_CHRONOLOGY_BRIDGE_VERSION,projectId:chronology.projectId,links:Object.freeze(links),unlinkedEntryIds:Object.freeze(unlinked),
 counts:Object.freeze({knowledgeEntries,linkedEntries:links.length,unlinkedEntries:unlinked.length,entriesInPrecedenceCycles:links.filter(x=>x.participatesInPrecedenceCycle).length,distinctTemporalRelations:relations.size}),
 limitations:Object.freeze(["Solo vincula sourceEventId explícitos; no infiere qué acontecimiento originó una adquisición de conocimiento.","Las relaciones temporales no demuestran cuándo un personaje supo, comprendió, creyó o recordó una proposición.","Los estados candidate y ambiguous se conservan; los ciclos son alertas de revisión.","El orden editorial y chronologyOrder no se sustituyen entre sí.","Las entradas sin sourceEventId quedan enumeradas sin inventar correspondencias."])});
}