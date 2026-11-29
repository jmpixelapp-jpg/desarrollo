import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverReviewedDescriptiveReferences,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function snapshot(projectId, documentId, revision, text, language = "es") {
  return { projectId, documentId, revision, language, text, sourceFormat: "txt" };
}

function entity(id, canonicalName, kind = "character", projectId = "book-1") {
  return { projectId, id, kind, canonicalName, aliases: [] };
}

function evidence(source, excerpt) {
  const start = source.text.indexOf(excerpt);
  assert.notEqual(start, -1, "fixture evidence must occur in source");
  return {
    documentId: source.documentId,
    revision: source.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}

function approvedLabel(source, label, overrides = {}) {
  return {
    text: label,
    sourceEvidence: evidence(source, label),
    review: {
      status: "approved",
      reviewId: "review:" + label,
      reviewedAt: 1_800_000_000_000,
      ...overrides
    }
  };
}

function discover(target, profileSourceSnapshots, entities, profiles, overrides = {}) {
  return discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: profileSourceSnapshots,
    entities,
    profiles,
    ...overrides
  });
}

test("vincula una descripción aprobada en otro capítulo y conserva procedencia histórica", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera del reino, tomó el sello.");
  const targetText = "La HEREDERA del reino abrió la puerta.";
  const target = snapshot("book-1", "chapter-2", 3, targetText);
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana",
    labels: [approvedLabel(source, "la heredera del reino")]
  }]);

  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.normalizedLabel, "la heredera del reino");
  assert.equal(finding.value.surface, "La HEREDERA del reino");
  assert.equal(finding.value.reviewStatus, "candidate");
  assert.equal(finding.value.candidates[0].entityId, "ana");
  assert.equal(finding.value.candidates[0].reviewId, "review:la heredera del reino");
  assert.equal(finding.value.candidates[0].profileEvidence.documentId, "chapter-1");
  assert.equal(finding.evidence[0].documentId, "chapter-2");
  assert.equal(targetText.slice(finding.evidence[0].start, finding.evidence[0].end), finding.evidence[0].excerpt);
});

test("mantiene ambigüedad cuando varios perfiles aprobaron la misma descripción", () => {
  const sourceA = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const sourceB = snapshot("book-1", "chapter-2", 2, "Bruno, la viajera, volvió.");
  const target = snapshot("book-1", "chapter-3", 1, "La viajera cruzó el puente.");
  const result = discover(target, [sourceA, sourceB], [
    entity("ana", "Ana"), entity("bruno", "Bruno")
  ], [
    { entityId: "ana", labels: [approvedLabel(sourceA, "la viajera")] },
    { entityId: "bruno", labels: [approvedLabel(sourceB, "la viajera", { reviewId: "review:bruno" })] }
  ]);

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.entityIds, ["ana", "bruno"]);
  assert.equal(result.findings[0].value.candidates.length, 2);
});

test("rechaza etiquetas que no tienen aprobación explícita", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const label = approvedLabel(source, "la viajera");
  assert.throws(() => discover(
    snapshot("book-1", "chapter-2", 1, "La viajera volvió."),
    [source],
    [entity("ana", "Ana")],
    [{ entityId: "ana", labels: [{ ...label, review: { ...label.review, status: "pending" } }] }]
  ), /aprobada/u);
});

test("rechaza una etiqueta cuya evidencia no coincide exactamente con el origen", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const label = approvedLabel(source, "la viajera");
  assert.throws(() => discover(
    snapshot("book-1", "chapter-2", 1, "La viajera volvió."),
    [source],
    [entity("ana", "Ana")],
    [{ entityId: "ana", labels: [{ ...label, sourceEvidence: { ...label.sourceEvidence, excerpt: "la guardiana" } }] }]
  ), /coincidir exactamente/u);
});

test("requiere la instantánea y revisión exactas que respaldan el perfil", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "La viajera volvió.");
  const profile = [{ entityId: "ana", labels: [approvedLabel(source, "la viajera")] }];
  assert.throws(() => discover(target, [], [entity("ana", "Ana")], profile), /Falta la instantánea/u);
  assert.throws(() => discover(target, [
    snapshot("book-1", "chapter-1", 2, "Ana, la viajera, llegó.")
  ], [entity("ana", "Ana")], profile), /Falta la instantánea/u);
});

test("no usa evidencia de perfil marcada como obsoleta", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const label = approvedLabel(source, "la viajera");
  assert.throws(() => discover(
    snapshot("book-1", "chapter-2", 1, "La viajera volvió."),
    [source],
    [entity("ana", "Ana")],
    [{ entityId: "ana", labels: [{ ...label, sourceEvidence: { ...label.sourceEvidence, status: "stale" } }] }]
  ), /obsoleta/u);
});

