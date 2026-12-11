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
  provenance:{origin:"external-corpus",sourceId:"approved-narrative-source-001",workId:"work-001",release:"revision-123",licenseId:"public-domain",rightsVerified:true,rightsEvidenceUrl:"https://example.org/rights/work-001",purpose:"training",split:"train"},
  continuity:{continuityId:"work-001",sequenceIndex:0},
  rightsManifest:{provider:"Approved narrative source",title:"Example public-domain story",authorOrRightsholder:"Public-domain author",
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
test("admits separately reviewed commercial licenses and blocks incompatible permissions and excluded sources",()=>{
 const ccBy=item("cc-by");
 ccBy.provenance.licenseId="CC-BY-4.0";
 ccBy.rightsManifest.textLicenseId="CC-BY-4.0";
 ccBy.rightsManifest.rightsLayers[0].licenseId="CC-BY-4.0";
 requireAttribution(ccBy,0,"Author, title, source URL, CC BY 4.0");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([ccBy]).length,1);
 const masc=item("masc-because");
 masc.provenance.licenseId="CC-BY-3.0-US";
 masc.rightsManifest.textLicenseId="CC-BY-3.0-US";
 masc.rightsManifest.rightsLayers[0].licenseId="CC-BY-3.0-US";
 requireAttribution(masc,0,"Author, title, source URL, CC BY 3.0 US");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([masc]).length,1);
 const mit=item("mit-annotations");
 mit.rightsManifest.annotationLicenseId="MIT";
 mit.annotationProvenance.licenseId="MIT";
 mit.rightsManifest.rightsLayers[3].licenseId="MIT";
 requireAttribution(mit,3,"Copyright holder and MIT permission notice");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([mit]).length,1);
 const nonCommercial=item("cc-by-nc");
 nonCommercial.provenance.licenseId="CC-BY-NC-4.0";
 nonCommercial.rightsManifest.textLicenseId="CC-BY-NC-4.0";
 nonCommercial.rightsManifest.rightsLayers[0].licenseId="CC-BY-NC-4.0";
 nonCommercial.rightsManifest.rightsLayers[0].permissions.commercialUse=false;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([nonCommercial]),/Corpus externo bloqueado|Derechos por capa/u);
 const noDerivatives=item("cc-by-nd");
 noDerivatives.provenance.licenseId="CC-BY-ND-4.0";
 noDerivatives.rightsManifest.textLicenseId="CC-BY-ND-4.0";
 noDerivatives.rightsManifest.rightsLayers[0].licenseId="CC-BY-ND-4.0";
 noDerivatives.rightsManifest.rightsLayers[0].permissions.training=false;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([noDerivatives]),/Corpus externo bloqueado|Derechos por capa/u);
 for (const licenseId of ["CC-BY-NC-4.0","CC-BY-NC-SA-4.0","CC-BY-ND-4.0","CC-BY-NC-ND-4.0"]) {
  const restricted=item("explicitly-restricted-"+licenseId);
  restricted.provenance.licenseId=licenseId;
  restricted.rightsManifest.textLicenseId=licenseId;
  restricted.rightsManifest.rightsLayers[0].licenseId=licenseId;
  restricted.rightsManifest.rightsLayers[0].permissions.commercialUse=true;
  restricted.rightsManifest.rightsLayers[0].permissions.training=true;
  requireAttribution(restricted,0,"Attribution metadata for "+licenseId);
  assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([restricted]),/Corpus externo bloqueado/u);
 }
 const litbank=item("litbank");litbank.provenance.sourceId="litbank";litbank.rightsManifest.provider="LitBank";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([litbank]),/Corpus externo bloqueado/u);
 for (const [id,provider] of [["mozilla","Mozilla Common Voice"],["storyspark","StorySparkQA"]]) {
  const excluded=item(id);excluded.provenance.sourceId=id;excluded.rightsManifest.provider=provider;
  assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([excluded]),/fuente.*excluida|Common Voice\/Mozilla.*excluidos/u);
 }
});
test("admits Wikisource CC BY-SA transcription only with exact page metadata, attribution and share-alike preservation",()=>{
 const wiki=item("wikisource-share-alike");
 wiki.provenance.sourceId="wikimedia-wikisource";
 wiki.rightsManifest.provider="Wikisource";
 wiki.provenance.licenseId="CC-BY-SA-4.0";
 wiki.rightsManifest.textLicenseId="CC-BY-SA-4.0";
 wiki.rightsManifest.rightsLayers[0].licenseId="CC-BY-SA-4.0";
 wiki.rightsManifest.rightsLayers[2].licenseId="CC-BY-SA-4.0";
 requireAttribution(wiki,0,"Author, title, source URL, CC BY-SA 4.0");
 requireAttribution(wiki,2,"Author, title, source URL, CC BY-SA 4.0");
 wiki.rightsManifest.rightsLayers[0].shareAlikeRequired=true;
 wiki.rightsManifest.rightsLayers[2].shareAlikeRequired=true;
 for (const index of [0,2]) {
  const layer=wiki.rightsManifest.rightsLayers[index];
  layer.platformVerification={
   status:"exact-match",
   method:"mediawiki-rest-page-license-metadata",
   pageId:12345,
   revisionId:67890,
   licenseId:"CC-BY-SA-4.0",
   evidenceUrl:"https://en.wikisource.org/w/api.php?action=query&prop=pageprops"
  };
 }
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([wiki]).length,1);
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


test("strict training admission enforces independently reviewed rights for every layer and ordered continuity",()=>{
 const valid=item("strict-valid");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([valid]).length,1);
 const missingLayers=item("strict-no-layers");delete missingLayers.rightsManifest.rightsLayers;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([missingLayers]),/paquete estricto requiere licencia autorizada|derechos por capa/u);
 const ccBy=item("strict-cc-by");
 ccBy.provenance.licenseId="CC-BY-4.0";
 ccBy.rightsManifest.textLicenseId="CC-BY-4.0";
 ccBy.rightsManifest.rightsLayers[0].licenseId="CC-BY-4.0";
 requireAttribution(ccBy,0,"Author, title, source URL, CC BY 4.0");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([ccBy]).length,1);
 const noContinuity=item("strict-no-continuity");delete noContinuity.continuity;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([noContinuity]),/continuidad narrativa/u);
 const outsideBrazil=item("strict-outside-brazil");
 outsideBrazil.rightsManifest.jurisdiction="US";
 outsideBrazil.provenance.jurisdiction="US";
 for(const layer of outsideBrazil.rightsManifest.rightsLayers) layer.rightsReview.jurisdiction="US";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([outsideBrazil]),/Corpus externo bloqueado|Derechos por capa/u);
 const pdUnderlyingOutsideBrazil=item("strict-pd-underlying-outside-brazil");
 pdUnderlyingOutsideBrazil.provenance.licenseId="CC0-1.0";
 pdUnderlyingOutsideBrazil.rightsManifest.textLicenseId="CC0-1.0";
 pdUnderlyingOutsideBrazil.rightsManifest.rightsLayers[0].licenseId="CC0-1.0";
 pdUnderlyingOutsideBrazil.rightsManifest.jurisdiction="US";
 pdUnderlyingOutsideBrazil.provenance.jurisdiction="US";
 for(const layer of pdUnderlyingOutsideBrazil.rightsManifest.rightsLayers) layer.rightsReview.jurisdiction="US";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([pdUnderlyingOutsideBrazil]),/Corpus externo bloqueado|Derechos por capa/u);
 const publicDomainMark=item("strict-public-domain-mark");
 publicDomainMark.provenance.licenseId="CC0-1.0";
 publicDomainMark.rightsManifest.textLicenseId="CC0-1.0";
 publicDomainMark.rightsManifest.rightsLayers[0].licenseId="CC0-1.0";
 publicDomainMark.rightsManifest.rightsLayers[1].licenseId="Public Domain Mark 1.0";
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([publicDomainMark]).length,1);
 const noTranscription=item("strict-no-transcription");
 noTranscription.rightsManifest.rightsLayers=noTranscription.rightsManifest.rightsLayers.filter(layer=>layer.layer!=="transcription");
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([noTranscription]),/Corpus externo bloqueado|Derechos por capa/u);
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

