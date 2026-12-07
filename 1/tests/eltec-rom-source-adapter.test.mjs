import assert from "node:assert/strict";
import test from "node:test";
import { parseEltecRomTei } from "../scripts/eltec-rom-source-adapter.mjs";

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:id="ROM001" xml:lang="ro">
 <teiHeader><fileDesc><titleStmt><title>Roman de probă</title><author>Autor Test</author></titleStmt>
 <sourceDesc><bibl type="firstEdition"><date>1894</date></bibl></sourceDesc></fileDesc></teiHeader>
 <text><body><div><head>Capitol</head><p>Acesta este un paragraf românesc suficient de lung pentru testarea extracției.</p>
 <p>Al doilea paragraf conține diacritice: ă â î ș ț și entități &amp; semne.</p></div></body></text>
</TEI>`;

test("extracts only Romanian TEI body paragraphs and preserves Unicode metadata", () => {
  const result = parseEltecRomTei(xml, "ROM001");
  assert.equal(result.id, "ROM001");
  assert.equal(result.title, "Roman de probă");
  assert.equal(result.author, "Autor Test");
  assert.equal(result.firstEditionYear, 1894);
  assert.equal(result.paragraphs, 2);
  assert.match(result.text, /ă â î ș ț & semne/u);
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
