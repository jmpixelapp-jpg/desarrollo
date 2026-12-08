import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveTranscriptionLicenseEvidence,
  capExternalExamplesByWorkTask
} from "../scripts/prepare-narrative-neural-external-package.mjs";

test("preserves page-specific CC BY-SA 3.0 evidence separately from wiki-wide CC BY-SA 4.0 default", () => {
  const result = resolveTranscriptionLicenseEvidence({
    transcriptionLicenseEvidence: "page-specific-dc-rights-manually-reviewed",
    transcriptionLicenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)",
    platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
    transcriptionLicense: "cc-by-sa-3.0",
    reviewedSourcePin: { declaredTranscriptionLicenseId: "cc-by-sa-3.0" }
  });
  assert.equal(result.method, "page-specific-dc-rights-manually-reviewed");
  assert.equal(result.evidenceUrl, "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)");
  assert.equal(result.siteDefaultTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(result.siteDefaultLicenseUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
});

test("keeps the MediaWiki license metadata path for pages without a page-specific override", () => {
  const result = resolveTranscriptionLicenseEvidence({
    transcriptionLicenseEvidence: "mediawiki-rest-page-license-metadata",
    transcriptionLicenseEvidenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
    transcriptionLicense: "cc-by-sa-4.0",
    reviewedSourcePin: { declaredTranscriptionLicenseId: null }
  });
  assert.equal(result.method, "mediawiki-rest-page-license-metadata");
  assert.equal(result.evidenceUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
});

test("rejects a page-specific license declaration without matching pin evidence", () => {
  assert.throws(() => resolveTranscriptionLicenseEvidence({
    transcriptionLicenseEvidence: "page-specific-dc-rights-manually-reviewed",
    transcriptionLicenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)",
    platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
    transcriptionLicense: "cc-by-sa-3.0",
    reviewedSourcePin: { declaredTranscriptionLicenseId: "cc-by-sa-4.0" }
  }), /licencia declarada por página no coincide con el pin revisado/u);
});


test("caps examples deterministically and stratifies positive/negative labels per work and task", () => {
  const examples = [];
  for (const workId of ["work-a", "work-b"]) {
    for (let index = 0; index < 30; index += 1) {
      examples.push({
        id: workId + ":present:" + index,
        task: "memory",
        label: "signal-present",
        provenance: { workId },
        continuity: { sequenceIndex: 0, sequenceOffset: index }
      });
      examples.push({
        id: workId + ":absent:" + index,
        task: "memory",
        label: "signal-absent",
        provenance: { workId },
        continuity: { sequenceIndex: 0, sequenceOffset: index + 100 }
      });
    }
  }
  const selected = capExternalExamplesByWorkTask(examples, 24);
  const repeated = capExternalExamplesByWorkTask(examples, 24);
  assert.equal(selected.length, 48);
  assert.deepEqual(selected.map(example => example.id), repeated.map(example => example.id));
  for (const workId of ["work-a", "work-b"]) {
    const group = selected.filter(example => example.provenance.workId === workId);
    assert.equal(group.filter(example => example.label === "signal-present").length, 12);
    assert.equal(group.filter(example => example.label === "signal-absent").length, 12);
  }
});

test("preserves all rare positive labels before filling the per-work/task cap with negatives", () => {
  const examples = [];
  for (let index = 0; index < 3; index += 1) {
    examples.push({
      id: "rare:present:" + index, task: "causal", label: "signal-present",
      provenance: { workId: "rare-work" }, continuity: { sequenceIndex: 0, sequenceOffset: index }
    });
  }
  for (let index = 0; index < 40; index += 1) {
    examples.push({
      id: "rare:absent:" + index, task: "causal", label: "signal-absent",
      provenance: { workId: "rare-work" }, continuity: { sequenceIndex: 0, sequenceOffset: index + 100 }
    });
  }
  const selected = capExternalExamplesByWorkTask(examples, 24);
  assert.equal(selected.length, 12);
  assert.equal(selected.filter(example => example.label === "signal-present").length, 3);
  assert.equal(selected.filter(example => example.label === "signal-absent").length, 9);
});


test("caps global weak negatives at three per positive while retaining every sampled positive",()=>{
  const examples=[];
  const add=(workId,positive,negative)=>{
    for(let i=0;i<positive;i++)examples.push({
      id:workId+":p:"+i,task:"memory",label:"signal-present",
      provenance:{workId},continuity:{sequenceIndex:0,sequenceOffset:i}
    });
    for(let i=0;i<negative;i++)examples.push({
      id:workId+":n:"+i,task:"memory",label:"signal-absent",
      provenance:{workId},continuity:{sequenceIndex:0,sequenceOffset:100+i}
    });
  };
  add("work-a",2,30);
  add("work-b",10,30);
  add("work-c",0,30);
  const selected=capExternalExamplesByWorkTask(examples,24);
  const positives=selected.filter(x=>x.label==="signal-present").length;
  const negatives=selected.filter(x=>x.label==="signal-absent").length;
  assert.equal(positives,12);
  assert.equal(negatives,36);
  assert.ok(negatives<=positives*3);
  assert.equal(selected.length,48);
});
