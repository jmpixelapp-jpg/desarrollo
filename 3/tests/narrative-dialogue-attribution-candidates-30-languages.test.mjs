import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, identifyNarrativeDialogueAttributionCandidates } from "../dist/index.js";

const speechForms = [
  ["en","said"],
  ["zh","说"],
  ["es","dijo"],
  ["fr","dit"],
  ["de","sagte"],
  ["ru","сказал"],
  ["ja","言った"],
  ["pt","disse"],
  ["it","disse"],
  ["ar","قال"],
  ["ko","말했다"],
  ["nl","zei"],
  ["hi","कहा"],
  ["bn","বলল"],
  ["ur","کہا"],
  ["tr","dedi"],
  ["pl","powiedział"],
  ["sv","sa"],
  ["fa","گفت"],
  ["id","berkata"],
  ["vi","nói"],
  ["el","είπε"],
  ["he","אמר"],
  ["uk","сказав"],
  ["ro","spuse"],
  ["cs","řekl"],
  ["th","พูด"],
  ["da","sagde"],
  ["no","sa"],
  ["ta","சொன்னான்"]
];

test("produces source-bound dialogue attribution candidates across all 30 language profiles",()=>{
  for(const [language,speech] of speechForms){
    const text= speech+" “hello”";
    const snapshot={requestId:"dialogue-30-"+language,projectId:"dialogue-30-tests",documentId:"doc-"+language,revision:1,language,sourceFormat:"txt",text};
    const signals=analyzeNarrativeSignals({requestId:snapshot.requestId,snapshot});
    const report=identifyNarrativeDialogueAttributionCandidates({snapshot,report:signals});
    assert.equal(report.language,language,language);
    assert.equal(report.counts.dialogueSpans,1,language);
    assert.equal(report.counts.candidateLinks,1,language);
    assert.equal(report.candidates[0].speechEvidence.excerpt,speech,language);
    assert.equal(report.candidates[0].dialogueEvidence.excerpt,"hello",language);
    assert.equal(report.candidates[0].speakerResolution,"not-assessed",language);
  }
  assert.equal(speechForms.length,30);
});
