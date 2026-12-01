import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { auditSentenceSegmentationReviews, buildSentenceSegmentationReviewKit } from "../scripts/sentence-segmentation-review-intake.mjs";

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
async function source() {
 const sourceText=await readFile(resolve(ROOT,"data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0/samples.jsonl"),"utf8");
 const sourceRegistryText=await readFile(resolve(ROOT,"data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0/registry.json"),"utf8");
 return {sourceText,sourceRegistryText};
}
function jsonl(rows){return rows.map(row=>JSON.stringify(row)).join("\n")+"\n";}
function spansFrom(sample){return sample.candidateSentenceSpans.map(x=>({startUtf16:x.startUtf16,endUtf16:x.endUtf16,text:x.text}));}
function review(sample,reviewerReference,decision="accept",sentenceSpans=spansFrom(sample)){
 return {recordType:"review",schemaVersion:"1.0.0",sampleId:sample.sampleId,variantTag:sample.variantTag,
  sourceTextSha256:sample.textSha256,reviewerReference,competenceEvidenceReference:"competence:"+reviewerReference,
  reviewedAt:"2026-12-01T18:00:00.000Z",independenceDeclaration:true,decision,sentenceSpans,
  reviewEvidenceReference:"evidence:"+reviewerReference+":"+sample.sampleId};
}
function adjudication(sample,reviews,outcome="accept",sentenceSpans=spansFrom(sample)){
 return {recordType:"adjudication",schemaVersion:"1.0.0",sampleId:sample.sampleId,variantTag:sample.variantTag,
  sourceTextSha256:sample.textSha256,adjudicatorReference:"adjudicator:senior",
  competenceEvidenceReference:"competence:senior",adjudicatedAt:"2026-12-01T19:00:00.000Z",
  outcome,sentenceSpans,reason:"Resolución documentada tras comparar las dos anotaciones independientes.",
  evidenceReference:"adjudication-evidence:"+sample.sampleId};
}

test("crea una plantilla exacta para las 194 muestras sin simular revisores",async()=>{
 const input=await source();
 const kit=buildSentenceSegmentationReviewKit(input);
 assert.equal(kit.templates.length,194);
 assert.equal(kit.registry.variantCount,97);
 assert.equal(kit.registry.templateCount,194);
 assert.equal(kit.registry.requiredIndependentReviewersPerSample,2);
 assert.equal(kit.registry.status,"empty-review-template");
 assert.ok(kit.templates.every(x=>x.reviewerSlots.length===2&&x.reviewerSlots.every(s=>s.state==="awaiting-human-review")));
 assert.equal(kit.registry.notice.includes("no human review evidence"),true);
});

test("sin respuestas humanas la auditoría deja todas las muestras pendientes y cero gold",async()=>{
 const input=await source();
 const report=auditSentenceSegmentationReviews({...input,reviewsText:""});
 assert.equal(report.sampleCount,194);
 assert.equal(report.independentlyReviewedSampleCount,0);
 assert.equal(report.statuses.awaitingTwoIndependentReviews,194);
 assert.equal(report.approvedGoldCount,0);
});

test("dos revisores independientes en consenso quedan pendientes de aceptación del proyecto",async()=>{
 const input=await source();
 const kit=buildSentenceSegmentationReviewKit(input);
 const sample=kit.samples.values().next().value;
 const report=auditSentenceSegmentationReviews({...input,reviewsText:jsonl([
  review(sample,"reviewer:one"),review(sample,"reviewer:two")
 ])});
 const result=report.details.find(x=>x.sampleId===sample.sampleId);
 assert.equal(result.status,"two-reviewer-consensus-awaiting-project-acceptance");
 assert.equal(result.reviewCount,2);
 assert.equal(report.approvedGoldCount,0);
});

