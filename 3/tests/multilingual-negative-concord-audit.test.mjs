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

test("recognizes existential predicates with postverbal negative constituents",()=>{
 const cases=[
  ["No hay nadie.","es","hay"],
  ["No existe nadie.","es","existe"],
  ["Não existe ninguém.","pt","existe"],
  ["Não há ninguém.","pt","há"]
 ];
 for(const [text,language,predicate] of cases){
  const report=auditMultilingualNegativeConcord(snap(text,language));
  assert.equal(report.findings.length,1,text);
  assert.equal(report.findings[0].predicateEvidence.excerpt,predicate,text);
  assert.equal(report.findings[0].postverbalNegativeEvidence.excerpt,language==="pt"?"ninguém":"nadie",text);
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

test("recognizes additional Spanish past-tense predicates without promoting them to certainty",()=>{
 for(const text of ["Ellos no dijeron nada.","Ellos no hicieron nada.","Ellos no estuvieron nunca."]){
  const report=auditMultilingualNegativeConcord(snap(text));
  assert.equal(report.findings.length,1,text);
  assert.ok(["candidate","ambiguous"].includes(report.findings[0].status));
  assert.equal(text.slice(report.findings[0].predicateEvidence.start,report.findings[0].predicateEvidence.end),report.findings[0].predicateEvidence.excerpt);
 }
});

test("recognizes additional Portuguese past-tense predicates",()=>{
 for(const text of ["Eles não fizeram nada.","Eles não disseram nada.","Eles não estiveram nunca."]){
  const report=auditMultilingualNegativeConcord(snap(text,"pt"));
  assert.equal(report.findings.length,1,text);
  assert.equal(report.findings[0].preverbalNegatorEvidence.excerpt,"não");
  assert.ok(["candidate","ambiguous"].includes(report.findings[0].status));
 }
});

test("rejects malformed snapshot metadata and oversized text",()=>{
 for(const snapshot of [
  {...snap("Ana não viu ninguém."),projectId:" "},
  {...snap("Ana não viu ninguém."),documentId:" "},
  {...snap("Ana não viu ninguém."),revision:-1}
 ]) assert.throws(()=>auditMultilingualNegativeConcord(snapshot),TypeError);
 assert.throws(()=>auditMultilingualNegativeConcord(snap("x".repeat(2_000_001))),/2\.000\.000/u);
});

test("covers common cognition predicates in Spanish and Portuguese",()=>{
 const es=auditMultilingualNegativeConcord(snap("Yo no sé nada."));
 const pt=auditMultilingualNegativeConcord(snap("Eu não sei nada.","pt"));
 assert.equal(es.findings.length,1);
 assert.equal(es.findings[0].predicateEvidence.excerpt,"sé");
 assert.equal(pt.findings.length,1);
 assert.equal(pt.findings[0].predicateEvidence.excerpt,"sei");
});

test("does not collapse a complement clause into a confirmed single-predicate reading",()=>{
 const text="Ana no dijo que nadie vino.";
 const report=auditMultilingualNegativeConcord(snap(text));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"ambiguous");
 assert.equal(report.findings[0].predicateEvidence.excerpt,"dijo");
});

test("reports repeated negative material as ambiguous",()=>{
 const report=auditMultilingualNegativeConcord(snap("Ana no vio nada nunca."));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"ambiguous");
});


test("keeps Spanish epistemic complement clauses ambiguous",()=>{
 const text="Yo no creo que nadie vino.";
 const report=auditMultilingualNegativeConcord(snap(text));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"ambiguous");
 assert.equal(report.findings[0].predicateEvidence.excerpt,"creo");
});

test("keeps Portuguese epistemic complement clauses ambiguous",()=>{
 const text="Eu não acho que ninguém veio.";
 const report=auditMultilingualNegativeConcord(snap(text,"pt"));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"ambiguous");
 assert.equal(report.findings[0].predicateEvidence.excerpt,"acho");
});
