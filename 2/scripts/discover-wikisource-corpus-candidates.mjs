#!/usr/bin/env node
/** Metadata-only discovery of exact Wikisource page/revision/license pins.
 * No page HTML or source text is fetched. Results are candidates, never rights approval.
 */
export const CANDIDATES = Object.freeze([
  { baseLanguage:"ta", languageTag:"ta", sourceEdition:"ta", pageTitle:"ஆத்திசூடி", workTitle:"ஆத்திசூடி", creator:"ஔவையார்", evidenceUrl:"https://ta.wikisource.org/wiki/ஆத்திசூடி" },
  { baseLanguage:"bn", languageTag:"bn", sourceEdition:"bn", pageTitle:"দুর্গেশনন্দিনী/প্রথম খণ্ড/প্রথম পরিচ্ছেদ", workTitle:"দুর্গেশনন্দিনী (1924 edition)", creator:"বঙ্কিমচন্দ্র চট্টোপাধ্যায়", evidenceUrl:"https://bn.wikisource.org/wiki/দুর্গেশনন্দিনী/প্রথম_খণ্ড/প্রথম_পরিচ্ছেদ" },
  { baseLanguage:"hi", languageTag:"hi", sourceEdition:"hi", pageTitle:"गो-दान", workTitle:"गोदान (first edition 1936)", creator:"प्रेमचंद", evidenceUrl:"https://hi.wikisource.org/wiki/गो-दान" }
]);
const MAX_BYTES=2*1024*1024;
function invariant(value,message){if(!value)throw new Error("Wikisource candidate discovery: "+message);}
export function normalizeCandidateMetadata(candidate, payload){
  invariant(candidate && /^[a-z]{2,3}$/u.test(candidate.baseLanguage) &&
    candidate.languageTag===candidate.baseLanguage && candidate.sourceEdition===candidate.baseLanguage,
    "candidate must use an exact base-language edition.");
  invariant(payload && Number.isSafeInteger(Number(payload.id)) && Number(payload.id)>0 &&
    typeof payload.title==="string" && typeof payload.latest?.id==="number" &&
    Number.isSafeInteger(payload.latest.id) && payload.latest.id>0 &&
    typeof payload.latest.timestamp==="string" && !Number.isNaN(Date.parse(payload.latest.timestamp)),
    "page metadata is incomplete.");
  const licenseUrl=payload.license?.url;
  let licenseId="unknown";
  if(typeof licenseUrl==="string"){
    const match=licenseUrl.match(/^https:\/\/creativecommons\.org\/licenses\/(by-sa|by|zero)\/([0-9]+(?:\.[0-9]+)?)(?:\/|$)/iu);
    if(match) licenseId=((match[1].toLowerCase()==="zero"?"cc0":"cc-"+match[1].toLowerCase())+"-"+match[2]).toLowerCase();
  }
  return {
    baseLanguage:candidate.baseLanguage, languageTag:candidate.languageTag,
    sourceEdition:candidate.sourceEdition, pageTitle:payload.title,
    workTitle:candidate.workTitle, creator:candidate.creator,
    evidenceUrl:candidate.evidenceUrl, expectedPageId:Number(payload.id),
    expectedRevisionId:payload.latest.id, revisionTimestamp:payload.latest.timestamp,
    transcriptionLicenseId:licenseId, transcriptionLicenseUrl:licenseUrl??null,
    contentModel:payload.content_model??null,
    status:"metadata-candidate-not-rights-reviewed"
  };
}
export async function discoverWikisourceCandidates({fetchImpl=fetch,candidates=CANDIDATES}={}){
  invariant(typeof fetchImpl==="function" && Array.isArray(candidates) && candidates.length>0 && candidates.length<=20,
    "invalid discovery arguments.");
  const results=[];
  for(const candidate of candidates){
    const url=new URL("/w/rest.php/v1/page/"+encodeURIComponent(candidate.pageTitle)+"/bare",
      "https://"+candidate.sourceEdition+".wikisource.org");
    const response=await fetchImpl(url,{headers:{
      "Accept":"application/json",
      "User-Agent":"DATA-30-Wikisource-Candidate-Discovery/1.0"
    }});
    invariant(response?.ok===true,"MediaWiki API HTTP "+response?.status+" for "+candidate.pageTitle);
    const text=await response.text();
    invariant(Buffer.byteLength(text,"utf8")<=MAX_BYTES,"metadata response exceeds size limit.");
    let payload;try{payload=JSON.parse(text);}catch{throw new Error("invalid MediaWiki JSON for "+candidate.pageTitle);}
    results.push(normalizeCandidateMetadata(candidate,payload));
  }
  return {
    schemaVersion:"1.0.0",datasetId:"wikimedia-wikisource",
    status:"metadata-only-candidate-discovery",
    sourceTextDownloaded:false,htmlDownloaded:false,rightsApproved:false,
    candidates:results,
    counts:{candidatePages:results.length,baseLanguages:new Set(results.map(x=>x.baseLanguage)).size,
      recognizedTranscriptionLicenses:results.filter(x=>x.transcriptionLicenseId!=="unknown").length}
  };
}
if(process.argv[1] && new URL(import.meta.url).pathname===process.argv[1]){
  const report=await discoverWikisourceCandidates();
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
}
