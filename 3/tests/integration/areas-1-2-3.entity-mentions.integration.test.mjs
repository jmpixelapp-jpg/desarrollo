import test from "node:test";
import assert from "node:assert/strict";

import {
  readTextDocument,
  segmentTextDocument,
  buildCanonicalTextDocumentModel
} from "../../../1/dist/index.js";
import {
  adaptCanonicalTextDocument,
  discoverEntityMentions,
  discoverPronounAntecedentCandidates,
  discoverReviewedDescriptiveReferences
} from "../../../2/dist/index.js";
import {
  adaptNarrativeEntityMentions,
  adaptNarrativePronounAntecedents,
  adaptNarrativeDescriptiveReferences
} from "../../dist/index.js";

function ingest(text, documentId = "chapter-1", language = "en") {
  const fileName = "chapter.txt";
  const read = readTextDocument({
    fileName,
    bytes: new TextEncoder().encode(text)
  });
  assert.equal(read.status, "complete");
  const document = read.document;
  const segmentation = segmentTextDocument({
    projectId: "project-e2e",
    documentId,
    revision: 1,
    document
  });
  assert.equal(segmentation.status, "complete");
  const canonical = buildCanonicalTextDocumentModel({
    projectId: "project-e2e",
    documentId,
    revision: 1,
    document,
    segmentation
  });
  assert.equal(canonical.status, "complete");
  const adapted = adaptCanonicalTextDocument({
    model: canonical.model,
    language
  });
  assert.notEqual(adapted.status, "rejected");
  return adapted.snapshot;
}

