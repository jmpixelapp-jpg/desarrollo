import test from "node:test";
import assert from "node:assert/strict";
import {
  parseIanaLanguageSubtagRegistry,
  validateLanguageTagAgainstRegistry,
  IANA_LANGUAGE_SUBTAG_REGISTRY_SCHEMA_VERSION,
  MAX_IANA_REGISTRY_TEXT_UNITS
} from "../dist/language-subtag-registry.js";

const registryText = [
  "File-Date: 2026-11-18",
  "%%",
  "Type: language", "Subtag: qaa..qtz", "Description: Private use", "Added: 2005-10-16", "Scope: private-use",
  "%%",
  "Type: script", "Subtag: Qaaa..Qabx", "Description: Private use", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: QM..QZ", "Description: Private use", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: XA..XZ", "Description: Private use", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: en", "Description: English", "Suppress-Script: Latn", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: zh", "Description: Chinese", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: cmn", "Description: Mandarin Chinese", "Added: 2009-07-29",
  "%%",
  "Type: extlang", "Subtag: cmn", "Description: Mandarin Chinese", "Added: 2009-07-29", "Prefix: zh", "Suppress-Script: Hans",
  "%%",
  "Type: language", "Subtag: pt", "Description: Portuguese", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: de", "Description: German", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: ja", "Description: Japanese", "Added: 2005-10-16",
  "%%",
  "Type: language", "Subtag: iw", "Description: Hebrew (deprecated code)", "Added: 2005-10-16", "Deprecated: 1989-01-01", "Preferred-Value: he",
  "%%",
  "Type: language", "Subtag: he", "Description: Hebrew", "Added: 2005-10-16",
  "%%",
  "Type: script", "Subtag: Latn", "Description: Latin", "Added: 2005-10-16",
  "%%",
  "Type: script", "Subtag: Hans", "Description: Han (Simplified variant)", "Added: 2005-10-16",
  "%%",
  "Type: script", "Subtag: Hant", "Description: Han (Traditional variant)", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: US", "Description: United States", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: BR", "Description: Brazil", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: DE", "Description: Germany", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: CH", "Description: Switzerland", "Added: 2005-10-16",
  "%%",
  "Type: region", "Subtag: 419", "Description: Latin America and the Caribbean", "Added: 2005-10-16",
  "%%",
  "Type: variant", "Subtag: 1901", "Description: Traditional German orthography", "Added: 2005-10-16", "Prefix: de", "Prefix: de-CH",
  "%%",
  "Type: variant", "Subtag: hepburn", "Description: Hepburn romanization", "Added: 2005-10-16", "Prefix: ja-Latn",
  "%%",
  "Type: variant", "Subtag: fonipa", "Description: International Phonetic Alphabet", "Added: 2005-10-16",
  "%%",
  "Type: grandfathered", "Tag: i-klingon", "Description: Klingon", "Added: 1994-07-30", "Deprecated: 2004-02-24", "Preferred-Value: tlh",
  "%%",
  "Type: redundant", "Tag: zh-cmn", "Description: Mandarin Chinese", "Added: 2009-07-29"
].join("\n");

function parsedRegistry() {
  const result = parseIanaLanguageSubtagRegistry(registryText);
  assert.equal(result.status, "parsed");
  if (result.status !== "parsed") throw new Error(result.error.message);
  return result.registry;
}
function validate(tag) {
  return validateLanguageTagAgainstRegistry(tag, parsedRegistry());
}

