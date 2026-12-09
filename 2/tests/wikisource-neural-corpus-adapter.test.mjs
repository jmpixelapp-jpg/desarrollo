import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { prepareWikisourceNeuralTrainingDocuments } from "../scripts/wikisource-neural-corpus-adapter.mjs";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const hash = text => createHash("sha256").update(text, "utf8").digest("hex");
function fixture() {
  const pages = languages.map((language, index) => ({
    baseLanguage: language, languageTag: language, sourceEdition: language,
    pageTitle: "Page " + language, title: "Work " + language, creator: "Author " + language,
    workLicense: "public-domain", workLicenseEvidenceUrl: "https://" + language + ".wikisource.org/wiki/Page",
    expectedPageId: index + 1, expectedRevisionId: index + 101,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0",
    rightsReview: {status:"approved",reviewMethod:"assistant-ai-evidence-review",reviewerReference:"assistant-ai",confidence:"high",jurisdiction:"Brazil",reviewedAt:"2026-12-08",evidenceUrl:"https://example.org/rights",evidenceReference:"Reviewed work and source edition with evidence reference longer than eighty characters.",reviewBasis:"Reviewed the exact public-domain work and jurisdiction evidence with a documented basis longer than eighty characters."}
  }));
  const rows = pages.map((page, index) => {
    const text = ("Original public-domain text " + page.baseLanguage + " ").repeat(10);
    const sourceUrl = "https://" + page.baseLanguage + ".wikisource.org/wiki/" + encodeURIComponent(page.pageTitle.replace(/ /gu, "_"));
    return {
      datasetId:"wikimedia-wikisource",datasetVersion:"seed-30",textType:"document",
      collection:"wikisource-page-html-extract",baseLanguage:page.baseLanguage,
      languageTag:page.languageTag,languageTagWasExplicit:true,sourceLanguageCode:page.baseLanguage,
      documentId:"wikimedia-wikisource-seed-30-ws-" + page.sourceEdition + "-" + page.expectedPageId + "-" + page.expectedRevisionId,sourceRecordId:"ws-" + page.baseLanguage + "-" + page.expectedPageId + "-" + page.expectedRevisionId,
      sourceUrl,title:page.title,creator:page.creator,license:page.expectedTranscriptionLicenseId,
      attributionRequired:true,
      attribution:{creator:page.creator,title:page.title,sourceUrl,license:page.expectedTranscriptionLicenseId},
      text,textSha256:hash(text),
      wikisource:{sourceEdition:page.sourceEdition,pageId:page.expectedPageId,revisionId:page.expectedRevisionId,
        workLicense:"public-domain",transcriptionLicense:page.expectedTranscriptionLicenseId,
        rightsReview:{...page.rightsReview,assurance:"assistant-ai-reviewed-not-human-or-legal-certification"},
        workLicenseEvidenceUrl:page.workLicenseEvidenceUrl,
        transcriptionLicenseEvidenceUrl:"https://creativecommons.org/licenses/by-sa/4.0/",
        reviewedSourcePin:{status:"exact-match",expectedPageId:page.expectedPageId,expectedRevisionId:page.expectedRevisionId,expectedTranscriptionLicenseId:page.expectedTranscriptionLicenseId}}
    };
  });
  const byLanguage = Object.fromEntries(languages.map(language=>[language,1]));
  const receipt = {datasetId:"wikimedia-wikisource",datasetVersion:"seed-30",
    status:"prepared-external-candidates-not-independent-rights-certification",
    pagesPrepared:30,languageCount:30,byLanguage,licenseCounts:{"cc-by-sa-4.0":30}};
  return {rows,receipt,manifest:{schemaVersion:"1.0.0",datasetId:"wikimedia-wikisource",datasetVersion:"seed-30",reviewPolicy:"assistant-ai-evidence-review",reviewAssurance:"assistant-ai-reviewed-not-human-or-legal-certification",pages},expectedLanguages:languages};
}
test("adapts exact AI-rights-reviewed Wikisource revisions as train-only data for all 30 languages",()=>{
  const result=prepareWikisourceNeuralTrainingDocuments(fixture());
  assert.equal(result.documents.length,30);
  assert.equal(result.summary.languageCount,30);
  assert.equal(result.documents.every(item=>item.split==="train" && item.sourceId==="wikimedia-wikisource"),true);
  assert.equal(result.summary.humanRightsCertification,false);
});
test("rejects text hash tampering before neural training",()=>{
  const input=fixture(); input.rows[0].text += "tampered";
  assert.throws(()=>prepareWikisourceNeuralTrainingDocuments(input),/hash incorrect/);
});
test("rejects an exact revision pin that differs from the reviewed manifest",()=>{
  const input=fixture(); input.rows[0].wikisource.revisionId += 1;
  assert.throws(()=>prepareWikisourceNeuralTrainingDocuments(input),/no conserva los pins exactos/);
});
test("rejects missing base-language coverage",()=>{
  const input=fixture(); input.manifest.pages.pop(); input.rows.pop();
  input.receipt.pagesPrepared -= 1; input.receipt.languageCount -= 1;
  delete input.receipt.byLanguage.ta;
  assert.throws(()=>prepareWikisourceNeuralTrainingDocuments(input),/todos los idiomas base/);
});
test("rejects a CC BY-SA record with missing attribution",()=>{
  const input=fixture(); input.rows[0].attribution = null;
  assert.throws(()=>prepareWikisourceNeuralTrainingDocuments(input),/atribución\/share-alike/);
});
test("rejects any non-train partition or non-approved transcription license",()=>{
  const input=fixture();
  input.manifest.pages[0].expectedTranscriptionLicenseId = "cc-by-nc-4.0";
  input.rows[0].license = "cc-by-nc-4.0";
  input.rows[0].wikisource.transcriptionLicense = "cc-by-nc-4.0";
  input.rows[0].wikisource.reviewedSourcePin.expectedTranscriptionLicenseId = "cc-by-nc-4.0";
  assert.throws(()=>prepareWikisourceNeuralTrainingDocuments(input),/licencia de transcripción/);
});
