import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeEntityMentions } from "../dist/index.js";

const text = "Ana llegó. Ana salió. Ana volvió.";
const snapshot = {
  projectId: "project-a",
  documentId: "document-a",
  revision: 4,
  language: "es",
  sourceFormat: "txt",
  text
};

function finding(entityId, start, status = "supported", overrides = {}) {
  const end = start + 3;
  const candidates = status === "ambiguous"
    ? [
        { entityId, entityKind: "character" },
        { entityId: "other-" + entityId, entityKind: "character" }
      ]
    : [{ entityId, entityKind: "character" }];
  return {
    id: "entity-mention-" + start,
    kind: "entity-mention",
    status,
    value: {
      projectId: snapshot.projectId,
      surface: text.slice(start, end),
      candidates,
      entityIds: candidates.map(item => item.entityId).sort()
    },
    evidence: [{
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      start,
      end,
      excerpt: text.slice(start, end)
    }],
    extractor: { name: "narrative-intelligence/entity-mentions", version: "0.1.0" },
    ...overrides
  };
}

function discovery(findings, overrides = {}) {
  return {
    findings,
    status: "complete",
    warnings: [],
    omissions: [],
    processedMentions: findings.length,
    ...overrides
  };
}

function adapt(result, overrides = {}) {
  return adaptNarrativeEntityMentions({
    requestId: "adapter-test",
    snapshot,
    discovery: result,
    ...overrides
  });
}

test("adapts supported area-2 mentions into recurrence with project provenance", () => {
  const result = adapt(discovery([
    finding("ana", text.indexOf("Ana")),
    finding("ana", text.indexOf("Ana", 1)),
    finding("ana", text.lastIndexOf("Ana"))
  ]));
  assert.equal(result.status, "complete");
  assert.equal(result.recurrence.recurringEntities.length, 1);
  assert.equal(result.recurrence.recurringEntities[0].entityId, "ana");
  assert.equal(result.recurrence.recurringEntities[0].occurrenceCount, 3);
  assert.equal(result.recurrence.recurringEntities[0].evidence[0].projectId, "project-a");
});

test("does not resolve ambiguous homonyms and counts their exclusion", () => {
  const result = adapt(discovery([
    finding("ana", text.indexOf("Ana")),
    finding("ana", text.indexOf("Ana", 1), "ambiguous")
  ]));
  assert.equal(result.recurrence.processedMentions, 1);
  assert.equal(result.recurrence.excludedAmbiguousMentions, 1);
  assert.equal(result.recurrence.recurringEntities.length, 0);
});

test("preserves upstream partial status, warnings, and omissions", () => {
  const result = adapt(discovery(
    [finding("ana", text.indexOf("Ana"))],
    { status: "partial", warnings: ["Límite alcanzado."], omissions: ["Coincidencias posteriores no examinadas."] }
  ));
  assert.equal(result.status, "partial");
  assert.equal(result.source.upstreamStatus, "partial");
  assert.deepEqual(result.warnings.slice(0, 1), ["Límite alcanzado."]);
  assert.deepEqual(result.omissions, ["Coincidencias posteriores no examinadas."]);
});

test("rejects findings from another project", () => {
  const item = finding("ana", text.indexOf("Ana"));
  item.value.projectId = "project-b";
  assert.throws(() => adapt(discovery([item])), /otro proyecto/u);
});

test("rejects evidence from another document or revision", () => {
  const wrongDocument = finding("ana", text.indexOf("Ana"));
  wrongDocument.evidence[0].documentId = "document-b";
  assert.throws(() => adapt(discovery([wrongDocument])), /snapshot exacto/u);

  const wrongRevision = finding("ana", text.indexOf("Ana"));
  wrongRevision.evidence[0].revision = 3;
  assert.throws(() => adapt(discovery([wrongRevision])), /snapshot exacto/u);
});

test("rejects altered excerpts and out-of-range offsets", () => {
  const altered = finding("ana", text.indexOf("Ana"));
  altered.evidence[0].excerpt = "Eva";
  assert.throws(() => adapt(discovery([altered])), /snapshot exacto/u);

  const outside = finding("ana", text.indexOf("Ana"));
  outside.evidence[0].end = text.length + 1;
  assert.throws(() => adapt(discovery([outside])), /snapshot exacto/u);
});

test("rejects unsupported finding states and mismatched candidate counts", () => {
  const rejected = finding("ana", text.indexOf("Ana"), "candidate");
  assert.throws(() => adapt(discovery([rejected])), /estado no admitido/u);

  const mismatch = finding("ana", text.indexOf("Ana"), "ambiguous");
  mismatch.status = "supported";
  assert.throws(() => adapt(discovery([mismatch])), /estado del hallazgo no coincide/u);
});

test("rejects inconsistent entityIds and duplicate candidate IDs", () => {
  const inconsistent = finding("ana", text.indexOf("Ana"));
  inconsistent.value.entityIds = ["other"];
  assert.throws(() => adapt(discovery([inconsistent])), /no coincide/u);

  const duplicate = finding("ana", text.indexOf("Ana"), "ambiguous");
  duplicate.value.candidates[1].entityId = "ana";
  duplicate.value.entityIds = ["ana"];
  assert.throws(() => adapt(discovery([duplicate])), /repite el mismo candidato/u);
});

