import type {MultilingualDocumentInterpretationLedger} from "./multilingual-document-interpretation-ledger.js";

export const MULTILINGUAL_INTERPRETATION_COVERAGE_AUDIT_VERSION="0.1.0" as const;
export type InterpretationCoverageChannel="predicate-frame"|"entity-mention"|"event-participant"|"clause-relation"|"participant-concordance"|"operator-pair";
export interface PropositionCoverage {
 readonly propositionId:string;
 readonly channels:Readonly<Record<InterpretationCoverageChannel,"annotated"|"no-annotation">>;
 readonly missingChannels:readonly InterpretationCoverageChannel[];
 readonly annotationCount:number;
 readonly relationIds:readonly string[];
 readonly evidenceSpanCount:number;
}
export interface MultilingualInterpretationCoverageReport {
 readonly version:typeof MULTILINGUAL_INTERPRETATION_COVERAGE_AUDIT_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:MultilingualDocumentInterpretationLedger["language"];
 readonly propositions:readonly PropositionCoverage[];
 readonly channels:Readonly<Record<InterpretationCoverageChannel,Readonly<{annotatedPropositions:number;unannotatedPropositions:number;coverageRatio:number;annotationItems:number}>>>;
 readonly counts:Readonly<{propositions:number;propositionsWithAllChannelsAnnotated:number;propositionsWithNoChannelAnnotations:number;propositionsWithPartialChannelAnnotations:number;annotationItems:number;distinctEvidenceSpans:number}>;
 readonly provenance:Readonly<{entityMentions:Readonly<{synthetic:number;humanAuthored:number}>;eventParticipants:Readonly<{synthetic:number;humanAuthored:number}>}>;
 readonly limitations:readonly string[];
}
const CHANNELS:readonly InterpretationCoverageChannel[]=["predicate-frame","entity-mention","event-participant","clause-relation","participant-concordance","operator-pair"];
function spanKey(e:{projectId:string;documentId:string;revision:number;start:number;end:number;excerpt:string}):string{
 return JSON.stringify([e.projectId,e.documentId,e.revision,e.start,e.end,e.excerpt]);
}
/**
 * Reports annotation coverage over an already validated document ledger.
 * Missing annotation is never interpreted as semantic absence or a negative finding.
 */
