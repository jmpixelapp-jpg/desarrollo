import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { auditExternalTrainingCoverage } from "../scripts/audit-external-training-coverage.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";


function createWikisourceRecord({datasetVersion,languageTag,sourceRecordId,pageId,revisionId,text,variant=false,reviewMethod="human-native-language-review"}){
  const baseLanguage=languageTag.split("-")[0]==="nb"||languageTag.split("-")[0]==="nn"
    ?"no":languageTag.split("-")[0];
  const sourceEdition=baseLanguage==="no"&&languageTag.startsWith("nb")?"nb":baseLanguage;
  const sourceUrl="https://"+sourceEdition+".wikisource.org/wiki/"+sourceRecordId.replaceAll("-","_");
  const workLicenseEvidenceUrl=sourceUrl;
  const textSha256=createHash("sha256").update(text,"utf8").digest("hex");
  const assistantAiReview=reviewMethod==="assistant-ai-locale-evidence-review";
  const variantReview=variant?{
    status:"approved",languageTag,method:reviewMethod,
    reviewerReference:assistantAiReview?"assistant-ai":"native-reviewer-001",reviewedAt:"2026-12-04",
    evidenceUrl:sourceUrl,evidenceReference:"variant-review-001",
    ...(assistantAiReview?{sourceEdition,sourceEditionLanguageTag:languageTag,confidence:"high",jurisdiction:"United States",reviewBasis:"Exact source-edition metadata and per-work lexical and orthographic evidence support the declared locale."}:{})
  }:null;
  return {
    schemaVersion:"1.0.0",
    documentId:"wikimedia-wikisource-"+datasetVersion+"-"+sourceRecordId,
    datasetId:"wikimedia-wikisource",datasetVersion,baseLanguage,languageTag,
    languageTagWasExplicit:true,sourceLanguageCode:baseLanguage,
    sourceDateModified:"2026-12-03T10:00:00Z",textType:"document",
    collection:"wikisource-page-html-extract",
    title:"Reviewed Work "+sourceRecordId,creator:"Example Author",
    sourceRecordId,sourceUrl,license:"cc0-1.0",attributionRequired:false,
    attribution:null,textSha256,speakerMetadataIncluded:false,audioIncluded:false,text,
    wikisource:{
      pageId,revisionId,revisionTimestamp:"2026-12-03T10:00:00Z",
      canonicalTitle:"Reviewed Work "+sourceRecordId,contentModel:"wikitext",
      platformLicenseTitle:"CC0 1.0",platformLicenseUrl:"https://creativecommons.org/publicdomain/zero/1.0/",
      platformLicenseId:"cc0-1.0",workLicense:"public-domain",workLicenseEvidenceUrl,
      transcriptionLicense:"cc0-1.0",transcriptionLicenseEvidence:"mediawiki-rest-page-license-metadata",
      rightsReview:{
        status:"approved",jurisdiction:"United States",reviewerReference:"rights-reviewer-001",
        reviewedAt:"2026-12-04",evidenceUrl:sourceUrl,evidenceReference:"rights-evidence-001"
      },
      sourceEdition,variantReview,
      variantReviewAssurance:variant?(assistantAiReview?
        "assistant-ai-locale-reviewed-not-human-speaker-certification":"operator-attested-not-authenticated"):"not-applicable-base-tag",
      extractionMethod:"mediawiki-rest-html-to-plain-text",
      extractorVersion:"0.2.0",codePointCount:Array.from(text).length
    }
  };
}

async function writeWikisourcePreparedCorpus(privateRoot, records, datasetVersion = "2026-12-04") {
  const preparedPath = resolve(privateRoot, "wikimedia-wikisource", datasetVersion, "prepared-training.jsonl");
  await mkdir(dirname(preparedPath), { recursive: true });
  await writeFile(preparedPath, records.map(record => JSON.stringify(record)).join("\n") + "\n", "utf8");
  return preparedPath;
}

