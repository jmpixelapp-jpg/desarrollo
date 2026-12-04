import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { auditWordSegmentationReviews, buildWordSegmentationReviewKit } from "../scripts/word-segmentation-review-intake.mjs";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
async function source(){return {
 sourceText:await readFile(resolve(ROOT,"data/own-language-packs/drafts/word-segmentation-97-v0.1.0/samples.jsonl"),"utf8"),
 sourceRegistryText:await readFile(resolve(ROOT,"data/own-language-packs/drafts/word-segmentation-97-v0.1.0/registry.json"),"utf8")
};}
const toJsonl=rows=>rows.map(x=>JSON.stringify(x)).join("\n")+"\n";
const spans=s=>s.candidateWordSpans.map(x=>({startUtf16:x.startUtf16,endUtf16:x.endUtf16,text:x.text}));
function review(s,who,decision="accept",wordSpans=spans(s)){return {
 recordType:"review",schemaVersion:"1.0.0",sampleId:s.sampleId,variantTag:s.variantTag,sourceTextSha256:s.textSha256,
 reviewerReference:who,competenceEvidenceReference:"competence:"+who,reviewedAt:"2026-12-01T18:00:00.000Z",
 independenceDeclaration:true,decision,wordSpans,reviewEvidenceReference:"evidence:"+who+":"+s.sampleId
};}
function adjudication(s,who="adjudicator:third",outcome="accept",wordSpans=spans(s)){return {
 recordType:"adjudication",schemaVersion:"1.0.0",sampleId:s.sampleId,variantTag:s.variantTag,sourceTextSha256:s.textSha256,
 adjudicatorReference:who,competenceEvidenceReference:"competence:"+who,adjudicatedAt:"2026-12-01T19:00:00.000Z",
 outcome,wordSpans,reason:"Resolución documentada tras comparar dos anotaciones independientes.",evidenceReference:"adjudication-evidence:"+s.sampleId
};}

test("prepara 194 plantillas, 97 variantes y 388 slots sin inventar revisores",async()=>{
 const kit=buildWordSegmentationReviewKit(await source());assert.equal(kit.templates.length,194);
 assert.equal(kit.registry.languageCount,30);assert.equal(kit.registry.variantCount,97);
 assert.equal(kit.registry.reviewerSlotsTotal,388);assert.equal(kit.registry.humanReviewsReceived,0);
 assert.equal(kit.registry.approvedGoldCount,0);
 assert.ok(kit.templates.every(x=>x.reviewerSlots.length===2&&x.reviewerSlots.every(s=>s.state==="awaiting-human-review")));
});

test("sin respuestas reales todas las muestras esperan dos revisores y gold sigue en cero",async()=>{
 const report=auditWordSegmentationReviews(await source());assert.equal(report.sampleCount,194);
 assert.equal(report.awaitingTwoIndependentReviews,194);assert.equal(report.independentlyReviewedSampleCount,0);
 assert.equal(report.approvedGoldCount,0);
});

test("publica cobertura independiente por 30 idiomas y 97 variantes sin inventar avances",async()=>{
 const report=auditWordSegmentationReviews(await source());
 assert.equal(report.coverageByLanguage.length,30);
 assert.equal(report.coverageByVariant.length,97);
 assert.ok(report.coverageByLanguage.every(item=>
  item.sampleCount>0&&item.reviewSlotsRequired===item.sampleCount*2&&
  item.reviewSlotsFilled===0&&item.reviewSlotsRemaining===item.reviewSlotsRequired&&
  item.reviewCoverageStatus==="not-started"&&item.approvedGoldCount===0
 ));
 assert.ok(report.coverageByVariant.every(item=>
  item.sampleCount===2&&item.reviewSlotsRequired===4&&item.reviewSlotsFilled===0&&
  item.reviewSlotsRemaining===4&&item.awaitingTwoIndependentReviews===2&&
  item.reviewCoverageStatus==="not-started"&&item.approvedGoldCount===0
 ));
 assert.deepEqual(report.coverageByVariant.map(x=>x.variantTag),
  [...report.coverageByVariant.map(x=>x.variantTag)].sort());
});

test("la cobertura por variante distingue dos revisiones recibidas de una muestra aún pendiente",async()=>{
 const input=await source(),kit=buildWordSegmentationReviewKit(input),sample=kit.samples.get("en-word-001");
 const report=auditWordSegmentationReviews({
  ...input,
  reviewsText:toJsonl([review(sample,"reviewer:one"),review(sample,"reviewer:two")])
 });
 const variant=report.coverageByVariant.find(x=>x.variantTag===sample.variantTag);
 const language=report.coverageByLanguage.find(x=>x.languageCode===sample.languageCode);
 assert.equal(variant.sampleCount,2);
 assert.equal(variant.reviewSlotsRequired,4);
 assert.equal(variant.reviewSlotsFilled,2);
 assert.equal(variant.reviewSlotsRemaining,2);
 assert.equal(variant.independentlyReviewedSampleCount,1);
 assert.equal(variant.consensusCount,1);
 assert.equal(variant.awaitingTwoIndependentReviews,1);
 assert.equal(variant.reviewCoverageStatus,"in-progress");
 assert.equal(variant.approvedGoldCount,0);
 assert.ok(language.reviewSlotsFilled>=2);
 assert.equal(report.approvedGoldCount,0);
});


