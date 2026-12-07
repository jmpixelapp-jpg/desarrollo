import test from "node:test";
import assert from "node:assert/strict";
import { prepareNarrativeNeuralWeakExternalPackage } from "../dist/index.js";
import { trainNarrativeSequenceFromExternalPackage } from "../scripts/train-narrative-neural-sequence-from-external-package.mjs";

const policyUrl="https://github.com/jmpixelapp-jpg/desarrollo/blob/main/PROJECT_PERMISSIONS.md";
const layer=(name,licenseId="CC0-1.0")=>({
  layer:name,licenseId,evidenceUrl:"https://example.org/rights/"+name,
  rightsReview:{
    status:"approved",reviewerReference:"fixture-rights-reviewer",reviewedAt:"2026-12-07",
    method:"fixture independent source-layer rights review",jurisdiction:"Brazil",
    evidenceUrl:"https://example.org/reviews/"+name
  },
  permissions:{
    download:true,storage:true,processing:true,training:true,evaluation:true,
    commercialUse:true,redistribution:false
  },
  attributionRequired:false
});
function fragment(index,split="train"){
  const workId=split+"-work-"+Math.floor(index/2);
  return {
    id:"fragment-"+split+"-"+index,
    text:index%2===0
      ?"Yesterday, Mara remembered the promise because the storm began. She said, \"I will return tomorrow.\" However, she left."
      :"The quiet room contained a chair, a window, and a table.",
    genre:"literary narrative",language:"en",variant:"en",
    provenance:{
      origin:"external-corpus",sourceId:"approved-pd-cc0-corpus",workId,
      release:"release-1",licenseId:"CC0-1.0",rightsVerified:true,
      rightsEvidenceUrl:"https://example.org/rights/source",jurisdiction:"Brazil",
      split,purpose:split==="train"?"training":split==="calibration"?"calibration":"evaluation"
    },
    continuity:{continuityId:workId,sequenceIndex:index%2,sequenceOffset:index*100},
    rightsManifest:{
      provider:"approved-pd-cc0-corpus",title:"Public-domain literary work",
      authorOrRightsholder:"Public-domain author",sourceUrl:"https://example.org/source/work",
      release:"release-1",retrievedAt:"2026-12-07T00:00:00Z",checksumSha256:"a".repeat(64),
      textLicenseId:"CC0-1.0",jurisdiction:"Brazil",
      permissions:{
        download:true,storage:true,processing:true,training:true,evaluation:true,
        commercialUse:true,redistribution:false
      },
      privacyReview:{
        status:"approved",reviewerReference:"fixture-privacy-reviewer",reviewedAt:"2026-12-07",
        evidenceUrl:"https://example.org/privacy",method:"fixture privacy review"
      },
      retention:"private project workspace",accessControl:"restricted project team",
      attributionRequired:false,
      rightsLayers:[layer("text"),layer("underlying-work"),layer("transcription")]
    }
  };
}

test("creates eight project-owned weak labels from each licensed external fragment",()=>{
  const result=prepareNarrativeNeuralWeakExternalPackage(
    [0,1,2,3,4,5].map(index=>fragment(index,index<2?"train":index<4?"calibration":"test")),
    "2026-12-07"
  );
  assert.equal(result.examples.length,48);
  assert.deepEqual(Object.values(result.report.examplesByTask),[6,6,6,6,6,6,6,6]);
  assert.equal(result.report.labelDistributionByTask.dialogue.signalPresent,3);
  assert.equal(result.report.labelDistributionByTask.dialogue.signalAbsent,3);
  assert.equal(result.report.labelQuality,"weak-not-human-gold");
  assert.equal(result.report.sourceTextPersistedByThisFunction,false);
  assert.ok(result.examples.every(example=>example.annotationProvenance.status==="weak"));
  assert.ok(result.examples.every(example=>example.annotationProvenance.licenseId==="project-owned-internal"));
  assert.ok(result.examples.every(example=>example.rightsManifest.rightsLayers.some(layer=>layer.layer==="annotation")));
  assert.ok(result.examples.every(example=>example.continuity.continuityId===example.provenance.workId));
});

