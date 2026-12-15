#!/usr/bin/env node
import {readFile} from "node:fs/promises";import {dirname,resolve} from "node:path";import {fileURLToPath} from "node:url";
const HERE=dirname(fileURLToPath(import.meta.url)),DATA=resolve(HERE,"../data/source-corpus-intake");
function invariant(v,m){if(!v)throw new Error("ELTeC rights manifest audit: "+m);}
export function auditEltecRomRightsReviewedAcquisition({manifest,catalog}){
 invariant(manifest?.manifestId==="DATA30-ELTEC-ROM-RIGHTS-REVIEWED-ACQUISITION"&&manifest.entries?.length===5&&manifest.heldCandidates?.length===4,"expected five approved entries and four holds.");
 invariant(manifest.headerReviewFiles===8&&manifest.sourceTextFetchedTransientlyForHeaderReview===true&&manifest.fullTextPersistedToProject===false&&manifest.trainingPolicy?.trainingAuthorized===false,"header review must remain transient and training disabled.");
 const expected=new Set(["eltec-rom:ROM045","eltec-rom:ROM044","eltec-rom:ROM036","eltec-rom:ROM004","eltec-rom:ROM073"]),release=catalog.upstream.formalReleaseCommit;
 for(const e of manifest.entries){const c=catalog.candidates.find(x=>x.candidateId===e.candidateId);
  invariant(expected.has(e.candidateId)&&c&&e.acquisitionAuthorized===true&&e.trainingAuthorized===false&&c.acquisitionAuthorized===true&&c.trainingAuthorized===false&&
   e.sourceCommit===release&&c.sourceCommit===release&&e.sourceGitBlobSha1===c.sourceGitBlobSha1&&e.fileBytes===c.fileBytes&&
   /^[a-f0-9]{40}$/u.test(e.sourceGitBlobSha1)&&e.sourceRawUrl.endsWith(e.filePath)&&e.markupLicense==="CC-BY-4.0"&&e.attributionRequired===true&&
   e.workRightsBrazilStatus==="public-domain-under-life-plus-70"&&e.publicDomainSinceBrazil===e.authorDeathYear+71&&(e.editorDeathYear?e.editorialLayerPublicDomainSinceBrazil===e.editorDeathYear+71&&e.editionRightsClearSinceBrazil===Math.max(e.publicDomainSinceBrazil,e.editorialLayerPublicDomainSinceBrazil):e.editionRightsClearSinceBrazil===e.publicDomainSinceBrazil),
   "entry "+e.candidateId+" fails exact pin, Brazil term, license or training gate.");}
 invariant([...expected].every(id=>manifest.entries.some(e=>e.candidateId===id))&&manifest.heldCandidates.every(e=>e.acquisitionAuthorized===false&&e.trainingAuthorized===false),
  "manifest has missing approved work or unsafe held candidate.");
 const s=catalog.candidates.find(x=>x.candidateId==="eltec-rom:ROM073"),p=catalog.candidates.find(x=>x.candidateId==="eltec-rom:ROM047");
 invariant(s?.authorDeathYear===1925&&s?.authorDeathYearEvidenceStatus==="present-in-tei-header"&&
  p?.authorDeathYearIndependentReview?.status==="unresolved-conflicting-biographical-lead"&&p?.acquisitionAuthorized===false,
  "Slavici TEI-header date or Spiru Prasin hold is missing.");
 return {approvedForPrivateAcquisition:manifest.entries.length,heldCandidates:manifest.heldCandidates.length,headerReviewFiles:8,
  trainingAuthorized:false,fullTextPersistedToProject:false,approvedIds:[...expected].sort()};
}
async function main(){const [manifest,catalog]=await Promise.all([
 readFile(resolve(DATA,"eltec-rom-rights-reviewed-acquisition-manifest-2026-12-15.json"),"utf8").then(JSON.parse),
 readFile(resolve(DATA,"eltec-rom-metadata-candidate-catalog-2026-12-15.json"),"utf8").then(JSON.parse)]);
 process.stdout.write(JSON.stringify(auditEltecRomRightsReviewedAcquisition({manifest,catalog}),null,2)+"\n");}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{process.stderr.write(String(e?.stack??e)+"\n");process.exitCode=1;});
