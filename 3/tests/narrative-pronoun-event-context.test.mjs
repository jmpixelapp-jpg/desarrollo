import test from "node:test";
import assert from "node:assert/strict";
import { connectNarrativePronounsToEvents } from "../dist/index.js";

const text = "Ana dijo: Ella salió.";
const snapshot = { projectId: "p", documentId: "d", revision: 1, language: "es", sourceFormat: "txt", text };
const evidence = (start, end) => ({ projectId: "p", documentId: "d", revision: 1, start, end, excerpt: text.slice(start, end) });
const sentence = evidence(0, text.length);
const event = { id: "e1", sentenceIndex: 0, evidence: sentence, kind: "action", status: "candidate",
  predicateSignals: [], temporalSignals: [], negationSignals: [], participantReferenceSignals: [], dialogueSignals: [] };
const report = { language: "es", sentenceCount: 1, dialogueSpanCount: 0, eventCandidateCount: 1,
  signals: [], sentences: [{ index: 0, evidence: sentence }],
  eventCandidates: [event], limitations: [] };
const mention = evidence(0, 3);
const pronounEvidence = evidence(10, 14);
const links = { version: "0.2.0", links: [{ eventId: "e1", eventEvidence: sentence, entityId: "ana", entityKind: "character",
  mentionEvidence: mention, status: "candidate", linkBasis: "same-sentence-cooccurrence", relation: "co-occurs-in-sentence", semanticRole: "not-assessed" }],
  linkedEventCount: 1, unlinkedEventCount: 0, ambiguousLinkCount: 0, limitations: [] };
const reference = (overrides = {}) => ({ findingId: "f1", role: "speaker", pronoun: "Ella",
  pronounEvidence, candidates: [{ entityId: "ana", entityKind: "character", matchedForm: "Ana", mentionEvidence: mention }],
  candidateStatus: "single-candidate", resolutionStatus: "not-confirmed", reviewStatus: "candidate", ...overrides });
const run = (references = [reference()], signalReport = report, entityLinkReport = links) =>
  connectNarrativePronounsToEvents({ snapshot, references, signalReport, entityLinkReport });

test("provides co-location context without confirming a pronoun antecedent", () => {
  const result = run();
  assert.deepEqual(result.items[0].coLocatedCandidateEntityIds, ["ana"]);
  assert.equal(result.items[0].status, "candidate");
  assert.equal(result.items[0].resolutionStatus, "not-confirmed");
  assert.equal(result.items[0].semanticRole, "not-assessed");
  assert.equal(result.items[0].contextBasis, "same-sentence-cooccurrence");
  assert.equal(result.version, "0.2.0");
});
test("does not link a pronoun outside every event", () => {
  const emptyReport = { ...report, eventCandidates: [], eventCandidateCount: 0 };
  const emptyLinks = { ...links, links: [], linkedEventCount: 0 };
  const result = run([reference()], emptyReport, emptyLinks);
  assert.equal(result.items[0].status, "unmatched");
  assert.deepEqual(result.items[0].coLocatedCandidateEntityIds, []);
});
test("marks multiple containing events and ambiguous upstream evidence as ambiguous", () => {
  const second = { ...event, id: "e2", sentenceIndex: 0 };
  const multi = { ...report, eventCandidates: [event, second] };
  assert.equal(run([reference({ pronounEvidence: pronounEvidence })], multi,
    { ...links, links: [...links.links, { ...links.links[0], eventId: "e2" }] }).items[0].status, "ambiguous");
  const ambiguousLinks = { ...links, links: [{ ...links.links[0], status: "ambiguous" }] };
  assert.equal(run([reference({ pronounEvidence })], report, ambiguousLinks).items[0].status, "ambiguous");
});
test("does not let an unrelated ambiguous character link contaminate a matched candidate", () => {
  const unrelatedAmbiguous = { ...links, links: [
    ...links.links,
    { ...links.links[0], entityId: "other-character", status: "ambiguous" }
  ] };
  const result = run([reference()], report, unrelatedAmbiguous);
  assert.equal(result.items[0].status, "candidate");
  assert.deepEqual(result.items[0].coLocatedCandidateEntityIds, ["ana"]);
  assert.deepEqual(result.items[0].coLocatedAmbiguousCandidateEntityIds, []);
});

test("reports ambiguity when the matching candidate's own event link is ambiguous", () => {
  const ambiguousCandidate = { ...links, links: [
    { ...links.links[0], status: "ambiguous" }
  ] };
  const result = run([reference()], report, ambiguousCandidate);
  assert.equal(result.items[0].status, "ambiguous");
  assert.deepEqual(result.items[0].coLocatedAmbiguousCandidateEntityIds, ["ana"]);
});

