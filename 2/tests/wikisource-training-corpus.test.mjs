import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  decodeHtmlEntities,
  extractWikisourceText,
  main,
  prepareWikisourceTrainingCorpus,
  validateWikisourceSourceAuthorization
} from "../scripts/prepare-wikisource-training-corpus.mjs";

const catalog = Object.freeze({
  targets: Object.freeze([
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "en", languageTag: "en-US" },
    { baseLanguage: "es", languageTag: "es" }
  ]),
  packages: new Map([
    ["en", { baseLanguage: "en", targetVariantTags: ["en", "en-US"] }],
    ["es", { baseLanguage: "es", targetVariantTags: ["es"] }]
  ])
});

const html = [
  "<html><body>",
  "<nav>Navigation must not be retained</nav>",
  "<aside>Sidebar must not be retained</aside>",
  "<h1>Title</h1>",
  "<p>This is an original public-domain text prepared as a realistic test passage.</p>",
  "<p>It contains a second paragraph with enough material to verify extraction and metadata.</p>",
  "<span class='mw-editsection'>edit</span>",
  "<script>secret javascript must not be retained</script>",
  "</body></html>"
].join("");

function pageSpec(overrides = {}) {
  return {
    baseLanguage: "en",
    languageTag: "en",
    pageTitle: "A sample work",
    title: "A Sample Work",
    creator: "Example Author",
    workLicense: "public-domain",
    workLicenseEvidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
    expectedPageId: 73,
    expectedRevisionId: 914,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0",
    rightsReview: {
      status: "approved",
      jurisdiction: "United States",
      reviewerReference: "reviewer-001",
      reviewedAt: "2026-12-03",
      evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
      evidenceReference: "rights-review-ticket-001"
    },
    ...overrides
  };
}

async function manifestFile(root, pages) {
  const path = join(root, "manifest.json");
  const manifest = {
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    pages
  };
  const { writeFile } = await import("node:fs/promises");
  await writeFile(path, JSON.stringify(manifest), "utf8");
  return path;
}

test("DATA-181 habilita solo Wikisource inscrito con revisión por obra y sin efecto en DATA-30", async () => {
  const { readFile } = await import("node:fs/promises");
  const registryPath = new URL("../data/external-training-sources/registry.json", import.meta.url);
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const authorization = validateWikisourceSourceAuthorization(registry);
  assert.equal(authorization.datasetId, "wikimedia-wikisource");
  assert.equal(authorization.status, "approved-with-per-work-license-review");
  assert.equal(authorization.rightsReviewPolicy, "per-work-and-jurisdiction-not-site-wide");
  assert.deepEqual([...authorization.allowedWorkLicenses].sort(), ["cc0-1.0", "public-domain"]);
  assert.equal(authorization.data30InventoryEffect, "none");
  assert.equal(authorization.productRuntimeIntake, false);
});

test("DATA-181 bloquea Wikisource si el registro revoca la aprobación o permite impacto de inventario", async () => {
  const { readFile } = await import("node:fs/promises");
  const registryPath = new URL("../data/external-training-sources/registry.json", import.meta.url);
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const source = registry.sources.find(item => item.datasetId === "wikimedia-wikisource");
  const revoked = structuredClone(registry);
  revoked.sources.find(item => item.datasetId === "wikimedia-wikisource").status = "quarantined";
  assert.throws(
    () => validateWikisourceSourceAuthorization(revoked),
    /no valid source-specific license authorization/u
  );
  const promoted = structuredClone(registry);
  promoted.sources.find(item => item.datasetId === "wikimedia-wikisource").data30InventoryEffect = "count-as-owned";
  assert.throws(
    () => validateWikisourceSourceAuthorization(promoted),
    /no valid source-specific license authorization/u
  );
  assert.equal(source.data30InventoryEffect, "none");
});

function response(url, body, { status = 200, contentType = "application/json" } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    url,
    headers: { get(name) { return name.toLowerCase() === "content-type" ? contentType : null; } },
    async text() { return body; }
  };
}

