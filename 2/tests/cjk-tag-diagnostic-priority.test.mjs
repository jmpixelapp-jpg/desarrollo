import assert from "node:assert/strict";
import test from "node:test";
import { buildCjkTagDiagnosticPriority } from "../scripts/build-cjk-tag-diagnostic-priority.mjs";

const TAG_FIXTURES = [
  ["ja","ja",35,33,2,700,0,0],
  ["ja-JP","ja",31,25,6,600,4,4],
  ["th","th",35,25,10,773.46,10,8],
  ["th-TH","th",31,21,10,771,2,0],
  ["zh","zh",35,25,10,717.38,0,4],
  ["zh-CN","zh",31,25,6,686.24,0,1],
  ["zh-Hans","zh",31,28,3,711.47,0,1],
  ["zh-Hans-CN","zh",31,27,4,720.30,0,2],
  ["zh-Hant","zh",31,28,3,724.92,0,0],
  ["zh-Hant-HK","zh",31,27,4,736.13,0,0],
  ["zh-Hant-TW","zh",31,25,6,721.79,0,0],
  ["zh-HK","zh",31,23,8,737.13,0,1],
  ["zh-TW","zh",31,25,6,711.62,0,0]
];

function inputReports(overrides = {}) {
  const residualByTag = TAG_FIXTURES.map(([tag,baseLanguage,documents,train,holdout,rate])=>({
    tag,documents,
    unresolvedRuns:Math.max(1,Math.round(rate*documents/100)),
    unresolvedGraphemes:Math.round(rate*documents*2/100),
    unresolvedPer1000Graphemes:rate,
    repeatedResidualShapes:Math.max(0,Math.round(documents/4))
  }));
  const candidateByTag = TAG_FIXTURES.map(([tag,baseLanguage,documents,trainDocuments,holdoutDocuments,rate,ngrams,wholeWords])=>({
    tag,baseLanguage,documents,trainDocuments,holdoutDocuments,partialDocuments:0,
    eligibleExactBoundaryNgrams:ngrams,
    eligibleIcuWholeWords:wholeWords
  }));
  return {
    residualReport:{
      schemaVersion:"1.0.0",
      reportId:"AREA2-DATA113-VARIANT-AND-CJK-BY-TAG-CI",
      cjkResiduals:{documents:415,byTag:residualByTag}
    },
    candidateReport:{
      schemaVersion:"1.0.0",
      reportId:"AREA2-DATA114-CJK-CANDIDATE-REVIEW-BY-TAG-CI",
      sourceCjkCohort:{
        documentCount:415,
        byTag:candidateByTag,
        byBaseLanguage:{
          zh:{documents:283},ja:{documents:66},th:{documents:66}
        }
      }
    }
  };
}

test("combina DATA-113 y DATA-114 y ordena los 13 tags por señal diagnóstica",()=>{
  const inputs=inputReports();
  const report=buildCjkTagDiagnosticPriority(inputs);
  assert.equal(report.reportId,"AREA2-DATA115-CJK-TAG-DIAGNOSTIC-PRIORITY");
  assert.equal(report.cohort.tagCount,13);
  assert.equal(report.cohort.documents,415);
  assert.equal(report.cohort.trainDocuments,337);
  assert.equal(report.cohort.holdoutDocuments,78);
  assert.equal(report.cohort.partialDocuments,0);
  assert.equal(report.summary.eligibleExactBoundaryNgramMentions,16);
  assert.equal(report.summary.eligibleIcuWholeWordMentions,21);
  assert.equal(report.byTag[0].tag,"th");
  assert.equal(report.byTag[1].tag,"th-TH");
  assert.equal(report.byTag[2].tag,"zh-HK");
  assert.ok(report.byTag.every((item,index)=>item.priorityOrder===index+1));
  assert.ok(report.byTag.every(item=>item.documents===item.trainDocuments+item.holdoutDocuments));
  assert.equal(report.interpretationLimits.priorityIsDiagnosticOnly,true);
  assert.equal(report.interpretationLimits.automaticLexiconInsertion,false);
});

test("usa menor evidencia regional como desempate sin crear una puntuación lingüística",()=>{
  const inputs=inputReports();
  const residual=inputs.residualReport;
  residual.cjkResiduals.byTag.find(item=>item.tag==="ja").unresolvedPer1000Graphemes=650;
  residual.cjkResiduals.byTag.find(item=>item.tag==="ja-JP").unresolvedPer1000Graphemes=650;
  const report=buildCjkTagDiagnosticPriority(inputs);
  const ordered=report.byTag.filter(item=>item.unresolvedPer1000Graphemes===650);
  assert.equal(ordered[0].tag,"ja");
  assert.equal(ordered[0].eligibleCandidateMentions,0);
  assert.equal(ordered[1].tag,"ja-JP");
  assert.equal(ordered[1].eligibleCandidateMentions,8);
  assert.deepEqual(report.priorityBasis,[
    "unresolvedPer1000Graphemes descending",
    "eligibleCandidateMentions ascending",
    "tag ascending"
  ]);
});

test("rechaza discrepancias entre documentos, tags y reportes de entrada",()=>{
  const wrongDocuments=inputReports();
  wrongDocuments.candidateReport.sourceCjkCohort.byTag[0].documents+=1;
  assert.throws(()=>buildCjkTagDiagnosticPriority(wrongDocuments),/documentos de residuos y candidatos no coinciden/);

  const missingTag=inputReports();
  missingTag.candidateReport.sourceCjkCohort.byTag.pop();
  assert.throws(()=>buildCjkTagDiagnosticPriority(missingTag),/exactamente 13 tags/);

  const wrongPartition=inputReports();
  wrongPartition.candidateReport.sourceCjkCohort.byTag[0].trainDocuments+=1;
  assert.throws(()=>buildCjkTagDiagnosticPriority(wrongPartition),/train\/holdout\/partial no concilia/);
});

test("el informe de prioridad no contiene texto fuente, superficies, IDs ni hashes",()=>{
  const report=buildCjkTagDiagnosticPriority(inputReports());
  const serialized=JSON.stringify(report);
  assert.equal(report.privacy.sourceTextIncluded,false);
  assert.equal(report.privacy.residualSurfacesIncluded,false);
  assert.equal(report.privacy.documentIdsIncluded,false);
  assert.equal(report.privacy.sourceIdsIncluded,false);
  assert.equal(report.privacy.sourcePathsIncluded,false);
  assert.equal(report.privacy.sourceTextHashesIncluded,false);
  assert.equal(serialized.includes("CONFIDENTIAL_SOURCE_SENTENCE"),false);
  assert.equal(serialized.includes("fixture-document-0001"),false);
  assert.equal(serialized.includes("sha256:fixture-source"),false);
  assert.equal(serialized.includes("秘密例"),false);
});
