import test from "node:test";
import assert from "node:assert/strict";
import { adaptCharacterConsequenceReportToEditorialFindings, adaptEditorialFindingsForGlobalCoherence } from "../dist/index.js";

const text="Ana recibió la noticia. Bruno cambió de objetivo. La alianza se rompió. La ciudad quedó aislada.";
const snapshot={projectId:"p",documentId:"d",revision:2,language:"es",sourceFormat:"txt",text};
function evidence(part="Ana recibió la noticia."){const start=text.indexOf(part);return{projectId:"p",documentId:"d",revision:2,start,end:start+part.length,excerpt:part};}
function signal(reason,extra={}){return{reason,characterIds:["ana","bruno"],itemIds:["impact-1","impact-2"],evidence:[evidence()],...extra};}
function report(signals){return{indexedImpacts:2,indexedCharacters:2,indexedChains:1,excludedAmbiguousImpacts:0,summaries:[],chains:[],signals,limitations:["Fuente anotada previamente."]};}
function convert(signals){return adaptCharacterConsequenceReportToEditorialFindings({auditId:"character-consequence-audit",snapshot,report:report(signals)});}
test("converts a supported structural signal into an editorial candidate without confirming it",()=>{const r=convert([signal("impact-chain-crosses-timeline")]);assert.equal(r.convertedSignalCount,1);assert.equal(r.findings[0].status,"candidate");assert.equal(r.findings[0].value.reviewState,"unreviewed");assert.equal(r.findings[0].value.category,"temporal-continuity");});
test("preserves source identifiers, character identities and exact evidence",()=>{const r=convert([signal("impact-chain-crosses-character-identity")]);const f=r.findings[0];assert.match(f.value.impact,/impact-1, impact-2/u);assert.match(f.value.impact,/ana, bruno/u);assert.equal(f.evidence[0].excerpt,"Ana recibió la noticia.");assert.equal(f.extractor.name,"character-consequence-finding-adapter");});
test("maps every supported signal reason to a controlled editorial category",()=>{const reasons=["impact-target-has-no-outgoing-propagation","impact-references-missing-parent","impact-parent-is-not-chronologically-earlier","impact-parent-chronology-unordered","impact-chain-crosses-timeline","impact-chain-crosses-character-identity","impact-graph-cycle","impact-effect-unclassified","impact-source-and-target-are-same-character"];const r=convert(reasons.map(x=>signal(x)));assert.equal(r.findings.length,9);assert.ok(r.findings.every(x=>x.status==="candidate"));assert.deepEqual(r.findings.map(x=>x.value.category),["other","causality","temporal-continuity","temporal-continuity","temporal-continuity","character-continuity","causality","other","character-continuity"]);});
test("maps unordered chronology to informational review, not temporal inversion",()=>{
  const r=convert([signal("impact-parent-chronology-unordered")]);
  assert.equal(r.findings[0].value.severity,"info");
  assert.equal(r.findings[0].value.category,"temporal-continuity");
  assert.match(r.findings[0].explanation,/no establece cuál ocurrió primero/u);
});
test("keeps same-character impacts informational rather than treating them as defects",()=>{const r=convert([signal("impact-source-and-target-are-same-character")]);assert.equal(r.findings[0].value.severity,"info");assert.match(r.findings[0].explanation,/cambio interno/u);});
test("skips malformed or unsupported signals without inventing findings",()=>{const r=convert([signal("unknown-reason"),signal("impact-graph-cycle",{evidence:[]})]);assert.equal(r.findings.length,0);assert.equal(r.skippedSignalCount,2);});
test("rejects evidence that does not match the supplied snapshot",()=>{assert.throws(()=>convert([signal("impact-graph-cycle",{evidence:[{...evidence(),revision:9}]})]),/no coincide/u);});
test("requires a bounded source audit identifier",()=>{assert.throws(()=>adaptCharacterConsequenceReportToEditorialFindings({auditId:"",snapshot,report:report([])}),/auditId/u);assert.throws(()=>adaptCharacterConsequenceReportToEditorialFindings({auditId:"x".repeat(161),snapshot,report:report([])}),/auditId/u);});
test("does not promote converted candidates into global coherence observations",()=>{const r=convert([signal("impact-chain-crosses-timeline")]);const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,r.findings.map(finding=>({auditId:"character-consequence-audit",finding,subjectIds:["ana","bruno"]})));assert.equal(adapted.observations.length,0);assert.equal(adapted.skippedFindings.length,1);assert.equal(adapted.skippedFindings[0].reason,"not-supported");});
test("returns frozen deterministic findings and limitations",()=>{const a=convert([signal("impact-graph-cycle")]),b=convert([signal("impact-graph-cycle")]);assert.deepEqual(a,b);assert.ok(Object.isFrozen(a));assert.ok(Object.isFrozen(a.findings));assert.ok(Object.isFrozen(a.findings[0]));assert.ok(Object.isFrozen(a.findings[0].evidence));});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = convert([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.some(value => /Fuente|anotada|previamente|conjunto|conocidas|registradas/u.test(value)));
  const partial = convert([{ reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.includes(complete.limitations[complete.limitations.length - 1]));
});
