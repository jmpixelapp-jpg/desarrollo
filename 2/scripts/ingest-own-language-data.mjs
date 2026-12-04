#!/usr/bin/env node
/**
 * Entrada ejecutable de recursos propios staged por Área 1.
 * Lee recursos JSONL locales, verifica bytes/manifiestos y separa léxico de corpus al extraer
 * a los algoritmos propios de Área 2. Nunca sube ni imprime el texto fuente.
 */
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditUnregisteredSourceLexiconDraftRegistry, ingestSourceRegionalLexicalDraftResource, ingestSourceCorpusJsonlResource, ingestVerifiedSourceCorpusJsonlResource, ingestSourceLexiconJsonlResource, ingestSourceOrthographyUnicodeJsonlResource, ingestSourcePunctuationTypographyJsonlResource, sha256Utf8 } from "../dist/index.js";

const LANGUAGE_CODES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const CORPUS_FAMILIES = new Set(["literary-corpus","dialogue-corpus","gold-evaluation"]);
const MAX_RESOURCE_BYTES = 256 * 1024 * 1024;
const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const DEFAULT_AREA1_ROOT = resolve(SCRIPT_DIRECTORY,"../../1");

function parseArguments(argv) {
  const result = { area1Root: DEFAULT_AREA1_ROOT, projectId: null, output: null, trustStorePath: null, attestationsDir: null, help: false };
  for (let index=0; index<argv.length; index+=1) {
    const token=argv[index];
    if(token==="--help" || token==="-h") { result.help=true; continue; }
    if(token!=="--area1-root" && token!=="--project-id" && token!=="--output" && token!=="--trust-store" && token!=="--attestations-dir") {
      throw new Error("Argumento no reconocido: "+token);
    }
    const value=argv[index+1];
    if(typeof value!=="string" || value.length===0 || value.startsWith("--")) {
      throw new Error("Falta el valor de "+token+".");
    }
    index+=1;
    if(token==="--area1-root") result.area1Root=resolve(value);
    if(token==="--project-id") result.projectId=value;
    if(token==="--output") result.output=resolve(value);
    if(token==="--trust-store") result.trustStorePath=resolve(value);
    if(token==="--attestations-dir") result.attestationsDir=resolve(value);
  }
  if(!result.help && (!result.projectId || !result.projectId.trim())) {
    throw new Error("--project-id es obligatorio; no se inventa identidad de proyecto.");
  }
  if(Boolean(result.trustStorePath)!==Boolean(result.attestationsDir)) {
    throw new Error("--trust-store y --attestations-dir deben proporcionarse juntos; no se activa verificación parcial.");
  }
  return result;
}

function within(root,candidate) {
  const rel=relative(root,candidate);
  return rel==="" || (rel!==".." && !rel.startsWith(".."+sep) && !isAbsolute(rel));
}

async function readRegularFile(root,relativePath,label,maxBytes=MAX_RESOURCE_BYTES) {
  if(typeof relativePath!=="string" || relativePath.length===0 ||
     relativePath.includes("\\") || relativePath.includes(":") ||
     relativePath.split("/").some(part=>part===".." || part==="." || part==="")) {
    throw new Error(label+" contiene una ruta relativa no permitida.");
  }
  const path=resolve(root,relativePath);
  if(!within(root,path)) throw new Error(label+" sale del directorio autorizado.");
  const rootReal=await realpath(root);
  const fileInfo=await lstat(path,{bigint:true});
  if(fileInfo.isSymbolicLink() || !fileInfo.isFile()) throw new Error(label+" debe ser archivo regular, no simbólico.");
  if(fileInfo.size<=0n || fileInfo.size>BigInt(maxBytes)) throw new Error(label+" está vacío o supera el límite local.");
  const real=await realpath(path);
  if(!within(rootReal,real)) throw new Error(label+" resuelve fuera del directorio autorizado.");
  return {path,bytes:await readFile(path)};
}

function languageBaseForTag(tag) {
  const primary=tag.split("-")[0].toLowerCase();
  return primary==="nb"||primary==="nn"?"no":primary;
}

function assertRegistry(registry) {
  if(!registry || typeof registry!=="object" || Array.isArray(registry) ||
     registry.schemaVersion!=="1.0.0" || registry.registryId!=="OWN-LANGUAGE-PACKS-30" ||
     registry.requiredLanguageCount!==30 || !Array.isArray(registry.packages) ||
     registry.packages.length!==30) {
    throw new Error("El registro maestro de Área 1 no contiene exactamente los 30 paquetes esperados.");
  }
  const codes=registry.packages.map(item=>item?.baseLanguage);
  if(codes.some(code=>typeof code!=="string" || !LANGUAGE_CODES.includes(code)) ||
     new Set(codes).size!==30) throw new Error("El registro maestro contiene idiomas inválidos o duplicados.");
}

function safeRegionalLexicalDraftReport(item) {
  return Object.freeze({
    status:item.status,
    batchId:item.batchId??null,
    byteLength:item.byteLength??0,
    sha256:item.sha256??null,
    expectedLanguageCount:item.expectedLanguageCount??30,
    representedLanguageCount:item.representedLanguageCount??0,
    missingLanguages:item.missingLanguages??[],
    expectedVariantCount:item.expectedVariantCount??0,
    receivedVariantCount:item.receivedVariantCount??0,
    missingVariantTags:item.missingVariantTags??[],
    extraVariantTags:item.extraVariantTags??[],
    candidateEntryCount:item.candidateEntryCount??0,
    blockedEntryCount:item.blockedEntryCount??0,
    blockedEntries:item.blockedEntries??[],
    perLanguage:item.perLanguage??[],
    reviewStatus:item.reviewStatus??"unknown",
    packageIntegration:false,
    error:item.error??null,
    warnings:item.warnings??[],
    gateEffect:"none"
  });
}

