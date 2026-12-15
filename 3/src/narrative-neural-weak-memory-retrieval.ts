
export interface NarrativeNeuralWeakMemoryFragment {
  readonly fragmentId: string;
  readonly text: string;
  readonly sequenceIndex: number;
  readonly candidate: boolean;
  readonly evidenceId: string;
  readonly answer: boolean;
  readonly sourceWorkId: string;
  readonly sourceSplit: "train"|"calibration"|"test";
}
export interface NarrativeNeuralWeakMemoryRecord {
  readonly queryId: string;
  readonly sourceId: string;
  readonly workId: string;
  readonly language: string;
  readonly variant: string;
  readonly continuityId: string;
  readonly split: "train" | "calibration" | "test";
  readonly origin: "external-corpus" | "project-original";
  readonly rightsVerified: true;
  readonly rightsEvidenceUrl?: string;
  readonly licenseId?: string;
  readonly annotation: {
    readonly status: "weak-label";
    readonly ruleId: string;
    readonly queryEvidenceId: string;
    readonly reviewerReferences: readonly string[];
  };
  readonly fragments: readonly NarrativeNeuralWeakMemoryFragment[];
  readonly query: { readonly text: string; readonly sequenceIndex: number };
  readonly answerable: boolean;
}
export interface NarrativeNeuralWeakMemoryRetrievalReport {
  /** Candidate query pool before any maxQueriesPerSplit cap is applied. */
  readonly availableBySplit: Readonly<Record<"train"|"calibration"|"test",number>>;
  /** Queries retained after deterministic class-stratified sampling. */
  readonly generatedBySplit: Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly answerableBySplit: Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly unanswerableBySplit: Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly crossWorkDistractorsBySplit: Readonly<Record<"train"|"calibration"|"test",number>>;
  readonly ambiguousQueries: number;
  readonly goldEvaluation: false;
  readonly productionEligible: false;
  readonly rawTextPublished: false;
}
export interface NarrativeNeuralWeakMemoryRetrievalOptions {
  readonly allowProjectOriginalWeakLabels?: boolean;
  readonly maxQueriesPerSplit?: Partial<Record<"train"|"calibration"|"test",number>>;
}
type NarrativeNeuralExample={readonly id:string;readonly text:string;readonly language:string;readonly variant:string;readonly task:string;readonly label:string;readonly provenance:{readonly origin:string;readonly sourceId:string;readonly workId:string;readonly split:string;readonly rightsVerified?:boolean;readonly rightsEvidenceUrl?:string;readonly licenseId?:string;readonly sequenceOrderKnown?:boolean};readonly continuity?:{readonly continuityId:string;readonly sequenceIndex:number;readonly sequenceOffset?:number}};
const RULE="ordered-paragraph-idf-anchor-with-split-matched-distractor-v6";
const STOP=new Set(["a","al","de","del","el","la","las","los","un","una","unos","unas","y","o","en","por","para","con","sin","que","se","su","sus","the","a","an","and","or","of","to","in","on","at","is","was","were","be","as","it","he","she","they","his","her","their","this","that","by"]);
function tokens(text:string,locale:string):string[]{
  const source=text.normalize("NFKC");
  let normalized:string;
  try{
    // Locale-aware casing is required before segmentation (notably tr/az I/İ).
    normalized=source.toLocaleLowerCase(locale);
  }catch{
    // Invalid or unsupported locale: deterministic Unicode fallback.
    normalized=source.toLocaleLowerCase("und");
  }
  try{
    return Array.from(new Intl.Segmenter(locale,{granularity:"word"}).segment(normalized))
      .filter(part=>part.isWordLike).map(part=>part.segment).filter(token=>Array.from(token).length>1&&!STOP.has(token));
  }catch{return (normalized.match(/[\\p{L}\\p{M}\\p{N}]{2,}/gu)??[]).filter(token=>Array.from(token).length>1&&!STOP.has(token));}
}
function invariant(ok:unknown,message:string):asserts ok{if(!ok)throw new TypeError(message);}
/** Exposes the retrieval tokenizer for deterministic locale-contract tests. */
export function tokenizeNarrativeMemoryTokens(text:string,locale:string):readonly string[]{
  invariant(typeof text==="string"&&text.length<=16384&&typeof locale==="string"&&locale.length>0,
    "Texto o locale de tokenización de memoria inválido.");
  return Object.freeze(tokens(text,locale));
}
type Split="train"|"calibration"|"test";
type WorkGroup={first:NarrativeNeuralExample;items:Array<{example:NarrativeNeuralExample;inputOrder:number}>};
/**
 * Deterministically samples both retrieval classes across their full input order.
 * Equal class quotas prevent prevalence skew; evenly spaced indices avoid
 * systematically selecting only the earliest works in a sorted manifest.
 */
