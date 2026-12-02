import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {proposeMultilingualClauseFragments} from "./multilingual-clause-fragment-candidates.js";
import {scanMultilingualVerbalFormCandidates} from "./multilingual-verbal-form-candidates.js";
import {scanMultilingualNegationCandidates} from "./multilingual-negation-candidates.js";
import {scanMultilingualModalityCandidates,type ModalityCandidateKind} from "./multilingual-modality-candidates.js";

export const MULTILINGUAL_FRAGMENT_CUE_AUDIT_VERSION="0.1.0" as const;
export type FragmentCueKind="verbal-form"|"negation"|"possibility"|"obligation"|"permission";
export interface FragmentCue {readonly cueId:string;readonly kind:FragmentCueKind;readonly lexeme:string;readonly evidence:TextEvidence;}
export interface FragmentCueCoLocation {readonly relationId:string;readonly fragmentCandidateId:string;readonly side:"left"|"right";readonly fragmentEvidence:TextEvidence;readonly cues:readonly FragmentCue[];readonly kinds:readonly FragmentCueKind[];readonly status:"co-location-only-no-structure-or-scope";}
export interface MultilingualFragmentCueAuditReport {readonly version:typeof MULTILINGUAL_FRAGMENT_CUE_AUDIT_VERSION;readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];readonly relations:readonly FragmentCueCoLocation[];readonly unassigned:readonly FragmentCue[];readonly counts:Readonly<{fragmentHypotheses:number;relations:number;verbalForms:number;negationCues:number;modalityCues:number;coLocatedCues:number;unassignedCues:number;fragmentsWithMultipleCueKinds:number}>;readonly limitations:readonly string[];}
function inside(span:TextEvidence,outer:TextEvidence):boolean{return span.start>=outer.start&&span.end<=outer.end;}
/** Audits literal co-location of verbal, negation and modality candidates in fragment hypotheses. */
export function auditMultilingualFragmentCues(snapshot:DocumentSnapshot):MultilingualFragmentCueAuditReport{
 const fragments=proposeMultilingualClauseFragments(snapshot);
 const verbs=scanMultilingualVerbalFormCandidates(snapshot).candidates;
 const negations=scanMultilingualNegationCandidates(snapshot).candidates;
 const modalities=scanMultilingualModalityCandidates(snapshot).candidates;
 const cues:FragmentCue[]=[
  ...verbs.map(x=>({cueId:x.candidateId,kind:"verbal-form" as const,lexeme:x.lexeme,evidence:x.evidence})),
  ...negations.map(x=>({cueId:x.candidateId,kind:"negation" as const,lexeme:x.lexeme,evidence:x.evidence})),
  ...modalities.map(x=>({cueId:x.candidateId,kind:x.kind as ModalityCandidateKind,lexeme:x.lexeme,evidence:x.evidence}))
 ].sort((a,b)=>a.evidence.start-b.evidence.start||a.evidence.end-b.evidence.end||a.kind.localeCompare(b.kind));
 const assigned=new Set<string>(),relations:FragmentCueCoLocation[]=[];
 for(const fragment of fragments.candidates){
  for(const [side,evidence] of [["left",fragment.leftFragment],["right",fragment.rightFragment]] as const){
   if(!evidence)continue;
   const contained=cues.filter(c=>inside(c.evidence,evidence));
   if(!contained.length)continue;
   contained.forEach(c=>assigned.add(c.cueId));
   const kinds=[...new Set(contained.map(c=>c.kind))].sort() as FragmentCueKind[];
   relations.push(Object.freeze({relationId:fragment.candidateId+":"+side,fragmentCandidateId:fragment.candidateId,side,fragmentEvidence:evidence,
    cues:Object.freeze(contained.map(c=>Object.freeze(c))),kinds:Object.freeze(kinds),status:"co-location-only-no-structure-or-scope"}));
  }
 }
 const unassigned=cues.filter(c=>!assigned.has(c.cueId));
 relations.sort((a,b)=>a.fragmentEvidence.start-b.fragmentEvidence.start||a.side.localeCompare(b.side));
 return Object.freeze({version:MULTILINGUAL_FRAGMENT_CUE_AUDIT_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language:snapshot.language,
  relations:Object.freeze(relations),unassigned:Object.freeze(unassigned.map(c=>Object.freeze(c))),
  counts:Object.freeze({fragmentHypotheses:fragments.candidates.length,relations:relations.length,verbalForms:verbs.length,negationCues:negations.length,modalityCues:modalities.length,
   coLocatedCues:assigned.size,unassignedCues:unassigned.length,fragmentsWithMultipleCueKinds:relations.filter(r=>r.kinds.length>1).length}),
  limitations:Object.freeze(["La relación solo agrupa coincidencias léxicas que caen dentro del mismo tramo textual generado por una hipótesis de fragmentación.",
   "Un tramo no es una cláusula validada y una forma verbal candidata no es necesariamente un predicado.",
   "La co-localización de negación y modalidad no determina alcance, polaridad, fuerza modal ni su interacción.",
   "No se infieren sujeto, argumentos, dependencia, agente, causalidad, referencia, intención ni valor de verdad.",
   "Las hipótesis solapadas pueden repetir un candidato en varias relaciones; no se selecciona una partición ganadora.",
   "Los candidatos no asociados están fuera de los tramos producidos, no necesariamente fuera de cualquier estructura lingüística.",
   "Los inventarios son originales, iniciales, incompletos y no validados por hablantes ni corpus humanos; no demuestran comprensión en 30 idiomas."])});
}