async function writeCommonCorpusReceipt(folder){
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const representedTags=["en","en-US","pt-BR","no","nb","nn"];
  const missingTargetLanguageTags=catalog.targets.map(item=>item.languageTag)
    .filter(tag=>!representedTags.includes(tag)).sort();
  const report={
    datasetId:"pleias-common-corpus",
    datasetVersion:"2026-12-03-test",
    datasetUrl:"https://huggingface.co/datasets/PleIAs/common_corpus",
    acceptedDocuments:6,
    rejectedDocuments:1,
    duplicateTexts:1,
    inputRecords:8,
    languageCount:3,
    languages:{en:2,pt:1,no:3},
    languageTags:{en:1,"en-US":1,"pt-BR":1,no:1,nb:1,nn:1},
    targetLanguageTagCount:97,
    representedTargetLanguageTagCount:6,
    missingTargetLanguageTags,
    explicitLanguageTagDocuments:5,
    explicitRegionalVariantDocuments:4,
    baseLanguageFallbackDocuments:1,
    licenses:{"public-domain":1,"cc0-1.0":2,"cc-by-4.0":1,"odc-by-1.0":2},
    attributionRequiredDocuments:3,
    audioIncluded:false,
    speakerIdentifiersIncluded:false,
    demographicMetadataIncluded:false,
    sourceTextIncludedInReport:false,
    trainingOnly:true,
    gateEffect:"none",
    data30InventoryEffect:"none",
    productCorpusEffect:"none"
  };
  const privateRoot=resolve(folder,".private-training-corpus");
  const reportPath=resolve(privateRoot,"pleias-common-corpus",report.datasetVersion,"preparation-report.json");
  await mkdir(dirname(reportPath),{recursive:true});
  await writeFile(reportPath,JSON.stringify(report,null,2),"utf8");
  return {privateRoot,reportPath,report};
}

