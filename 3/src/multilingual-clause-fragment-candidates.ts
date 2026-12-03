import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {segmentMultilingualSentenceUnits, type MultilingualSentenceSegmentationReport} from "./multilingual-sentence-units.js";
import {scanMultilingualConnectiveCandidates,type ConnectiveCandidate,type MultilingualConnectiveCandidateReport} from "./multilingual-connective-candidates.js";

export const MULTILINGUAL_CLAUSE_FRAGMENT_CANDIDATES_VERSION="0.1.0" as const;
export const MAX_CLAUSE_FRAGMENT_CANDIDATES=100_000;
export interface ClauseFragmentCandidate {
 readonly candidateId:string;readonly unitId:string;readonly triggerId:string;
 readonly triggerKind:"connective"|"punctuation";
 readonly triggerEvidence:TextEvidence;
 readonly leftFragment?:TextEvidence;readonly rightFragment?:TextEvidence;
 readonly status:"fragment-boundary-hypothesis-not-clause";
}
export interface MultilingualClauseFragmentCandidateReport {
 readonly version:typeof MULTILINGUAL_CLAUSE_FRAGMENT_CANDIDATES_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly candidates:readonly ClauseFragmentCandidate[];
 readonly counts:Readonly<{units:number;connectiveTriggers:number;punctuationTriggers:number;withTwoFragments:number;oneSidedTriggers:number}>;
 readonly limitations:readonly string[];
}
function ev(s:DocumentSnapshot,start:number,end:number):TextEvidence{return Object.freeze({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)});}
const FRAGMENT_SEPARATORS=new Set([",",";",":","，","、","；","：","،","؛"]);
function isNumericSeparator(text:string,index:number):boolean{
 return (text[index]===","||text[index]===":")&&index>0&&index+1<text.length&&
  /\p{N}/u.test(text[index-1]!)&&/\p{N}/u.test(text[index+1]!);
}
function trimSpan(s:DocumentSnapshot,start:number,end:number):TextEvidence|undefined{
 const edgePunctuation=new Set([".",",",";",":","!","?","。","，","、","；","：","！","？","؟","،","؛","۔","।","॥","…"]);
 while(start<end&&(/\s/u.test(s.text[start]!)||edgePunctuation.has(s.text[start]!)))start++;
 while(end>start&&(/\s/u.test(s.text[end-1]!)||edgePunctuation.has(s.text[end-1]!)))end--;
 return end>start?ev(s,start,end):undefined;
}
function fromConnective(s:DocumentSnapshot,unitEvidence:TextEvidence,unitId:string,c:ConnectiveCandidate):ClauseFragmentCandidate{
 let leftStart=Math.max(unitEvidence.start,c.leftContext.start),rightEnd=Math.min(unitEvidence.end,c.rightContext.end);
 for(let i=leftStart;i<c.evidence.start;i++)if(FRAGMENT_SEPARATORS.has(s.text[i]!)&&!isNumericSeparator(s.text,i)){
  // Prefer content after an earlier separator, but retain the preceding phrase when the cue follows it immediately.
  if(trimSpan(s,i+1,c.evidence.start))leftStart=i+1;
 }
 for(let i=c.evidence.end;i<rightEnd;i++)if(FRAGMENT_SEPARATORS.has(s.text[i]!)&&!isNumericSeparator(s.text,i)){rightEnd=i;break;}
 const left=trimSpan(s,leftStart,c.evidence.start);
 const right=trimSpan(s,c.evidence.end,rightEnd);
 return Object.freeze({candidateId:"cue:"+c.candidateId,unitId,triggerId:c.candidateId,triggerKind:"connective",triggerEvidence:c.evidence,
  ...(left?{leftFragment:left}:{}),...(right?{rightFragment:right}:{}),status:"fragment-boundary-hypothesis-not-clause"});
}
/**
 * Produces inspectable fragment-boundary hypotheses around explicit cues.
 * These spans are not clause parses and must not be consumed as propositions.
 */
