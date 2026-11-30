import test from "node:test";
import assert from "node:assert/strict";

import { discoverEntityMentions } from "../../../2/dist/index.js";
import { adaptNarrativeEntityMentions } from "../../dist/index.js";

function snapshot(text, documentId = "chapter-1") {
  return {
    projectId: "project-2-3",
    documentId,
    revision: 1,
    language: "en",
    sourceFormat: "txt",
    text
  };
}

test("passes real Folder 2 entity findings into Folder 3 recurrence analysis", () => {
  const document = snapshot("Mara entered the hall. Mara greeted Leo. He left.");
  const discovery = discoverEntityMentions({
    snapshot: document,
    entities: [
      { projectId: document.projectId, id: "mara", kind: "character", canonicalName: "Mara" },
      { projectId: document.projectId, id: "leo", kind: "character", canonicalName: "Leo" }
    ]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.processedMentions, 3);
  const result = adaptNarrativeEntityMentions({
    requestId: "2-to-3-entity-recurrence",
    snapshot: document,
    discovery
  });
  assert.equal(result.status, "complete");
  assert.equal(result.recurrence.processedMentions, 3);
  const mara = result.recurrence.recurringEntities.find(item => item.entityId === "mara");
  assert.ok(mara);
  assert.equal(mara.occurrenceCount, 2);
  assert.ok(mara.evidence.every(item =>
    item.projectId === document.projectId &&
    item.documentId === document.documentId &&
    item.revision === document.revision &&
    document.text.slice(item.start, item.end) === item.excerpt
  ));
});

test("keeps homonymous identities ambiguous at the Folder 2 → Folder 3 boundary", () => {
  const document = snapshot("Mara entered. Mara spoke.", "chapter-homonym");
  const discovery = discoverEntityMentions({
    snapshot: document,
    entities: [
      { projectId: document.projectId, id: "mara-a", kind: "character", canonicalName: "Mara" },
      { projectId: document.projectId, id: "mara-b", kind: "character", canonicalName: "Mara" }
    ]
  });
  assert.ok(discovery.findings.length > 0);
  assert.ok(discovery.findings.every(item => item.status === "ambiguous"));
  const result = adaptNarrativeEntityMentions({
    requestId: "2-to-3-ambiguous-entities",
    snapshot: document,
    discovery
  });
  assert.equal(result.recurrence.recurringEntities.length, 0);
  assert.equal(result.recurrence.excludedAmbiguousMentions, discovery.findings.length);
});