function createFetch({ htmlText = html, redirectOrigin = null, metadataLicense = null } = {}) {
  const calls = [];
  let pageCounter = 72;
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const parsed = new URL(url);
    const canonicalOrigin = redirectOrigin ?? parsed.origin;
    if (parsed.pathname.endsWith("/bare")) {
      pageCounter += 1;
      const metadata = {
        id: pageCounter,
        title: "A sample work",
        latest: { id: 841 + pageCounter, timestamp: "2026-12-02T18:22:00Z" },
        content_model: "wikitext",
        html_url: "https://en.wikisource.org/w/rest.php/v1/page/A_sample_work/html",
        license: {
          title: metadataLicense?.title ?? "CC BY-SA 4.0",
          url: metadataLicense?.url ?? "https://creativecommons.org/licenses/by-sa/4.0/"
        }
      };
      return response(canonicalOrigin + parsed.pathname, JSON.stringify(metadata));
    }
    if (parsed.pathname.endsWith("/html")) {
      return response(canonicalOrigin + parsed.pathname, htmlText, { contentType: "text/html" });
    }
    return response(canonicalOrigin + parsed.pathname, "not found", { status: 404 });
  };
  return { fetchImpl, calls };
}

test("DATA-148 preserves reviewed narrative continuity and all independent source rights layers", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-narrative-training-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const pageRightsReview = {
    status: "approved", jurisdiction: "Brazil", reviewerReference: "work-reviewer-01",
    reviewedAt: "2026-12-05", evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
    evidenceReference: "work-review-01"
  };
  const permissions = { download: true, storage: true, processing: true, training: true,
    evaluation: true, commercialUse: true, redistribution: false };
  const rightsReview = (reviewerReference, evidenceUrl) => ({
    status: "approved", reviewerReference, reviewedAt: "2026-12-05",
    method: "independent-human-rights-review", jurisdiction: "Brazil", evidenceUrl
  });
  const layer = (name, licenseId, reviewerReference, evidenceUrl, attributionRequired = false) => ({
    layer: name, licenseId, evidenceUrl, rightsReview: rightsReview(reviewerReference, evidenceUrl),
    permissions, attributionRequired,
    ...(attributionRequired ? { attributionText: "Example Author, A Sample Work, source URL, CC BY-SA 4.0" } : {})
  });
  const rightsManifest = {
    provider: "Wikimedia Wikisource", title: "A Sample Work", authorOrRightsholder: "Example Author",
    sourceUrl: "https://en.wikisource.org/wiki/A_sample_work", release: "2026-12-07",
    retrievedAt: "2026-12-07T00:00:00.000Z", checksumSha256: "0".repeat(64),
    textLicenseId: "public-domain", annotationLicenseId: "project-owned-internal",
    jurisdiction: "Brazil", permissions,
    privacyReview: { status: "approved", reviewerReference: "privacy-review-01",
      reviewedAt: "2026-12-05", evidenceUrl: "https://example.org/privacy-review",
      method: "human-privacy-review" },
    retention: "Retain private training copy for 90 days, then delete.",
    accessControl: "Encrypted private runner; restricted project operators only.",
    attributionRequired: true,
    attributionText: "Example Author, A Sample Work, source URL, CC BY-SA 4.0",
    rightsLayers: [
      layer("text", "public-domain", "work-reviewer-01", pageRightsReview.evidenceUrl),
      layer("underlying-work", "public-domain", "work-reviewer-01", pageRightsReview.evidenceUrl),
      layer("transcription", "cc-by-sa-4.0", "transcription-review-01",
        "https://creativecommons.org/licenses/by-sa/4.0/", true)
    ]
  };
  const page = pageSpec({
    rightsReview: pageRightsReview,
    narrativeTraining: {
      workId: "br-classic-01", split: "train", sequenceIndex: 0,
      sequenceOffset: 0, genre: "literary-fiction", rightsManifest
    }
  });
  const manifestPath = await manifestFile(root, [page]);
  const { fetchImpl } = createFetch();
  const outputRoot = join(root, "private-output");
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath, datasetVersion: "2026-12-07", outputRoot, catalog, fetchImpl, minCodePoints: 40, delayMs: 0
  });
  assert.equal(report.pagesPrepared, 1);
  const outputPath = join(outputRoot, "wikimedia-wikisource", "2026-12-07", "prepared-training.jsonl");
  const [record] = (await readFile(outputPath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(record.wikisource.narrativeTraining, {
    workId: "br-classic-01", split: "train", sequenceIndex: 0, sequenceOffset: 0,
    genre: "literary-fiction", rightsManifest
  });
  assert.equal(typeof record.wikisource.retrievedAt, "string");
  assert.equal(record.wikisource.retrievedAt.length > 0, true);
});