export function auditMultilingualInterpretationCoverage(input:{readonly ledger:MultilingualDocumentInterpretationLedger}):MultilingualInterpretationCoverageReport{
 const ledger=input?.ledger;
 if(!ledger||ledger.version!=="0.1.0"||!Array.isArray(ledger.propositions)||!ledger.projectId||!ledger.documentId||
  !Number.isSafeInteger(ledger.revision)||ledger.revision<0)throw new TypeError("Se requiere un ledger documental compatible.");
 const provenanceCounts=ledger.counts;
 const countKeys=["propositions","entityMentions","eventParticipants","participantConcordances","operatorPairs","propositionsWithOperators",
  "syntheticEntityMentions","humanAuthoredEntityMentions","syntheticEventParticipants","humanAuthoredEventParticipants"] as const;
 if(!provenanceCounts||!countKeys.every(k=>Number.isSafeInteger(provenanceCounts[k])&&provenanceCounts[k]>=0))
  throw new TypeError("El ledger contiene conteos agregados o de procedencia inválidos.");
 if(provenanceCounts.propositions!==ledger.propositions.length)
  throw new RangeError("El conteo de proposiciones no coincide con el contenido del ledger.");
 const seen=new Set<string>();
 const channelCounts=Object.fromEntries(CHANNELS.map(c=>[c,{annotatedPropositions:0,unannotatedPropositions:0,annotationItems:0}])) as Record<InterpretationCoverageChannel,{annotatedPropositions:number;unannotatedPropositions:number;annotationItems:number}>;
 const spans=new Set<string>(),propositions:PropositionCoverage[]=[];
 let all=0,none=0,partial=0,totalItems=0,entityTotal=0,eventTotal=0,concordanceTotal=0,operatorTotal=0,propositionsWithOperators=0;
 let syntheticEntityTotal=0,humanEntityTotal=0,syntheticEventTotal=0,humanEventTotal=0;
 for(const p of ledger.propositions){
  if(!p||typeof p.propositionId!=="string"||!p.propositionId||p.propositionId.trim()!==p.propositionId||seen.has(p.propositionId))
   throw new TypeError("El ledger contiene propositionId vacío o duplicado.");
  seen.add(p.propositionId);
  const frame=!!p.frame?.frame;
  const entities=p.entityMentions?.length??0,events=p.eventParticipants?.length??0,relations=p.clauseRelations?.length??0;
  const concordances=p.participantConcordances?.length??0,operators=p.frame?.operatorPairs?.length??0;
  entityTotal+=entities;eventTotal+=events;concordanceTotal+=concordances;operatorTotal+=operators;if(operators>0)propositionsWithOperators++;
  for(const mention of p.entityMentions??[]){
   if(!mention||!(mention.annotationOrigin==="human-authored"||mention.annotationOrigin==="synthetic-test"))
    throw new TypeError("La mención de entidad carece de una procedencia válida.");
   if(mention.annotationOrigin==="synthetic-test")syntheticEntityTotal++;
   else humanEntityTotal++;
  }
  for(const participant of p.eventParticipants??[]){
   const origins=participant?.annotationOrigins;
   if(!Array.isArray(origins)||origins.length===0||
    !origins.every((origin:string)=>origin==="human-authored"||origin==="synthetic-test")||
    new Set(origins).size!==origins.length)
    throw new TypeError("El participante de evento carece de procedencia válida o contiene procedencias duplicadas.");
   if(origins.includes("synthetic-test"))syntheticEventTotal++;
   else humanEventTotal++;
  }
  const items:Record<InterpretationCoverageChannel,number>={"predicate-frame":frame?1:0,"entity-mention":entities,
   "event-participant":events,"clause-relation":relations,"participant-concordance":concordances,"operator-pair":operators};
  const channels=Object.fromEntries(CHANNELS.map(c=>[c,items[c]>0?"annotated":"no-annotation"])) as Record<InterpretationCoverageChannel,"annotated"|"no-annotation">;
  const missingChannels=CHANNELS.filter(c=>items[c]===0);
  const annotationCount=CHANNELS.reduce((n,c)=>n+items[c],0);totalItems+=annotationCount;
  if(missingChannels.length===0)all++;else if(missingChannels.length===CHANNELS.length)none++;else partial++;
  for(const c of CHANNELS){if(items[c]>0)channelCounts[c].annotatedPropositions++;else channelCounts[c].unannotatedPropositions++;channelCounts[c].annotationItems+=items[c];}
  const relationIds:string[]=[...new Set<string>((p.clauseRelations??[]).map((r:{readonly relationId:string})=>r.relationId))].sort();
  const localSpans=new Set<string>();
  const add=(e:{projectId:string;documentId:string;revision:number;start:number;end:number;excerpt:string}|undefined)=>{if(e&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&typeof e.excerpt==="string"){const key=spanKey(e);localSpans.add(key);spans.add(key);}};
  add(p.evidence);for(const m of p.entityMentions??[])add(m.evidence);
  for(const e of p.eventParticipants??[]){add(e.eventEvidence);add(e.mentionEvidence);}
  for(const r of p.clauseRelations??[]){add(r.relationEvidence);add(r.connectiveEvidence);}
  for(const c of p.participantConcordances??[]){add(c.mentionEvidence);add(c.eventEvidence);}
  propositions.push(Object.freeze({propositionId:p.propositionId,channels:Object.freeze(channels),missingChannels:Object.freeze(missingChannels),
   annotationCount,relationIds:Object.freeze(relationIds),evidenceSpanCount:localSpans.size}));
 }
 if(provenanceCounts.entityMentions!==entityTotal||provenanceCounts.eventParticipants!==eventTotal||
  provenanceCounts.participantConcordances!==concordanceTotal||provenanceCounts.operatorPairs!==operatorTotal||
  provenanceCounts.propositionsWithOperators!==propositionsWithOperators||
  provenanceCounts.syntheticEntityMentions!==syntheticEntityTotal||provenanceCounts.humanAuthoredEntityMentions!==humanEntityTotal||
  provenanceCounts.syntheticEventParticipants!==syntheticEventTotal||provenanceCounts.humanAuthoredEventParticipants!==humanEventTotal)
  throw new RangeError("Los conteos agregados no coinciden con las anotaciones del ledger.");
 propositions.sort((a,b)=>a.propositionId.localeCompare(b.propositionId));
 const channels=Object.fromEntries(CHANNELS.map(c=>{const v=channelCounts[c];return [c,Object.freeze({...v,coverageRatio:propositions.length?v.annotatedPropositions/propositions.length:0})];})) as MultilingualInterpretationCoverageReport["channels"];
 return Object.freeze({version:MULTILINGUAL_INTERPRETATION_COVERAGE_AUDIT_VERSION,projectId:ledger.projectId,documentId:ledger.documentId,
  revision:ledger.revision,language:ledger.language,propositions:Object.freeze(propositions),channels:Object.freeze(channels),
  counts:Object.freeze({propositions:propositions.length,propositionsWithAllChannelsAnnotated:all,propositionsWithNoChannelAnnotations:none,
   propositionsWithPartialChannelAnnotations:partial,annotationItems:totalItems,distinctEvidenceSpans:spans.size}),
  provenance:Object.freeze({entityMentions:Object.freeze({synthetic:provenanceCounts.syntheticEntityMentions,humanAuthored:provenanceCounts.humanAuthoredEntityMentions}),
   eventParticipants:Object.freeze({synthetic:provenanceCounts.syntheticEventParticipants,humanAuthored:provenanceCounts.humanAuthoredEventParticipants})}),
  limitations:Object.freeze(["Este informe mide presencia de anotaciones en un ledger ya construido; no analiza el texto fuente ni crea interpretaciones.",
   "Un canal sin anotaciones indica falta de anotación en la entrada y no indica ausencia del fenómeno lingüístico o semántico.",
   "La cobertura de todos los canales no implica que las etiquetas sean correctas, completas o adjudicadas.",
   "Los canales no son igualmente obligatorios para toda proposición; las proporciones son descriptivas y no una puntuación de calidad.",
   "Los spans se deduplican por snapshot, offsets y texto exacto; su coincidencia no prueba equivalencia semántica.",
   "La procedencia y el estatus de las anotaciones se conservan en los informes de origen y no se convierten aquí en validación humana.",
   "Los datos sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