test("rejects a rights layer without its own independent review", () => {
  const invalid = item("unreviewed-layer");
  invalid.rightsManifest.rightsLayers[1].rightsReview = undefined;
  assert.throws(() => validateNarrativeNeuralRightsReviewedExternalPackage([invalid]),
    /Derechos por capa incompletos o incompatibles/u);
});

test("admits reviewed LitBank source and keeps StorySparkQA provider aliases excluded",()=>{
  const litbank=item("litbank-source");
  litbank.provenance.sourceId="litbank";
  litbank.rightsManifest.provider="LitBank";
  assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([litbank]),/Corpus externo bloqueado/u);
  for(const provider of ["StorySparkQA","Story Spark QA"]){
    const candidate=item("excluded-"+provider);
    candidate.provenance.sourceId="storysparkqa";
    candidate.rightsManifest.provider=provider;
    assert.throws(()=>validateNarrativeNeuralExternalPackage([candidate]),/no está admitido|bloqueado|cuarentena/u);
  }
});


test("accepts page-specific CC BY-SA 3.0 verification alongside a different wiki default", () => {
 const value = item("wikisource-page-license-3");
 value.provenance.licenseId = "CC-BY-SA-3.0";
 value.rightsManifest.textLicenseId = "CC-BY-SA-3.0";
 const evidence = {
  status: "exact-match",
  method: "page-specific-dc-rights-manually-reviewed",
  pageId: 1420,
  revisionId: 3699527,
  licenseId: "CC-BY-SA-3.0",
  evidenceUrl: "https://example.org/wiki/I_promessi_sposi_(1840)",
  siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
  siteDefaultLicenseUrl: "https://example.org/licenses/by-sa/4.0"
 };
 for (const index of [0, 2]) {
  const layer = value.rightsManifest.rightsLayers[index];
  layer.licenseId = "CC-BY-SA-3.0";
  layer.evidenceUrl = evidence.evidenceUrl;
  layer.rightsReview = undefined;
  layer.platformVerification = structuredClone(evidence);
  layer.shareAlikeRequired = true;
 }
 requireAttribution(value, 0, "Alessandro Manzoni, I promessi sposi, source URL, CC BY-SA 3.0");
 requireAttribution(value, 2, "Alessandro Manzoni, I promessi sposi, source URL, CC BY-SA 3.0");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([value]).length, 1);
});

