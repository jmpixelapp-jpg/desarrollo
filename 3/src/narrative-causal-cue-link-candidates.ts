import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeSignalReport, NarrativeEventCandidate } from "./narrative-signal-analysis.js";
import type { MultilingualConnectiveCandidateReport, ConnectiveCandidate } from "./multilingual-connective-candidates.js";

export const NARRATIVE_CAUSAL_CUE_LINK_CANDIDATES_VERSION = "0.1.0" as const;
export interface NarrativeCausalCueLinkCandidate {
  readonly candidateId: string;
  readonly cueCandidateId: string;
  readonly cueEvidence: TextEvidence;
  readonly cueKind: "causal";
  readonly eventCandidateIds: readonly [string,string];
  readonly eventEvidence: readonly [TextEvidence,TextEvidence];
  readonly textualOrder: "first-event-before-second-event";
  readonly causalDirection: "not-inferred";
  readonly status: "requires-semantic-review";
}
export interface NarrativeCausalCueReview {
  readonly cueCandidateId: string;
  readonly cueEvidence: TextEvidence;
  readonly status: "paired-with-adjacent-event-candidates" | "no-two-event-context";
  readonly linkedCandidateId?: string;
}
export interface NarrativeCausalCueLinkCandidateReport {
  readonly version: typeof NARRATIVE_CAUSAL_CUE_LINK_CANDIDATES_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: DocumentSnapshot["language"];
  readonly candidates: readonly NarrativeCausalCueLinkCandidate[];
  readonly cueReviews: readonly NarrativeCausalCueReview[];
  readonly counts: Readonly<{causalCues:number; pairedCues:number; unpairedCues:number; candidateEventPairs:number}>;
  readonly limitations: readonly string[];
}
function exactEvidence(e:TextEvidence,s:DocumentSnapshot):boolean {
  return !!e&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&
    Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&
    e.end<=s.text.length&&s.text.slice(e.start,e.end)===e.excerpt;
}
/**
 * Relaciona marcadores causales léxicos con pares de acontecimientos textualmente próximos.
 * No decide cuál evento causa al otro ni confirma que el marcador sea causal en contexto.
 */