test("mide la brecha Tatoeba, Common Voice y Common Corpus para catálogo 30/97", async () => {
  const report = await auditExternalTrainingCoverage({ writeReport: false });
  const tatoeba = report.sources.find(item => item.datasetId === "tatoeba-cc0");
  const commonVoice = report.sources.find(item => item.datasetId === "mozilla-common-voice");
  assert.equal(report.target.baseLanguageCount, 30);
  assert.equal(report.target.targetVariantCount, 97);
  assert.equal(tatoeba.acceptedDocuments, 86952);
  assert.equal(tatoeba.rejectedDocuments, 475361);
  assert.equal(tatoeba.duplicateTexts, 0);
  assert.equal(tatoeba.sourceBytes, 41873338);
  assert.equal(tatoeba.representedLanguages, 20);
  assert.deepEqual(tatoeba.sentencesByBaseLanguage, {
    ar: 2, bn: 7151, cs: 4, da: 34, de: 46, el: 0, en: 41514, es: 37,
    fa: 0, fr: 14202, he: 27, hi: 57, id: 0, it: 19, ja: 2, ko: 0,
    nl: 50, no: 5, pl: 57, pt: 17, ro: 0, ru: 23126, sv: 208, ta: 0,
    th: 0, tr: 0, uk: 393, ur: 0, vi: 0, zh: 1
  });
  assert.equal(tatoeba.volumeStatusByBaseLanguage.en, "trained-provisional");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.bn, "trained-provisional");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.ja, "low-volume");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.zh, "low-volume");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.th, "absent");
  assert.equal(tatoeba.trainingEligibilityRule, "trainDocuments >= 10 && trainCodePoints >= 10000");
  assert.equal(tatoeba.modelEvaluation.status, "evaluated-provisional");
  assert.equal(tatoeba.modelEvaluation.overall.evaluatedDocuments, 8658);
  assert.equal(tatoeba.modelEvaluation.overall.correctTop1, 8492);
  assert.equal(tatoeba.modelEvaluation.overall.top1Accuracy, 0.980827);
  assert.equal(tatoeba.modelEvaluation.overall.macroAverageTop1Accuracy, 0.985904);
  assert.equal(tatoeba.modelEvaluation.byLanguage.bn.top1Accuracy, 1);
  assert.equal(tatoeba.modelEvaluation.byLanguage.en.top1Accuracy, 0.99902);
  assert.equal(tatoeba.modelEvaluation.byLanguage.fr.top1Accuracy, 1);
  assert.equal(tatoeba.modelEvaluation.byLanguage.ru.top1Accuracy, 0.930502);
  assert.equal(tatoeba.modelEvaluation.byLanguage.uk.top1Accuracy, 1);
  assert.equal(tatoeba.provisionalOnly, true);
  assert.equal(tatoeba.trainedLanguageCount, 5);
  assert.equal(tatoeba.lowVolumeLanguageCount, 15);
  assert.equal(tatoeba.absentLanguageCount, 10);
  assert.equal(tatoeba.trainedBaseLanguages.length + tatoeba.lowVolumeBaseLanguages.length +
    tatoeba.absentBaseLanguages.length, 30);
  assert.equal(commonVoice.importStatus, "awaiting-local-data-collective-download");
  assert.equal(commonVoice.acceptedDocuments, 0);
  assert.equal(commonVoice.representedLanguages, 0);
  assert.equal(commonVoice.missingLanguageCount, 30);
  assert.equal(commonVoice.missingTagCount, 97);
  assert.equal(commonVoice.missingBaseLanguages.length, 30);
  assert.equal(commonVoice.missingTargetTags.length, 97);
  const commonCorpus = report.sources.find(item => item.datasetId === "pleias-common-corpus");
  const wikisource = report.sources.find(item => item.datasetId === "wikimedia-wikisource");
  assert.equal(wikisource.importStatus, "awaiting-local-rights-reviewed-preparations");
  assert.equal(wikisource.acceptedDocuments, 0);
  assert.equal(wikisource.missingTagCount, 97);
  assert.equal(commonCorpus.importStatus, "awaiting-private-preparation-report");
  assert.equal(commonCorpus.acceptedDocuments, 0);
  assert.equal(commonCorpus.representedLanguageCount, 0);
  assert.equal(commonCorpus.missingLanguageCount, 30);
  assert.equal(commonCorpus.missingTagCount, 97);
  const matrix = report.sourceCoverageMatrix;
  assert.equal(matrix.semantics.sourcesAreNotInterchangeable, true);
  assert.equal(matrix.semantics.tatoebaCountsAreBaseLanguageOnly, true);
  assert.equal(matrix.semantics.commonVoiceCatalogueEvidenceDoesNotMeanDownloadedOrImported, true);
  assert.equal(matrix.byBaseLanguage.length, 30);
  assert.equal(matrix.byTargetTag.length, 97);
  assert.equal(matrix.summary.tatoebaBaseLanguagesWithDocuments, 20);
  assert.equal(matrix.summary.tatoebaBaseLanguagesWithProvisionalProfiles, 5);
  assert.equal(matrix.summary.tatoebaBaseLanguagesBelowTrainingVolume, 15);
  assert.equal(matrix.summary.tatoebaBaseLanguagesAbsentFromTatoeba, 10);
  assert.deepEqual(matrix.summary.commonVoiceIndividualDatasetPageTags, ["th"]);
  assert.deepEqual(matrix.summary.commonVoiceCatalogueListingOnlyTags, ["nb-NO", "nn-NO"]);
  assert.deepEqual(matrix.summary.commonVoiceLocallyImportedTags, []);
  assert.equal(matrix.summary.pleiasExactTagDocumentCount, 0);
  const thai = matrix.byBaseLanguage.find(item => item.baseLanguage === "th");
  assert.equal(thai.tatoeba.volumeStatus, "absent");
  assert.deepEqual(thai.commonVoice.individualDatasetPageTags, ["th"]);
  assert.equal(thai.commonVoice.presentInLocalImportReceipt, false);
  const korean = matrix.byBaseLanguage.find(item => item.baseLanguage === "ko");
  assert.equal(korean.tatoeba.acceptedSentenceDocuments, 0);
  assert.equal(korean.tatoeba.volumeStatus, "absent");
  const regionalNorwegian = matrix.byTargetTag.find(item => item.languageTag === "nb-NO");
  assert.equal(regionalNorwegian.tatoeba.baseLanguageSentenceDocuments, 5);
  assert.equal(regionalNorwegian.tatoeba.tagSpecificSentenceDocuments, null);
  assert.equal(regionalNorwegian.commonVoice.releaseEvidenceLevel, "catalog-listing");
  assert.equal(regionalNorwegian.commonVoice.datasetPageVerified, false);
  assert.equal(regionalNorwegian.commonVoice.presentInLocalImportReceipt, false);
  const englishUs = matrix.byTargetTag.find(item => item.languageTag === "en-US");
  assert.equal(englishUs.tatoeba.baseLanguageSentenceDocuments, 41514);
  assert.equal(englishUs.tatoeba.tagSpecificSentenceDocuments, null);
  assert.equal(englishUs.pleiasCommonCorpus.acceptedDocumentsForExactTag, 0);
  const koreanTag = matrix.byTargetTag.find(item => item.languageTag === "ko");
  assert.equal(koreanTag.commonVoice.releaseEvidenceLevel, "not-verified-in-current-snapshot");
  assert.equal(koreanTag.excludedNonEquivalentCandidates.length, 1);
  assert.equal(koreanTag.excludedNonEquivalentCandidates[0].datasetVersion, "25.0");
  assert.deepEqual(koreanTag.exactTagDocumentCountSources, []);
  assert.equal(report.heldCandidateSources.length, 1);
  const mc4 = report.heldCandidateSources[0];
  assert.equal(mc4.candidateId, "mc4-multilingual-c4");
  assert.deepEqual(mc4.candidateBaseLanguages, ["el","fa","id","ko","ro","ta","th","tr","ur","vi"]);
  assert.deepEqual(mc4.targetVariantTags, []);
  assert.equal(mc4.sourceApprovalStatus, "candidate-hold");
  assert.equal(mc4.catalogueEvidence.configuredLanguageCount, 101);
  assert.equal(mc4.catalogueEvidence.commonCrawlDumpCount, 86);
  assert.equal(mc4.hostedComparisonReference.licenseLabel, "ODC-BY");
  assert.equal(mc4.rightsReviewStatus, "hold-per-document-rights-review");
  assert.equal(mc4.ingestEligible, false);
  assert.equal(mc4.trainingEligible, false);
  assert.equal(mc4.productEligible, false);
  assert.equal(mc4.importedDocuments, 0);
  assert.equal(report.summary.approvedExternalSources, 4);
  assert.equal(report.summary.reportedExternalDocumentCount, 86952);
  assert.equal(report.summary.importedSources.includes("mc4-multilingual-c4"), false);
  assert.equal(report.sources.some(item => item.datasetId === "mc4-multilingual-c4"), false);
  assert.equal(report.combinedCoverage.missingBaseLanguages.includes("el"), true);
  assert.equal(report.combinedCoverage.missingTargetTags.length, 77);
  assert.equal(report.summary.approvedExternalSources, 4);
  assert.equal(report.summary.all97TargetTagExternalCoverage, false);
  assert.equal(report.summary.all30LanguageExternalCoverage, false);
  assert.equal(report.summary.readinessStatus, "incomplete");
  assert.ok(report.summary.sourcesNeedingCoverage.includes("tatoeba-cc0"));
  assert.ok(report.summary.sourcesNeedingCoverage.includes("mozilla-common-voice"));
  assert.equal(report.policy.externalSourcesTrainingOnly, true);
  assert.equal(report.policy.externalTextMergedIntoOriginalWrittenCorpus, false);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.sourceRecordIdsIncluded, false);
  assert.equal(report.privacy.sourceHashesIncluded, false);
});

