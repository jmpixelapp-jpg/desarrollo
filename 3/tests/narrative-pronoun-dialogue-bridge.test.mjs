import test from "node:test";
import assert from "node:assert/strict";
import { bridgeNarrativePronounsToDialogue } from "../dist/index.js";

const text = "Ana dijo: «Yo regresaré».";
const snapshot = { projectId: "p", documentId: "d", revision: 2, language: "es", sourceFormat: "txt", text };
const evidence = (start, end) => ({ projectId: "p", documentId: "d", revision: 2, start, end, excerpt: text.slice(start, end) });
const pronounStart = text.indexOf("Yo");
function reference(overrides = {}) {
  return { findingId: "f1", role: "speaker", pronoun: "Yo",
    pronounEvidence: evidence(pronounStart, pronounStart + 2),
    candidates: [{ entityId: "ana", entityKind: "character" }],
    candidateStatus: "single-candidate", resolutionStatus: "not-confirmed",
    reviewStatus: "candidate", ...overrides };
}
function event(overrides = {}) {
  return { utteranceId: "u1", speakerId: "ana", recipientId: "bruno",
    timelineId: "main", chronologyOrder: 1, status: "supported",
    eventKind: "unknown", evidence: evidence(0, text.length), ...overrides };
}
function run(references = [reference()], dialogueEvents = [event()]) {
  return bridgeNarrativePronounsToDialogue({ snapshot, references, dialogueEvents });
}
test("matches a first-person speaker candidate by exact containing utterance without confirming identity", () => {
  const result = run();
  assert.equal(result.matches[0].participantId, "ana");
  assert.equal(result.matches[0].participantCandidateMatch, true);
  assert.equal(result.matches[0].status, "candidate");
  assert.equal(result.matches[0].resolutionStatus, "not-confirmed");
  assert.equal(result.matches[0].matchBasis, "pronoun-contained-in-utterance");
  assert.equal(result.matches[0].participantSource, "upstream-dialogue-annotation");
  assert.equal(result.version, "0.2.0");
});
test("uses recipient ID for addressee references", () => {
  const result = run([reference({ role: "addressee", candidates: [{ entityId: "bruno", entityKind: "character" }] })]);
  assert.equal(result.matches[0].participantId, "bruno");
  assert.equal(result.matches[0].participantCandidateMatch, true);
});
test("marks a participant mismatch ambiguous rather than presenting unsupported candidate status", () => {
  const result = run([reference({ candidates: [{ entityId: "other", entityKind: "character" }] })]);
  assert.equal(result.matches[0].participantCandidateMatch, false);
  assert.equal(result.matches[0].status, "ambiguous");
});
test("marks multiple containing utterances and ambiguous utterances as ambiguous", () => {
  const overlapping = event({ utteranceId: "u2", speakerId: "other" });
  assert.equal(run([reference()], [event(), overlapping]).matches[0].status, "ambiguous");
  assert.equal(run([reference()], [event({ status: "ambiguous" })]).matches[0].status, "ambiguous");
});
test("preserves unmatched and unresolved pronouns", () => {
  const outside = reference();
  const result = run([outside], []);
  assert.equal(result.unmatchedReferenceCount, 1);
  const unresolved = reference({ findingId: "f2", candidateStatus: "unresolved", candidates: [] });
  assert.deepEqual(run([unresolved]).matches[0].candidateEntityIds, []);
});
test("rejects cross-snapshot evidence and duplicate identifiers", () => {
  assert.throws(() => run([reference()], [event({ evidence: { ...evidence(0, text.length), revision: 1 } })]), /snapshot/u);
  assert.throws(() => run([reference(), reference()]), /duplicada/u);
  assert.throws(() => run([reference()], [event(), event()]), /duplicada/u);
});

test("does not downgrade an ambiguous antecedent set to a single dialogue candidate", () => {
  const ambiguous = reference({
    candidateStatus: "ambiguous",
    candidates: [{ entityId: "ana", entityKind: "character" }, { entityId: "other", entityKind: "character" }]
  });
  const result = run([ambiguous]);
  assert.equal(result.matches[0].status, "ambiguous");
  assert.equal(result.matches[0].participantCandidateMatch, true);
  assert.deepEqual(result.matches[0].candidateEntityIds, ["ana", "other"]);
});
test("rejects candidate status inconsistent with candidate cardinality and mismatched pronoun evidence", () => {
  assert.throws(() => run([reference({ candidateStatus: "ambiguous" })]), /candidateStatus/u);
  assert.throws(() => run([reference({ candidateStatus: "unresolved" })]), /candidateStatus/u);
  assert.throws(() => run([reference({ pronoun: "Ella" })]), /snapshot/u);
  assert.throws(() => run([reference({ candidates: [{ entityId: "ana", entityKind: "location" }] })]), /personaje/u);
});

