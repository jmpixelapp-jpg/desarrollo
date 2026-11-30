import { performance } from "node:perf_hooks";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_STREAM_CHUNK_TEXT_UNITS,
  MAX_STREAM_INPUT_CHUNK_BYTES,
  readTextDocumentStream
} from "../dist/text-document-stream-reader.js";

const MIB=1024*1024;
const assertInt=(name,value,min,max)=>{
  if(!Number.isSafeInteger(value)||value<min||value>max) throw new RangeError(name+" fuera de límites.");
};
const wait=ms=>new Promise(resolvePromise=>setTimeout(resolvePromise,ms));

export async function runStreamBenchmark(options={}) {
  if(typeof options!=="object"||options===null||Array.isArray(options)) throw new TypeError("Opciones inválidas.");
  const sizeBytes=options.sizeBytes??16*MIB;
  const inputChunkBytes=options.inputChunkBytes??64*1024;
  const outputChunkTextUnits=options.outputChunkTextUnits??64*1024;
  const sampleEveryInputChunks=options.sampleEveryInputChunks??8;
  const consumerDelayMs=options.consumerDelayMs??0;
  const pattern=options.pattern??"ascii";
  const patternText=pattern==="ascii"?"a":pattern==="utf8-mixed"?"Aا漢😀123456":null;
  if(patternText===null) throw new RangeError("pattern debe ser ascii o utf8-mixed.");
  const patternBytes=new Uint8Array(Buffer.from(patternText,"utf8"));
  if(sizeBytes%patternBytes.length!==0) throw new RangeError("sizeBytes debe ser múltiplo del tamaño UTF-8 del patrón.");
  const expectedTextUnits=(sizeBytes/patternBytes.length)*patternText.length;
  assertInt("sizeBytes",sizeBytes,1,64*MIB);
  assertInt("inputChunkBytes",inputChunkBytes,1,MAX_STREAM_INPUT_CHUNK_BYTES);
  assertInt("outputChunkTextUnits",outputChunkTextUnits,2,MAX_STREAM_CHUNK_TEXT_UNITS);
  assertInt("sampleEveryInputChunks",sampleEveryInputChunks,1,1_000_000);
  assertInt("consumerDelayMs",consumerDelayMs,0,60_000);

  let producedBytes=0,inputChunksProduced=0,outstanding=0,maxOutstanding=0;
  let outputChunks=0,textUnits=0,callbackTotal=0,maxCallback=0;
  let byteEnd=0,textEnd=0,rangesContiguous=true,memorySamples=0;
  let peakRss=0,peakHeap=0;
  const sample=()=>{
    const memory=process.memoryUsage();
    peakRss=Math.max(peakRss,memory.rss);
    peakHeap=Math.max(peakHeap,memory.heapUsed);
    memorySamples++;
  };
  async function* source(){
    let offset=0;
    while(offset<sizeBytes){
      const length=Math.min(inputChunkBytes,sizeBytes-offset);
      const chunkStart=offset;
      const bytes=new Uint8Array(length);
      let cursor=0;
      while(cursor<length){
        const patternOffset=(chunkStart+cursor)%patternBytes.length;
        const copyLength=Math.min(length-cursor,patternBytes.length-patternOffset);
        bytes.set(patternBytes.subarray(patternOffset,patternOffset+copyLength),cursor);
        cursor+=copyLength;
      }
      offset+=length;producedBytes+=length;inputChunksProduced++;outstanding++;
      maxOutstanding=Math.max(maxOutstanding,outstanding);
      if(inputChunksProduced%sampleEveryInputChunks===0) sample();
      yield bytes;
      outstanding--;
    }
  }
  sample();
  const started=performance.now();
  const result=await readTextDocumentStream({
    fileName:"stream-benchmark.txt",chunks:source(),maxBytes:sizeBytes,
    maxTextUnits:expectedTextUnits,maxChunkTextUnits:outputChunkTextUnits,
    onChunk:async chunk=>{
      const callbackStarted=performance.now();
      if(chunk.sourceByteStart!==byteEnd||chunk.textStartUtf16!==textEnd) rangesContiguous=false;
      byteEnd=chunk.sourceByteEnd;textEnd=chunk.textEndUtf16;
      if(consumerDelayMs>0) await wait(consumerDelayMs);
      const elapsed=performance.now()-callbackStarted;
      callbackTotal+=elapsed;maxCallback=Math.max(maxCallback,elapsed);
      outputChunks++;textUnits+=chunk.text.length;
      if(outputChunks%sampleEveryInputChunks===0) sample();
    }
  });
  const elapsedMs=performance.now()-started;
  sample();
  const complete=result.status==="complete";
  const bytesRead=complete?result.document.byteLength:result.progress.bytesConsumed;
  return Object.freeze({
    status:result.status,
    ...(complete?{}:{errorCode:result.error.code}),
    sizeBytes,pattern,expectedTextUnits,producedBytes,bytesRead,textUnitsConsumed:textUnits,
    inputChunkBytes,inputChunksProduced,outputChunkTextUnits,outputChunksConsumed:outputChunks,
    consumerDelayMs,elapsedMs:Number(elapsedMs.toFixed(3)),
    throughputMiBPerSecond:elapsedMs>0?Number((bytesRead/MIB/(elapsedMs/1000)).toFixed(2)):0,
    averageCallbackLatencyMs:outputChunks?Number((callbackTotal/outputChunks).toFixed(3)):0,
    maxCallbackLatencyMs:Number(maxCallback.toFixed(3)),
    maxOutstandingInputChunks:maxOutstanding,
    outstandingInputChunksAtEnd:outstanding,
    rangesContiguous,sampledPeakRssBytes:peakRss,sampledPeakHeapUsedBytes:peakHeap,memorySamples
  });
}

