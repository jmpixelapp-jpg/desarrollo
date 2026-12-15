import test from "node:test";
import assert from "node:assert/strict";
import { createProjectOriginalOnlyAdmission, assessProjectOriginalHumanAuthoredCorpus } from "../scripts/narrative-neural-training-corpus-policy.mjs";

test("DATA-77-only admission returns no external examples when no package is configured", () => {
  for (const value of [undefined, null, ""]) {
    const admission = createProjectOriginalOnlyAdmission(value);
    assert.deepEqual(admission.examples, []);
    assert.equal(admission.report, null);
    assert.equal(Object.isFrozen(admission), true);
    assert.equal(Object.isFrozen(admission.examples), true);
  }
});

test("DATA-77-only admission rejects any configured external package path", () => {
  for (const value of ["/private/external-corpus.jsonl", "  /private/external-corpus.jsonl  "]) {
    assert.throws(
      () => createProjectOriginalOnlyAdmission(value),
      /política vigente.*prohíbe cargar corpus externos/u
    );
  }
});


test("human-authored training admission requires verified creator and per-document rights evidence",()=>{
  const valid={
    datasetId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    authorshipClass:"human-authored-original-project-writing",
    humanAuthored:true,origin:"project-created",thirdPartyContentUsed:false,
    translationSource:null,creatorReference:"human:author-001",
    rightsVerified:true,rightsEvidenceUrl:"https://example.invalid/rights/author-001"
  };
  assert.deepEqual(assessProjectOriginalHumanAuthoredCorpus([valid]),{
    authorized:true,documents:1,rejected:0,reasons:[]
  });
  const aiDraft={...valid,authorshipClass:"assistant-generated-original-project-writing",
    humanAuthored:false,creatorReference:"assistant:openai-gpt-6"};
  const blocked=assessProjectOriginalHumanAuthoredCorpus([aiDraft]);
  assert.equal(blocked.authorized,false);
  assert.equal(blocked.rejected,1);
  assert.ok(blocked.reasons.includes("not-verified-human-authored"));
  assert.ok(blocked.reasons.includes("missing-human-creator-reference"));
});

test("human-authored training admission rejects third-party, translated and unverified material",()=>{
  const valid={
    datasetId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    authorshipClass:"human-authored-original-project-writing",
    humanAuthored:true,origin:"project-created",thirdPartyContentUsed:false,
    translationSource:null,creatorReference:"human:author-001",
    rightsVerified:true,rightsEvidenceUrl:"https://example.invalid/rights/author-001"
  };
  assert.equal(assessProjectOriginalHumanAuthoredCorpus([{...valid,thirdPartyContentUsed:true}]).authorized,false);
  assert.equal(assessProjectOriginalHumanAuthoredCorpus([{...valid,translationSource:"external-source"}]).authorized,false);
  assert.equal(assessProjectOriginalHumanAuthoredCorpus([{...valid,rightsVerified:false}]).authorized,false);
  assert.equal(assessProjectOriginalHumanAuthoredCorpus([]).authorized,false);
});