function safeReportResource(item) {
  return Object.freeze({
    baseLanguage:item.baseLanguage,
    resourceId:item.resourceId,
    family:item.family,
    status:item.status,
    resourceReviewStatus:item.resourceReviewStatus ?? "unknown",
    documentCount:item.documentCount ?? 0,
    entryCount:item.entryCount ?? 0,
    authorship:item.authorship ?? null,
    observedScripts:item.observedScripts ?? [],
    direction:item.direction ?? null,
    reviewAssurance:item.reviewAssurance ?? null,
    authenticatedSignerCount:item.authenticatedSignerCount ?? 0,
    sampleTypeCounts:item.sampleTypeCounts ?? null,
    mixedScriptAudit:item.mixedScriptAudit ?? null,
    variants:item.variants ?? [],
    error:item.error ?? null
  });
}

/**
 * Escanea los 30 manifiestos locales, valida léxicos y muestras ortográficas
 * originales y procesa recursos literary/dialogue/gold JSONL.
 * El objeto de salida no contiene textos, excerpts, anotaciones ni contratos.
 */
export async function scanArea1Packages({area1Root=DEFAULT_AREA1_ROOT,projectId,trustStorePath=null,attestationsDir=null}) {
  if(typeof projectId!=="string" || !projectId.trim() || projectId.length>256) {
    throw new TypeError("projectId debe ser explícito y válido.");
  }
  if(Boolean(trustStorePath)!==Boolean(attestationsDir)) {
    throw new Error("La verificación firmada requiere trustStorePath y attestationsDir juntos.");
  }
  let trustStore=null;
  let attestationsRoot=null;
  if(trustStorePath) {
    const trustPath=resolve(trustStorePath);
    const trustRoot=await realpath(dirname(trustPath));
    const trustFile=await readRegularFile(trustRoot,basename(trustPath),"trust store",2*1024*1024);
    try { trustStore=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(trustFile.bytes)); }
    catch { throw new Error("El trust store no es JSON UTF-8 válido."); }
    const attDirectory=resolve(attestationsDir);
    const attInfo=await lstat(attDirectory,{bigint:true});
    if(attInfo.isSymbolicLink() || !attInfo.isDirectory()) throw new Error("attestationsDir debe ser un directorio regular, no simbólico.");
    attestationsRoot=await realpath(attDirectory);
  }
  const areaRoot=await realpath(resolve(area1Root));
  const registryFile=await readRegularFile(areaRoot,"data/own-language-packs/registry.json","registry.json",2*1024*1024);
  let registry;
  try { registry=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(registryFile.bytes)); }
  catch { throw new Error("registry.json no es JSON UTF-8 válido."); }
  assertRegistry(registry);

  const languageRows=[];
  const variantRows=new Map();
  const activeLexiconConceptIdsByLanguage=new Map();
  const activeManifestResourcePathsByLanguage=new Map();
  const sourcePartitionAssignments=new Map();
  const sourceOwnerAssignments=new Map();
  const resourceRows=[];
  const unhandledResourceRows=[];
  const ignoredResourceCount=Object.create(null);
  const manifestErrors=[];
  let manifestCount=0;
  let totalDocuments=0;
  let totalTextUnits=0;
  let corpusResourceCount=0;
  let approvedCorpusResourceCount=0;
  let declaredApprovedCorpusResourceCount=0;
  let pendingCorpusResourceCount=0;
  let lexiconResourceCount=0;
  let approvedLexiconResourceCount=0;
  let pendingLexiconResourceCount=0;
  let lexiconEntryCount=0;
  let orthographyResourceCount=0;
  let orthographySampleCount=0;
  let approvedOrthographyResourceCount=0;
  let pendingOrthographyResourceCount=0;
  let punctuationResourceCount=0;
  let punctuationSampleCount=0;
  let pendingPunctuationResourceCount=0;

  for(const entry of registry.packages) {
    const code=entry.baseLanguage;
    const manifestRelative=entry.manifestPath;
    let manifest;
    try {
      const file=await readRegularFile(areaRoot,"data/own-language-packs/"+manifestRelative,
        "manifiesto "+code,2*1024*1024);
      manifest=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(file.bytes));
      if(manifest.schemaVersion!=="1.0.0" || manifest.baseLanguage!==code ||
         entry.manifestPath!=="packages/"+code+"/manifest.json" ||
         manifest.ownerReference!=="project" || typeof manifest.packageId!=="string" ||
         !Array.isArray(manifest.targetVariantTags) || manifest.targetVariantTags.length===0 ||
         manifest.targetVariantTags.length>64 || !Array.isArray(manifest.resources) ||
         manifest.resources.length>10_000 ||
         new Set(manifest.targetVariantTags.map(tag=>String(tag).toLowerCase())).size!==manifest.targetVariantTags.length ||
         manifest.targetVariantTags.some(tag=>typeof tag!=="string" ||
           !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag) || languageBaseForTag(tag)!==code)) {
        throw new Error("Manifiesto no coincide con el registro maestro o su estructura está incompleta.");
      }
      if(manifest.targetVariantTags.some(tag=>typeof tag!=="string" || !tag.trim())) {
        throw new Error("El manifiesto contiene variantes inválidas.");
      }
      activeManifestResourcePathsByLanguage.set(code,manifest.resources.map((resource,index)=>{
        if(!resource || typeof resource!=="object" || typeof resource.relativePath!=="string") {
          throw new Error("El manifiesto "+code+" contiene una ruta de recurso inválida en posición "+index+".");
        }
        return resource.relativePath;
      }));
      manifestCount+=1;
    } catch(error) {
      manifestErrors.push({baseLanguage:code,error:error instanceof Error?error.message:String(error)});
      languageRows.push({language:code,status:"manifest-blocked",documentCount:0,targetVariantTags:[],missingVariants:[]});
      continue;
    }

    for(const tag of manifest.targetVariantTags) {
      if(!variantRows.has(tag)) variantRows.set(tag,{
        language:code,languageTag:tag,resourceCount:0,approvedResourceCount:0,
        pendingResourceCount:0,documentCount:0,families:{},status:"not-received",
        unhandledResourceCount:0,unhandledResourceFamilies:Object.create(null),
        lexiconEntryCount:0,lexiconResourceCount:0,lexiconReviewStatus:"not-received",
        orthographySampleCount:0,orthographyResourceCount:0,orthographyReviewStatus:"not-received",orthographySampleTypeCounts:{},
        punctuationSampleCount:0,punctuationResourceCount:0,punctuationReviewStatus:"not-received",punctuationSampleTypeCounts:{}
      });
    }

    let languageDocuments=0;
    let languageUnhandledResourceCount=0;
    const languageUnhandledResourceFamilies=Object.create(null);
    let languageLexiconEntries=0;
    let languageLexiconResources=0;
    let languageOrthographySamples=0;
    let languageOrthographyResources=0;
    let languagePunctuationSamples=0;
    let languagePunctuationResources=0;
    const packageRoot=resolve(areaRoot,"data/own-language-packs/packages",code);
    const packageInfo=await lstat(packageRoot,{bigint:true});
    if(packageInfo.isSymbolicLink() || !packageInfo.isDirectory()) {
      throw new Error("La carpeta del paquete "+code+" debe ser un directorio regular.");
    }
    const packageRealPath=await realpath(packageRoot);
    if(!within(areaRoot,packageRealPath)) {
      throw new Error("La carpeta del paquete "+code+" resuelve fuera de Área 1.");
    }
    for(const resource of manifest.resources) {
      if(!resource || typeof resource!=="object") {
        resourceRows.push(safeReportResource({baseLanguage:code,resourceId:"unknown",family:"unknown",status:"blocked",error:"Entrada de recurso no válida."}));
        continue;
      }
      if(resource.family==="lexicon") {
        lexiconResourceCount+=1;
        languageLexiconResources+=1;
        const summary={baseLanguage:code,resourceId:resource.resourceId,family:"lexicon",status:"blocked",
          resourceReviewStatus:resource.review?.status??"unknown",documentCount:0,entryCount:0,variants:[],error:null};
        try {
          const file=await readRegularFile(packageRoot,resource.relativePath,
            "recurso léxico "+String(resource.resourceId),MAX_RESOURCE_BYTES);
          const jsonlText=new TextDecoder("utf-8",{fatal:true}).decode(file.bytes);
          const result=ingestSourceLexiconJsonlResource({
            baseLanguage:code,targetVariantTags:manifest.targetVariantTags,resource,
            rawBytes:file.bytes,jsonlText
          });
          summary.status=result.status;
          summary.resourceReviewStatus=result.resourceReviewStatus;
          summary.entryCount=result.entryCount;
          summary.authorship=result.authorship;
          summary.variants=[result.languageTag];
          lexiconEntryCount+=result.entryCount;
          languageLexiconEntries+=result.entryCount;
          if(!activeLexiconConceptIdsByLanguage.has(code)) activeLexiconConceptIdsByLanguage.set(code,new Set());
          const activeConceptSet=activeLexiconConceptIdsByLanguage.get(code);
          for(const conceptId of result.conceptIds) activeConceptSet.add(conceptId);
          pendingLexiconResourceCount+=1;
          const row=variantRows.get(result.languageTag);
          if(!row) throw new Error("El léxico produjo una variante no presente en el manifiesto.");
          row.lexiconEntryCount+=result.entryCount;
          row.lexiconResourceCount+=1;
          row.lexiconReviewStatus="pending";
          row.lexiconStatus=result.status;
        } catch(error) {
          summary.error=error instanceof Error?error.message:String(error);
        }
        resourceRows.push(safeReportResource(summary));
        continue;
      }
      if(resource.family==="orthography-unicode") {
        orthographyResourceCount+=1;
        languageOrthographyResources+=1;
        const summary={baseLanguage:code,resourceId:resource.resourceId,family:"orthography-unicode",status:"blocked",
          resourceReviewStatus:resource.review?.status??"unknown",documentCount:0,entryCount:0,variants:[],error:null,
          observedScripts:resource.observedScripts??[],direction:resource.direction??null,
          sampleTypeCounts:null,mixedScriptAudit:null};
        try {
          const file=await readRegularFile(packageRoot,resource.relativePath,
            "recurso ortográfico "+String(resource.resourceId),MAX_RESOURCE_BYTES);
          const jsonlText=new TextDecoder("utf-8",{fatal:true}).decode(file.bytes);
          const result=ingestSourceOrthographyUnicodeJsonlResource({
            baseLanguage:code,targetVariantTags:manifest.targetVariantTags,resource,rawBytes:file.bytes,jsonlText
          });
          summary.status=result.status;
          summary.resourceReviewStatus=result.resourceReviewStatus;
          summary.entryCount=result.sampleCount;
          summary.authorship=result.authorship;
          summary.observedScripts=result.observedScripts;
          summary.direction=result.direction;
          summary.sampleTypeCounts=result.sampleTypeCounts;
          summary.mixedScriptAudit=result.mixedScriptAudit;
          summary.variants=[result.languageTag];
          orthographySampleCount+=result.sampleCount;
          languageOrthographySamples+=result.sampleCount;
          pendingOrthographyResourceCount+=1;
          const row=variantRows.get(result.languageTag);
          if(!row) throw new Error("El recurso ortográfico produjo una variante no presente en el manifiesto.");
          row.orthographySampleCount+=result.sampleCount;
          row.orthographyResourceCount+=1;
          row.orthographyReviewStatus="pending";
          for(const [type,count] of Object.entries(result.sampleTypeCounts)) {
            row.orthographySampleTypeCounts[type]=(row.orthographySampleTypeCounts[type]??0)+count;
          }
        } catch(error) {
          summary.error=error instanceof Error?error.message:String(error);
        }
        resourceRows.push(safeReportResource(summary));
        continue;
      }
      if(resource.family==="punctuation-typography") {
        punctuationResourceCount+=1;
        languagePunctuationResources+=1;
        const summary={baseLanguage:code,resourceId:resource.resourceId,family:"punctuation-typography",status:"blocked",
          resourceReviewStatus:resource.review?.status??"unknown",documentCount:0,entryCount:0,variants:[],
          observedScripts:resource.observedScripts??[],direction:resource.direction??null,
          sampleTypeCounts:null,error:null};
        try {
          const file=await readRegularFile(packageRoot,resource.relativePath,
            "recurso punctuation-typography "+String(resource.resourceId),MAX_RESOURCE_BYTES);
          const jsonlText=new TextDecoder("utf-8",{fatal:true}).decode(file.bytes);
          const result=ingestSourcePunctuationTypographyJsonlResource({
            baseLanguage:code,targetVariantTags:manifest.targetVariantTags,resource,rawBytes:file.bytes,jsonlText
          });
          summary.status=result.status;
          summary.resourceReviewStatus=result.resourceReviewStatus;
          summary.entryCount=result.sampleCount;
          summary.observedScripts=result.observedScripts;
          summary.direction=result.direction;
          summary.sampleTypeCounts=result.sampleTypeCounts;
          summary.variants=[result.languageTag];
          punctuationSampleCount+=result.sampleCount;
          languagePunctuationSamples+=result.sampleCount;
          pendingPunctuationResourceCount+=1;
          const row=variantRows.get(result.languageTag);
          if(!row) throw new Error("El recurso punctuation-typography produjo una variante no presente en el manifiesto.");
          row.punctuationSampleCount+=result.sampleCount;
          row.punctuationResourceCount+=1;
          row.punctuationReviewStatus="pending";
          for(const [type,count] of Object.entries(result.sampleTypeCounts)) {
            row.punctuationSampleTypeCounts[type]=(row.punctuationSampleTypeCounts[type]??0)+count;
          }
        } catch(error) {
          summary.error=error instanceof Error?error.message:String(error);
        }
        resourceRows.push(safeReportResource(summary));
        continue;
      }
      if(!CORPUS_FAMILIES.has(resource.family)) {
        const family=typeof resource.family==="string"&&resource.family.trim()
          ? resource.family
          : "unknown";
        const supportedTags=Array.isArray(resource.variantTags)
          ? [...new Set(resource.variantTags.filter(tag=>
              typeof tag==="string"&&manifest.targetVariantTags.includes(tag)))]
          : [];
        if(supportedTags.length===0&&typeof resource.languageTag==="string"&&
           manifest.targetVariantTags.includes(resource.languageTag)) {
          supportedTags.push(resource.languageTag);
        }
        ignoredResourceCount[family]=(ignoredResourceCount[family]??0)+1;
        languageUnhandledResourceCount+=1;
        languageUnhandledResourceFamilies[family]=(languageUnhandledResourceFamilies[family]??0)+1;
        for(const tag of supportedTags) {
          const row=variantRows.get(tag);
          if(row) {
            row.unhandledResourceCount+=1;
            row.unhandledResourceFamilies[family]=(row.unhandledResourceFamilies[family]??0)+1;
          }
        }
        unhandledResourceRows.push(Object.freeze({
          baseLanguage:code,
          resourceId:typeof resource.resourceId==="string"?resource.resourceId:null,
          family,
          status:"unsupported-family",
          format:typeof resource.format==="string"?resource.format:null,
          resourceReviewStatus:typeof resource.review?.status==="string"?resource.review.status:"unknown",
          variantTags:supportedTags
        }));
        continue;
      }
      corpusResourceCount+=1;
      const resourceSummary={baseLanguage:code,resourceId:resource.resourceId,family:resource.family,status:"blocked",resourceReviewStatus:resource.review?.status??"unknown",reviewAssurance:"caller-attested-not-authenticated",authenticatedSignerCount:0,documentCount:0,variants:[],error:null};
      if(resource.review?.status==="approved") declaredApprovedCorpusResourceCount+=1;
      try {
        if(resource.format!=="jsonl") throw new Error("Los recursos corpus de Área 2 deben ser JSONL.");
        const file=await readRegularFile(packageRoot,resource.relativePath,
          "recurso "+String(resource.resourceId),MAX_RESOURCE_BYTES);
        const jsonlText=new TextDecoder("utf-8",{fatal:true}).decode(file.bytes);
        const ingestionInput={
          projectId,
          baseLanguage:code,
          targetVariantTags:manifest.targetVariantTags,
          resource,
          rawBytes:file.bytes,
          jsonlText
        };
        let result;
        if(trustStore && attestationsRoot && resource.review?.status==="approved") {
          const attestationName=sha256Utf8(String(resource.resourceId))+".attestations.json";
          const attestationFile=await readRegularFile(attestationsRoot,attestationName,
            "atestaciones "+String(resource.resourceId),128*1024);
          let envelope;
          try { envelope=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(attestationFile.bytes)); }
          catch { throw new Error("El archivo de atestaciones no es JSON UTF-8 válido."); }
          if(!envelope || typeof envelope!=="object" || Array.isArray(envelope) ||
             Object.keys(envelope).sort().join(",")!=="attestations,resourceId,schemaVersion" ||
             envelope.schemaVersion!=="1.0.0" || envelope.resourceId!==resource.resourceId ||
             !Array.isArray(envelope.attestations) || envelope.attestations.length<3 || envelope.attestations.length>17) {
            throw new Error("El sobre de atestaciones no coincide con el recurso o su esquema.");
          }
          result=ingestVerifiedSourceCorpusJsonlResource(ingestionInput,trustStore,envelope.attestations);
        } else {
          result=ingestSourceCorpusJsonlResource(ingestionInput);
        }
        // Impide que una fuente cruce particiones entre recursos distintos del mismo paquete.
        for(const document of result.documents) {
          const sourceKey=code+"\\u0000"+document.sourceId;
          const priorPartition=sourcePartitionAssignments.get(sourceKey);
          const priorOwner=sourceOwnerAssignments.get(sourceKey);
          if(priorPartition!==undefined && priorPartition!==document.partition) {
            throw new Error("sourceId "+document.sourceId+" cruza particiones entre recursos del paquete "+code+".");
          }
          if(priorOwner!==undefined && priorOwner!==document.sourceOwnerId) {
            throw new Error("sourceId "+document.sourceId+" cambia de titular entre recursos del paquete "+code+".");
          }
        }
        for(const document of result.documents) {
          const sourceKey=code+"\\u0000"+document.sourceId;
          sourcePartitionAssignments.set(sourceKey,document.partition);
          sourceOwnerAssignments.set(sourceKey,document.sourceOwnerId);
        }
        resourceSummary.status=result.status;
        resourceSummary.resourceReviewStatus=result.resourceReviewStatus;
        resourceSummary.reviewAssurance=result.reviewAssurance;
        resourceSummary.authenticatedSignerCount=result.authenticatedSignerCount??0;
        resourceSummary.documentCount=result.documentCount;
        resourceSummary.variants=result.variantResults.map(item=>item.languageTag);
        totalDocuments+=result.documentCount;
        totalTextUnits+=result.totalTextUnits;
        languageDocuments+=result.documentCount;
        const reviewAuthenticated=result.resourceReviewStatus==="approved" &&
          result.reviewAssurance==="first-party-ed25519-signatures-verified";
        if(reviewAuthenticated) approvedCorpusResourceCount+=1;
        else pendingCorpusResourceCount+=1;
        for(const variant of result.variantResults) {
          const row=variantRows.get(variant.languageTag);
          if(!row) throw new Error("El recurso produjo una variante no presente en el manifiesto maestro.");
          row.resourceCount+=1;
          if(reviewAuthenticated) row.approvedResourceCount+=1;
          else row.pendingResourceCount+=1;
          row.documentCount+=variant.documentCount;
          row.families[result.family]=(row.families[result.family]??0)+variant.documentCount;
          row.status=variant.status==="partial"?"partial":
            row.status==="not-received"?"observed":row.status;
        }
      } catch(error) {
        resourceSummary.error=error instanceof Error?error.message:String(error);
        pendingCorpusResourceCount+=1;
        if(resourceSummary.status==="blocked") {
          const blockedVariants=Array.isArray(resource.variantTags)
            ? [...new Set(resource.variantTags.filter(tag=>typeof tag==="string" && manifest.targetVariantTags.includes(tag)))]
            : [];
          resourceSummary.variants=blockedVariants;
          for(const tag of blockedVariants) {
            const row=variantRows.get(tag);
            if(row) {
              row.resourceCount+=1;
              row.pendingResourceCount+=1;
            }
          }
        }
      }
      resourceRows.push(safeReportResource(resourceSummary));
    }

    const targets=[...manifest.targetVariantTags];
    const received=targets.filter(tag=>(variantRows.get(tag)?.documentCount??0)>0);
    const missing=targets.filter(tag=>(variantRows.get(tag)?.documentCount??0)===0);
    const hasPartial=targets.some(tag=>variantRows.get(tag)?.status==="partial");
    languageRows.push({
      language:code,
      status:received.length===0?"not-received":missing.length>0||hasPartial?"partial":"observed",
      documentCount:languageDocuments,
      lexiconEntryCount:languageLexiconEntries,
      lexiconResourceCount:languageLexiconResources,
      orthographySampleCount:languageOrthographySamples,
      orthographyResourceCount:languageOrthographyResources,
      orthographyStatus:languageOrthographyResources===0?"not-received":"pending-review",
      punctuationSampleCount:languagePunctuationSamples,
      punctuationResourceCount:languagePunctuationResources,
      punctuationStatus:languagePunctuationResources===0?"not-received":"pending-review",
      unhandledResourceCount:languageUnhandledResourceCount,
      unhandledResourceFamilies:Object.freeze({...languageUnhandledResourceFamilies}),
      corpusStatus:received.length===0?"not-received":missing.length>0||hasPartial?"partial":"observed",
      lexiconStatus:languageLexiconResources===0?"not-received":"pending-review",
      targetVariantTags:targets,
      receivedVariants:received,
      missingVariants:missing
    });
  }

  let unregisteredLexiconDraftAudit={
    status:"not-present",registryId:null,packageIntegration:false,languageCount:0,fileCount:0,
    entryCount:0,reviewStatus:"unknown",activeOverlapCheckStatus:"not-run",
    activeOverlapCheckedLanguageCount:0,activeConceptOverlapCount:0,error:null
  };
  try {
    const ownDataRoot=resolve(areaRoot,"data/own-language-packs");
    const registryRelativePath="drafts/lexicon-v0.3.0/registry.json";
    let registryExists=true;
    try { await lstat(resolve(ownDataRoot,registryRelativePath)); }
    catch(error) {
      if(error && typeof error==="object" && error.code==="ENOENT") registryExists=false;
      else throw error;
    }
    if(registryExists) {
      const registryFile=await readRegularFile(ownDataRoot,registryRelativePath,"registro de borradores léxicos v0.3.0",2*1024*1024);
      let draftRegistry;
      try { draftRegistry=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(registryFile.bytes)); }
      catch { throw new Error("El registro de borradores léxicos v0.3.0 no es JSON UTF-8 válido."); }
      if(!draftRegistry || typeof draftRegistry!=="object" || Array.isArray(draftRegistry) || !Array.isArray(draftRegistry.entries)) {
        throw new Error("El registro de borradores léxicos v0.3.0 no contiene una lista de entradas válida.");
      }
      const draftFiles=[];
      for(const entry of draftRegistry.entries) {
        if(!entry || typeof entry!=="object" || typeof entry.languageTag!=="string" || typeof entry.relativePath!=="string") {
          throw new Error("El registro de borradores contiene una referencia de archivo inválida.");
        }
        const file=await readRegularFile(ownDataRoot,entry.relativePath,
          "borrador léxico v0.3.0 "+entry.languageTag,8*1024*1024);
        draftFiles.push({languageTag:entry.languageTag,rawBytes:file.bytes});
      }
      const activeConceptIdsByLanguage=Object.create(null);
      for(const [language,concepts] of activeLexiconConceptIdsByLanguage.entries()) {
        activeConceptIdsByLanguage[language]=[...concepts];
      }
      const packageManifestResourcePathsByLanguage=Object.create(null);
      for(const [language,paths] of activeManifestResourcePathsByLanguage.entries()) {
        packageManifestResourcePathsByLanguage[language]=paths;
      }
      const audit=auditUnregisteredSourceLexiconDraftRegistry({
        registry:draftRegistry,
        files:draftFiles,
        activeConceptIdsByLanguage,
        packageManifestResourcePathsByLanguage
      });
      unregisteredLexiconDraftAudit=audit;
      for(const row of audit.languages) {
        const languageRow=languageRows.find(item=>item.language===row.languageTag);
        if(languageRow) languageRow.unregisteredLexiconDraftEntryCount=row.entryCount;
        const variantRow=variantRows.get(row.languageTag);
        if(variantRow) variantRow.unregisteredLexiconDraftEntryCount=row.entryCount;
      }
    }
  } catch(error) {
    unregisteredLexiconDraftAudit={
      ...unregisteredLexiconDraftAudit,
      status:"blocked",
      error:error instanceof Error?error.message:String(error)
    };
  }

  let regionalLexicalDraftAudit={
    status:"not-present",batchId:null,byteLength:0,sha256:null,
    expectedLanguageCount:30,representedLanguageCount:0,missingLanguages:LANGUAGE_CODES,
    expectedVariantCount:0,receivedVariantCount:0,missingVariantTags:[],extraVariantTags:[],
    candidateEntryCount:0,blockedEntryCount:0,blockedEntries:[],perLanguage:[],
    reviewStatus:"unknown",packageIntegration:false,error:null,warnings:[],gateEffect:"none"
  };
  try {
    const ownDataRoot=resolve(areaRoot,"data/own-language-packs");
    const relativePath="drafts/own-regional-lexical-variation-67-v0.1.0.jsonl";
    let exists=true;
    try { await lstat(resolve(ownDataRoot,relativePath)); }
    catch(error) {
      if(error && typeof error==="object" && error.code==="ENOENT") exists=false;
      else throw error;
    }
    if(exists) {
      const file=await readRegularFile(ownDataRoot,relativePath,"borrador de léxico regional v0.1.0",8*1024*1024);
      let jsonlText;
      try { jsonlText=new TextDecoder("utf-8",{fatal:true}).decode(file.bytes); }
      catch { throw new Error("El borrador de léxico regional no es UTF-8 válido."); }
      const expectedRegionalVariantTags=[...variantRows.keys()]
        .filter(tag=>!LANGUAGE_CODES.includes(tag))
        .sort();
      const audit=ingestSourceRegionalLexicalDraftResource({
        rawBytes:file.bytes,
        jsonlText,
        expectedVariantTags:expectedRegionalVariantTags
      });
      regionalLexicalDraftAudit=safeRegionalLexicalDraftReport(audit);
    }
  } catch(error) {
    regionalLexicalDraftAudit={
      ...regionalLexicalDraftAudit,
      status:"blocked",
      error:error instanceof Error?error.message:String(error)
    };
  }

  const variants=[...variantRows.values()].map(row=>Object.freeze({
    ...row,
    unhandledResourceFamilies:Object.freeze({...row.unhandledResourceFamilies}),
    status:row.documentCount===0?"not-received":row.status
  })).sort((a,b)=>a.language.localeCompare(b.language)||a.languageTag.localeCompare(b.languageTag));
  // La meta de entrega son los 30 tags base. Se informa por separado de las
  // variantes regionales para que estas no oculten recursos ya presentes en cada base.
  const baseLanguageResourceCoverage=languageRows.map(row=>Object.freeze({
    language:row.language,
    lexiconResourceCount:row.lexiconResourceCount,
    lexiconEntryCount:row.lexiconEntryCount,
    orthographyResourceCount:row.orthographyResourceCount,
    orthographySampleCount:row.orthographySampleCount,
    punctuationResourceCount:row.punctuationResourceCount,
    punctuationSampleCount:row.punctuationSampleCount,
    punctuationStatus:row.punctuationStatus,
    status:row.lexiconResourceCount>0&&row.orthographyResourceCount>0
      ?"base-resources-present-pending-review":"base-resources-incomplete"
  }));
  const baseLanguageResourceCoverageCount=baseLanguageResourceCoverage.filter(
    row=>row.status==="base-resources-present-pending-review"
  ).length;
  const anyMissing=variants.some(item=>item.status==="not-received"||item.status==="partial");
  const anyManifestError=manifestErrors.length>0;
  return Object.freeze({
    ingestion:"narrative-intelligence/area1-local-corpus-scan",
    version:"0.1.0",
    projectId,
    area1ManifestCount:manifestCount,
    expectedLanguageCount:30,
    baseLanguageResourceCoverageCount,
    baseLanguageResourceCoverage:Object.freeze(baseLanguageResourceCoverage),
    expectedVariantCount:variantRows.size,
    corpusResourceCount,
    lexiconResourceCount,
    lexiconEntryCount,
    unregisteredLexiconDraftAudit,
    unregisteredLexiconDraftEntryCount:unregisteredLexiconDraftAudit.entryCount??0,
    regionalLexicalDraftAudit,
    orthographyResourceCount,
    orthographySampleCount,
    approvedOrthographyResourceCount,
    pendingOrthographyResourceCount,
    punctuationResourceCount,
    punctuationSampleCount,
    pendingPunctuationResourceCount,
    approvedLexiconResourceCount,
    pendingLexiconResourceCount,
    approvedCorpusResourceCount,
    declaredApprovedCorpusResourceCount,
    pendingCorpusResourceCount,
    ignoredNonCorpusResourceCount:ignoredResourceCount,
    unhandledResourceCount:unhandledResourceRows.length,
    unhandledResourceFamilies:Object.freeze({...ignoredResourceCount}),
    unhandledResources:Object.freeze(unhandledResourceRows),
    documentCount:totalDocuments,
    totalTextUnits,
    status:manifestCount===0?"blocked":anyManifestError?"partial":
      (corpusResourceCount+lexiconResourceCount+orthographyResourceCount)===0&&unhandledResourceRows.length===0?"empty":
      unhandledResourceRows.length>0||anyMissing||resourceRows.some(item=>item.status==="blocked")||
      pendingCorpusResourceCount>0||pendingLexiconResourceCount>0||pendingOrthographyResourceCount>0||pendingPunctuationResourceCount>0||
      unregisteredLexiconDraftAudit.status==="blocked"||
      unregisteredLexiconDraftAudit.status==="partial-unregistered-draft"||
      regionalLexicalDraftAudit.status==="blocked"||
      regionalLexicalDraftAudit.status==="partial-unregistered-draft"?"partial":"observed",
    gateEffect:"none",
    languages:Object.freeze(languageRows.map(item=>Object.freeze(item))),
    variants:Object.freeze(variants),
    resources:Object.freeze(resourceRows),
    manifestErrors:Object.freeze(manifestErrors),
    warnings:Object.freeze([
      "La lectura es local y de solo lectura: no copia, modifica ni publica archivos de Área 1.",
      "Los recursos lexicon se validan por DATA-12 como borradores AI-assisted separados; no pasan al observador de manuscritos ni cuentan como corpus humano.",
      unregisteredLexiconDraftAudit.status==="verified-unregistered-draft"
        ? "El registro lexicon-v0.3.0 se auditó por separado; los 30 manifiestos reales no incluyen ninguna de las rutas de borrador, la revisión sigue pending-native-speaker-review y no aumenta la cobertura aceptada."
        : unregisteredLexiconDraftAudit.status==="partial-unregistered-draft"
          ? "La auditoría del borrador v0.3.0 es parcial: faltan comparaciones completas de conceptId o comprobaciones contra manifiestos activos; no se presenta como verificación completa."
          : unregisteredLexiconDraftAudit.status==="blocked"
            ? "El registro léxico no registrado v0.3.0 no superó la auditoría; permanece bloqueado y fuera del inventario aceptado."
            : "No se encontró un registro adicional de borradores léxicos no registrados v0.3.0.",
      regionalLexicalDraftAudit.status==="verified-unregistered-draft"
        ? "El lote de léxico regional se leyó como candidatos no registrados, con revisión pendiente; no se integra en manifest.resources ni demuestra naturalidad o distribución regional."
        : regionalLexicalDraftAudit.status==="partial-unregistered-draft"
          ? "El lote de léxico regional es parcial: se retienen solo los candidatos con metadatos íntegros y se identifican por separado las variantes bloqueadas."
          : regionalLexicalDraftAudit.status==="blocked"
            ? "El lote de léxico regional no superó su validación y permanece bloqueado."
            : "No se encontró un lote de léxico regional no registrado.",
      "El lote regional contiene " + regionalLexicalDraftAudit.candidateEntryCount + " candidatos retenidos y " + regionalLexicalDraftAudit.blockedEntryCount + " bloqueados; todo permanece pendiente de revisión nativa y regional.",
      "Los recursos orthography-unicode se validan por DATA-13 como muestras originales AI-assisted separadas; su estructura no certifica cobertura lingüística completa.",
      "Los recursos punctuation-typography se validan como muestras originales pendientes de revisión nativa y de derechos; no se convierten en reglas normativas ni se exponen al runtime.",
      "Los recursos literary-corpus, dialogue-corpus y gold-evaluation pasan por el extractor de corpus.",
      unhandledResourceRows.length>0
        ? "Hay familias de recursos no implementadas: se enumeran por identificador, idioma y variante, no se leen ni se cuentan como corpus y fuerzan estado partial."
        : "No hay familias adicionales no implementadas en los manifiestos inspeccionados.",
      "Los recursos pending se pueden observar para extraer señales, pero no cuentan como aprobados para G-DATA-30.",
      trustStore && attestationsRoot
        ? "El modo firmado valida creador y todos los revisores para cada recurso approved; una firma ausente o inválida bloquea el recurso sin fallback."
        : "Sin trust store y atestaciones firmadas, los estados approved del manifiesto se informan como no autenticados y no suman approvedCorpusResourceCount.",
      "El informe no contiene textos de documentos, excerpts, anotaciones gold ni contratos.",
      "El resumen extrae señales de superficie; no valida calidad lingüística ni abre G-EXTRACT-30."
    ])
  });
}

