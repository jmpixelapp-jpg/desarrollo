import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualNegativeConcord} from "../dist/multilingual-negative-concord-audit.js";
const snap=(text,language="es")=>({projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"});

test("detects a narrow Spanish preverbal no plus postverbal nadie pattern",()=>{
 const text="Ana no vio a nadie.";
 const report=auditMultilingualNegativeConcord(snap(text));
 assert.equal(report.findings.length,1);
 const finding=report.findings[0];
 assert.equal(finding.status,"candidate");
 assert.equal(finding.predicateEvidence.excerpt,"vio");
 assert.equal(finding.preverbalNegatorEvidence.excerpt,"no");
 assert.equal(finding.postverbalNegativeEvidence.excerpt,"nadie");
 assert.equal(text.slice(finding.postverbalNegativeEvidence.start,finding.postverbalNegativeEvidence.end),"nadie");
});

test("detects a Portuguese não plus ninguém configuration with exact offsets",()=>{
 const text="João não viu ninguém.";
 const report=auditMultilingualNegativeConcord(snap(text,"pt"));
 const finding=report.findings[0];
 assert.equal(finding.status,"candidate");
 assert.equal(finding.predicateEvidence.excerpt,"viu");
 assert.equal(finding.preverbalNegatorEvidence.excerpt,"não");
 assert.equal(finding.postverbalNegativeEvidence.excerpt,"ninguém");
 for(const evidence of [finding.predicateEvidence,finding.preverbalNegatorEvidence,finding.postverbalNegativeEvidence]){
  assert.equal(text.slice(evidence.start,evidence.end),evidence.excerpt);
 }
});

test("does not infer negative concord from an isolated negator or an affirmative clause",()=>{
 assert.equal(auditMultilingualNegativeConcord(snap("Ana no viene.")).findings.length,0);
 assert.equal(auditMultilingualNegativeConcord(snap("Ana vio a alguien.")).findings.length,0);
});

test("marks multiple predicate candidates as ambiguous instead of choosing a clause head",()=>{
 const report=auditMultilingualNegativeConcord(snap("Ana no vio a nadie y Pedro habló."));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"ambiguous");
 assert.equal(report.counts.ambiguous,1);
});

test("preserves UTF-16 evidence after a supplementary Unicode character",()=>{
 const text="😀 Ana no vio a nadie.";
 const finding=auditMultilingualNegativeConcord(snap(text)).findings[0];
 assert.equal(text.slice(finding.predicateEvidence.start,finding.predicateEvidence.end),"vio");
 assert.equal(text.slice(finding.postverbalNegativeEvidence.start,finding.postverbalNegativeEvidence.end),"nadie");
});

test("rejects unsupported languages instead of implying 30-language interpretation",()=>{
 assert.throws(()=>auditMultilingualNegativeConcord(snap("Ana no vio a nadie.","fr")),/solo admite español y portugués/u);
});
