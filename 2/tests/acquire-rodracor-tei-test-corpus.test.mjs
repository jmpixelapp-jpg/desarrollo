import assert from "node:assert/strict";
import test from "node:test";
import { teiXmlToText } from "../scripts/acquire-rodracor-tei-test-corpus.mjs";

test("DATA-30 TEI extraction preserves act headings, speaker labels, paragraphs and stage directions", () => {
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:lang="ro">',
    '<text><body>',
    '<div type="act"><head>ACTUL I</head>',
    '<sp who="#ana"><speaker>ANA</speaker><p>Bună dimineața &amp; bine ai venit.</p><stage>(Intră în cameră.)</stage></sp>',
    '<sp who="#ion"><speaker>ION</speaker><p>Am venit după scrisoare.</p></sp>',
    '</div></body></text></TEI>'
  ].join("");
  const text = teiXmlToText(xml);
  assert.match(text, /ACTUL I/u);
  assert.match(text, /SPEAKER: ANA/u);
  assert.match(text, /Bună dimineața & bine ai venit\./u);
  assert.match(text, /\[\(Intră în cameră\.\)\]/u);
  assert.match(text, /SPEAKER: ION/u);
  assert.match(text, /Am venit după scrisoare\./u);
  assert.ok(text.indexOf("SPEAKER: ANA") < text.indexOf("SPEAKER: ION"));
});

test("DATA-30 TEI extraction decodes numeric entities and preserves poetry line breaks", () => {
  const xml = '<body><div><head>Poem</head><l>Și soarele &#x00ee;ncălzește.</l><l>Inima &#238;și amintește.</l></div></body>';
  const text = teiXmlToText(xml);
  assert.match(text, /Și soarele î încălzește\./u);
  assert.match(text, /Inima își amintește\./u);
  assert.match(text, /încălzește\.\nInima/u);
});

test("DATA-30 TEI extractor rejects missing body, invalid input and unresolved entities", () => {
  assert.throws(() => teiXmlToText("<TEI><text><front/></text></TEI>"), /body narrativo completo/u);
  assert.throws(() => teiXmlToText(""), /vacío/u);
  assert.throws(() => teiXmlToText("<body><p>&unknown;</p></body>"), /entidades XML sin resolver/u);
});
