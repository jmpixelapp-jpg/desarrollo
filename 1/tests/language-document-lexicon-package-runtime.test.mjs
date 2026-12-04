import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  processLanguageDocumentWithApprovedLexiconPackages
} from "../dist/index.js";
import {
  inspectLanguageDocumentDeclaredLocales
} from "../dist/language-document-runtime.js";

const timestamp = "2026-12-04T12:00:00.000Z";
const utf8 = value => new TextEncoder().encode(value);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const LEMMAS = Object.freeze([
  "Apfel", "Baum", "Buch", "Dorf", "Erde", "Fenster", "Garten", "Haus",
  "Insel", "Junge", "Karte", "Lampe", "Mutter", "Nacht", "Straße", "Wasser"
]);

function createPackage({ languageTag = "de-DE", baseLanguage = "de", pending = false } = {}) {
  const resourceId = "own-" + baseLanguage + "-lexicon-" + languageTag;
  const variants = languageTag === baseLanguage ? [baseLanguage] : [baseLanguage, languageTag];
  const rows = variants.flatMap(variantTag => LEMMAS.map((lemma, index) => ({
    schemaVersion: "1.0.0",
    entryId: resourceId + "-" + variantTag + "-" + String(index + 1).padStart(3, "0"),
    conceptId: baseLanguage.toUpperCase() + "_TERM_" + String(index + 1).padStart(3, "0"),
    languageTag: baseLanguage,
    variantTag,
    lemma: variantTag === languageTag ? lemma : (index === 0 ? "Basiswort" : lemma),
    partOfSpeech: "noun",
    glossEs: "término " + (index + 1),
    definitionEs: "Entrada original de prueba " + (index + 1),
    authorship: "assistant-generated-original-draft",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: "approved-native-speaker-review",
    reviewerReferences: ["reviewer:independent-a", "reviewer:independent-b"],
    reviewEvidenceReference: "fixture-review:" + resourceId + ":" + variantTag,
    reviewedAt: timestamp
  })));
  const bytes = utf8(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const resource = {
    resourceId,
    family: "lexicon",
    relativePath: "resources/" + languageTag + ".jsonl",
    format: "jsonl",
    byteLength: bytes.byteLength,
    sha256: sha256(bytes),
    languageTag: baseLanguage,
    variantTags: [baseLanguage, languageTag],
    observedScripts: ["Latn"],
    direction: "ltr",
    origin: "project-authored",
    rightsHolderReference: "project",
    rightsGrantReference: "grant:project-owned:test-fixture",
    creatorReference: "creator:test-fixture",
    sourceReference: "project-original:test-lexicon-runtime",
    createdAt: timestamp,
    privacyStatus: "non-personal",
    review: pending
      ? {
        status: "pending",
        reviewerReferences: [],
        evidenceReference: "pending:independent-native-review"
      }
      : {
        status: "approved",
        reviewerReferences: ["reviewer:independent-a", "reviewer:independent-b"],
        evidenceReference: "review-evidence:" + resourceId,
        reviewedAt: timestamp
      }
  };
  const manifest = {
    schemaVersion: "1.0.0",
    packageId: "own-" + baseLanguage + "-lexicon-package",
    packageVersion: "1.0.0",
    baseLanguage,
    displayName: "Paquete léxico original de prueba",
    targetVariantTags: [baseLanguage, languageTag],
    createdAt: timestamp,
    ownerReference: "project",
    resources: [resource]
  };
  return {
    languageTag,
    manifest,
    assets: [{ resourceId, bytes }]
  };
}

function documentInput({ text = "Straße", languageTag = "de-DE", overrides } = {}) {
  return {
    projectId: "lexicon-package-runtime-tests",
    documentId: "document-" + languageTag,
    revision: 1,
    fileName: "sample.txt",
    bytes: utf8(text),
    languageTag,
    ...(overrides === undefined ? {} : { blockLanguageOverrides: overrides })
  };
}

test("preflight ligero detecta locales canónicos de cada bloque sin ejecutar la segmentación lingüística", () => {
  const single = inspectLanguageDocumentDeclaredLocales(documentInput());
  assert.equal(single.status, "resolved");
  assert.deepEqual(single.declaredTags, ["de-DE"]);

  const mixed = inspectLanguageDocumentDeclaredLocales(documentInput({
    text: "Straße\n\n窗边的陶杯盛着半杯温茶。",
    overrides: [{ blockIndex: 1, languageTag: "zh-Hans" }]
  }));
  assert.equal(mixed.status, "resolved");
  assert.deepEqual(mixed.declaredTags, ["de-DE", "zh-Hans"]);
});

test("preflight ligero conserva los rechazos de índice y locale de bloque", () => {
  const badIndex = inspectLanguageDocumentDeclaredLocales(documentInput({
    overrides: [{ blockIndex: 9, languageTag: "zh-Hans" }]
  }));
  assert.equal(badIndex.status, "rejected");
  assert.equal(badIndex.failure.error.code, "unknown-block-language-override-index");

  const badLocale = inspectLanguageDocumentDeclaredLocales(documentInput({
    overrides: [{ blockIndex: 0, languageTag: "xx" }]
  }));
  assert.equal(badLocale.status, "rejected");
  assert.equal(badLocale.failure.error.code, "unsupported-block-language-tag");
});

test("integra un paquete propio aprobado en una sola llamada y procesa el documento", async () => {
  const lexiconPackage = createPackage();
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput(),
    lexiconPackages: [lexiconPackage]
  });

  assert.equal(result.status, "complete");
  assert.equal(result.document?.status, "complete");
  assert.equal(result.document?.source.reconstructionExact, true);
  assert.equal(result.lexiconCoverage.declaredVariantCount, 1);
  assert.equal(result.lexiconCoverage.suppliedPackageCount, 1);
  assert.equal(result.lexiconCoverage.loadedPackageCount, 1);
  assert.equal(result.lexiconCoverage.loadedEntryCount, 16);
  assert.equal(result.lexiconCoverage.allSuppliedPackagesLoaded, true);
  assert.equal(result.lexiconCoverage.byVariant[0]?.status, "loaded");
  assert.deepEqual(
    result.document?.segmentation.word.segments
      .filter(piece => piece.kind === "word")
      .map(piece => piece.text),
    ["Straße"]
  );
});

