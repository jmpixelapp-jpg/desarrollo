import test from "node:test";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  loadApprovedLanguageLexiconFromPackage,
  MAX_APPROVED_LEXICON_PACKAGE_BYTES,
  processLanguageDocument
} from "../dist/index.js";

const timestamp = "2026-12-03T12:00:00.000Z";
const utf8 = value => new TextEncoder().encode(value);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

const EXTRA_GERMAN_LEMMAS = Object.freeze([
  "Apfel", "Baum", "Buch", "Dorf", "Erde", "Fenster", "Garten", "Haus",
  "Insel", "Junge", "Karte", "Lampe", "Mutter", "Nacht", "Osten"
]);

function lexiconRows({
  variants = ["de", "de-DE"],
  prefix = "de-DE-a",
  firstLemma = "Straße",
  count = 16,
  pendingIndex = -1,
  conceptPrefix = "TERM"
} = {}) {
  if (!Number.isSafeInteger(count) || count < 1 || count > EXTRA_GERMAN_LEMMAS.length + 1) {
    throw new RangeError("count queda fuera del conjunto de lemas del fixture.");
  }
  return variants.flatMap(variantTag => Array.from({ length: count }, (_, index) => ({
    schemaVersion: "1.0.0",
    entryId: prefix + "-" + variantTag + "-" + String(index + 1).padStart(3, "0"),
    conceptId: conceptPrefix + "_" + String(index + 1).padStart(3, "0"),
    languageTag: "de",
    variantTag,
    lemma: index === 0 ? (variantTag === "de-DE" ? firstLemma : "Basiswort") : EXTRA_GERMAN_LEMMAS[index - 1],
    partOfSpeech: "noun",
    glossEs: "término " + (index + 1),
    definitionEs: "Entrada de prueba " + (index + 1),
    authorship: "assistant-generated-original-draft",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: index === pendingIndex
      ? "pending-native-speaker-review"
      : "approved-native-speaker-review",
    ...(index === pendingIndex ? {} : {
      reviewerReferences: ["reviewer:test-a", "reviewer:test-b"],
      reviewEvidenceReference: "test-review:" + prefix + ":" + variantTag + ":" + index,
      reviewedAt: timestamp
    })
  })));
}
function jsonl(rows) {
  return utf8(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
}

function resource(variantTag, bytes, overrides = {}) {
  return {
    resourceId: "own-de-lexicon-" + variantTag + "-" + (overrides.suffix ?? "01"),
    family: "lexicon",
    relativePath: "resources/" + variantTag + "-" + (overrides.suffix ?? "01") + ".jsonl",
    format: "jsonl",
    byteLength: bytes.byteLength,
    sha256: sha256(bytes),
    languageTag: "de",
    variantTags: variantTag === "de" ? ["de"] : ["de", variantTag],
    observedScripts: ["Latn"],
    direction: "ltr",
    origin: "project-authored",
    rightsHolderReference: "project",
    rightsGrantReference: "grant:project-owned:test-fixture",
    creatorReference: "creator:test-fixture",
    sourceReference: "project-original:test-fixture",
    createdAt: timestamp,
    privacyStatus: "non-personal",
    review: overrides.review ?? {
      status: "approved",
      reviewerReferences: ["reviewer:linguist-a", "reviewer:linguist-b"],
      evidenceReference: "review-evidence:" + variantTag,
      reviewedAt: timestamp
    },
    ...(overrides.origin === undefined ? {} : { origin: overrides.origin })
  };
}

function packageManifest(resources, overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    packageId: "own-de-linguistic-data",
    packageVersion: "1.0.0",
    baseLanguage: "de",
    displayName: "Deutsch — paquete propio de prueba",
    targetVariantTags: ["de", "de-DE"],
    createdAt: timestamp,
    ownerReference: "project",
    resources,
    ...overrides
  };
}

function input(manifest, assets, languageTag = "de-DE") {
  return { manifest, assets, languageTag };
}

