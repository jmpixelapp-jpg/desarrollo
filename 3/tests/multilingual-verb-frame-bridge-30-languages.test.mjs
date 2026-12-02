import test from "node:test";
import assert from "node:assert/strict";
import {bridgeMultilingualVerbalCandidatesToFrames} from "../dist/multilingual-verb-frame-bridge.js";

const samples = [
  ["en","She is here.","is"],["zh","他去学校。","去"],["es","Ella es buena.","es"],
  ["fr","Elle est ici.","est"],["de","Sie ist hier.","ist"],["ru","Он идёт домой.","идёт"],
  ["ja","彼は行く。","行く"],["pt","Ela está aqui.","está"],["it","Lei è qui.","è"],
  ["ar","هو يذهب.","يذهب"],["ko","그는 간다.","간다"],["nl","Hij is hier.","is"],
  ["hi","वह जाता है।","जाता"],["bn","সে যায়।","যায়"],["ur","وہ جاتا ہے۔","جاتا"],
  ["tr","O eve gider.","gider"],["pl","On jest tutaj.","jest"],["sv","Hon är här.","är"],
  ["fa","او می‌رود.","می‌رود"],["id","Dia pergi.","pergi"],["vi","Anh đi.","đi"],
  ["el","Αυτός είναι εδώ.","είναι"],["he","הוא הולך.","הולך"],["uk","Він іде.","іде"],
  ["ro","El merge.","merge"],["cs","On jde.","jde"],["th","เขาไปบ้าน","ไป"],
  ["da","Hun er her.","er"],["no","Han er her.","er"],["ta","அவன் செல்.","செல்"]
];

function evidence(snapshot,start,end) {
  return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    start,end,excerpt:snapshot.text.slice(start,end)};
}

test("aligns an explicitly annotated predicate span in each of the 30 language codes",()=>{
  for (const [language,text,lexeme] of samples) {
    const snapshot={projectId:"p",documentId:"doc-"+language,revision:1,language,text,sourceFormat:"txt"};
    const start=text.indexOf(lexeme);
    assert.notEqual(start,-1,language+" sample must contain its target lexeme");
    const end=start+lexeme.length;
    const annotation={
      annotationId:"ann-"+language,propositionId:"prop-"+language,language,
      propositionEvidence:evidence(snapshot,0,text.length),
      predicateEvidence:evidence(snapshot,start,end),
      participants:[],annotationOrigin:"synthetic-test"
    };
    const report=bridgeMultilingualVerbalCandidatesToFrames({snapshot,annotations:[annotation]});
    assert.ok(report.links.some(link=>link.match==="exact-span"),language+" must align exact predicate evidence");
    assert.equal(report.counts.syntheticLinks,1,language+" provenance must remain synthetic");
    assert.equal(report.counts.humanAuthoredLinks,0,language+" must not imply human validation");
    for (const link of report.links) {
      assert.equal(snapshot.text.slice(link.candidateEvidence.start,link.candidateEvidence.end),link.candidateEvidence.excerpt);
      assert.equal(link.status,"annotation-alignment-only-not-predicate-validation");
    }
  }
});

test("reports the expected fixed 30-code sample matrix",()=>{
  assert.equal(samples.length,30);
  assert.equal(new Set(samples.map(([language])=>language)).size,30);
});
