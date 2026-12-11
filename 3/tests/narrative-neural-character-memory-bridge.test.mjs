import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceNarrativeNeuralCharacterMemory,
  createNarrativeNeuralCharacterMemorySnapshot,
  deserializeNarrativeNeuralCharacterMemorySnapshot,
  predictFromNarrativeNeuralCharacterMemory,
  serializeNarrativeNeuralCharacterMemorySnapshot
} from "../dist/index.js";

function fakeModel(version="0.6.1"){
  return {
    exportArtifact:()=>({version}),
    supportsLanguageVariant:(language,variant)=>language==="en"&&variant==="en-CA",
    createInitialMemoryState:(language,variant)=>({
      modelVersion:version+":memory",language,variant,hiddenState:[0,0],processedChunks:0,chaptersSeen:0
    }),
    advanceMemory:(text,language,variant,previousState)=>{
      const prior=previousState??{
        modelVersion:version+":memory",language,variant,hiddenState:[0,0],processedChunks:0,chaptersSeen:0
      };
      const delta=Math.min(text.length/100,0.8);
      return {...prior,hiddenState:[Math.tanh(prior.hiddenState[0]+delta),Math.tanh(prior.hiddenState[1]+delta/2)],
        processedChunks:prior.processedChunks+1,chaptersSeen:prior.chaptersSeen+1};
    },
    predictFromMemoryState:(task,state)=>({
      task,label:state.hiddenState[0]>0.5?"signal-present":"signal-absent",
      confidence:state.hiddenState[0],abstained:false
    })
  };
}
function snapshot(documentId,revision,text){
  return {projectId:"project-1",documentId,revision,language:"en",sourceFormat:"txt",text};
}
function entry({
  entryId,domain,continuityGroupId,sourceCharacterId,scopedCharacterId,itemId,timelineId,
  documentId,revision=1,documentOrder,chronologyOrder=1,text,sourceStatus="supported",sequenceStatus="ordered"
}){
  const start=text.indexOf(arguments[0].excerpt);
  const excerpt=arguments[0].excerpt;
  return {
    entryId,domain,continuityGroupId,sourceCharacterId,scopedCharacterId,itemId,timelineId,
    documentId,revision,documentOrder,chronologyOrder,eventKind:"learned",
    epistemicOrOriginKind:"witnessed",sourceRelation:"transmitted",sourceEventId:"event-"+entryId,
    evidence:{projectId:"project-1",documentId,revision,start,end:start+excerpt.length,excerpt},
    sourceStatus,sequenceStatus
  };
}
function fixture(){
  const text1="Alice learns the secret. Bob hides the map.";
  const text2="Alice remembers the secret. Bob may have heard the rumor.";
  const doc1=snapshot("doc-1",1,text1),doc2=snapshot("doc-2",1,text2);
  const a1=entry({entryId:"entry-a1",domain:"knowledge",continuityGroupId:"group-a",
    sourceCharacterId:"source-a",scopedCharacterId:"character-a",itemId:"secret",timelineId:"timeline-a",
    documentId:"doc-1",documentOrder:1,text:text1,excerpt:"Alice learns the secret."});
  const a2=entry({entryId:"entry-a2",domain:"knowledge",continuityGroupId:"group-a",
    sourceCharacterId:"source-a",scopedCharacterId:"character-a",itemId:"secret",timelineId:"timeline-a",
    documentId:"doc-2",documentOrder:2,text:text2,excerpt:"Alice remembers the secret."});
  const b1=entry({entryId:"entry-b1",domain:"memory",continuityGroupId:"group-b",
    sourceCharacterId:"source-b",scopedCharacterId:"character-b",itemId:"map",timelineId:"timeline-b",
    documentId:"doc-1",documentOrder:1,text:text1,excerpt:"Bob hides the map."});
  const b2=entry({entryId:"entry-b2",domain:"memory",continuityGroupId:"group-b",
    sourceCharacterId:"source-b",scopedCharacterId:"character-b",itemId:"map",timelineId:"timeline-b",
    documentId:"doc-2",documentOrder:2,text:text2,excerpt:"Bob may have heard the rumor.",
    sourceStatus:"ambiguous",sequenceStatus:"order-tie"});
  const report={version:"0.1.0",projectId:"project-1",tracks:[
    {trackId:"track-a",continuityGroupId:"group-a",domain:"knowledge",itemId:"secret",
      timelineId:"timeline-a",status:"ordered-observations",entries:[a1,a2]},
    {trackId:"track-b",continuityGroupId:"group-b",domain:"memory",itemId:"map",
      timelineId:"timeline-b",status:"contains-ambiguity",entries:[b1,b2]}
  ],counts:{tracks:2,entries:4,knowledgeEntries:2,memoryEntries:2,ambiguousEntries:1,tiedEntries:1,characters:2},
    limitations:[]};
  return {report,snapshots:[doc1,doc2],localeByDocument:{
    "doc-1":{language:"en",variant:"en-CA"},"doc-2":{language:"en",variant:"en-CA"}
  }};
}

