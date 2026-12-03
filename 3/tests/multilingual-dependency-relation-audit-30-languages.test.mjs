import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualDependencyRelations} from "../dist/multilingual-dependency-relation-audit.js";

const samples = [
  ["en","She is here.","is"],["zh","他去学校。","去"],["es","Ella es buena.","es"],
  ["fr","Elle est ici.","est"],["de","Sie ist hier.","ist"],["ru","Он идёт домой.","идёт"],
  ["ja","彼は行く。","行く"],["pt","Ela está aqui.","está"],["it","Lei è qui.","è"],
  ["ar","هو يذهب.","يذهب"],["ko","그는 간다.","간다"],["nl","Hij is hier.","is"],
  ["hi","वह जाता है।","जाता"],["bn","সে যায়।","যায়"],["ur","وہ جاتا ہے۔","جاتا"],
  ["tr","O eve gider.","gider"],["pl","On jest tutaj.","jest"],["sv","Hon är här.","är"],
  ["fa","او می‌رود.","می‌رود"],["id","Dia pergi.","pergi"],["vi","Anh đi.","đi"],
  ["el","Αυτός είναι εδώ.","είναι"],["he","הוא הולך.","הולך"],["uk","Він іде.","іде"],
  ["ro","El merge.","merge"],["cs","On jde.","jde"],["th","เขาไปบ้าน","ไป"],
  ["da","Hun er her.","er"],["no","Han er her.","er"],["ta","அவன் செல்.","செல்"]
];

function evidence(snapshot,start,end) {
  return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    start,end,excerpt:snapshot.text.slice(start,end)};
}

test("validates explicitly annotated dependency links across all 30 language codes",()=>{
  for (const [language,text,lexeme] of samples) {
    const snapshot={projectId:"p",documentId:"dependency-"+language,revision:3,language,text,sourceFormat:"txt"};
    const predicateStart=text.indexOf(lexeme);
    assert.notEqual(predicateStart,-1,language+" sample must contain its predicate target");
    const participantEnd=text.slice(0,predicateStart).trimEnd().length;
    assert.ok(participantEnd>0,language+" sample must have a preceding participant span");
    const participantId="participant-"+language;
    const propositionId="proposition-"+language;
    const frame={
      annotationId:"frame-"+language,propositionId,language,
      propositionEvidence:evidence(snapshot,0,text.length),
      predicateEvidence:evidence(snapshot,predicateStart,predicateStart+lexeme.length),
      participants:[{participantId,role:"agent",expressionStatus:"expressed",
        evidence:evidence(snapshot,0,participantEnd)}],
      annotationOrigin:"synthetic-test"
    };
    const relation={
      relationId:"dependency-"+language,propositionId,participantId,
      syntacticFunction:"subject",voice:"active",annotationOrigin:"synthetic-test"
    };
    const report=auditMultilingualDependencyRelations({snapshot,frames:[frame],relations:[relation]});
    assert.equal(report.relations.length,1,language+" must retain its explicit dependency annotation");
    assert.equal(report.relations[0].participantRole,"agent");
    assert.equal(report.relations[0].syntacticFunction,"subject");
    assert.equal(report.relations[0].annotationOrigin,"synthetic-test");
    assert.equal(report.counts.syntheticRelations,1);
    assert.equal(report.counts.humanAuthoredRelations,0);
    assert.equal(report.relations[0].relationEvidenceStatus,"not-supplied");
  }
});

test("keeps semantic role and syntactic function as separate annotation dimensions",()=>{
  const [language,text,lexeme]=samples[0];
  const snapshot={projectId:"p",documentId:"separation",revision:1,language,text,sourceFormat:"txt"};
  const predicateStart=text.indexOf(lexeme);
  const frame={annotationId:"f",propositionId:"p1",language,
    propositionEvidence:evidence(snapshot,0,text.length),
    predicateEvidence:evidence(snapshot,predicateStart,predicateStart+lexeme.length),
    participants:[{participantId:"x",role:"patient",expressionStatus:"expressed",evidence:evidence(snapshot,0,3)}],
    annotationOrigin:"synthetic-test"};
  const report=auditMultilingualDependencyRelations({snapshot,frames:[frame],relations:[
    {relationId:"r",propositionId:"p1",participantId:"x",syntacticFunction:"subject",voice:"passive",annotationOrigin:"synthetic-test"}
  ]});
  assert.equal(report.relations[0].participantRole,"patient");
  assert.equal(report.relations[0].syntacticFunction,"subject");
  assert.equal(report.relations[0].voice,"passive");
});
