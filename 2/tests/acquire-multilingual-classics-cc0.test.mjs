import test from "node:test";
import assert from "node:assert/strict";
import { selectEligibleBooks, validateBrazilPublicDomainReview, SOURCE_REVISION, SOURCE_LICENSE } from "../scripts/acquire-multilingual-classics-cc0.mjs";

const permissions = { download:true, storage:true, processing:true, training:true, evaluation:true, commercialUse:true };
function brazilReview(path) {
  const reviewerReference = "independent-review-" + path;
  const reviewedAt = "2026-12-07";
  const layers = Object.fromEntries([
    "underlying-work", "edition", "translation", "transcription", "dataset-compilation", "annotations"
  ].map(layer => {
    const evidenceUrl = "https://example.org/brazil-rights/" + encodeURIComponent(layer);
    if (layer === "translation") return [layer, {
      status:"not-applicable", licenseId:"not-applicable", evidenceUrl,
      reason:"The admitted text is in its original language and contains no translated layer."
    }];
    return [layer, {
      status:"approved", licenseId:layer === "annotations" ? "project-owned-internal" : "public-domain",
      evidenceUrl, rightsReview:{
        status:"approved", jurisdiction:"Brazil", reviewerReference, reviewedAt,
        method:"fixture-only independent layer review", evidenceUrl
      }, permissions:{...permissions}, attributionRequired:false
    }];
  }));
  return {
    path, status:"approved", jurisdiction:"Brazil", reviewId:"BR-" + path,
    reviewerReference, reviewedAt, method:"fixture-only documented review", layers
  };
}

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
  const selected = selectEligibleBooks(
    { corpus:"multilingual-classics-markdown", books:safeBooks },
    new Set(["es-ES","es-MX","zh-Hant","pt-BR","fr-FR"]),
    [brazilReview("books/es-ES/a.md"), brazilReview("books/fr-FR/e.md")]
  );
  assert.deepEqual(selected.map(x=>x.title), ["A","E"]);
});
test("rejects non-target locales and unexpected manifest shapes", () => {
  assert.deepEqual(selectEligibleBooks({ corpus:"multilingual-classics-markdown", books:books.filter(x=>!x.path.includes("..")) }, new Set(["en-US"]), []), []);
  assert.throws(()=>selectEligibleBooks({ corpus:"multilingual-classics-markdown", books }, new Set(["fr-FR"]), [brazilReview("books/fr-FR/../escape.md")]), /manifest book path is unsafe/);
  assert.throws(()=>selectEligibleBooks({ corpus:"other", books }, new Set(["es-ES"]), []), /unexpected source manifest/);
  assert.deepEqual(selectEligibleBooks({ corpus:"multilingual-classics-markdown", books:books.filter(x=>!x.path.includes("..")) }, new Set(["es-ES"]), []), [],
    "a US public-domain declaration and repository CC0 label alone do not prove Brazilian public-domain status");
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

test("requires independent Brazil approval for all six rights layers and all training permissions", () => {
  const valid = brazilReview("books/es-ES/a.md");
  assert.equal(validateBrazilPublicDomainReview(valid, valid.path), true);
  assert.deepEqual(selectEligibleBooks({ corpus:"multilingual-classics-markdown", books:[books[0]] },
    new Set(["es-ES"]), [valid]).map(book => book.path), [books[0].path]);
  assert.throws(() => selectEligibleBooks(
    { corpus:"multilingual-classics-markdown", books:[books[0]] },
    new Set(["es-ES"]), [valid, structuredClone(valid)]
  ), /duplicate Brazil rights review path/u);

  const wrongJurisdiction = structuredClone(valid);
  wrongJurisdiction.jurisdiction = "United States";
  assert.equal(validateBrazilPublicDomainReview(wrongJurisdiction, wrongJurisdiction.path), false);

  const missingCommercialPermission = structuredClone(valid);
  missingCommercialPermission.layers["underlying-work"].permissions.commercialUse = false;
  assert.equal(validateBrazilPublicDomainReview(missingCommercialPermission, missingCommercialPermission.path), false);

  const missingEdition = structuredClone(valid);
  delete missingEdition.layers.edition;
  assert.equal(validateBrazilPublicDomainReview(missingEdition, missingEdition.path), false);

  const wrongEvidenceProtocol = structuredClone(valid);
  wrongEvidenceProtocol.layers.transcription.evidenceUrl = "http://example.org/evidence";
  assert.equal(validateBrazilPublicDomainReview(wrongEvidenceProtocol, wrongEvidenceProtocol.path), false);

  const disallowedLicense = structuredClone(valid);
  disallowedLicense.layers["underlying-work"].licenseId = "CC-BY-4.0";
  assert.equal(validateBrazilPublicDomainReview(disallowedLicense, disallowedLicense.path), false);
});