test("solo carga el léxico de la variante exacta tras verificar bytes y doble revisión", async () => {
  const baseBytes = jsonl(lexiconRows({
    variants: ["de"], prefix: "de-base", firstLemma: "Basiswort"
  }));
  const regionalBytes = jsonl(lexiconRows({
    variants: ["de", "de-DE"], prefix: "de-regional", firstLemma: "Straße"
  }));
  const baseResource = resource("de", baseBytes, { suffix: "base" });
  const regionalResource = resource("de-DE", regionalBytes, { suffix: "regional" });
  const manifest = packageManifest([baseResource, regionalResource]);

  const result = await loadApprovedLanguageLexiconFromPackage(input(manifest, [
    { resourceId: regionalResource.resourceId, bytes: regionalBytes }
  ]));

  assert.equal(result.status, "loaded");
  assert.equal(result.packageId, manifest.packageId);
  assert.equal(result.baseLanguage, "de");
  assert.equal(result.languageTag, "de-DE");
  assert.equal(result.entryCount, 16);
  assert.deepEqual(result.resourceIds, [regionalResource.resourceId]);
  assert.ok(result.entries.every(entry => entry.variantTag === "de-DE"));
  assert.ok(result.resourceIntegrity.every(item => item.expectedSha256 === item.actualSha256));

  const document = processLanguageDocument({
    projectId: "approved-lexicon-integration",
    documentId: "de-street",
    revision: 1,
    fileName: "sample.txt",
    bytes: utf8("STRASSE"),
    languageTag: "de-DE",
    approvedLexiconEntries: result.entries
  });
  assert.equal(document.status, "complete", JSON.stringify(document.error));
  assert.deepEqual(document.segmentation.word.segments
    .filter(piece => piece.kind === "word")
    .map(piece => piece.text), ["STRASSE"]);
  assert.equal(document.document.text, "STRASSE");
});

test("no entrega entradas mientras el recurso del manifiesto está pendiente", async () => {
  const bytes = jsonl(lexiconRows());
  const pending = resource("de-DE", bytes, {
    review: {
      status: "pending",
      reviewerReferences: [],
      evidenceReference: "pending:two-native-reviewers"
    }
  });
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([pending]),
    [{ resourceId: pending.resourceId, bytes }]
  ));
  assert.equal(result.status, "pending");
  assert.equal(result.error.code, "lexicon-resource-review-pending");
});

test("rechaza contenido alterado aunque conserve el mismo byteLength", async () => {
  const bytes = jsonl(lexiconRows());
  const item = resource("de-DE", bytes);
  const altered = bytes.slice();
  altered[0] = altered[0] === 0x7b ? 0x5b : 0x7b;
  assert.equal(altered.byteLength, bytes.byteLength);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: altered }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "lexicon-resource-integrity-failed");
});

test("no acepta filas pendientes dentro de un recurso marcado aprobado", async () => {
  const bytes = jsonl(lexiconRows({ pendingIndex: 7 }));
  const item = resource("de-DE", bytes);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes }]
  ));
  assert.equal(result.status, "pending");
  assert.equal(result.error.code, "lexicon-row-review-pending");
});

test("rechaza colecciones con conceptos repetidos entre recursos", async () => {
  const firstRows = lexiconRows({ prefix: "first", conceptPrefix: "SHARED" });
  const secondRows = lexiconRows({ prefix: "second", conceptPrefix: "SHARED" });
  const firstTargetEntry = firstRows.find(row => row.variantTag === "de-DE");
  const secondTargetEntry = secondRows.find(row => row.variantTag === "de-DE");
  secondTargetEntry.conceptId = firstTargetEntry.conceptId;
  const firstBytes = jsonl(firstRows);
  const secondBytes = jsonl(secondRows);
  const first = resource("de-DE", firstBytes, { suffix: "first" });
  const second = resource("de-DE", secondBytes, { suffix: "second" });
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([first, second]),
    [
      { resourceId: first.resourceId, bytes: firstBytes },
      { resourceId: second.resourceId, bytes: secondBytes }
    ]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "lexicon-resource-collection-invalid");
});

test("rechaza bytes que no sean UTF-8 aunque su digest coincida con el manifiesto", async () => {
  const invalidUtf8 = new Uint8Array([0xff, 0xfe, 0xfd, 0x0a]);
  const item = resource("de-DE", invalidUtf8);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: invalidUtf8 }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-utf8-lexicon-resource");
});

test("rechaza un manifiesto que intenta incorporar recursos de terceros", async () => {
  const bytes = jsonl(lexiconRows());
  const item = resource("de-DE", bytes, { origin: "authorized-external" });
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-language-package");
});

test("informa explícitamente una variante sin léxico declarado", async () => {
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([]), []
  ));
  assert.equal(result.status, "unavailable");
  assert.equal(result.error.code, "approved-lexicon-resource-not-found");
});

