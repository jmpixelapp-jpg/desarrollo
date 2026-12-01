import test from "node:test";
import assert from "node:assert/strict";
import {
  parseIanaLanguageSubtagRegistry,
  validateIanaLanguageSubtagRegistryMetadata
} from "../dist/language-subtag-registry.js";

const validSnapshot = [
  "File-Date: 2026-11-18",
  "%%",
  "Type: extlang", "Subtag: cmn", "Description: Mandarin Chinese", "Added: 2009-07-29",
  "Preferred-Value: cmn", "Prefix: zh", "Macrolanguage: zh",
  "%%",
  "Type: language", "Subtag: yue", "Description: Cantonese", "Added: 2009-07-29", "Macrolanguage: zh",
  "%%",
  "Type: language", "Subtag: en", "Description: English", "Added: 2005-10-16", "Suppress-Script: Latn",
  "%%",
  "Type: language", "Subtag: zh", "Description: Chinese", "Added: 2005-10-16", "Scope: macrolanguage",
  "%%",
  "Type: language", "Subtag: cmn", "Description: Mandarin Chinese", "Added: 2009-07-29",
  "%%",
  "Type: language", "Subtag: iw", "Description: Hebrew", "Added: 2005-10-16", "Deprecated: 1989-01-01", "Preferred-Value: he",
  "%%",
  "Type: language", "Subtag: he", "Description: Hebrew", "Added: 2005-10-16", "Suppress-Script: Hebr",
  "%%",
  "Type: language", "Subtag: bh", "Description: Bihari languages", "Added: 2005-10-16",
  "Deprecated: 2026-06-14", "Preferred-Value: bih", "Scope: collection",
  "%%",
  "Type: language", "Subtag: bih", "Description: Bihari languages", "Added: 2026-06-14", "Scope: collection",
  "%%",
  "Type: language", "Subtag: tlh", "Description: Klingon", "Added: 2005-10-16",
  "%%",
  "Type: script", "Subtag: Latn", "Description: Latin", "Added: 2005-10-16",
  "%%",
  "Type: script", "Subtag: Hebr", "Description: Hebrew", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: US", "Description: United States", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: de", "Description: German", "Added: 2005-10-16",
  "%%",
  "Type: variant", "Subtag: 1901", "Description: Traditional German orthography", "Added: 2005-10-16", "Prefix: de",
  "%%",
  "Type: grandfathered", "Tag: i-klingon", "Description: Klingon", "Added: 1999-05-26",
  "Deprecated: 2004-02-24", "Preferred-Value: tlh"
].join("\n");

function parseSnapshot(input = validSnapshot) {
  const parsed = parseIanaLanguageSubtagRegistry(input);
  assert.equal(parsed.status, "parsed");
  if (parsed.status !== "parsed") throw new Error(parsed.error.message);
  return parsed.registry;
}
function validate(input = validSnapshot) {
  return validateIanaLanguageSubtagRegistryMetadata(parseSnapshot(input));
}

test("acepta metadatos representativos y resuelve referencias adelantadas", () => {
  const registry = parseSnapshot();
  const report = validateIanaLanguageSubtagRegistryMetadata(registry);
  assert.equal(report.status, "valid");
  assert.equal(report.issueCount, 0);
  assert.equal(report.recordsChecked, registry.recordCount);
  assert.equal(report.registryFileDate, "2026-11-18");
  assert.equal(report.registrySha256, registry.sha256);
  assert.deepEqual(report.scopeCounts, {
    individual: 8, macrolanguage: 1, collection: 2, special: 0, "private-use": 0
  });
});

test("Added es obligatorio y las fechas no pueden ser posteriores a File-Date", () => {
  const missing = validSnapshot.replace("Added: 2005-10-16", "");
  assert.ok(validate(missing).issues.some(issue => issue.code === "missing-added"));

  const future = validSnapshot.replace("Added: 2005-10-16", "Added: 2026-12-01");
  assert.ok(validate(future).issues.some(issue =>
    issue.code === "date-after-file-date" && issue.field === "Added"
  ));

  const invalid = validSnapshot.replace("Added: 2005-10-16", "Added: 2026-02-30");
  const parsed = parseIanaLanguageSubtagRegistry(invalid);
  assert.equal(parsed.status, "rejected");
  if (parsed.status === "rejected") assert.equal(parsed.error.code, "invalid-record-date");

  // Historical deprecation may precede Added.
  assert.equal(validate().status, "valid");
});

test("Scope admite solo los valores IANA y solo en language/extlang", () => {
  const invalidValue = validSnapshot.replace("Scope: macrolanguage", "Scope: individual");
  assert.ok(validate(invalidValue).issues.some(issue => issue.code === "invalid-scope"));

  const wrongType = validSnapshot.replace(
    "Type: script\nSubtag: Latn\nDescription: Latin\nAdded: 2005-10-16",
    "Type: script\nSubtag: Latn\nDescription: Latin\nAdded: 2005-10-16\nScope: private-use"
  );
  assert.ok(validate(wrongType).issues.some(issue =>
    issue.code === "invalid-field-for-record-type" && issue.field === "Scope"
  ));
});

