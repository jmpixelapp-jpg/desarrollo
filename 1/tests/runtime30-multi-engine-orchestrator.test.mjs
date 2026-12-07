import test from "node:test";
import assert from "node:assert/strict";
import { analyzeWithRuntime30Engines, createRuntime30EngineRequest } from "../dist/runtime30-multi-engine-orchestrator.js";

const request=createRuntime30EngineRequest({
  text:"The old key opened the door.",
  languageTag:"en",
  requestedLayers:["morphology","syntax","semantics","ambiguity"],
  contextBefore:"She found a key.",
});
const evidence=(engine,status,layer="semantics",id=engine)=>({
  evidenceId:id,engine,engineVersion:"test-1",languageTag:"en",layer,status,
  payload:{reading:id},score:0.9,scoreMeaning:"test score, not calibrated",
  sourceKind:"project-owned",provenance:[engine],
});
const response=(engine,items)=>({engine,engineVersion:"test-1",evidence:items,diagnostics:[]});

test("runs all three engines concurrently and retains their complete evidence ledger",async()=>{
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[evidence("statistical","candidate")])},
    neural:{kind:"neural",modelId:"own-model",modelVersion:"0.1",analyze:async()=>response("neural",[evidence("neural","candidate")])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[evidence("linguistic-specialist","candidate","syntax")])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.status,"complete");
  assert.deepEqual(result.executedEngines,["statistical","neural","linguistic-specialist"]);
  assert.equal(result.evidence.length,3);
  assert.equal(result.reconciliation.evidence.length,3);
  assert.equal(result.reconciliation.status,"insufficient-evidence");
});

test("does not discard contradictions when engines disagree",async()=>{
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[evidence("statistical","supported","semantics","literal")])},
    neural:{kind:"neural",modelId:"own-model",modelVersion:"0.1",analyze:async()=>response("neural",[evidence("neural","contradicted","semantics","figurative")])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.reconciliation.status,"ambiguous");
  assert.equal(result.evidence.length,2);
  assert.deepEqual(result.reconciliation.unresolvedEvidenceIds,["literal","figurative"]);
});

test("returns partial evidence if one engine fails and does not hide its failure",async()=>{
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[evidence("statistical","candidate")])},
    neural:{kind:"neural",modelId:"own-model",modelVersion:"0.1",analyze:async()=>{throw new Error("checkpoint unavailable");}},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.status,"partial");
  assert.deepEqual(result.unavailableEngines,["neural"]);
  assert.match(result.failures[0].message,/details were withheld/);
  assert.doesNotMatch(result.failures[0].message,/checkpoint unavailable/);
  assert.equal(result.evidence.length,1);
});

test("validates and deduplicates requested layers without inventing context",()=>{
  assert.deepEqual(request.requestedLayers,["morphology","syntax","semantics","ambiguity"]);
  assert.equal(request.contextAfter,undefined);
  assert.throws(()=>createRuntime30EngineRequest({text:"",languageTag:"en",requestedLayers:["syntax"]}),/must not be empty/);
});


test("rejects unknown or non-canonical locale tags instead of silently falling back",()=>{
  for(const languageTag of ["en-ZZ","EN","und","mul","xx"]) {
    assert.throws(
      ()=>createRuntime30EngineRequest({text:"hello",languageTag,requestedLayers:["syntax"]}),
      /exact canonical tag/,
    );
  }
  assert.equal(createRuntime30EngineRequest({text:"hello",languageTag:"pt-BR",requestedLayers:["syntax"]}).languageTag,"pt-BR");
});

test("rejects unsupported layers, malformed context and oversized requests",()=>{
  assert.throws(
    ()=>createRuntime30EngineRequest({text:"hello",languageTag:"en",requestedLayers:["translation"]}),
    /layer is not supported/,
  );
  assert.throws(
    ()=>createRuntime30EngineRequest({text:"hello",languageTag:"en",requestedLayers:["syntax"],contextBefore:42}),
    /contextBefore must be a string/,
  );
  assert.throws(
    ()=>createRuntime30EngineRequest({text:"x".repeat(1_048_577),languageTag:"en",requestedLayers:["syntax"]}),
    /analysis limit/,
  );
  assert.throws(
    ()=>createRuntime30EngineRequest({text:"hello",languageTag:"en",requestedLayers:["syntax"],contextBefore:"x".repeat(65_537)}),
    /context limit/,
  );
});


