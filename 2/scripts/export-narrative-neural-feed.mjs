#!/usr/bin/env node
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { exportNarrativeNeuralFeed } from "./narrative-neural-feed-contract.mjs";

function parseArgs(argv) {
  const args={};
  for(let i=0;i<argv.length;i+=1) {
    const key=argv[i],value=argv[i+1];
    if(!key?.startsWith("--")||!value||value.startsWith("--")) throw new Error("Uso: --sources archivo --annotations archivo --output-dir directorio");
    args[key.slice(2)]=value;i+=1;
  }
  return args;
}
async function readJsonl(path) {
  const text=new TextDecoder("utf-8",{fatal:true}).decode(await readFile(path));
  if(text.startsWith("\uFEFF")) throw new Error("JSONL no admite BOM UTF-8.");
  return text.split(/\r?\n/u).filter(line=>line.trim()).map(line=>JSON.parse(line));
}
const args=parseArgs(process.argv.slice(2));
if(!args.sources||!args.annotations||!args["output-dir"]) throw new Error("Faltan --sources, --annotations o --output-dir.");
const report=await exportNarrativeNeuralFeed({
  sourceRecords:await readJsonl(resolve(args.sources)),
  annotations:await readJsonl(resolve(args.annotations)),
  outputDir:resolve(args["output-dir"])
});
process.stdout.write(JSON.stringify(report,null,2)+"\n");