test("Wikisource exact-tag receipts enter the private 30/97 matrix only after per-work rights and variant review", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-wikisource-private-"));
  try{
    const privateRoot=resolve(folder,".private-training-corpus");
    const version="2026-12-04";
    const records=[
      createWikisourceRecord({
        datasetVersion:version,languageTag:"en",sourceRecordId:"ws-en-100-200",
        pageId:100,revisionId:200,text:"An English base edition work with independently reviewed public domain content."
      }),
      createWikisourceRecord({
        datasetVersion:version,languageTag:"en-US",sourceRecordId:"ws-en-101-201",
        pageId:101,revisionId:201,text:"A distinct United States English work with independently reviewed regional lexical and orthographic evidence.",variant:true
      })
    ];
    await writeWikisourcePreparedCorpus(privateRoot,records,version);
    const report=await auditExternalTrainingCoverage({
      privateTrainingRoot:privateRoot,writeReport:false
    });
    const wikisource=report.sources.find(item=>item.datasetId==="wikimedia-wikisource");
    assert.equal(wikisource.importStatus,"imported");
    assert.equal(wikisource.acceptedDocuments,2);
    assert.deepEqual(wikisource.representedLanguages,["en"]);
    assert.equal(wikisource.documentsByBaseLanguage.en,2);
    assert.equal(wikisource.documentsByTargetTag.en,1);
    assert.equal(wikisource.documentsByTargetTag["en-US"],1);
    assert.equal(wikisource.regionalVariantAttestedDocuments,1);
    assert.deepEqual(wikisource.representedTargetTags,["en","en-US"]);
    assert.equal(wikisource.sourceTextIncludedInReport,false);
    assert.equal(wikisource.sourceRecordIdsIncluded,false);
    assert.equal(wikisource.sourceHashesIncluded,false);
    const matrix=report.sourceCoverageMatrix;
    assert.equal(matrix.semantics.wikisourceRegionalTagsRequirePerWorkHumanOrAiEvidenceReview,true);
    assert.equal(matrix.summary.wikisourceExactTagDocumentCount,2);
    assert.equal(matrix.summary.wikisourceRegionalVariantAttestedDocuments,1);
    const englishUS=matrix.byTargetTag.find(item=>item.languageTag==="en-US");
    assert.equal(englishUS.wikimediaWikisource.acceptedDocumentsForExactTag,1);
    assert.equal(englishUS.wikimediaWikisource.tagReviewStatus,"explicit-human-variant-review-present");
    assert.equal(englishUS.exactTagDocumentCounts.wikimediaWikisource,1);
    assert.ok(englishUS.exactTagDocumentCountSources.includes("wikimedia-wikisource"));
    assert.ok(englishUS.importedTagMembershipSources.includes("wikimedia-wikisource"));
    assert.equal(report.summary.approvedExternalSources,4);
    assert.equal(report.summary.reportedExternalDocumentCount,86954);
    assert.equal(report.policy.externalTextMergedIntoOriginalWrittenCorpus,false);
    assert.equal(report.policy.externalTextEnabledForProductRuntime,false);
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});