test("preserves unresolved references without attempting event matching", () => {
  const result = run([reference({ candidateStatus: "unresolved", candidates: [] })]);
  assert.equal(result.items[0].status, "unresolved");
  assert.equal(result.unresolvedCount, 1);
});
test("rejects candidate cardinality and mention evidence inconsistencies", () => {
  assert.throws(() => run([reference({ candidateStatus: "ambiguous" })]), /cardinalidad/u);
  assert.throws(() => run([reference({ candidates: [] })]), /cardinalidad/u);
  assert.throws(() => run([reference({ candidates: [{
    entityId: "ana", entityKind: "character", matchedForm: "Ana",
    mentionEvidence: { ...mention, revision: 2 }
  }] })]), /evidencia ajena/u);
  assert.throws(() => run([reference({ candidates: [{
    entityId: "ana", entityKind: "character", matchedForm: "Eva",
    mentionEvidence: mention
  }] })]), /evidencia ajena/u);
});

test("rejects mismatched snapshots, event evidence and duplicate finding IDs", () => {
  const wrongLinks = { ...links, links: [{ ...links.links[0], mentionEvidence: { ...mention, revision: 2 } }] };
  assert.throws(() => run([reference({ pronounEvidence })], report, wrongLinks), /snapshot/u);
  const wrongReport = { ...report, eventCandidates: [{ ...event, evidence: { ...sentence, excerpt: "other" } }] };
  assert.throws(() => run([], wrongReport, links), /snapshot|oración/u);
  assert.throws(() => run([reference(), reference()]), /duplicada/u);
  assert.throws(() => run([], { ...report, eventCandidates: [null] }, { ...links, links: [] }), /Acontecimiento/u);
  assert.throws(() => run([], report, { ...links, links: [{ ...links.links[0], entityKind: "object" }] }), /personaje/u);
});


test("rejects non-canonical IDs in snapshots, events, links, references and candidates", () => {
  assert.throws(() => connectNarrativePronounsToEvents({
    snapshot: { ...snapshot, projectId: " p " }, references: [reference()],
    signalReport: report, entityLinkReport: links
  }), /identificador canónico/u);
  assert.throws(() => run([reference({ findingId: " f1 " })]), /identificador canónico/u);
  const badEvent = { ...report, eventCandidates: [{ ...event, id: " e1 " }] };
  assert.throws(() => run([reference()], badEvent, links), /identificador canónico/u);
  const badLink = { ...links, links: [{ ...links.links[0], entityId: " ana " }] };
  assert.throws(() => run([reference()], report, badLink), /identificador canónico/u);
  assert.throws(() => run([reference({ candidates: [{
    entityId: " ana ", entityKind: "character", matchedForm: "Ana", mentionEvidence: mention
  }] })]), /identificador canónico/u);
});

test("rejects duplicate event-entity links rather than inflating co-location evidence", () => {
  const duplicateLinks = { ...links, links: [...links.links, { ...links.links[0] }] };
  assert.throws(() => run([reference()], report, duplicateLinks), /repite un enlace/u);
});

test("does not present an event context as a candidate when no antecedent identity is co-located", () => {
  const conflictingEntity = { ...links, links: [{
    ...links.links[0], entityId: "different-character"
  }] };
  const result = run([reference()], report, conflictingEntity);
  assert.deepEqual(result.items[0].candidateEntityIds, ["ana"]);
  assert.deepEqual(result.items[0].coLocatedCandidateEntityIds, []);
  assert.equal(result.items[0].status, "ambiguous");
  assert.equal(result.items[0].resolutionStatus, "not-confirmed");
  assert.equal(result.ambiguousCount, 1);
});

test("rejects negative, fractional and unsafe snapshot revisions", () => {
  for (const revision of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => connectNarrativePronounsToEvents({
      snapshot: { ...snapshot, revision }, references: [],
      signalReport: report, entityLinkReport: links
    }), /snapshot\.revision/u);
  }
});

test("rejects event evidence boundaries that split a Unicode surrogate pair", () => {
  const unicodeText = "Ana 😊 salió.";
  const unicodeSnapshot = { ...snapshot, text: unicodeText };
  const emojiStart = unicodeText.indexOf("😊");
  const end = emojiStart + 1;
  const splitEvidence = {
    projectId: "p", documentId: "d", revision: 1,
    start: 0, end, excerpt: unicodeText.slice(0, end)
  };
  const invalidEvent = { ...event, evidence: splitEvidence };
  const unicodeReport = {
    ...report,
    sentences: [{ index: 0, evidence: splitEvidence }],
    eventCandidates: [invalidEvent]
  };
  assert.throws(() => connectNarrativePronounsToEvents({
    snapshot: unicodeSnapshot, references: [],
    signalReport: unicodeReport, entityLinkReport: { ...links, links: [] }
  }), /snapshot/u);
});