test("un desacuerdo requiere una tercera persona adjudicadora distinta",async()=>{
 const input=await source();
 const kit=buildSentenceSegmentationReviewKit(input);
 const sample=kit.samples.values().next().value;
 const original=spansFrom(sample);
 const changed=structuredClone(original);
 changed[0].endUtf16+=1;changed[0].text=sample.text.slice(changed[0].startUtf16,changed[0].endUtf16);
 const reviews=[review(sample,"reviewer:one","accept",original),review(sample,"reviewer:two","revise",changed)];
 const pending=auditSentenceSegmentationReviews({...input,reviewsText:jsonl(reviews)});
 assert.equal(pending.details[0].status,"adjudication-required");
 const final=auditSentenceSegmentationReviews({...input,reviewsText:jsonl(reviews),
  adjudicationsText:jsonl([adjudication(sample,reviews,"accept",original)])});
 assert.equal(final.details[0].status,"adjudicated-awaiting-project-acceptance");
 assert.equal(final.approvedGoldCount,0);
});

test("rechaza revisor duplicado, hash fuente obsoleto, fechas inválidas y spans incorrectos",async()=>{
 const input=await source();
 const kit=buildSentenceSegmentationReviewKit(input);
 const sample=kit.samples.values().next().value;
 const valid=review(sample,"reviewer:one");
 assert.throws(()=>auditSentenceSegmentationReviews({...input,reviewsText:jsonl([valid,valid])}),/mismo revisor/u);
 assert.throws(()=>auditSentenceSegmentationReviews({...input,reviewsText:jsonl([{...valid,sourceTextSha256:"0".repeat(64)}])}),/hash fuente/u);
 assert.throws(()=>auditSentenceSegmentationReviews({...input,reviewsText:jsonl([{...valid,reviewedAt:"2026-12-01"}])}),/fecha UTC/u);
 const broken=structuredClone(valid);broken.sentenceSpans[0].endUtf16++;
 assert.throws(()=>auditSentenceSegmentationReviews({...input,reviewsText:jsonl([broken])}),/offsets|no coincide/u);
});

test("la adjudicación debe tener revisor distinto, evidencia y motivo",async()=>{
 const input=await source();
 const kit=buildSentenceSegmentationReviewKit(input);
 const sample=kit.samples.values().next().value;
 const reviews=[review(sample,"reviewer:one"),review(sample,"reviewer:two","revise",[
  ...spansFrom(sample).map((x,i)=>i===0?{...x,endUtf16:x.endUtf16+1,text:sample.text.slice(x.startUtf16,x.endUtf16+1)}:x)
 ])];
 const report=auditSentenceSegmentationReviews({...input,reviewsText:jsonl(reviews)});
 assert.equal(report.details[0].status,"adjudication-required");
 const sameReviewer=adjudication(sample,reviews);sameReviewer.adjudicatorReference="reviewer:one";
 assert.throws(()=>auditSentenceSegmentationReviews({...input,reviewsText:jsonl(reviews),
  adjudicationsText:jsonl([sameReviewer])}),/distinto/u);
 const bad=adjudication(sample,reviews);bad.reason="no";bad.adjudicatorReference="adjudicator:third";
 assert.throws(()=>auditSentenceSegmentationReviews({...input,reviewsText:jsonl(reviews),
  adjudicationsText:jsonl([bad])}),/razón concreta/u);
});


test("el kit vacío publicado coincide con la generación, longitudes y SHA-256",async()=>{
 const input=await source();
 const expected=buildSentenceSegmentationReviewKit(input);
 const directory=resolve(ROOT,"data/own-language-packs/drafts/sentence-segmentation-review-kit-v0.1.0");
 const actual=await readFile(resolve(directory,"review-templates.jsonl"),"utf8");
 const registryText=await readFile(resolve(directory,"registry.json"),"utf8");
 const registry=JSON.parse(registryText);
 assert.equal(actual,expected.jsonl);
 assert.deepEqual(registry,expected.registry);
 assert.equal(Buffer.byteLength(actual,"utf8"),registry.templateFileByteLength);
 assert.equal(registry.templateFileSha256,expected.registry.templateFileSha256);
 assert.equal(registry.sourceFileSha256,expected.registry.sourceFileSha256);
});
