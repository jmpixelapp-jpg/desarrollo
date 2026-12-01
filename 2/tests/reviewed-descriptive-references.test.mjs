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


function approvedVariant(source, label, dimensions, overrides = {}) {
  return {
    text: label,
    sourceEvidence: evidence(source, label),
    dimensions,
    review: {
      status: "approved",
      reviewId: "review:variant:" + label,
      reviewedAt: 1_800_000_000_001,
      ...overrides
    }
  };
}

test("vincula flexiones aprobadas con su propia revisión y evidencia", () => {
  const source = snapshot(
    "book-1",
    "chapter-1",
    1,
    "Ana, la heredera del reino, llegó. Las herederas del reino partieron."
  );
  const target = snapshot(
    "book-1",
    "chapter-2",
    3,
    "Las herederas del reino regresaron. La heredera del reino esperó."
  );
  const base = approvedLabel(source, "la heredera del reino", { reviewId: "review:base" });
  const plural = approvedVariant(
    source,
    "Las herederas del reino",
    ["gender", "number"],
    { reviewId: "review:plural" }
  );
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana",
    labels: [{ ...base, variants: [plural] }]
  }]);

  assert.equal(result.findings.length, 2);
  const pluralFinding = result.findings.find(item => item.value.surface === "Las herederas del reino");
  const baseFinding = result.findings.find(item => item.value.surface === "La heredera del reino");
  assert.ok(pluralFinding);
  assert.ok(baseFinding);
  assert.equal(pluralFinding.status, "candidate");
  assert.equal(pluralFinding.value.candidates[0].formKind, "inflectional-variant");
  assert.equal(pluralFinding.value.candidates[0].variantOfReviewId, "review:base");
  assert.equal(pluralFinding.value.candidates[0].reviewId, "review:plural");
  assert.deepEqual(pluralFinding.value.candidates[0].variationDimensions, ["gender", "number"]);
  assert.equal(pluralFinding.value.candidates[0].profileEvidence.excerpt, "Las herederas del reino");
  assert.equal(baseFinding.value.candidates[0].formKind, "base");
  assert.equal(baseFinding.value.candidates[0].reviewId, "review:base");
});

test("no genera automáticamente flexiones que no fueron aprobadas", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó.");
  const target = snapshot("book-1", "chapter-2", 1, "Las herederas regresaron.");
  const result = discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana",
    labels: [approvedLabel(source, "la heredera")]
  }]);

  assert.equal(result.findings.length, 0);
});

test("rechaza una variante sin aprobación propia", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó. Las herederas partieron.");
  const base = approvedLabel(source, "la heredera", { reviewId: "review:base" });
  const variant = approvedVariant(source, "Las herederas", ["number"]);
  const target = snapshot("book-1", "chapter-2", 1, "Las herederas volvieron.");

  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana",
    labels: [{
      ...base,
      variants: [{
        ...variant,
        review: { ...variant.review, status: "pending" }
      }]
    }]
  }]), /revisión explícitamente aprobada/u);
});

test("rechaza evidencia de procedencia alterada en una variante", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó. Las herederas partieron.");
  const base = approvedLabel(source, "la heredera", { reviewId: "review:base" });
  const variant = approvedVariant(source, "Las herederas", ["number"]);
  const target = snapshot("book-1", "chapter-2", 1, "Las herederas volvieron.");

  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana",
    labels: [{
      ...base,
      variants: [{
        ...variant,
        sourceEvidence: { ...variant.sourceEvidence, excerpt: "Los herederos" }
      }]
    }]
  }]), /coincidir exactamente/u);
});

test("rechaza dimensiones morfológicas vacías, desconocidas o duplicadas", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó. Las herederas partieron.");
  const base = approvedLabel(source, "la heredera", { reviewId: "review:base" });
  const make = dimensions => approvedVariant(source, "Las herederas", dimensions);
  const target = snapshot("book-1", "chapter-2", 1, "Las herederas volvieron.");

  for (const dimensions of [[], ["unknown"], ["number", "number"]]) {
    assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [{
      entityId: "ana", labels: [{ ...base, variants: [make(dimensions)] }]
    }]), /dimensiones morfológicas válidas/u);
  }
});

test("rechaza reviewId duplicados y formas equivalentes dentro del perfil", () => {
  const source = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó. La HEREDERA partió.");
  const base = approvedLabel(source, "la heredera", { reviewId: "review:base" });
  const target = snapshot("book-1", "chapter-2", 1, "La heredera volvió.");

  const duplicateReview = approvedVariant(source, "La HEREDERA", ["number"], {
    reviewId: "review:base"
  });
  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [{ ...base, variants: [duplicateReview] }]
  }]), /reutilizar el mismo reviewId/u);

  const duplicateForm = approvedVariant(source, "La HEREDERA", ["number"], {
    reviewId: "review:distinct"
  });
  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [{ ...base, variants: [duplicateForm] }]
  }]), /descripciones equivalentes/u);
});

