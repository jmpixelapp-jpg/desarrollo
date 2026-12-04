import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { auditLexiconReviews, buildLexiconReviewKit } from "../scripts/lexicon-review-intake.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sha = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const HASH = /^[a-f0-9]{64}$/u;
const jsonl = (rows) => rows.map((row) => JSON.stringify(row)).join("\n") + "\n";

function makePackage(baseLanguage, lemmaPrefix) {
  const rows = Array.from({ length: 16 }, (_, index) => ({
    schemaVersion: "1.0.0",
    entryId: baseLanguage + "-entry-" + String(index + 1).padStart(3, "0"),
    conceptId: "CONCEPT_" + String(index + 1).padStart(3, "0"),
    languageTag: baseLanguage,
    variantTag: baseLanguage,
    lemma: lemmaPrefix + String(index + 1),
    partOfSpeech: "noun",
    glossEs: "concepto " + (index + 1),
    definitionEs: "Definición original de prueba número " + (index + 1) + ".",
    authorship: "project-original-ai-assisted-draft",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: "pending-native-speaker-review"
  }));
  const content = jsonl(rows);
  const resourceId = "own-" + baseLanguage + "-lexicon";
  const resource = {
    resourceId,
    family: "lexicon",
    relativePath: resourceId + ".jsonl",
    format: "jsonl",
    byteLength: Buffer.byteLength(content, "utf8"),
    sha256: sha(content),
    languageTag: baseLanguage,
    variantTags: [baseLanguage],
    observedScripts: [baseLanguage === "zh" ? "Hani" : "Latn"],
    direction: "ltr",
    origin: "project-authored",
    rightsHolderReference: "project",
    rightsGrantReference: "owner-instruction:test-fixture",
    creatorReference: "project-test-fixture",
    sourceReference: "project-original:test-fixture",
    createdAt: "2026-12-01T00:00:00.000Z",
    privacyStatus: "non-personal",
    review: { status: "pending", reviewerReferences: [], evidenceReference: "pending:human-review" }
  };
  const manifest = {
    schemaVersion: "1.0.0",
    packageId: "own-" + baseLanguage + "-linguistic-data",
    packageVersion: "0.0.1",
    baseLanguage,
    displayName: baseLanguage,
    targetVariantTags: [baseLanguage],
    createdAt: "2026-12-01T00:00:00.000Z",
    ownerReference: "project",
    resources: [resource]
  };
  return {
    baseLanguage,
    manifest,
    resources: [{ resourceId, family: "lexicon", sha256: resource.sha256, content }]
  };
}
function review(item, reviewerReference, decision = "accept", extra = {}) {
  return {
    recordType: "review",
    schemaVersion: "1.0.0",
    reviewItemId: item.reviewItemId,
    baseLanguage: item.baseLanguage,
    variantTag: item.variantTag,
    resourceId: item.resourceId,
    resourceSha256: item.resourceSha256,
    sourceEntrySha256: item.sourceEntrySha256,
    reviewerReference,
    competenceEvidenceReference: "competence:" + reviewerReference,
    reviewedAt: "2026-12-02T18:00:00.000Z",
    independenceDeclaration: true,
    decision,
    ...(decision === "revise" ? {
      suggestedLemma: "corrected-" + item.entry.lemma,
      reason: "La forma requiere confirmación y corrección documentada."
    } : decision === "reject" ? {
      reason: "La entrada no representa el concepto declarado."
    } : {}),
    reviewEvidenceReference: "evidence:" + reviewerReference + ":" + item.reviewItemId,
    ...extra
  };
}
function adjudication(item, outcome = "accept", extra = {}) {
  return {
    recordType: "adjudication",
    schemaVersion: "1.0.0",
    reviewItemId: item.reviewItemId,
    baseLanguage: item.baseLanguage,
    variantTag: item.variantTag,
    resourceId: item.resourceId,
    resourceSha256: item.resourceSha256,
    sourceEntrySha256: item.sourceEntrySha256,
    adjudicatorReference: "adjudicator:third",
    competenceEvidenceReference: "competence:adjudicator:third",
    adjudicatedAt: "2026-12-02T19:00:00.000Z",
    outcome,
    ...(outcome === "revise" ? {
      suggestedLemma: "adjudicated-" + item.entry.lemma,
      reason: "La revisión tercera resuelve la diferencia con una forma sugerida."
    } : outcome === "reject" ? {
      reason: "La tercera revisión considera que la entrada no debe usarse."
    } : {}),
    ...(outcome === "accept" ? {
      reason: "La tercera revisión resuelve la diferencia y acepta el contenido sin cambios."
    } : {}),
    evidenceReference: "adjudication-evidence:" + item.reviewItemId,
    ...extra
  };
}

