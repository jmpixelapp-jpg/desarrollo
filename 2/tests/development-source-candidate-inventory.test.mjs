import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  buildDevelopmentSourceCandidateInventory,
  TARGET_LANGUAGE_CODES
} from "../scripts/discover-development-source-candidates.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
const manifestFixture = {
  corpus: "multilingual-classics-markdown",
  bookCount: 3,
  localeCount: 3,
  locales: ["de-DE", "zh-Hant", "es-ES"],
  books: [
    {
      path: "books/de-DE/Example/Example German.md",
      locale: "de-DE",
      title: "Beispiel",
      author: "Autor",
      language: "de-DE",
      year: "1816",
      source: "Wikisource (de)",
      source_url: "https://example.org/de",
      license: "Public domain in the United States",
      wordCount: 12000,
      sizeBytes: 70000
    },
    {
      path: "books/zh-Hant/Example/範例.md",
      locale: "zh-Hant",
      title: "範例",
      author: "作者",
      language: "zh-Hant",
      year: "1900",
      source: "Wikisource (zh)",
      source_url: "https://example.org/zh",
      license: "Public domain in the United States",
      wordCount: 4000,
      sizeBytes: 25000
    },
    {
      path: "books/es-ES/Example/Ejemplo.md",
      locale: "es-ES",
      title: "Ejemplo",
      author: "Autora",
      language: "es-ES",
      year: "1890",
      source: "Wikisource (es)",
      source_url: "https://example.org/es",
      license: "Public domain in the United States",
      wordCount: 9000,
      sizeBytes: 50000,
      source_note: "Metadato de procedencia, no texto de la obra.",
      text: "ESTE TEXTO NO DEBE PASAR AL INVENTARIO."
    }
  ]
};
const manifestSha256 = "a".repeat(64);

test("DATA-191 maps manifest locales to exactly the 30 project base languages without approving acquisition", () => {
  const inventory = buildDevelopmentSourceCandidateInventory(
    manifestFixture,
    targetCatalog,
    { manifestSha256, generatedAt: "2026-12-05T00:00:00.000Z" }
  );
  assert.deepEqual(TARGET_LANGUAGE_CODES, [
    "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
    "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
    "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
  ]);
  assert.equal(inventory.upstream.scannedBookCount, 3);
  assert.equal(inventory.upstream.scannedLocaleCount, 3);
  assert.equal(inventory.projectTargets.availableBaseLanguageCount, 3);
  assert.equal(inventory.projectTargets.candidateRecordCount, 3);
  assert.deepEqual(inventory.projectTargets.missingBaseLanguages.includes("id"), true);
  assert.deepEqual(inventory.projectTargets.missingBaseLanguages.includes("ro"), true);
  assert.deepEqual(inventory.projectTargets.missingBaseLanguages.includes("da"), true);
  assert.deepEqual(inventory.languages.find(item => item.baseLanguage === "de").sourceLocales, ["de-DE"]);
  assert.deepEqual(inventory.languages.find(item => item.baseLanguage === "zh").sourceLocales, ["zh-Hant"]);
  assert.equal(inventory.languages.every(item =>
    item.candidates.every(candidate => candidate.developmentUseApproved === false &&
      candidate.acquisitionAllowed === false &&
      candidate.trainingAllowed === false &&
      candidate.runtimeAllowed === false &&
      candidate.productAllowed === false &&
      candidate.goldAllowed === false &&
      candidate.regionalVariantAttested === false)
  ), true);
  assert.equal(inventory.acquisitionPolicy.sourceTextDownloaded, false);
  assert.equal(inventory.acquisitionPolicy.rightsReviewedByThisInventory, false);
  assert.equal(inventory.acquisitionPolicy.developmentUseApproved, false);
  assert.equal(JSON.stringify(inventory).includes("ESTE TEXTO NO DEBE PASAR"), false);
  assert.equal(JSON.stringify(inventory).includes('"text"'), false);
});

test("DATA-191 refuses duplicate paths, path traversal and manifest URL downgrade", () => {
  const duplicate = {
    ...manifestFixture,
    books: [...manifestFixture.books, { ...manifestFixture.books[0] }],
    bookCount: 4
  };
  assert.throws(
    () => buildDevelopmentSourceCandidateInventory(duplicate, targetCatalog, { manifestSha256 }),
    /repite una ruta fuente/u
  );

  const traversal = {
    ...manifestFixture,
    books: [{ ...manifestFixture.books[0], path: "books/de/../escape.md" }],
    bookCount: 1,
    localeCount: 1,
    locales: ["de-DE"]
  };
  assert.throws(
    () => buildDevelopmentSourceCandidateInventory(traversal, targetCatalog, { manifestSha256 }),
    /ruta relativa segura/u
  );

  const downgraded = {
    ...manifestFixture,
    books: [{ ...manifestFixture.books[0], source_url: "http://example.org/de" }],
    bookCount: 1,
    localeCount: 1,
    locales: ["de-DE"]
  };
  assert.throws(
    () => buildDevelopmentSourceCandidateInventory(downgraded, targetCatalog, { manifestSha256 }),
    /debe usar HTTPS/u
  );
});

