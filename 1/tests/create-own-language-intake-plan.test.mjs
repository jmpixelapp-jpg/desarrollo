import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES } from "../dist/language-data-package.js";
import { buildOwnLanguageIntakePlan } from "../scripts/create-own-language-intake-plan.mjs";

const families = [
  "orthography-unicode", "grapheme-segmentation", "word-segmentation",
  "sentence-segmentation", "lexicon", "morphology", "syntax",
  "punctuation-typography", "names-transliteration", "regional-variation",
  "literary-corpus", "dialogue-corpus", "gold-evaluation", "ocr-reference"
];

function fixture() {
  const packages = Array.from({ length: 30 }, (_, index) => ({
    baseLanguage: "l" + String(index).padStart(2, "0"),
    manifestPath: "unused"
  }));
  const manifests = Object.fromEntries(packages.map((entry) => [entry.baseLanguage, {
    baseLanguage: entry.baseLanguage,
    targetVariantTags: [entry.baseLanguage, entry.baseLanguage + "-XY"],
    resources: []
  }]));
  return { registry: {
    registryId: "OWN-LANGUAGE-PACKS-30",
    requiredLanguageCount: 30,
    packages
  }, manifests };
}

test("expande 30 paquetes a todas las parejas familia × variante sin declarar adquisición", () => {
  const { registry, manifests } = fixture();
  const plan = buildOwnLanguageIntakePlan(registry, manifests, families);
  assert.equal(plan.requiredLanguageCount, 30);
  assert.equal(plan.targetVariantCount, 60);
  assert.equal(plan.requiredFamilyVariantPairCount, 60 * 14);
  assert.equal(plan.undeclaredFamilyVariantPairCount, 60 * 14);
  assert.equal(plan.declaredFamilyVariantPairCount, 0);
  assert.equal(plan.acquisitionClaim, false);
  assert.ok(plan.rows.every((row) => row.status === "not-declared"));
});

test("distingue un recurso declarado pendiente de uno con revisión declarada aprobada", () => {
  const { registry, manifests } = fixture();
  const language = registry.packages[0].baseLanguage;
  manifests[language].resources.push({
    resourceId: "draft-lexicon",
    family: "lexicon",
    variantTags: [language],
    review: { status: "pending" }
  });
  manifests[language].resources.push({
    resourceId: "reviewed-orthography",
    family: "orthography-unicode",
    variantTags: [language],
    review: { status: "approved" }
  });
  const plan = buildOwnLanguageIntakePlan(registry, manifests, families);
  const pending = plan.rows.find((row) => row.resourceIds.includes("draft-lexicon"));
  const approved = plan.rows.find((row) => row.resourceIds.includes("reviewed-orthography"));
  assert.equal(pending.status, "declared-review-pending-or-invalid");
  assert.equal(approved.status, "declared-review-approved-integrity-unchecked");
  assert.equal(plan.acquisitionClaim, false);
});

test("rechaza registros incompletos, duplicados y familias incorrectas", () => {
  const { registry, manifests } = fixture();
  assert.throws(() => buildOwnLanguageIntakePlan({ ...registry, packages: registry.packages.slice(1) }, manifests, families));
  const duplicate = { ...registry, packages: [...registry.packages.slice(0, 29), registry.packages[0]] };
  assert.throws(() => buildOwnLanguageIntakePlan(duplicate, manifests, families));
  assert.throws(() => buildOwnLanguageIntakePlan(registry, manifests, families.slice(1)));
});

test("la matriz real del repositorio enumera las 97 variantes y 1358 pares actuales", async () => {
  const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const registry = JSON.parse(await readFile(resolve(areaRoot, "data/own-language-packs/registry.json"), "utf8"));
  const manifests = {};
  for (const entry of registry.packages) {
    const path = resolve(areaRoot, "data/own-language-packs", entry.manifestPath);
    manifests[entry.baseLanguage] = JSON.parse(await readFile(path, "utf8"));
  }
  const plan = buildOwnLanguageIntakePlan(registry, manifests);
  assert.equal(plan.targetVariantCount, 97);
  assert.equal(plan.requiredFamilyCountPerVariant, LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
  assert.equal(plan.requiredFamilyVariantPairCount, 97 * 14);
  assert.equal(plan.acquisitionClaim, false);
  assert.equal(plan.rows.length, 1358);
});
