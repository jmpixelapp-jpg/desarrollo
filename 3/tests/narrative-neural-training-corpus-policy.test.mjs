import test from "node:test";
import assert from "node:assert/strict";
import { assessProjectOriginalHumanAuthoredCorpus } from "../scripts/narrative-neural-training-corpus-policy.mjs";
test("blocks AI-assisted drafts and admits only rights-verified human originals",()=>{
 const valid={datasetId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",authorshipClass:"human-authored-original-project-writing",humanAuthored:true,origin:"project-created",thirdPartyContentUsed:false,translationSource:null,creatorReference:"human:author-001",rightsVerified:true,rightsEvidenceUrl:"https://example.invalid/rights"};
 assert.equal(assessProjectOriginalHumanAuthoredCorpus([valid]).authorized,true);
 const ai={...valid,authorshipClass:"assistant-generated-original-project-writing",humanAuthored:false,creatorReference:"assistant:openai-gpt-6"};
 assert.equal(assessProjectOriginalHumanAuthoredCorpus([ai]).authorized,false);
 assert.equal(assessProjectOriginalHumanAuthoredCorpus([{...valid,thirdPartyContentUsed:true}]).authorized,false);
 assert.equal(assessProjectOriginalHumanAuthoredCorpus([{...valid,translationSource:"external"}]).authorized,false);
 assert.equal(assessProjectOriginalHumanAuthoredCorpus([{...valid,rightsVerified:false}]).authorized,false);
});
