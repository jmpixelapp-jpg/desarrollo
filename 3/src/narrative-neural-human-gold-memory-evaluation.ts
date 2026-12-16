import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { NarrativeNeuralJointMemoryRetriever } from "./narrative-neural-joint-memory-training.js";

export interface IndependentHumanMemoryAnnotation {
  readonly annotatorId:string;
  readonly annotatorType:"human";
  readonly independent:true;
  /** A candidate ID, or the reserved value "no-answer". */
  readonly decision:string;
}
export interface HumanMemoryAdjudication {
  readonly adjudicatorId:string;
  readonly adjudicatorType:"human";
  readonly decision:string;
  readonly rationale:string;
}
export interface IndependentHumanMemoryGoldRecord {
  readonly queryId:string;
  readonly documentId:string;
  readonly provenance:{
    readonly origin:"project-original";
    readonly sourceId:string;
    readonly workId:string;
    readonly release:string;
    readonly licenseId:"project-created-internal";
    readonly rightsVerified:true;
    readonly split:"test";
    readonly purpose:"evaluation";
  };
  readonly language:string;
  readonly variant:string;
  readonly query:{readonly text:string;readonly sequenceIndex:number;readonly sourceSequenceIndex?:number;readonly sequenceOffset?:number};
  readonly candidates:readonly {
    readonly id:string;readonly text:string;readonly sequenceIndex:number;readonly sequenceOffset?:number;
    readonly sourceWorkId:string;readonly sourceSplit:"test";
  }[];
  readonly annotations:readonly IndependentHumanMemoryAnnotation[];
  readonly adjudication?:HumanMemoryAdjudication;
}
export interface NarrativeNeuralHumanGoldMemoryReport {
  readonly goldEvaluation:true;
  readonly productionEligible:false;
  readonly labelQuality:"independent-human-gold";
  readonly submittedQueries:number;
  readonly evaluatedQueries:number;
  readonly excludedQueries:number;
  readonly unresolvedDisagreements:number;
  readonly adjudicatedDisagreements:number;
  readonly exactQueryAccuracy:number|null;
  readonly answerableRecall:number|null;
  readonly noAnswerRecall:number|null;
  readonly balancedAccuracy:number|null;
  readonly answerableTop1Accuracy:number|null;
  readonly meanReciprocalRank:number|null;
  readonly reviewerAgreement:number|null;
  readonly answerableQueries:number;
  readonly noAnswerQueries:number;
  readonly distinctDocuments:number;
  readonly distinctWorks:number;
  readonly distinctSources:number;
  readonly distinctAnnotators:number;
  readonly distinctAdjudicators:number;
  readonly byLanguageVariant:Readonly<Record<string,{readonly submitted:number;readonly evaluated:number;readonly answerable:number;readonly noAnswer:number}>>;
  readonly limitations:readonly string[];
}
function invariant(ok:unknown,message:string):asserts ok{if(!ok)throw new TypeError(message);}
function canonical(value:unknown):value is string{return typeof value==="string"&&value.length>0&&value.trim()===value;}
const NO_ANSWER="no-answer";

/**
 * Evaluates candidate retrieval and abstention against two independent human
 * reviewers. Weak lexical labels and synthetic fixtures are never promoted to
 * gold; only project-original test queries with verified internal provenance
 * are accepted. The report is diagnostic and never production-eligible.
 */
