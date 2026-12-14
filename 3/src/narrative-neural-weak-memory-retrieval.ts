/**
 * COMPRENSIÓN-30 — generación de consultas débiles para recuperación narrativa.
 * La regla combina anclas léxicas locales y referencias de entidad débiles; jamás produce etiquetas gold.
 */
import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
import { sampleNarrativeSequenceTokens } from "./narrative-neural-stateful-sequence-engine.js";
import { hasPriorContextLexicalAnchor } from "./narrative-neural-memory-weak-labels.js";
import { hasNarrativeWeakSignal } from "./narrative-neural-corpus-supervision.js";
import type { NarrativeNeuralJointMemoryRecord } from "./narrative-neural-joint-memory-training.js";

export interface NarrativeNeuralWeakMemoryRetrievalReport {
  readonly labelQuality:"weak-label";
  readonly ruleId:"prior-context-unique-lexical-entity-recency-memory-cue-v8";
  readonly sourceExamples:number;
  readonly orderedWorkSequences:number;
  readonly uniqueSpans:number;
  readonly ambiguousSequences:number;
  readonly ambiguousQueries:number;
  readonly insufficientCandidateQueries:number;
  readonly candidateQueriesBySplit:Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly candidateAnswerableBySplit:Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly candidateUnanswerableBySplit:Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly generatedQueries:number;
  readonly candidateCountDistribution:Readonly<Record<string,number>>;
  readonly meanCandidatesPerQuery:number;
  readonly generatedBySplit:Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly answerableBySplit:Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly unanswerableBySplit:Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly maxPriorFragments:number;
  readonly maxTokensPerSpan:number;
  readonly rawTextPublished:false;
  readonly goldEvaluation:false;
  readonly productionEligible:false;
}
export interface NarrativeNeuralWeakMemoryRetrievalConfig {
  readonly maxPriorFragments?:number;
  readonly maxTokensPerSpan?:number;
  readonly maxQueriesPerSplit?:Readonly<{train?:number;calibration?:number;test?:number}>;
  /** Explicit opt-in for weak labels derived only from the project's own original writing. */
  readonly allowProjectOriginalWeakLabels?:boolean;
}
interface Span {
  readonly fragmentId:string;
  readonly evidenceId:string;
  readonly text:string;
  readonly sequenceIndex:number;
  readonly sourceSequenceIndex:number;
  readonly sequenceOffset?:number;
  readonly sourceOrder:number;
  readonly tokens:readonly string[];
}
interface WorkSequence {
  readonly sourceId:string;
  readonly workId:string;
  readonly canonicalWorkId?:string;
  readonly language:string;
  readonly variant:string;
  readonly continuityId:string;
  readonly split:"train"|"calibration"|"test";
  readonly origin:"project-original"|"external-corpus";
  readonly rightsVerified:true;
  readonly licenseId:string;
  readonly rightsEvidenceUrl?:string;
  readonly spans:Map<string,{text:string;sequenceIndex:number;sequenceOffset?:number;order:number}>;
  ambiguous:boolean;
}
const RULE_ID="prior-context-unique-lexical-entity-recency-memory-cue-v8" as const;
const SPLITS=["train","calibration","test"] as const;

