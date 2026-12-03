import test from "node:test";
import assert from "node:assert/strict";
import { scanMultilingualConnectiveCandidates } from "../dist/index.js";

const causalForms = [
  ["en","because"],
  ["zh","因为"],
  ["es","porque"],
  ["fr","parce que"],
  ["de","weil"],
  ["ru","потому что"],
  ["ja","ので"],
  ["pt","porque"],
  ["it","perché"],
  ["ar","لأن"],
  ["ko","왜냐하면"],
  ["nl","omdat"],
  ["hi","क्योंकि"],
  ["bn","কারণ"],
  ["ur","کیونکہ"],
  ["tr","çünkü"],
  ["pl","ponieważ"],
  ["sv","eftersom"],
  ["fa","چون"],
  ["id","karena"],
  ["vi","bởi vì"],
  ["el","επειδή"],
  ["he","כי"],
  ["uk","тому що"],
  ["ro","pentru că"],
  ["cs","protože"],
  ["th","เพราะ"],
  ["da","fordi"],
  ["no","fordi"],
  ["ta","ஏனெனில்"]
];

test("recognizes one explicit causal connective candidate in each of the 30 language profiles",()=>{
  for(const [language,form] of causalForms){
    const text="alpha "+form+" omega";
    const snapshot={requestId:"causal-30-"+language,projectId:"causal-30-tests",documentId:"doc-"+language,revision:1,language,sourceFormat:"txt",text};
    const report=scanMultilingualConnectiveCandidates(snapshot);
    const matches=report.candidates.filter(candidate=>candidate.kind==="causal");
    assert.ok(matches.some(candidate=>candidate.evidence.excerpt===form),language);
    for(const candidate of matches){
      assert.equal(text.slice(candidate.evidence.start,candidate.evidence.end),candidate.evidence.excerpt,language);
      assert.equal(candidate.status,"lexical-candidate-not-clause-relation",language);
    }
  }
  assert.equal(causalForms.length,30);
});
