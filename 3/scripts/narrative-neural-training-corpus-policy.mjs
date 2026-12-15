export function assessProjectOriginalHumanAuthoredCorpus(documents) {
  if (!Array.isArray(documents) || documents.length === 0) return Object.freeze({authorized:false,documents:0,rejected:0,reasons:Object.freeze(["empty-or-invalid-corpus"])});
  const reasons=new Set(); let rejected=0;
  for (const d of documents) {
    const valid=!!d && d.datasetId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" &&
      d.authorshipClass==="human-authored-original-project-writing" && d.humanAuthored===true &&
      d.origin==="project-created" && d.thirdPartyContentUsed===false && d.translationSource===null &&
      typeof d.creatorReference==="string" && /^human:[A-Za-z0-9._:-]{3,128}$/u.test(d.creatorReference) &&
      d.rightsVerified===true && typeof d.rightsEvidenceUrl==="string" && /^https:\/\//u.test(d.rightsEvidenceUrl);
    if (!valid) {
      rejected++;
      if (!d || d.humanAuthored!==true || d.authorshipClass!=="human-authored-original-project-writing") reasons.add("not-verified-human-authored");
      if (d?.thirdPartyContentUsed!==false || d?.translationSource!==null) reasons.add("third-party-or-translation-content");
      if (typeof d?.creatorReference!=="string" || !/^human:[A-Za-z0-9._:-]{3,128}$/u.test(d.creatorReference)) reasons.add("missing-human-creator-reference");
      if (d?.rightsVerified!==true || typeof d?.rightsEvidenceUrl!=="string" || !/^https:\/\//u.test(d.rightsEvidenceUrl)) reasons.add("missing-per-document-rights-evidence");
    }
  }
  return Object.freeze({authorized:rejected===0,documents:documents.length,rejected,reasons:Object.freeze([...reasons].sort())});
}