test("persists isolated neural state and structured knowledge per character across documents",()=>{
  const model=fakeModel();
  const input=fixture();
  const {state,diagnostics}=advanceNarrativeNeuralCharacterMemory(model,input);
  assert.equal(state.generation,1);
  assert.equal(state.characters.length,2);
  assert.deepEqual(diagnostics,{processedEntries:3,duplicateEntries:0,quarantinedEntries:1,
    duplicateQuarantinedEntries:0,updatedCharacters:2,updatedDocuments:2});
  const alice=state.characters.find(item=>item.characterId==="character-a");
  const bob=state.characters.find(item=>item.characterId==="character-b");
  assert.equal(alice.documentsSeen,2);
  assert.equal(alice.evidenceEntriesSeen,2);
  assert.equal(alice.neuralState.chaptersSeen,2);
  assert.equal(alice.tracks[0].latestEventKind,"learned");
  assert.equal(alice.tracks[0].entryCount,2);
  assert.equal(bob.documentsSeen,1);
  assert.equal(bob.evidenceEntriesSeen,1);
  assert.equal(bob.neuralState.chaptersSeen,1);
  assert.equal(state.processedEntries.length,3);
  assert.equal(state.quarantinedEntries.length,1);
  assert.equal(state.quarantinedEntries[0].reason,"ambiguous-and-order-tied");
  assert.equal(JSON.stringify(state).includes("Alice learns the secret."),false);
  assert.equal(JSON.stringify(state).includes("Bob hides the map."),false);

  const alicePrediction=predictFromNarrativeNeuralCharacterMemory(model,state,{
    characterId:"character-a",language:"en",variant:"en-CA",task:"memory"
  });
  const bobPrediction=predictFromNarrativeNeuralCharacterMemory(model,state,{
    characterId:"character-b",language:"en",variant:"en-CA",task:"memory"
  });
  assert.ok(alicePrediction);
  assert.ok(bobPrediction);
  assert.notDeepEqual(alicePrediction.prediction,bobPrediction.prediction);
  assert.equal(predictFromNarrativeNeuralCharacterMemory(model,state,{
    characterId:"missing",language:"en",variant:"en-CA",task:"memory"
  }),null);
});

test("supports checksummed persistence, duplicate idempotency and generation compare-and-swap",()=>{
  const model=fakeModel(),input=fixture();
  const first=advanceNarrativeNeuralCharacterMemory(model,input);
  const serialized=serializeNarrativeNeuralCharacterMemorySnapshot(first.state);
  const restored=deserializeNarrativeNeuralCharacterMemorySnapshot(serialized,model);
  assert.deepEqual(restored,first.state);

  const duplicate=advanceNarrativeNeuralCharacterMemory(model,{
    ...input,previousState:restored,expectedGeneration:1
  });
  assert.equal(duplicate.state.generation,1);
  assert.equal(duplicate.diagnostics.processedEntries,0);
  assert.equal(duplicate.diagnostics.duplicateEntries,3);
  assert.equal(duplicate.diagnostics.duplicateQuarantinedEntries,1);
  assert.throws(()=>advanceNarrativeNeuralCharacterMemory(model,{
    ...input,previousState:restored,expectedGeneration:0
  }),/Conflicto CAS/u);

  const tampered=JSON.parse(serialized);
  tampered.state.generation=9;
  assert.throws(()=>deserializeNarrativeNeuralCharacterMemorySnapshot(JSON.stringify(tampered),model),
    /checksum/u);
  assert.throws(()=>deserializeNarrativeNeuralCharacterMemorySnapshot(serialized,fakeModel("0.7.0")),
    /otra versión/u);
});

test("rejects mismatched evidence, unsupported locales and out-of-order documents",()=>{
  const model=fakeModel(),input=fixture();
  const mismatch=fixture();
  mismatch.snapshots[0]={...mismatch.snapshots[0],text:"Different source text."};
  assert.throws(()=>advanceNarrativeNeuralCharacterMemory(model,mismatch),/no coincide exactamente/u);

  const unsupported=fixture();
  unsupported.localeByDocument["doc-1"]={language:"fr",variant:"fr-FR"};
  assert.throws(()=>advanceNarrativeNeuralCharacterMemory(model,unsupported),/locale no cubierto/u);

  const first=advanceNarrativeNeuralCharacterMemory(model,input);
  const laterText="Alice recalls another promise.";
  const laterSnapshot=snapshot("doc-0",1,laterText);
  const laterEntry=entry({entryId:"entry-a0",domain:"knowledge",continuityGroupId:"group-a",
    sourceCharacterId:"source-a",scopedCharacterId:"character-a",itemId:"secret",timelineId:"timeline-a",
    documentId:"doc-0",documentOrder:0,text:laterText,excerpt:laterText});
  const earlierReport={version:"0.1.0",projectId:"project-1",tracks:[
    {trackId:"track-a",continuityGroupId:"group-a",domain:"knowledge",itemId:"secret",
      timelineId:"timeline-a",status:"ordered-observations",entries:[laterEntry]}
  ],counts:{tracks:1,entries:1,knowledgeEntries:1,memoryEntries:0,ambiguousEntries:0,tiedEntries:0,characters:1},
    limitations:[]};
  assert.throws(()=>advanceNarrativeNeuralCharacterMemory(model,{
    report:earlierReport,snapshots:[laterSnapshot],
    localeByDocument:{"doc-0":{language:"en",variant:"en-CA"}},previousState:first.state
  }),/fuera de orden/u);
});