test("parsea snapshot, contadores y digest reproducible", () => {
  const first = parseIanaLanguageSubtagRegistry(registryText);
  const second = parseIanaLanguageSubtagRegistry(registryText);
  assert.equal(first.status, "parsed");
  assert.equal(second.status, "parsed");
  if (first.status !== "parsed" || second.status !== "parsed") return;
  assert.equal(first.registry.schemaVersion, IANA_LANGUAGE_SUBTAG_REGISTRY_SCHEMA_VERSION);
  assert.equal(first.registry.fileDate, "2026-11-18");
  assert.equal(first.registry.recordCount, 26);
  assert.equal(first.registry.counts.language, 9);
  assert.equal(first.registry.counts.script, 4);
  assert.equal(first.registry.counts.region, 7);
  assert.equal(first.registry.counts.variant, 3);
  const privateLanguageRange = first.registry.records.find(
    (record) => record.type === "language" && record.key === "qaa..qtz"
  );
  assert.ok(privateLanguageRange);
  assert.equal(privateLanguageRange.fields.Scope?.[0], "private-use");
  const extlang = first.registry.records.find((record) => record.type === "extlang" && record.key === "cmn");
  assert.equal(extlang?.suppressScript, "Hans");
  assert.equal(first.registry.sha256, second.registry.sha256);
  assert.equal(first.registry.sha256.length, 64);
});

test("conserva campos repetidos y continuaciones", () => {
  const input = registryText.replace(
    "Description: English",
    "Description: English\n dialect\nDescription: English language"
  );
  const result = parseIanaLanguageSubtagRegistry(input);
  assert.equal(result.status, "parsed");
  if (result.status !== "parsed") return;
  const english = result.registry.records.find((record) => record.type === "language" && record.key === "en");
  assert.ok(english);
  assert.deepEqual(english.descriptions, ["English\ndialect", "English language"]);
  assert.deepEqual(english.prefixes, []);
});

test("acepta rangos oficiales IANA de language, script y region solo bajo su tipo", () => {
  const result = parseIanaLanguageSubtagRegistry(registryText);
  assert.equal(result.status, "parsed");
  if (result.status !== "parsed") return;
  for (const [type, key] of [
    ["language", "qaa..qtz"],
    ["script", "Qaaa..Qabx"],
    ["region", "QM..QZ"],
    ["region", "XA..XZ"]
  ]) {
    assert.ok(result.registry.records.some((record) => record.type === type && record.key === key), type + ":" + key);
  }
  const languageRange = result.registry.records.find((record) => record.type === "language" && record.key === "qaa..qtz");
  assert.equal(languageRange?.fields.Scope?.[0], "private-use");

  for (const [fromType, key, toType] of [
    ["language", "qaa..qtz", "script"],
    ["script", "Qaaa..Qabx", "language"],
    ["region", "QM..QZ", "language"],
    ["region", "XA..XZ", "script"]
  ]) {
    const wrongType = registryText.replace(
      "Type: " + fromType + "\nSubtag: " + key,
      "Type: " + toType + "\nSubtag: " + key
    );
    const rejectedWrongType = parseIanaLanguageSubtagRegistry(wrongType);
    assert.equal(rejectedWrongType.status, "rejected", fromType + ":" + key + " as " + toType);
    if (rejectedWrongType.status === "rejected") {
      assert.equal(rejectedWrongType.error.code, "invalid-record-key");
    }
  }
});

test("rechaza claves duplicadas del mismo tipo", () => {
  const duplicate = registryText.replace(
    "Type: script\nSubtag: Latn",
    "Type: language\nSubtag: en\nDescription: Duplicate language\n%%\nType: script\nSubtag: Latn"
  );
  const result = parseIanaLanguageSubtagRegistry(duplicate);
  assert.equal(result.status, "rejected");
  if (result.status === "rejected") assert.equal(result.error.code, "duplicate-record");
});

