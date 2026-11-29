import test from "node:test";
import assert from "node:assert/strict";
import { discoverDescriptiveMentionCandidates, NarrativeIntelligenceAdapter } from "../dist/index.js";

function snapshot(text, language = "es") {
  return { projectId: "book-1", documentId: "chapter-1", revision: 3, language, text, sourceFormat: "txt" };
}
function entity(id, canonicalName, aliases = [], projectId = "book-1") {
  return { projectId, id, kind: "character", canonicalName, aliases };
}

test("propone una descripción nominal delimitada y conserva las dos evidencias exactas", () => {
  const text = "Ana, la heredera del reino, abrió la puerta.";
  const result = discoverDescriptiveMentionCandidates({ snapshot: snapshot(text), entities: [entity("ana", "Ana")] });
  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.proposedDescription, "la heredera del reino");
  assert.equal(finding.value.relation, "appositive-description");
  assert.equal(finding.value.reviewStatus, "candidate");
  assert.deepEqual(finding.evidence.map(item => item.excerpt), ["Ana", "la heredera del reino"]);
  for (const item of finding.evidence) assert.equal(text.slice(item.start, item.end), item.excerpt);
});

test("conserva la ambigüedad de una forma de anclaje compartida", () => {
  const result = discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Ana, la viajera, volvió."),
    entities: [entity("ana-a", "Ana"), entity("ana-b", "Ana")]
  });
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.anchorCandidates.map(item => item.entityId), ["ana-a", "ana-b"]);
});

test("reconoce artículos y conectores nominales portugueses e ingleses", () => {
  const pt = discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Ana, a mulher com cicatriz, voltou.", "pt"), entities: [entity("ana", "Ana")]
  });
  const en = discoverDescriptiveMentionCandidates({
    snapshot: snapshot("John, the guardian of the temple, returned.", "en"), entities: [entity("john", "John")]
  });
  assert.equal(pt.findings[0].value.proposedDescription, "a mulher com cicatriz");
  assert.equal(en.findings[0].value.proposedDescription, "the guardian of the temple");
});

test("usa alias explícitos como ancla sin promover la descripción a alias", () => {
  const entry = entity("ana", "Ana", ["Anita"]);
  const result = discoverDescriptiveMentionCandidates({ snapshot: snapshot("Anita, la guardiana, regresó."), entities: [entry] });
  assert.equal(result.findings[0].evidence[0].excerpt, "Anita");
  assert.equal(result.findings[0].value.anchorCandidates[0].matchType, "alias");
  assert.deepEqual(entry.aliases, ["Anita"]);
});

test("no inventa anclas ni extrae descripciones sin delimitación de aposición", () => {
  assert.deepEqual(discoverDescriptiveMentionCandidates({
    snapshot: snapshot("La heredera del reino abrió la puerta."), entities: [entity("ana", "Ana")]
  }).findings, []);
  assert.deepEqual(discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Ana, la heredera del reino volvió."), entities: [entity("ana", "Ana")]
  }).findings, []);
  assert.deepEqual(discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Anabel, la viajera, llegó."), entities: [entity("ana", "Ana")]
  }).findings, []);
});

test("preserva offsets UTF-16 cuando hay caracteres suplementarios antes del ancla", () => {
  const text = "😀 Ana, la mujer con cicatriz, volvió.";
  const result = discoverDescriptiveMentionCandidates({ snapshot: snapshot(text), entities: [entity("ana", "Ana")] });
  const finding = result.findings[0];
  assert.equal(finding.evidence[0].start, 3);
  assert.equal(finding.evidence[0].excerpt, "Ana");
  assert.equal(finding.evidence[1].start, text.indexOf("la mujer"));
  assert.equal(finding.evidence[1].excerpt, "la mujer con cicatriz");
});

test("informa estado parcial y omisiones cuando alcanza maxCandidates", () => {
  const result = discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Ana, la heredera, regresó. Ana, la guardiana, volvió."),
    entities: [entity("ana", "Ana")], maxCandidates: 1
  });
  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.equal(result.omissions.length, 1);
  assert.equal(result.warnings.length, 1);
});

test("valida el presupuesto y aísla los datos por proyecto", () => {
  assert.throws(() => discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Ana, la heredera, volvió."), entities: [entity("ana", "Ana")], maxCandidates: 0
  }), /maxCandidates/u);
  assert.throws(() => discoverDescriptiveMentionCandidates({
    snapshot: snapshot("Ana, la heredera, volvió."), entities: [entity("ana", "Ana", [], "other-book")]
  }), /otro proyecto/u);
});

test("mantiene resultado determinista y no modifica el catálogo recibido", () => {
  const entities = Object.freeze([Object.freeze(entity("ana", "Ana", ["Anita"]))]);
  const input = { snapshot: snapshot("Anita, la exploradora, llegó."), entities };
  const first = discoverDescriptiveMentionCandidates(input);
  const second = discoverDescriptiveMentionCandidates(input);
  assert.deepEqual(first, second);
  assert.deepEqual(entities[0].aliases, ["Anita"]);
});

test("el adaptador anuncia y valida la operación de menciones descriptivas", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("descriptive-mention-candidates.apposition"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "req-desc-1", projectId: "book-1", documentIds: ["chapter-1"],
    operation: "descriptive-mention-candidates"
  }));
});


test("procesa miles de anclas en texto largo sin recorrer sufijos completos repetidamente", () => {
  const text = Array.from({ length: 2500 }, (_, index) =>
    "Ana, la viajera, llegó " + index + "."
  ).join(" ");
  const result = discoverDescriptiveMentionCandidates({
    snapshot: snapshot(text),
    entities: [entity("ana", "Ana")],
    maxCandidates: 2500
  });

  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 2500);
  assert.equal(result.processedAnchors, 2500);
});
