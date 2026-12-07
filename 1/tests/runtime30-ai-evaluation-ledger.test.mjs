import assert from "node:assert/strict";
import test from "node:test";
import {
  RUNTIME30_AI_EVALUATION_DIMENSIONS,
  RUNTIME30_AI_EVALUATION_SCENARIOS,
  createRuntime30AIEvaluationReport,
} from "../dist/runtime30-ai-evaluation-ledger.js";

const completeTagCases = (languageTag, prefix = languageTag) =>
  RUNTIME30_AI_EVALUATION_DIMENSIONS.flatMap(dimension =>
    RUNTIME30_AI_EVALUATION_SCENARIOS.map(scenario => ({
      caseId: prefix + ":" + dimension + ":" + scenario,
      languageTag,
      dimension,
      scenario,
      sourceClass: "ai-original",
      outcome: "pass",
      implementationStatus: "implemented",
      runtimeExecutionStatus: "executed",
      technicalCiStatus: "passed",
      evidenceRefs: ["evaluation-output:" + prefix, "criterion:" + dimension + ":" + scenario],
      commitSha: "d".repeat(40),
      runtimeVersion: "runtime30-test-1",
    }))
  );

test("catalogs all 30 base languages and their 97 exact tags without inheriting variant acceptance", () => {
  const report = createRuntime30AIEvaluationReport([]);
  assert.equal(report.cataloguedLanguages, 30);
  assert.equal(report.cataloguedTags, 97);
  assert.equal(report.pendingTags, 97);
  assert.equal(report.evaluatedTags, 0);
  assert.equal(report.acceptedInternalTags, 0);
});

test("accepts one exact locale only after all six dimensions and five scenarios pass", () => {
  const report = createRuntime30AIEvaluationReport(completeTagCases("pt-BR"));
  const variant = report.units.find(item => item.languageTag === "pt-BR");
  const base = report.units.find(item => item.languageTag === "pt");
  assert.equal(variant?.aiEvaluationStatus, "accepted-internal");
  assert.equal(variant?.coveredCells, 30);
  assert.equal(variant?.requiredCells, 30);
  assert.equal(base?.aiEvaluationStatus, "pending");
  assert.equal(report.acceptedInternalTags, 1);
  assert.equal(report.evaluatedTags, 1);
});

test("keeps incomplete, failed and inconclusive evaluations distinct", () => {
  const incomplete = completeTagCases("en").slice(0, 2);
  const partial = createRuntime30AIEvaluationReport(incomplete);
  assert.equal(partial.units.find(item => item.languageTag === "en")?.aiEvaluationStatus, "partial");

  const failed = completeTagCases("es");
  failed[0] = { ...failed[0], outcome: "fail" };
  const failedReport = createRuntime30AIEvaluationReport(failed);
  assert.equal(failedReport.units.find(item => item.languageTag === "es")?.aiEvaluationStatus, "failed");

  const inconclusive = completeTagCases("fr");
  inconclusive[0] = { ...inconclusive[0], outcome: "inconclusive" };
  const inconclusiveReport = createRuntime30AIEvaluationReport(inconclusive);
  assert.equal(inconclusiveReport.units.find(item => item.languageTag === "fr")?.aiEvaluationStatus, "partial");
});

test("rejects unregistered variants, duplicate case IDs and missing evidence references", () => {
  const one = completeTagCases("en")[0];
  assert.ok(one);
  assert.throws(() => createRuntime30AIEvaluationReport([{ ...one, languageTag: "en-ZZ" }]), /exact catalogued tag/);
  assert.throws(() => createRuntime30AIEvaluationReport([one, one]), /unique/);
  assert.throws(() => createRuntime30AIEvaluationReport([{ ...one, evidenceRefs: [] }]), /evidence reference/);
});


test("never accepts an evaluation matrix with a failed technical CI gate",()=>{
  const cases=completeTagCases("de");
  cases[0]={...cases[0],technicalCiStatus:"failed"};
  const report=createRuntime30AIEvaluationReport(cases);
  assert.equal(report.units.find(item=>item.languageTag==="de")?.technicalCiStatus,"failed");
  assert.equal(report.units.find(item=>item.languageTag==="de")?.aiEvaluationStatus,"failed");
});


test("synthetic contract fixtures and unannotated real text never establish linguistic acceptance",()=>{
  for(const sourceClass of ["synthetic-contract","real-unannotated"]){
    const cases=completeTagCases("ta").map(item=>({...item,sourceClass}));
    const report=createRuntime30AIEvaluationReport(cases);
    const unit=report.units.find(item=>item.languageTag==="ta");
    assert.equal(unit?.cases,30);
    assert.equal(unit?.passedCases,30);
    assert.equal(unit?.coveredCells,0);
    assert.equal(unit?.aiEvaluationStatus,"partial");
  }
});

test("rights-verified authorized external cases may count only with all execution and CI gates",()=>{
  const cases=completeTagCases("id").map(item=>({...item,sourceClass:"authorized-external"}));
  const report=createRuntime30AIEvaluationReport(cases);
  const unit=report.units.find(item=>item.languageTag==="id");
  assert.equal(unit?.coveredCells,30);
  assert.equal(unit?.aiEvaluationStatus,"accepted-internal");
  cases[0]={...cases[0],technicalCiStatus:"pending"};
  const pending=createRuntime30AIEvaluationReport(cases).units.find(item=>item.languageTag==="id");
  assert.equal(pending?.coveredCells,29);
  assert.equal(pending?.aiEvaluationStatus,"partial");
});

test("indexes large evaluation batches by exact locale without inflating covered cells", () => {
  const repeated = Array.from({length: 20_000}, (_, index) => ({
    caseId: "en-load-" + index,
    languageTag: "en",
    dimension: "morphology",
    scenario: "ordinary",
    sourceClass: "ai-original",
    outcome: "pass",
    implementationStatus: "implemented",
    runtimeExecutionStatus: "executed",
    technicalCiStatus: "passed",
    evidenceRefs: ["evaluation-output:en-load-" + index],
    commitSha: "e".repeat(40),
    runtimeVersion: "runtime30-load-test-1",
  }));
  const report = createRuntime30AIEvaluationReport(repeated);
  const english = report.units.find(item => item.languageTag === "en");
  assert.equal(report.caseCount, 20_000);
  assert.equal(english?.cases, 20_000);
  assert.equal(english?.coveredCells, 1);
  assert.equal(english?.aiEvaluationStatus, "partial");
  assert.equal(report.pendingTags, 96);
});
