import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeNeuralExternalPackage } from "../dist/index.js";
function item(id,status="weak"){
 return {id,task:"event",text:"The traveller opened the gate and entered the city.",label:"event",language:"en",variant:"en-US",
  provenance:{origin:"external-corpus",sourceId:"wikisource-work-001",workId:"work-001",release:"revision-123",,licenseId:"public-domain",rightsVerified:true,rightsEvidenceUrl:"https://example.org/rights/work-001",purpose:"training",split:"train"},
  continuity:{continuityId:"work-001",sequenceIndex:0},
  rightsManifest:{provider:"Wikisource",title:"Example public-domain story",authorOrRightsholder:"Public-domain author",
   sourceUrl:"https://example.org/work-001",release:"revision-123",retrievedAt:"2026-12-06T12:00:00Z",
   checksumSha256:"a".repeat(64),textLicenseId:"public-domain",annotationLicenseId:"CC0-1.0",
   rightsLayers:[
    {layer:"text",licenseId:"public-domain",evidenceUrl:"https://example.org/rights/work-001",
     permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false},
    {layer:"underlying-work",licenseId:"public-domain",evidenceUrl:"https://example.org/rights/work-001",
     permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false},
    {layer:"transcription",licenseId:"CC0-1.0",evidenceUrl:"https://example.org/rights/transcription-001",
     permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},attributionRequired:false}
   ],jurisdiction:"US",
   permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},
   privacyReview:{status:"approved",reviewerReference:"DATA30-PRIVACY-001",reviewedAt:"2026-12-06",evidenceUrl:"https://example.org/privacy-001"},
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


test("requires rights evidence for every applicable text and transcription layer",()=>{
 const missing=item("missing-layers");delete missing.rightsManifest.rightsLayers;
 assert.throws(()=>validateNarrativeNeuralExternalPackage([missing]),/capas/u);
 const blocked=item("blocked-layer");blocked.rightsManifest.rightsLayers[1].permissions.training=false;
 assert.throws(()=>validateNarrativeNeuralExternalPackage([blocked]),/capas/u);
});


test("requires both underlying-work and transcription evidence for Wikisource",()=>{
 const incomplete=item("missing-work-layer");
 incomplete.rightsManifest.rightsLayers=incomplete.rightsManifest.rightsLayers.filter(layer=>layer.layer!=="underlying-work");
 assert.throws(()=>validateNarrativeNeuralExternalPackage([incomplete]),/capas/u);
});

test("rejects rights layers that do not authorize commercial use",()=>{
 const nonCommercial=item("non-commercial");
 nonCommercial.rightsManifest.permissions.commercialUse=false;
 nonCommercial.rightsManifest.rightsLayers[0].permissions.commercialUse=false;
 assert.throws(()=>validateNarrativeNeuralExternalPackage([nonCommercial]),/capas|Manifiesto de derechos/u);
});


test("rejects CC-BY and other licenses outside the project's PD/CC0 training allowlist",()=>{
 const textBy=item("cc-by-text");
 textBy.rightsManifest.textLicenseId="CC-BY-4.0";
 textBy.provenance.licenseId="CC-BY-4.0";
 textBy.rightsManifest.rightsLayers[0].licenseId="CC-BY-4.0";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([textBy]),/Manifiesto de derechos/u);
 const annotationBy=item("cc-by-annotations");
 annotationBy.rightsManifest.annotationLicenseId="CC-BY-4.0";
 annotationBy.annotationProvenance.licenseId="CC-BY-4.0";
 assert.throws(()=>validateNarrativeNeuralExternalPackage([annotationBy]),/Procedencia\/licencia de las etiquetas/u);
});
