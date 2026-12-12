import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveTranscriptionLicenseEvidence,
  capExternalExamplesByWorkTask,
  selectChapterAwareExternalExamples,
  selectExternalNarrativeTasks,
  extractNarrativeSpans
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
  assert.equal(selected.filter(example => example.label === "signal-present").length, 3);
  assert.equal(selected.filter(example => example.label === "signal-absent").length, 9);
  assert.equal(selected.length, 12);
});



test("caps global weak negatives at three per positive while retaining every sampled positive",()=>{
  const examples=[];
  const add=(workId,task,positive,negative)=>{
    for(let i=0;i<positive;i++)examples.push({
      id:workId+":p:"+i,task,label:"signal-present",
      provenance:{workId},continuity:{sequenceIndex:0,sequenceOffset:i}
    });
    for(let i=0;i<negative;i++)examples.push({
      id:workId+":n:"+i,task,label:"signal-absent",
      provenance:{workId},continuity:{sequenceIndex:0,sequenceOffset:100+i}
    });
  };
  add("work-a","memory",2,30);
  add("work-b","memory",10,30);
  add("work-c","memory",0,30);
  add("work-d","event",4,30);
  const selected=capExternalExamplesByWorkTask(examples,24);
  for(const task of ["memory","event"]){
    const taskRows=selected.filter(x=>x.task===task);
    const positives=taskRows.filter(x=>x.label==="signal-present").length;
    const negatives=taskRows.filter(x=>x.label==="signal-absent").length;
    assert.ok(positives>0);
    assert.ok(negatives<=positives*3);
  }
  assert.equal(selected.filter(x=>x.task==="memory"&&x.label==="signal-present").length,12);
  assert.equal(selected.filter(x=>x.task==="memory"&&x.label==="signal-absent").length,36);
  assert.deepEqual(
    selected.map(x=>x.id),
    capExternalExamplesByWorkTask(examples,24).map(x=>x.id)
  );
});

test("resolves unique source offsets for repeated Unicode paragraphs", () => {
  const paragraph = "A sufficiently long repeated paragraph describes a character remembering an important promise.";
  const source = "😀 Opening sentence before the first paragraph.\n\n" +
    paragraph + "\n\n" + paragraph + "\n\n" +
    "A different sufficiently long paragraph closes the short narrative.";
  const spans = extractNarrativeSpans(source);
  assert.ok(spans.length >= 3);
  assert.equal(new Set(spans.map(span => span.offset)).size, spans.length);
  for (const span of spans) {
    assert.equal(source.slice(span.offset, span.offset + span.text.length), span.text);
  }
  assert.ok(spans[1].offset < spans[2].offset);
});

 
test("preserves repeated punctuation and exact Unicode source offsets", () => {
  const source = "😀 Opening narrative sentence with enough context...?!\n\n" +
    "A second paragraph contains an ellipsis…… and a repeated question mark؟؟ " +
    "followed by a final sentence with enough narrative detail.";
  const spans = extractNarrativeSpans(source);
  assert.ok(spans.length >= 2);
  let cursor = 0;
  for (const span of spans) {
    assert.ok(span.offset >= cursor);
    assert.equal(source.slice(span.offset, span.offset + span.text.length), span.text);
    cursor = span.offset + span.text.length;
  }
});


test("limits memory and relation tasks to works with at least three ordered chapters", () => {
  const sequenceRecords = [
    { workId: "multi-a", sequenceIndex: 0 },
    { workId: "multi-a", sequenceIndex: 1 },
    { workId: "multi-a", sequenceIndex: 2 },
    { workId: "multi-b", sequenceIndex: 0 },
    { workId: "multi-b", sequenceIndex: 1 },
    { workId: "multi-gap", sequenceIndex: 1 },
    { workId: "multi-gap", sequenceIndex: 3 },
    { workId: "single-c", sequenceIndex: 0 }
  ];
  const examples = [];
  for (const workId of ["multi-a", "multi-b", "multi-gap", "single-c"]) {
    for (const task of ["memory", "temporal", "causal", "coherence", "character", "dialogue"]) {
      examples.push({
        id: workId + ":" + task, task,
        continuity: { continuityId: workId, sequenceIndex: 0 },
        provenance: { workId }
      });
    }
  }
  const result = selectChapterAwareExternalExamples(
    examples, sequenceRecords, ["memory", "temporal", "causal", "coherence"]
  );
  assert.deepEqual(result.multiChapterWorkIds, ["multi-a"]);
  assert.equal(result.excludedExamples, 12);
  assert.ok(result.examples.filter(item => ["memory", "temporal", "causal", "coherence"].includes(item.task))
    .every(item => item.provenance.workId === "multi-a"));
  assert.equal(result.examples.filter(item => item.task === "character").length, 4);
  assert.equal(result.examples.filter(item => item.task === "dialogue").length, 4);
});