test("rejects a narrative report whose language differs from the document snapshot", () => {
  const mislabeledReport = { ...report, language: "en" };
  assert.throws(() => run([reference()], mislabeledReport, links), /idioma del informe narrativo no coincide/u);
});

test("rejects duplicate sentence indexes and sentence evidence outside the snapshot", () => {
  const duplicateSentenceIndex = { ...report, sentences: [
    ...report.sentences,
    { index: 0, evidence: evidence(0, 3) }
  ] };
  assert.throws(() => run([], duplicateSentenceIndex, { ...links, links: [] }), /oración duplicada/u);
  const foreignSentence = { ...report, sentences: [
    { index: 0, evidence: { ...sentence, revision: 2 } }
  ] };
  assert.throws(() => run([], foreignSentence, { ...links, links: [] }), /oración duplicada/u);
});


test("rejects event-entity reports without the current version or explicit co-occurrence basis", () => {
  assert.throws(() => run([reference()], report, { ...links, version: "0.1.0" }), /snapshot|informes/u);
  assert.throws(() => run([reference()], report, { ...links, links: [{ ...links.links[0], linkBasis: undefined }] }), /enlace evento-entidad/u);
  assert.throws(() => run([reference()], report, { ...links, links: [{ ...links.links[0], linkBasis: "semantic-participation" }] }), /enlace evento-entidad/u);
});


test("indexes event spans for many independent pronoun references without cross-linking sentences", () => {
  const size = 1200;
  const pieces = Array.from({ length: size }, () => "Ana dijo: Ella salió.");
  const largeText = pieces.join(" ");
  const largeSnapshot = { ...snapshot, text: largeText };
  const sentences = [];
  const events = [];
  const eventLinks = [];
  const references = [];
  let offset = 0;
  for (let i = 0; i < size; i += 1) {
    const sentenceText = pieces[i];
    const sentenceEvidence = {
      projectId: "p", documentId: "d", revision: 1,
      start: offset, end: offset + sentenceText.length, excerpt: sentenceText
    };
    const eventId = "event-" + i;
    sentences.push({ index: i, evidence: sentenceEvidence });
    events.push({
      id: eventId, sentenceIndex: i, evidence: sentenceEvidence,
      kind: "action", status: "candidate", predicateSignals: [],
      temporalSignals: [], negationSignals: [], participantReferenceSignals: [], dialogueSignals: []
    });
    eventLinks.push({
      eventId, eventEvidence: sentenceEvidence, entityId: "ana",
      entityKind: "character", mentionEvidence: {
        projectId: "p", documentId: "d", revision: 1,
        start: offset, end: offset + 3, excerpt: "Ana"
      }, status: "candidate", linkBasis: "same-sentence-cooccurrence",
      relation: "co-occurs-in-sentence", semanticRole: "not-assessed"
    });
    references.push({
      findingId: "finding-" + i, role: "speaker", pronoun: "Ella",
      pronounEvidence: {
        projectId: "p", documentId: "d", revision: 1,
        start: offset + 10, end: offset + 14, excerpt: "Ella"
      },
      candidates: [{
        entityId: "ana", entityKind: "character", matchedForm: "Ana",
        mentionEvidence: {
          projectId: "p", documentId: "d", revision: 1,
          start: offset, end: offset + 3, excerpt: "Ana"
        }
      }],
      candidateStatus: "single-candidate", resolutionStatus: "not-confirmed",
      reviewStatus: "candidate"
    });
    offset += sentenceText.length + 1;
  }
  const largeSignalReport = {
    language: "es", sentenceCount: size, dialogueSpanCount: 0,
    eventCandidateCount: size, signals: [], sentences, eventCandidates: events, limitations: []
  };
  const largeLinkReport = {
    version: "0.2.0", links: eventLinks, linkedEventCount: size,
    unlinkedEventCount: 0, ambiguousLinkCount: 0, limitations: []
  };
  const result = connectNarrativePronounsToEvents({
    snapshot: largeSnapshot, references, signalReport: largeSignalReport,
    entityLinkReport: largeLinkReport
  });
  assert.equal(result.items.length, size);
  assert.ok(result.items.every((item, index) =>
    item.status === "candidate" && item.eventIds.length === 1 &&
    item.eventIds[0] === "event-" + index &&
    item.coLocatedCandidateEntityIds[0] === "ana"
  ));
});