test("DATA-148 bloquea capas NC/ND aunque el manifiesto declare permisos afirmativos", async () => {
  const root = await mkdtemp(join(tmpdir(), "data148-restricted-layer-"));
  try {
    const permissions = { download: true, storage: true, processing: true, training: true,
      evaluation: true, commercialUse: true, redistribution: false };
    const page = pageSpec({
      rightsReview: { status: "approved", jurisdiction: "Brazil", reviewerReference: "reviewer",
        reviewedAt: "2026-12-05", evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
        evidenceReference: "work-review" },
      narrativeTraining: {
        workId: "restricted-work", split: "train", sequenceIndex: 0, genre: "fiction",
        rightsManifest: {
          provider: "Wikimedia Wikisource", title: "A Sample Work", authorOrRightsholder: "Example Author",
          sourceUrl: "https://en.wikisource.org/wiki/A_sample_work", release: "2026-12-07",
          retrievedAt: "2026-12-07T00:00:00.000Z", checksumSha256: "0".repeat(64),
          textLicenseId: "public-domain", annotationLicenseId: "project-owned-internal",
          jurisdiction: "Brazil", permissions, privacyReview: { status: "approved",
            reviewerReference: "privacy", reviewedAt: "2026-12-05",
            evidenceUrl: "https://example.org/privacy", method: "human-review" },
          retention: "90 days", accessControl: "private runner", attributionRequired: false,
          rightsLayers: ["text","underlying-work","transcription"].map(name => ({
            layer: name, licenseId: name === "transcription" ? "CC-BY-NC-SA-4.0" : "public-domain",
            evidenceUrl: "https://example.org/rights",
            rightsReview: { status: "approved", reviewerReference: "reviewer",
              reviewedAt: "2026-12-05", method: "human-review", jurisdiction: "Brazil",
              evidenceUrl: "https://example.org/rights" },
            permissions, attributionRequired: false
          }))
        }
      }
    });
    const manifestPath = await manifestFile(root, [page]);
    const { fetchImpl } = createFetch();
    await assert.rejects(prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-07", outputRoot: join(root, "out"),
      catalog, fetchImpl, minCodePoints: 40, delayMs: 0
    }), /NC y ND|narrativeTraining/u);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("DATA-148 prepara obra con metadatos de revisión, revisión MediaWiki y SHA-256", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-wikisource-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec()]);
  const { fetchImpl, calls } = createFetch();
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath,
    datasetVersion: "2026-12-03",
    outputRoot: join(root, "private"),
    catalog,
    fetchImpl,
    minCodePoints: 40,
    delayMs: 0
  });

  assert.equal(report.status, "prepared-external-candidates-not-independent-rights-certification");
  assert.equal(report.sourceAuthorization.status, "approved-with-per-work-license-review");
  assert.equal(report.sourceAuthorization.rightsReviewPolicy, "per-work-and-jurisdiction-not-site-wide");
  assert.equal(report.sourceAuthorization.data30InventoryEffect, "none");
  assert.equal(report.sourceAuthorization.productRuntimeIntake, false);
  assert.equal(report.pagesPrepared, 1);
  assert.equal(report.languageCount, 1);
  assert.deepEqual(report.byLanguage, { en: 1, es: 0 });
  assert.deepEqual(report.byTargetTag, { en: 1, "en-US": 0, es: 0 });
  assert.deepEqual(report.regionalVariantCoverage.representedTargetTags, ["en"]);
  assert.deepEqual(report.regionalVariantCoverage.missingTargetTags, ["en-US", "es"]);
  assert.equal(report.regionalVariantCoverage.regionalVariantPageCount, 0);
  assert.equal(report.completeBaseLanguageCoverage, false);
  assert.deepEqual(report.missingBaseLanguages, ["es"]);
  assert.equal(report.gates.data30InventoryEffect, "none");
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.headers["user-agent"].includes("DATA-148/0.3.0"), true);
  assert.equal(calls[1].options.headers["user-agent"].includes("DATA-148/0.3.0"), true);
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(calls[1].url, "https://en.wikisource.org/w/rest.php/v1/revision/914/html");
  assert.equal(calls[1].options.redirect, "error");

  const outputPath = join(root, "private", "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl");
  const rows = (await readFile(outputPath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.equal(rows.length, 1);
  const record = rows[0];
  assert.equal(record.datasetId, "wikimedia-wikisource");
  assert.equal(record.baseLanguage, "en");
  assert.equal(record.languageTag, "en");
  assert.equal(record.languageTagWasExplicit, true);
  assert.equal(record.wikisource.pageId, 73);
  assert.equal(record.wikisource.revisionId, 914);
  assert.deepEqual(record.wikisource.reviewedSourcePin, {
    expectedPageId: 73,
    expectedRevisionId: 914,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0",
    status: "exact-match"
  });
  assert.equal(record.wikisource.rightsReview.reviewerReference, "reviewer-001");
  assert.equal(record.wikisource.extractorVersion, "0.3.0");
  assert.equal(record.wikisource.sourceEdition, "en");
  assert.equal(record.wikisource.variantReview, null);
  assert.equal(record.textSha256.length, 64);
  assert.equal(record.text.includes("Navigation"), false);
  assert.equal(record.text.includes("Sidebar"), false);
  assert.equal(record.text.includes("javascript"), false);
  assert.equal(record.license, "cc-by-sa-4.0");
  assert.equal(record.attributionRequired, true);
  assert.equal(record.wikisource.workLicense, "public-domain");
  assert.equal(record.wikisource.transcriptionLicense, "cc-by-sa-4.0");
  assert.equal(report.privacy.sourceTextIncluded, false);
});