test("executes the real Folder 1 → Folder 2 → Folder 3 entity recurrence path", () => {
  const text = "Mara entered the hall. Mara greeted Leo. He left.";
  const snapshot = ingest(text);
  const discovery = discoverEntityMentions({
    snapshot,
    entities: [
      { projectId: "project-e2e", id: "mara", kind: "character", canonicalName: "Mara" },
      { projectId: "project-e2e", id: "leo", kind: "character", canonicalName: "Leo" }
    ]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.findings.length, 3);
  const bridged = adaptNarrativeEntityMentions({
    requestId: "explicit-entity-recurrence",
    snapshot,
    discovery
  });
  assert.equal(bridged.status, "complete");
  assert.equal(bridged.source.processedFindings, 3);
  const mara = bridged.recurrence.recurringEntities.find(item => item.entityId === "mara");
  assert.ok(mara);
  assert.equal(mara.occurrenceCount, 2);
  assert.equal(bridged.recurrence.processedMentions, 3);
  assert.equal(snapshot.text, text);
});

test("keeps homonymous character mentions ambiguous across the real area boundary", () => {
  const text = "Mara entered. Mara spoke.";
  const snapshot = ingest(text, "chapter-homonym");
  const discovery = discoverEntityMentions({
    snapshot,
    entities: [
      { projectId: "project-e2e", id: "mara-a", kind: "character", canonicalName: "Mara" },
      { projectId: "project-e2e", id: "mara-b", kind: "character", canonicalName: "Mara" }
    ]
  });
  assert.ok(discovery.findings.length > 0);
  assert.ok(discovery.findings.every(item => item.status === "ambiguous"));
  const bridged = adaptNarrativeEntityMentions({
    requestId: "ambiguous-entity-recurrence",
    snapshot,
    discovery
  });
  assert.equal(bridged.recurrence.recurringEntities.length, 0);
  assert.equal(bridged.recurrence.excludedAmbiguousMentions, discovery.findings.length);
});


function evidence(snapshot, excerpt) {
  const start = snapshot.text.indexOf(excerpt);
  assert.notEqual(start, -1, "integration evidence must occur in the source snapshot");
  return {
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}

function approvedLabel(source, label, reviewId) {
  return {
    text: label,
    sourceEvidence: evidence(source, label),
    review: {
      status: "approved",
      reviewId,
      reviewedAt: 1_800_000_000_000
    }
  };
}

test("executes the real Folder 1 → Folder 2 → Folder 3 pronoun antecedent path", () => {
  const text = "Ana abrió la puerta. Ella entró en silencio.";
  const snapshot = ingest(text, "chapter-pronoun", "es");
  const discovery = discoverPronounAntecedentCandidates({
    snapshot,
    entities: [
      { projectId: "project-e2e", id: "ana", kind: "character", canonicalName: "Ana" }
    ],
    references: [{
      role: "speaker",
      pronoun: "Ella",
      resolutionStatus: "unresolved",
      evidence: evidence(snapshot, "Ella")
    }]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.findings.length, 1);
  assert.equal(discovery.findings[0].value.candidateStatus, "single-candidate");
  const bridged = adaptNarrativePronounAntecedents({ snapshot, discovery });
  assert.equal(bridged.status, "complete");
  assert.equal(bridged.source.singleCandidateCount, 1);
  assert.equal(bridged.references[0].candidates[0].entityId, "ana");
  assert.equal(bridged.references[0].resolutionStatus, "not-confirmed");
  assert.equal(snapshot.text, text);
});

test("preserves ambiguous pronoun antecedents across the real area boundary", () => {
  const text = "Ana habló con Bruno. Él salió después.";
  const snapshot = ingest(text, "chapter-pronoun-ambiguous", "es");
  const discovery = discoverPronounAntecedentCandidates({
    snapshot,
    entities: [
      { projectId: "project-e2e", id: "ana", kind: "character", canonicalName: "Ana" },
      { projectId: "project-e2e", id: "bruno", kind: "character", canonicalName: "Bruno" }
    ],
    references: [{
      role: "speaker",
      pronoun: "Él",
      resolutionStatus: "unresolved",
      evidence: evidence(snapshot, "Él")
    }]
  });
  assert.equal(discovery.findings[0].value.candidateStatus, "ambiguous");
  const bridged = adaptNarrativePronounAntecedents({ snapshot, discovery });
  assert.equal(bridged.source.ambiguousCount, 1);
  assert.equal(bridged.references[0].candidates.length, 2);
  assert.equal(bridged.references[0].resolutionStatus, "not-confirmed");
});

test("executes the real Folder 1 → Folder 2 → Folder 3 reviewed descriptive profile path", () => {
  const source = ingest("Ana, la heredera, llegó.", "chapter-profile", "es");
  const target = ingest("La heredera volvió.", "chapter-descriptive", "es");
  const discovery = discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [source],
    entities: [
      { projectId: "project-e2e", id: "ana", kind: "character", canonicalName: "Ana", aliases: [] }
    ],
    profiles: [{
      entityId: "ana",
      labels: [approvedLabel(source, "la heredera", "review:ana:heir")]
    }]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.findings.length, 1);
  const bridged = adaptNarrativeDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [source],
    discovery
  });
  assert.equal(bridged.status, "complete");
  assert.equal(bridged.references[0].status, "candidate");
  assert.equal(bridged.references[0].entityIds[0], "ana");
  assert.equal(bridged.references[0].evidence.excerpt, "La heredera");
  assert.equal(bridged.references[0].candidates[0].profileEvidence.documentId, "chapter-profile");
  assert.equal(target.text, "La heredera volvió.");
});

test("preserves shared approved descriptions as ambiguous across the real area boundary", () => {
  const sourceA = ingest("Ana, la viajera, llegó.", "chapter-profile-ana", "es");
  const sourceB = ingest("Bruno, la viajera, volvió.", "chapter-profile-bruno", "es");
  const target = ingest("La viajera cruzó el puente.", "chapter-descriptive-ambiguous", "es");
  const discovery = discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    entities: [
      { projectId: "project-e2e", id: "ana", kind: "character", canonicalName: "Ana", aliases: [] },
      { projectId: "project-e2e", id: "bruno", kind: "character", canonicalName: "Bruno", aliases: [] }
    ],
    profiles: [
      { entityId: "ana", labels: [approvedLabel(sourceA, "la viajera", "review:ana:traveler")] },
      { entityId: "bruno", labels: [approvedLabel(sourceB, "la viajera", "review:bruno:traveler")] }
    ]
  });
  assert.equal(discovery.findings[0].status, "ambiguous");
  const bridged = adaptNarrativeDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    discovery
  });
  assert.equal(bridged.source.ambiguousReferences, 1);
  assert.deepEqual(bridged.references[0].entityIds, ["ana", "bruno"]);
  assert.equal(bridged.references[0].status, "ambiguous");
});
