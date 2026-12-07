import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { assertApprovedTestValidationSource } from "../scripts/external-corpus-policy.mjs";
import { classifyRuntime30WorkSplit } from "../scripts/train-approved-literature-runtime30.mjs";
import { parseEltecRomTei } from "../scripts/eltec-rom-source-adapter.mjs";

const paragraphA = "Acesta este un paragraf românesc suficient de lung pentru testarea extracției. ".repeat(25);
const paragraphB = "Al doilea paragraf conține diacritice: ă â î ș ț și entități & semne. ".repeat(25);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:id="ROM001" xml:lang="ro">
 <teiHeader><fileDesc><titleStmt><title>Roman de probă</title><author>Autor Test</author></titleStmt>
 <publicationStmt><availability><licence target="https://creativecommons.org/licenses/by/4.0/"/></availability></publicationStmt>
 <sourceDesc><bibl type="firstEdition"><date>1894</date></bibl></sourceDesc></fileDesc></teiHeader>
 <text><body><div><head>Capitol</head><p>${paragraphA}</p>
 <p>${paragraphB.replace(/&/gu, "&amp;")}</p></div></body></text>
</TEI>`;

test("extracts only Romanian TEI body paragraphs and preserves Unicode metadata", () => {
  const result = parseEltecRomTei(xml, "ROM001");
  assert.equal(result.id, "ROM001");
  assert.equal(result.title, "Roman de probă");
  assert.equal(result.author, "Autor Test");
  assert.equal(result.firstEditionYear, 1894);
  assert.equal(result.paragraphs, 2);
  assert.match(result.text, /ă â î ș ț și entități & semne/u);
  assert.doesNotMatch(result.text, /Capitol/u);
});

test("rejects a mismatched TEI id, language, or modern first edition", () => {
  assert.throws(() => parseEltecRomTei(xml, "ROM002"), /xml:id/);
  assert.throws(() => parseEltecRomTei(xml.replace('xml:lang="ro"', 'xml:lang="en"'), "ROM001"), /rumano/);
  assert.throws(() => parseEltecRomTei(xml.replace("<date>1894</date>", "<date>2024</date>"), "ROM001"), /primera edición/);
});

test("rejects DTD/entity declarations, unknown entities and malformed XML", () => {
  assert.throws(() => parseEltecRomTei(xml.replace("<TEI ", '<!DOCTYPE TEI [<!ENTITY x "boom">]><TEI '), "ROM001"), /DOCTYPE/);
  assert.throws(() => parseEltecRomTei(xml.replace("&amp;", "&custom;"), "ROM001"), /entidad/);
  assert.throws(() => parseEltecRomTei(xml.replace("</body>", ""), "ROM001"), /desequilibrada|abiertos/);
});

test("the pinned runtime registry admits exactly the 95 Romanian ELTeC work entries", () => {
  const registry = JSON.parse(readFileSync(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const entries = registry.sources.filter(source => source.sourceType === "eltec-rom-xml");
  assert.equal(entries.length, 95);
  assert.equal(new Set(entries.map(source => source.sourceId)).size, 95);
  for (const source of entries) assert.equal(assertApprovedTestValidationSource(source), true);
});

test("the ELTeC policy rejects changed pins, unverified text rights and unsupported regional tags", () => {
  const registry = JSON.parse(readFileSync(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const source = registry.sources.find(item => item.sourceId === "eltec-rom-rom001");
  assert.ok(source);
  assert.throws(() => assertApprovedTestValidationSource({ ...source, blobSha: "not-a-git-blob-sha" }), /not pinned|allowlisted/);
  assert.throws(() => assertApprovedTestValidationSource({ ...source, publicDomainVerified: false }), /not pinned|allowlisted/);
  assert.throws(() => assertApprovedTestValidationSource({ ...source, rightsJurisdiction: "Romania" }), /not pinned|allowlisted/);
  assert.throws(() => assertApprovedTestValidationSource({ ...source, languageTag: "ro-MD" }), /not pinned|allowlisted/);
});

test("reserves complete Romanian novels for an independent document-level holdout", () => {
  const registry = JSON.parse(readFileSync(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const entries = registry.sources.filter(source => source.sourceType === "eltec-rom-xml");
  const training = entries.filter(source => classifyRuntime30WorkSplit(source) === "whole-work-training");
  const holdout = entries.filter(source => classifyRuntime30WorkSplit(source) === "whole-work-holdout");
  assert.equal(entries.length, 95);
  assert.equal(training.length, 76);
  assert.equal(holdout.length, 19);
  assert.equal(new Set(training.map(source => source.sourceId)).size, training.length);
  assert.equal(new Set(holdout.map(source => source.sourceId)).size, holdout.length);
  assert.equal(training.some(source => holdout.some(item => item.sourceId === source.sourceId)), false);
  assert.throws(() => classifyRuntime30WorkSplit({
    sourceType: "eltec-rom-xml", sourceId: "eltec-rom-invalid"
  }), /canonical/);
});