test("DATA-182 bloquea si el pageId o revisionId actuales difieren del expediente revisado", async t => {
  for (const [override, expectedError] of [
    [{ expectedPageId: 999 }, /pageId observado no coincide con expectedPageId/u],
    [{ expectedRevisionId: 999 }, /revisionId observado no coincide con expectedRevisionId/u]
  ]) {
    const root = await mkdtemp(join(tmpdir(), "data182-revision-pin-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const manifestPath = await manifestFile(root, [pageSpec(override)]);
    const { fetchImpl, calls } = createFetch();
    await assert.rejects(
      prepareWikisourceTrainingCorpus({
        manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
        catalog, fetchImpl, minCodePoints: 20, delayMs: 0
      }),
      expectedError
    );
    assert.equal(calls.length, 1, "debe bloquear antes de solicitar el HTML no aprobado");
  }
});

test("DATA-182 bloquea si cambia la licencia de transcripción desde la revisión aprobada", async t => {
  const root = await mkdtemp(join(tmpdir(), "data182-license-pin-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    expectedTranscriptionLicenseId: "cc-by-4.0"
  })]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /licencia de transcripción observada no coincide/u
  );
  assert.equal(calls.length, 1, "no debe descargar HTML con una licencia distinta");
});

test("DATA-182 exige los tres pins revisados antes de hacer solicitudes de red", async t => {
  const requiredPins = [
    ["expectedPageId", /expectedPageId exacto revisado/u],
    ["expectedRevisionId", /expectedRevisionId exacto revisado/u],
    ["expectedTranscriptionLicenseId", /expectedTranscriptionLicenseId compatible y revisada/u]
  ];
  for (const [field, expectedError] of requiredPins) {
    const root = await mkdtemp(join(tmpdir(), "data182-required-pin-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const page = pageSpec();
    delete page[field];
    const manifestPath = await manifestFile(root, [page]);
    const { fetchImpl, calls } = createFetch();
    await assert.rejects(
      prepareWikisourceTrainingCorpus({
        manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
        catalog, fetchImpl, minCodePoints: 20, delayMs: 0
      }),
      expectedError
    );
    assert.equal(calls.length, 0, field + " debe bloquearse antes de cualquier petición de red");
  }
});

test("DATA-151 bloquea una variante regional sin revisión humana explícita del tag", async t => {
  const root = await mkdtemp(join(tmpdir(), "data151-region-hold-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    languageTag: "en-US",
    sourceEdition: "en"
  })]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /atestación humana independiente/
  );
  assert.equal(calls.length, 0);
});

test("DATA-151 adquiere un tag regional solo con edición y atestación explícitas por obra", async t => {
  const root = await mkdtemp(join(tmpdir(), "data151-region-approved-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    languageTag: "en-US",
    sourceEdition: "en",
    variantReview: {
      status: "approved",
      languageTag: "en-US",
      method: "human-native-language-review",
      reviewerReference: "native-reviewer-001",
      reviewedAt: "2026-12-04",
      evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
      evidenceReference: "regional-language-review-001"
    }
  })]);
  const { fetchImpl, calls } = createFetch();
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath,
    datasetVersion: "2026-12-04",
    outputRoot: join(root, "private"),
    catalog,
    fetchImpl,
    minCodePoints: 20,
    delayMs: 0
  });
  assert.equal(report.pagesPrepared, 1);
  assert.equal(report.regionalVariantCoverage.status, "exact-tag-per-work-human-attestation");
  assert.deepEqual(report.byTargetTag, { en: 0, "en-US": 1, es: 0 });
  assert.deepEqual(report.regionalVariantCoverage.representedTargetTags, ["en-US"]);
  assert.deepEqual(report.regionalVariantCoverage.missingTargetTags, ["en", "es"]);
  assert.equal(report.regionalVariantCoverage.regionalVariantPageCount, 1);
  assert.equal(new URL(calls[0].url).hostname, "en.wikisource.org");
  const outputPath = join(root, "private", "wikimedia-wikisource", "2026-12-04", "prepared-training.jsonl");
  const record = JSON.parse((await readFile(outputPath, "utf8")).trim());
  assert.equal(record.baseLanguage, "en");
  assert.equal(record.languageTag, "en-US");
  assert.equal(record.languageTagWasExplicit, true);
  assert.equal(record.sourceLanguageCode, "en");
  assert.equal(record.sourceUrl, "https://en.wikisource.org/wiki/A_sample_work");
  assert.equal(record.wikisource.sourceEdition, "en");
  assert.equal(record.wikisource.variantReview.languageTag, "en-US");
  assert.equal(record.wikisource.variantReview.reviewerReference, "native-reviewer-001");
  assert.equal(record.wikisource.variantReviewAssurance, "operator-attested-not-authenticated");
});

