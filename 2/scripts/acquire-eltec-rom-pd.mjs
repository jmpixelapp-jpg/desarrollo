#!/usr/bin/env node
/**
 * Acquire ELTeC-rom's public-domain Romanian novels into a private DATA-30
 * continuation dataset. TEI markup is attributed under CC BY 4.0 separately.
 * Splits are document-level; weak continuation labels are never gold labels.
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

export const ELTEC_COMMIT = "418e9a9e92ade7656e191e71ccd99abf44e4763d";
export const ELTEC_BASE = "https://raw.githubusercontent.com/COST-ELTeC/ELTeC-rom/" + ELTEC_COMMIT;
const REPO = "https://github.com/COST-ELTeC/ELTeC-rom";
const MAX_XML_BYTES = 12 * 1024 * 1024;
const MAX_RESPONSE_BYTES = 16 * 1024 * 1024;
const SPLITS = ["train","dev","test"];
const CAPS = Object.freeze({train:2000,dev:500,test:500});

const sha256 = value => createHash("sha256").update(value).digest("hex");
function seeded(seed) {
  let state=Number.parseInt(sha256(seed).slice(0,8),16)>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/0x100000000;};
}
function reservoirPush(state,seen,random,row,split) {
  seen[split]++;
  const cap=CAPS[split],bucket=state[split];
  if(bucket.length<cap) bucket.push(row);
  else {
    const index=Math.floor(random[split]()*seen[split]);
    if(index<cap) bucket[index]=row;
  }
}
const decodeXml = value => value
  .replace(/&#x([0-9a-f]+);/giu, (_, hex) => String.fromCodePoint(Number.parseInt(hex,16)))
  .replace(/&#([0-9]+);/gu, (_, dec) => String.fromCodePoint(Number.parseInt(dec,10)))
  .replace(/&amp;/gu,"&").replace(/&lt;/gu,"<").replace(/&gt;/gu,">")
  .replace(/&quot;/gu,'"').replace(/&apos;/gu,"'");

export function extractTeiParagraphs(xml) {
  const body = xml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/iu)?.[1];
  if (!body) return [];
  const paragraphs = [];
  for (const match of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/giu)) {
    const text = decodeXml(match[1].replace(/<[^>]+>/gu," "))
      .replace(/[\u00a0\s]+/gu," ").trim();
    if (text.length >= 40 && text.length <= 6000) paragraphs.push(text);
  }
  return paragraphs;
}

export function parseMetadataTsv(tsv) {
  const [headerLine,...lines] = tsv.replace(/^\uFEFF/u,"").split(/\r?\n/u).filter(Boolean);
  const headers = headerLine.split("\t");
  const rows = [];
  for (const line of lines) {
    const cells = line.split("\t");
    const row = Object.fromEntries(headers.map((header,index)=>[header,cells[index]??""]));
    if (row.language !== "ro") continue;
    const yearText = row["first-edition"] || "";
    const match = yearText.match(/\b(1[0-9]{3}|20[0-9]{2})\b/u);
    const firstEditionYear = match ? Number(match[1]) : null;
    rows.push({...row,firstEditionYear});
  }
  return rows;
}

export function documentSplit(documentId) {
  const bucket = Number.parseInt(sha256(documentId).slice(0,8),16) % 10;
  return bucket < 8 ? "train" : bucket === 8 ? "dev" : "test";
}

export function buildContinuationRows({xml,metadata,commit=ELTEC_COMMIT}) {
  const paragraphs = extractTeiParagraphs(xml);
  const firstEditionYear = metadata.firstEditionYear;
  if (!metadata.filename || !Number.isInteger(firstEditionYear) || firstEditionYear < 1700 || firstEditionYear > 1928) return [];
  if (!paragraphs || paragraphs.length < 2) return [];
  const documentId = metadata.filename;
  const split = documentSplit(documentId);
  const sourceUrl = REPO + "/blob/" + commit + "/level1/" + documentId + ".xml";
  const xmlHash = sha256(Buffer.from(xml,"utf8"));
  const rightsEvidence = "ELTeC-rom README declares included texts public domain; first-edition year " + firstEditionYear + " (<=1928); pinned source " + sourceUrl;
  const rows = [];
  for (let i=1;i<paragraphs.length;i++) {
    const context = paragraphs.slice(Math.max(0,i-2),i).join("\n");
    const target = paragraphs[i];
    if (context.length < 40 || target.length < 40) continue;
    rows.push({
      task:"generation",
      sourceLanguageTag:"ro",
      targetLanguageTag:"ro",
      inputText:context,
      targetText:target,
      provenance:{
        rightsBasis:"public-domain",
        sourceUrl,
        sourceId:"ELTeC-rom@418e9a9e",
        documentId,
        sha256:xmlHash,
        rightsEvidence,
        split,
        collectionLicense:"CC-BY-4.0",
        attribution:"Romanian Novel Collection (ELTeC-rom), edited by Roxana Patras; COST Action Distant Reading for European Literary History; DOI 10.5281/zenodo.4662599"
      },
      supervision:{
        kind:"continuation",
        reviewStatus:"machine-derived",
        definition:"Next-paragraph continuation from the same public-domain novel; weak autoregressive objective, not expert semantic annotation.",
        annotationSource:"TEI paragraph order in pinned ELTeC-rom source; no human task label supplied."
      }
    });
  }
  return rows;
}

async function fetchText(url) {
  const response = await fetch(url,{signal:AbortSignal.timeout(45000),headers:{"user-agent":"DATA-30-authorized-public-domain-corpus-intake/1.0"}});
  if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > MAX_RESPONSE_BYTES) throw new Error("Response exceeds safety limit: " + url);
  return Buffer.from(bytes);
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({length:Math.min(limit,items.length)},async()=>{
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await mapper(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const args = process.argv.slice(2);
  const outputArg = args.find(value=>!value.startsWith("--"));
  if (!outputArg || args.includes("--help")) {
    process.stdout.write("Uso: node scripts/acquire-eltec-rom-pd.mjs <directorio-salida-privado>\nDescarga solo ELTeC-rom fijado, valida PD por metadatos, y crea train/dev/test por documento.\n");
    if (!outputArg) process.exitCode=2;
    return;
  }
  const outputDir=resolve(outputArg);
  const readme=(await fetchText(ELTEC_BASE+"/README.md")).toString("utf8");
  if (!/All texts included in this collection are in the public domain/iu.test(readme) ||
      !/Creative Commons Attribution International 4\.0/iu.test(readme)) {
    throw new Error("ELTeC-rom rights statement changed or cannot be verified; refusing intake.");
  }
  const metadataTsv=(await fetchText(ELTEC_BASE+"/ELTeC-rom_metadata.tsv")).toString("utf8");
  const metadataRows=parseMetadataTsv(metadataTsv);
  const selected=metadataRows.filter(row=>Number.isInteger(row.firstEditionYear)&&row.firstEditionYear>=1700&&row.firstEditionYear<=1928);
  const state=Object.fromEntries(SPLITS.map(split=>[split,[]]));
  const seen=Object.fromEntries(SPLITS.map(split=>[split,0]));
  const random=Object.fromEntries(SPLITS.map(split=>[split,seeded("ELTeC-rom:"+ELTEC_COMMIT+":"+split)]));
  const report={schemaVersion:"1.0.0",source:"ELTeC-rom@418e9a9e",declaredRelease:"v0.9.0 (README; repository snapshot may include additional entries)",pinnedCommit:ELTEC_COMMIT,collectionLicense:"CC-BY-4.0",rightsBasis:"public-domain",metadataRows:metadataRows.length,eligibleByYear:selected.length,documentsFetched:0,documentsAccepted:0,documentsQuarantined:0,examplesBySplit:{train:0,dev:0,test:0},selectedExamplesBySplit:{train:0,dev:0,test:0},caps:CAPS,quarantinedReasons:{},rawTextIncluded:false};
  const documentResults = await mapLimit(selected,4,async row => {
    const url=ELTEC_BASE+"/level1/"+row.filename+".xml";
    let fetched=false;
    try {
      const bytes=await fetchText(url);
      fetched=true;
      if (bytes.byteLength>MAX_XML_BYTES) throw new Error("XML exceeds 12 MiB");
      const xml=bytes.toString("utf8");
      if (!xml.includes("<TEI") || !xml.includes('xml:lang="ro"')) throw new Error("TEI language is not Romanian");
      const rows=buildContinuationRows({xml,metadata:row});
      if (!rows.length) throw new Error("No usable public-domain paragraphs after extraction");
      return {row,rows,split:rows[0].provenance.split,fetched};
    } catch (error) {
      return {row,error:error?.message??String(error),fetched};
    }
  });
  for (const result of documentResults) {
    if (result.fetched) report.documentsFetched++;
    if (result.error) {
      report.documentsQuarantined++;
      report.quarantinedReasons[result.error]=(report.quarantinedReasons[result.error]??0)+1;
      continue;
    }
    report.documentsAccepted++;
    report.examplesBySplit[result.split]+=result.rows.length;
    for (const row of result.rows) reservoirPush(state,seen,random,row,result.split);
  }
  if (!report.documentsAccepted) throw new Error("No ELTeC-rom documents passed the PD/TEI gate.");
  for (const split of SPLITS) report.selectedExamplesBySplit[split]=state[split].length;
  if (SPLITS.some(split=>state[split].length===0)) throw new Error("At least one document-level train/dev/test split is empty; refusing to train without held-out evidence. Counts: "+JSON.stringify(report.selectedExamplesBySplit));
  await mkdir(outputDir,{recursive:true,mode:0o700});
  for (const split of SPLITS) {
    const content=state[split].map(row=>JSON.stringify(row)).join("\n")+(state[split].length?"\n":"");
    await writeFile(join(outputDir,split+".jsonl"),content,{mode:0o600});
  }
  await writeFile(join(outputDir,"ELTEC-ROM-INTAKE-MANIFEST.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({...report,outputDirectory:outputDir},null,2)+"\n");
}

if (process.argv[1] && resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  main().catch(error=>{process.stderr.write("ELTeC-ROM PD INTAKE FAILED: "+(error?.stack??String(error))+"\n");process.exitCode=1;});
}
