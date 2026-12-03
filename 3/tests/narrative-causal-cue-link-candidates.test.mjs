import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, scanMultilingualConnectiveCandidates, identifyNarrativeCausalCueLinkCandidates } from "../dist/index.js";

function run(language,text){
  const snapshot={requestId:"causal-cue-"+language,projectId:"causal-cue-tests",documentId:"doc-"+language,revision:1,language,sourceFormat:"txt",text};
  const narrative=analyzeNarrativeSignals({requestId:snapshot.requestId,snapshot});
  const connectives=scanMultilingualConnectiveCandidates(snapshot);
  return {snapshot,report:identifyNarrativeCausalCueLinkCandidates({snapshot,narrative,connectives})};
}

test("links a causal lexical cue to adjacent event candidates without asserting direction",()=>{
  const {snapshot,report}=run("es","Mara corrió. El guardia salió porque oyó un ruido.");
  assert.equal(report.counts.causalCues,1);
  assert.equal(report.counts.pairedCues,1);
  const candidate=report.candidates[0];
  assert.equal(candidate.cueEvidence.excerpt,"porque");
  assert.deepEqual(candidate.eventCandidateIds,["ne-1","ne-2"]);
  assert.equal(candidate.causalDirection,"not-inferred");
  assert.equal(candidate.status,"requires-semantic-review");
  assert.ok(snapshot.text.slice(candidate.eventEvidence[0].start,candidate.eventEvidence[0].end)===candidate.eventEvidence[0].excerpt);
});

test("keeps a causal-looking connective unpaired when two event candidates are absent",()=>{
  const {report}=run("en","Because the door was open.");
  assert.equal(report.counts.causalCues,1);
  assert.equal(report.counts.unpairedCues,1);
  assert.equal(report.candidates.length,0);
  assert.equal(report.cueReviews[0].status,"no-two-event-context");
});

test("rejects mixed-snapshot reports",()=>{
  const text="Mara corrió. El guardia salió porque oyó un ruido.";
  const snapshot={requestId:"bad",projectId:"p",documentId:"d",revision:1,language:"es",sourceFormat:"txt",text};
  const narrative=analyzeNarrativeSignals({requestId:"n",snapshot});
  const connectives=scanMultilingualConnectiveCandidates({...snapshot,revision:2});
  assert.throws(()=>identifyNarrativeCausalCueLinkCandidates({snapshot,narrative,connectives}),/mismo snapshot/u);
});