test("rechaza la variante solicitada cuando no está en el manifiesto del paquete", async () => {
  const result = await loadApprovedLanguageLexiconFromPackage({
    manifest: packageManifest([]),
    assets: [],
    languageTag: "de-AT"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "package-language-variant-mismatch");
});


test("rechaza la longitud real sobredimensionada aunque byteLength esté falseado", async () => {
  const oversized = new Uint8Array(MAX_APPROVED_LEXICON_PACKAGE_BYTES + 1);
  Object.defineProperty(oversized, "byteLength", { value: 1 });
  const item = resource("de-DE", oversized);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: oversized }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "lexicon-package-byte-budget-exceeded");
});


test("no permite que un slice sobrescrito suplante los bytes verificados", async () => {
  const signedBytes = jsonl(lexiconRows());
  const suppliedBytes = new Uint8Array(signedBytes.byteLength);
  suppliedBytes.fill(0x20);
  Object.defineProperty(suppliedBytes, "slice", {
    value: () => signedBytes
  });
  const item = resource("de-DE", signedBytes);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: suppliedBytes }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "lexicon-resource-integrity-failed");
});


test("copia solo el subrango declarado de una vista Uint8Array", async () => {
  const signedBytes = jsonl(lexiconRows());
  const padded = new Uint8Array(signedBytes.byteLength + 6);
  padded.fill(0x20);
  padded.set(signedBytes, 3);
  const view = padded.subarray(3, 3 + signedBytes.byteLength);
  const item = resource("de-DE", view);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: view }]
  ));
  assert.equal(result.status, "loaded");
  assert.equal(result.entryCount, 16);
  assert.equal(result.resourceIntegrity[0].actualByteLength, signedBytes.byteLength);
});

test("rechaza SharedArrayBuffer porque no ofrece una copia coherente garantizada", async t => {
  if (typeof SharedArrayBuffer === "undefined") {
    t.skip("SharedArrayBuffer no está disponible en este runtime.");
    return;
  }
  const signedBytes = jsonl(lexiconRows());
  const shared = new SharedArrayBuffer(signedBytes.byteLength);
  new Uint8Array(shared).set(signedBytes);
  const sharedView = new Uint8Array(shared);
  const item = resource("de-DE", signedBytes);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: sharedView }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-lexicon-asset-bytes");
});


test("rechaza una vista cuyo ArrayBuffer ya fue desconectado", async () => {
  const signedBytes = jsonl(lexiconRows());
  const detachedView = new Uint8Array(signedBytes.byteLength);
  structuredClone(detachedView.buffer, { transfer: [detachedView.buffer] });
  const item = resource("de-DE", signedBytes);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: detachedView }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-lexicon-asset-bytes");
});


test("el cargador rechaza SharedArrayBuffer de otro realm sin depender de instanceof", async () => {
  const signedBytes = jsonl(lexiconRows());
  const foreignSharedBuffer = runInNewContext("new SharedArrayBuffer(" + signedBytes.byteLength + ")");
  const sharedView = new Uint8Array(foreignSharedBuffer);
  sharedView.set(signedBytes);
  const item = resource("de-DE", signedBytes);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: sharedView }]
  ));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-lexicon-asset-bytes");
});

test("el cargador acepta una vista Uint8Array válida de otro realm", async () => {
  const signedBytes = jsonl(lexiconRows());
  const foreignView = runInNewContext(
    "new Uint8Array([" + Array.from(signedBytes).join(",") + "])"
  );
  const item = resource("de-DE", signedBytes);
  const result = await loadApprovedLanguageLexiconFromPackage(input(
    packageManifest([item]),
    [{ resourceId: item.resourceId, bytes: foreignView }]
  ));
  assert.equal(result.status, "loaded");
  assert.equal(result.entryCount, 16);
  assert.equal(result.resourceIntegrity[0].actualSha256, item.sha256);
});


test("el cargador devuelve rejected ante getters y proxies hostiles", async () => {
  const getterInput = {
    manifest: packageManifest([]),
    languageTag: "de-DE",
    assets: []
  };
  Object.defineProperty(getterInput, "manifest", {
    enumerable: true,
    get() { throw new Error("private manifest accessor"); }
  });
  const getterResult = await loadApprovedLanguageLexiconFromPackage(getterInput);
  assert.equal(getterResult.status, "rejected");
  assert.equal(getterResult.error.code, "lexicon-package-processing-failed");
  assert.equal(getterResult.error.message.includes("private manifest accessor"), false);

  const proxy = new Proxy({}, {
    ownKeys() { throw new Error("proxy trap"); }
  });
  const proxyResult = await loadApprovedLanguageLexiconFromPackage(proxy);
  assert.equal(proxyResult.status, "rejected");
  assert.equal(proxyResult.error.code, "lexicon-package-processing-failed");
});
