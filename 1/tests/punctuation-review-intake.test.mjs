import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {auditPunctuationReviews,buildPunctuationReviewKit} from "../scripts/punctuation-review-intake.mjs";

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const sha=value=>createHash("sha256").update(value,"utf8").digest("hex");
const TYPES=["statement","question","quotation","dialogue","number-date","ellipsis"];
const jsonl=rows=>rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
function makePackage(baseLanguage) {
  const samples=TYPES.map((sampleType,index)=>{
    const text=["At dusk, the harbor bell sounded once.","Have you seen the brass key?","Mira wrote, “The eastern gate is open.”","“Stay near the window,” Tom said.","The register lists 1,248.50 entries for 2026-12-01.","“I thought the light was moving…” She stopped."][index];
    const codePoints=Array.from(text,char=>"U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
    return {schemaVersion:"1.0.0",sampleId:baseLanguage+"-punct-"+String(index+1).padStart(3,"0"),languageTag:baseLanguage,variantTag:baseLanguage,observedScripts:[baseLanguage==="zh"?"Hani":"Latn"],direction:"ltr",sampleType,text,noteEs:"Muestra original de prueba pendiente de revisión.",codePointCount:codePoints.length,codePoints,authorship:"assistant-generated-original-sample",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review",rightsReviewStatus:"pending-formal-human-confirmation"};
  });
  const content=jsonl(samples),resourceId="own-"+baseLanguage+"-punctuation";
  const resource={resourceId,family:"punctuation-typography",relativePath:resourceId+".jsonl",format:"jsonl",byteLength:Buffer.byteLength(content,"utf8"),sha256:sha(content),languageTag:baseLanguage,variantTags:[baseLanguage],observedScripts:[baseLanguage==="zh"?"Hani":"Latn"],direction:"ltr",origin:"project-authored",rightsHolderReference:"project",rightsGrantReference:"owner-instruction:test-fixture",creatorReference:"project-test-fixture",sourceReference:"project-original:test-fixture",createdAt:"2026-12-01T00:00:00.000Z",privacyStatus:"non-personal",review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:human-review"}};
  const manifest={schemaVersion:"1.0.0",packageId:"own-"+baseLanguage+"-linguistic-data",packageVersion:"0.0.1",baseLanguage,displayName:baseLanguage,targetVariantTags:[baseLanguage],createdAt:"2026-12-01T00:00:00.000Z",ownerReference:"project",resources:[resource]};
  return {baseLanguage,manifest,resources:[{resourceId,family:"punctuation-typography",sha256:resource.sha256,content}]};
}
function identity(item){return {reviewItemId:item.reviewItemId,baseLanguage:item.baseLanguage,variantTag:item.variantTag,resourceId:item.resourceId,resourceSha256:item.resourceSha256,sourceSampleSha256:item.sourceSampleSha256};}
function linguisticReview(item,who,decision="accept",extra={}) {
 return {recordType:"linguistic-review",schemaVersion:"1.0.0",...identity(item),reviewerReference:who,competenceEvidenceReference:"competence:"+who,reviewedAt:"2026-12-02T18:00:00.000Z",independenceDeclaration:true,decision,...(decision==="revise"?{suggestedText:"Corrected sample.",reason:"La muestra requiere una corrección lingüística documentada."}:decision==="reject"?{reason:"La muestra no representa la convención declarada."}:{}),reviewEvidenceReference:"linguistic-evidence:"+who+":"+item.reviewItemId,...extra};
}
function rightsReview(item,who,decision="confirm",extra={}) {
 return {recordType:"rights-review",schemaVersion:"1.0.0",...identity(item),rightsReviewerReference:who,authorityEvidenceReference:"authority:"+who,rightsEvidenceReference:"rights-evidence:"+who+":"+item.reviewItemId,reviewedAt:"2026-12-02T19:00:00.000Z",independenceDeclaration:true,decision,...(decision==="reject"?{reason:"La procedencia o autorización formal requiere aclaración."}:{}),...extra};
}
test("prepara dos revisiones lingüísticas y dos confirmaciones de derechos por muestra",()=>{
 const kit=buildPunctuationReviewKit({packages:[makePackage("en"),makePackage("zh")],expectedLanguageCount:2});
 assert.equal(kit.registry.sourceLanguageCount,2);assert.equal(kit.registry.pendingSampleCount,12);
 assert.equal(kit.registry.linguisticSlotsRequired,24);assert.equal(kit.registry.rightsSlotsRequired,24);assert.equal(kit.registry.totalReviewSlotsRequired,48);
 assert.ok(kit.templates.every(item=>item.linguisticReviewerSlots.length===2&&item.rightsReviewerSlots.length===2&&item.packageIntegration===false));
});
test("sin respuestas, ambas pistas permanecen pendientes",()=>{
 const report=auditPunctuationReviews({packages:[makePackage("en")],expectedLanguageCount:1});
 assert.equal(report.pendingSampleCount,6);assert.equal(report.linguisticSlotsRequired,12);assert.equal(report.rightsSlotsRequired,12);assert.equal(report.totalReviewSlotsRequired,24);
 assert.equal(report.linguisticAwaitingTwoReviewers,6);assert.equal(report.rightsAwaitingTwoReviewers,6);assert.equal(report.projectAcceptedSampleCount,0);assert.equal(report.projectRightsConfirmedSampleCount,0);
});
test("el consenso lingüístico no sustituye la confirmación formal de derechos",()=>{
 const packages=[makePackage("en")],item=buildPunctuationReviewKit({packages,expectedLanguageCount:1}).templates[0];
 const report=auditPunctuationReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([linguisticReview(item,"linguist:one"),linguisticReview(item,"linguist:two")])});
 assert.equal(report.linguisticConsensusAccepted,1);assert.equal(report.rightsAwaitingTwoReviewers,6);assert.equal(report.projectAcceptedSampleCount,0);assert.equal(report.projectRightsConfirmedSampleCount,0);
});
test("la confirmación de derechos requiere dos referencias distintas y no aprueba la revisión lingüística",()=>{
 const packages=[makePackage("en")],item=buildPunctuationReviewKit({packages,expectedLanguageCount:1}).templates[0];
 const report=auditPunctuationReviews({packages,expectedLanguageCount:1,rightsReviewsText:jsonl([rightsReview(item,"rights:one"),rightsReview(item,"rights:two")])});
 assert.equal(report.rightsConsensusConfirmed,1);assert.equal(report.linguisticAwaitingTwoReviewers,6);assert.equal(report.projectRightsConfirmedSampleCount,0);
 assert.throws(()=>auditPunctuationReviews({packages,expectedLanguageCount:1,rightsReviewsText:jsonl([rightsReview(item,"rights:one"),rightsReview(item,"rights:one")])}),/duplicado/u);
});
test("los desacuerdos lingüísticos y de derechos quedan marcados sin convertirse en aprobación",()=>{
 const packages=[makePackage("en")],item=buildPunctuationReviewKit({packages,expectedLanguageCount:1}).templates[0];
 const linguistic=[linguisticReview(item,"linguist:one","accept"),linguisticReview(item,"linguist:two","reject")];
 const rights=[rightsReview(item,"rights:one","confirm"),rightsReview(item,"rights:two","reject")];
 const report=auditPunctuationReviews({packages,expectedLanguageCount:1,reviewsText:jsonl(linguistic),rightsReviewsText:jsonl(rights)});
 assert.equal(report.linguisticDisagreement,1);assert.equal(report.rightsDisagreement,1);
});
test("rechaza hash obsoleto y campos con datos personales",()=>{
 const packages=[makePackage("en")],item=buildPunctuationReviewKit({packages,expectedLanguageCount:1}).templates[0];
 const stale=linguisticReview(item,"linguist:one");stale.sourceSampleSha256="0".repeat(64);
 assert.throws(()=>auditPunctuationReviews({packages,expectedLanguageCount:1,reviewsText:jsonl([stale])}),/muestra\/hash/u);
 const pii=rightsReview(item,"rights:one","confirm",{reviewerEmail:"person@example.invalid"});
 assert.throws(()=>auditPunctuationReviews({packages,expectedLanguageCount:1,rightsReviewsText:jsonl([pii])}),/campos inesperados/u);
});
test("informa cobertura viva por idioma y mantiene separados los dos carriles",()=>{
  const packages=[makePackage("en"),makePackage("zh")];
  const templates=buildPunctuationReviewKit({packages,expectedLanguageCount:2}).templates;
  const english=templates.find(item=>item.baseLanguage==="en");
  const report=auditPunctuationReviews({
    packages,expectedLanguageCount:2,
    reviewsText:jsonl([linguisticReview(english,"linguist:one"),linguisticReview(english,"linguist:two")]),
    rightsReviewsText:jsonl([rightsReview(english,"rights:one")])
  });
  const en=report.coverageByLanguage.find(item=>item.baseLanguage==="en");
  const zh=report.coverageByLanguage.find(item=>item.baseLanguage==="zh");
  assert.equal(en.linguisticSlotsFilled,2);
  assert.equal(en.linguisticSlotsRemaining,10);
  assert.equal(en.linguisticSamplesIncomplete,5);
  assert.equal(en.linguisticConsensusAccepted,1);
  assert.equal(en.linguisticDisagreement,0);
  assert.equal(en.rightsSlotsFilled,1);
  assert.equal(en.rightsSlotsRemaining,11);
  assert.equal(en.rightsSamplesIncomplete,6);
  assert.equal(zh.linguisticSlotsFilled,0);
  assert.equal(zh.rightsSlotsFilled,0);
  assert.equal(report.projectAcceptedSampleCount,0);
  assert.equal(report.projectRightsConfirmedSampleCount,0);
});
test("rechaza recursos de puntuación alterados",()=>{
 const pkg=makePackage("en");
 assert.throws(()=>buildPunctuationReviewKit({packages:[{...pkg,resources:[{...pkg.resources[0],content:pkg.resources[0].content+" "}]}],expectedLanguageCount:1}),/ByteLength o SHA-256/u);
});
test("la auditoría real descubre 30 paquetes, 180 muestras y 720 comprobaciones pendientes",async()=>{
 const registry=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs/registry.json"),"utf8")),packages=[];
 for(const item of registry.packages) {
  const manifest=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs",item.manifestPath),"utf8")),resources=[];
  for(const resource of manifest.resources.filter(value=>value.family==="punctuation-typography")) {
   resources.push({resourceId:resource.resourceId,family:resource.family,sha256:resource.sha256,content:await readFile(resolve(ROOT,"data/own-language-packs/packages",item.baseLanguage,resource.relativePath),"utf8")});
  }
  packages.push({baseLanguage:item.baseLanguage,manifest,resources});
 }
 const kit=buildPunctuationReviewKit({packages});
 assert.equal(kit.registry.sourceLanguageCount,30);assert.equal(kit.registry.pendingSampleCount,180);
 assert.equal(kit.registry.linguisticSlotsRequired,360);assert.equal(kit.registry.rightsSlotsRequired,360);
 assert.equal(kit.registry.totalReviewSlotsRequired,720);assert.equal(kit.coverageByLanguage.length,30);
});