test("rejects non-canonical dialogue participant, utterance, finding, and candidate IDs", () => {
  assert.throws(() => run([reference()], [event({ speakerId: " ana" })]), /identificador canónico/u);
  assert.throws(() => run([reference()], [event({ recipientId: "bruno " })]), /identificador canónico/u);
  assert.throws(() => run([reference()], [event({ utteranceId: " u1" })]), /identificador canónico/u);
  assert.throws(() => run([reference({ findingId: " f1" })]), /identificador canónico/u);
  assert.throws(() => run([reference({ candidates: [{ entityId: "ana ", entityKind: "character" }] })]), /identificador canónico/u);
});

test("rejects dialogue evidence whose boundary splits a Unicode surrogate pair", () => {
  const unicodeText = "Ana dijo: «Yo 😊»";
  const unicodeSnapshot = { ...snapshot, text: unicodeText };
  const emojiStart = unicodeText.indexOf("😊");
  const splitEnd = emojiStart + 1;
  const splitEvidence = {
    projectId: "p", documentId: "d", revision: 2,
    start: 0, end: splitEnd, excerpt: unicodeText.slice(0, splitEnd)
  };
  const unicodePronounStart = unicodeText.indexOf("Yo");
  const unicodeReference = {
    ...reference(),
    pronounEvidence: {
      projectId: "p", documentId: "d", revision: 2,
      start: unicodePronounStart, end: unicodePronounStart + 2,
      excerpt: "Yo"
    }
  };
  assert.throws(() => bridgeNarrativePronounsToDialogue({
    snapshot: unicodeSnapshot,
    references: [unicodeReference],
    dialogueEvents: [event({ evidence: splitEvidence })]
  }), /snapshot/u);
});

test("rejects non-canonical snapshot IDs and invalid revisions", () => {
  for (const badSnapshot of [
    { ...snapshot, projectId: " p" },
    { ...snapshot, documentId: "d " },
    { ...snapshot, revision: -1 },
    { ...snapshot, revision: 1.5 },
    { ...snapshot, revision: Number.MAX_SAFE_INTEGER + 1 }
  ]) {
    assert.throws(() => bridgeNarrativePronounsToDialogue({
      snapshot: badSnapshot, references: [], dialogueEvents: []
    }), /snapshot\.(projectId|documentId|revision)|identificador canónico/u);
  }
});


test("exposes the literal dialogue match basis and upstream participant provenance for unmatched references", () => {
  const result = run([reference()], []);
  assert.equal(result.matches[0].matchBasis, "pronoun-contained-in-utterance");
  assert.equal(result.matches[0].participantSource, "upstream-dialogue-annotation");
  assert.equal(result.matches[0].status, "unmatched");
  assert.equal(result.version, "0.2.0");
});

test("indexes many utterance spans and resolves each pronoun against its containing turn",()=>{
  const utteranceCount=1200;
  let source="";
  const dialogueEvents=[];
  const references=[];
  for(let i=0;i<utteranceCount;i++){
    const line="Character"+i+" says I.";
    const start=source.length;
    source+=line+" ";
    const end=start+line.length;
    const pronounStart=start+line.indexOf("I");
    const entityId="speaker-"+i;
    const evidenceFor=(a,b)=>({projectId:"p",documentId:"large",revision:1,start:a,end:b,excerpt:source.slice(a,b)});
    dialogueEvents.push({utteranceId:"utterance-"+i,speakerId:entityId,recipientId:"listener-"+i,
      timelineId:"main",chronologyOrder:i,status:"supported",eventKind:"unknown",evidence:evidenceFor(start,end)});
    references.push({findingId:"finding-"+i,role:"speaker",pronoun:"I",
      pronounEvidence:evidenceFor(pronounStart,pronounStart+1),
      candidates:[{entityId,entityKind:"character"}],candidateStatus:"single-candidate",
      resolutionStatus:"not-confirmed",reviewStatus:"candidate"});
  }
  const result=bridgeNarrativePronounsToDialogue({
    snapshot:{projectId:"p",documentId:"large",revision:1,language:"en",sourceFormat:"txt",text:source},
    references,dialogueEvents
  });
  assert.equal(result.matchedReferenceCount,utteranceCount);
  assert.equal(result.unmatchedReferenceCount,0);
  assert.ok(result.matches.every(match=>match.status==="candidate"&&match.participantCandidateMatch));
  assert.equal(result.matches[utteranceCount-1].participantId,"speaker-"+(utteranceCount-1));
});
