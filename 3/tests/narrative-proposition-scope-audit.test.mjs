import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativePropositionScopes } from "../dist/narrative-proposition-scope-audit.js";
const fixtureOrigin="synthetic_test";
const snapshot={projectId:"p",documentId:"d",revision:1,language:"es",text:"Quizá Ana no llegue mañana.",sourceFormat:"txt"};
const ev=(start,end)=>({projectId:"p",documentId:"d",revision:1,start,end,excerpt:snapshot.text.slice(start,end)});
function annotation(){return {annotationId:"a1",propositionId:"p1",language:"es",propositionEvidence:ev(6,26),scopeEvidence:ev(0,26),
 cues:[{cueId:"c1",kind:"negation",evidence:ev(10,12)},{cueId:"c2",kind:"possibility",evidence:ev(0,5)}],
 readings:[{readingId:"r1",status:"ambiguous",polarity:"negated",modality:"possible",attribution:"narrator",rationale:"La negación y la posibilidad se anotan como lectura de prueba."}],annotationOrigin:"synthetic-test"};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("1. valida evidencia y conserva lectura anotada",()=>{const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[annotation()]});assert.equal(r.counts.annotations,1);assert.equal(r.findings[0].status,"ambiguous");});
test("2. conserva pistas y alcance",()=>{const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[annotation()]});assert.equal(r.counts.cues,2);assert.equal(r.findings[0].scopeContainsProposition,true);});
test("3. no acepta excerpt alterado",()=>{const a=annotation();a.scopeEvidence={...a.scopeEvidence,excerpt:"texto distinto"};assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));});
test("4. no acepta idioma distinto al snapshot",()=>{const a=annotation();a.language="en";assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));});
test("5. exige que la pista toque el alcance",()=>{const a=annotation();a.scopeEvidence=ev(0,5);assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));});
test("6. conserva lecturas alternativas sin resolverlas",()=>{const a=annotation();a.readings.push({readingId:"r2",status:"candidate",polarity:"undetermined",modality:"undetermined",attribution:"unspecified",rationale:"Lectura alternativa sintética."});const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]});assert.equal(r.counts.readings,2);assert.equal(r.counts.candidateReadings,1);});
test("7. rechaza IDs de lectura duplicados",()=>{const a=annotation();a.readings.push({...a.readings[0]});assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));});
test("8. rechaza evidencia de otro documento",()=>{const a=annotation();a.propositionEvidence={...a.propositionEvidence,documentId:"other"};assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));});
test("9. separa procedencia sintética de anotación humana",()=>{const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[annotation()]});assert.equal(r.counts.syntheticAnnotations,1);assert.equal(r.counts.humanAuthoredAnnotations,0);});
test("10. no interpreta el alcance como relación causal",()=>{const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[annotation()]});assert.equal(r.findings[0].status,"ambiguous");assert.ok(r.limitations.some(x=>x.includes("no descubre")) );});

test("no marca como supported una proposición con lecturas apoyadas y candidatas en competencia",()=>{
 const a=annotation();
 a.readings[0].status="supported";
 a.readings.push({readingId:"r2",status:"candidate",polarity:"affirmed",modality:"undetermined",attribution:"unspecified",rationale:"Lectura alternativa aún no resuelta."});
 const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]});
 assert.equal(r.findings[0].status,"ambiguous");
 assert.equal(r.counts.supportedReadings,1);
 assert.equal(r.counts.candidateReadings,1);
});
test("un conjunto de lecturas exclusivamente supported conserva ese estado",()=>{
 const a=annotation();a.readings[0].status="supported";
 const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]});
 assert.equal(r.findings[0].status,"supported");
});

test("exige attributionId para una lectura atribuida a un personaje",()=>{
 const a=annotation();a.readings[0].attribution="character";
 assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));
 a.readings[0].attributionId="character-ana";
 const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]});
 assert.equal(r.findings[0].readings[0].attributionId,"character-ana");
});
test("exige attributionId para una fuente externa",()=>{
 const a=annotation();a.readings[0].attribution="external-source";
 assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));
 a.readings[0].attributionId="source-report-1";
 const r=auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]});
 assert.equal(r.findings[0].readings[0].attribution,"external-source");
});
test("no exige identidad externa para narrador o atribución no especificada",()=>{
 const a=annotation();a.readings[0].attribution="narrator";
 assert.doesNotThrow(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));
 a.readings[0].attribution="unspecified";
 assert.doesNotThrow(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}));
});


test("rejects a scope disjoint from its proposition even when a cue overlaps that scope",()=>{
 const a=annotation();
 a.scopeEvidence=ev(0,5);
 a.cues=[{cueId:"c-scope",kind:"possibility",evidence:ev(0,5)}];
 assert.throws(()=>auditNarrativePropositionScopes({snapshots:[snapshot],annotations:[a]}),/solaparse con la evidencia de la proposición/);
});


test("rejects unsupported and inherited runtime language names in snapshots",()=>{
 for(const language of ["__proto__","constructor","toString","xx"]){
  const malformedSnapshot={...snapshot,language};
  const a=annotation();a.language=language;
  assert.throws(()=>auditNarrativePropositionScopes({snapshots:[malformedSnapshot],annotations:[a]}),/idioma no admitido/);
 }
});


test("rejects evidence boundaries that split a UTF-16 surrogate pair",()=>{
 const unicodeSnapshot={...snapshot,documentId:"unicode",text:"A😀B"};
 const unicodeEvidence=(start,end)=>({projectId:"p",documentId:"unicode",revision:1,start,end,excerpt:unicodeSnapshot.text.slice(start,end)});
 const a=annotation();
 a.propositionEvidence=unicodeEvidence(1,3);
 a.scopeEvidence=unicodeEvidence(0,4);
 a.cues=[];
 assert.doesNotThrow(()=>auditNarrativePropositionScopes({snapshots:[unicodeSnapshot],annotations:[a]}));
 a.propositionEvidence=unicodeEvidence(1,2);
 assert.throws(()=>auditNarrativePropositionScopes({snapshots:[unicodeSnapshot],annotations:[a]}),/no coincide exactamente/);
});


test("orders scope findings by ordinal document and annotation identifiers",()=>{
 const later={...snapshot,documentId:"ä-doc"};
 const earlier={...snapshot,documentId:"z-doc"};
 const make=(doc,id)=>{const a=annotation();a.annotationId=id;a.propositionEvidence={...a.propositionEvidence,documentId:doc.documentId};a.scopeEvidence={...a.scopeEvidence,documentId:doc.documentId};a.cues=a.cues.map(x=>({...x,cueId:id+":"+x.cueId,evidence:{...x.evidence,documentId:doc.documentId}}));a.readings=a.readings.map(x=>({...x,readingId:id+":"+x.readingId}));return a;};
 const report=auditNarrativePropositionScopes({snapshots:[later,earlier],annotations:[make(later,"ä-id"),make(earlier,"z-id")]});
 assert.deepEqual(report.findings.map(x=>x.documentId),["z-doc","ä-doc"]);
});