test("times out a stalled engine independently while preserving other engines' results",async()=>{
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>new Promise(()=>{})},
    neural:{kind:"neural",modelId:"own-model",modelVersion:"0.1",analyze:async()=>response("neural",[evidence("neural","candidate")])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request,{timeoutMs:10});
  assert.equal(result.status,"partial");
  assert.deepEqual(result.unavailableEngines,["statistical"]);
  assert.equal(result.failures[0]?.code,"ENGINE_TIMEOUT");
  assert.deepEqual(result.executedEngines,["neural","linguistic-specialist"]);
  assert.equal(result.evidence.length,1);
});

test("validates per-engine execution deadlines",async()=>{
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  await assert.rejects(()=>analyzeWithRuntime30Engines(bundle,request,{timeoutMs:0}),/between 1 and 60000/);
  await assert.rejects(()=>analyzeWithRuntime30Engines(bundle,request,{timeoutMs:60_001}),/between 1 and 60000/);
});

test("does not copy exception text that could contain manuscript or corpus fragments into diagnostics",async()=>{
  const secret="PRIVATE-MANUSCRIPT-FRAGMENT-DO-NOT-LOG";
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>{throw new Error("parser failed near "+secret);}},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.status,"partial");
  assert.doesNotMatch(JSON.stringify(result.failures),new RegExp(secret));
  assert.match(result.failures[0].message,/withheld to protect source text/);
});

test("rejects evidence emitted for a different locale or unrequested layer",async()=>{
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[
      {...evidence("statistical","candidate","syntax","wrong-locale"),languageTag:"fr"}
    ])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.status,"partial");
  assert.deepEqual(result.executedEngines,["linguistic-specialist"]);
  assert.deepEqual(result.unavailableEngines,["statistical"]);
  assert.equal(result.evidence.length,0);
});

test("rejects duplicate evidence identifiers from one engine",async()=>{
  const duplicate=evidence("statistical","candidate","syntax","duplicate-id");
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[duplicate,{...duplicate,payload:{reading:"second"}}])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.status,"partial");
  assert.deepEqual(result.unavailableEngines,["statistical"]);
  assert.equal(result.evidence.length,0);
});


test("rejects malformed evidence metadata, non-finite scores and out-of-range spans",async()=>{
  const invalidItems=[
    {...evidence("statistical","candidate"),score:Number.NaN},
    {...evidence("statistical","candidate"),span:{start:-1,end:2}},
    {...evidence("statistical","candidate"),span:{start:2,end:999}},
    {...evidence("statistical","candidate"),provenance:[]},
    {...evidence("statistical","candidate"),scoreMeaning:""},
    {...evidence("statistical","candidate"),sourceKind:"unknown"},
  ];
  for(const invalid of invalidItems){
    const bundle={
      statistical:{kind:"statistical",analyze:async()=>response("statistical",[invalid])},
      linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
    };
    const result=await analyzeWithRuntime30Engines(bundle,request);
    assert.equal(result.status,"partial");
    assert.deepEqual(result.unavailableEngines,["statistical"]);
    assert.equal(result.evidence.length,0);
  }
});

test("rejects empty engine versions and malformed diagnostics",async()=>{
  const invalidResponses=[
    {...response("statistical",[]),engineVersion:"  "},
    {...response("statistical",[]),diagnostics:[42]},
  ];
  for(const invalidResponse of invalidResponses){
    const bundle={
      statistical:{kind:"statistical",analyze:async()=>invalidResponse},
      linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
    };
    const result=await analyzeWithRuntime30Engines(bundle,request);
    assert.equal(result.status,"partial");
    assert.deepEqual(result.unavailableEngines,["statistical"]);
  }
});


test("revalidates direct JavaScript requests before exposing text to any engine",async()=>{
  let calls=0;
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>{calls++;return response("statistical",[]);}},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>{calls++;return response("linguistic-specialist",[]);}},
  };
  await assert.rejects(
    ()=>analyzeWithRuntime30Engines(bundle,{text:"hello",languageTag:"en-ZZ",requestedLayers:["syntax"]}),
    /exact canonical tag/,
  );
  await assert.rejects(
    ()=>analyzeWithRuntime30Engines(bundle,{text:"hello",languageTag:"en",requestedLayers:["translation"]}),
    /layer is not supported/,
  );
  await assert.rejects(
    ()=>analyzeWithRuntime30Engines(bundle,{text:"hello",languageTag:"en",requestedLayers:["syntax"],contextBefore:"x".repeat(65_537)}),
    /context limit/,
  );
  assert.equal(calls,0,"invalid input must be rejected before any engine receives it");
});

