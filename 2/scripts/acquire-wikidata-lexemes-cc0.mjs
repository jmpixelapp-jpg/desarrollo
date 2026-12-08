#!/usr/bin/env node
/**
 * Acquire CC0 Wikidata Lexeme forms and grammatical features for DATA-30.
 * Only the Lexeme namespace is queried. Each language is persisted immediately.
 * Lexemes are split by lexical-entry ID to prevent form-level leakage.
 */
import {createHash} from "node:crypto";
import {mkdir,readFile,rename,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
const ENDPOINT="https://query.wikidata.org/sparql";
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/wikidata-lexemes");
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
const value=x=>x?.value??"";
async function atomic(path,body){const tmp=path+"."+process.pid+".tmp";await writeFile(tmp,body,{flag:"w",mode:0o600});await rename(tmp,path);}
async function query(q){
 const url=ENDPOINT+"?query="+encodeURIComponent(q)+"&format=json";
 for(let attempt=0;attempt<3;attempt++){
  let response;
  try{response=await fetch(url,{headers:{accept:"application/sparql-results+json","user-agent":"DATA-30-Wikidata-Lexeme-CC0/1.0"},signal:AbortSignal.timeout(25_000)});}
  catch(error){if(attempt===2)throw error;await sleep(2500*(attempt+1));continue;}
  if(response.ok)return await response.json();
  const body=(await response.text()).slice(0,300);
  if(![429,500,502,503,504,509].includes(response.status)||attempt===2)throw new Error("WDQS HTTP "+response.status+": "+body);
  const retry=Number(response.headers.get("retry-after"));
  await sleep(Number.isFinite(retry)&&retry>0?Math.min(15_000,retry*1000):2500*(attempt+1));
 }
 throw new Error("WDQS retry limit exceeded.");
}
function splitFor(id){const n=parseInt(hash("DATA30-WDQS-LEXEME-SPLIT-v1:"+id).slice(0,8),16)%100;return n<90?"train":n<95?"dev":"test";}
async function main(){
 await mkdir(OUT,{recursive:true,mode:0o700});
 const shardDir=join(OUT,"by-language");await mkdir(shardDir,{recursive:true,mode:0o700});
 const manifestPath=join(OUT,"WIKIDATA-LEXEMES-CC0-MANIFEST.json");
 let manifest={dataset:"Wikidata Lexeme namespace",endpoint:ENDPOINT,rightsBasis:"CC0-1.0",rightsEvidence:"Wikidata official licensing policy explicitly includes the Lexeme namespace in its CC0 structured-data dedication.",sourceUrl:"https://www.wikidata.org/wiki/Wikidata:Licensing",queryLanguageCodes:LANGS,completedLanguages:[],coverage:{},errors:{},acquiredAt:new Date().toISOString(),status:"ACQUISITION_IN_PROGRESS"};
 try{manifest=JSON.parse(await readFile(manifestPath,"utf8"));}catch{}
 const completed=new Set(manifest.completedLanguages??[]);
 const manifestWriteQueue={current:Promise.resolve()};
 const persistManifest=async()=>{manifestWriteQueue.current=manifestWriteQueue.current.then(()=>atomic(manifestPath,JSON.stringify(manifest,null,2)+"\\n"));await manifestWriteQueue.current;};
 let nextLanguageIndex=0;
 const acquireLanguage=async lang=>{
  const file=join(shardDir,lang+".jsonl");
  if(completed.has(lang)){try{await readFile(file);return;}catch{completed.delete(lang);}}
  const sparql='SELECT ?lexeme ?lemma ?category ?form ?representation ?feature WHERE { { SELECT DISTINCT ?lexeme WHERE { ?lexeme a ontolex:LexicalEntry; wikibase:lemma ?candidateLemma; dct:language/wdt:P218 "'+lang+'" . } ORDER BY ?lexeme LIMIT 300 } ?lexeme wikibase:lemma ?lemma; wikibase:lexicalCategory ?category; ontolex:lexicalForm ?form . ?form ontolex:representation ?representation; wikibase:grammaticalFeature ?feature . } ORDER BY ?lexeme ?form ?feature LIMIT 1500';
  try{
   const result=await query(sparql),rows=result.results.bindings.map(x=>{
    const lexemeUri=value(x.lexeme),lexemeId=lexemeUri.split("/").at(-1);
    const record={task:"morphology",sourceLanguageTag:lang,targetLanguageTag:lang,inputText:JSON.stringify({lemma:value(x.lemma),lexicalCategory:value(x.category).split("/").at(-1)}),targetText:JSON.stringify({inflectedForm:value(x.representation),grammaticalFeature:value(x.feature).split("/").at(-1)}),provenance:{rightsBasis:"CC0-1.0",rightsEvidence:"Wikidata official licensing policy; Lexeme namespace is CC0.",sourceUrl:"https://www.wikidata.org/wiki/Wikidata:Licensing",sourceId:"Wikidata-CC0-Lexeme",documentId:lexemeId+":"+value(x.form).split("/").at(-1)+":"+value(x.feature).split("/").at(-1),sha256:hash(JSON.stringify(x)),split:splitFor(lexemeId)},supervision:{kind:"morphological-analysis",reviewStatus:"source-annotated",definition:"Predict source-provided inflected lexical form and grammatical feature from lemma and lexical category.",annotationSource:"Wikidata Lexeme namespace: wikibase:lemma, wikibase:lexicalCategory, ontolex:representation, wikibase:grammaticalFeature."}};
    return record;
   });
   await atomic(file,rows.map(x=>JSON.stringify(x)).join("\\n")+(rows.length?"\\n":""));
   completed.add(lang);delete manifest.errors[lang];manifest.completedLanguages=[...completed].sort();
   const uniqueBySplit={train:new Set(),dev:new Set(),test:new Set()};
   for(const row of rows)uniqueBySplit[row.provenance.split].add(row.provenance.documentId.split(":")[0]);
   manifest.coverage[lang]={rows:rows.length,uniqueLexemes:new Set(rows.map(x=>x.provenance.documentId.split(":")[0])).size,train:rows.filter(x=>x.provenance.split==="train").length,dev:rows.filter(x=>x.provenance.split==="dev").length,test:rows.filter(x=>x.provenance.split==="test").length,uniqueLexemesBySplit:Object.fromEntries(Object.entries(uniqueBySplit).map(([split,ids])=>[split,ids.size]))};
  }catch(error){manifest.errors[lang]=String(error?.message??error);}
  manifest.status="ACQUISITION_IN_PROGRESS";await persistManifest();await sleep(1000);
 };
 await Promise.all(Array.from({length:2},async()=>{
  while(nextLanguageIndex<LANGS.length){const lang=LANGS[nextLanguageIndex++];await acquireLanguage(lang);}
 }));
 const combined={train:[],dev:[],test:[]};
 for(const lang of LANGS){try{const raw=await readFile(join(shardDir,lang+".jsonl"),"utf8");for(const line of raw.split(/\r?\n/u)){if(!line.trim())continue;const row=JSON.parse(line);combined[row.provenance.split].push(row);}}catch{}}
 const totals={};
 for(const split of ["train","dev","test"]){const body=combined[split].map(x=>JSON.stringify(x)).join("\n")+(combined[split].length?"\n":"");await atomic(join(OUT,split+".jsonl"),body);totals[split]=combined[split].length;}
 manifest.completedLanguages=[...completed].sort();manifest.totals=totals;const coveredLanguages=LANGS.filter(lang=>(manifest.coverage?.[lang]?.rows??0)>0);const zeroRowLanguages=LANGS.filter(lang=>(manifest.coverage?.[lang]?.rows??0)===0);manifest.coverageSummary={requiredBaseLanguages:30,queriedLanguages:completed.size,coveredBaseLanguages:coveredLanguages.length,missingBaseLanguages:zeroRowLanguages,coveragePercent:Number((coveredLanguages.length/30*100).toFixed(2)),requiredRegionalVariants:97,regionalVariantsInferred:false};manifest.status=completed.size===LANGS.length&&zeroRowLanguages.length===0?"ACQUISITION_COMPLETE":"ACQUISITION_PARTIAL";manifest.limitations=["Only lexemes with at least one source-provided form and grammatical feature are retained.","Coverage is by Wikidata language code, not all 97 regional DATA-30 tags.","A structured lexeme/form is morphology supervision; it does not supervise syntax, discourse, QA or contextual semantics.","Rows are source-annotated, not independently human-reviewed."];
 await atomic(manifestPath,JSON.stringify(manifest,null,2)+"\n");
 process.stdout.write(JSON.stringify({status:manifest.status,completedLanguages:completed.size,totalLanguages:LANGS.length,totals,errors:manifest.errors,outputDirectory:OUT},null,2)+"\n");
}
main().catch(error=>{process.stderr.write("WIKIDATA LEXEME ACQUISITION FAILED: "+(error?.stack??String(error))+"\n");process.exitCode=1;});
