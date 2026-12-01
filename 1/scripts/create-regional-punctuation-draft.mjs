#!/usr/bin/env node
/**
 * Crea una base de puntuación/tipografía compartida para variantes no-base.
 * Reutiliza muestras propias asistidas ya existentes, sin afirmar diferencias
 * regionales. Excluye zh-Hant/zh-TW/zh-HK porque el lote fuente chino es Hans.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateLanguagePunctuationJsonl } from "../dist/language-punctuation-jsonl.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = resolve(areaRoot, "data/own-language-packs");
const baseRegistryPath = resolve(dataRoot, "registry.json");
const sourceRoot = resolve(dataRoot, "drafts/punctuation-typography-v0.1.0");
const destinationRoot = resolve(dataRoot, "drafts/punctuation-regional-variants-67-v0.1.0");
const EXCLUDED_TRADITIONAL_CHINESE = new Set(["zh-Hant","zh-Hant-TW","zh-Hant-HK","zh-TW","zh-HK"]);
const SAMPLE_TYPES = ["statement","question","quotation","dialogue","number-date","ellipsis"];
const EXPECTED_LANGUAGES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function parse(text,label) {
  try { return JSON.parse(text); }
  catch (error) { throw new Error(label+" inválido: "+(error instanceof Error?error.message:String(error))); }
}
function utf8(text) { return Buffer.from(text,"utf8"); }
function assertRegistry(registry) {
  if (!registry || registry.registryId!=="OWN-LANGUAGE-PACKS-30" ||
      registry.requiredLanguageCount!==30 || !Array.isArray(registry.packages) ||
      registry.packages.length!==30) throw new Error("El registro no contiene exactamente los 30 idiomas.");
  const codes=registry.packages.map(x=>x?.baseLanguage);
  if (JSON.stringify(codes)!==JSON.stringify(EXPECTED_LANGUAGES)) {
    throw new Error("El registro no coincide con el orden oficial de los 30 idiomas.");
  }
}

export function buildRegionalPunctuationDraft({registry,manifests,baseSamples}) {
  assertRegistry(registry);
  const included=[];
  const excluded=[];
  const byLanguage=[];
  const allTags=new Set();

  for (const packageEntry of registry.packages) {
    const code=packageEntry.baseLanguage;
    const manifest=manifests[code];
    const source=baseSamples[code];
    if (!manifest || manifest.baseLanguage!==code || !Array.isArray(manifest.targetVariantTags) ||
        !manifest.targetVariantTags.includes(code) || !source || typeof source.text!=="string") {
      throw new Error("Manifiesto o muestras base ausentes para "+code+".");
    }
    const sourceCheck=validateLanguagePunctuationJsonl({
      text:source.text,baseLanguage:code,targetVariantTags:[code]
    });
    if(sourceCheck.status!=="valid"||sourceCheck.sampleCount!==6) {
      throw new Error("El lote base de puntuación de "+code+" no valida seis tipos: "+
        (sourceCheck.status==="rejected"?sourceCheck.error.code:"sample-count"));
    }
    const rows=sourceCheck.samples;
    const languageLines=[];
    for(const variantTag of manifest.targetVariantTags){
      if(variantTag===code) continue;
      if(allTags.has(variantTag)) throw new Error("Variante duplicada: "+variantTag);
      allTags.add(variantTag);
      if(EXCLUDED_TRADITIONAL_CHINESE.has(variantTag)){
        excluded.push({
          baseLanguage:code,variantTag,reason:"La fuente disponible usa muestras en chino simplificado; no se reutiliza como evidencia Hant/Traditional.",
          requiredAction:"Crear seis muestras originales en escritura tradicional y someterlas a revisión competente.",
          packageIntegration:false
        });
        continue;
      }
      const variantRows=rows.map((row,index)=>({
        schemaVersion:"1.0.0",
        sampleId:variantTag+"-punct-"+String(index+1).padStart(3,"0"),
        languageTag:code,
        variantTag,
        observedScripts:[...row.observedScripts],
        direction:row.direction,
        sampleType:row.sampleType,
        text:row.text,
        noteEs:"Baseline compartida del idioma base; no establece ni acredita convenciones regionales de "+variantTag+". "+row.noteEs,
        codePointCount:row.codePointCount,
        codePoints:[...row.codePoints],
        authorship:"assistant-generated-original-sample",
        sourcePolicy:"no-third-party-dataset-used",
        reviewStatus:"pending-native-speaker-review",
        rightsReviewStatus:"pending-formal-human-confirmation"
      }));
      const serialized=variantRows.map(row=>JSON.stringify(row)).join("\n")+"\n";
      const validation=validateLanguagePunctuationJsonl({
        text:serialized,baseLanguage:code,targetVariantTags:[variantTag]
      });
      if(validation.status!=="valid"||validation.sampleCount!==6) {
        throw new Error("La baseline no valida para "+variantTag+": "+
          (validation.status==="rejected"?validation.error.code:"sample-count"));
      }
      languageLines.push(...variantRows.map(row=>JSON.stringify(row)));
      included.push({
        baseLanguage:code,variantTag,inheritedFromVariantTag:code,
        sourceDataset:"punctuation-typography-v0.1.0/samples.jsonl",
        sampleCount:6,sampleTypes:SAMPLE_TYPES,
        lexicalOrEditorialDifferenceClaimed:false,
        authorship:"assistant-generated-original-sample",
        reviewStatus:"pending-native-speaker-review",
        rightsReviewStatus:"pending-formal-human-confirmation",
        empiricalStatus:"not-empirical-corpus",packageIntegration:false
      });
    }
    byLanguage.push({baseLanguage:code,lines:languageLines,variantTags:included.filter(x=>x.baseLanguage===code).map(x=>x.variantTag)});
  }

  const groups=[byLanguage.slice(0,15),byLanguage.slice(15)];
  const files=groups.map((group,index)=>{
    const text=group.flatMap(x=>x.lines).join("\n")+"\n";
    const bytes=utf8(text);
    return {
      fileName:"samples-part-"+String(index+1).padStart(2,"0")+".jsonl",
      text,languageCodes:group.map(x=>x.baseLanguage),
      variantCount:included.filter(x=>group.some(y=>y.baseLanguage===x.baseLanguage)).length,
      sampleCount:group.reduce((sum,x)=>sum+x.lines.length,0),
      byteLength:bytes.byteLength,sha256:sha256(bytes)
    };
  });
  const registryOut={
    schemaVersion:"1.0.0",
    registryId:"own-regional-punctuation-draft-v0.1.0",
    createdAt:"2026-12-01",
    status:"unregistered-draft",
    candidateFamily:"punctuation-typography",
    sourcePolicy:"no-third-party-dataset-used",
    authorship:"assistant-generated-original-sample",
    reviewStatus:"pending-native-speaker-review",
    rightsReviewStatus:"pending-formal-human-confirmation",
    baseLanguageCount:30,
    additionalVariantCount:included.length,
    excludedVariantCount:excluded.length,
    samplesPerVariant:6,
    totalSamples:included.length*6,
    sampleTypes:SAMPLE_TYPES,
    scriptPolicy:"Preserve the exact base-script sample. Exclude incompatible script variants rather than reusing an unsuitable script.",
    lexicalOrEditorialDifferenceClaimed:false,
    empiricalStatus:"not-empirical-corpus",
    packageIntegration:false,
    gData30Effect:"none",
    files:files.map(({fileName,languageCodes,variantCount,sampleCount,byteLength,sha256:digest})=>({
      fileName,languageCodes,variantCount,sampleCount,byteLength,sha256:digest
    })),
    variants:included,
    exclusions:excluded
  };
  return {files,registry:registryOut};
}

async function main() {
  const registry=parse(await readFile(baseRegistryPath,"utf8"),"registry.json");
  assertRegistry(registry);
  const sourceRegistry=parse(await readFile(resolve(sourceRoot,"registry.json"),"utf8"),"punctuation source registry");
  const sourceBytes=await readFile(resolve(sourceRoot,"samples.jsonl"));
  if(sourceBytes.byteLength!==sourceRegistry.dataFileByteLength ||
     sha256(sourceBytes)!==sourceRegistry.dataFileSha256) throw new Error("La fuente de muestras base no coincide con su índice.");
  const sourceText=new TextDecoder("utf-8",{fatal:true}).decode(sourceBytes);
  const allRows=sourceText.trimEnd().split("\n").map(line=>parse(line,"punctuation source row"));
  const baseSamples={};
  for(const code of EXPECTED_LANGUAGES) {
    const selected=allRows.filter(row=>row.languageTag===code&&row.variantTag===code);
    if(selected.length!==6) throw new Error("Se esperaban seis muestras base para "+code+".");
    baseSamples[code]={text:selected.map(row=>JSON.stringify(row)).join("\n")+"\n"};
  }
  const result=buildRegionalPunctuationDraft({registry,manifests:await loadManifests(registry),baseSamples});
  await mkdir(destinationRoot,{recursive:true});
  const created=[];
  try {
    for(const file of result.files) {
      const path=resolve(destinationRoot,file.fileName);
      await writeFile(path,file.text,{flag:"wx"});
      created.push(path);
    }
    const registryPath=resolve(destinationRoot,"registry.json");
    await writeFile(registryPath,JSON.stringify(result.registry,null,2)+"\n",{flag:"wx"});
    created.push(registryPath);
  } catch(error) {
    await Promise.all(created.map(path=>rm(path,{force:true})));
    throw error;
  }
  process.stdout.write(JSON.stringify({
    status:"unregistered-draft-created",additionalVariants:result.registry.additionalVariantCount,
    excludedVariants:result.registry.excludedVariantCount,totalSamples:result.registry.totalSamples,
    files:result.registry.files
  },null,2)+"\n");
}

async function loadManifests(registry) {
  const manifests={};
  for(const entry of registry.packages) {
    const path=resolve(dataRoot,entry.manifestPath);
    manifests[entry.baseLanguage]=parse(await readFile(path,"utf8"),"manifest "+entry.baseLanguage);
  }
  return manifests;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error=>{
    process.stderr.write("Regional punctuation draft failed: "+
      (error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
