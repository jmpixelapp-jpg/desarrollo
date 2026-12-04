import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { auditOrthographyReviews, buildOrthographyReviewKit } from "../scripts/orthography-review-intake.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sha = value => createHash("sha256").update(value, "utf8").digest("hex");
const HASH = /^[a-f0-9]{64}$/u;
const jsonl = rows => rows.map(row => JSON.stringify(row)).join("\n") + "\n";
const TYPES = ["base-script","distinctive-letter-sequence","combining-or-composition-sample","punctuation-sample","digit-sample","mixed-script-sample"];
function makePackage(baseLanguage) {
  const samples = TYPES.map((sampleType, index) => {
    const text = ["water","naïve","é / e\u0301","“Quiet.”","0123456789","Latin · 123"][index];
    const codePoints = Array.from(text, char => "U+" + char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
    return {schemaVersion:"1.0.0",sampleId:baseLanguage+"-sample-"+(index+1),languageTag:baseLanguage,variantTag:baseLanguage,sampleType,text,codePoints,codePointCount:codePoints.length,noteEs:"Muestra original de prueba pendiente de revisión.",authorship:"project-original-ai-assisted-draft",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review"};
  });
  const content = jsonl(samples), resourceId = "own-"+baseLanguage+"-orthography";
  const resource = {resourceId,family:"orthography-unicode",relativePath:resourceId+".jsonl",format:"jsonl",byteLength:Buffer.byteLength(content,"utf8"),sha256:sha(content),languageTag:baseLanguage,variantTags:[baseLanguage],observedScripts:[baseLanguage==="zh"?"Hani":"Latn"],direction:"ltr",origin:"project-authored",rightsHolderReference:"project",rightsGrantReference:"owner-instruction:test-fixture",creatorReference:"project-test-fixture",sourceReference:"project-original:test-fixture",createdAt:"2026-12-01T00:00:00.000Z",privacyStatus:"non-personal",review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:human-review"}};
  const manifest = {schemaVersion:"1.0.0",packageId:"own-"+baseLanguage+"-linguistic-data",packageVersion:"0.0.1",baseLanguage,displayName:baseLanguage,targetVariantTags:[baseLanguage],createdAt:"2026-12-01T00:00:00.000Z",ownerReference:"project",resources:[resource]};
  return {baseLanguage,manifest,resources:[{resourceId,family:"orthography-unicode",sha256:resource.sha256,content}]};
}
function review(item, reviewerReference, decision="accept", extra={}) {
  return {recordType:"review",schemaVersion:"1.0.0",reviewItemId:item.reviewItemId,baseLanguage:item.baseLanguage,variantTag:item.variantTag,resourceId:item.resourceId,resourceSha256:item.resourceSha256,sourceSampleSha256:item.sourceSampleSha256,reviewerReference,competenceEvidenceReference:"competence:"+reviewerReference,reviewedAt:"2026-12-02T18:00:00.000Z",independenceDeclaration:true,decision,...(decision==="revise"?{suggestedText:"Corrected original sample.",reason:"La muestra requiere corrección documentada."}:decision==="reject"?{reason:"La muestra no representa el fenómeno declarado."}:{}),reviewEvidenceReference:"evidence:"+reviewerReference+":"+item.reviewItemId,...extra};
}
function adjudication(item, extra={}) {
  return {recordType:"adjudication",schemaVersion:"1.0.0",reviewItemId:item.reviewItemId,baseLanguage:item.baseLanguage,variantTag:item.variantTag,resourceId:item.resourceId,resourceSha256:item.resourceSha256,sourceSampleSha256:item.sourceSampleSha256,adjudicatorReference:"adjudicator:third",competenceEvidenceReference:"competence:third",adjudicatedAt:"2026-12-02T19:00:00.000Z",outcome:"accept",reason:"La tercera revisión resuelve el desacuerdo con evidencia suficiente.",evidenceReference:"adjudication-evidence:"+item.reviewItemId,...extra};
}
test("prepara dos revisiones por muestra sin cambiar recursos",()=>{
  const kit=buildOrthographyReviewKit({packages:[makePackage("en"),makePackage("zh")],expectedLanguageCount:2});
  assert.equal(kit.registry.sourceLanguageCount,2);assert.equal(kit.registry.pendingSampleCount,12);assert.equal(kit.registry.reviewerSlotsRequired,24);assert.equal(kit.registry.existingApprovedSampleCount,0);
  assert.ok(kit.templates.every(item=>item.reviewerSlots.length===2&&item.reviewerSlots.every(slot=>slot.state==="awaiting-human-review")&&HASH.test(item.resourceSha256)&&HASH.test(item.sourceSampleSha256)&&item.packageIntegration===false));
});
test("rechaza contenido o hash de recurso divergente",()=>{
  const pkg=makePackage("en");
  assert.throws(()=>buildOrthographyReviewKit({packages:[{...pkg,resources:[{...pkg.resources[0],content:pkg.resources[0].content+" "}]}],expectedLanguageCount:1}),/ByteLength o SHA-256/u);
});
test("sin respuestas, todas las muestras requieren dos revisores independientes",()=>{
  const report=auditOrthographyReviews({packages:[makePackage("en")],expectedLanguageCount:1});
  assert.equal(report.pendingSampleCount,6);assert.equal(report.reviewerSlotsRequired,12);assert.equal(report.reviewerSlotsFilled,0);assert.equal(report.awaitingTwoReviewersCount,6);assert.equal(report.projectAcceptedSampleCount,0);assert.equal(report.packageIntegration,false);assert.equal(report.coverageByLanguage[0].reviewCoverageStatus,"not-started");
});
test("dos aceptaciones independientes quedan pendientes de aceptación del proyecto",()=>{
  const packages=[makePackage("en")],item=buildOrthographyReviewKit({packages,expectedLanguageCount:1}).templates[0];
  const report=auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([review(item,"reviewer:one"),review(item,"reviewer:two")])});
  assert.equal(report.consensusAcceptedCount,1);assert.equal(report.projectAcceptedSampleCount,0);assert.equal(report.details[0].status,"two-reviewer-consensus-awaiting-project-acceptance");
});
test("las correcciones acordadas son sugerencias y no mutan el original",()=>{
  const packages=[makePackage("en")],item=buildOrthographyReviewKit({packages,expectedLanguageCount:1}).templates[0];
  const report=auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([review(item,"reviewer:one","revise"),review(item,"reviewer:two","revise")])});
  assert.equal(report.revisionConsensusCount,1);assert.equal(report.details[0].status,"two-reviewer-revision-consensus-awaiting-project-acceptance");
});
test("los desacuerdos exigen un tercer adjudicador distinto",()=>{
  const packages=[makePackage("en")],item=buildOrthographyReviewKit({packages,expectedLanguageCount:1}).templates[0];
  const reviews=[review(item,"reviewer:one","accept"),review(item,"reviewer:two","reject")];
  assert.equal(auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl(reviews)}).adjudicationRequiredCount,1);
  const result=auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl(reviews),adjudicationsText:jsonl([adjudication(item)])});
  assert.equal(result.adjudicatedAwaitingProjectAcceptanceCount,1);assert.equal(result.projectAcceptedSampleCount,0);
  assert.throws(()=>auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl(reviews),adjudicationsText:jsonl([adjudication(item,{adjudicatorReference:"reviewer:one"})])}),/distinto/u);
});
test("rechaza hashes obsoletos, revisores duplicados, timestamps y referencias inválidas",()=>{
  const packages=[makePackage("en")],item=buildOrthographyReviewKit({packages,expectedLanguageCount:1}).templates[0];
  const stale=review(item,"reviewer:one");stale.sourceSampleSha256="0".repeat(64);
  assert.throws(()=>auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([stale])}),/hash esperado/u);
  const duplicate=review(item,"reviewer:one");
  assert.throws(()=>auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([duplicate,duplicate])}),/duplicado/u);
  const badDate=review(item,"reviewer:one");badDate.reviewedAt="yesterday";
  assert.throws(()=>auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([badDate])}),/referencias opacas/u);
});
test("rechaza datos personales y campos de revisión no declarados",()=>{
  const packages=[makePackage("en")],item=buildOrthographyReviewKit({packages,expectedLanguageCount:1}).templates[0];
  const personal=review(item,"reviewer:one","accept",{reviewerEmail:"someone@example.invalid"});
  assert.throws(()=>auditOrthographyReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([personal])}),/campos inesperados/u);
});
test("la auditoría real descubre 30 paquetes y 180 muestras ortográficas base pendientes",async()=>{
  const registry=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs/registry.json"),"utf8")),packages=[];
  for(const item of registry.packages){
    const manifest=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs",item.manifestPath),"utf8")),resources=[];
    for(const resource of manifest.resources.filter(value=>value.family==="orthography-unicode")){
      resources.push({resourceId:resource.resourceId,family:resource.family,sha256:resource.sha256,content:await readFile(resolve(ROOT,"data/own-language-packs/packages",item.baseLanguage,resource.relativePath),"utf8")});
    }
    packages.push({baseLanguage:item.baseLanguage,manifest,resources});
  }
  const kit=buildOrthographyReviewKit({packages});
  assert.equal(kit.registry.sourceLanguageCount,30);assert.equal(kit.registry.pendingSampleCount,180);assert.equal(kit.registry.reviewerSlotsRequired,360);assert.equal(kit.coverageByLanguage.length,30);assert.ok(kit.coverageByLanguage.every(item=>item.pendingSampleCount===6));
});