test("Wikisource external coverage auditor rejects regional records without exact-tag review evidence", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-wikisource-no-variant-review-"));
  try{
    const privateRoot=resolve(folder,".private-training-corpus");
    const version="2026-12-04";
    const record=createWikisourceRecord({
      datasetVersion:version,languageTag:"en-US",sourceRecordId:"ws-en-101-201",
      pageId:101,revisionId:201,text:"A regional English work without a valid human variant review."
    });
    record.wikisource.variantReview=null;
    record.wikisource.variantReviewAssurance="not-applicable-base-tag";
    await writeWikisourcePreparedCorpus(privateRoot,[record],version);
    await assert.rejects(
      auditExternalTrainingCoverage({privateTrainingRoot:privateRoot,writeReport:false}),
      /revisión humana o revisión IA de evidencia regional exacta/
    );
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});


test("Wikisource accepts high-confidence assistant-AI locale evidence without mislabeling it as human review", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-wikisource-ai-locale-review-"));
  try{
    const privateRoot=resolve(folder,".private-training-corpus");
    const version="2026-12-04";
    const record=createWikisourceRecord({
      datasetVersion:version,languageTag:"en-US",sourceRecordId:"ws-en-102-202",
      pageId:102,revisionId:202,
      text:"A distinct United States English work with exact locale evidence and a recorded high-confidence AI review.",
      variant:true,reviewMethod:"assistant-ai-locale-evidence-review"
    });
    await writeWikisourcePreparedCorpus(privateRoot,[record],version);
    const report=await auditExternalTrainingCoverage({privateTrainingRoot:privateRoot,writeReport:false});
    const wikisource=report.sources.find(item=>item.datasetId==="wikimedia-wikisource");
    assert.equal(wikisource.acceptedDocuments,1);
    assert.equal(wikisource.regionalVariantAttestedDocuments,1);
    assert.deepEqual(wikisource.regionalVariantReviewMethods,{human:0,assistantAi:1});
    assert.deepEqual(wikisource.documentsByTargetTagReviewMethod["en-US"],{human:0,assistantAi:1});
    const tag=report.sourceCoverageMatrix.byTargetTag.find(item=>item.languageTag==="en-US");
    assert.equal(tag.wikimediaWikisource.tagReviewStatus,"assistant-ai-locale-evidence-reviewed-not-human-certified");
    assert.deepEqual(tag.wikimediaWikisource.tagReviewMethods,{human:0,assistantAi:1});
    assert.equal(report.sourceCoverageMatrix.semantics.wikisourceRegionalTagsRequirePerWorkHumanOrAiEvidenceReview,true);
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});