test("mantiene ambigüedad cuando dos personajes aprueban la misma flexión", () => {
  const sourceA = snapshot("book-1", "chapter-1", 1, "Ana, la heredera, llegó. Las herederas partieron.");
  const sourceB = snapshot("book-1", "chapter-2", 2, "Bruno, la heredera, esperó. Las herederas volvieron.");
  const target = snapshot("book-1", "chapter-3", 1, "Las herederas regresaron.");
  const profileA = {
    entityId: "ana",
    labels: [{
      ...approvedLabel(sourceA, "la heredera", { reviewId: "review:ana:base" }),
      variants: [approvedVariant(sourceA, "Las herederas", ["number"], { reviewId: "review:ana:plural" })]
    }]
  };
  const profileB = {
    entityId: "bruno",
    labels: [{
      ...approvedLabel(sourceB, "la heredera", { reviewId: "review:bruno:base" }),
      variants: [approvedVariant(sourceB, "Las herederas", ["number"], { reviewId: "review:bruno:plural" })]
    }]
  };
  const result = discover(target, [sourceA, sourceB], [
    entity("ana", "Ana"), entity("bruno", "Bruno")
  ], [profileA, profileB]);

  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.entityIds, ["ana", "bruno"]);
  assert.deepEqual(
    result.findings[0].value.candidates.map(item => item.formKind),
    ["inflectional-variant", "inflectional-variant"]
  );
});

test("aplica límites de variantes por forma base y formas totales por perfil", () => {
  const phrases = Array.from({ length: 101 }, (_, index) => "forma alternativa " + index);
  const source = snapshot(
    "book-1",
    "chapter-1",
    1,
    "Ana, " + phrases.join(". ") + "."
  );
  const base = approvedLabel(source, "Ana", { reviewId: "review:base" });
  const variants = phrases.slice(0, 21).map((phrase, index) =>
    approvedVariant(source, phrase, ["other"], { reviewId: "review:limit:" + index })
  );
  const target = snapshot("book-1", "chapter-2", 1, "Ana volvió.");

  assert.throws(() => discover(target, [source], [entity("ana", "Ana")], [{
    entityId: "ana", labels: [{ ...base, variants }]
  }]), /como máximo 20 variantes/u);

  const formSourceText = [
    ...Array.from({ length: 5 }, (_, index) => "forma base " + index),
    ...phrases.slice(0, 100)
  ].join(". ");
  const largeSource = snapshot("book-1", "chapter-3", 2, formSourceText);
  const labels = Array.from({ length: 5 }, (_, baseIndex) => {
    const baseText = "forma base " + baseIndex;
    const ownVariants = phrases.slice(baseIndex * 20, (baseIndex + 1) * 20).map((phrase, index) =>
      approvedVariant(largeSource, phrase, ["other"], {
        reviewId: "review:bulk:" + baseIndex + ":" + index
      })
    );
    return {
      ...approvedLabel(largeSource, baseText, { reviewId: "review:base:" + baseIndex }),
      variants: ownVariants
    };
  });
  assert.throws(() => discover(target, [largeSource], [entity("ana", "Ana")], [{
    entityId: "ana", labels
  }]), /formas descriptivas aprobadas/u);
});


test("reconoce una descripción aprobada con acento descompuesto y espacios múltiples sin perder offsets",()=>{
  const source=snapshot("book-1","chapter-1",1,"Ana, la viajera María, llegó al puerto.");
  const targetText="LA\t VIAJERA MARi\u0301A volvió.";
  const target=snapshot("book-1","chapter-2",1,targetText);
  const label="la viajera María";
  const result=discover(target,[source],[entity("ana","Ana")],[{
    entityId:"ana",
    labels:[approvedLabel(source,label)]
  }]);
  assert.equal(result.status,"complete");
  assert.equal(result.findings.length,1);
  const evidence=result.findings[0].evidence[0];
  assert.equal(targetText.slice(evidence.start,evidence.end),evidence.excerpt);
  assert.equal(evidence.excerpt,"LA\t VIAJERA MARi\u0301A");
  assert.equal(result.findings[0].value.normalizedLabel,"la viajera mari\u0301a");
});

test("el vinculador de descripciones no depende de normalizadores de texto del runtime",async()=>{
  const {readFile}=await import("node:fs/promises");
  const source=await readFile(new URL("../src/reviewed-descriptive-references.ts",import.meta.url),"utf8");
  for(const forbidden of ["Intl.Segmenter",".normalize(",".toLowerCase(",".toLocaleLowerCase(")){
    assert.equal(source.includes(forbidden),false,forbidden);
  }
});
