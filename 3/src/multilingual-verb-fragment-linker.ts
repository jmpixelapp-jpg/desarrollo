import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {proposeMultilingualClauseFragments,type ClauseFragmentCandidate} from "./multilingual-clause-fragment-candidates.js";
import {scanMultilingualVerbalFormCandidates,type VerbalFormCandidate} from "./multilingual-verbal-form-candidates.js";

export const MULTILINGUAL_VERB_FRAGMENT_LINKER_VERSION="0.1.0" as const;
export interface VerbFragmentLink {readonly linkId:string;readonly fragmentCandidateId:string;readonly side:"left"|"right";readonly fragmentEvidence:TextEvidence;readonly verbalCandidateIds:readonly string[];readonly verbalEvidence:readonly TextEvidence[];readonly status:"co-location-only-not-predicate-link";}
export interface UnassignedVerbalCandidate {readonly candidateId:string;readonly evidence:TextEvidence;readonly reason:"outside-fragment-hypotheses";}
export interface MultilingualVerbFragmentLinkReport {readonly version:typeof MULTILINGUAL_VERB_FRAGMENT_LINKER_VERSION;readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];readonly links:readonly VerbFragmentLink[];readonly unassigned:readonly UnassignedVerbalCandidate[];readonly counts:Readonly<{verbalCandidates:number;fragmentHypotheses:number;links:number;linkedVerbCandidates:number;unassignedVerbCandidates:number;fragmentsWithNoVerbalCandidates:number}>;readonly limitations:readonly string[];}
function contains(outer:TextEvidence,inner:TextEvidence):boolean{return inner.start>=outer.start&&inner.end<=outer.end;}
/** Associates surface verb-form candidates with geometrically overlapping text fragments only. */
export function linkMultilingualVerbalFormsToFragments(snapshot:DocumentSnapshot):MultilingualVerbFragmentLinkReport{
 const verbs=scanMultilingualVerbalFormCandidates(snapshot),fragments=proposeMultilingualClauseFragments(snapshot);
 const links:VerbFragmentLink[]=[],assigned=new Set<string>();let fragmentsWithNoVerbalCandidates=0;
 const orderedVerbs=[...verbs.candidates].sort((a,b)=>a.evidence.start-b.evidence.start||a.evidence.end-b.evidence.end||a.candidateId.localeCompare(b.candidateId));
 const lowerBoundStart=(offset:number):number=>{
  let low=0,high=orderedVerbs.length;
  while(low<high){const middle=(low+high)>>>1;if(orderedVerbs[middle]!.evidence.start<offset)low=middle+1;else high=middle;}
  return low;
 };
 for(const fragment of fragments.candidates){
  const sides:[ "left"|"right",TextEvidence|undefined][]=[["left",fragment.leftFragment],["right",fragment.rightFragment]];
  for(const [side,evidence] of sides){
   if(!evidence)continue;
   const matches:VerbalFormCandidate[]=[];
   for(let i=lowerBoundStart(evidence.start);i<orderedVerbs.length&&orderedVerbs[i]!.evidence.start<evidence.end;i++){
    const candidate=orderedVerbs[i]!;
    if(contains(evidence,candidate.evidence))matches.push(candidate);
   }
   if(matches.length===0){fragmentsWithNoVerbalCandidates++;continue;}
   for(const match of matches)assigned.add(match.candidateId);
   links.push(Object.freeze({linkId:fragment.candidateId+":"+side,fragmentCandidateId:fragment.candidateId,side,fragmentEvidence:evidence,
    verbalCandidateIds:Object.freeze(matches.map(v=>v.candidateId)),verbalEvidence:Object.freeze(matches.map(v=>v.evidence)),
    status:"co-location-only-not-predicate-link"}));
  }
 }
 const unassigned:UnassignedVerbalCandidate[]=verbs.candidates.filter(v=>!assigned.has(v.candidateId)).map(v=>Object.freeze({candidateId:v.candidateId,evidence:v.evidence,reason:"outside-fragment-hypotheses" as const}));
 links.sort((a,b)=>a.fragmentEvidence.start-b.fragmentEvidence.start||a.side.localeCompare(b.side));
 return Object.freeze({version:MULTILINGUAL_VERB_FRAGMENT_LINKER_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language:snapshot.language,
  links:Object.freeze(links),unassigned:Object.freeze(unassigned),counts:Object.freeze({verbalCandidates:verbs.candidates.length,fragmentHypotheses:fragments.candidates.length,links:links.length,
   linkedVerbCandidates:assigned.size,unassignedVerbCandidates:unassigned.length,fragmentsWithNoVerbalCandidates}),
  limitations:Object.freeze(["El enlace solo expresa que una forma verbal candidata cae dentro del tramo textual de un fragmento hipotético.",
   "Los fragmentos proceden de conectores superficiales o puntuación y no son cláusulas identificadas.",
   "La coincidencia verbal no confirma categoría gramatical ni función predicativa en contexto.",
   "No se determina qué verbo gobierna una cláusula, ni sujeto, argumentos, dependencia, alcance o relación semántica.",
   "Un candidato puede quedar asociado a más de un fragmento cuando las hipótesis se solapan; el informe conserva esos enlaces sin elegir uno.",
   "Los candidatos no asociados solo están fuera de los tramos fragmentarios generados; no se concluye que sean irrelevantes.",
   "La calidad depende de inventarios iniciales y no representa comprensión validada de ningún idioma."])});
}