export function proposeMultilingualClauseFragments(snapshot:DocumentSnapshot,prepared?:{
 readonly sentenceUnits?:MultilingualSentenceSegmentationReport;
 readonly connectives?:MultilingualConnectiveCandidateReport;
}):MultilingualClauseFragmentCandidateReport{
 const unitsReport=prepared?.sentenceUnits??segmentMultilingualSentenceUnits(snapshot);
 const connectives=prepared?.connectives??scanMultilingualConnectiveCandidates(snapshot);
 if(unitsReport.projectId!==snapshot.projectId||unitsReport.documentId!==snapshot.documentId||unitsReport.revision!==snapshot.revision||unitsReport.language!==snapshot.language||
  connectives.projectId!==snapshot.projectId||connectives.documentId!==snapshot.documentId||connectives.revision!==snapshot.revision||connectives.language!==snapshot.language)
  throw new RangeError("Los informes preparados deben pertenecer al snapshot exacto.");
 const units=unitsReport;
 const candidates:ClauseFragmentCandidate[]=[];
 // Both collections are ordered by source offset: advance one cursor instead of
 // rescanning every connective for every sentence unit.
 let connectiveIndex=0;
 for(const unit of units.units){
  while(connectiveIndex<connectives.candidates.length&&connectives.candidates[connectiveIndex]!.evidence.end<=unit.evidence.start)connectiveIndex++;
  let cursor=connectiveIndex;
  while(cursor<connectives.candidates.length&&connectives.candidates[cursor]!.evidence.start<unit.evidence.end){
   const connective=connectives.candidates[cursor]!;
   if(connective.evidence.start>=unit.evidence.start&&connective.evidence.end<=unit.evidence.end){
    if(candidates.length>=MAX_CLAUSE_FRAGMENT_CANDIDATES)throw new RangeError("El análisis supera el límite de 100.000 hipótesis de fragmentos.");
    candidates.push(fromConnective(snapshot,unit.evidence,unit.unitId,connective));
   }
   cursor++;
  }
  connectiveIndex=cursor;
  for(let i=unit.evidence.start;i<unit.evidence.end;i++){
   const ch=snapshot.text[i]!;
   if(!FRAGMENT_SEPARATORS.has(ch))continue;
   // Numeric separators (decimal/thousands commas and clock/time colons) are not clause cues.
   if(isNumericSeparator(snapshot.text,i))continue;
   const trigger=ev(snapshot,i,i+1),left=trimSpan(snapshot,unit.evidence.start,i),right=trimSpan(snapshot,i+1,unit.evidence.end);
   if(candidates.length>=MAX_CLAUSE_FRAGMENT_CANDIDATES)throw new RangeError("El análisis supera el límite de 100.000 hipótesis de fragmentos.");
   candidates.push(Object.freeze({candidateId:"punct:"+snapshot.language+":"+i,unitId:unit.unitId,triggerId:"punct:"+i,
    triggerKind:"punctuation",triggerEvidence:trigger,...(left?{leftFragment:left}:{}),...(right?{rightFragment:right}:{}),
    status:"fragment-boundary-hypothesis-not-clause"}));
  }
 }
 candidates.sort((a,b)=>a.triggerEvidence.start-b.triggerEvidence.start||a.triggerKind.localeCompare(b.triggerKind));
 const connectiveTriggers=candidates.filter(c=>c.triggerKind==="connective").length,punctuationTriggers=candidates.length-connectiveTriggers;
 return Object.freeze({version:MULTILINGUAL_CLAUSE_FRAGMENT_CANDIDATES_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,
  revision:snapshot.revision,language:snapshot.language,candidates:Object.freeze(candidates),
  counts:Object.freeze({units:units.units.length,connectiveTriggers,punctuationTriggers,
   withTwoFragments:candidates.filter(c=>c.leftFragment&&c.rightFragment).length,
   oneSidedTriggers:candidates.filter(c=>!c.leftFragment||!c.rightFragment).length}),
  limitations:Object.freeze(["Los fragmentos son hipótesis geométricas basadas en conectores superficiales o puntuación; no son cláusulas ni proposiciones identificadas.",
   "La presencia de un conector no garantiza que funcione como nexo; puede ser homógrafo, marcador discursivo, parte de una expresión o uso no conectivo.",
   "Comas, punto y coma y dos puntos pueden separar elementos, incisos, citas, listas o segmentos tipográficos sin separar cláusulas.",
   "Los límites se restringen a cada unidad ortográfica previa; la segmentación de unidades puede ser aproximada.",
   "No se detectan predicados, sujetos, argumentos, dependencias, alcance, relaciones semánticas ni correferencia.",
   "No se fuerza una única partición: disparadores solapados generan hipótesis separadas.",
   "La cobertura depende de inventarios léxicos iniciales y no representa comprensión validada en 30 idiomas."])});
}
