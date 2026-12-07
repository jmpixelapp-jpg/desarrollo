import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeNeuralExternalPackage, validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";
function requireAttribution(value, layerIndex, attributionText) {
 value.rightsManifest.attributionRequired=true;
 value.rightsManifest.attributionText=attributionText;
 value.rightsManifest.rightsLayers[layerIndex].attributionRequired=true;
 value.rightsManifest.rightsLayers[layerIndex].attributionText=attributionText;
}
function item(id,status="weak"){
 return {id,task:"event",text:"The traveller opened the gate and entered the city.",label:"event",language:"en",variant:"en-US",
  provenance:{origin:"external-corpus",sourceId:"wikisource-work-001",workId:"work-001",release:"revision-123",licenseId:"public-domain",rightsVerified:true,rightsEvidenceUrl:"https://example.org/rights/work-001",purpose:"training",split:"train"},
  continuity:{continuityId:"work-001",sequenceIndex:0},
  rightsManifest:{provider:"Wikisource",title:"Example public-domain story",authorOrRightsholder:"Public-domain author",
   sourceUrl:"https://example.org/work-001",release:"revision-123",retrievedAt:"2026-12-06T12:00:00Z",
   checksumSha256:"a".repeat(64),textLicenseId:"public-domain",annotationLicenseId:"CC0-1.0",jurisdiction:"Brazil and US",
   rightsLayers:[
    {layer:"text",licenseId:"public-domain",evidenceUrl:"https://example.org/rights/work-001",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-text",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "Brazil and US", evidenceUrl: "https://example.org/rights/work-001"
        },permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false},
    {layer:"underlying-work",licenseId:"public-domain",evidenceUrl:"https://example.org/rights/work-001",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-underlying-work",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "Brazil and US", evidenceUrl: "https://example.org/rights/work-001"
        },permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false},
    {layer:"transcription",licenseId:"CC0-1.0",evidenceUrl:"https://example.org/rights/transcription-001",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-transcription",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "Brazil and US", evidenceUrl: "https://example.org/rights/transcription-001"
        },permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false},
    {layer:"annotation",licenseId:"CC0-1.0",evidenceUrl:"https://example.org/rights/annotations-001",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-annotation",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "Brazil and US", evidenceUrl: "https://example.org/rights/annotations-001"
        },permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false}
   ],
   permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:true},
   privacyReview:{status:"approved",reviewerReference:"DATA30-PRIVACY-001",reviewedAt:"2026-12-06",evidenceUrl:"https://example.org/privacy-001",method:"reviewed-fictional-source-no-personal-data-v1"},
   retention:"private-90-days",accessControl:"restricted-area2-artifact",attributionRequired:false},
  variantReview:{status:"approved",reviewerReference:"DATA30-VARIANT-001",reviewedAt:"2026-12-06",method:"human-reviewed-language-tag-v1",evidenceUrl:"https://example.org/variant-001"},
  annotationProvenance:{status,method:"area2-reviewed-annotation-v1",licenseId:"CC0-1.0",rightsVerified:true,
   rightsEvidenceUrl:"https://example.org/rights/annotations-001",reviewerReference:"DATA30-LABEL-001",reviewedAt:"2026-12-06"}};
}
test("accepts separately licensed external text and annotations",()=>{
 const values=validateNarrativeNeuralExternalPackage([item("e1"),item("e2","source-annotation")]);
 assert.equal(values.length,2);assert.equal(values[0].provenance.origin,"external-corpus");
 assert.equal(values[1].annotationProvenance.status,"source-annotation");
});
test("keeps the first training cycle PD/CC0-only and blocks NC/ND and excluded sources",()=>{
 const ccBy=item("cc-by");
 ccBy.provenance.licenseId="CC-BY-4.0";
 ccBy.rightsManifest.textLicenseId="CC-BY-4.0";
 ccBy.rightsManifest.rightsLayers[0].licenseId="CC-BY-4.0";
 requireAttribution(ccBy,0,"Author, title, source URL, CC BY 4.0");
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([ccBy]),/Corpus externo bloqueado/u);
 const masc=item("masc-because");
 masc.provenance.licenseId="CC-BY-3.0-US";
 masc.rightsManifest.textLicenseId="CC-BY-3.0-US";
 masc.rightsManifest.rightsLayers[0].licenseId="CC-BY-3.0-US";
 requireAttribution(masc,0,"Author, title, source URL, CC BY 3.0 US");
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([masc]),/Corpus externo bloqueado/u);
 const mit=item("mit-annotations");
 mit.rightsManifest.annotationLicenseId="MIT";
 mit.annotationProvenance.licenseId="MIT";
 mit.rightsManifest.rightsLayers[3].licenseId="MIT";
 requireAttribution(mit,3,"Copyright holder and MIT permission notice");
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([mit]),/Corpus externo bloqueado/u);
 const nonCommercial=item("cc-by-nc");
 nonCommercial.provenance.licenseId="CC-BY-NC-4.0";
 nonCommercial.rightsManifest.textLicenseId="CC-BY-NC-4.0";
 nonCommercial.rightsManifest.rightsLayers[0].licenseId="CC-BY-NC-4.0";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([nonCommercial]),/Corpus externo bloqueado/u);
 const noDerivatives=item("cc-by-nd");
 noDerivatives.provenance.licenseId="CC-BY-ND-4.0";
 noDerivatives.rightsManifest.textLicenseId="CC-BY-ND-4.0";
 noDerivatives.rightsManifest.rightsLayers[0].licenseId="CC-BY-ND-4.0";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([noDerivatives]),/Corpus externo bloqueado/u);
 for (const [id,provider] of [["mozilla","Mozilla Common Voice"],["litbank","LitBank"],["storyspark","StorySparkQA"]]) {
  const excluded=item(id);excluded.provenance.sourceId=id;excluded.rightsManifest.provider=provider;
  assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([excluded]),/fuente.*excluida|Common Voice\/Mozilla.*excluidos/u);
 }
});
test("rejects text without verified rights and evidence",()=>{
 const bad=item("bad");bad.provenance.rightsVerified=false;
 assert.throws(()=>validateNarrativeNeuralExternalPackage([bad]),/Derechos\/procedencia/u);
});
test("rejects annotations without their own license evidence",()=>{
 const bad=item("bad");bad.annotationProvenance.licenseId="unknown";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([bad]),/etiquetas externas/u);
});
test("rejects duplicate IDs",()=>{
 assert.throws(()=>validateNarrativeNeuralExternalPackage([item("same"),item("same")]),/duplicado/u);
});