test("Wikisource rejects assistant-AI regional review when confidence or exact source-tag evidence is insufficient", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-wikisource-ai-review-insufficient-"));
  try{
    const privateRoot=resolve(folder,".private-training-corpus");
    const version="2026-12-04";
    const record=createWikisourceRecord({
      datasetVersion:version,languageTag:"en-US",sourceRecordId:"ws-en-103-203",
      pageId:103,revisionId:203,
      text:"A regional English record whose assistant-AI evidence confidence is intentionally insufficient.",
      variant:true,reviewMethod:"assistant-ai-locale-evidence-review"
    });
    record.wikisource.variantReview.confidence="medium";
    await writeWikisourcePreparedCorpus(privateRoot,[record],version);
    await assert.rejects(
      auditExternalTrainingCoverage({privateTrainingRoot:privateRoot,writeReport:false}),
      /revisión humana o revisión IA de evidencia regional exacta/
    );
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});

test("the Tatoeba receipt partitions all 30 base languages without overlap", async () => {
  const realReport = await auditExternalTrainingCoverage({ writeReport: false });
  const tatoeba = realReport.sources.find(item => item.datasetId === "tatoeba-cc0");
  assert.equal(new Set([
    ...tatoeba.trainedBaseLanguages,
    ...tatoeba.lowVolumeBaseLanguages,
    ...tatoeba.absentBaseLanguages
  ]).size, 30);
});


test("rechaza un recibo agregado de Tatoeba cuyo recuento por idioma no suma al total", async () => {
  const original = JSON.parse(await readFile(
    resolve("reports/tatoeba-cc0-language-distribution-2026-12-03.json"), "utf8"
  ));
  original.acceptedSentencesByBaseLanguage.en += 1;
  const folder = await mkdtemp(resolve(tmpdir(), "area2-tatoeba-coverage-"));
  const tampered = resolve(folder, "tatoeba-report.json");
  try {
    await writeFile(tampered, JSON.stringify(original), "utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({
        tatoebaDistributionReportPath: tampered,
        writeReport: false
      }),
      /recuentos Tatoeba por idioma no coinciden/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});


test("rechaza un recibo agregado que no pertenece al workflow de importación registrado", async () => {
  const original = JSON.parse(await readFile(
    resolve("reports/tatoeba-cc0-language-distribution-2026-12-03.json"), "utf8"
  ));
  original.workflowRunId += 1;
  const folder = await mkdtemp(resolve(tmpdir(), "area2-tatoeba-workflow-"));
  const tampered = resolve(folder, "tatoeba-report.json");
  try {
    await writeFile(tampered, JSON.stringify(original), "utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({
        tatoebaDistributionReportPath: tampered,
        writeReport: false
      }),
      /no coincide con versión, workflow y licencia/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});


