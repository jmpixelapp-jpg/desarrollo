import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {auditMorphologySyntaxReviews,buildMorphologySyntaxReviewKit} from "../scripts/morphology-syntax-review-intake.mjs";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const BASE=resolve(ROOT,"data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
const REGIONAL=resolve(ROOT,"data/own-language-packs/drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl");
const sources=async()=>({baseText:await readFile(BASE,"utf8"),regionalText:await readFile(REGIONAL,"utf8")});
const jsonl=rows=>rows.map(x=>JSON.stringify(x)).join("\n")+"\n";
const identity=x=>({reviewItemId:x.reviewItemId,sourceFileId:x.sourceFileId,sourceFileSha256:x.sourceFileSha256,sourceEntrySha256:x.sourceEntrySha256,entryId:x.entryId,batchId:x.batchId,languageCode:x.languageCode,languageTag:x.languageTag,variantTag:x.variantTag,family:x.family});
const native=(x,who,decision="accept",extra={})=>({recordType:"native-review",schemaVersion:"1.0.0",...identity(x),reviewerReference:who,competenceEvidenceReference:"competence:"+who,reviewEvidenceReference:"evidence:"+who,reviewedAt:"2026-12-04T12:00:00.000Z",independenceDeclaration:true,decision,...(decision==="revise"?{suggestedCorrection:"Corrección lingüística propuesta.",reason:"La forma requiere una corrección documentada."}:decision==="reject"?{reason:"La muestra no representa correctamente el fenómeno."}:{}),...extra});
const regional=(x,who,extra={})=>({recordType:"regional-review",schemaVersion:"1.0.0",...identity(x),reviewerReference:who,competenceEvidenceReference:"competence:"+who,regionalExpertiseEvidenceReference:"regional:"+who,reviewEvidenceReference:"evidence:"+who,reviewedAt:"2026-12-04T12:00:00.000Z",independenceDeclaration:true,decision:"accept",...extra});
const rights=(x,who,extra={})=>({recordType:"rights-review",schemaVersion:"1.0.0",...identity(x),reviewerReference:who,authorityEvidenceReference:"authority:"+who,rightsEvidenceReference:"rights:"+who,reviewedAt:"2026-12-04T12:00:00.000Z",independenceDeclaration:true,decision:"confirm",...extra});

test("incluye 120 entradas base, 134 regionales, 30 idiomas y 67 variantes",async()=>{
 const kit=buildMorphologySyntaxReviewKit(await sources());
 assert.equal(kit.registry.baseLanguageCount,30);assert.equal(kit.registry.baseEntryCount,120);
 assert.equal(kit.registry.regionalVariantCount,67);assert.equal(kit.registry.regionalEntryCount,134);assert.equal(kit.registry.totalEntryCount,254);
 assert.equal(kit.registry.nativeSlotsRequired,508);assert.equal(kit.registry.regionalSlotsRequired,268);
 assert.equal(kit.registry.rightsSlotsRequired,508);assert.equal(kit.registry.totalSlotsRequired,1284);
 assert.equal(kit.registry.reviewerSlotsFilled,0);assert.equal(kit.registry.packageIntegration,false);
});
test("cada idioma tiene dos muestras morfológicas y dos sintácticas base",async()=>{
 const kit=buildMorphologySyntaxReviewKit(await sources());
 assert.equal(kit.coverageByLanguage.length,30);
 assert.ok(kit.coverageByLanguage.every(x=>x.baseEntries===4&&x.baseMorphology===2&&x.baseSyntax===2&&x.regionalEntries>0));
 assert.deepEqual(kit.coverageByFamily.map(x=>[x.family,x.entryCount]),[["morphology",127],["syntax",127]]);
});
test("cada variante regional tiene una muestra de cada familia",async()=>{
 const kit=buildMorphologySyntaxReviewKit(await sources());
 assert.equal(kit.coverageByVariant.length,67);
 assert.ok(kit.coverageByVariant.every(x=>x.total===2&&x.morphology===1&&x.syntax===1));
});
test("auditoría vacía conserva tres carriles y cero aprobaciones",async()=>{
 const report=auditMorphologySyntaxReviews(await sources());
 assert.equal(report.native.slotsRequired,508);assert.equal(report.regional.slotsRequired,268);assert.equal(report.rights.slotsRequired,508);
 assert.equal(report.totalReviewSlotsRequired,1284);assert.equal(report.totalReviewSlotsFilled,0);assert.equal(report.totalReviewSlotsRemaining,1284);
 assert.equal(report.native.awaitingTwoReviewers,254);assert.equal(report.regional.awaitingTwoReviewers,134);assert.equal(report.rights.awaitingTwoReviewers,254);
 assert.equal(report.projectAcceptedEntryCount,0);assert.equal(report.projectRightsConfirmedEntryCount,0);assert.equal(report.packageIntegration,false);
 assert.equal(report.coverageByLanguage.length,30);assert.equal(report.coverageByFamily.length,2);
});
test("dos revisiones nativas independientes producen consenso sin aprobar",async()=>{
 const input=await sources(),item=buildMorphologySyntaxReviewKit(input).templates.find(x=>x.sourceFileId==="base");
 const report=auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([native(item,"native:one"),native(item,"native:two")])});
 assert.equal(report.native.acceptedConsensus,1);assert.equal(report.native.slotsFilled,2);assert.equal(report.projectAcceptedEntryCount,0);
 assert.equal(report.details.find(x=>x.reviewItemId===item.reviewItemId).nativeStatus,"two-reviewer-consensus-awaiting-project-acceptance");
});
test("revisión regional exige competencia de variante y no se admite para muestra base",async()=>{
 const input=await sources(),items=buildMorphologySyntaxReviewKit(input).templates;
 const regionalItem=items.find(x=>x.sourceFileId==="regional"),baseItem=items.find(x=>x.sourceFileId==="base");
 const report=auditMorphologySyntaxReviews({...input,regionalReviewsText:jsonl([regional(regionalItem,"region:one"),regional(regionalItem,"region:two")])});
 assert.equal(report.regional.acceptedConsensus,1);assert.equal(report.projectAcceptedEntryCount,0);
 const missing=regional(regionalItem,"region:missing");delete missing.regionalExpertiseEvidenceReference;
 assert.throws(()=>auditMorphologySyntaxReviews({...input,regionalReviewsText:jsonl([missing])}),/especialización regional/u);
 assert.throws(()=>auditMorphologySyntaxReviews({...input,regionalReviewsText:jsonl([regional(baseItem,"region:base")])}),/regional/u);
});
test("derechos y revisión nativa son independientes",async()=>{
 const input=await sources(),item=buildMorphologySyntaxReviewKit(input).templates[0];
 const report=auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([native(item,"native:one"),native(item,"native:two")]),rightsReviewsText:jsonl([rights(item,"rights:one"),rights(item,"rights:two")])});
 assert.equal(report.native.acceptedConsensus,1);assert.equal(report.rights.acceptedConsensus,1);
 assert.equal(report.projectAcceptedEntryCount,0);assert.equal(report.projectRightsConfirmedEntryCount,0);
});
test("un mismo identificador no puede cubrir revisión lingüística y derechos para la misma muestra",async()=>{
 const input=await sources(),item=buildMorphologySyntaxReviewKit(input).templates[0];
 const shared="reviewer:shared-identity";
 const nativeRows=[native(item,shared),native(item,"native:second")];
 const rightsRows=[rights(item,shared),rights(item,"rights:second")];
 assert.throws(()=>auditMorphologySyntaxReviews({
  ...input,nativeReviewsText:jsonl(nativeRows),rightsReviewsText:jsonl(rightsRows)
 }),/no puede cubrir dos carriles/u);
});
test("los mismos revisores pueden revisar varias muestras dentro de su propio carril",async()=>{
 const input=await sources(),items=buildMorphologySyntaxReviewKit(input).templates.filter(x=>x.sourceFileId==="base").slice(0,2);
 const rows=items.flatMap(item=>[native(item,"native:panel-one"),native(item,"native:panel-two")]);
 const report=auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl(rows)});
 assert.equal(report.native.slotsFilled,4);
 assert.equal(report.native.acceptedConsensus,2);
 assert.equal(report.projectAcceptedEntryCount,0);
});
test("rechaza duplicados, hashes obsoletos, datos personales y fechas inválidas",async()=>{
 const input=await sources(),item=buildMorphologySyntaxReviewKit(input).templates[0],duplicate=native(item,"native:same");
 assert.throws(()=>auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([duplicate,duplicate])}),/duplicado/u);
 const stale=native(item,"native:stale");stale.sourceEntrySha256="0".repeat(64);
 assert.throws(()=>auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([stale])}),/fuente\/hash/u);
 assert.throws(()=>auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([native(item,"native:pii","accept",{reviewerEmail:"person@example.invalid"})])}),/campos inesperados/u);
 assert.throws(()=>auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([native(item,"native:date","accept",{reviewedAt:"yesterday"})])}),/fecha/u);
});
test("rechaza offsets que no coinciden con la oración original",async()=>{
 const input=await sources(),rows=input.baseText.trimEnd().split("\n").map(JSON.parse);
 const item=rows.find(x=>x.family==="syntax"&&Array.isArray(x.constituents));assert.ok(item);
 item.constituents[0].text="fragmento alterado";
 assert.throws(()=>buildMorphologySyntaxReviewKit({...input,baseText:jsonl(rows)}),/Span UTF-16 no coincide/u);
});
test("rechaza alteración de procedencia, filas y conteo",async()=>{
 const input=await sources(),rows=input.baseText.trimEnd().split("\n").map(JSON.parse);
 rows[0].authorship.externalTextCopied=true;
 assert.throws(()=>buildMorphologySyntaxReviewKit({...input,baseText:jsonl(rows)}),/Procedencia original incompleta/u);
 assert.throws(()=>buildMorphologySyntaxReviewKit({...input,baseText:input.baseText+input.baseText.split("\n")[0]+"\n"}),/120 entradas base/u);
 assert.throws(()=>buildMorphologySyntaxReviewKit({...input,regionalText:input.regionalText.split("\n").slice(0,-2).join("\n")+"\n"}),/134 regionales/u);
});


