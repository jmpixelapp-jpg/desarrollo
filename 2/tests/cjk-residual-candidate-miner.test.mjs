import test from "node:test";
import assert from "node:assert/strict";
import {mineCjkResidualNgramCandidates,stableDocumentBucket,isCjkNgramCandidateAllowed,runCjkResidualMiner} from "../scripts/mine-cjk-residual-candidates.mjs";

test("la partición documental SHA-256 es determinista",()=>{
 assert.equal(stableDocumentBucket("doc-cjk-17"),stableDocumentBucket("doc-cjk-17"));
 assert.notEqual(stableDocumentBucket("doc-cjk-17",7),-1);
});

test("solo propone n-gramas recurrentes que también aparecen en documentos holdout",()=>{
 const documents=[];
 let train=0,holdout=0,index=0;
 while(train<8||holdout<4){
  const documentId="zh-fixture-"+index++;
  const isHoldout=stableDocumentBucket(documentId)===0;
  if(isHoldout&&holdout>=4)continue;
  if(!isHoldout&&train>=8)continue;
  documents.push({language:"zh",documentId,text:"龘靐齉爩龘靐齉爩，龘靐齉爩。"});
  if(isHoldout)holdout+=1;else train+=1;
 }
 const result=mineCjkResidualNgramCandidates(documents,{
  minTrainDocuments:3,minTrainOccurrences:3,minHoldoutDocuments:2,minHoldoutOccurrences:2,
  maxCandidatesPerLanguage:50
 });
 const zh=result.languages.find(item=>item.language==="zh");
 assert.equal(zh.documents,12);
 assert.ok(zh.candidates.length>0);
 assert.ok(zh.candidates.every(item=>item.trainDocuments>=3&&item.holdoutDocuments>=2));
 assert.ok(zh.candidates.every(item=>Number.isFinite(item.rankScore)&&item.rankScore>=0));
 assert.ok(zh.candidates.every(item=>item.trainDocumentSupportRate>0&&item.holdoutDocumentSupportRate>0));
 assert.ok(zh.candidates.every(item=>item.leftContextDiversity>=1&&item.rightContextDiversity>=1));
 assert.ok(zh.candidates.every(item=>["recurrent","recurrent-diverse"].includes(item.evidenceTier)));
 assert.equal(result.policy.contextCountsOnly,true);
 assert.equal(result.policy.rankingUsesDocumentSupportAndContextDiversity,true);
 assert.equal(result.policy.automaticLexiconInsertion,false);
 assert.equal(result.policy.fullSourceDocumentsIncluded,false);
});

test("rechaza IDs duplicados y no convierte train sin holdout en candidato",()=>{
 const docs=[
  {language:"ja",documentId:"same-id",text:"龘靐齉爩龘靐齉爩"},
  {language:"ja",documentId:"same-id",text:"龘靐齉爩龘靐齉爩"}
 ];
 assert.throws(()=>mineCjkResidualNgramCandidates(docs),/duplicado/u);
 const one=[{language:"th",documentId:"only-train",text:"龘靐齉爩龘靐齉爩"}];
 const result=mineCjkResidualNgramCandidates(one,{minTrainDocuments:1,minTrainOccurrences:1,minHoldoutDocuments:1,minHoldoutOccurrences:1});
 assert.equal(result.languages.find(item=>item.language==="th").candidates.length,0);
});

test("aplica filtros específicos para conectores chinos, kana gramaticales y fragmentos tailandeses",()=>{
 assert.equal(isCjkNgramCandidateAllowed("zh","上的"),false);
 assert.equal(isCjkNgramCandidateAllowed("zh","多了一"),false);
 assert.equal(isCjkNgramCandidateAllowed("zh","值班记录"),true);
 assert.equal(isCjkNgramCandidateAllowed("ja","てい"),false);
 assert.equal(isCjkNgramCandidateAllowed("ja","残って"),false);
 assert.equal(isCjkNgramCandidateAllowed("ja","保管"),true);
 assert.equal(isCjkNgramCandidateAllowed("th","อง"),false);
 assert.equal(isCjkNgramCandidateAllowed("th","ภาษา"),true);
});

test("el minero integra DATA-103/104/105/106 y conserva los 425 documentos CJK sin duplicarlos",async()=>{
 const report=await runCjkResidualMiner({writeReport:false});
 assert.equal(report.sourceDocumentCount,425);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl"),true);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl"),true);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl"),true);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-soundscape-supplement-30/soundscape-supplement-data106.jsonl"),true);
 assert.equal(report.languages.find(item=>item.language==="zh").documents,291);
 assert.equal(report.languages.find(item=>item.language==="ja").documents,67);
 assert.equal(report.languages.find(item=>item.language==="th").documents,67);
 assert.equal(report.policy.automaticLexiconInsertion,false);
});
