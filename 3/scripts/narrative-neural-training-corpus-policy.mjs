/**
 * Enforces the current COMPRENSIÓN-30 policy for the DATA-77 training job.
 * External corpora are not admitted into this training/evaluation pipeline.
 */
export function createProjectOriginalOnlyAdmission(externalPackagePath) {
  if (externalPackagePath !== undefined && externalPackagePath !== null &&
      String(externalPackagePath).trim().length > 0) {
    throw new Error(
      "La política vigente de COMPRENSIÓN-30 prohíbe cargar corpus externos en este pipeline; solo se admite DATA-77 original."
    );
  }
  return Object.freeze({
    examples: Object.freeze([]),
    report: null
  });
}


/** Human-only gate: AI-assisted drafts are not training corpus. */
export function assessProjectOriginalHumanAuthoredCorpus(documents) {
  if (!Array.isArray(documents) || documents.length === 0) return Object.freeze({authorized:false,documents:0,rejected:0,reasons:Object.freeze(["empty-or-invalid-corpus"])});
  const reasons=new Set(); let rejected=0;
  for (const document of documents) {
    const valid=!!document && document.datasetId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" &&
      document.authorshipClass==="human-authored-original-project-writing" && document.humanAuthored===true &&
      document.origin==="project-created" && document.thirdPartyContentUsed===false && document.translationSource===null &&
      typeof document.creatorReference==="string" && /^human:[A-Za-z0-9._:-]{3,128}$/u.test(document.creatorReference) &&
      document.rightsVerified===true && typeof document.rightsEvidenceUrl==="string" && /^https:\/\//u.test(document.rightsEvidenceUrl);
    if (!valid) {
      rejected++;
      if (!document || document.humanAuthored!==true || document.authorshipClass!=="human-authored-original-project-writing") reasons.add("not-verified-human-authored");
      if (document?.thirdPartyContentUsed!==false || document?.translationSource!==null) reasons.add("third-party-or-translation-content");
      if (typeof document?.creatorReference!=="string" || !/^human:[A-Za-z0-9._:-]{3,128}$/u.test(document.creatorReference)) reasons.add("missing-human-creator-reference");
      if (document?.rightsVerified!==true || typeof document?.rightsEvidenceUrl!=="string" || !/^https:\/\//u.test(document.rightsEvidenceUrl)) reasons.add("missing-per-document-rights-evidence");
      if (document?.datasetId!=="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" || document?.origin!=="project-created") reasons.add("wrong-dataset-or-origin");
    }
  }
  return Object.freeze({authorized:rejected===0,documents:documents.length,rejected,reasons:Object.freeze([...reasons].sort())});
}
