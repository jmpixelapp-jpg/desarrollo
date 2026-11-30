import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeIntelligenceMentions,
  analyzeNarrativeEntityRecurrence
} from "../dist/index.js";

const text = "Ana habló. Ana salió.";
const snapshot = {
  projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text
};
function finding(start, overrides = {}) {
  const excerpt = text.slice(start, start + 3);
  return {
    id: "mention-" + start, kind: "entity-mention", status: "supported",
    value: {
      projectId: "p", surface: excerpt,
      candidates: [{ entityId: "ana", entityKind: "character",
        matchedForm: "Ana", matchType: "canonical-name" }],
      entityIds: ["ana"]
    },
    evidence: [{ documentId: "d", revision: 2, start, end: start + 3, excerpt }],
    explanation: "Coincidencia literal.", limitations: [],
    extractor: { name: "entity-mentions", version: "0.1.0" },
    ...overrides
  };
}
const adapt = findings => adaptNarrativeIntelligenceMentions({ snapshot, findings });

test("adapts supported Folder 2 mentions and enriches evidence with project identity", () => {
  const result = adapt([finding(0), finding(11)]);
  assert.equal(result.adaptedFindingCount, 2);
  assert.equal(result.adaptedMentionCount, 2);
  assert.equal(result.entityMentions[0].evidence.projectId, "p");
  assert.equal(result.entityMentions[1].evidence.start, 11);
});
test("feeds adapted mentions into recurrence analysis without repeating extraction", () => {
  const adapted = adapt([finding(0), finding(11)]);
  const report = analyzeNarrativeEntityRecurrence({
    requestId: "context", snapshot, entityMentions: adapted.entityMentions
  });
  assert.equal(report.processedMentions, 2);
  assert.equal(report.recurringEntities.length, 1);
  assert.equal(report.recurringEntities[0].entityId, "ana");
  assert.equal(report.recurringEntities[0].occurrenceCount, 2);
});
test("excludes an ambiguous homonym as one source finding, not multiple identities", () => {
  const ambiguous = finding(0, {
    status: "ambiguous",
    value: {
      projectId: "p", surface: "Ana",
      candidates: [
        { entityId: "ana-1", entityKind: "character" },
        { entityId: "ana-2", entityKind: "character" }
      ],
      entityIds: ["ana-1", "ana-2"]
    }
  });
  const result = adapt([ambiguous]);
  assert.equal(result.excludedAmbiguousFindingCount, 1);
  assert.equal(result.entityMentions.length, 0);
});
test("skips non-entity findings and non-supported statuses", () => {
  const result = adapt([
    { ...finding(0), kind: "pronoun-antecedent" },
    { ...finding(11), status: "candidate" }
  ]);
  assert.equal(result.skippedFindingCount, 2);
  assert.equal(result.entityMentions.length, 0);
});
test("rejects a finding assigned to another project", () => {
  const item = finding(0);
  item.value.projectId = "other";
  assert.throws(() => adapt([item]), /projectId/u);
});
test("rejects evidence from another document revision", () => {
  const item = finding(0);
  item.evidence[0].revision = 99;
  assert.throws(() => adapt([item]), /snapshot exacto/u);
});
test("rejects evidence whose excerpt does not match the snapshot", () => {
  const item = finding(0);
  item.evidence[0].excerpt = "Eva";
  assert.throws(() => adapt([item]), /snapshot exacto/u);
});
test("rejects inconsistent candidate identities and finding status", () => {
  const item = finding(0);
  item.value.entityIds = ["other"];
  assert.throws(() => adapt([item]), /entityIds/u);
  const inconsistent = finding(0, {
    status: "supported",
    value: {
      projectId: "p", surface: "Ana",
      candidates: [
        { entityId: "ana-1", entityKind: "character" },
        { entityId: "ana-2", entityKind: "character" }
      ],
      entityIds: ["ana-1", "ana-2"]
    }
  });
  assert.throws(() => adapt([inconsistent]), /status/u);
});
test("rejects duplicate supported entity ranges", () => {
  assert.throws(() => adapt([finding(0), finding(0)]), /duplicados/u);
});
test("returns deterministic frozen results without mutating source findings", () => {
  const rows = [finding(0), finding(11)];
  const before = structuredClone(rows);
  const first = adapt(rows), second = adapt(rows);
  assert.deepEqual(first, second);
  assert.deepEqual(rows, before);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.entityMentions));
  assert.ok(Object.isFrozen(first.entityMentions[0].evidence));
});