test("DATA-151 impide asignar a una variante regional una edición Wikisource de otro idioma base", async t => {
  const root = await mkdtemp(join(tmpdir(), "data151-edition-mismatch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    languageTag: "en-US",
    sourceEdition: "es",
    variantReview: {
      status: "approved",
      languageTag: "en-US",
      method: "human-native-language-review",
      reviewerReference: "native-reviewer-001",
      reviewedAt: "2026-12-04",
      evidenceUrl: "https://es.wikisource.org/wiki/A_sample_work",
      evidenceReference: "regional-language-review-001"
    }
  })]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /no pertenece al idioma base declarado/
  );
  assert.equal(calls.length, 0);
});

test("DATA-148 requiere revisión humana por obra y evidencia de derechos HTTPS", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-rights-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const incomplete = pageSpec({
    rightsReview: { status: "pending" },
    workLicenseEvidenceUrl: "not-a-url"
  });
  const manifestPath = await manifestFile(root, [incomplete]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /licencia admitida y evidencia HTTPS/
  );
  assert.equal(calls.length, 0);
});

test("DATA-148 aborta si la API redirige fuera del host de la edición", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-redirect-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec()]);
  const { fetchImpl } = createFetch({ redirectOrigin: "https://example.org" });
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /redirigió fuera/
  );
});

test("DATA-148 rechaza obras repetidas dentro del mismo idioma por hash de texto", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-duplicate-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [
    pageSpec({ pageTitle: "Work One", title: "Work One" }),
    pageSpec({ pageTitle: "Work Two", title: "Work Two", expectedPageId: 74, expectedRevisionId: 915 })
  ]);
  const { fetchImpl } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /texto duplicado/
  );
});

test("DATA-148 decodifica entidades numéricas y comunes sin corromper Unicode", () => {
  assert.equal(decodeHtmlEntities("&amp; &nbsp; &#x1F600; &#233;"), "&   😀 é");
  assert.equal(
    extractWikisourceText("<p>Uno &amp; dos.</p><p>Tres &#x1F600;.</p>"),
    "Uno & dos.\n\nTres 😀."
  );
});

test("DATA-148 bloquea una licencia de transcripción ausente o no reconocida por URL canónica", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-license-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec()]);
  const { fetchImpl, calls } = createFetch({
    metadataLicense: { title: "All rights reserved", url: "https://example.org/license" }
  });
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /licencia de transcripción admitida/
  );
  assert.equal(calls.length, 1);
});

test("DATA-148 reconoce CC BY-SA 3.0 y normaliza la URL relativa devuelta por MediaWiki", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-cc-by-sa-3-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    workLicense: "public-domain",
    workLicenseEvidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
    expectedTranscriptionLicenseId: "cc-by-sa-3.0"
  })]);
  const { fetchImpl } = createFetch({
    metadataLicense: {
      title: "Creative Commons Attribution-Share Alike 3.0",
      url: "//creativecommons.org/licenses/by-sa/3.0/"
    }
  });
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
    catalog, fetchImpl, minCodePoints: 20, delayMs: 0
  });
  assert.equal(report.pagesPrepared, 1);
  const path = join(root, "private", "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl");
  const record = JSON.parse((await readFile(path, "utf8")).trim());
  assert.equal(record.license, "cc-by-sa-3.0");
  assert.equal(record.attributionRequired, true);
  assert.equal(record.wikisource.workLicense, "public-domain");
  assert.equal(record.wikisource.platformLicenseUrl, "https://creativecommons.org/licenses/by-sa/3.0/");
});

test("DATA-148 CLI rejects custom output roots and keeps production output private", async () => {
  await assert.rejects(
    main(["--manifest", "/tmp/manifest.json", "--dataset-version", "2026-12-03", "--output-root", "/tmp/public"]),
    /opción desconocida/
  );
});