test("informa el progreso real por idioma y no mezcla los tres carriles",async()=>{
 const input=await sources(),items=buildMorphologySyntaxReviewKit(input).templates;
 const base=items.find(x=>x.sourceFileId==="base"&&x.languageCode==="en");
 const regionalItem=items.find(x=>x.sourceFileId==="regional"&&x.languageCode==="en");
 const report=auditMorphologySyntaxReviews({...input,
  nativeReviewsText:jsonl([native(base,"native:one"),native(base,"native:two")]),
  regionalReviewsText:jsonl([regional(regionalItem,"regional:one"),regional(regionalItem,"regional:two")]),
  rightsReviewsText:jsonl([rights(base,"rights:one"),rights(base,"rights:two")])
 });
 const english=report.coverageByLanguage.find(x=>x.languageCode==="en");
 assert.equal(english.nativeSlotsFilled,2);
 assert.equal(english.regionalSlotsFilled,2);
 assert.equal(english.rightsSlotsFilled,2);
 assert.equal(report.native.slotsFilled,2);
 assert.equal(report.regional.slotsFilled,2);
 assert.equal(report.rights.slotsFilled,2);
 assert.equal(report.projectAcceptedEntryCount,0);
});

test("consenso de revisión correctiva no convierte la entrada en gold",async()=>{
 const input=await sources(),item=buildMorphologySyntaxReviewKit(input).templates[0];
 const corrected=native(item,"native:one","revise"),second=native(item,"native:two","revise");
 const report=auditMorphologySyntaxReviews({...input,nativeReviewsText:jsonl([corrected,second])});
 assert.equal(report.native.revisionConsensus,1);
 assert.equal(report.native.acceptedConsensus,0);
 assert.equal(report.projectAcceptedEntryCount,0);
 assert.equal(report.packageIntegration,false);
});