export function evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(
  encoder:NarrativeNeuralSequenceEngine,
  retriever:NarrativeNeuralJointMemoryRetriever,
  records:readonly IndependentHumanMemoryGoldRecord[]
):NarrativeNeuralHumanGoldMemoryReport{
  invariant(encoder instanceof NarrativeNeuralSequenceEngine&&retriever instanceof NarrativeNeuralJointMemoryRetriever,
    "Se requieren el codificador y el recuperador neuronales de COMPRENSIÓN-30.");
  invariant(Array.isArray(records)&&records.length>0&&records.length<=100_000,
    "Se requiere un conjunto gold de memoria no vacío y acotado.");
  invariant(encoder.encoderModelVersion===retriever.exportArtifact().encoderModelVersion,
    "El recuperador gold y el codificador deben compartir la misma versión.");
  const queryIds=new Set<string>(),normalizedQueries=new Set<string>(),documentIdentity=new Map<string,string>();
  const documentIds=new Set<string>(),workIds=new Set<string>(),sourceIds=new Set<string>();
  const annotatorIds=new Set<string>(),adjudicatorIds=new Set<string>();
  const byLocale=new Map<string,{submitted:number;evaluated:number;answerable:number;noAnswer:number}>();
  const accepted:Array<{record:IndependentHumanMemoryGoldRecord;decision:string}>=[];
  let unresolvedDisagreements=0,adjudicatedDisagreements=0,agreementCount=0;
  for(const record of records){
    invariant(record&&canonical(record.queryId)&&canonical(record.documentId)&&!queryIds.has(record.queryId),
      "Consulta gold duplicada o sin identidad canónica.");
    queryIds.add(record.queryId);
    documentIds.add(record.documentId);
    const p=record.provenance;
    invariant(p?.origin==="project-original"&&canonical(p.sourceId)&&canonical(p.workId)&&canonical(p.release)&&
      p.licenseId==="project-created-internal"&&p.rightsVerified===true&&p.split==="test"&&p.purpose==="evaluation",
      "El gold de memoria requiere procedencia original interna, derechos verificados y partición test/evaluation.");
    invariant(canonical(record.language)&&canonical(record.variant)&&canonical(record.query?.text)&&
      Number.isSafeInteger(record.query.sequenceIndex)&&record.query.sequenceIndex>0&&
      (record.query.sourceSequenceIndex===undefined||(Number.isSafeInteger(record.query.sourceSequenceIndex)&&record.query.sourceSequenceIndex>=0&&record.query.sequenceIndex===record.query.sourceSequenceIndex+1))&&
      (record.query.sequenceOffset===undefined||(Number.isSafeInteger(record.query.sequenceOffset)&&record.query.sequenceOffset>=0)),
      "Consulta gold de memoria inválida.");
    const normalizedQuery=record.query.text.normalize("NFKC").replace(/\s+/gu," ").trim().toLocaleLowerCase(record.language);
    const queryIdentity=JSON.stringify([record.language,record.variant,p.workId,normalizedQuery]);
    invariant(!normalizedQueries.has(queryIdentity),
      "Consulta gold duplicada tras normalizar espacios, Unicode y mayúsculas dentro de la misma obra.");
    normalizedQueries.add(queryIdentity);
    const allowed=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    invariant(Array.isArray(allowed)&&allowed.includes(record.variant),
      "El gold debe usar una pareja exacta idioma/variante del catálogo objetivo 30/97.");
    sourceIds.add(p.sourceId);workIds.add(p.workId);
    const identity=JSON.stringify([record.language,record.variant,p.sourceId,p.workId,p.release]);
    const previousIdentity=documentIdentity.get(record.documentId);
    invariant(previousIdentity===undefined||previousIdentity===identity,
      "Un documento gold no puede combinar obras, fuentes, releases ni variantes distintas.");
    documentIdentity.set(record.documentId,identity);
    const candidates=record.candidates as IndependentHumanMemoryGoldRecord["candidates"];
    invariant(Array.isArray(candidates)&&candidates.length>=2&&
      candidates.every((candidate:IndependentHumanMemoryGoldRecord["candidates"][number])=>canonical(candidate.id)&&candidate.id!==NO_ANSWER&&canonical(candidate.text)&&
        Number.isSafeInteger(candidate.sequenceIndex)&&candidate.sequenceIndex>=0&&
        (candidate.sequenceOffset===undefined||(Number.isSafeInteger(candidate.sequenceOffset)&&candidate.sequenceOffset>=0))&&
        (candidate.sequenceIndex<(record.query.sourceSequenceIndex??record.query.sequenceIndex)||
          (candidate.sequenceIndex===(record.query.sourceSequenceIndex??record.query.sequenceIndex)&&
            candidate.sequenceOffset!==undefined&&record.query.sequenceOffset!==undefined&&candidate.sequenceOffset<record.query.sequenceOffset))&&
        candidate.sourceWorkId===p.workId&&candidate.sourceSplit==="test")&&
      new Set(candidates.map((candidate:IndependentHumanMemoryGoldRecord["candidates"][number])=>candidate.id)).size===candidates.length&&
      new Set(candidates.map((candidate:IndependentHumanMemoryGoldRecord["candidates"][number])=>JSON.stringify([candidate.sequenceIndex,candidate.sequenceOffset??null]))).size===candidates.length&&
      new Set(candidates.map((candidate:IndependentHumanMemoryGoldRecord["candidates"][number])=>candidate.text.normalize("NFKC").replace(/\s+/gu," ").trim().toLocaleLowerCase(record.language))).size===candidates.length,
      "Los candidatos gold deben ser fragmentos previos, únicos y de la misma obra/partición.");
    invariant(Array.isArray(record.annotations)&&record.annotations.length===2,
      "Cada consulta gold requiere exactamente dos anotaciones humanas independientes.");
    const [a,b]=record.annotations;
    if(a?.annotatorId)annotatorIds.add(a.annotatorId);
    if(b?.annotatorId)annotatorIds.add(b.annotatorId);
    invariant(a&&b&&canonical(a.annotatorId)&&canonical(b.annotatorId)&&a.annotatorId!==b.annotatorId&&
      a.annotatorType==="human"&&b.annotatorType==="human"&&a.independent===true&&b.independent===true,
      "Las anotaciones deben proceder de dos personas humanas distintas e independientes.");
    const validDecision=(decision:string)=>decision===NO_ANSWER||candidates.some((candidate:IndependentHumanMemoryGoldRecord["candidates"][number])=>candidate.id===decision);
    invariant(validDecision(a.decision)&&validDecision(b.decision),
      "Cada anotación debe elegir un candidato disponible o no-answer.");
    const localeKey=record.language+"/"+record.variant;
    const locale=byLocale.get(localeKey)??{submitted:0,evaluated:0,answerable:0,noAnswer:0};
    locale.submitted+=1;byLocale.set(localeKey,locale);
    const same=a.decision===b.decision;
    let decision:string;
    if(same){
      invariant(record.adjudication===undefined,
        "No se admite una adjudicación innecesaria cuando los dos revisores coinciden.");
      decision=a.decision;agreementCount+=1;
    }else{
      if(!record.adjudication){unresolvedDisagreements+=1;continue;}
      const adjudication=record.adjudication;
      invariant(canonical(adjudication.adjudicatorId)&&adjudication.adjudicatorId!==a.annotatorId&&
        adjudication.adjudicatorId!==b.annotatorId&&adjudication.adjudicatorType==="human"&&
        canonical(adjudication.rationale)&&adjudication.rationale.trim().length>=20&&validDecision(adjudication.decision),
        "La discrepancia requiere una tercera persona y una decisión entre los candidatos gold o no-answer.");
      adjudicatorIds.add(adjudication.adjudicatorId);
      decision=adjudication.decision;adjudicatedDisagreements+=1;
    }
    accepted.push({record,decision});
  }
  invariant(accepted.length>0,
    "No hay consultas gold evaluables: todas las discrepancias requieren adjudicación humana independiente antes de calcular métricas.");
  let exact=0,answerable=0,noAnswer=0,answerableFound=0,noAnswerFound=0,top1=0,rr=0;
  for(const {record,decision} of accepted){
    const result=retriever.retrieve(encoder,record.query.text,
      record.candidates.map(candidate=>({
        id:candidate.id,text:candidate.text,sourceWorkId:candidate.sourceWorkId,
        sourceSplit:candidate.sourceSplit,sequenceIndex:candidate.sequenceIndex,
        ...(candidate.sequenceOffset===undefined?{}:{sequenceOffset:candidate.sequenceOffset})
      })),record.language,record.variant,{
        workId:record.provenance.workId,split:record.provenance.split,
        sequenceIndex:record.query.sourceSequenceIndex??record.query.sequenceIndex,
        ...(record.query.sequenceOffset===undefined?{}:{sequenceOffset:record.query.sequenceOffset})
      });
    const isAnswerable=decision!==NO_ANSWER;
    const locale=byLocale.get(record.language+"/"+record.variant)!;
    locale.evaluated+=1;
    if(isAnswerable){
      answerable+=1;locale.answerable+=1;
      const rank=result.ranked.findIndex(candidate=>candidate.id===decision)+1;
      if(rank>0){rr+=1/rank;if(rank===1)top1++;}
      if(result.answerable)answerableFound++;
    }else{
      noAnswer+=1;locale.noAnswer+=1;
      if(result.abstained)noAnswerFound++;
    }
    if((isAnswerable&&result.selectedId===decision)||(!isAnswerable&&result.selectedId===null))exact++;
  }
  const evaluated=accepted.length;
  const answerableRecall=answerable?answerableFound/answerable:null;
  const noAnswerRecall=noAnswer?noAnswerFound/noAnswer:null;
  const balancedAccuracy=answerableRecall!==null&&noAnswerRecall!==null
    ?(answerableRecall+noAnswerRecall)/2:null;
  return Object.freeze({
    goldEvaluation:true,productionEligible:false,labelQuality:"independent-human-gold",
    submittedQueries:records.length,evaluatedQueries:evaluated,excludedQueries:records.length-evaluated,
    unresolvedDisagreements,adjudicatedDisagreements,
    exactQueryAccuracy:evaluated?exact/evaluated:null,
    answerableRecall,noAnswerRecall,balancedAccuracy,
    answerableTop1Accuracy:answerable?top1/answerable:null,
    meanReciprocalRank:answerable?rr/answerable:null,
    reviewerAgreement:records.length?agreementCount/records.length:null,
    answerableQueries:answerable,noAnswerQueries:noAnswer,
    distinctDocuments:documentIds.size,distinctWorks:workIds.size,distinctSources:sourceIds.size,
    distinctAnnotators:annotatorIds.size,distinctAdjudicators:adjudicatorIds.size,
    byLanguageVariant:Object.freeze(Object.fromEntries([...byLocale].map(([key,value])=>[key,Object.freeze({...value})]))),
    limitations:Object.freeze([
      "El gold humano independiente mide recuperación de fragmentos candidatos y abstención; no demuestra comprensión narrativa general.",
      "Los resultados no habilitan producción ni sustituyen cobertura por capítulos, obras, tareas e idiomas.",
      "Las consultas sin acuerdo entre revisores se excluyen salvo adjudicación humana independiente."
    ])
  });
}