test("rechaza fechas y estructura malformadas, pero permite valores UTF-8 en campos de texto", () => {
  const cases = [
    [registryText.replace("File-Date: 2026-11-18\n", ""), "missing-file-date"],
    [registryText.replace("2026-11-18", "2026-02-30"), "invalid-file-date"],
    ["File-Date: 2026-11-18\n%%\nThis is not a field", "malformed-line"]
  ];
  for (const [input, code] of cases) {
    const result = parseIanaLanguageSubtagRegistry(input);
    assert.equal(result.status, "rejected");
    if (result.status === "rejected") assert.equal(result.error.code, code);
  }
  const unicodeText = registryText.replace(
    "Description: English",
    "Description: English\nDescription: Huánuco Quechua\nDescription: Nüshu\nDescription: Nepāla"
  );
  const parsed = parseIanaLanguageSubtagRegistry(unicodeText);
  assert.equal(parsed.status, "parsed");
  if (parsed.status !== "parsed") return;
  const english = parsed.registry.records.find((record) => record.type === "language" && record.key === "en");
  assert.deepEqual(english?.descriptions, ["English", "Huánuco Quechua", "Nüshu", "Nepāla"]);
  assert.equal(parsed.registry.sha256.length, 64);
});

test("rechaza campos únicos duplicados y continuaciones huérfanas", () => {
  const duplicate = registryText.replace("Description: English", "Description: English\nSubtag: en");
  const orphan = "File-Date: 2026-11-18\n%%\n continuation";
  for (const [input, code] of [[duplicate, "duplicate-field"], [orphan, "orphan-continuation"]]) {
    const result = parseIanaLanguageSubtagRegistry(input);
    assert.equal(result.status, "rejected");
    if (result.status === "rejected") assert.equal(result.error.code, code);
  }
});

test("valida idioma, script y región registrados", () => {
  for (const tag of ["en", "en-Latn", "pt-BR", "zh-Hans", "de-DE"]) {
    assert.equal(validate(tag).status, "valid", tag);
  }
});

test("rechaza idioma, escritura o región inexistentes", () => {
  for (const [tag, code] of [
    ["zz", "unregistered-language"],
    ["en-Zzzz", "unregistered-script"],
    ["en-QL", "unregistered-region"]
  ]) {
    const result = validate(tag);
    assert.equal(result.status, "invalid", tag);
    assert.ok(result.issues.some((issue) => issue.code === code), tag);
  }
});

test("avisa cuando un extlang no sigue la recomendación Prefix y exige un único Prefix en el registro", () => {
  assert.equal(validate("zh-cmn").status, "valid");
  const invalid = validate("en-cmn");
  assert.equal(invalid.status, "valid");
  const mismatch = invalid.issues.find((issue) => issue.code === "extlang-prefix-mismatch");
  assert.equal(mismatch?.severity, "warning");
  const duplicatePrefix = registryText.replace("Prefix: zh\nSuppress-Script: Hans\n%%", "Prefix: zh\nPrefix: zh-cmn\nSuppress-Script: Hans\n%%");
  const rejectedDuplicate = parseIanaLanguageSubtagRegistry(duplicatePrefix);
  assert.equal(rejectedDuplicate.status, "rejected");
  if (rejectedDuplicate.status === "rejected") assert.equal(rejectedDuplicate.error.code, "invalid-prefix");
});

test("valida Prefix con Extended Filtering y variantes genéricas", () => {
  assert.equal(validate("de-1901").status, "valid");
  assert.equal(validate("de-CH-1901").status, "valid");
  assert.equal(validate("de-Latn-CH-1901").status, "valid");
  assert.equal(validate("de-DE-1901").status, "valid");
  assert.equal(validate("en-fonipa").status, "valid");
  assert.equal(validate("ja-Latn-hepburn").status, "valid");
  const missing = validate("en-unknown");
  assert.equal(missing.status, "invalid");
  assert.ok(missing.issues.some((issue) => issue.code === "unregistered-variant"));
  const wrongPrefix = validate("en-Latn-hepburn");
  assert.equal(wrongPrefix.status, "valid");
  const mismatch = wrongPrefix.issues.find((issue) => issue.code === "variant-prefix-mismatch");
  assert.equal(mismatch?.severity, "warning");
});

