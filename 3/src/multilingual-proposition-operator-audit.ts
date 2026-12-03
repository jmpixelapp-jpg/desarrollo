import type {DocumentSnapshot} from "./contracts.js";
import {linkMultilingualCuesToPropositionScopes,type ExplicitPropositionScope,type PropositionCueLink} from "./multilingual-proposition-cue-linker.js";

export const MULTILINGUAL_PROPOSITION_OPERATOR_AUDIT_VERSION="0.1.0" as const;
export type OperatorTextOrder="negation-before-modality"|"modality-before-negation"|"same-start";
export interface PropositionOperatorPair {
 readonly pairId:string;readonly propositionId:string;
 readonly negation:PropositionCueLink;readonly modality:PropositionCueLink;
 readonly textOrder:OperatorTextOrder;
 readonly pairingBasis:"cartesian-cooccurrence-not-operator-pairing";
 readonly relationStatus:"co-occurrence-only-not-semantic-scope";
 readonly semanticScope:"unresolved";
 readonly warning:string;
}
export interface PropositionOperatorAuditReport {
 readonly version:typeof MULTILINGUAL_PROPOSITION_OPERATOR_AUDIT_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly language:DocumentSnapshot["language"];
 readonly pairs:readonly PropositionOperatorPair[];
 readonly counts:Readonly<{propositions:number;negationModalityPairs:number;cooccurrenceCombinations:number;propositionsWithBoth:number;negationOnly:number;modalityOnly:number;boundaryLinks:number;unmatchedCandidates:number;discourseMarkedNegationCues:number}>;
 readonly limitations:readonly string[];
}
/**
 * Compares negation and modality candidates only after both have been linked
 * to the same explicitly supplied proposition span. Text order is not scope.
 */
export function auditMultilingualPropositionOperators(input:{
 readonly snapshot:DocumentSnapshot;readonly scopes:readonly ExplicitPropositionScope[];
}):PropositionOperatorAuditReport{
 const linked=linkMultilingualCuesToPropositionScopes(input);
 const byScope=new Map<string,PropositionCueLink[]>();
 for(const link of linked.links){
  const list=byScope.get(link.propositionId)??[];
  list.push(link);byScope.set(link.propositionId,list);
 }
 const pairs:PropositionOperatorPair[]=[];
 let propositionsWithBoth=0,negationOnly=0,modalityOnly=0;
 for(const scope of input.scopes){
  const links=byScope.get(scope.propositionId)??[];
  const contained=links.filter(x=>x.scopeMatch==="contained-in-scope");
  const negations=contained.filter(x=>x.kind==="negation"&&x.contextSignal==="propositional-context-unresolved");
  const modalityBySpan=new Map<string,typeof contained[number]>();
  for(const modality of contained.filter(x=>x.kind!=="negation"&&x.categoryAmbiguity==="single-category-lexical-cue"&&x.lexicalContextRisk==="no-specific-homograph-flag")){
   const spanKey=modality.evidence.start+":"+modality.evidence.end;
   if(!modalityBySpan.has(spanKey))modalityBySpan.set(spanKey,modality);
  }
  const modalities=[...modalityBySpan.values()];
  if(negations.length&&modalities.length)propositionsWithBoth++;
  else if(negations.length)negationOnly++;
  else if(modalities.length)modalityOnly++;
  const combinations=negations.length*modalities.length;
  if(!Number.isSafeInteger(combinations)||pairs.length+combinations>100_000)
   throw new RangeError("Las combinaciones negación-modalidad superan el límite de 100.000; reduzca o divida los alcances anotados.");
  for(const negation of negations)for(const modality of modalities){
   const textOrder:OperatorTextOrder=negation.evidence.start<modality.evidence.start?"negation-before-modality":
    negation.evidence.start>modality.evidence.start?"modality-before-negation":"same-start";
   pairs.push(Object.freeze({pairId:JSON.stringify([scope.propositionId,negation.linkId,modality.linkId]),
    propositionId:scope.propositionId,negation,modality,textOrder,
    pairingBasis:"cartesian-cooccurrence-not-operator-pairing",relationStatus:"co-occurrence-only-not-semantic-scope",semanticScope:"unresolved",
    warning:"El orden lineal y la coocurrencia no determinan qué operador tiene alcance sobre el otro; requiere análisis sintáctico y revisión."}));
  }
 }
 pairs.sort((a,b)=>a.negation.evidence.start-b.negation.evidence.start||a.modality.evidence.start-b.modality.evidence.start||(a.propositionId<b.propositionId?-1:a.propositionId>b.propositionId?1:0));
 return Object.freeze({version:MULTILINGUAL_PROPOSITION_OPERATOR_AUDIT_VERSION,projectId:linked.projectId,documentId:linked.documentId,revision:linked.revision,language:linked.language,
 pairs:Object.freeze(pairs),counts:Object.freeze({propositions:input.scopes.length,negationModalityPairs:pairs.length,cooccurrenceCombinations:pairs.length,propositionsWithBoth,negationOnly,modalityOnly,
 boundaryLinks:linked.counts.boundary,unmatchedCandidates:linked.counts.unmatchedCandidates,
 discourseMarkedNegationCues:linked.links.filter(x=>x.kind==="negation"&&x.contextSignal==="sentence-initial-discourse-marker-possible").length}),
 limitations:Object.freeze(["Solo compara pistas léxicas emitidas por los detectores existentes; sus inventarios son iniciales.",
 "Una pareja significa únicamente que una pista de negación y otra modal están contenidas en el mismo tramo proposicional declarado explícitamente.",
 "Cuando hay varias pistas de cada tipo, el informe enumera el producto cartesiano de coocurrencias dentro de la proposición; esos registros no son emparejamientos lingüísticos entre operadores. pairingBasis lo declara explícitamente.",
 "negationModalityPairs y cooccurrenceCombinations cuentan combinaciones de pistas, no relaciones sintácticas ni semánticas.",
 "El orden textual no equivale a orden sintáctico ni determina alcance semántico; semanticScope permanece unresolved.",
 "No distingue ni interpreta lecturas como negación de modalidad frente a modalidad de una proposición negativa.",
 "Las pistas modales con ambigüedad entre categorías o riesgo de homógrafo no modal se excluyen de las combinaciones; permanecen disponibles en el informe del enlazador para revisión.",
 "Las pistas marcadas como posible marcador discursivo inicial se excluyen de las combinaciones negación-modalidad; es una exclusión heurística conservadora, no un análisis discursivo.",
 "No infiere polaridad, verdad, intención, atribución, causalidad ni estados mentales.",
 "Los segmentos y ejemplos de prueba son proporcionados o sintéticos; no constituyen corpus humano ni validación lingüística."])});
}