export function ingestionExitCode(status) {
  switch (status) {
    case "observed": return 0;
    case "blocked": return 2;
    case "empty": return 3;
    case "partial": return 4;
    default: return 5;
  }
}

function printHelp() {
  return [
    "Entrada local de datos originales para Área 2",
    "",
    "Uso:",
    "  npm --prefix 2 run ingest:own-data -- --project-id ID [--area1-root RUTA] [--output RUTA] [--trust-store JSON --attestations-dir RUTA]",
    "",
    "Por defecto se lee ../1/data/own-language-packs desde el repositorio.",
    "Se recorren los 30 manifiestos: lexicon, orthography-unicode y punctuation-typography se validan por separado;",
    "Los borradores léxicos regionales se inspeccionan fuera de los manifiestos; no se promueven a recursos activos.",
    "literary/dialogue/gold JSONL pasa al extractor de corpus. Solo se leen recursos locales de Área 1.",
    "Sin firmas verificables, las aprobaciones declaradas permanecen pendientes para cobertura empírica.",
    "El modo firmado usa un trust store público separado y sobres JSON por recurso con schemaVersion, resourceId y attestations.",
    "Cada sobre usa SHA256(resourceId)+.attestations.json dentro de --attestations-dir.",
    "El programa verifica SHA-256/byteLength del archivo y de cada texto y emite",
    "Salida: 0 observed, 2 blocked, 3 empty, 4 partial, 5 estado desconocido.",
    "Los informes empty/partial se escriben igualmente, pero no se marcan como éxito.",
    "un informe sin contenido manuscrito. No descarga ni genera corpus.",
    "",
    "Ejemplo:",
    "  npm --prefix 2 run ingest:own-data -- --project-id motor-literario --area1-root ../1",
    "  npm --prefix 2 run ingest:own-data -- --project-id motor-literario --area1-root ../1 --trust-store ../private/trust-store.json --attestations-dir ../private/corpus-attestations",
    "",
    "No se deben subir manuscritos privados, contratos ni datos personales a GitHub."
  ].join("\n");
}