function arg(name,fallback){
  const prefix="--"+name+"=";
  const found=process.argv.slice(2).find(value=>value.startsWith(prefix));
  return found===undefined?fallback:found.slice(prefix.length);
}
function positive(name,value,max){
  const result=Number(value);assertInt(name,result,1,max);return result;
}
async function main(){
  const sizes=arg("sizes-mib","16,64").split(",").map(v=>positive("sizes-mib",v,64));
  const inputKiB=positive("input-chunk-kib","64",1024);
  const outputKiB=positive("output-chunk-kib","64",1024);
  const sampleEvery=positive("sample-every","8",1_000_000);
  const slowMiB=positive("slow-size-mib","1",64);
  const slowDelay=positive("slow-consumer-delay-ms","1",60_000);
  for(const sizeMiB of sizes){
    const result=await runStreamBenchmark({
      sizeBytes:sizeMiB*MIB,inputChunkBytes:inputKiB*1024,
      outputChunkTextUnits:outputKiB*1024,sampleEveryInputChunks:sampleEvery
    });
    console.log(JSON.stringify({scenario:"baseline",sizeMiB,...result}));
    if(result.status!=="complete"||!result.rangesContiguous||
      result.maxOutstandingInputChunks>1||result.outstandingInputChunksAtEnd!==0){
      throw new Error("Falló el escenario baseline de "+sizeMiB+" MiB.");
    }
  }
  const mixed=await runStreamBenchmark({
    sizeBytes:16*MIB,pattern:"utf8-mixed",inputChunkBytes:65_535,
    outputChunkTextUnits:64*1024,sampleEveryInputChunks:sampleEvery
  });
  console.log(JSON.stringify({scenario:"mixed-utf8",sizeMiB:16,...mixed}));
  if(mixed.status!=="complete"||!mixed.rangesContiguous||
    mixed.textUnitsConsumed!==mixed.expectedTextUnits||
    mixed.maxOutstandingInputChunks>1||mixed.outstandingInputChunksAtEnd!==0){
    throw new Error("Falló el escenario UTF-8 mixto con cortes entre fragmentos.");
  }
  const slow=await runStreamBenchmark({
    sizeBytes:slowMiB*MIB,inputChunkBytes:inputKiB*1024,
    outputChunkTextUnits:Math.min(outputKiB*512,MAX_STREAM_CHUNK_TEXT_UNITS),
    sampleEveryInputChunks:sampleEvery,consumerDelayMs:slowDelay
  });
  console.log(JSON.stringify({scenario:"slow-consumer",sizeMiB:slowMiB,...slow}));
  if(slow.status!=="complete"||!slow.rangesContiguous||
    slow.maxOutstandingInputChunks>1||slow.outstandingInputChunksAtEnd!==0){
    throw new Error("Falló el escenario de consumidor lento.");
  }
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  main().catch(error=>{
    console.error(error instanceof Error?error.message:String(error));
    process.exitCode=1;
  });
}
