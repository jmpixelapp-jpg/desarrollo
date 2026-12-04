import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {auditPunctuationVariantReviews,buildPunctuationVariantReviewKit} from "../scripts/punctuation-variant-review-intake.mjs";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const REGIONAL=resolve(ROOT,"data/own-language-packs/drafts/punctuation-regional-variants-67-v0.1.0");
const HANT=resolve(ROOT,"data/own-language-packs/drafts/punctuation-traditional-chinese-v0.1.0");
const input=async()=>{
 const regionalRegistryText=await readFile(resolve(REGIONAL,"registry.json"),"utf8"),r=JSON.parse(regionalRegistryText),regionalParts=[];
 for(const f of r.files)regionalParts.push({fileName:f.fileName,text:await readFile(resolve(REGIONAL,f.fileName),"utf8")});
 return {regionalRegistryText,regionalParts,hantRegistryText:await readFile(resolve(HANT,"registry.json"),"utf8"),hantText:await readFile(resolve(HANT,"samples.jsonl"),"utf8")};
};
const jsonl=rows=>rows.map(x=>JSON.stringify(x)).join("\n")+"\n";
const identity=x=>({reviewItemId:x.reviewItemId,sourceFileId:x.sourceFileId,sourceFileSha256:x.sourceFileSha256,sourceEntrySha256:x.sourceEntrySha256,sampleId:x.sampleId,baseLanguage:x.baseLanguage,languageTag:x.languageTag,variantTag:x.variantTag});
const native=(x,who,decision="accept",extra={})=>({recordType:"native-review",schemaVersion:"1.0.0",...identity(x),reviewerReference:who,competenceEvidenceReference:"competence:"+who,reviewEvidenceReference:"evidence:"+who,reviewedAt:"2026-12-04T12:00:00.000Z",independenceDeclaration:true,decision,...(decision==="revise"?{suggestedText:"Muestra corregida.",reason:"La muestra requiere una corrección documentada."}:decision==="reject"?{reason:"La muestra no representa la convención candidata."}:{}),...extra});
const variant=(x,who,extra={})=>({recordType:"variant-review",schemaVersion:"1.0.0",...identity(x),reviewerReference:who,competenceEvidenceReference:"competence:"+who,variantExpertiseEvidenceReference:"variant:"+who,reviewEvidenceReference:"evidence:"+who,reviewedAt:"2026-12-04T12:00:00.000Z",independenceDeclaration:true,decision:"accept",...extra});
const rights=(x,who,extra={})=>({recordType:"rights-review",schemaVersion:"1.0.0",...identity(x),reviewerReference:who,authorityEvidenceReference:"authority:"+who,rightsEvidenceReference:"rights:"+who,reviewedAt:"2026-12-04T12:00:00.000Z",independenceDeclaration:true,decision:"confirm",...extra});