test("selects only empirically supported external tasks and reports every excluded task", () => {
  const examples = [
    ...["dialogue", "reference", "causal"].map((task, index) => ({
      id: "allowed-" + index, task, label: "signal-present"
    })),
    ...["character", "memory", "event", "temporal", "coherence"].map((task, index) => ({
      id: "excluded-" + index, task, label: "signal-absent"
    }))
  ];
  const selected = selectExternalNarrativeTasks(examples, ["dialogue", "reference", "causal"]);
  assert.deepEqual(selected.includedTasks, ["dialogue", "reference", "causal"]);
  assert.deepEqual(selected.examples.map(example => example.task), ["dialogue", "reference", "causal"]);
  assert.equal(selected.excludedExamples, 5);
  assert.deepEqual(selected.excludedExamplesByTask, {
    character: 1, memory: 1, event: 1, temporal: 1, coherence: 1
  });
  assert.throws(() => selectExternalNarrativeTasks(examples, []), /allowlist no vacía/u);
  assert.throws(() => selectExternalNarrativeTasks(examples, ["causal", "unknown"]), /allowlist/u);
  assert.throws(() => selectExternalNarrativeTasks(examples, ["causal", "causal"]), /allowlist/u);
});

test("supports a stricter eight-example cap per work and task", () => {
  const examples = [
    ...Array.from({ length: 20 }, (_, index) => ({
      id: "cap8-positive-" + index, task: "memory", label: "signal-present",
      provenance: { workId: "cap8-work" }
    })),
    ...Array.from({ length: 20 }, (_, index) => ({
      id: "cap8-negative-" + index, task: "memory", label: "signal-absent",
      provenance: { workId: "cap8-work" }
    }))
  ];
  const selected = capExternalExamplesByWorkTask(examples, 8);
  assert.equal(selected.length, 8);
  assert.equal(selected.filter(item => item.label === "signal-present").length, 4);
  assert.equal(selected.filter(item => item.label === "signal-absent").length, 4);
});

test("limits negative-only external work/task groups so weak absence cues cannot swamp positives",()=>{
  const examples=[];
  for(let index=0;index<40;index++){
    examples.push({
      id:"negative-only:"+index,task:"memory",label:"signal-absent",
      provenance:{workId:"negative-only-work"},
      continuity:{sequenceIndex:0,sequenceOffset:index}
    });
    examples.push({
      id:"rare-positive:"+index,task:"memory",label:"signal-absent",
      provenance:{workId:"rare-positive-work"},
      continuity:{sequenceIndex:0,sequenceOffset:index+100}
    });
  }
  for(let index=0;index<3;index++){
    examples.push({
      id:"rare-positive:present:"+index,task:"memory",label:"signal-present",
      provenance:{workId:"rare-positive-work"},
      continuity:{sequenceIndex:0,sequenceOffset:index}
    });
  }
  const selected=capExternalExamplesByWorkTask(examples,24);
  const negativeOnly=selected.filter(x=>x.provenance.workId==="negative-only-work");
  const rare=selected.filter(x=>x.provenance.workId==="rare-positive-work");
  assert.ok(negativeOnly.length <= 4);
  assert.equal(negativeOnly.every(x=>x.label==="signal-absent"),true);
  assert.equal(rare.filter(x=>x.label==="signal-present").length,3);
  const positiveCount=selected.filter(x=>x.label==="signal-present").length;
  const negativeCount=selected.filter(x=>x.label==="signal-absent").length;
  assert.equal(positiveCount,3);
  assert.equal(negativeCount,9);
  assert.ok(negativeCount <= positiveCount * 3);
});