test("prepares weak annotations from CC0 and separately reviewed commercial licenses",()=>{
  const splitFragments=(first)=>[
    first,fragment(1,"train"),fragment(2,"calibration"),fragment(3,"calibration"),
    fragment(4,"test"),fragment(5,"test")
  ];
  const cc0=prepareNarrativeNeuralWeakExternalPackage(
    splitFragments(fragment(0,"train")),"2026-12-07"
  );
  assert.equal(cc0.examples.length,48);
  assert.ok(cc0.examples.every(example=>example.rightsManifest.textLicenseId==="CC0-1.0"));

  const ccBy=fragment(0,"train");
  ccBy.provenance.licenseId="CC-BY-4.0";
  ccBy.rightsManifest.textLicenseId="CC-BY-4.0";
  ccBy.rightsManifest.rightsLayers[0].licenseId="CC-BY-4.0";
  ccBy.rightsManifest.attributionRequired=true;
  ccBy.rightsManifest.attributionText="Author, title, source URL, CC BY 4.0";
  ccBy.rightsManifest.rightsLayers[0].attributionRequired=true;
  ccBy.rightsManifest.rightsLayers[0].attributionText="Author, title, source URL, CC BY 4.0";
  const attributed=prepareNarrativeNeuralWeakExternalPackage(
    splitFragments(ccBy),"2026-12-07"
  );
  assert.equal(attributed.examples.length,48);
  const attributedExamples=attributed.examples.filter(example=>example.id.startsWith("fragment-train-0:"));
  assert.equal(attributedExamples.length,8);
  assert.ok(attributedExamples.every(example=>example.rightsManifest.textLicenseId==="CC-BY-4.0"));
  assert.ok(attributed.examples.filter(example=>!example.id.startsWith("fragment-train-0:"))
    .every(example=>example.rightsManifest.textLicenseId==="CC0-1.0"));

  for (const [licenseId,permission] of [
    ["CC-BY-NC-4.0","commercialUse"],
    ["CC-BY-ND-4.0","training"]
  ]) {
    const restricted=fragment(0,"train");
    restricted.provenance.licenseId=licenseId;
    restricted.rightsManifest.textLicenseId=licenseId;
    restricted.rightsManifest.rightsLayers[0].licenseId=licenseId;
    restricted.rightsManifest.rightsLayers[0].permissions[permission]=false;
    assert.throws(()=>prepareNarrativeNeuralWeakExternalPackage(
      splitFragments(restricted),"2026-12-07"
    ),/Derechos por capa/u);
  }
});test("does not relabel weak heuristics as human-gold or accept source-supplied annotation layers",()=>{
  const invalid=fragment(0);
  invalid.rightsManifest.rightsLayers.push(layer("annotation"));
  assert.throws(()=>prepareNarrativeNeuralWeakExternalPackage(
    [invalid,fragment(1,"train"),fragment(2,"calibration"),fragment(3,"calibration"),
      fragment(4,"test"),fragment(5,"test")],"2026-12-07"
  ),/Fragmento externo/u);
});

test("rejects weak packages without two training classes for every task",()=>{
  const positive=fragment(0).text;
  const allPositiveSecondTrain={...fragment(1),text:positive};
  assert.throws(()=>prepareNarrativeNeuralWeakExternalPackage([
    fragment(0,"train"),allPositiveSecondTrain,
    fragment(2,"calibration"),fragment(3,"calibration"),
    fragment(4,"test"),fragment(5,"test")
  ],"2026-12-07"),/dos clases en train/u);
});

test("trains and evaluates all eight heads from a real-package-shaped PD/CC0 weak-label intake",()=>{
  const prepared=prepareNarrativeNeuralWeakExternalPackage(
    [0,1,2,3,4,5].map(index=>fragment(index,index<2?"train":index<4?"calibration":"test")),
    "2026-12-07"
  );
  const trained=trainNarrativeSequenceFromExternalPackage(prepared.examples,{
    tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:7302
  });
  assert.deepEqual(trained.report.examples,{total:48,train:16,calibration:16,test:16});
  assert.equal(trained.report.labelQuality,"external-weak-or-source-annotation-not-project-gold");
  assert.equal(trained.report.productionEligible,false);
  assert.equal(trained.model.exportArtifact().training.provenanceCounts["external-corpus"],16);
  assert.equal(trained.report.calibration.examples,16);
  assert.equal(trained.report.evaluation.examples,16);
});
