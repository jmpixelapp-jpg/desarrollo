import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  parseIanaLanguageSubtagRegistry,
  verifyIanaLanguageSubtagRegistrySnapshot,
  IANA_LANGUAGE_SUBTAG_REGISTRY_CANONICAL_URL
} from "../dist/language-subtag-registry.js";

const snapshot = [
  "File-Date: 2026-11-18",
  "%%",
  "Type: language",
  "Subtag: en",
  "Description: English",
  "Added: 2005-10-16"
].join("\n");

function anchorFor(text = snapshot) {
  const parsed = parseIanaLanguageSubtagRegistry(text);
  assert.equal(parsed.status, "parsed");
  if (parsed.status !== "parsed") throw new Error(parsed.error.message);
  return {
    sourceUrl: IANA_LANGUAGE_SUBTAG_REGISTRY_CANONICAL_URL,
    fileDate: parsed.registry.fileDate,
    sha256: createHash("sha256").update(text, "utf8").digest("hex"),
    recordCount: parsed.registry.recordCount
  };
}

test("acepta snapshot que coincide con un ancla externa y expone instancia inmutable", () => {
  const expected = anchorFor();
  const report = verifyIanaLanguageSubtagRegistrySnapshot(snapshot, expected);

  assert.equal(report.status, "matched");
  assert.deepEqual(report.issues, []);
  assert.equal(report.actual?.fileDate, expected.fileDate);
  assert.equal(report.actual?.sha256, expected.sha256);
  assert.equal(report.actual?.recordCount, 1);
  assert.equal(report.metadataValidation?.status, "valid");
  assert.ok(report.registry);
  assert.ok(Object.isFrozen(report.registry));
  assert.ok(Object.isFrozen(report.registry?.records));
});

test("detecta modificación de bytes aunque File-Date permanezca igual", () => {
  const expected = anchorFor();
  const modified = snapshot.replace("Description: English", "Description: English variant");
  const report = verifyIanaLanguageSubtagRegistrySnapshot(modified, expected);

  assert.equal(report.status, "mismatch");
  assert.ok(report.issues.some(issue => issue.code === "sha256-mismatch"));
  assert.ok(!report.registry);
});

test("detecta File-Date y cantidad de registros diferentes del ancla", () => {
  const expected = anchorFor();
  const wrongDate = verifyIanaLanguageSubtagRegistrySnapshot(
    snapshot.replace("2026-11-18", "2026-11-17"), expected
  );
  assert.equal(wrongDate.status, "mismatch");
  assert.ok(wrongDate.issues.some(issue => issue.code === "file-date-mismatch"));

  const wrongCount = verifyIanaLanguageSubtagRegistrySnapshot(snapshot, {
    ...expected, recordCount: 2
  });
  assert.equal(wrongCount.status, "mismatch");
  assert.ok(wrongCount.issues.some(issue => issue.code === "record-count-mismatch"));
});

test("rechaza anclas de otro origen incluso si el digest coincide", () => {
  const expected = { ...anchorFor(), sourceUrl: "https://example.com/registry" };
  const report = verifyIanaLanguageSubtagRegistrySnapshot(snapshot, expected);

  assert.equal(report.status, "rejected");
  assert.ok(report.issues.some(issue => issue.code === "unsupported-source-url"));
});

test("rechaza anclas incompletas, hashes malformados y fechas imposibles", () => {
  const valid = anchorFor();
  const cases = [
    [null, "invalid-trust-anchor"],
    [{ ...valid, sha256: "abc" }, "invalid-anchor-sha256"],
    [{ ...valid, fileDate: "2026-02-30" }, "invalid-anchor-file-date"],
    [{ ...valid, recordCount: 0 }, "invalid-anchor-record-count"]
  ];

  for (const [anchor, code] of cases) {
    const report = verifyIanaLanguageSubtagRegistrySnapshot(snapshot, anchor);
    assert.equal(report.status, "rejected", code);
    assert.ok(report.issues.some(issue => issue.code === code), code);
  }
});

test("rechaza texto que el parser estructural no puede interpretar", () => {
  const report = verifyIanaLanguageSubtagRegistrySnapshot(
    "File-Date: 2026-11-18\n%%\nnot a field",
    anchorFor()
  );
  assert.equal(report.status, "rejected");
  assert.ok(report.issues.some(issue => issue.code === "registry-parse-rejected"));
});

test("rechaza snapshot cuyo contenido no supera la segunda fase de metadatos", () => {
  const invalidMetadata = snapshot.replace(
    "Description: English",
    "Description: English\nMacrolanguage: qqq"
  );
  const report = verifyIanaLanguageSubtagRegistrySnapshot(
    invalidMetadata, anchorFor(invalidMetadata)
  );
  assert.equal(report.status, "rejected");
  assert.ok(report.issues.some(issue => issue.code === "metadata-validation-failed"));
  assert.equal(report.metadataValidation?.status, "invalid");
});

test("un digest calculado de la misma entrada no afirma por sí mismo procedencia", () => {
  const callerCreatedAnchor = anchorFor();
  // The library can check equality to a pin, but the host must authenticate
  // how the pin was obtained before treating it as a trust anchor.
  const report = verifyIanaLanguageSubtagRegistrySnapshot(snapshot, callerCreatedAnchor);
  assert.equal(report.status, "matched");
  assert.equal(report.sourceUrl, IANA_LANGUAGE_SUBTAG_REGISTRY_CANONICAL_URL);
  assert.equal(report.actual?.sha256, callerCreatedAnchor.sha256);
});