test("prepara una cola ligada a hashes y dos espacios por entrada sin crear aprobaciones", () => {
  const kit = buildLexiconReviewKit({
    packages: [makePackage("en", "en-"), makePackage("zh", "zh-")],
    expectedLanguageCount: 2
  });
  assert.equal(kit.registry.sourceLanguageCount, 2);
  assert.equal(kit.registry.sourceResourceCount, 2);
  assert.equal(kit.registry.pendingEntryCount, 32);
  assert.equal(kit.registry.reviewerSlotsRequired, 64);
  assert.equal(kit.registry.existingApprovedEntryCount, 0);
  assert.ok(kit.templates.every((item) =>
    item.reviewerSlots.length === 2 &&
    item.reviewerSlots.every((slot) => slot.state === "awaiting-human-review") &&
    HASH.test(item.resourceSha256) &&
    HASH.test(item.sourceEntrySha256) &&
    item.packageIntegration === false
  ));
});

test("rechaza manifiestos, contenido o hashes de recursos divergentes", () => {
  const pkg = makePackage("en", "en-");
  assert.throws(() => buildLexiconReviewKit({
    packages: [{ ...pkg, resources: [{ ...pkg.resources[0], content: pkg.resources[0].content + " " }] }],
    expectedLanguageCount: 1
  }), /ByteLength o SHA-256/u);
  assert.throws(() => buildLexiconReviewKit({
    packages: [pkg, pkg], expectedLanguageCount: 2
  }), /duplicado|inconsistente/u);
});

test("sin respuestas las entradas esperan dos evaluaciones independientes", () => {
  const packages = [makePackage("en", "en-"), makePackage("zh", "zh-")];
  const report = auditLexiconReviews({ packages, expectedLanguageCount: 2 });
  assert.equal(report.pendingEntryCount, 32);
  assert.equal(report.reviewerSlotsRequired, 64);
  assert.equal(report.reviewerSlotsFilled, 0);
  assert.equal(report.awaitingTwoReviewersCount, 32);
  assert.equal(report.consensusAcceptedCount, 0);
  assert.equal(report.projectAcceptedEntryCount, 0);
  assert.equal(report.packageIntegration, false);
  assert.equal(report.coverageByLanguage.length, 2);
  assert.ok(report.coverageByLanguage.every((item) =>
    item.reviewSlotsRemaining === item.pendingEntryCount * 2 &&
    item.reviewCoverageStatus === "not-started"
  ));
});

test("dos aceptaciones independientes quedan pendientes de aceptación del proyecto", () => {
  const packages = [makePackage("en", "en-")];
  const item = buildLexiconReviewKit({ packages, expectedLanguageCount: 1 }).templates[0];
  const report = auditLexiconReviews({
    packages, expectedLanguageCount: 1,
    reviewsText: jsonl([review(item, "reviewer:one"), review(item, "reviewer:two")])
  });
  assert.equal(report.consensusAcceptedCount, 1);
  assert.equal(report.projectAcceptedEntryCount, 0);
  assert.equal(report.coverageByResource[0].reviewSlotsFilled, 2);
  assert.equal(report.details[0].status, "two-reviewer-consensus-awaiting-project-acceptance");
});

test("correcciones acordadas son sugerencias, nunca mutaciones del recurso original", () => {
  const packages = [makePackage("en", "en-")];
  const item = buildLexiconReviewKit({ packages, expectedLanguageCount: 1 }).templates[0];
  const report = auditLexiconReviews({
    packages, expectedLanguageCount: 1,
    reviewsText: jsonl([
      review(item, "reviewer:one", "revise"),
      review(item, "reviewer:two", "revise")
    ])
  });
  assert.equal(report.revisionConsensusCount, 1);
  assert.equal(report.details[0].status, "two-reviewer-revision-consensus-awaiting-project-acceptance");
});

