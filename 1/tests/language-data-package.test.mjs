import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES,
  LANGUAGE_DATA_PACKAGE_OPTIONAL_FAMILIES,
  LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets
} from "../dist/language-data-package.js";

const timestamp = "2026-11-30T12:00:00.000Z";
const bytesFor = (value) => new TextEncoder().encode(value);
const digest = (value) => createHash("sha256").update(value).digest("hex");

function resource(family, overrides = {}) {
  const bytes = bytesFor(`Project-authored language resource: ${family}`);
  return {
    resourceId: `en-${family}`,
    family,
    relativePath: `resources/en/${family}.txt`,
    format: "txt",
    byteLength: bytes.byteLength,
    sha256: digest(bytes),
    languageTag: "en",
    variantTags: ["en"],
    observedScripts: ["Latn"],
    direction: "ltr",
    origin: "project-authored",
    rightsHolderReference: "project",
    rightsGrantReference: `grant:project-authored:${family}`,
    creatorReference: "team:language-data",
    sourceReference: `project-record:${family}`,
    createdAt: timestamp,
    privacyStatus: "non-personal",
    review: {
      status: "approved",
      reviewerReferences: ["reviewer:linguist-a", "reviewer:linguist-b"],
      evidenceReference: `review-evidence:${family}`,
      reviewedAt: timestamp,
      ...(family === "gold-evaluation" ? { adjudicationReference: "adjudication:gold-en-001" } : {})
    },
    ...(["literary-corpus", "dialogue-corpus", "gold-evaluation"].includes(family)
      ? {
          corpusStats: {
            documentCount: 3,
            independentSourceCount: 2,
            genreCount: 2,
            testDocumentCount: 1
          }
        }
      : {}),
    ...overrides
  };
}

function manifest(resources = [], overrides = {}) {
  return {
    schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
    packageId: "own-en-core",
    packageVersion: "1.0.0",
    baseLanguage: "en",
    displayName: "English — project-owned data package",
    targetVariantTags: ["en"],
    createdAt: timestamp,
    ownerReference: "project",
    resources,
    ...overrides
  };
}

async function* chunks(bytes, size = 7) {
  for (let offset = 0; offset < bytes.length; offset += size) {
    yield bytes.slice(offset, Math.min(bytes.length, offset + size));
  }
}

test("un paquete vacío es válido como plantilla, pero permanece PENDIENTE y no aporta datos", () => {
  const result = validateLanguageDataPackageManifest(manifest());
  assert.equal(result.status, "valid");
  assert.equal(result.completeness.status, "pending");
  assert.equal(result.completeness.resourceCount, 0);
  assert.equal(result.completeness.structurallyComplete, false);
  assert.equal(result.completeness.coveredFamilyVariantCount, 0);
  assert.equal(result.completeness.missingFamilyVariantPairs.length, LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
});

test("un recurso auténtico propio aporta solo su familia y mantiene el resto de brechas visibles", () => {
  const result = validateLanguageDataPackageManifest(manifest([resource("orthography-unicode")]));
  assert.equal(result.status, "valid");
  assert.equal(result.completeness.status, "partial");
  assert.equal(result.completeness.resourceCount, 1);
  assert.ok(result.completeness.missingFamilies.includes("syntax"));
  assert.equal(result.completeness.structurallyComplete, false);
});

test("morphology paradigm resources are optional and do not create false package completeness", () => {
  assert.deepEqual(LANGUAGE_DATA_PACKAGE_OPTIONAL_FAMILIES, ["morphology-paradigms"]);
  const result = validateLanguageDataPackageManifest(manifest([
    resource("morphology-paradigms")
  ]));
  assert.equal(result.status, "valid");
  assert.equal(result.completeness.status, "partial");
  assert.equal(result.completeness.resourceCount, 1);
  assert.equal(result.completeness.requiredFamilyCount, LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
  assert.equal(result.completeness.missingFamilyVariantPairs.length,
    LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
  assert.equal(result.completeness.structurallyComplete, false);
});

test("rechaza datos de terceros en el paquete funcional propio", () => {
  const result = validateLanguageDataPackageManifest(manifest([
    resource("lexicon", { origin: "authorized-external" })
  ]));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "resource-rights-or-privacy-incomplete");
});

test("rechaza titularidad ajena, evidencia de cesión ausente y datos personales sin desidentificar", () => {
  assert.equal(validateLanguageDataPackageManifest(manifest([
    resource("lexicon", { rightsHolderReference: "third-party:publisher" })
  ])).status, "rejected");
  assert.equal(validateLanguageDataPackageManifest(manifest([
    resource("lexicon", { rightsGrantReference: "" })
  ])).status, "rejected");
  assert.equal(validateLanguageDataPackageManifest(manifest([
    resource("lexicon", { privacyStatus: "unknown" })
  ])).status, "rejected");
});

test("rechaza traversal, rutas absolutas y caracteres no permitidos", () => {
  for (const relativePath of ["../escape.txt", "/absolute.txt", "resources\\bad.txt", "resources/a:b.txt"]) {
    const result = validateLanguageDataPackageManifest(manifest([
      resource("lexicon", { relativePath })
    ]));
    assert.equal(result.status, "rejected", relativePath);
  }
});

test("rechaza variantes que no pertenecen al idioma base o no son objetivo", () => {
  assert.equal(validateLanguageDataPackageManifest(manifest([], {
    targetVariantTags: ["en", "pt-BR"]
  })).status, "rejected");
  assert.equal(validateLanguageDataPackageManifest(manifest([
    resource("lexicon", { variantTags: ["pt-BR"], languageTag: "pt-BR" })
  ])).status, "rejected");
});

test("una aprobación necesita dos revisores y fecha comprobable", () => {
  const oneReviewer = resource("lexicon", {
    review: {
      status: "approved",
      reviewerReferences: ["reviewer:one"],
      evidenceReference: "review:evidence",
      reviewedAt: timestamp
    }
  });
  assert.equal(validateLanguageDataPackageManifest(manifest([oneReviewer])).status, "rejected");
});

test("corpus y gold requieren mínimo de documentos, fuentes, géneros y test separado", () => {
  const weakStats = resource("literary-corpus", {
    corpusStats: {
      documentCount: 2,
      independentSourceCount: 1,
      genreCount: 1,
      testDocumentCount: 1
    }
  });
  const result = validateLanguageDataPackageManifest(manifest([weakStats]));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "corpus-evidence-below-minimum");
});

test("gold exige referencia explícita de adjudicación", () => {
  const gold = resource("gold-evaluation", {
    review: {
      status: "approved",
      reviewerReferences: ["reviewer:a", "reviewer:b"],
      evidenceReference: "review:gold",
      reviewedAt: timestamp
    }
  });
  const result = validateLanguageDataPackageManifest(manifest([gold]));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "gold-review-incomplete");
});