test("DATA-191 rejects invalid manifest hashes and inconsistent declared inventory counts", () => {
  assert.throws(
    () => buildDevelopmentSourceCandidateInventory(manifestFixture, targetCatalog, { manifestSha256: "invalid" }),
    /SHA-256 hexadecimal/u
  );
  assert.throws(
    () => buildDevelopmentSourceCandidateInventory(
      { ...manifestFixture, bookCount: 144 },
      targetCatalog,
      { manifestSha256 }
    ),
    /conteos/u
  );
});


test("DATA-191 committed inventory reconciles the pinned manifest digest, all 30 bases and 103 candidate records", async () => {
  const inventory = JSON.parse(await readFile(
    new URL("../data/development-corpus/upstream-source-candidate-inventory.json", import.meta.url),
    "utf8"
  ));
  assert.equal(inventory.inventoryId, "AREA2-DATA191-UPSTREAM-SOURCE-CANDIDATES");
  assert.equal(inventory.upstream.repository, "tideswellgroup/multilingual-classics-markdown");
  assert.equal(inventory.upstream.pinnedCommit, "9b46e42725b2a7409d057eed93498682a3801099");
  assert.equal(inventory.upstream.manifestSha256, "674239c8da6df51f7ecddfd9659979aa693f55a478f5120519864fac54f75865");
  assert.equal(inventory.upstream.scannedBookCount, 144);
  assert.equal(inventory.upstream.scannedLocaleCount, 66);
  assert.equal(inventory.languages.length, 30);
  assert.equal(inventory.projectTargets.candidateRecordCount, 103);
  assert.equal(inventory.projectTargets.availableBaseLanguageCount, 27);
  assert.deepEqual(inventory.projectTargets.missingBaseLanguages, ["id", "ro", "da"]);
  assert.equal(inventory.projectTargets.approvedSourceCount, 0);
  assert.equal(inventory.projectTargets.regionalVariantAttestations, 0);
  assert.equal(inventory.languages.reduce((sum, item) => sum + item.candidateCount, 0), 103);
  assert.equal(inventory.languages.every(item =>
    item.candidates.length === item.candidateCount &&
    item.candidates.every(candidate =>
      candidate.reviewStatus === "metadata-only-not-rights-reviewed" &&
      candidate.rightsReviewRequired === true &&
      candidate.editionReviewRequired === true &&
      candidate.transcriptionReviewRequired === true &&
      candidate.developmentUseApproved === false &&
      candidate.acquisitionAllowed === false &&
      candidate.trainingAllowed === false &&
      candidate.runtimeAllowed === false &&
      candidate.productAllowed === false &&
      candidate.goldAllowed === false &&
      candidate.regionalVariantAttested === false
    )
  ), true);
  const serialized = JSON.stringify(inventory);
  assert.equal(/"text"\s*:/u.test(serialized), false);
  assert.equal(/"body"\s*:/u.test(serialized), false);
});


test("DATA-191 preserves the declared source URL and uses deterministic locale/path ordering", () => {
  const german = manifestFixture.books[0];
  const inventory = buildDevelopmentSourceCandidateInventory({
    corpus: "multilingual-classics-markdown",
    bookCount: 2,
    localeCount: 1,
    locales: ["de-DE"],
    books: [
      { ...german, path: "books/de-DE/ä/Beispiel.md", source_url: "https://example.org/ä?q=Über" },
      { ...german, path: "books/de-DE/z/Beispiel.md", source_url: "https://example.org/z" }
    ]
  }, targetCatalog, { manifestSha256 });

  const candidates = inventory.languages.find(item => item.baseLanguage === "de").candidates;
  assert.equal(candidates.length, 2);
  assert.equal(candidates[0].sourcePath, "books/de-DE/z/Beispiel.md");
  assert.equal(candidates[1].sourcePath, "books/de-DE/ä/Beispiel.md");
  assert.equal(candidates[1].sourceUrl, "https://example.org/ä?q=Über");
});