test("los desacuerdos requieren tercera persona adjudicadora, distinta de los revisores", () => {
  const packages = [makePackage("en", "en-")];
  const item = buildLexiconReviewKit({ packages, expectedLanguageCount: 1 }).templates[0];
  const reviews = [
    review(item, "reviewer:one", "accept"),
    review(item, "reviewer:two", "reject")
  ];
  const pending = auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl(reviews)
  });
  assert.equal(pending.adjudicationRequiredCount, 1);
  const resolved = auditLexiconReviews({
    packages, expectedLanguageCount: 1,
    reviewsText: jsonl(reviews),
    adjudicationsText: jsonl([adjudication(item)])
  });
  assert.equal(resolved.adjudicatedAwaitingProjectAcceptanceCount, 1);
  assert.equal(resolved.projectAcceptedEntryCount, 0);
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1,
    reviewsText: jsonl(reviews),
    adjudicationsText: jsonl([adjudication(item, "accept", {
      adjudicatorReference: "reviewer:one"
    })])
  }), /distinto/u);
});

test("rechaza hashes viejos, revisores duplicados, fechas inválidas y referencias placeholder", () => {
  const packages = [makePackage("en", "en-")];
  const item = buildLexiconReviewKit({ packages, expectedLanguageCount: 1 }).templates[0];
  const duplicate = review(item, "reviewer:one");
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([duplicate, duplicate])
  }), /duplicado/u);
  const stale = review(item, "reviewer:one");
  stale.sourceEntrySha256 = "0".repeat(64);
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([stale])
  }), /hash esperado/u);
  const invalidDate = review(item, "reviewer:one");
  invalidDate.reviewedAt = "yesterday";
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([invalidDate])
  }), /referencias opacas reales/u);
  const placeholder = review(item, "todo:reviewer");
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([placeholder])
  }), /referencias opacas reales/u);
});

test("rechaza datos personales y claves no declaradas en revisiones", () => {
  const packages = [makePackage("en", "en-")];
  const item = buildLexiconReviewKit({ packages, expectedLanguageCount: 1 }).templates[0];
  const personal = review(item, "reviewer:one", "accept", {
    reviewerEmail: "x@example.invalid"
  });
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([personal])
  }), /campos inesperados/u);
});

test("una corrección debe incluir campo sugerido y razón; accept no puede incluir cambios", () => {
  const packages = [makePackage("en", "en-")];
  const item = buildLexiconReviewKit({ packages, expectedLanguageCount: 1 }).templates[0];
  const malformed = review(item, "reviewer:one", "revise", {
    suggestedLemma: undefined, reason: undefined
  });
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([malformed])
  }), /revise requiere/u);
  const dishonest = review(item, "reviewer:one", "accept", { suggestedLemma: "altered" });
  assert.throws(() => auditLexiconReviews({
    packages, expectedLanguageCount: 1, reviewsText: jsonl([dishonest])
  }), /accept no puede/u);
});

test("la auditoría real descubre los 30 idiomas y calcula los léxicos pendientes", async () => {
  const registry = JSON.parse(await readFile(resolve(ROOT, "data/own-language-packs/registry.json"), "utf8"));
  const packages = [];
  for (const item of registry.packages) {
    const manifest = JSON.parse(await readFile(resolve(ROOT, "data/own-language-packs", item.manifestPath), "utf8"));
    const resources = [];
    for (const resource of manifest.resources.filter((value) => value.family === "lexicon")) {
      resources.push({
        resourceId: resource.resourceId,
        family: resource.family,
        sha256: resource.sha256,
        content: await readFile(resolve(
          ROOT, "data/own-language-packs/packages", item.baseLanguage, resource.relativePath
        ), "utf8")
      });
    }
    packages.push({ baseLanguage: item.baseLanguage, manifest, resources });
  }
  const kit = buildLexiconReviewKit({ packages });
  assert.equal(kit.registry.sourceLanguageCount, 30);
  assert.equal(kit.coverageByLanguage.length, 30);
  assert.equal(kit.registry.pendingEntryCount, 1440);
  assert.equal(kit.registry.reviewerSlotsRequired, 2880);
  assert.ok(kit.coverageByLanguage.every((item) => item.pendingEntryCount > 0));
});