test("Macrolanguage debe ser un idioma primario registrado", () => {
  const malformed = validSnapshot.replace("Macrolanguage: zh", "Macrolanguage: abcd123");
  assert.ok(validate(malformed).issues.some(issue => issue.code === "invalid-macrolanguage"));

  const missing = validSnapshot.replace("Macrolanguage: zh", "Macrolanguage: qqq");
  assert.ok(validate(missing).issues.some(issue => issue.code === "unregistered-macrolanguage"));

  const wrongType = validSnapshot.replace(
    "Type: script\nSubtag: Latn\nDescription: Latin\nAdded: 2005-10-16",
    "Type: script\nSubtag: Latn\nDescription: Latin\nAdded: 2005-10-16\nMacrolanguage: zh"
  );
  assert.ok(validate(wrongType).issues.some(issue =>
    issue.code === "invalid-field-for-record-type" && issue.field === "Macrolanguage"
  ));
});

test("Suppress-Script debe referir a un registro script existente", () => {
  const malformed = validSnapshot.replace("Suppress-Script: Latn", "Suppress-Script: 1234");
  const malformedResult = parseIanaLanguageSubtagRegistry(malformed);
  assert.equal(malformedResult.status, "rejected");
  if (malformedResult.status === "rejected") {
    assert.equal(malformedResult.error.code, "invalid-record-key");
  }

  const missing = validSnapshot.replace("Suppress-Script: Latn", "Suppress-Script: Zzzz");
  assert.ok(validate(missing).issues.some(issue => issue.code === "unregistered-suppress-script"));

  const wrongType = validSnapshot.replace(
    "Type: variant\nSubtag: 1901\nDescription: Traditional German orthography",
    "Type: variant\nSubtag: 1901\nDescription: Traditional German orthography\nSuppress-Script: Latn"
  );
  assert.equal(parseIanaLanguageSubtagRegistry(wrongType).status, "rejected");
});

test("Preferred-Value respeta la forma por tipo, Deprecated y referencias", () => {
  const noDeprecated = validSnapshot.replace(
    "Deprecated: 1989-01-01\nPreferred-Value: he", "Preferred-Value: he"
  );
  assert.ok(validate(noDeprecated).issues.some(issue =>
    issue.code === "preferred-value-requires-deprecated"
  ));

  const malformed = validSnapshot.replace("Preferred-Value: he", "Preferred-Value: 419");
  assert.equal(parseIanaLanguageSubtagRegistry(malformed).status, "rejected");

  const dangling = validSnapshot.replace("Preferred-Value: he", "Preferred-Value: zz");
  assert.ok(validate(dangling).issues.some(issue => issue.code === "unregistered-preferred-value"));

  const wholeTag = validSnapshot.replace("Preferred-Value: tlh", "Preferred-Value: zh-min-nan");
  assert.equal(validate(wholeTag).status, "valid");
});

test("Preferred-Value de redundant acepta singleton según RFC 4647 §2.2", () => {
  const withExtensionRange = validSnapshot + [
    "",
    "%%",
    "Type: redundant",
    "Tag: en-u-ca",
    "Description: English with Unicode calendar extension",
    "Added: 2018-01-01",
    "Deprecated: 2020-01-01",
    "Preferred-Value: en-u-ca"
  ].join("\n");
  const report = validate(withExtensionRange);
  assert.equal(report.status, "valid");
  assert.equal(report.issueCount, 0);
});

test("extlang exige Preferred-Value idéntico, Prefix único e idioma primario", () => {
  const missing = validSnapshot.replace("Preferred-Value: cmn\nPrefix: zh", "Prefix: zh");
  assert.ok(validate(missing).issues.some(issue => issue.code === "missing-extlang-preferred-value"));

  const mismatch = validSnapshot.replace(
    "Preferred-Value: cmn\nPrefix: zh", "Preferred-Value: zh\nPrefix: zh"
  );
  assert.ok(validate(mismatch).issues.some(issue => issue.code === "extlang-preferred-value-mismatch"));

  const noPrimary = validSnapshot.replace(
    "Type: language\nSubtag: cmn\nDescription: Mandarin Chinese\nAdded: 2009-07-29\n%%\n", ""
  );
  assert.ok(validate(noPrimary).issues.some(issue => issue.code === "missing-extlang-primary-language"));

  const multiple = validSnapshot.replace(
    "Prefix: zh\nMacrolanguage: zh", "Prefix: zh\nPrefix: zh-Hant\nMacrolanguage: zh"
  );
  const parsed = parseIanaLanguageSubtagRegistry(multiple);
  assert.equal(parsed.status, "rejected");
  if (parsed.status === "rejected") assert.equal(parsed.error.code, "invalid-prefix");
});