test("valida un recibo privado de Common Corpus por idioma, tag y licencia", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-common-corpus-coverage-"));
  try{
    const {privateRoot,reportPath}=await writeCommonCorpusReceipt(folder);
    const report=await auditExternalTrainingCoverage({
      commonCorpusPreparationReportPath:reportPath,
      privateTrainingRoot:privateRoot,
      writeReport:false
    });
    const pleias=report.sources.find(item=>item.datasetId==="pleias-common-corpus");
    assert.equal(pleias.importStatus,"imported");
    assert.equal(pleias.acceptedDocuments,6);
    assert.deepEqual(pleias.representedLanguages,["en","no","pt"]);
    assert.deepEqual(pleias.representedTargetTags,["en","en-US","nb","nn","no","pt-BR"]);
    assert.deepEqual(pleias.missingBaseLanguages,["ar","bn","cs","da","de","el","es","fa","fr","he","hi","id","it","ja","ko","nl","pl","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"]);
    assert.equal(pleias.explicitLanguageTagDocuments,5);
    assert.equal(pleias.explicitRegionalVariantDocuments,4);
    assert.equal(pleias.baseLanguageFallbackDocuments,1);
    assert.deepEqual(pleias.licenses,{"cc-by-4.0":1,"cc0-1.0":2,"odc-by-1.0":2,"public-domain":1});
    assert.equal(pleias.attributionRequiredDocuments,3);
    assert.equal(pleias.documentsByBaseLanguage.no,3);
    assert.equal(pleias.documentsByTargetTag.nb,1);
    assert.equal(pleias.documentsByTargetTag.nn,1);
    assert.equal(pleias.reportPathIsPrivate,true);
    assert.equal(report.combinedCoverage.representedTargetTags.includes("en-US"),true);
    assert.equal(report.combinedCoverage.representedTargetTags.includes("pt-BR"),true);
    assert.equal(report.summary.all30LanguageExternalCoverage,false);
    assert.equal(report.summary.all97TargetTagExternalCoverage,false);
    assert.equal(report.privacy.sourceTextIncluded,false);
    assert.equal(report.policy.externalTextMergedIntoOriginalWrittenCorpus,false);
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});

test("rechaza un recibo Common Corpus cuyo volumen CC-BY no concilia con atribución requerida", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-common-corpus-license-"));
  try{
    const {privateRoot,reportPath,report}=await writeCommonCorpusReceipt(folder);
    report.attributionRequiredDocuments=0;
    await writeFile(reportPath,JSON.stringify(report),"utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({
        commonCorpusPreparationReportPath:reportPath,
        privateTrainingRoot:privateRoot,
        writeReport:false
      }),
      /recuento de atribución requerido no coincide/
    );
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});

test("rechaza Common Corpus preparation receipts outside the private training root", async () => {
  const folder=await mkdtemp(resolve(tmpdir(),"area2-common-corpus-private-path-"));
  try{
    const {reportPath}=await writeCommonCorpusReceipt(folder);
    const otherPrivateRoot=resolve(folder,"different-private-root");
    await mkdir(otherPrivateRoot,{recursive:true});
    await assert.rejects(
      auditExternalTrainingCoverage({
        commonCorpusPreparationReportPath:reportPath,
        privateTrainingRoot:otherPrivateRoot,
        writeReport:false
      }),
      /debe permanecer bajo .private-training-corpus/
    );
  }finally{
    await rm(folder,{recursive:true,force:true});
  }
});

test("rechaza elevar mC4 desde candidate-hold sin derechos por documento", async () => {
  const registry = JSON.parse(await readFile(
    resolve("data/external-training-sources/registry.json"), "utf8"
  ));
  registry.candidateSources[0].trainingEligible = true;
  const folder = await mkdtemp(resolve(tmpdir(), "area2-mc4-hold-"));
  const tamperedPath = resolve(folder, "registry.json");
  try {
    await writeFile(tamperedPath, JSON.stringify(registry), "utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({ registryPath: tamperedPath, writeReport: false }),
      /no puede estar ingerido, aprobado para entrenamiento\/producto/u
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("rechaza asignar a mC4 códigos base fuera del catálogo de 30 idiomas", async () => {
  const registry = JSON.parse(await readFile(
    resolve("data/external-training-sources/registry.json"), "utf8"
  ));
  registry.candidateSources[0].candidateBaseLanguages.push("xx");
  const folder = await mkdtemp(resolve(tmpdir(), "area2-mc4-language-"));
  const tamperedPath = resolve(folder, "registry.json");
  try {
    await writeFile(tamperedPath, JSON.stringify(registry), "utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({ registryPath: tamperedPath, writeReport: false }),
      /idiomas base del candidato mC4 contiene códigos desconocidos/u
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
