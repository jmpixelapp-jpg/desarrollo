import test from "node:test";
import assert from "node:assert/strict";
import { selectEligibleBooks, SOURCE_REVISION, SOURCE_LICENSE } from "../scripts/acquire-multilingual-classics-cc0.mjs";

const books = [
  { path:"books/es-ES/a.md", locale:"es-ES", language:"es-ES", title:"A", author:"A", license:"Public domain in the United States", source:"Wikisource", source_url:"https://es.wikisource.org/a" },
  { path:"books/es-MX/b.md", locale:"es-MX", language:"es-MX", title:"B", author:"B", license:"Public domain in the United States", source:"Wikisource", source_url:"https://es.wikisource.org/b", text_quality:"noisy" },
  { path:"books/zh-Hant/c.md", locale:"zh-Hant", language:"zh-Hant", title:"C", author:"C", license:"Public domain in the United States", source:"OTDO", source_url:"https://example.org/c", source_note:"CC BY 4.0 transcription" },
  { path:"books/pt-BR/d.md", locale:"pt-BR", language:"pt-BR", title:"D", author:"D", license:"Public domain in the United States", source:"Wikisource", source_url:"https://pt.wikisource.org/d", sacred_text:"sole-witness" },
  { path:"books/fr-FR/e.md", locale:"fr-FR", language:"fr-FR", title:"E", author:"E", license:"Public domain in the United States", source:"Wikisource", source_url:"https://fr.wikisource.org/e" },
  { path:"books/fr-FR/../escape.md", locale:"fr-FR", language:"fr-FR", title:"F", author:"F", license:"Public domain in the United States", source:"Wikisource", source_url:"https://fr.wikisource.org/f" }
];
test("pins the reviewed source and CC0 license identity", () => {
  assert.equal(SOURCE_REVISION, "9b46e42725b2a7409d057eed93498682a3801099");
  assert.equal(SOURCE_LICENSE, "CC0-1.0");
});
test("selects only exact target locales with per-book public-domain metadata and no quality/rights exception", () => {
  const safeBooks = books.filter(x=>!x.path.includes(".."));
  const selected = selectEligibleBooks({ corpus:"multilingual-classics-markdown", books:safeBooks }, new Set(["es-ES","es-MX","zh-Hant","pt-BR","fr-FR"]));
  assert.deepEqual(selected.map(x=>x.title), ["A","E"]);
});
test("rejects non-target locales and unexpected manifest shapes", () => {
  assert.deepEqual(selectEligibleBooks({ corpus:"multilingual-classics-markdown", books:books.filter(x=>!x.path.includes("..")) }, new Set(["en-US"])), []);
  assert.throws(()=>selectEligibleBooks({ corpus:"multilingual-classics-markdown", books }, new Set(["fr-FR"])), /manifest book path is unsafe/);
  assert.throws(()=>selectEligibleBooks({ corpus:"other", books }, new Set(["es-ES"])), /unexpected source manifest/);
});

test("rejects a disclosed twentieth-century scholarly editorial layer despite repository CC0", () => {
  const swahili = {
    path:"books/sw/Mwana Kupona binti Msham/Utendi wa Mwana Kupona.md",
    locale:"sw", language:"sw", title:"Utendi wa Mwana Kupona", author:"Mwana Kupona",
    license:"Public domain in the United States", source:"africanpoems.net",
    source_url:"https://africanpoems.net/", 
    source_note:"The transmission base is a twentieth-century scholarly edition. Allen's text is an edited transcription involving orthographic normalisation and stanza division, so an editorial layer may subsist in it."
  };
  const selected=selectEligibleBooks({corpus:"multilingual-classics-markdown",books:[swahili]},new Set(["sw"]));
  assert.deepEqual(selected,[]);
});
