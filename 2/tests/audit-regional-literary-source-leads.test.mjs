import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { auditRegionalLiterarySourceLeads } from "../scripts/audit-regional-literary-source-leads.mjs";
const DATA=fileURLToPath(new URL("../data/source-corpus-intake/",import.meta.url));
async function load(name){return JSON.parse(await readFile(resolve(DATA,name),"utf8"));}
async function context(){return {regional:await load("regional-literary-source-leads-2026-12-15.json"),
 eltec:await load("eltec-rom-metadata-candidate-catalog-2026-12-15.json"),
 multilingualClassics:await load("multilingual-classics-metadata-candidate-catalog-2026-12-15.json"),
 wikisource:await load("wikisource-ai-review-manifest-2026-12-08.json"),targetCatalog:await loadArea2SourceCorpusTargetCatalog()};}
test("regional literary source union reaches all 30 base languages while keeping exact variant coverage honest",async()=>{
 const report=auditRegionalLiterarySourceLeads(await context());
 assert.equal(report.representedBaseLanguageCount,30);assert.equal(report.targetBaseLanguageCount,30);
 assert.equal(report.representedExactTargetTagCount,38);assert.equal(report.targetVariantCount,97);
 assert.equal(report.uncoveredExactTargetTagCount,59);assert.deepEqual(report.missingBaseLanguages,[]);
 assert.equal(report.sourceTextDownloaded,false);assert.equal(report.trainingAuthorized,false);
 console.log("DATA30_REGIONAL_SOURCE_AUDIT "+JSON.stringify({baseLanguages:"30/30",exactTags:"38/97",eltecFormalRelease:95,eltecMasterOnly:5,danishAdlLead:156,indonesianApprovedForAcquisition:1}));
});
test("Romanian ELTeC source preserves release pins, 95 released files and five held master-only files",async()=>{
 const r=auditRegionalLiterarySourceLeads(await context());assert.equal(r.sourceCounts.eltecRomanianCandidates,100);
 assert.equal(r.sourceCounts.eltecFormalReleaseWorks,95);assert.equal(r.sourceCounts.eltecMasterOnlyFiles,5);
 assert.equal(r.sourceCounts.eltecKnownAuthorDeathYears,8);assert.equal(r.sourceCounts.eltecUnknownAuthorDeathYears,92);
 assert.equal(r.sourceCounts.eltecFormalReleaseWordCount,5617353);
});
test("Danish ADL remains a dataset-level public-domain lead, not an inferred CC0 or da-DK corpus",async()=>{
 const ctx=await context(),r=auditRegionalLiterarySourceLeads(ctx);
 const d=ctx.regional.sourceLeads.find(x=>x.sourceId==="royal-danish-library-adl");
 assert.equal(d.workCount,156);assert.equal(d.authorCount,78);assert.equal(d.licenseId,null);assert.equal(d.rightsMark,"PDM-1.0");assert.equal(d.languageTag,"da");
 assert.equal(r.coveredExactTargetTags.includes("da-DK"),false);
 const changed=structuredClone(ctx);changed.regional.sourceLeads.find(x=>x.sourceId==="royal-danish-library-adl").licenseId="CC0-1.0";
 assert.throws(()=>auditRegionalLiterarySourceLeads(changed),/do not infer CC0/u);
});
test("regional source records cannot claim downloaded or training-authorized text",async()=>{
 const ctx=await context(),changed=structuredClone(ctx);changed.eltec.candidates[0].trainingAuthorized=true;
 assert.throws(()=>auditRegionalLiterarySourceLeads(changed),/bypasses the Brazilian rights or release hold/u);
 const changedId=structuredClone(ctx);changedId.regional.sourceLeads.find(x=>x.sourceId==="wikimedia-wikisource-azab-dan-sengsara").sourceTextDownloaded=true;
 assert.throws(()=>auditRegionalLiterarySourceLeads(changedId),/not-downloaded state is invalid/u);
});

test("ELTeC header review finds an additional date and authorizes five works only for private acquisition",async()=>{
 const report=auditRegionalLiterarySourceLeads(await context());
 const catalog=JSON.parse(await readFile(resolve(DATA,"eltec-rom-metadata-candidate-catalog-2026-12-15.json"),"utf8"));
 assert.equal(catalog.discovery.headerReviewFileCount,8);assert.equal(catalog.discovery.additionalTeiHeaderDeathYears,1);
 assert.equal(catalog.discovery.independentlyVerifiedAuthorDeathYears,8);assert.equal(catalog.discovery.acquisitionApprovedWorks,5);
 assert.equal(catalog.discovery.fullTextPersistedToProject,false);assert.equal(report.sourceCounts.eltecFormalReleaseWorks,95);
 const slavici=catalog.candidates.find(x=>x.candidateId==="eltec-rom:ROM073");assert.equal(slavici.authorDeathYear,1925);
 assert.equal(slavici.acquisitionAuthorized,true);
 const spiru=catalog.candidates.find(x=>x.candidateId==="eltec-rom:ROM047");assert.equal(spiru.acquisitionAuthorized,false);
});

test("Wikisource regional review does not require unavailable human reviewers and preserves non-human assurance", async () => {
 const registry=await readFile(resolve(DATA,"../external-training-sources/registry.json"),"utf8").then(JSON.parse);
 const source=registry.sources.find(item=>item.datasetId==="wikimedia-wikisource");
 assert.ok(source.requires.some(item=>item.includes("assistant AI evidence review is accepted when no human reviewer is available")));
 assert.ok(source.restrictions.some(item=>item.includes("assistant-AI review is permitted when human review is unavailable")));
 assert.ok(source.restrictions.some(item=>item.includes("explicit non-human assurance")));
 assert.ok(source.restrictions.every(item=>!item.includes("require independent human per-work review")));
 assert.equal(source.aiReviewPolicy.assurance,"assistant-ai-reviewed-not-human-or-legal-certification");
 assert.equal(source.aiReviewPolicy.regionalVariantPolicy.includes("never infer a regional tag from a base edition"),true);
});
