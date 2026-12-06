import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeNeuralExternalPackage } from "../dist/index.js";
function item(id,status="weak"){
 return {id,task:"event",text:"The traveller opened the gate and entered the city.",label:"event",language:"en",variant:"en-US",
  provenance:{origin:"external-corpus",sourceId:"wikisource-work-001",workId:"work-001",release:"revision-123",licenseId:"public-domain",rightsVerified:true,rightsEvidenceUrl:"https://example.org/rights/work-001",purpose:"training",split:"train"},
  annotationProvenance:{status,method:"area2-reviewed-annotation-v1",licenseId:"CC0-1.0",rightsVerified:true,rightsEvidenceUrl:"https://example.org/rights/annotations-001"}};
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