test("Descriptions repetidas solo se aceptan con equivalencia normativa", () => {
  const twoActive = validSnapshot.replace(
    "Type: language\nSubtag: de\nDescription: German\nAdded: 2005-10-16\n%%",
    "Type: language\nSubtag: de\nDescription: English\nAdded: 2005-10-16\n%%"
  );
  assert.ok(validate(twoActive).issues.some(issue =>
    issue.code === "duplicate-description-across-records"
  ));

  const duplicateLocal = validSnapshot.replace(
    "Description: English\nAdded: 2005-10-16",
    "Description: English\nDescription: English\nAdded: 2005-10-16"
  );
  assert.ok(validate(duplicateLocal).issues.some(issue =>
    issue.code === "duplicate-description-in-record"
  ));
});

test("preserva e ignora campos futuros desconocidos", () => {
  const future = validSnapshot.replace(
    "Description: English", "Description: English\nFuture-IANA-Field: opaque-extension"
  );
  const registry = parseSnapshot(future);
  assert.equal(validateIanaLanguageSubtagRegistryMetadata(registry).status, "valid");
  const english = registry.records.find(record => record.type === "language" && record.key === "en");
  assert.equal(english?.fields["Future-IANA-Field"]?.[0], "opaque-extension");
});

test("rechaza instancias falsificadas o serializadas del snapshot", () => {
  const registry = parseSnapshot();
  const forged = JSON.parse(JSON.stringify(registry));
  const result = validateIanaLanguageSubtagRegistryMetadata(forged);
  assert.equal(result.status, "invalid");
  assert.equal(result.issues[0]?.code, "invalid-registry-instance");
  assert.equal(validateIanaLanguageSubtagRegistryMetadata(null).status, "invalid");
});


test("Preferred-Value de variant admite un subtag, no exige una etiqueta completa", () => {
  const variantSnapshot = validSnapshot + "\n" + [
    "%%",
    "Type: language", "Subtag: ja", "Description: Japanese", "Added: 2005-10-16",
    "%%",
    "Type: variant", "Subtag: hepburn", "Description: Hepburn romanization", "Added: 2009-10-01", "Prefix: ja-Latn",
    "%%",
    "Type: variant", "Subtag: alalc97", "Description: ALA-LC romanization", "Added: 2009-10-01", "Prefix: ja-Latn",
    "%%",
    "Type: variant", "Subtag: heploc", "Description: Hepburn romanization, Library of Congress method",
    "Added: 2009-10-01", "Deprecated: 2010-02-07", "Preferred-Value: alalc97", "Prefix: ja-Latn-hepburn"
  ].join("\n");
  const parsed = parseIanaLanguageSubtagRegistry(variantSnapshot);
  assert.equal(parsed.status, "parsed");
  if (parsed.status !== "parsed") return;
  const report = validateIanaLanguageSubtagRegistryMetadata(parsed.registry);
  assert.equal(report.status, "valid");
  assert.equal(report.issueCount, 0);

  const malformedVariantValue = variantSnapshot.replace(
    "Preferred-Value: alalc97", "Preferred-Value: 419"
  );
  assert.equal(parseIanaLanguageSubtagRegistry(malformedVariantValue).status, "rejected");
});


test("advierte duplicados históricos cuyo registro deprecated no tiene reemplazo", () => {
  const snapshot = validSnapshot + "\n" + [
    "%%",
    "Type: language", "Subtag: abc", "Description: Shared language name", "Added: 2020-01-01",
    "%%",
    "Type: language", "Subtag: def", "Description: Shared language name", "Added: 2020-01-01",
    "Deprecated: 2021-01-01"
  ].join("\n");
  const report = validate(snapshot);
  assert.equal(report.status, "valid-with-warnings");
  assert.equal(report.errorCount, 0);
  assert.equal(report.warningCount, 1);
  assert.equal(report.issues[0]?.code, "deprecated-description-without-replacement");
  assert.equal(report.issues[0]?.severity, "warning");
});

test("advierte la descripción compartida de los códigos regionales reservados para uso privado", () => {
  const snapshot = validSnapshot + "\n" + [
    "%%",
    "Type: region", "Subtag: AA", "Description: Private use", "Added: 2005-10-16",
    "%%",
    "Type: region", "Subtag: ZZ", "Description: Private use", "Added: 2005-10-16",
    "%%",
    "Type: region", "Subtag: QM..QZ", "Description: Private use", "Added: 2005-10-16",
    "%%",
    "Type: region", "Subtag: XA..XZ", "Description: Private use", "Added: 2005-10-16"
  ].join("\n");
  const report = validate(snapshot);
  assert.equal(report.status, "valid-with-warnings");
  assert.equal(report.errorCount, 0);
  assert.equal(report.warningCount, 4);
  assert.ok(report.issues.every(issue =>
    issue.code === "private-use-region-description-reuse" && issue.severity === "warning"
  ));
});

test("mantiene como error las colisiones de Description entre registros preferidos distintos", () => {
  const snapshot = validSnapshot + "\n" + [
    "%%",
    "Type: language", "Subtag: ji", "Description: Hebrew", "Added: 2005-10-16",
    "Deprecated: 2005-10-16", "Preferred-Value: yi"
  ].join("\n");
  const report = validate(snapshot);
  assert.equal(report.status, "invalid");
  assert.ok(report.issues.some(issue =>
    issue.code === "duplicate-description-preferred-value-mismatch" && issue.severity === "error"
  ));
});
