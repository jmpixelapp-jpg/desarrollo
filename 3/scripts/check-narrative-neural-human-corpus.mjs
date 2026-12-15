import { readFile,readdir,appendFile } from "node:fs/promises";
import { dirname,join,resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assessProjectOriginalHumanAuthoredCorpus } from "./narrative-neural-training-corpus-policy.mjs";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const dir=join(root,"2/data/original-written-corpus-30");
const shards=(await readdir(dir)).filter(name=>/^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
const documents=[];
for(const shard of shards) for(const line of (await readFile(join(dir,shard),"utf8")).split(/\r?\n/u)) if(line.trim()) documents.push(JSON.parse(line));
const report=assessProjectOriginalHumanAuthoredCorpus(documents);
console.log(JSON.stringify(report));
if(process.env.GITHUB_OUTPUT){
  await appendFile(process.env.GITHUB_OUTPUT,"authorized="+String(report.authorized)+"\n");
  await appendFile(process.env.GITHUB_OUTPUT,"reason="+(report.authorized?"verified-human-authored":report.reasons.join(","))+"\n");
}
if(!report.authorized) console.log("Training is intentionally skipped: corpus is not verified human-authored material.");