test("cubre 62 variantes regionales, cinco tags Hant, 30 idiomas y 402 muestras",async()=>{
 const kit=buildPunctuationVariantReviewKit(await input());
 assert.equal(kit.registry.baseLanguageCount,30);assert.equal(kit.registry.regionalVariantCount,62);
 assert.equal(kit.registry.traditionalChineseVariantCount,5);assert.equal(kit.registry.totalVariantCount,67);
 assert.equal(kit.registry.regionalSampleCount,372);assert.equal(kit.registry.traditionalChineseSampleCount,30);
 assert.equal(kit.registry.totalSampleCount,402);assert.equal(kit.templates.length,402);
 assert.equal(kit.registry.nativeSlotsRequired,804);assert.equal(kit.registry.variantExpertSlotsRequired,804);
 assert.equal(kit.registry.rightsSlotsRequired,804);assert.equal(kit.registry.totalSlotsRequired,2412);
 assert.equal(kit.registry.reviewerSlotsFilled,0);assert.equal(kit.registry.packageIntegration,false);
});
test("cada variante incluye los seis tipos de puntuación exactos",async()=>{
 const kit=buildPunctuationVariantReviewKit(await input());
 assert.equal(kit.coverageByVariant.length,67);
 assert.ok(kit.coverageByVariant.every(x=>x.sampleCount===6));
 assert.equal(kit.coverageByLanguage.length,30);
 assert.ok(kit.coverageByLanguage.every(x=>x.sampleCount>0));
});
test("baseline regional compartida no se promociona como convención diferencial",async()=>{
 const kit=buildPunctuationVariantReviewKit(await input());
 const shared=kit.templates.find(x=>x.sourceFileId.startsWith("regional/"));
 assert.equal(shared.variantMetadata.lexicalOrEditorialDifferenceClaimed,false);
 assert.equal(shared.packageIntegration,false);
 assert.equal(kit.registry.packageIntegration,false);
});
test("auditoría vacía no declara aprobaciones y mantiene tres carriles",async()=>{
 const report=auditPunctuationVariantReviews(await input());
 assert.equal(report.native.slotsRequired,804);assert.equal(report.variant.slotsRequired,804);assert.equal(report.rights.slotsRequired,804);
 assert.equal(report.totalSlotsRequired,2412);assert.equal(report.totalSlotsFilled,0);assert.equal(report.totalSlotsRemaining,2412);
 assert.equal(report.native.awaitingTwoReviewers,402);assert.equal(report.variant.awaitingTwoReviewers,402);assert.equal(report.rights.awaitingTwoReviewers,402);
 assert.equal(report.projectAcceptedSampleCount,0);assert.equal(report.projectRightsConfirmedSampleCount,0);
});
test("consenso nativo, especialista de variante y derechos no se sustituyen entre sí",async()=>{
 const data=await input(),kit=buildPunctuationVariantReviewKit(data).templates;
 const item=kit.find(x=>x.variantTag==="en-US"),report=auditPunctuationVariantReviews({...data,
  nativeReviewsText:jsonl([native(item,"native:one"),native(item,"native:two")]),
  variantReviewsText:jsonl([variant(item,"variant:one"),variant(item,"variant:two")]),
  rightsReviewsText:jsonl([rights(item,"rights:one"),rights(item,"rights:two")])
 });
 assert.equal(report.native.acceptedConsensus,1);assert.equal(report.variant.acceptedConsensus,1);assert.equal(report.rights.acceptedConsensus,1);
 assert.equal(report.totalSlotsFilled,6);assert.equal(report.projectAcceptedSampleCount,0);assert.equal(report.projectRightsConfirmedSampleCount,0);
});
test("rechaza hashes obsoletos, revisores duplicados, PII y fecha inválida",async()=>{
 const data=await input(),item=buildPunctuationVariantReviewKit(data).templates[0];
 const duplicate=native(item,"native:dup");
 assert.throws(()=>auditPunctuationVariantReviews({...data,nativeReviewsText:jsonl([duplicate,duplicate])}),/duplicado/u);
 const stale=native(item,"native:stale");stale.sourceEntrySha256="0".repeat(64);
 assert.throws(()=>auditPunctuationVariantReviews({...data,nativeReviewsText:jsonl([stale])}),/muestra\/hash/u);
 const pii=variant(item,"variant:pii",{reviewerEmail:"x@example.invalid"});
 assert.throws(()=>auditPunctuationVariantReviews({...data,variantReviewsText:jsonl([pii])}),/campos inesperados/u);
 const date=native(item,"native:date","accept",{reviewedAt:"yesterday"});
 assert.throws(()=>auditPunctuationVariantReviews({...data,nativeReviewsText:jsonl([date])}),/fecha/u);
});
test("rechaza alteración del hash de una de las fuentes originales",async()=>{
 const data=await input(),parts=[...data.regionalParts];parts[0]={...parts[0],text:parts[0].text+" "};
 assert.throws(()=>buildPunctuationVariantReviewKit({...data,regionalParts:parts}),/ByteLength\/SHA-256 regional incorrecto/u);
});
test("rechaza muestra con code points o tag regional no declarado",async()=>{
 const data=await input(),lines=data.regionalParts[0].text.trimEnd().split("\n"),row=JSON.parse(lines[0]);
 row.codePointCount++;
 const parts=[...data.regionalParts];parts[0]={...parts[0],text:lines.map((x,i)=>i===0?JSON.stringify(row):x).join("\n")+"\n"};
 const registry=JSON.parse(data.regionalRegistryText);
 registry.files[0].byteLength=Buffer.byteLength(parts[0].text,"utf8");
 const {createHash}=await import("node:crypto");registry.files[0].sha256=createHash("sha256").update(parts[0].text,"utf8").digest("hex");
 assert.throws(()=>buildPunctuationVariantReviewKit({...data,regionalRegistryText:JSON.stringify(registry),regionalParts:parts}),/Code points no coinciden/u);
});
