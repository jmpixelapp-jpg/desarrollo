import test from "node:test";
import assert from "node:assert/strict";
import { runStreamBenchmark } from "../bench/stream-reader-benchmark.mjs";
const MIB=1024*1024;

test("benchmark de 16 MiB conserva offsets y flujo acotado",async()=>{
  const r=await runStreamBenchmark({sizeBytes:16*MIB,inputChunkBytes:64*1024,outputChunkTextUnits:64*1024});
  assert.equal(r.status,"complete");
  assert.equal(r.producedBytes,16*MIB);
  assert.equal(r.bytesRead,16*MIB);
  assert.equal(r.textUnitsConsumed,16*MIB);
  assert.equal(r.inputChunksProduced,256);
  assert.equal(r.outputChunksConsumed,256);
  assert.equal(r.rangesContiguous,true);
  assert.equal(r.maxOutstandingInputChunks,1);
  assert.equal(r.outstandingInputChunksAtEnd,0);
  assert.ok(r.sampledPeakRssBytes>0&&r.sampledPeakHeapUsedBytes>0);
});

test("benchmark de 64 MiB no acumula el libro en el productor",async()=>{
  const r=await runStreamBenchmark({sizeBytes:64*MIB,inputChunkBytes:64*1024,outputChunkTextUnits:64*1024});
  assert.equal(r.status,"complete");
  assert.equal(r.producedBytes,64*MIB);
  assert.equal(r.bytesRead,64*MIB);
  assert.equal(r.textUnitsConsumed,64*MIB);
  assert.equal(r.inputChunksProduced,1024);
  assert.equal(r.outputChunksConsumed,1024);
  assert.equal(r.rangesContiguous,true);
  assert.equal(r.maxOutstandingInputChunks,1);
  assert.equal(r.outstandingInputChunksAtEnd,0);
  assert.ok(r.memorySamples>100);
});

test("consumidor lento mantiene un único fragmento de entrada pendiente",async()=>{
  const r=await runStreamBenchmark({
    sizeBytes:MIB,inputChunkBytes:64*1024,outputChunkTextUnits:32*1024,consumerDelayMs:1
  });
  assert.equal(r.status,"complete");
  assert.equal(r.inputChunksProduced,16);
  assert.equal(r.outputChunksConsumed,32);
  assert.equal(r.maxOutstandingInputChunks,1);
  assert.equal(r.outstandingInputChunksAtEnd,0);
  assert.ok(r.averageCallbackLatencyMs>=0.5);
  assert.equal(r.rangesContiguous,true);
});

test("benchmark rechaza tamaños y fragmentos fuera de límites",async()=>{
  await assert.rejects(()=>runStreamBenchmark({sizeBytes:0}),/sizeBytes/u);
  await assert.rejects(()=>runStreamBenchmark({inputChunkBytes:2*MIB}),/inputChunkBytes/u);
});


test("patrón UTF-8 mixto conserva offsets al cortar secuencias entre fragmentos",async()=>{
  const sizeBytes=16*MIB;
  const expectedTextUnits=(sizeBytes/16)*11;
  const r=await runStreamBenchmark({
    sizeBytes,pattern:"utf8-mixed",inputChunkBytes:65_535,
    outputChunkTextUnits:64*1024,sampleEveryInputChunks:8
  });
  assert.equal(r.status,"complete");
  assert.equal(r.producedBytes,sizeBytes);
  assert.equal(r.bytesRead,sizeBytes);
  assert.equal(r.textUnitsConsumed,expectedTextUnits);
  assert.equal(r.expectedTextUnits,expectedTextUnits);
  assert.equal(r.rangesContiguous,true);
  assert.equal(r.maxOutstandingInputChunks,1);
  assert.equal(r.outstandingInputChunksAtEnd,0);
});
