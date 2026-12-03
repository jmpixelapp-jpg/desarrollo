import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import type {PredicateFrameAnnotation} from "./multilingual-predicate-frame-audit.js";
import type {MultilingualClauseGraphReport} from "./multilingual-clause-graph-audit.js";

export const MULTILINGUAL_PROPOSITION_ENTITY_BRIDGE_VERSION="0.1.1" as const;
export interface PropositionEntityMentionAnnotation {
 readonly mentionId:string;
 readonly propositionId:string;
 readonly entityId:string;
 readonly evidence:TextEvidence;
 readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface PropositionEntityMentionFinding extends PropositionEntityMentionAnnotation {
 readonly entityLinkStatus:"explicit-id-only";
}
export interface PropositionEntityBridgeReport {
 readonly version:typeof MULTILINGUAL_PROPOSITION_ENTITY_BRIDGE_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly propositionEntityLinks:readonly PropositionEntityMentionFinding[];
 readonly entityContexts:readonly {readonly entityId:string;readonly propositionIds:readonly string[];readonly mentionIds:readonly string[]}[];
 readonly crossPropositionEntityIds:readonly string[];
 readonly counts:Readonly<{mentions:number;entities:number;propositionsWithEntities:number;entitiesAcrossMultiplePropositions:number;syntheticMentions:number;humanAuthoredMentions:number}>;
 readonly limitations:readonly string[];
}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function verify(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>s.text.length||
 (e.start>0&&e.start<s.text.length&&s.text.charCodeAt(e.start-1)>=0xd800&&s.text.charCodeAt(e.start-1)<=0xdbff&&s.text.charCodeAt(e.start)>=0xdc00&&s.text.charCodeAt(e.start)<=0xdfff)||
 (e.end>0&&e.end<s.text.length&&s.text.charCodeAt(e.end-1)>=0xd800&&s.text.charCodeAt(e.end-1)<=0xdbff&&s.text.charCodeAt(e.end)>=0xdc00&&s.text.charCodeAt(e.end)<=0xdfff)||
 typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)throw new RangeError(label+" no coincide exactamente con el snapshot.");
}
/** Links exact, explicitly annotated entity IDs to proposition spans; never resolves coreference. */
export function bridgeMultilingualPropositionsToEntities(input:{
 readonly snapshot:DocumentSnapshot;
 readonly graph:MultilingualClauseGraphReport;
 readonly frames:readonly PredicateFrameAnnotation[];
 readonly mentions:readonly PropositionEntityMentionAnnotation[];
}):PropositionEntityBridgeReport{
 const s=input?.snapshot,g=input?.graph,frames=input?.frames,mentions=input?.mentions;
 if(!s||!g||!Array.isArray(frames)||!Array.isArray(mentions)||!Array.isArray(g.propositionIds))throw new TypeError("Snapshot, grafo, marcos y menciones son obligatorios.");
 if(g.version!=="0.1.0"||g.projectId!==s.projectId||g.documentId!==s.documentId||g.revision!==s.revision)throw new RangeError("El grafo no corresponde al snapshot.");
 if(typeof s.text!=="string"||s.text.length>2_000_000||frames.length>20_000||g.propositionIds.length>20_000||mentions.length>100_000)
  throw new RangeError("El puente de entidades supera el límite de 2.000.000 unidades UTF-16, 20.000 marcos o 100.000 menciones.");
 const frameMap=new Map(frames.map(f=>[f.propositionId,f]));
 if(frameMap.size!==frames.length)throw new TypeError("Cada proposición debe tener un marco único.");
 const graphNodes=new Set(g.propositionIds);
 if(graphNodes.size!==frameMap.size||[...frameMap.keys()].some(id=>!graphNodes.has(id)))throw new RangeError("El inventario de marcos no coincide con los nodos del grafo.");
 const seen=new Set<string>(),findings:PropositionEntityMentionFinding[]=[];
 const entityMap=new Map<string,{propositions:Set<string>;mentions:string[]}>();
 let syntheticMentions=0,humanAuthoredMentions=0;
 for(const m of mentions){
  if(!m||!validId(m.mentionId)||seen.has(m.mentionId)||!validId(m.propositionId)||!validId(m.entityId)||
   !["human-authored","synthetic-test"].includes(m.annotationOrigin))throw new TypeError("Anotación de mención de entidad inválida o duplicada.");
  seen.add(m.mentionId);
  const frame=frameMap.get(m.propositionId);
  if(!frame)throw new RangeError("La mención apunta a una proposición sin marco.");
  verify(m.evidence,s,"evidence");
  if(m.evidence.start<frame.propositionEvidence.start||m.evidence.end>frame.propositionEvidence.end)
   throw new RangeError("La mención debe quedar dentro de la evidencia de su proposición.");
  const entry=entityMap.get(m.entityId)??{propositions:new Set<string>(),mentions:[]};
  entry.propositions.add(m.propositionId);entry.mentions.push(m.mentionId);entityMap.set(m.entityId,entry);
  if(m.annotationOrigin==="synthetic-test")syntheticMentions++;else humanAuthoredMentions++;
  findings.push(Object.freeze({...m,evidence:Object.freeze({...m.evidence}),entityLinkStatus:"explicit-id-only"}));
 }
 const entityContexts=[...entityMap.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([entityId,value])=>
  Object.freeze({entityId,propositionIds:Object.freeze([...value.propositions].sort()),mentionIds:Object.freeze([...value.mentions].sort())}));
 const crossPropositionEntityIds=entityContexts.filter(x=>x.propositionIds.length>1).map(x=>x.entityId);
 return Object.freeze({version:MULTILINGUAL_PROPOSITION_ENTITY_BRIDGE_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,
  propositionEntityLinks:Object.freeze(findings),entityContexts:Object.freeze(entityContexts),crossPropositionEntityIds:Object.freeze(crossPropositionEntityIds),
  counts:Object.freeze({mentions:findings.length,entities:entityContexts.length,propositionsWithEntities:new Set(findings.map(x=>x.propositionId)).size,
   entitiesAcrossMultiplePropositions:crossPropositionEntityIds.length,syntheticMentions,humanAuthoredMentions}),
  limitations:Object.freeze(["Los entityId se aceptan únicamente como IDs explícitos de anotación; no se resuelve identidad ni correferencia.",
   "Una misma entidad asociada a varias proposiciones significa repetición del mismo ID anotado, no prueba independiente de identidad real.",
   "Cada evidencia se verifica exactamente contra el snapshot y debe quedar dentro del span de la proposición anotada.",
   "El grafo aporta únicamente su inventario de proposiciones; este puente no propaga entidades por aristas ni infiere participación.",
   "No se deducen menciones omitidas, pronombres, alias, roles semánticos, agencia, causalidad ni cronología.",
   "Las menciones sintéticas no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