test("rejects mixed extractor provenance and wrong extractor names", () => {
  const first = finding("ana", text.indexOf("Ana"));
  const second = finding("ana", text.indexOf("Ana", 1));
  second.extractor.version = "0.2.0";
  assert.throws(() => adapt(discovery([first, second])), /mezclar versiones/u);

  const wrong = finding("ana", text.indexOf("Ana"));
  wrong.extractor.name = "another-extractor";
  assert.throws(() => adapt(discovery([wrong])), /procedencia/u);
});

test("rejects count mismatch, malformed status, and excessive findings", () => {
  assert.throws(() => adapt(discovery([finding("ana", text.indexOf("Ana"))], { processedMentions: 0 })), /processedMentions/u);
  assert.throws(() => adapt(discovery([], { status: "unknown" })), /status/u);
  assert.throws(() => adapt(discovery(new Array(10_001))), /límite/u);
});

test("empty complete discovery yields a deterministic empty recurrence report", () => {
  const result = adapt(discovery([]));
  assert.equal(result.status, "complete");
  assert.deepEqual(result.recurrence.recurringEntities, []);
  assert.deepEqual(result, adapt(discovery([])));
});


test("rejects a surface that differs from the exact evidence", () => {
  const item = finding("ana", text.indexOf("Ana"));
  item.value.surface = "Eva";
  assert.throws(() => adapt(discovery([item])), /superficie textual/u);
});

test("rejects findings without stable identifiers", () => {
  const item = finding("ana", text.indexOf("Ana"));
  item.id = " ";
  assert.throws(() => adapt(discovery([item])), /finding.id/u);
});


test("accepts stable composite identifiers emitted by the upstream extractor", () => {
  const item = finding("ana", text.indexOf("Ana"));
  item.id = "entity-mention:" + JSON.stringify([
    "p".repeat(256),
    "d".repeat(256),
    snapshot.revision,
    item.evidence[0].start,
    item.evidence[0].end,
    item.value.entityIds
  ]);
  const longSnapshot = {
    ...snapshot,
    projectId: "p".repeat(256),
    documentId: "d".repeat(256)
  };
  item.value.projectId = longSnapshot.projectId;
  item.evidence[0].documentId = longSnapshot.documentId;
  const result = adaptNarrativeEntityMentions({
    requestId: "long-id",
    snapshot: longSnapshot,
    discovery: discovery([item])
  });
  assert.equal(result.source.processedFindings, 1);
});


test("preserves repeated and long upstream warning messages without treating them as IDs", () => {
  const warning = "Advertencia de cobertura: " + "x".repeat(400);
  const result = adapt(discovery([], {
    warnings: [warning, warning],
    omissions: ["Omisión: " + "y".repeat(500)]
  }));
  assert.deepEqual(result.source.warnings, [warning, warning]);
  assert.equal(result.source.omissions[0].length, 509);
});

test("rejects oversized upstream warning messages", () => {
  assert.throws(
    () => adapt(discovery([], { warnings: ["x".repeat(2_001)] })),
    /mensaje no vacío/u
  );
});


test("rejects entity mention evidence offsets that split a UTF-16 surrogate pair", () => {
  const emojiSnapshot = { ...snapshot, text: "😀" };
  const lowHalf = finding("ana", 0);
  lowHalf.evidence[0] = {
    documentId: emojiSnapshot.documentId,
    revision: emojiSnapshot.revision,
    start: 1,
    end: 2,
    excerpt: String.fromCharCode(0xde00)
  };
  lowHalf.value.surface = String.fromCharCode(0xde00);
  assert.throws(() => adaptNarrativeEntityMentions({
    requestId: "unicode-low-half",
    snapshot: emojiSnapshot,
    discovery: discovery([lowHalf])
  }), /snapshot exacto/u);

  const highHalf = finding("ana", 0);
  highHalf.evidence[0] = {
    documentId: emojiSnapshot.documentId,
    revision: emojiSnapshot.revision,
    start: 0,
    end: 1,
    excerpt: String.fromCharCode(0xd83d)
  };
  highHalf.value.surface = String.fromCharCode(0xd83d);
  assert.throws(() => adaptNarrativeEntityMentions({
    requestId: "unicode-high-half",
    snapshot: emojiSnapshot,
    discovery: discovery([highHalf])
  }), /snapshot exacto/u);
});


test("exposes only exact validated supported mentions for downstream dialogue context",()=>{
 const result=adapt(discovery([
  finding("ana",text.indexOf("Ana")),
  finding("ana",text.indexOf("Ana",1),"ambiguous"),
  finding("ana",text.lastIndexOf("Ana"))
 ]));
 assert.equal(result.supportedMentions.length,2);
 assert.ok(result.supportedMentions.every(item=>item.status==="supported"));
 assert.deepEqual(result.supportedMentions.map(item=>item.entityId),["ana","ana"]);
 for(const item of result.supportedMentions){
  assert.equal(item.evidence.projectId,snapshot.projectId);
  assert.equal(item.evidence.documentId,snapshot.documentId);
  assert.equal(text.slice(item.evidence.start,item.evidence.end),item.evidence.excerpt);
 }
});