export function sampleNarrativeWeakMemoryRecords<T extends {readonly answerable:boolean}>(
  items:readonly T[],limit:number
):readonly T[]{
  invariant(Array.isArray(items)&&Number.isSafeInteger(limit)&&limit>=0,
    "Lista o límite de muestreo de memoria inválido.");
  if(items.length<=limit)return Object.freeze([...items]);
  const positives=items.filter(item=>item.answerable);
  const negatives=items.filter(item=>!item.answerable);
  const evenly=(pool:readonly T[],count:number):T[]=>{
    if(count<=0)return [];
    if(count>=pool.length)return [...pool];
    if(count===1)return [pool[Math.floor((pool.length-1)/2)]!];
    return Array.from({length:count},(_,index)=>
      pool[Math.round(index*(pool.length-1)/(count-1))]!);
  };
  if(positives.length===0||negatives.length===0)return Object.freeze(evenly(items,limit));
  let positiveCount=Math.min(positives.length,Math.floor(limit/2));
  let negativeCount=Math.min(negatives.length,Math.floor(limit/2));
  let remaining=limit-positiveCount-negativeCount;
  // Spend odd capacity, and capacity left by a minority class, on the class
  // with the larger unsampled pool. Ties are deterministic and favor positives.
  while(remaining>0){
    const positiveCapacity=positives.length-positiveCount;
    const negativeCapacity=negatives.length-negativeCount;
    if(positiveCapacity<=0&&negativeCapacity<=0)break;
    if(positiveCapacity>=negativeCapacity&&positiveCapacity>0)positiveCount+=1;
    else if(negativeCapacity>0)negativeCount+=1;
    remaining-=1;
  }
  return Object.freeze([...evenly(positives,positiveCount),...evenly(negatives,negativeCount)]);
}
export function buildNarrativeNeuralWeakMemoryRetrievalRecords(
  examples:readonly NarrativeNeuralExample[],
  options:NarrativeNeuralWeakMemoryRetrievalOptions={}
):Readonly<{records:readonly NarrativeNeuralWeakMemoryRecord[];report:NarrativeNeuralWeakMemoryRetrievalReport}>{
  invariant(Array.isArray(examples),"Los ejemplos de memoria deben ser una lista.");
  invariant(options&&typeof options==="object"&&!Array.isArray(options),"Opciones de memoria inválidas.");
  const groups=new Map<string,WorkGroup>();
  for(let index=0;index<examples.length;index++){
    const ex=examples[index]!;
    invariant(ex&&typeof ex==="object"&&typeof ex.text==="string"&&ex.text.trim().length>0&&ex.text.length<=16384,
      "Ejemplo de memoria vacío o inválido.");
    invariant(ex.provenance&&["train","calibration","test"].includes(ex.provenance.split),"Partición de memoria inválida.");
    invariant(ex.continuity&&ex.continuity.continuityId===ex.provenance.workId&&
      Number.isSafeInteger(ex.continuity.sequenceIndex)&&ex.continuity.sequenceIndex>=0,"La secuencia requiere continuidad y orden de obra verificados.");
    const p=ex.provenance as typeof ex.provenance & {sequenceOrderKnown?:boolean};
    if(ex.provenance.origin==="external-corpus"){
      invariant(ex.provenance.rightsVerified===true&&typeof ex.provenance.rightsEvidenceUrl==="string"&&
        /^https:\/\//u.test(ex.provenance.rightsEvidenceUrl),"Los fragmentos externos requieren derechos revisados y evidencia HTTPS.");
    }else if(ex.provenance.origin==="project-original"){
      if(options.allowProjectOriginalWeakLabels!==true)continue;
      invariant(ex.provenance.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&
        ex.provenance.licenseId==="project-created-internal"&&ex.provenance.rightsVerified===true,
        "La supervisión interna requiere la colección original del proyecto y derechos verificados.");
    }else throw new TypeError("El generador de memoria no admite datos sintéticos ni orígenes desconocidos.");
    invariant(p.sequenceOrderKnown!==false,"El orden de la secuencia no está verificado.");
    invariant(typeof ex.provenance.sourceId==="string"&&ex.provenance.sourceId.trim().length>0&&
      typeof ex.provenance.workId==="string"&&ex.provenance.workId.trim().length>0,
      "La procedencia de la obra es incompleta.");
    const key=[ex.provenance.sourceId,ex.provenance.workId,ex.provenance.split,ex.language,ex.variant].join("\u0000");
    let group=groups.get(key);
    if(!group){group={first:ex,items:[]};groups.set(key,group);}
    group.items.push({example:ex,inputOrder:index});
  }
  type SpanItem={item:{example:NarrativeNeuralExample;inputOrder:number};workId:string};
  const prepared:Array<{group:WorkGroup;ordered:Array<{example:NarrativeNeuralExample;inputOrder:number}>}>=[];
  const spanPools=new Map<string,SpanItem[]>();
  for(const group of groups.values()){
    const sorted=[...group.items].sort((a,b)=>{
      const x=a.example.continuity!,y=b.example.continuity!;
      if(x.sequenceIndex!==y.sequenceIndex)return x.sequenceIndex-y.sequenceIndex;
      if(x.sequenceOffset!==undefined&&y.sequenceOffset!==undefined)return x.sequenceOffset-y.sequenceOffset;
      if(x.sequenceOffset!==undefined)return -1;
      if(y.sequenceOffset!==undefined)return 1;
      return a.inputOrder-b.inputOrder;
    });
    // Eight task labels repeat each paragraph. Deduplicate spans before
    // constructing query/candidate pairs.
    const seenSpans=new Set<string>();
    const ordered=sorted.filter(item=>{
      const c=item.example.continuity!;
      const key=c.sequenceIndex+":"+(c.sequenceOffset??"none")+":"+item.example.text;
      if(seenSpans.has(key))return false;
      seenSpans.add(key);return true;
    });
    prepared.push({group,ordered});
    const first=group.first,p=first.provenance;
    const poolKey=[p.sourceId,p.split,first.language,first.variant].join("\u0000");
    const pool=spanPools.get(poolKey)??[];
    for(const item of ordered)pool.push({item,workId:p.workId});
    spanPools.set(poolKey,pool);
  }
  const candidates:Array<NarrativeNeuralWeakMemoryRecord>=[];
  let ambiguousQueries=0;
  for(const preparedGroup of prepared){
    const {group,ordered}=preparedGroup;
    const first=group.first,p=first.provenance;
    const poolKey=[p.sourceId,p.split,first.language,first.variant].join("\u0000");
    const pool=spanPools.get(poolKey)??[];
    for(let queryIndex=1;queryIndex<ordered.length;queryIndex++){
      const queryItem=ordered[queryIndex]!;
      const previousItem=ordered[queryIndex-1]!;
      // A query is a new ordered paragraph/turn, not merely another chunk
      // from the same source paragraph.
      if(queryItem.example.continuity!.sequenceIndex<=previousItem.example.continuity!.sequenceIndex)continue;
      const prior=ordered.slice(0,queryIndex);
      const queryTokens=new Set(tokens(queryItem.example.text,queryItem.example.variant));
      if(queryTokens.size===0)continue;
      let answerable=false;
      let selected:SpanItem[]=[];
      if(prior.length===1){
        // Two-span works still yield a valid retrieval task: the only prior
        // paragraph is the possible evidence, while the distractor comes from
        // another work in the same split, language and exact variant.
        const priorItem=prior[0]!;
        const priorTokens=new Set(tokens(priorItem.example.text,priorItem.example.variant));
        answerable=[...queryTokens].some(token=>priorTokens.has(token));
        const distractor=pool.find(candidate=>{
          if(candidate.workId===p.workId)return false;
          const candidateTokens=new Set(tokens(candidate.item.example.text,candidate.item.example.variant));
          return ![...queryTokens].some(token=>candidateTokens.has(token));
        });
        if(!distractor)continue;
        selected=[{item:priorItem,workId:p.workId},distractor];
      }else{
        const priorTokenSets=prior.map(item=>new Set(tokens(item.example.text,item.example.variant)));
        const documentFrequency=new Map<string,number>();
        for(const tokenSet of priorTokenSets)for(const token of tokenSet)documentFrequency.set(token,(documentFrequency.get(token)??0)+1);
        const scored=prior.map((item,index)=>{
          const tokenSet=priorTokenSets[index]!;
          const overlap=[...queryTokens].filter(token=>tokenSet.has(token));
          const score=overlap.reduce((sum,token)=>sum+Math.log((prior.length+1)/((documentFrequency.get(token)??0)+1))+1,0);
          return {item,score};
        }).sort((a,b)=>b.score-a.score);
        const best=scored[0]!,runnerUp=scored[1]!;
        const hasAnchor=best.score>0;
        const uniqueAnchor=hasAnchor&&(!runnerUp||runnerUp.score===0||
          (best.score>=runnerUp.score*1.25&&best.score-runnerUp.score>=0.5));
        if(hasAnchor&&!uniqueAnchor){ambiguousQueries+=1;continue;}
        answerable=uniqueAnchor;
        if(answerable){
          const distractor=scored.find(candidate=>candidate.item!==best.item);
          if(!distractor)continue;
          selected=[
            {item:best.item,workId:p.workId},
            {item:distractor.item,workId:p.workId}
          ];
        }else{
          selected=prior.slice(0,2).map(item=>({item,workId:p.workId}));
        }
      }
      const sequence=queryItem.example.continuity!.sequenceIndex;
      const sourceKey=p.sourceId+"-"+p.workId+"-"+p.split+"-"+sequence;
      candidates.push(Object.freeze({
        queryId:"weak-memory-query-"+sourceKey,sourceId:p.sourceId,workId:p.workId,
        language:first.language,variant:first.variant,continuityId:first.continuity!.continuityId,
        split:p.split as Split,origin:p.origin as "external-corpus"|"project-original",rightsVerified:true,
        ...(p.origin==="external-corpus"&&p.rightsEvidenceUrl?{rightsEvidenceUrl:p.rightsEvidenceUrl}:{}),
        ...(p.origin==="project-original"?{licenseId:p.licenseId}:{}),
        annotation:Object.freeze({status:"weak-label",ruleId:RULE,
          queryEvidenceId:"query-evidence-"+sourceKey,reviewerReferences:Object.freeze([])}),
        fragments:Object.freeze(selected.map((span,index)=>Object.freeze({
          fragmentId:"memory-fragment-"+sourceKey+"-"+index,text:span.item.example.text,
          sequenceIndex:span.item.example.continuity!.sequenceIndex,candidate:true,
          evidenceId:"memory-evidence-"+sourceKey+"-"+index,answer:answerable&&index===0,
          sourceWorkId:span.workId,sourceSplit:p.split as Split
        }))),
        query:Object.freeze({text:queryItem.example.text,sequenceIndex:queryItem.example.continuity!.sequenceIndex}),
        answerable
      }));
    }
  }
  const records:Array<NarrativeNeuralWeakMemoryRecord>=[];
  const availableBySplit={train:0,calibration:0,test:0};
  const generatedBySplit={train:0,calibration:0,test:0};
  const answerableBySplit={train:0,calibration:0,test:0};
  const unanswerableBySplit={train:0,calibration:0,test:0};
  const crossWorkDistractorsBySplit={train:0,calibration:0,test:0};
  for(const split of ["train","calibration","test"] as const){
    const splitItems=candidates.filter(x=>x.split===split);
    availableBySplit[split]=splitItems.length;
    const limit=options.maxQueriesPerSplit?.[split]??Number.MAX_SAFE_INTEGER;
    invariant(Number.isSafeInteger(limit)&&limit>=0&&limit<=Number.MAX_SAFE_INTEGER,"Límite de consultas por partición inválido.");
    for(const record of sampleNarrativeWeakMemoryRecords(splitItems,limit)){
      records.push(record);generatedBySplit[split]+=1;
      if(record.answerable)answerableBySplit[split]+=1;else unanswerableBySplit[split]+=1;
      if(record.fragments.some(fragment=>fragment.sourceWorkId!==record.workId))crossWorkDistractorsBySplit[split]+=1;
    }
  }
  return Object.freeze({records:Object.freeze(records),report:Object.freeze({
    availableBySplit:Object.freeze(availableBySplit),
    generatedBySplit:Object.freeze(generatedBySplit),answerableBySplit:Object.freeze(answerableBySplit),
    unanswerableBySplit:Object.freeze(unanswerableBySplit),
    crossWorkDistractorsBySplit:Object.freeze(crossWorkDistractorsBySplit),ambiguousQueries,
    goldEvaluation:false as const,productionEligible:false as const,rawTextPublished:false as const
  })});
}
