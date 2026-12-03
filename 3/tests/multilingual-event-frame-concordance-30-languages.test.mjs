import test from "node:test";
import assert from "node:assert/strict";
import {compareMultilingualEventFrameParticipants} from "../dist/multilingual-event-frame-concordance.js";

const samples = [
  ["en","She is here.","She","is"],["zh","他去学校。","他","去"],["es","Ella es buena.","Ella","es"],
  ["fr","Elle est ici.","Elle","est"],["de","Sie ist hier.","Sie","ist"],["ru","Он идёт домой.","Он","идёт"],
  ["ja","彼は行く。","彼","行く"],["pt","Ela está aqui.","Ela","está"],["it","Lei è qui.","Lei","è"],
  ["ar","هو يذهب.","هو","يذهب"],["ko","그는 간다.","그는","간다"],["nl","Hij is hier.","Hij","is"],
  ["hi","वह जाता है।","वह","जाता"],["bn","সে যায়।","সে","যায়"],["ur","وہ جاتا ہے۔","وہ","جاتا"],
  ["tr","O eve gider.","O","gider"],["pl","On jest tutaj.","On","jest"],["sv","Hon är här.","Hon","är"],
  ["fa","او می‌رود.","او","می‌رود"],["id","Dia pergi.","Dia","pergi"],["vi","Anh đi.","Anh","đi"],
  ["el","Αυτός είναι εδώ.","Αυτός","είναι"],["he","הוא הולך.","הוא","הולך"],["uk","Він іде.","Він","іде"],
  ["ro","El merge.","El","merge"],["cs","On jde.","On","jde"],["th","เขาไปบ้าน","เขา","ไป"],
  ["da","Hun er her.","Hun","er"],["no","Han er her.","Han","er"],["ta","அவன் செல்.","அவன்","செல்"]
];

function evidence(snapshot,start,end) {
  return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    start,end,excerpt:snapshot.text.slice(start,end)};
}

test("compares event and predicate-frame participants for all 30 language codes",()=>{
  for (const [language,text,subject,verb] of samples) {
    const snapshot={projectId:"p",documentId:"concordance-"+language,revision:4,language,text,sourceFormat:"txt"};
    const subjectStart=text.indexOf(subject),verbStart=text.indexOf(verb);
    assert.notEqual(subjectStart,-1,language+" subject sample must exist");
    assert.notEqual(verbStart,-1,language+" predicate sample must exist");
    const mention=evidence(snapshot,subjectStart,subjectStart+subject.length);
    const predicate=evidence(snapshot,verbStart,verbStart+verb.length);
    const proposition=evidence(snapshot,0,text.length);
    const eventParticipants={
      version:"0.3.1",projectId:"p",documentId:snapshot.documentId,revision:4,
      links:[{eventId:"event-"+language,eventEvidence:proposition,entityId:"entity-"+language,
        propositionId:"prop-"+language,mentionEvidence:mention,participantId:"dep-"+language,
        dependencyRelationId:"rel-"+language,participantRole:"agent",syntacticFunction:"subject",
        voice:"active",participantExpressionStatus:"expressed",eventAssociation:"same-sentence-cooccurrence",
        eventAssociationStatus:"candidate",evidenceJoin:"exact-mention-and-entity",
        annotationOrigins:["synthetic-test"]}],
      unmatchedEventLinkIndexes:[],unmatchedDependencyLinkIndexes:[],ambiguousEventIds:[],
      counts:{links:1,eventEntityLinks:1,entityDependencyLinks:1,unmatchedEventLinks:0,
        unmatchedDependencyLinks:0,ambiguousLinks:0,syntheticLinks:1,humanAuthoredLinks:0},
      limitations:[]
    };
    const propositionFrames={
      version:"0.1.0",projectId:"p",documentId:snapshot.documentId,revision:4,language,
      propositions:[{propositionId:"prop-"+language,propositionEvidence:proposition,
        frame:{propositionId:"prop-"+language,documentId:snapshot.documentId,revision:4,language,
          annotationOrigin:"synthetic-test",predicateEvidence:predicate,
          participants:[{participantId:"frame-"+language,role:"agent",expressionStatus:"expressed",evidence:mention}]},
        operatorPairs:[],operatorStatus:"no-contained-pair-detected",interpretationStatus:"not-interpreted"}],
      counts:{propositions:1,participants:1,expressedParticipants:1,unexpressedParticipants:0,
        unknownParticipants:0,operatorPairs:0,propositionsWithOperatorPairs:0,syntheticFrames:1,humanAuthoredFrames:0},
      limitations:[]
    };
    const report=compareMultilingualEventFrameParticipants({snapshot,eventParticipants,propositionFrames});
    assert.equal(report.concordances.length,1,language+" exact participant span should concord");
    assert.equal(report.concordances[0].roleLabelComparison,"same-label");
    assert.equal(report.concordances[0].associationStatus,"candidate");
    assert.equal(report.counts.syntheticConcordances,1);
    assert.equal(report.counts.humanAuthoredConcordances,0);
    assert.equal(report.counts.unmatchedEventParticipants,0);
    assert.equal(report.counts.unmatchedFrameParticipants,0);
  }
});