test("requires per-work source, privacy, commercial-use and variant attestations",()=>{
 const bad=item("bad");delete bad.rightsManifest.privacyReview;
 assert.throws(()=>validateNarrativeNeuralExternalPackage([bad]),/Manifiesto de derechos/u);
 const badVariant=item("bad-variant");delete badVariant.variantReview;
 assert.throws(()=>validateNarrativeNeuralExternalPackage([badVariant]),/Revisión de variante/u);
});

test("rejects invalid task names, empty content and mismatched split-purpose metadata",()=>{
 const invalidTask=item("invalid-task");invalidTask.task="sentiment";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([invalidTask]),/tarea o partición\/purpose inválidos/u);
 const emptyText=item("empty-text");emptyText.text="  ";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([emptyText]),/tarea o partición\/purpose inválidos/u);
 const splitMismatch=item("split-mismatch");splitMismatch.provenance.split="test";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([splitMismatch]),/tarea o partición\/purpose inválidos/u);
 const purposeMismatch=item("purpose-mismatch");purposeMismatch.provenance.purpose="evaluation";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([purposeMismatch]),/tarea o partición\/purpose inválidos/u);
 const jurisdictionMismatch=item("jurisdiction-mismatch");jurisdictionMismatch.provenance.jurisdiction="BR";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([jurisdictionMismatch]),/Manifiesto de derechos/u);
});


