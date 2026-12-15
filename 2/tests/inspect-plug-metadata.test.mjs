import test from "node:test";
import assert from "node:assert/strict";
import {
  parsePipeSeparatedRecords,
  summarizePlugMetadata,
  PLUG_SOURCE
} from "../scripts/inspect-plug-metadata.mjs";

test("PluG PSV parser preserves quoted delimiters and embedded newlines", () => {
  const rows = parsePipeSeparatedRecords('Name|Path|Note\n"Title | part"|A/file.txt|"line one\nline two"\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Name, "Title | part");
  assert.equal(rows[0].Note, "line one\nline two");
});

test("PluG metadata summary separates composition date from publication year", () => {
  const rows = [
    { Date: "1816", "Publication Year": "1969", "Language Code": "UK", Path: "A/a.txt", "Author 1 Name": "Author A", "Author 1 Birthday": "1784", "Ortography Code": "PRI" },
    { Date: "1818", "Publication Year": "", "Language Code": "UK", Path: "A/b.txt", "Author 1 Name": "Author B", "Author 1 Birthday": "", "Ortography Code": "ZHEL" },
    { Date: "1902", "Publication Year": "1920", "Language Code": "RU", Path: "", "Author 1 Name": "", "Author 1 Birthday": "1901", "Ortography Code": "" }
  ];
  const report = summarizePlugMetadata(rows, "plug2");
  assert.deepEqual(report.compositionDate, { min: 1816, max: 1902, known: 3 });
  assert.deepEqual(report.publicationYear, { min: 1920, max: 1969, known: 2 });
  assert.equal(report.missingAuthorNames, 1);
  assert.equal(report.missingAuthorBirthdays, 1);
  assert.equal(report.authorsBornAfter1900, 1);
  assert.equal(report.missingSourcePath, 1);
  assert.equal(report.nonUkrainianLanguageRows, 1);
  assert.deepEqual(report.orthographyCounts, { PRI: 1, ZHEL: 1, missing: 1 });
  assert.equal(report.textDownloaded, false);
  assert.equal(report.trainingEligible, false);
  assert.equal(report.admission, "blocked-metadata-only-rights-review-required");
});

test("PluG source pin and metadata hashes are immutable literals", () => {
  assert.equal(PLUG_SOURCE.revision, "27e503ecc2b553d52bfc121b8320144bb25294d8");
  assert.equal(PLUG_SOURCE.datasets.plug.expectedGitBlobSha1, "d3d4303030b5a0ddb0f5f42b519e8f1660daee67");
  assert.equal(PLUG_SOURCE.datasets.plug2.expectedGitBlobSha1, "ba51dcc47c0ca5cda9cc6926ae5f32a6d62cb1d2");
});

test("PluG PSV parser rejects duplicate headers, malformed rows and unclosed quotes", () => {
  assert.throws(() => parsePipeSeparatedRecords("A|A\nx|y\n"), /duplicate column/u);
  assert.throws(() => parsePipeSeparatedRecords("A|B\nx\n"), /columns/u);
  assert.throws(() => parsePipeSeparatedRecords('A|B\n"x|y\n'), /unterminated/u);
});