const ENTITY_REFERENCE_STOPWORDS=new Set([
  "the","a","an","this","that","these","those","he","she","they","him","her","them","his","hers","their","theirs","it","its","who","whom","whose",
  "el","la","los","las","un","una","unos","unas","él","ella","ellos","ellas","lo","le","les","su","sus","este","esta","ese","esa",
  "o","os","as","um","uma","ele","ela","eles","seu","sua","seus","suas",
  "le","les","une","des","ce","cet","cette","ces","il","elle","ils","lui","leur",
  "der","die","das","ein","eine","er","sie","es","ihm","ihr","sein",
  "lo","gli","uno","lui","lei","loro",
  "он","она","они","его","ее","её","их","это","этот","эта","эти",
  "هو","هي","هم","هن","هذا","هذه","ذلك","تلك",
  "वह","वे","उसका","उनका","यह","ये",
  "সে","তারা","তার","তাদের","এই","ওই","সেই",
  "彼","彼女","それ","これ","その","あの","他","她","它","他们","她们","这","那",
  "그","그녀","그것","그들","이것","저것",
  "onlar","onu","ona","onun","bu","şu",
  "เขา","เธอ","มัน","พวกเขา","นี้","นั้น",
  "anh","cô","họ","nó","này","đó",
  "yeye","wao","hii","hiyo","siya","sila","ito","iyon",
  "ο","η","οι","το","αυτός","αυτή","αυτοί","αυτές",
  "זה","זאת","הוא","היא","הם","הן",
  "او","آنها","این","آن","وہ","اس","ان","یہ",
  "dia","mereka","ini","itu"
]);
function namedEntityMentions(text:string):Set<string>{
  const mentions=text.match(/\p{Lu}[\p{L}\p{M}'’-]{1,}/gu)??[];
  return new Set(mentions.map(mention=>mention.toLowerCase())
    .filter(mention=>!ENTITY_REFERENCE_STOPWORDS.has(mention)));
}
function uniqueNamedEntityOverlapCandidates(
  prior:readonly Span[],
  queryText:string
):Span[]{
  const queryMentions=namedEntityMentions(queryText);
  if(queryMentions.size===0)return [];
  return prior.filter(span=>{
    const candidateMentions=namedEntityMentions(span.text);
    return [...candidateMentions].some(mention=>queryMentions.has(mention));
  });
}
function uniqueNamedEntityReferenceCandidates(
  prior:readonly Span[],
  queryText:string
):Span[]{
  const hasReferenceCue=hasNarrativeWeakSignal("reference",queryText);
  const hasMemoryCue=hasNarrativeWeakSignal("memory",queryText);
  if(!hasReferenceCue&&!hasMemoryCue)return [];
  const nearest=[...prior].reverse().find(span=>namedEntityMentions(span.text).size>0);
  return nearest?[nearest]:[];
}
function invariant(condition:unknown,message:string):asserts condition{
  if(!condition)throw new TypeError(message);
}
function workKey(example:NarrativeNeuralExample):string{
  return JSON.stringify([example.provenance.sourceId,example.provenance.workId,
    example.provenance.split,example.language,example.variant,example.continuity?.continuityId]);
}
function roundRobin(records:readonly NarrativeNeuralJointMemoryRecord[],limit:number):NarrativeNeuralJointMemoryRecord[]{
  const byWork=new Map<string,NarrativeNeuralJointMemoryRecord[]>();
  for(const record of records){
    const key=JSON.stringify([record.sourceId,record.workId,record.split,record.language,record.variant]);
    const list=byWork.get(key)??[];list.push(record);byWork.set(key,list);
  }
  const keys=[...byWork.keys()].sort();
  for(const list of byWork.values())list.sort((a,b)=>a.query.sequenceIndex-b.query.sequenceIndex||a.queryId.localeCompare(b.queryId));
  const selected:NarrativeNeuralJointMemoryRecord[]=[];
  for(let cursor=0;selected.length<limit;cursor++){
    let added=false;
    for(const key of keys){
      const item=byWork.get(key)![cursor];
      if(item){selected.push(item);added=true;if(selected.length>=limit)break;}
    }
    if(!added)break;
  }
  return selected;
}

function selectBalancedQueries(
  records:readonly NarrativeNeuralJointMemoryRecord[],
  limit:number
):NarrativeNeuralJointMemoryRecord[]{
  if(limit===0)return [];
  const positives=records.filter(record=>record.answerable===true);
  const negatives=records.filter(record=>record.answerable===false);
  const perClassTarget=Math.min(Math.floor(limit/2),positives.length,negatives.length);
  if(perClassTarget===0){
    return roundRobin(positives.length>0?positives:negatives,limit);
  }
  const selectedPositives=roundRobin(positives,perClassTarget);
  const selectedNegatives=roundRobin(negatives,perClassTarget);
  const selected:NarrativeNeuralJointMemoryRecord[]=[];
  for(let index=0;index<perClassTarget;index++){
    selected.push(selectedPositives[index]!,selectedNegatives[index]!);
  }
  return selected;
}
export function buildNarrativeNeuralWeakMemoryRetrievalRecords(
  examples:readonly NarrativeNeuralExample[],
  config:NarrativeNeuralWeakMemoryRetrievalConfig={}
):Readonly<{records:readonly NarrativeNeuralJointMemoryRecord[];report:NarrativeNeuralWeakMemoryRetrievalReport}>{
  invariant(Array.isArray(examples),"La entrada de recuperación débil debe ser una lista.");
  const maxPriorFragments=config.maxPriorFragments??12;
  const maxTokensPerSpan=config.maxTokensPerSpan??96;
  invariant(Number.isSafeInteger(maxPriorFragments)&&maxPriorFragments>=2&&maxPriorFragments<=32,
    "maxPriorFragments fuera de rango.");
  invariant(Number.isSafeInteger(maxTokensPerSpan)&&maxTokensPerSpan>=8&&maxTokensPerSpan<=256,
    "maxTokensPerSpan fuera de rango.");
  const groups=new Map<string,WorkSequence>();
  for(const example of examples){
    if(example.continuity===undefined)continue;
    if(example.provenance.origin==="external-corpus"){
      invariant(example.provenance.rightsVerified===true&&typeof example.provenance.rightsEvidenceUrl==="string"&&
        example.provenance.rightsEvidenceUrl.startsWith("https://"),
        "La generación de memoria débil externa exige derechos revisados y evidencia HTTPS por obra.");
    }else if(example.provenance.origin==="project-original"){
      if(config.allowProjectOriginalWeakLabels!==true)continue;
      invariant(example.provenance.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&
        example.provenance.release==="DATA-77-1940"&&
        example.provenance.licenseId==="project-created-internal"&&
        example.provenance.rightsVerified===true,
        "La memoria débil interna solo admite la colección original del proyecto con procedencia y derechos internos verificados.");
    }else continue;
    invariant(example.provenance.sequenceOrderKnown!==false&&
      Number.isSafeInteger(example.continuity.sequenceIndex)&&
      (example.continuity.sequenceOffset===undefined||
        (Number.isSafeInteger(example.continuity.sequenceOffset)&&example.continuity.sequenceOffset>=0)),
      "Sólo se admiten spans con orden narrativo explícitamente verificado.");
    const key=workKey(example);
    let group=groups.get(key);
    if(!group){
      group={sourceId:example.provenance.sourceId,workId:example.provenance.workId,
        ...(example.provenance.canonicalWorkId?{canonicalWorkId:example.provenance.canonicalWorkId}:{}),
        language:example.language,variant:example.variant,continuityId:example.continuity.continuityId,
        split:example.provenance.split,origin:example.provenance.origin as "project-original"|"external-corpus",
        rightsVerified:true,licenseId:example.provenance.licenseId,
        ...(example.provenance.rightsEvidenceUrl?{rightsEvidenceUrl:example.provenance.rightsEvidenceUrl}:{}),
        spans:new Map(),ambiguous:false};
      groups.set(key,group);
    }
    const chunkKey=example.continuity.sequenceIndex+":"+
      (example.continuity.sequenceOffset===undefined?"text:"+example.text:"offset:"+example.continuity.sequenceOffset);
    const existing=group.spans.get(chunkKey);
    if(existing){
      if(existing.text!==example.text)group.ambiguous=true;
    }else group.spans.set(chunkKey,{
      text:example.text,sequenceIndex:example.continuity.sequenceIndex,
      ...(example.continuity.sequenceOffset===undefined?{}:{sequenceOffset:example.continuity.sequenceOffset}),
      order:group.spans.size
    });
  }
  let uniqueSpans=0,ambiguousSequences=0,ambiguousQueries=0,insufficientCandidateQueries=0;
  const rawRecords:NarrativeNeuralJointMemoryRecord[]=[];
  const generatedBySplit={train:0,calibration:0,test:0};
  const answerableBySplit={train:0,calibration:0,test:0};
  const unanswerableBySplit={train:0,calibration:0,test:0};
  for(const group of groups.values()){
    if(group.ambiguous){ambiguousSequences+=1;continue;}
    const orderedChunks=[...group.spans.values()].sort((a,b)=>
      a.sequenceIndex-b.sequenceIndex||
      (a.sequenceOffset!==undefined&&b.sequenceOffset!==undefined
        ?a.sequenceOffset-b.sequenceOffset:a.order-b.order));
    const spans:Span[]=orderedChunks.map((value,ordinal)=>{
      const sourceOrderKey=value.sequenceOffset===undefined?"order-"+value.order:"offset-"+value.sequenceOffset;
      const fragmentId="weak-memory:"+group.sourceId+":"+group.workId+":"+value.sequenceIndex+":"+sourceOrderKey;
      return {fragmentId,evidenceId:"weak-memory-evidence:"+group.sourceId+":"+group.workId+":"+value.sequenceIndex+":"+sourceOrderKey,
        text:value.text,sequenceIndex:ordinal,sourceSequenceIndex:value.sequenceIndex,
        ...(value.sequenceOffset===undefined?{}:{sequenceOffset:value.sequenceOffset}),sourceOrder:value.order,
        tokens:sampleNarrativeSequenceTokens(value.text,maxTokensPerSpan,group.variant)};
    });
    uniqueSpans+=spans.length;
    for(let queryIndex=2;queryIndex<spans.length;queryIndex++){
      const query=spans[queryIndex]!;
      const prior=spans.slice(Math.max(0,queryIndex-maxPriorFragments),queryIndex);
      if(prior.length<2){insufficientCandidateQueries+=1;continue;}
      const lexicalMatches=prior.filter(candidate=>hasPriorContextLexicalAnchor(candidate.tokens,query.tokens,group.variant));
      const namedEntityMatches=uniqueNamedEntityOverlapCandidates(prior,query.text);
      const referenceMatches=uniqueNamedEntityReferenceCandidates(prior,query.text);
      const matches=namedEntityMatches.length>0?namedEntityMatches:
        referenceMatches.length>0&&lexicalMatches.length!==1?referenceMatches:lexicalMatches;
      if(matches.length>1){ambiguousQueries+=1;continue;}
      const answer:Span|undefined=matches.length===1?matches[0]:undefined;
      // Every prior fragment is a retrieval candidate; do not collapse the task
      // to an easy positive-plus-one-distractor pair.
      const fragments=prior.map(fragment=>({
        fragmentId:fragment.fragmentId,text:fragment.text,sequenceIndex:fragment.sequenceIndex,
        candidate:true,evidenceId:fragment.evidenceId,
        answer:answer?.fragmentId===fragment.fragmentId
      }));
      const record:NarrativeNeuralJointMemoryRecord=Object.freeze({
        queryId:"weak-memory-query:"+group.sourceId+":"+group.workId+":"+group.variant+":"+query.sourceSequenceIndex+":"+(query.sequenceOffset===undefined?"order-"+query.sourceOrder:"offset-"+query.sequenceOffset),
        sourceId:group.sourceId,licenseId:group.licenseId,workId:group.workId,
        ...(group.canonicalWorkId?{canonicalWorkId:group.canonicalWorkId}:{}),
        language:group.language,variant:group.variant,continuityId:group.continuityId,
        split:group.split,origin:group.origin,rightsVerified:group.rightsVerified,
        ...(group.rightsEvidenceUrl?{rightsEvidenceUrl:group.rightsEvidenceUrl}:{}),
        annotation:Object.freeze({status:"weak-label",ruleId:RULE_ID,
          queryEvidenceId:query.evidenceId,reviewerReferences:Object.freeze([])}),
        fragments:Object.freeze(fragments),
        query:Object.freeze({text:query.text,sequenceIndex:query.sequenceIndex}),
        answerable:answer!==undefined
      });
      rawRecords.push(record);
    }
  }
  const limits={train:config.maxQueriesPerSplit?.train??128,
    calibration:config.maxQueriesPerSplit?.calibration??32,test:config.maxQueriesPerSplit?.test??32};
  for(const split of SPLITS)invariant(Number.isSafeInteger(limits[split])&&limits[split]>=0&&limits[split]<=2048,"Límite de consultas por partición fuera de rango.");
  const selected:Record<"train"|"calibration"|"test",NarrativeNeuralJointMemoryRecord[]>={
    train:[],calibration:[],test:[]
  };
  for(const split of SPLITS){
    const candidates=rawRecords.filter(record=>record.split===split);
    selected[split]=selectBalancedQueries(candidates,limits[split]);
    generatedBySplit[split]=selected[split].length;
    answerableBySplit[split]=selected[split].filter(record=>record.answerable===true).length;
    unanswerableBySplit[split]=selected[split].filter(record=>record.answerable===false).length;
  }
  const records=[...selected.train,...selected.calibration,...selected.test];
  const candidateCountDistribution:Record<string,number>={};
  let totalCandidateCount=0;
  for(const record of records){
    const count=record.fragments.filter(fragment=>fragment.candidate).length;
    candidateCountDistribution[String(count)]=(candidateCountDistribution[String(count)]??0)+1;
    totalCandidateCount+=count;
  }
  const candidateQueriesBySplit=Object.fromEntries(SPLITS.map(split=>[
    split,rawRecords.filter(record=>record.split===split).length
  ])) as Record<"train"|"calibration"|"test",number>;
  const candidateAnswerableBySplit=Object.fromEntries(SPLITS.map(split=>[
    split,rawRecords.filter(record=>record.split===split&&record.answerable===true).length
  ])) as Record<"train"|"calibration"|"test",number>;
  const candidateUnanswerableBySplit=Object.fromEntries(SPLITS.map(split=>[
    split,rawRecords.filter(record=>record.split===split&&record.answerable===false).length
  ])) as Record<"train"|"calibration"|"test",number>;
  const report:NarrativeNeuralWeakMemoryRetrievalReport=Object.freeze({
    labelQuality:"weak-label",ruleId:RULE_ID,sourceExamples:examples.length,
    orderedWorkSequences:groups.size,uniqueSpans,ambiguousSequences,ambiguousQueries,
    insufficientCandidateQueries,
    candidateQueriesBySplit:Object.freeze(candidateQueriesBySplit),
    candidateAnswerableBySplit:Object.freeze(candidateAnswerableBySplit),
    candidateUnanswerableBySplit:Object.freeze(candidateUnanswerableBySplit),
    generatedQueries:records.length,
    candidateCountDistribution:Object.freeze(candidateCountDistribution),
    meanCandidatesPerQuery:records.length?totalCandidateCount/records.length:0,
    generatedBySplit:Object.freeze(generatedBySplit),answerableBySplit:Object.freeze(answerableBySplit),
    unanswerableBySplit:Object.freeze(unanswerableBySplit),maxPriorFragments,maxTokensPerSpan,
    rawTextPublished:false,goldEvaluation:false,productionEligible:false
  });
  return Object.freeze({records:Object.freeze(records),report});
}
