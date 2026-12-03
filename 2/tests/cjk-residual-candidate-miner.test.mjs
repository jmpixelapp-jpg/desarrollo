import test from "node:test";
import assert from "node:assert/strict";
import {mineCjkResidualNgramCandidates,stableDocumentBucket,isCjkNgramCandidateAllowed,isCjkWholeWordCandidateAllowed,buildCjkWordBoundaryCandidates,buildCjkWordBoundaryCandidateSpans,buildCjkResidualWholeWordCandidates,runCjkResidualMiner} from "../scripts/mine-cjk-residual-candidates.mjs";
import { buildCjkResidualCandidateReviewQueue } from "../scripts/build-cjk-residual-review-queue.mjs";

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

test("DATA-137 permite al minero reutilizar segmentos ICU validados de la adquisición", () => {
 const text="😀圖書館";
 const unresolvedRuns=[{start:2,end:text.length,surface:"圖書館"}];
 const segments=[{start:2,end:5,surface:"圖書館",ordinal:0}];
 const candidates=buildCjkResidualWholeWordCandidates("zh",text,unresolvedRuns,{
  maxGraphemes:24,
  icuWordSegments:segments
 });
 assert.equal(candidates.length,1);
 assert.deepEqual(candidates[0],{
  start:2,end:5,surface:"圖書館",graphemes:3,source:"icu-wordlike-whole-segment"
 });
 assert.throws(()=>buildCjkResidualWholeWordCandidates("zh",text,unresolvedRuns,{
  maxGraphemes:24,
  icuWordSegments:[{start:1,end:5,surface:"圖書館"}]
 }),/no coinciden con el texto fuente/u);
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
 assert.equal(isCjkWholeWordCandidateAllowed("zh","整理"),true);
 assert.equal(isCjkWholeWordCandidateAllowed("zh","一位"),false);
 assert.equal(isCjkWholeWordCandidateAllowed("th","ตรวจ"),true);
 assert.equal(isCjkWholeWordCandidateAllowed("th","ดูแล"),false);
});


test("conserva offsets UTF-16 exactos para cada candidato alineado con límites de palabra",()=>{
 const text="志愿者在图书馆整理资料，下一位工作人员负责保管。";
 const spans=buildCjkWordBoundaryCandidateSpans("zh",text);
 assert.ok(spans.some(item=>item.surface==="志愿者"&&item.start===0&&item.end===3));
 assert.ok(spans.some(item=>item.surface==="图书馆"&&item.start===4&&item.end===7));
 assert.ok(spans.every(item=>text.slice(item.start,item.end)===item.surface));
 const jaText="図書館の保管担当者は資料を整理して日付を記入する。";
 const ja=buildCjkWordBoundaryCandidateSpans("ja",jaText);
 assert.ok(ja.some(item=>item.surface==="担当者"&&item.start===6&&item.end===9));
});
test("solo admite superficies CJK alineadas con límites de palabra del texto de origen",()=>{
 const zh=buildCjkWordBoundaryCandidates("zh","志愿者在图书馆整理资料，下一位工作人员负责保管。");
 assert.equal(zh.has("志愿者"),true);
 assert.equal(zh.has("图书馆"),true);
 assert.equal(zh.has("下一位"),true);
 assert.equal(zh.has("下一"),false);

 const ja=buildCjkWordBoundaryCandidates("ja","図書館の保管担当者は資料を整理して日付を記入する。");
 for(const candidate of ["図書館","保管","担当者","資料","整理","日付","記入"])
  assert.equal(ja.has(candidate),true,candidate);

 const th=buildCjkWordBoundaryCandidates("th","เจ้าหน้าที่เปลี่ยนป้ายประกาศใหม่ ผู้ดูแลระบบตรวจสอบเอกสารทุกวัน ถ่ายภาพสถานที่");
 for(const candidate of ["เปลี่ยน","ผู้ดูแล","ถ่ายภาพ"])
  assert.equal(th.has(candidate),true,candidate);
 for(const fragment of ["เปลี่ย","จ้าหน้า","ยการ","ปลี่ย"])
  assert.equal(th.has(fragment),false,fragment);
});