test("does not match participants whose source spans differ",()=>{
  const [language,text,subject,verb]=samples[0];
  const snapshot={projectId:"p",documentId:"span-mismatch",revision:1,language,text,sourceFormat:"txt"};
  const proposition=evidence(snapshot,0,text.length),verbStart=text.indexOf(verb);
  const mention=evidence(snapshot,0,subject.length),wrongMention=evidence(snapshot,1,subject.length);
  const eventParticipants={version:"0.3.1",projectId:"p",documentId:snapshot.documentId,revision:1,
    links:[{eventId:"e",eventEvidence:proposition,entityId:"x",propositionId:"p1",mentionEvidence:mention,
      participantId:"d",dependencyRelationId:"r",participantRole:"agent",syntacticFunction:"subject",voice:"active",
      participantExpressionStatus:"expressed",eventAssociation:"same-sentence-cooccurrence",eventAssociationStatus:"candidate",
      evidenceJoin:"exact-mention-and-entity",annotationOrigins:["synthetic-test"]}],
    unmatchedEventLinkIndexes:[],unmatchedDependencyLinkIndexes:[],ambiguousEventIds:[],
    counts:{links:1,eventEntityLinks:1,entityDependencyLinks:1,unmatchedEventLinks:0,unmatchedDependencyLinks:0,
      ambiguousLinks:0,syntheticLinks:1,humanAuthoredLinks:0},limitations:[]};
  const propositionFrames={version:"0.1.0",projectId:"p",documentId:snapshot.documentId,revision:1,language,
    propositions:[{propositionId:"p1",propositionEvidence:proposition,
      frame:{propositionId:"p1",documentId:snapshot.documentId,revision:1,language,annotationOrigin:"synthetic-test",
        predicateEvidence:evidence(snapshot,verbStart,verbStart+verb.length),
        participants:[{participantId:"f",role:"agent",expressionStatus:"expressed",evidence:wrongMention}]},
      operatorPairs:[],operatorStatus:"no-contained-pair-detected",interpretationStatus:"not-interpreted"}],
    counts:{propositions:1,participants:1,expressedParticipants:1,unexpressedParticipants:0,unknownParticipants:0,
      operatorPairs:0,propositionsWithOperatorPairs:0,syntheticFrames:1,humanAuthoredFrames:0},limitations:[]};
  const report=compareMultilingualEventFrameParticipants({snapshot,eventParticipants,propositionFrames});
  assert.equal(report.concordances.length,0);
  assert.deepEqual(report.unmatchedEventParticipantIndexes,[0]);
  assert.deepEqual(report.unmatchedFrameParticipantIds,["f"]);
});