test("requires explicit share-alike tracking for CC BY-SA text layers",()=>{
 const admitted=item("strict-cc-by-sa");
 admitted.provenance.licenseId="CC-BY-SA-4.0";
 admitted.rightsManifest.textLicenseId="CC-BY-SA-4.0";
 admitted.rightsManifest.rightsLayers[0].licenseId="CC-BY-SA-4.0";
 admitted.rightsManifest.rightsLayers[0].shareAlikeRequired=true;
 requireAttribution(admitted,0,"Author, title, source URL, CC BY-SA 4.0");
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([admitted]).length,1);
 const missing={...admitted,id:"strict-cc-by-sa-missing"};
 missing.rightsManifest={...admitted.rightsManifest,rightsLayers:admitted.rightsManifest.rightsLayers.map(layer=>({...layer}))};
 delete missing.rightsManifest.rightsLayers[0].shareAlikeRequired;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([missing]),/Derechos por capa incompletos/u);
});


test("keeps identical chapter offsets independent across parallel language and variant tracks",()=>{
 const english=item("parallel-en");
 const spanish=item("parallel-es");
 spanish.language="es";
 spanish.variant="es";
 spanish.text="La viajera abrió la puerta y entró en la ciudad.";
 english.continuity.sequenceOffset=0;
 spanish.continuity.sequenceOffset=0;
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([english,spanish]).length,2);
});

test("allows task-specific evidence windows to reuse a source offset while validating collisions within each task",()=>{
 const character=item("same-position-character");
 character.task="character";
 character.text="The traveller entered the city."; 
 character.continuity.sequenceOffset=3726;
 const memory=item("same-position-memory");
 memory.task="memory";
 memory.text="Years earlier, the traveller had lived by the sea."; 
 memory.continuity.sequenceOffset=3726;
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([character,memory]).length,2);
 const conflicting=item("same-position-character-conflict");
 conflicting.task="character";
 conflicting.text="A different witness entered the theatre before dawn.";
 conflicting.continuity.sequenceOffset=3726;
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([character,conflicting]),/comparten un offset sin relación de prefijo/u);
});

test("accepts nested overlapping spans at the same exact source offset but rejects unrelated spans",()=>{
 const shorter=item("same-offset-short");
 const longer=item("same-offset-long");
 shorter.continuity.sequenceOffset=0;
 longer.continuity.sequenceOffset=0;
 longer.text=shorter.text+" The traveller then crossed the bridge.";
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([shorter,longer]).length,2);
 const unrelated=item("same-offset-unrelated");
 unrelated.continuity.sequenceOffset=0;
 unrelated.text="A different witness entered the theatre before dawn.";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([shorter,unrelated]),/comparten un offset sin relación de prefijo/u);
});


test("treats sequence offsets as document-local while still rejecting collisions inside one source document",()=>{
 const first=item("document-a-first");
 first.provenance.sourceRecordId="wikisource-page-a";
 first.continuity.sequenceOffset=3726;
 const second=item("document-b-second");
 second.provenance.sourceRecordId="wikisource-page-b";
 second.continuity.sequenceOffset=3726;
 second.text="A different evidence window from a separate source page in the same chapter.";
 assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage([first,second]).length,2);
 const collision=item("document-a-collision");
 collision.provenance.sourceRecordId="wikisource-page-a";
 collision.continuity.sequenceOffset=3726;
 collision.text="An unrelated window cannot reuse this exact offset in the same source page.";
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage([first,collision]),/comparten un offset sin relación de prefijo/u);
});