test("el consenso de dos revisores queda pendiente de aceptación del proyecto",async()=>{
 const input=await source(),kit=buildWordSegmentationReviewKit(input),sample=kit.samples.get("en-word-001");
 const result=auditWordSegmentationReviews({...input,reviewsText:toJsonl([review(sample,"reviewer:one"),review(sample,"reviewer:two")])});
 assert.equal(result.consensusCount,1);assert.equal(result.approvedGoldCount,0);
 assert.equal(result.details.find(x=>x.sampleId===sample.sampleId).status,"two-reviewer-consensus-awaiting-project-acceptance");
});

test("los desacuerdos necesitan una persona adjudicadora tercera",async()=>{
 const input=await source(),kit=buildWordSegmentationReviewKit(input),sample=kit.samples.get("en-word-001");
 const rows=[review(sample,"reviewer:one"),review(sample,"reviewer:two","reject",[])];
 const pending=auditWordSegmentationReviews({...input,reviewsText:toJsonl(rows)});assert.equal(pending.adjudicationRequired,1);
 const resolved=auditWordSegmentationReviews({...input,reviewsText:toJsonl(rows),adjudicationsText:toJsonl([adjudication(sample)])});
 assert.equal(resolved.adjudicatedAwaitingProjectAcceptance,1);assert.equal(resolved.approvedGoldCount,0);
 assert.throws(()=>auditWordSegmentationReviews({...input,reviewsText:toJsonl(rows),adjudicationsText:toJsonl([adjudication(sample,"reviewer:one")])}),/distinto de ambos/u);
});

test("rechaza duplicados, hashes obsoletos, fechas inválidas y letras sin clasificar",async()=>{
 const input=await source(),kit=buildWordSegmentationReviewKit(input),sample=kit.samples.get("en-word-001");
 assert.throws(()=>auditWordSegmentationReviews({...input,reviewsText:toJsonl([review(sample,"reviewer:one"),review(sample,"reviewer:one")])}),/duplicado/u);
 const stale=review(sample,"reviewer:one");stale.sourceTextSha256="0".repeat(64);
 assert.throws(()=>auditWordSegmentationReviews({...input,reviewsText:toJsonl([stale])}),/ID\/variante\/hash/u);
 const badDate=review(sample,"reviewer:one");badDate.reviewedAt="yesterday";
 assert.throws(()=>auditWordSegmentationReviews({...input,reviewsText:toJsonl([badDate])}),/Fecha/u);
 const bad=spans(sample);bad[0].endUtf16--;bad[0].text=sample.text.slice(bad[0].startUtf16,bad[0].endUtf16);
 assert.throws(()=>auditWordSegmentationReviews({...input,reviewsText:toJsonl([review(sample,"reviewer:one","revise",bad)])}),/letras o números/u);
});

test("mantiene separadas las muestras de chino simplificado y tradicional",async()=>{
 const kit=buildWordSegmentationReviewKit(await source()),items=[...kit.samples.values()].filter(x=>x.languageCode==="zh");
 const simplified=items.find(x=>x.variantTag==="zh"||/Hans/u.test(x.variantTag));
 const traditional=items.find(x=>/Hant|zh-TW|zh-HK/u.test(x.variantTag));
 assert.ok(simplified&&traditional);assert.notEqual(simplified.text,traditional.text);
 assert.ok(traditional.candidateWordSpans.every(s=>traditional.text.slice(s.startUtf16,s.endUtf16)===s.text));
});

test("rechaza digest de origen alterado y campos extra de identificación personal",async()=>{
 const input=await source(),registry=JSON.parse(input.sourceRegistryText);registry.dataFileSha256="0".repeat(64);
 assert.throws(()=>buildWordSegmentationReviewKit({...input,sourceRegistryText:JSON.stringify(registry)}),/SHA-256/u);
 const kit=buildWordSegmentationReviewKit(input),sample=kit.samples.get("en-word-001"),personal=review(sample,"reviewer:one");
 personal.reviewerEmail="user@example.invalid";
 assert.throws(()=>auditWordSegmentationReviews({...input,reviewsText:toJsonl([personal])}),/campos inesperados/u);
});

test("rechaza una muestra cuyo idioma base contradice el mapeo BCP47 del registro",async()=>{
 const input=await source(),registry=JSON.parse(input.sourceRegistryText);
 const sample=JSON.parse(input.sourceText.split("\n")[0]);
 const variant=registry.variants.find(item=>item.variantTag===sample.variantTag);
 assert.ok(variant);
 variant.baseLanguage=registry.variants.find(item=>item.baseLanguage!==variant.baseLanguage).baseLanguage;
 assert.throws(
  ()=>buildWordSegmentationReviewKit({...input,sourceRegistryText:JSON.stringify(registry)}),
  /no coincide con el idioma\/variante\/tokenización declarados/u
 );
});

