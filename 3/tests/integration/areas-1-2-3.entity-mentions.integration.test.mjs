import test from "node:test";
import assert from "node:assert/strict";

import {
  readTextDocument,
  segmentTextDocument,
  buildCanonicalTextDocumentModel
} from "../../../1/dist/index.js";
import {
  adaptCanonicalTextDocument,
  discoverEntityMentions
} from "../../../2/dist/index.js";
import {
  adaptNarrativeEntityMentions
} from "../../dist/index.js";

function ingest(text, documentId = "chapter-1") {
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
    language: "en"
  });
  assert.notEqual(adapted.status, "rejected");
  return adapted.snapshot;
}

test("executes the real Folder 1 → Folder 2 → Folder 3 entity recurrence path", () => {
  const text = "Mara entered the hall. Mara greeted Leo. Leo left.";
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