test("verifica coincidencias Unicode y offsets UTF-16 con espacios de línea conservados", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la mujer alta, llegó.");
  const text = "😀 La MUJER \n alta volvió.";
  const target = snapshot("book-1", "chapter-2", 1, text);
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana",
    labels: [approvedLabel(source, "la mujer alta")]
  }]);

  assert.equal(result.findings.length, 1);
  const found = result.findings[0].evidence[0];
  assert.equal(found.start, text.indexOf("La MUJER"));
  assert.equal(found.excerpt, "La MUJER \n alta");
  assert.equal(text.slice(found.start, found.end), found.excerpt);
});

test("no confunde descripciones dentro de palabras mayores", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "Superlaviajera no es una referencia; la viajera sí.");
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [approvedLabel(source, "la viajera")]
  }]);

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.surface, "la viajera");
});

test("conserva menciones repetidas como apariciones independientes", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "La heredera habló. Después, la heredera salió.");
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [approvedLabel(source, "la heredera")]
  }]);

  assert.equal(result.findings.length, 2);
  assert.deepEqual(result.findings.map(item => item.evidence[0].start), [
    target.text.indexOf("La heredera"),
    target.text.lastIndexOf("la heredera")
  ]);
});

test("informa las omisiones al alcanzar maxMatches", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "La heredera habló. La heredera salió.");
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [approvedLabel(source, "la heredera")]
  }], { maxMatches: 1 });

  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("rechaza perfiles de proyecto ajeno, entidades no-personaje y etiquetas duplicadas", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const label = approvedLabel(source, "la viajera");
  const target = snapshot("book-1", "chapter-2", 1, "La viajera volvió.");

  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [
    { entityId: "ana", labels: [label] },
    { entityId: "ana", labels: [label] }
  ]), /perfil|perfiles/u);
  assert.throws(() => discover(target, [source], [entity("castle", "Castillo", "place")], [
    { entityId: "castle", labels: [label] }
  ]), /personaje único/u);
  assert.throws(() => discover(target, [source], [entity("ana", "Ana", "character", "other-book")], [
    { entityId: "ana", labels: [label] }
  ]), /mismo proyecto/u);
  const sourceWithSpacing = snapshot("book-1", "chapter-1", 2, "Ana, la viajera y la  viajera, llegó.");
  const repeatedA = approvedLabel(sourceWithSpacing, "la viajera");
  const repeatedB = approvedLabel(sourceWithSpacing, "la  viajera", { reviewId: "review:spacing" });
  assert.throws(() => discover(target, [sourceWithSpacing], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [repeatedA, repeatedB]
  }]), /descripciones equivalentes/u);
});

test("mantiene resultados deterministas y no modifica perfiles ni instantáneas", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "La viajera volvió.");
  const profile = Object.freeze({
    entityId: "ana",
    labels: Object.freeze([Object.freeze(approvedLabel(source, "la viajera"))])
  });
  const input = {
    snapshot: target,
    sourceSnapshots: [source],
    entities: Object.freeze([Object.freeze(entity("ana", "Ana"))]),
    profiles: Object.freeze([profile])
  };
  const first = discoverReviewedDescriptiveReferences(input);
  const second = discoverReviewedDescriptiveReferences(input);
  assert.deepEqual(first, second);
  assert.deepEqual(profile.labels[0].text, "la viajera");
  assert.equal(target.text, "La viajera volvió.");
});

test("el adaptador anuncia y valida la vinculación de perfiles revisados", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("descriptive-reference-linking.approved-profiles"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "req-profile-1",
    projectId: "book-1",
    documentIds: ["chapter-2"],
    operation: "descriptive-reference-linking"
  }));
});


test("uses the target snapshot itself to verify a profile approved in the same revision", () => {
  const target = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó y volvió.");
  const result = discoverReviewedDescriptiveReferences({
    snapshot: target,
    entities: [entity("ana", "Ana")],
    profiles: [{ entityId: "ana", labels: [approvedLabel(target, "la viajera")] }]
  });
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].evidence[0].excerpt, "la viajera");
});

test("rejects punctuation-only descriptions and repeated source snapshot revisions", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la viajera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "La viajera volvió.");
  const label = approvedLabel(source, "la viajera");
  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [
    { entityId: "ana", labels: [{ ...label, text: "!!!", sourceEvidence: { ...label.sourceEvidence, excerpt: "!!!" } }] }
  ]), /letra o número/u);
  assert.throws(() => discover(target, [source, source], [entity("ana", "Ana")], [
    { entityId: "ana", labels: [label] }
  ]), /duplicada/u);
});
