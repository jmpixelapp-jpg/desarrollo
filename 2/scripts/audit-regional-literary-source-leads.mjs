#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
const HERE=dirname(fileURLToPath(import.meta.url)), DATA=resolve(HERE,"../data/source-corpus-intake");
export const DEFAULT_REPORT=resolve(HERE,"../reports/regional-literary-source-lead-audit-2026-12-15.json");
function invariant(v,m){if(!v)throw new Error("DATA-30 regional source audit: "+m);}
export function auditRegionalLiterarySourceLeads({regional,eltec,multilingualClassics,wikisource,targetCatalog}){
 invariant(regional?.schemaVersion==="1.0.0"&&regional?.catalogId==="DATA30-REGIONAL-LITERARY-SOURCE-LEADS"&&regional.targetRegistryId==="AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97","regional source lead catalog is invalid.");
 invariant(eltec?.catalogId==="DATA30-ELTEC-ROM-METADATA-CANDIDATES"&&eltec?.targetRegistryId===regional.targetRegistryId&&eltec?.upstream?.repository==="COST-ELTeC/ELTeC-rom","ELTeC-Rom candidate catalog is invalid.");
 invariant(multilingualClassics?.catalogId==="DATA30-MULTILINGUAL-CLASSICS-METADATA-CANDIDATES","multilingual classics candidate catalog is missing.");
 invariant(Array.isArray(regional.sourceLeads)&&regional.sourceLeads.length===3,"expected Indonesian, Romanian and Danish source leads.");
 const allowed=new Set(targetCatalog.targets.map(x=>x.languageTag)),baseCodes=new Set(targetCatalog.packages.keys());
 const byId=new Map(regional.sourceLeads.map(x=>[x.sourceId,x])),id=byId.get("wikimedia-wikisource-azab-dan-sengsara"),ro=byId.get("eltec-rom-v0.9.0"),da=byId.get("royal-danish-library-adl");
 invariant(id&&ro&&da,"one or more low-coverage language source leads are missing.");
 invariant(id.baseLanguage==="id"&&id.languageTag==="id"&&allowed.has("id")&&id.pageId===6930&&id.revisionId===26589&&
  id.workRightsStatus==="approved-in-Brazil-by-assistant-AI-review"&&id.transcriptionLicense==="CC-BY-SA-4.0"&&
  id.reviewStatus==="approved-for-acquisition-not-downloaded"&&id.sourceTextDownloaded===false&&id.trainingAuthorized===false,
  "Indonesian Wikisource work pin, rights review or not-downloaded state is invalid.");
 const idPage=wikisource.pages.find(p=>p.baseLanguage==="id"&&p.languageTag==="id"&&p.pageTitle==="Azab dan Sengsara/Bab 1");
 invariant(idPage&&idPage.expectedPageId===id.pageId&&idPage.expectedRevisionId===id.revisionId&&idPage.rightsReview?.status==="approved"&&
  idPage.rightsReview?.jurisdiction==="Brazil"&&idPage.expectedTranscriptionLicenseId==="cc-by-sa-4.0"&&
  /no revisión humana independiente/u.test(idPage.rightsReview.reviewBasis),
  "Indonesian source lead does not match the reviewed Wikisource manifest record.");
 invariant(ro.baseLanguage==="ro"&&ro.languageTag==="ro"&&allowed.has("ro")&&ro.formalReleaseTag==="v0.9.0"&&
  ro.formalReleaseWorks===95&&ro.masterSnapshotFiles===100&&ro.masterOnlyFiles===5&&ro.knownAuthorDeathYears===8&&
  ro.unknownAuthorDeathYears===92&&ro.headerReviewFileCount===8&&ro.additionalTeiHeaderDeathYears===1&&ro.independentlyVerifiedAuthorDeathYears===8&&ro.unresolvedKnownDeathYears===1&&ro.unreviewedMissingMetadataDeathYears===91&&ro.acquisitionApprovedWorks===5&&ro.acquisitionHeldReviewedWorks===3&&ro.sourceTextFetchedTransientlyForHeaderReview===true&&ro.fullTextPersistedToProject===false&&ro.sourceTextDownloaded===false&&ro.trainingAuthorized===false&&
  ro.reviewStatus==="metadata-pinned-awaiting-Brazil-per-work-review","Romanian ELTeC-Rom lead must remain metadata-only and rights-held.");
 invariant(eltec.discovery?.candidateCount===100&&eltec.discovery?.formalReleaseCount===95&&eltec.discovery?.masterOnlyCount===5&&
  eltec.discovery?.knownAuthorDeathYears===8&&eltec.discovery?.missingAuthorDeathYears===92&&eltec.discovery?.additionalTeiHeaderDeathYears===1&&eltec.discovery?.candidateAuthorDeathYearsAfterHeaderReview===9&&eltec.discovery?.independentlyVerifiedAuthorDeathYears===8&&eltec.discovery?.unresolvedKnownAuthorDeathYears===1&&eltec.discovery?.unreviewedMissingMetadataDeathYears===91&&eltec.discovery?.headerReviewFileCount===8&&eltec.discovery?.sourceTextFetchedTransientlyForHeaderReview===true&&eltec.discovery?.fullTextPersistedToProject===false&&eltec.discovery?.acquisitionApprovedWorks===5&&
  eltec.discovery?.formalReleaseWordCount===5617353&&eltec.discovery?.sourceTextDownloaded===false&&eltec.discovery?.trainingAuthorized===false,
  "ELTeC-Rom aggregate metadata does not reconcile.");
 invariant(eltec.upstream?.textualMarkupLicense==="CC-BY-4.0"&&eltec.upstream?.workRightsJurisdiction==="not specified in the collection README"&&
  eltec.rightsPolicy?.jurisdictionForNextReview==="Brazil","ELTeC-Rom must keep work rights and markup license separate.");
 const release=eltec.upstream.formalReleaseCommit,master=eltec.upstream.masterSnapshotCommit;
 const ids=new Set(),paths=new Set(),blobs=new Set();let formal=0,masterOnly=0,known=0,headerReviewed=0,words=0;
 for(const [i,c] of eltec.candidates.entries()){
  const where="ELTeC candidate "+(i+1);
  invariant(c&&typeof c.candidateId==="string"&&!ids.has(c.candidateId),where+" has a missing or duplicate ID.");ids.add(c.candidateId);
  invariant(c.baseLanguage==="ro"&&c.languageTag==="ro"&&allowed.has(c.languageTag),where+" does not use the exact Romanian target tag.");
  invariant(typeof c.filePath==="string"&&/^level1\/ROM\d{3}\.xml$/u.test(c.filePath)&&!paths.has(c.filePath),where+" has an unsafe or duplicate file path.");paths.add(c.filePath);
  invariant(/^[a-f0-9]{40}$/u.test(c.sourceGitBlobSha1??"")&&!blobs.has(c.sourceGitBlobSha1)&&Number.isSafeInteger(c.fileBytes)&&c.fileBytes>0,
   where+" has an invalid or duplicate pinned file blob.");blobs.add(c.sourceGitBlobSha1);
  invariant(Number.isSafeInteger(c.wordCount)&&c.wordCount>0&&Number.isSafeInteger(c.referenceYear)&&c.referenceYear>=1840&&c.referenceYear<=1920&&
   typeof c.title==="string"&&c.title.trim().length>0&&typeof c.author==="string"&&c.author.trim().length>0,
   where+" has incomplete title, author, date or size metadata.");
  if(c.authorDeathYear===null)invariant(c.authorDeathYearEvidenceStatus==="missing-in-upstream-metadata",where+" does not mark missing author death metadata.");
  else if(c.authorDeathYearEvidenceStatus==="present-in-upstream-metadata"){
   invariant(Number.isSafeInteger(c.authorDeathYear),where+" has invalid upstream author death metadata.");known++;
  }else if(c.authorDeathYearEvidenceStatus==="present-in-tei-header"){
   invariant(Number.isSafeInteger(c.authorDeathYear)&&c.teiHeaderReview?.headerOnlyMetadataExtracted===true&&
    c.teiHeaderReview?.sourceTextFetchedTransiently===true&&c.teiHeaderReview?.fullTextPersistedToProject===false&&
    c.authorDeathYearIndependentReview?.status==="verified"&&c.authorDeathYearIndependentReview?.deathYear===c.authorDeathYear,
    where+" has invalid or unverified transient TEI-header author death metadata.");
   headerReviewed++;
  }else invariant(false,where+" has an unrecognized author death metadata evidence status.");
  invariant(c.trainingAuthorized===false&&typeof c.trainingDecision==="string"&&c.trainingDecision.startsWith("hold-"),
   where+" bypasses the Brazilian rights or release hold.");
  if(c.releaseStatus==="included-in-v0.9.0-formal-release"){invariant(c.sourceCommit===release,where+" is not pinned to the formal release commit.");formal++;words+=c.wordCount;}
  else{invariant(c.releaseStatus==="master-only-not-in-v0.9.0-formal-release"&&c.sourceCommit===master&&
   c.trainingDecision==="hold-unreleased-master-snapshot-and-brazil-rights-review",where+" is an unrecognized master-only record.");masterOnly++;}
 }
 invariant(ids.size===100&&formal===95&&masterOnly===5&&known===8&&headerReviewed===1&&words===5617353&&
  eltec.discovery?.knownAuthorDeathYears===known&&eltec.discovery?.additionalTeiHeaderDeathYears===headerReviewed&&
  eltec.discovery?.candidateAuthorDeathYearsAfterHeaderReview===known+headerReviewed&&
  eltec.discovery?.independentlyVerifiedAuthorDeathYears===8&&eltec.discovery?.unresolvedKnownAuthorDeathYears===1&&
  eltec.discovery?.unreviewedMissingMetadataDeathYears===91,
  "ELTeC-Rom file inventory, upstream versus transient header dates, release split or word count do not reconcile.");
 invariant(da.baseLanguage==="da"&&da.languageTag==="da"&&allowed.has("da")&&da.workCount===156&&da.authorCount===78&&
  JSON.stringify(da.publicationYearRange)==="[1851,1945]"&&da.format==="TEI P5"&&da.perWorkMetadataPinned===false&&
  da.licenseId===null&&da.rightsMark==="PDM-1.0"&&da.rightsMarkUrl==="http://creativecommons.org/publicdomain/mark/1.0/"&&da.sourceTextDownloaded===false&&da.trainingAuthorized===false&&
  da.reviewStatus==="dataset-lead-awaiting-file-level-manifest-and-Brazil-per-work-review",
  "Danish ADL lead must remain dataset-level only; do not infer CC0 or regional tags.");
 invariant(multilingualClassics.discovery?.candidateCount===96&&multilingualClassics.discovery?.exactTargetLocaleCandidateCount===35&&
  multilingualClassics.discovery?.representedBaseLanguages?.length===27,"multilingual classics candidate baseline changed; refresh the union audit.");
 const coveredBase=new Set([...multilingualClassics.discovery.representedBaseLanguages,id.baseLanguage,ro.baseLanguage,da.baseLanguage]);
 const coveredTags=new Set([...multilingualClassics.discovery.coveredExactTargetTags,id.languageTag,ro.languageTag,da.languageTag]);
 const missing=[...baseCodes].filter(x=>!coveredBase.has(x));
 const uncovered=targetCatalog.targets.map(x=>x.languageTag).filter(x=>!coveredTags.has(x));
 invariant(missing.length===0&&coveredBase.size===30&&coveredTags.size===38&&uncovered.length===59,
  "regional source union no longer reconciles to 30/30 base languages and 38/97 exact tags.");
 invariant(regional.sourceTextDownloaded===false&&regional.sourceTextFetchedTransientlyForHeaderReview===true&&regional.fullTextPersistedToProject===false&&regional.trainingAuthorized===false&&regional.ownedCorpusEffect==="none",
  "regional discovery must not claim text acquisition, training or owned-corpus admission.");
 return {schemaVersion:"1.0.0",reportId:"DATA30-REGIONAL-LITERARY-SOURCE-LEAD-AUDIT",
  status:"30-base-languages-have-at-least-one-source-lead;-variant-coverage-incomplete",
  representedBaseLanguageCount:coveredBase.size,targetBaseLanguageCount:30,representedExactTargetTagCount:coveredTags.size,
  targetVariantCount:targetCatalog.targetVariantCount,uncoveredExactTargetTagCount:uncovered.length,missingBaseLanguages:missing,
  uncoveredExactTargetTags:uncovered,sourceCounts:{multilingualClassicsCandidateWorks:multilingualClassics.candidates.length,
   eltecRomanianCandidates:eltec.candidates.length,eltecFormalReleaseWorks:formal,eltecMasterOnlyFiles:masterOnly,
   eltecKnownAuthorDeathYears:known,eltecUnknownAuthorDeathYears:eltec.candidates.length-known,
   eltecHeaderReviewedAuthorDeathYears:headerReviewed,eltecCandidateAuthorDeathYearsAfterHeaderReview:known+headerReviewed,
   eltecUnreviewedMissingMetadataDeathYears:eltec.discovery.unreviewedMissingMetadataDeathYears,eltecFormalReleaseWordCount:words,
   danishAdlWorkLeadCount:da.workCount,danishAdlAuthorLeadCount:da.authorCount,indonesianApprovedForAcquisitionWorks:1},
  coveredBaseLanguages:[...coveredBase].sort(),coveredExactTargetTags:[...coveredTags].sort(),
  sourceTextDownloaded:false,trainingAuthorized:false,ownedCorpusEffect:"none"};
}
async function main(){
 const [regional,eltec,multilingualClassics,wikisource,targetCatalog]=await Promise.all([
  readFile(resolve(DATA,"regional-literary-source-leads-2026-12-15.json"),"utf8").then(JSON.parse),
  readFile(resolve(DATA,"eltec-rom-metadata-candidate-catalog-2026-12-15.json"),"utf8").then(JSON.parse),
  readFile(resolve(DATA,"multilingual-classics-metadata-candidate-catalog-2026-12-15.json"),"utf8").then(JSON.parse),
  readFile(resolve(DATA,"wikisource-ai-review-manifest-2026-12-08.json"),"utf8").then(JSON.parse),loadArea2SourceCorpusTargetCatalog()]);
 const report=auditRegionalLiterarySourceLeads({regional,eltec,multilingualClassics,wikisource,targetCatalog});
 const path=resolve(process.argv[2]??DEFAULT_REPORT);await mkdir(dirname(path),{recursive:true});
 await writeFile(path,JSON.stringify(report,null,2)+"\n","utf8");
 process.stdout.write(JSON.stringify({status:report.status,baseLanguages:report.representedBaseLanguageCount+"/30",
  exactVariantTags:report.representedExactTargetTagCount+"/97",uncoveredExactTargetTagCount:report.uncoveredExactTargetTagCount,
  sourceCounts:report.sourceCounts},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(error=>{process.stderr.write(String(error?.stack??error)+"\n");process.exitCode=1;});