test("creates an empty persistent character memory snapshot bound to the model version",()=>{
  const state=createNarrativeNeuralCharacterMemorySnapshot("project-1",fakeModel());
  assert.equal(state.version,"0.1.0");
  assert.equal(state.modelVersion,"0.6.1");
  assert.equal(state.generation,0);
  assert.deepEqual(state.characters,[]);
});


test("keeps processed-entry fingerprints stable when aggregate track status changes",()=>{
  const model=fakeModel(),input=fixture();
  const track=input.report.tracks.find(item=>item.trackId==="track-a");
  const firstReport={
    ...input.report,
    tracks:[{...track,entries:[track.entries[0]]}],
    counts:{tracks:1,entries:1,knowledgeEntries:1,memoryEntries:0,ambiguousEntries:0,tiedEntries:0,characters:1}
  };
  const first=advanceNarrativeNeuralCharacterMemory(model,{
    report:firstReport,snapshots:[input.snapshots[0]],
    localeByDocument:{"doc-1":{language:"en",variant:"en-CA"}}
  });
  const ambiguous=entry({
    entryId:"entry-a3",domain:"knowledge",continuityGroupId:"group-a",
    sourceCharacterId:"source-a",scopedCharacterId:"character-a",itemId:"secret",timelineId:"timeline-a",
    documentId:"doc-2",documentOrder:2,chronologyOrder:2,
    text:input.snapshots[1].text,excerpt:"Alice remembers the secret.",
    sourceStatus:"ambiguous"
  });
  const expandedReport={
    ...input.report,
    tracks:input.report.tracks.map(item=>item.trackId==="track-a"
      ? {...item,status:"contains-ambiguity",entries:[...item.entries,ambiguous]}
      : item),
    counts:{...input.report.counts,entries:5,knowledgeEntries:3,ambiguousEntries:2}
  };
  const second=advanceNarrativeNeuralCharacterMemory(model,{
    ...input,report:expandedReport,previousState:first.state,expectedGeneration:1
  });
  assert.equal(second.diagnostics.duplicateEntries,1);
  assert.equal(second.diagnostics.processedEntries,2);
  assert.equal(second.diagnostics.quarantinedEntries,2);
  assert.equal(second.state.generation,2);
});


test("loads, commits and idempotently reuses durable character memory through atomic CAS",async()=>{
  const {advanceAndPersistNarrativeNeuralCharacterMemory,loadNarrativeNeuralCharacterMemory}=await import("../dist/index.js");
  const model=fakeModel(),input=fixture(),records=new Map();
  const store={
    read:async projectId=>records.get(projectId)??null,
    compareAndSwap:async(projectId,expectedGeneration,serialized)=>{
      const current=records.get(projectId);
      const currentGeneration=current===undefined?0:JSON.parse(current).state.generation;
      if(currentGeneration!==expectedGeneration)return false;
      const next=JSON.parse(serialized);
      if(next.state.generation!==expectedGeneration+1)return false;
      records.set(projectId,serialized);
      return true;
    }
  };
  const first=await advanceAndPersistNarrativeNeuralCharacterMemory(model,store,input);
  assert.equal(first.persisted,true);
  assert.equal(first.state.generation,1);
  const restored=await loadNarrativeNeuralCharacterMemory(model,store,"project-1");
  assert.deepEqual(restored,first.state);

  const duplicate=await advanceAndPersistNarrativeNeuralCharacterMemory(model,store,input);
  assert.equal(duplicate.persisted,false);
  assert.equal(duplicate.state.generation,1);
  assert.equal(duplicate.diagnostics.processedEntries,0);
});

test("rejects concurrent durable memory writers instead of overwriting a newer generation",async()=>{
  const {advanceAndPersistNarrativeNeuralCharacterMemory}=await import("../dist/index.js");
  const model=fakeModel(),input=fixture();
  const store={
    read:async()=>null,
    compareAndSwap:async()=>false
  };
  await assert.rejects(
    advanceAndPersistNarrativeNeuralCharacterMemory(model,store,input),
    /Conflicto CAS de memoria narrativa/u
  );
});

test("rejects a durable snapshot stored under a different project key",async()=>{
  const {loadNarrativeNeuralCharacterMemory,serializeNarrativeNeuralCharacterMemorySnapshot}=await import("../dist/index.js");
  const model=fakeModel();
  const other=createNarrativeNeuralCharacterMemorySnapshot("other-project",model);
  const store={read:async()=>serializeNarrativeNeuralCharacterMemorySnapshot(other),compareAndSwap:async()=>false};
  await assert.rejects(loadNarrativeNeuralCharacterMemory(model,store,"project-1"),/otro proyecto/u);
});