export async function main(argv=process.argv.slice(2)) {
  const args=parseArguments(argv);
  if(args.help) { process.stdout.write(printHelp()+"\n"); return 0; }
  const report=await scanArea1Packages({area1Root:args.area1Root,projectId:args.projectId,
    trustStorePath:args.trustStorePath,attestationsDir:args.attestationsDir});
  const exitCode=ingestionExitCode(report.status);
  const json=JSON.stringify({...report,cliExitCode:exitCode},null,2)+"\n";
  if(args.output) {
    await mkdir(dirname(args.output),{recursive:true});
    await writeFile(args.output,json,{encoding:"utf8",mode:0o600});
    process.stdout.write(JSON.stringify({
      status:report.status,exitCode,documentCount:report.documentCount,corpusResourceCount:report.corpusResourceCount,
      lexiconResourceCount:report.lexiconResourceCount,lexiconEntryCount:report.lexiconEntryCount,
      unregisteredLexiconDraftEntryCount:report.unregisteredLexiconDraftEntryCount,
      unregisteredLexiconDraftAuditStatus:report.unregisteredLexiconDraftAudit.status,
      regionalLexicalDraftAuditStatus:report.regionalLexicalDraftAudit.status,
      regionalLexicalCandidateCount:report.regionalLexicalDraftAudit.candidateEntryCount,
      regionalLexicalBlockedCount:report.regionalLexicalDraftAudit.blockedEntryCount,
      pendingLexiconResourceCount:report.pendingLexiconResourceCount,
      orthographyResourceCount:report.orthographyResourceCount,orthographySampleCount:report.orthographySampleCount,
      pendingOrthographyResourceCount:report.pendingOrthographyResourceCount,
      punctuationResourceCount:report.punctuationResourceCount,punctuationSampleCount:report.punctuationSampleCount,
      pendingPunctuationResourceCount:report.pendingPunctuationResourceCount,
      approvedCorpusResourceCount:report.approvedCorpusResourceCount,
      declaredApprovedCorpusResourceCount:report.declaredApprovedCorpusResourceCount,
      pendingCorpusResourceCount:report.pendingCorpusResourceCount,
      unhandledResourceCount:report.unhandledResourceCount,
      unhandledResourceFamilies:report.unhandledResourceFamilies,
      expectedLanguageCount:report.expectedLanguageCount,
      baseLanguageResourceCoverageCount:report.baseLanguageResourceCoverageCount,
      baseLanguageResourceCoverage:report.baseLanguageResourceCoverage,
      expectedVariantCount:report.expectedVariantCount,output:args.output
    })+"\n");
  } else {
    process.stdout.write(json);
  }
  return exitCode;
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