export function identifyNarrativeCausalCueLinkCandidates(input:{
  readonly snapshot:DocumentSnapshot;
  readonly narrative:NarrativeSignalReport;
  readonly connectives:MultilingualConnectiveCandidateReport;
}):NarrativeCausalCueLinkCandidateReport {
  const s=input?.snapshot,n=input?.narrative,c=input?.connectives;
  if(!s||typeof s.text!=="string"||!n||!c||!Array.isArray(n.sentences)||!Array.isArray(n.eventCandidates)||!Array.isArray(c.candidates))
    throw new TypeError("Se requieren snapshot, informe narrativo e informe de conectores.");
  for(const report of [n,c]) if(report.projectId!==s.projectId||report.documentId!==s.documentId||report.revision!==s.revision||report.language!==s.language)
    throw new RangeError("Los informes deben pertenecer al mismo snapshot e idioma.");
  const sentences=new Map<number,NarrativeSignalReport["sentences"][number]>();
  for(const sentence of n.sentences){
    if(!sentence||!Number.isSafeInteger(sentence.index)||sentences.has(sentence.index)||!exactEvidence(sentence.evidence,s))
      throw new RangeError("Segmentación narrativa inválida o ajena al snapshot.");
    sentences.set(sentence.index,sentence);
  }
  const events=[...n.eventCandidates].sort((a,b)=>a.evidence.start-b.evidence.start||a.evidence.end-b.evidence.end);
  const eventIds=new Set<string>();
  for(const event of events){
    if(!event||typeof event.id!=="string"||!event.id.trim()||eventIds.has(event.id)||!sentences.has(event.sentenceIndex)||
      !exactEvidence(event.evidence,s)||!Array.isArray(event.predicateSignals))
      throw new RangeError("Candidato de acontecimiento inválido o sin evidencia literal.");
    const sentence=sentences.get(event.sentenceIndex)!;
    if(event.evidence.start!==sentence.evidence.start||event.evidence.end!==sentence.evidence.end||event.evidence.excerpt!==sentence.evidence.excerpt)
      throw new RangeError("El acontecimiento candidato no coincide con su oración.");
    eventIds.add(event.id);
  }
  const cues:ConnectiveCandidate[]=[];
  const cueIds=new Set<string>();
  for(const cue of c.candidates){
    if(!cue||cue.kind!=="causal")continue;
    if(typeof cue.candidateId!=="string"||!cue.candidateId.trim()||cueIds.has(cue.candidateId)||!exactEvidence(cue.evidence,s)||
      cue.status!=="lexical-candidate-not-clause-relation"||cue.lexeme!==cue.evidence.excerpt)
      throw new RangeError("Candidato causal léxico inválido.");
    cueIds.add(cue.candidateId);cues.push(cue);
  }
  const candidates:NarrativeCausalCueLinkCandidate[]=[];
  const cueReviews:NarrativeCausalCueReview[]=[];
  for(const cue of cues){
    const sentence=[...sentences.values()].find(item=>cue.evidence.start>=item.evidence.start&&cue.evidence.end<=item.evidence.end);
    const sameSentence=sentence?events.find(event=>event.sentenceIndex===sentence.index):undefined;
    let pair:readonly [NarrativeEventCandidate,NarrativeEventCandidate]|undefined;
    if(sameSentence){
      const previous=[...events].reverse().find(event=>event.evidence.end<=sameSentence.evidence.start);
      if(previous)pair=[previous,sameSentence];
    }else{
      const previous=[...events].reverse().find(event=>event.evidence.end<=cue.evidence.start);
      const next=events.find(event=>event.evidence.start>=cue.evidence.end);
      if(previous&&next&&previous.id!==next.id)pair=[previous,next];
    }
    if(!pair){
      cueReviews.push(Object.freeze({cueCandidateId:cue.candidateId,cueEvidence:Object.freeze({...cue.evidence}),status:"no-two-event-context"}));
      continue;
    }
    const candidateId="ncc-"+cue.candidateId;
    candidates.push(Object.freeze({candidateId,cueCandidateId:cue.candidateId,cueEvidence:Object.freeze({...cue.evidence}),cueKind:"causal",
      eventCandidateIds:Object.freeze([pair[0].id,pair[1].id]) as readonly [string,string],
      eventEvidence:Object.freeze([Object.freeze({...pair[0].evidence}),Object.freeze({...pair[1].evidence})]) as readonly [TextEvidence,TextEvidence],
      textualOrder:"first-event-before-second-event",causalDirection:"not-inferred",status:"requires-semantic-review"}));
    cueReviews.push(Object.freeze({cueCandidateId:cue.candidateId,cueEvidence:Object.freeze({...cue.evidence}),status:"paired-with-adjacent-event-candidates",linkedCandidateId:candidateId}));
  }
  return Object.freeze({version:NARRATIVE_CAUSAL_CUE_LINK_CANDIDATES_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,language:s.language,
    candidates:Object.freeze(candidates),cueReviews:Object.freeze(cueReviews),
    counts:Object.freeze({causalCues:cues.length,pairedCues:candidates.length,unpairedCues:cues.length-candidates.length,candidateEventPairs:candidates.length}),
    limitations:Object.freeze([
      "Un marcador causal puede ser homógrafo o tener función no causal; la coincidencia léxica no prueba una relación causal.",
      "Los pares se proponen por proximidad textual y límites de oración, no por estructura sintáctica ni por alcance de cláusula.",
      "La dirección causal permanece sin inferir; el orden de lectura no demuestra causa ni efecto.",
      "No se enlazan cadenas causales entre documentos ni se confirma que un evento haya ocurrido.",
      "Los candidatos de acontecimiento heredan la cobertura léxica y las ambigüedades del analizador narrativo.",
      "La presencia de un léxico para 30 idiomas no sustituye evaluación humana y corpus adjudicado por idioma."
    ])});
}
