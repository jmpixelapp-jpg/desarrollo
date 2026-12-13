#!/usr/bin/env node
/**
 * DATA-30 -> COMPRENSIÓN-30. Strict evidence/provenance gate for neural feeds.
 * The CLI writes text-bearing split files only to the ignored private workspace;
 * the manifest contains aggregates and hashes, never source text or record IDs.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const TASKS = ["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const SPLITS = ["train","calibration","test"];
const PURPOSE = { train:"training", calibration:"calibration", test:"evaluation" };
const ORIGINS = new Set(["project-original","external-corpus","synthetic-test"]);
const fail = message => { throw new TypeError("DATA-30 neural feed: " + message); };
const obj = value => value !== null && typeof value === "object" && !Array.isArray(value);
const str = value => typeof value === "string" && value.trim().length > 0 && value === value.trim();
const https = value => typeof value === "string" && /^https:\/\//u.test(value);
const sha256 = value => createHash("sha256").update(value).digest("hex");
const within = (root,path) => { const r=relative(root,path); return r==="" || (r!==".." && !r.startsWith(".."+sep) && !isAbsolute(r)); };
// Work IDs are scoped by their declared origin/source/release namespace.
// This prevents unrelated providers reusing a short work ID from being merged
// into one independence count or causing a false cross-split collision.
const workIdentity = provenance => JSON.stringify([provenance.origin,provenance.sourceId,provenance.release,provenance.workId]);

export function validateNeuralFeedCatalog(catalog) {
  if (!obj(catalog) || !obj(catalog.languageVariants)) fail("catálogo languageVariants ausente.");
  const languages=Object.keys(catalog.languageVariants), pairs=new Set();
  if (languages.length!==30) fail("el catálogo debe declarar exactamente 30 idiomas base.");
  for (const language of languages) {
    const variants=catalog.languageVariants[language];
    if (!/^[a-z]{2,3}$/u.test(language) || !Array.isArray(variants) || variants.length===0) fail("entrada de catálogo inválida: "+language+".");
    for (const variant of variants) {
      if (!str(variant) || !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(variant)) fail("tag inválido: "+String(variant)+".");
      const pair=language+"|"+variant;
      if (pairs.has(pair)) fail("par idioma-variante duplicado: "+pair+".");
      pairs.add(pair);
    }
  }
  if (pairs.size!==97) fail("el catálogo debe contener exactamente 97 pares idioma-variante.");
  return pairs;
}

function validateExternalRights(row,line) {
  const m=row.rightsManifest, p=row.example.provenance;
  if (!obj(m)) fail("línea "+line+": falta rightsManifest externo.");
  for (const key of ["provider","title","authorOrRightsholder","release","textLicenseId","annotationLicenseId","jurisdiction","retention","accessControl"]) {
    if (!str(m[key])) fail("línea "+line+": rightsManifest."+key+" ausente.");
  }
  if (!https(m.sourceUrl) || !/^\d{4}-\d{2}-\d{2}T/u.test(m.retrievedAt??"") || !/^[a-f0-9]{64}$/u.test(m.checksumSha256??"")) fail("línea "+line+": source URL, retrievedAt o SHA-256 inválido.");
  if (m.release!==p.release || m.textLicenseId!==p.licenseId || m.annotationLicenseId!==row.annotationProvenance.licenseId) fail("línea "+line+": release/licencias no concilian.");
  for (const key of ["download","storage","processing","training","evaluation","commercialUse"]) if (!obj(m.permissions) || m.permissions[key]!==true) fail("línea "+line+": permiso "+key+" no acreditado.");
  if (typeof m.permissions.redistribution!=="boolean") fail("línea "+line+": redistribution debe ser booleano explícito.");
  const privacy=m.privacyReview;
  if (!obj(privacy) || privacy.status!=="approved" || !str(privacy.reviewerReference) || !/^\d{4}-\d{2}-\d{2}$/u.test(privacy.reviewedAt??"") || !https(privacy.evidenceUrl) || !str(privacy.method)) fail("línea "+line+": revisión de privacidad incompleta.");
  if (typeof m.attributionRequired!=="boolean" || (m.attributionRequired && !str(m.attributionText))) fail("línea "+line+": atribución incompleta.");
  if (!Array.isArray(m.rightsLayers) || m.rightsLayers.length===0) fail("línea "+line+": rightsLayers por capa ausentes.");
  for (const layer of m.rightsLayers) {
    if (!obj(layer) || !str(layer.layer) || !str(layer.licenseId) || !https(layer.evidenceUrl) || !obj(layer.permissions) || layer.permissions.training!==true || layer.permissions.processing!==true) fail("línea "+line+": capa de derechos incompleta.");
  }
  if (p.rightsVerified!==true || !https(p.rightsEvidenceUrl)) fail("línea "+line+": derechos del texto externo no verificados.");
}

export function validateNeuralFeedRows(rows,catalogOrPairs) {
  const pairs=catalogOrPairs instanceof Set?catalogOrPairs:validateNeuralFeedCatalog(catalogOrPairs);
  if (!Array.isArray(rows) || rows.length===0 || rows.length>100000) fail("el feed debe contener entre 1 y 100.000 ejemplos.");
  const ids=new Set(), workSplits=new Map(), output={train:[],calibration:[],test:[]};
  const counts={total:rows.length,byTask:{},byLanguage:{},byVariant:{},bySplit:{},byOrigin:{},byTaskLanguageVariant:{},byTaskSplit:{},byTaskLabel:{},byTaskLanguageVariantSplit:{}};
  const localeLabelSplitWorkSets=new Map();
  const inc=(map,key)=>{map[key]=(map[key]??0)+1;};
  for (let i=0;i<rows.length;i++) {
    const row=rows[i], line=i+1;
    if (!obj(row) || row.schemaVersion!=="data30-neural-feed-example/1.0.0" || !obj(row.example) || !obj(row.evidence) || !obj(row.annotationProvenance)) fail("línea "+line+": envelope/schema/evidence/anotación inválidos.");
    const e=row.example,p=e.provenance,a=row.annotationProvenance,v=row.evidence;
    for (const [value,name] of [[e.id,"id"],[e.text,"text"],[e.label,"label"],[e.language,"language"],[e.variant,"variant"]]) {
      if (!str(value)) fail("línea "+line+": "+name+" vacío/no canónico.");
      if (name==="text" && value.length>16384) fail("línea "+line+": text supera el límite de 16.384 unidades UTF-16 del motor.");
    }
    if (ids.has(e.id)) fail("línea "+line+": id duplicado."); ids.add(e.id);
    if (!TASKS.includes(e.task)) fail("línea "+line+": tarea no admitida.");
    if (!pairs.has(e.language+"|"+e.variant)) fail("línea "+line+": par idioma-variante no registrado.");
    if (!obj(p) || !ORIGINS.has(p.origin) || !SPLITS.includes(p.split) || p.purpose!==PURPOSE[p.split]) fail("línea "+line+": origen/split/purpose inválido.");
    for (const key of ["sourceId","workId","release","licenseId"]) if (!str(p[key])) fail("línea "+line+": provenance."+key+" ausente.");
    if (p.origin==="external-corpus") { validateExternalRights(row,line); if (e.variant!==e.language) { const r=row.variantReview; if (!obj(r) || r.status!=="approved" || !str(r.reviewerReference) || !/^\d{4}-\d{2}-\d{2}$/u.test(r.reviewedAt??"") || !str(r.method) || !https(r.evidenceUrl)) fail("línea "+line+": revisión exacta de variante ausente o incompleta."); } }
    if (p.origin==="project-original" && p.rightsVerified!==true) fail("línea "+line+": original propio sin derechos declarados.");
    if (p.origin==="synthetic-test" && p.split==="calibration") fail("línea "+line+": datos sintéticos no permitidos en calibración.");
    if (!Number.isSafeInteger(v.start) || !Number.isSafeInteger(v.end) || v.start<0 || v.end<=v.start || v.end>e.text.length || typeof v.text!=="string" || e.text.slice(v.start,v.end)!==v.text) fail("línea "+line+": span de evidencia no coincide con text (offsets UTF-16).");
    if (!["weak","source-annotation"].includes(a.status) || !str(a.method) || !str(a.licenseId) || a.rightsVerified!==true || !https(a.rightsEvidenceUrl) || !str(a.reviewerReference) || !/^\d{4}-\d{2}-\d{2}$/u.test(a.reviewedAt??"")) fail("línea "+line+": procedencia/licencia de anotación incompleta.");
    if (a.reviewerReference==="assistant-ai" && a.status!=="weak") fail("línea "+line+": anotación IA no puede declararse source-annotation gold.");
    if (e.continuity!==undefined) {
      const c=e.continuity;
      if (!obj(c) || c.continuityId!==p.workId || !Number.isSafeInteger(c.sequenceIndex) || c.sequenceIndex<0 || (c.sequenceOffset!==undefined && (!Number.isSafeInteger(c.sequenceOffset) || c.sequenceOffset<0))) fail("línea "+line+": continuidad no corresponde a workId/índice.");
    }
    const identity=workIdentity(p);
    const old=workSplits.get(identity);
    if (old && old!==p.split) fail("línea "+line+": fuga entre particiones para la misma obra/procedencia.");
    workSplits.set(identity,p.split);
    output[p.split].push({...e,annotationProvenance:a,...(p.origin==="external-corpus"?{rightsManifest:row.rightsManifest,...(row.variantReview?{variantReview:row.variantReview}:{})}:{})});
    inc(counts.byTask,e.task); inc(counts.byLanguage,e.language); inc(counts.byVariant,e.variant); inc(counts.bySplit,p.split); inc(counts.byOrigin,p.origin);
    inc(counts.byTaskLanguageVariant,JSON.stringify([e.task,e.language,e.variant]));
    inc(counts.byTaskSplit,JSON.stringify([e.task,p.split]));
    inc(counts.byTaskLabel,JSON.stringify([e.task,e.label]));
    inc(counts.byTaskLanguageVariantSplit,JSON.stringify([e.task,e.language,e.variant,p.split]));
    const supportKey=JSON.stringify([e.task,e.language,e.variant,e.label,p.split]);
    let support=localeLabelSplitWorkSets.get(supportKey);
    if(!support){support={examples:0,workIds:new Set()};localeLabelSplitWorkSets.set(supportKey,support);}
    support.examples+=1;
    support.workIds.add(identity);
  }
  counts.byTaskLanguageVariantLabelSplit=Object.fromEntries([...localeLabelSplitWorkSets]
    .sort((a,b)=>a[0].localeCompare(b[0]))
    .map(([key,value])=>[key,{examples:value.examples,independentWorks:value.workIds.size}]));
  return {output,counts,workCount:workSplits.size};
}

function argsOf(argv) {
  const out={};
  for(let i=0;i<argv.length;i++){if(!argv[i].startsWith("--")||!argv[i+1])fail("argumento inválido: "+argv[i]);out[argv[i].slice(2)]=argv[++i];}
  for(const key of ["input","catalog","output"])if(!out[key])fail("falta --"+key+".");
  return out;
}
async function main() {
  const args=argsOf(process.argv.slice(2)), input=resolve(args.input), catalogPath=resolve(args.catalog), output=resolve(args.output);
  const privateRoot=resolve(HERE,"../.private-training-corpus/neural-feed");
  if(!within(privateRoot,output))fail("la salida debe permanecer dentro de .private-training-corpus/neural-feed/.");
  const catalog=JSON.parse(await readFile(catalogPath,"utf8")), raw=await readFile(input,"utf8");
  const rows=raw.split(/\r?\n/u).filter(line=>line.trim()).map((line,i)=>{try{return JSON.parse(line);}catch{fail("JSON inválido en línea "+(i+1)+".");}});
  const result=validateNeuralFeedRows(rows,validateNeuralFeedCatalog(catalog));
  await mkdir(output,{recursive:true});
  const outputs={};
  for(const split of SPLITS){
    const content=result.output[split].map(example=>JSON.stringify(example)).join("\n")+(result.output[split].length?"\n":"");
    await writeFile(resolve(output,split+".jsonl"),content,{mode:0o600});
    outputs[split]={examples:result.output[split].length,sha256:sha256(content)};
  }
  const manifest={schemaVersion:"data30-neural-training-package/1.0.0",generatedAt:new Date().toISOString(),inputSha256:sha256(raw),catalog:{baseLanguages:30,exactLanguageVariantPairs:97},workCount:result.workCount,counts:result.counts,outputs,labelsAreHumanGold:false,textIncludedInManifest:false,splitPolicy:"all examples from one workId must remain in one split",validation:"structural-and-evidence-integrity-only; no legal, linguistic or human-gold certification"};
  await writeFile(resolve(output,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({valid:true,outputDirectory:output,manifest:"manifest.json",counts:result.counts,workCount:result.workCount},null,2)+"\n");
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await main();