test("expone deprecated y Preferred-Value sin reescribir", () => {
  const result = validate("iw");
  assert.equal(result.status, "deprecated");
  assert.equal(result.input, "iw");
  assert.deepEqual(result.preferredValues, [
    { recordType: "language", subtag: "iw", preferredValue: "he" }
  ]);
});

test("reconoce grandfathered y conserva la sugerencia", () => {
  const result = validate("i-klingon");
  assert.equal(result.status, "deprecated");
  assert.deepEqual(result.preferredValues, [
    { recordType: "grandfathered", subtag: "i-klingon", preferredValue: "tlh" }
  ]);
});

test("marca extensiones como parciales", () => {
  const result = validate("en-u-ca-gregory");
  assert.equal(result.status, "partial");
  assert.ok(result.issues.some((issue) => issue.code === "extension-semantics-not-checked"));
});

test("admite private-use sin afirmar registro de su contenido", () => {
  assert.equal(validate("x-author-edition").status, "valid");
  const result = validate("en-x-author-edition");
  assert.equal(result.status, "valid");
  assert.ok(result.issues.some((issue) => issue.code === "private-use-not-registered"));
});

test("admite los rangos reservados para uso privado de idioma, escritura y región", () => {
  const validTags = [
    "qaa", "qtz", "en-Qaaa", "en-Qabx",
    "en-AA", "en-QM", "en-QZ", "en-XA", "en-XZ", "en-ZZ",
    "qaa-Qaaa-QM-x-southern"
  ];
  for (const tag of validTags) {
    const result = validate(tag);
    assert.equal(result.status, "valid", tag);
    assert.ok(result.issues.some((issue) =>
      issue.code === "private-use-not-registered" && issue.severity === "info"
    ), tag);
  }
  for (const tag of ["qua", "en-Qaby", "en-QL", "en-YA"]) {
    assert.equal(validate(tag).status, "invalid", tag);
  }
});

test("rechaza objeto falso, instancia JSON rehidratada y tags inválidos", () => {
  const registry = parsedRegistry();
  const forged = JSON.parse(JSON.stringify(registry));
  assert.equal(validateLanguageTagAgainstRegistry("en", forged).status, "invalid");
  assert.equal(validateLanguageTagAgainstRegistry("en", null).status, "invalid");
  assert.equal(validateLanguageTagAgainstRegistry("en--US", registry).status, "invalid");
  assert.equal(validateLanguageTagAgainstRegistry(44, registry).status, "invalid");
  assert.equal(validateLanguageTagAgainstRegistry("en", registry).status, "valid");
});

test("devuelve registros y campos profundamente inmutables", () => {
  const registry = parsedRegistry();
  assert.ok(Object.isFrozen(registry));
  assert.ok(Object.isFrozen(registry.records));
  assert.ok(Object.isFrozen(registry.counts));
  assert.ok(registry.records.every((record) =>
    Object.isFrozen(record) && Object.isFrozen(record.prefixes) &&
    Object.isFrozen(record.descriptions) && Object.isFrozen(record.fields)
  ));
});

test("rechaza entrada que supera el presupuesto", () => {
  const large = "a".repeat(MAX_IANA_REGISTRY_TEXT_UNITS + 1);
  const result = parseIanaLanguageSubtagRegistry(large);
  assert.equal(result.status, "rejected");
  if (result.status === "rejected") assert.equal(result.error.code, "registry-too-large");
});

test("acepta LF y CRLF", () => {
  const lf = parseIanaLanguageSubtagRegistry(registryText);
  const crlf = parseIanaLanguageSubtagRegistry(registryText.replace(/\n/g, "\r\n"));
  assert.equal(lf.status, "parsed");
  assert.equal(crlf.status, "parsed");
  if (lf.status === "parsed" && crlf.status === "parsed") {
    assert.equal(lf.registry.recordCount, crlf.registry.recordCount);
  }
});