test("extrae palabras ICU completas dentro de residuos sin cortar spans fuente en zh/ja/th",()=>{
 const samples=[
  ["zh","志愿者在图书馆整理资料，下一位工作人员负责保管。",["整理","资料","保管"]],
  ["ja","図書館の保管担当者は資料を整理して日付を記入する。",["図書館","保管","担当","資料","整理","日付","記入"]],
  ["th","เจ้าหน้าที่เปลี่ยนป้ายประกาศใหม่ ผู้ดูแลระบบตรวจสอบเอกสารทุกวัน ถ่ายภาพสถานที่",["เปลี่ยน","หน้าที่","ตรวจ","เอกสาร"]]
 ];
 for(const [language,text,expected] of samples){
  const spans=buildCjkResidualWholeWordCandidates(language,text,[{start:0,end:text.length,surface:text}]);
  assert.ok(spans.length>0,language);
  assert.ok(spans.every(item=>text.slice(item.start,item.end)===item.surface),language);
  assert.ok(spans.every(item=>item.source==="icu-wordlike-whole-segment"),language);
  for(const surface of expected){
   assert.ok(spans.some(item=>item.surface===surface&&text.slice(item.start,item.end)===surface),language+":"+surface);
  }
  if(language==="th"){
   for(const fragment of ["เปลี่ย","จ้าหน้า","ยการ","ปลี่ย"])
    assert.equal(spans.some(item=>item.surface===fragment),false,fragment);
  }
 }
});

test("el minero integra DATA-103/104/105/107 y conserva los 415 documentos CJK sin duplicarlos",async()=>{
 const report=await runCjkResidualMiner({writeReport:false});
 assert.equal(report.sourceDocumentCount,415);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl"),true);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl"),true);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl"),true);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl"),true);
 assert.equal(report.languages.find(item=>item.language==="zh").documents,283);
 assert.equal(report.languages.find(item=>item.language==="ja").documents,66);
 assert.equal(report.languages.find(item=>item.language==="th").documents,66);
 assert.equal(report.byTag.length,13);
 assert.equal(report.byTag.reduce((sum,item)=>sum+item.documents,0),415);
 assert.deepEqual(report.byTag.filter(item=>item.baseLanguage==="ja").map(item=>[item.tag,item.documents]),[["ja",35],["ja-JP",31]]);
 assert.deepEqual(report.byTag.filter(item=>item.baseLanguage==="th").map(item=>[item.tag,item.documents]),[["th",35],["th-TH",31]]);
 assert.equal(report.byTag.find(item=>item.tag==="zh-Hans").documents,31);
 assert.ok(report.byTag.every(item=>item.trainDocuments+item.holdoutDocuments+item.partialDocuments===item.documents));
 assert.ok(report.byTag.every(item=>item.candidates.every(candidate=>candidate.trainDocuments>=3&&candidate.holdoutDocuments>=2)));
 assert.ok(report.byTag.every(item=>item.wholeWordCandidates.every(candidate=>candidate.trainDocuments>=3&&candidate.holdoutDocuments>=2)));
 assert.equal(report.policy.automaticLexiconInsertion,false);
 assert.equal(report.policy.candidateMustAlignWithSourceWordBoundaries,true);
 const queue=buildCjkResidualCandidateReviewQueue(report);
 assert.equal(queue.sourceDocumentCount,415);
 assert.equal(queue.byTag.length,13);
 assert.equal(queue.byTag.reduce((sum,item)=>sum+item.documents,0),415);
 assert.deepEqual(queue.byTag.filter(item=>item.baseLanguage==="zh").map(item=>[item.tag,item.documents]),
  [["zh",35],["zh-CN",31],["zh-Hans",31],["zh-Hans-CN",31],["zh-Hant",31],["zh-Hant-HK",31],["zh-Hant-TW",31],["zh-HK",31],["zh-TW",31]]);
 assert.ok(queue.byTag.every(item=>item.trainDocuments+item.holdoutDocuments+item.partialDocuments===item.documents));
 assert.equal(queue.summary.tagCount,13);
 assert.equal(queue.summary.eligibleNgramCandidatesByChannel,43);
 assert.equal(queue.summary.eligibleIcuWholeWordCandidatesByChannel,179);
 assert.ok(queue.summary.crossChannelOverlaps>0);
 assert.equal(queue.policy.automaticLexiconInsertion,false);
 assert.equal(queue.policy.approvedLexiconInsertions,0);
 assert.equal(queue.policy.phase2Interpretation,"blocked");
 const chineseLibrary=queue.languages.find(item=>item.language==="zh").candidates
  .find(item=>item.surface==="圖書館");
 assert.ok(chineseLibrary);
 assert.deepEqual(chineseLibrary.channels,["exactBoundaryNgram","icuWholeWord"]);
 assert.equal(chineseLibrary.channelOverlap,true);
 assert.equal(chineseLibrary.exactBoundaryNgram.holdoutDocuments,6);
 assert.equal(chineseLibrary.icuWholeWord.holdoutDocuments,6);
 const serializedQueue=JSON.stringify(queue);
 assert.equal(Object.hasOwn(queue,"sourceFiles"),false);
 assert.equal(serializedQueue.includes("written-cjk-residual-supplement-30-data101.jsonl"),false);
 assert.equal(serializedQueue.includes('"documentId"'),false);
 assert.ok(report.languages.every(item=>item.eligibleCandidateCount>0));
 assert.ok(report.languages.every(item=>item.eligibleWholeWordCandidateCount>0));
 assert.ok(report.languages.every(item=>item.wholeWordCandidates.every(candidate=>
  candidate.trainDocuments>=3&&candidate.holdoutDocuments>=2
 )));
 assert.equal(report.policy.wholeWordCandidatesRequireExactIcuWordlikeSegments,true);
 assert.equal(report.policy.automaticLexiconInsertion,false);
});