test("documento mixto aplica el paquete exacto disponible y conserva parcial el locale CJK sin paquete", async () => {
  const lexiconPackage = createPackage();
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput({
      text: "Straße\n\n窗边的陶杯盛着半杯温茶。",
      overrides: [{ blockIndex: 1, languageTag: "zh-Hans" }]
    }),
    lexiconPackages: [lexiconPackage]
  });

  assert.equal(result.status, "partial");
  assert.equal(result.document?.status, "partial");
  assert.equal(result.document?.language.scope, "multiple-locales");
  assert.deepEqual(
    result.document?.language.blockLanguages.map(block => block.canonicalTag),
    ["de-DE", "zh-Hans"]
  );
  assert.deepEqual(
    result.lexiconCoverage.byVariant.map(item => [item.languageTag, item.status]),
    [["de-DE", "loaded"], ["zh-Hans", "not-supplied"]]
  );
  assert.equal(
    result.document?.segmentation.word.segments.some(piece => piece.text === "Straße" && piece.kind === "word"),
    true
  );
  assert.equal(
    result.document?.segmentation.word.segments.some(piece => piece.text.includes("窗边") && piece.kind === "other"),
    true
  );
});

test("paquete pendiente no entrega entradas y no oculta su estado en el resultado", async () => {
  const pendingPackage = createPackage({ pending: true });
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput(),
    lexiconPackages: [pendingPackage]
  });

  assert.equal(result.status, "partial");
  assert.equal(result.document?.status, "complete",
    "el segmentador ortográfico puede procesar alemán aunque el paquete opcional esté pendiente");
  assert.equal(result.lexiconCoverage.loadedEntryCount, 0);
  assert.equal(result.lexiconCoverage.loadedPackageCount, 0);
  assert.equal(result.lexiconCoverage.allSuppliedPackagesLoaded, false);
  assert.equal(result.lexiconCoverage.byVariant[0]?.status, "pending");
  assert.equal(result.lexiconCoverage.byVariant[0]?.error?.code, "lexicon-resource-review-pending");
  assert.equal(
    result.warnings.some(item => item.includes("approved-lexicon-package-pending:de-DE")),
    true
  );
});

test("rechaza paquetes duplicados para una misma variante exacta", async () => {
  const first = createPackage();
  const second = createPackage();
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput(),
    lexiconPackages: [first, second]
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.error?.code, "duplicate-lexicon-package-language-tag");
  assert.equal(result.document?.status, "complete");
});

test("rechaza paquetes para variantes no declaradas y evita fallback silencioso", async () => {
  const regionalPackage = createPackage({ languageTag: "de-AT" });
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput({ languageTag: "de-DE" }),
    lexiconPackages: [regionalPackage]
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.error?.code, "lexicon-package-locale-not-declared");
  assert.equal(result.document?.status, "complete");
});

test("rechaza approvedLexiconEntries manuales en el adaptador de paquetes", async () => {
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: {
      ...documentInput(),
      approvedLexiconEntries: []
    },
    lexiconPackages: []
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.error?.code, "manual-lexicon-not-allowed");
  assert.equal(result.document, null);
});

test("rechaza tags de paquete no catalogados", async () => {
  const packageSource = { ...createPackage(), languageTag: "xx" };
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput(),
    lexiconPackages: [packageSource]
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.error?.code, "unsupported-lexicon-package-language-tag");
});

test("rechaza el presupuesto agregado de bytes antes de activar recursos parciales", async () => {
  const packageSource = createPackage();
  const oversized = new Uint8Array(32 * 1024 * 1024 + 1);
  packageSource.assets[0].bytes = oversized;
  const result = await processLanguageDocumentWithApprovedLexiconPackages({
    document: documentInput(),
    lexiconPackages: [packageSource]
  });

  assert.equal(result.status, "partial");
  assert.equal(result.lexiconCoverage.loadedEntryCount, 0);
  assert.equal(result.lexiconCoverage.byVariant[0]?.status, "rejected");
  assert.equal(
    result.lexiconCoverage.byVariant[0]?.error?.code,
    "lexicon-package-total-byte-budget-exceeded"
  );
});