test("una colección con todas las familias y variantes queda lista para verificación de integridad", () => {
  const resources = LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.map((family) => resource(family));
  const result = validateLanguageDataPackageManifest(manifest(resources));
  assert.equal(result.status, "valid");
  assert.equal(result.completeness.status, "ready-for-integrity-check");
  assert.equal(result.completeness.structurallyComplete, true);
  assert.equal(result.completeness.missingFamilyVariantPairs.length, 0);
});

test("verifica todos los bytes por streaming y permite READY-OFFLINE solo tras completar estructura e integridad", async () => {
  const resources = LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.map((family) => resource(family));
  const input = manifest(resources);
  const assets = resources.map((item) => {
    const bytes = bytesFor(`Project-authored language resource: ${item.family}`);
    return { resourceId: item.resourceId, chunks: chunks(bytes, 3) };
  });
  const result = await verifyLanguageDataPackageAssets({ manifest: input, assets });
  assert.equal(result.status, "verified");
  assert.equal(result.readinessStatus, "ready-offline");
  assert.equal(result.verifiedResourceCount, LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
  assert.ok(result.totalByteLength > 0);
  for (const item of result.resources) assert.equal(item.expectedSha256, item.actualSha256);
});

test("verifica bytes pero no marca completo un paquete parcial", async () => {
  const item = resource("lexicon");
  const bytes = bytesFor(`Project-authored language resource: lexicon`);
  const result = await verifyLanguageDataPackageAssets({
    manifest: manifest([item]),
    assets: [{ resourceId: item.resourceId, chunks: chunks(bytes) }]
  });
  assert.equal(result.status, "verified");
  assert.equal(result.readinessStatus, "incomplete");
});

test("rechaza un hash adulterado aunque coincida la longitud", async () => {
  const item = resource("lexicon");
  const bytes = bytesFor(`Project-authored language resource: lexicon`);
  const result = await verifyLanguageDataPackageAssets({
    manifest: manifest([item]),
    assets: [{ resourceId: item.resourceId, chunks: chunks(bytesFor("Project-authored language resource: lexicoN")) }]
  });
  assert.equal(result.status, "mismatch");
  assert.equal(result.reason, "sha256-mismatch");
});

test("rechaza diferencias de longitud antes de declarar integridad", async () => {
  const item = resource("lexicon");
  const result = await verifyLanguageDataPackageAssets({
    manifest: manifest([item]),
    assets: [{ resourceId: item.resourceId, chunks: chunks(bytesFor("short")) }]
  });
  assert.equal(result.status, "mismatch");
  assert.equal(result.reason, "byte-length-mismatch");
});

test("rechaza flujos ausentes, duplicados y recursos desconocidos", async () => {
  const item = resource("lexicon");
  assert.equal((await verifyLanguageDataPackageAssets({
    manifest: manifest([item]), assets: []
  })).status, "unavailable");
  const stream = { resourceId: item.resourceId, chunks: chunks(bytesFor(`Project-authored language resource: lexicon`)) };
  assert.equal((await verifyLanguageDataPackageAssets({
    manifest: manifest([item]), assets: [stream, stream]
  })).status, "rejected");
  assert.equal((await verifyLanguageDataPackageAssets({
    manifest: manifest([item]), assets: [{ ...stream, resourceId: "unknown" }]
  })).status, "rejected");
});

test("respeta límites de tamaño por recurso y por fragmento", async () => {
  const item = resource("lexicon");
  const bytes = bytesFor(`Project-authored language resource: lexicon`);
  assert.equal((await verifyLanguageDataPackageAssets({
    manifest: manifest([item]),
    assets: [{ resourceId: item.resourceId, chunks: chunks(bytes) }],
    limits: { maxResourceBytes: 2 }
  })).status, "rejected");
  assert.equal((await verifyLanguageDataPackageAssets({
    manifest: manifest([item]),
    assets: [{ resourceId: item.resourceId, chunks: chunks(bytes, bytes.length) }],
    limits: { maxChunkBytes: 2 }
  })).status, "rejected");
});

test("no declara ningún recurso sin bytes como adquisición", async () => {
  const result = await verifyLanguageDataPackageAssets({
    manifest: manifest(),
    assets: []
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.error.code, "package-has-no-resources");
});