test("calcula offsets de candidatos CJK en UTF-16 cuando hay caracteres astrales previos",()=>{
 const text="😀志愿者在图书馆整理资料。";
 const spans=buildCjkWordBoundaryCandidateSpans("zh",text);
 const volunteer=spans.find(item=>item.surface==="志愿者");
 const library=spans.find(item=>item.surface==="图书馆");
 assert.deepEqual(volunteer,{start:2,end:5,surface:"志愿者"});
 assert.deepEqual(library,{start:6,end:9,surface:"图书馆"});
 assert.equal(text.slice(volunteer.start,volunteer.end),volunteer.surface);
 assert.equal(text.slice(library.start,library.end),library.surface);
});

test("DATA-139 alinea 8.000 segmentos ICU con 8.000 tramos no resueltos en una pasada",()=>{
 const repetitions=8_000;
 const text="圖書館!".repeat(repetitions);
 const unresolvedRuns=[];
 const icuWordSegments=[];
 for(let index=0;index<repetitions;index+=1){
  const start=index*4;
  unresolvedRuns.push({start,end:start+3,surface:"圖書館"});
  icuWordSegments.push({start,end:start+3,surface:"圖書館",ordinal:index});
 }
 const candidates=buildCjkResidualWholeWordCandidates("zh",text,unresolvedRuns,{
  maxGraphemes:4,icuWordSegments
 });
 assert.equal(candidates.length,repetitions);
 assert.equal(candidates[0].start,0);
 assert.equal(candidates.at(-1).end,text.length-1);
 assert.ok(candidates.every(item=>text.slice(item.start,item.end)===item.surface));
});

test("DATA-139 rechaza tramos sin orden o superpuestos antes del barrido",()=>{
 const text="圖書館!整理!";
 assert.throws(()=>buildCjkResidualWholeWordCandidates("zh",text,[
  {start:4,end:6,surface:"整理"},
  {start:0,end:3,surface:"圖書館"}
 ],{icuWordSegments:[]}),/ordenados/u);
 assert.throws(()=>buildCjkResidualWholeWordCandidates("zh",text,[
  {start:0,end:3,surface:"圖書館"},
  {start:2,end:5,surface:"書館!"}
 ],{icuWordSegments:[]}),/no superpuestos/u);
});