test("strict training admission enforces PD/CC0 rights for every layer and ordered continuity",()=>{
 const valid=item("strict-valid");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([valid]).length,1);
 const missingLayers=item("strict-no-layers");delete missingLayers.rightsManifest.rightsLayers;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([missingLayers]),/paquete estricto requiere licencia autorizada|derechos por capa/u);
 const ccBy=item("strict-cc-by");
 ccBy.provenance.licenseId="CC-BY-4.0";
 ccBy.rightsManifest.textLicenseId="CC-BY-4.0";
 ccBy.rightsManifest.rightsLayers[0].licenseId="CC-BY-4.0";
 requireAttribution(ccBy,0,"Author, title, source URL, CC BY 4.0");
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([ccBy]),/Corpus externo bloqueado/u);
 const noContinuity=item("strict-no-continuity");delete noContinuity.continuity;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([noContinuity]),/continuidad narrativa/u);
 const outsideBrazil=item("strict-outside-brazil");outsideBrazil.rightsManifest.jurisdiction="US";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([outsideBrazil]),/Derechos por capa/u);
 const noTranscription=item("strict-no-transcription");
 noTranscription.rightsManifest.rightsLayers=noTranscription.rightsManifest.rightsLayers.filter(layer=>layer.layer!=="transcription");
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([noTranscription]),/Derechos por capa/u);
});


test("requires stable source offsets when distinct evidence spans share a chapter index",()=>{
 const first=item("ordered-first");
 const second=item("ordered-second");
 second.text="The traveller remembered the key before entering the city.";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([first,second]),/offsets de origen únicos/u);
 first.continuity.sequenceOffset=12;
 second.continuity.sequenceOffset=58;
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([first,second]).length,2);
});


test("preserves repeated identical quotations when each occurrence has its own source offset",()=>{
 const first=item("repeat-first");
 const second=item("repeat-second");
 first.continuity.sequenceOffset=14;
 second.continuity.sequenceOffset=92;
 assert.equal(first.text,second.text);
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([first,second]).length,2);
});

test("rejects a PD/CC0 layer without its own independent rights review", () => {
  const invalid = item("unreviewed-layer");
  invalid.rightsManifest.rightsLayers[1].rightsReview = undefined;
  assert.throws(() => validateNarrativeNeuralRightsReviewedExternalPackage([invalid]),
    /Derechos por capa incompletos o incompatibles/u);
});

test("keeps LitBank and StorySparkQA quarantined under compact and spaced provider names",()=>{
  for(const provider of ["LitBank","lit-bank","StorySparkQA","Story Spark QA"]){
    const candidate=item("quarantined-"+provider);
    candidate.rightsManifest.provider=provider;
    assert.throws(()=>validateNarrativeNeuralExternalPackage([candidate]),/no está admitido|bloqueado|cuarentena/u);
  }
});


test("rejects impossible calendar dates in privacy, variant and annotation reviews", () => {
  const privacy = item("invalid-privacy-date");
  privacy.rightsManifest.privacyReview.reviewedAt = "2026-02-30";
  assert.throws(() => validateNarrativeNeuralExternalPackage([privacy]), /Manifiesto de derechos/u);
  const variant = item("invalid-variant-date");
  variant.variantReview.reviewedAt = "2026-13-01";
  assert.throws(() => validateNarrativeNeuralExternalPackage([variant]), /Revisión de variante/u);
  const annotation = item("invalid-annotation-date");
  annotation.annotationProvenance.reviewedAt = "2026-04-31";
  assert.throws(() => validateNarrativeNeuralExternalPackage([annotation]), /etiquetas externas/u);
  const validLeapDay = item("valid-leap-day");
  validLeapDay.rightsManifest.privacyReview.reviewedAt = "2024-02-29";
  assert.equal(validateNarrativeNeuralExternalPackage([validLeapDay]).length, 1);
});