test("snapshots mutable direct requests so engine execution uses a frozen deduplicated layer list",async()=>{
  let received;
  const direct={text:"hello",languageTag:"en",requestedLayers:["syntax","syntax"]};
  const bundle={
    statistical:{kind:"statistical",analyze:async value=>{received=value;return response("statistical",[]);}},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  await analyzeWithRuntime30Engines(bundle,direct);
  direct.requestedLayers.push("semantics");
  assert.deepEqual(received.requestedLayers,["syntax"]);
  assert.equal(Object.isFrozen(received),true);
  assert.equal(Object.isFrozen(received.requestedLayers),true);
});


test("rejects evidence ID collisions across different engines to protect the shared reconciliation ledger",async()=>{
  const sharedId="cross-engine-collision";
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[
      evidence("statistical","candidate","semantics",sharedId)
    ])},
    neural:{kind:"neural",modelId:"own-model",modelVersion:"0.1",analyze:async()=>response("neural",[
      evidence("neural","candidate","semantics",sharedId)
    ])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,request);
  assert.equal(result.status,"partial");
  assert.deepEqual(result.executedEngines,["statistical","linguistic-specialist"]);
  assert.deepEqual(result.unavailableEngines,["neural"]);
  assert.equal(result.evidence.length,1);
  assert.equal(result.evidence[0]?.evidenceId,sharedId);
  assert.equal(result.reconciliation.evidence.length,1);
});


test("rejects evidence spans that split a supplementary Unicode code point",async()=>{
  const unicodeRequest=createRuntime30EngineRequest({
    text:"A😀B",languageTag:"en",requestedLayers:["syntax"],
  });
  for(const span of [{start:1,end:2},{start:2,end:3}]){
    const bundle={
      statistical:{kind:"statistical",analyze:async()=>response("statistical",[
        {...evidence("statistical","candidate","syntax","split-surrogate"),span}
      ])},
      linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
    };
    const result=await analyzeWithRuntime30Engines(bundle,unicodeRequest);
    assert.equal(result.status,"partial");
    assert.deepEqual(result.unavailableEngines,["statistical"]);
    assert.equal(result.evidence.length,0);
  }
});

test("accepts evidence spans covering a complete supplementary Unicode code point",async()=>{
  const unicodeRequest=createRuntime30EngineRequest({
    text:"A😀B",languageTag:"en",requestedLayers:["syntax"],
  });
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[
      {...evidence("statistical","candidate","syntax","whole-code-point"),span:{start:1,end:3}}
    ])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>response("linguistic-specialist",[])},
  };
  const result=await analyzeWithRuntime30Engines(bundle,unicodeRequest);
  assert.equal(result.status,"complete");
  assert.equal(result.evidence.length,1);
  assert.deepEqual(result.evidence[0].span,{start:1,end:3});
});


test("redacts exact manuscript and adjacent-context echoes from engine diagnostics",async()=>{
  const secret="PRIVATE-NARRATIVE-FRAGMENT-DO-NOT-EXPOSE";
  const context="PRIVATE-ADJACENT-CONTEXT-DO-NOT-EXPOSE";
  const safeRequest=createRuntime30EngineRequest({
    text:secret,contextBefore:context,languageTag:"en",requestedLayers:["syntax"],
  });
  const bundle={
    statistical:{kind:"statistical",analyze:async()=>response("statistical",[])},
    linguisticSpecialist:{kind:"linguistic-specialist",analyze:async()=>({
      ...response("linguistic-specialist",[]),
      diagnostics:["Unable to parse: "+secret,"Context unavailable: "+context],
    })},
  };
  const result=await analyzeWithRuntime30Engines(bundle,safeRequest);
  const serialized=JSON.stringify(result);
  assert.doesNotMatch(serialized,new RegExp(secret));
  assert.doesNotMatch(serialized,new RegExp(context));
  const specialist=result.responses.find(item=>item.engine==="linguistic-specialist");
  assert.equal(specialist?.diagnostics.length,2);
  assert.ok(specialist?.diagnostics.every(item=>item==="Engine diagnostic withheld because it echoed private source text."));
});
