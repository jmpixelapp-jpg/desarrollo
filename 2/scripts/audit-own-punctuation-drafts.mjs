#!/usr/bin/env node
/**
 * Audita tres colecciones de puntuación/tipografía propias no registradas:
 * 30 muestras base, 62 variantes compatibles y 5 variantes Hant independientes.
 * Verifica bytes, SHA-256, JSONL, code points y variantes; ejecuta el observador
 * propio de Área 2 y emite solo métricas. Nunca admite estos borradores al intake.
 */
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  observeNarrativePunctuation,
  sha256Utf8,
  utf8ByteLength
} from "../dist/index.js";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const DEFAULT_AREA1_ROOT = resolve(SCRIPT_DIRECTORY, "../../1");
const LANGUAGE_CODES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const SAMPLE_TYPES = Object.freeze([
  "statement","question","quotation","dialogue","number-date","ellipsis"
]);
const ALLOWED_SCRIPTS = new Set([
  "Latn","Cyrl","Grek","Arab","Hebr","Hani","Hira","Kana","Hang","Deva","Beng","Thai","Taml"
]);
const MAX_REGISTRY_BYTES = 4 * 1024 * 1024;
const MAX_JSONL_BYTES = 32 * 1024 * 1024;
const EXPECTED_AUTHORSHIP = "assistant-generated-original-sample";
const EXPECTED_SOURCE_POLICY = "no-third-party-dataset-used";
const EXPECTED_REVIEW = "pending-native-speaker-review";
const EXPECTED_RIGHTS_REVIEW = "pending-formal-human-confirmation";

function within(root,candidate) {
  const rel=relative(root,candidate);
  return rel==="" || (rel!==".." && !rel.startsWith(".."+sep) && !isAbsolute(rel));
}

function assertSafeRelativePath(path,label) {
  if(typeof path!=="string"||path.length===0||path.includes("\\")||path.includes(":")||
     path.split("/").some(part=>part===""||part==="."||part==="..")) {
    throw new Error(label+" contiene una ruta relativa no permitida.");
  }
}

async function readRegularFile(root,relativePath,label,maxBytes) {
  assertSafeRelativePath(relativePath,label);
  const path=resolve(root,relativePath);
  if(!within(root,path)) throw new Error(label+" sale del directorio autorizado.");
  const info=await lstat(path,{bigint:true});
  if(info.isSymbolicLink()||!info.isFile()) throw new Error(label+" debe ser un archivo regular, no simbólico.");
  if(info.size<=0n||info.size>BigInt(maxBytes)) throw new Error(label+" está vacío o supera el límite permitido.");
  const real=await realpath(path);
  if(!within(root,real)) throw new Error(label+" resuelve fuera del directorio autorizado.");
  const bytes=await readFile(path);
  let text;
  try { text=new TextDecoder("utf-8",{fatal:true}).decode(bytes); }
  catch { throw new Error(label+" no es UTF-8 válido."); }
  if(text.startsWith("\uFEFF")) throw new Error(label+" no admite BOM UTF-8.");
  if(utf8ByteLength(text)!==bytes.length) throw new Error(label+" no conserva una representación UTF-8 canónica.");
  return Object.freeze({relativePath,bytes,text,byteLength:bytes.length,sha256:sha256Utf8(text)});
}

function parseJson(text,label) {
  try { return JSON.parse(text); }
  catch { throw new Error(label+" no contiene JSON válido."); }
}

function assertPlainObject(value,label) {
  if(typeof value!=="object"||value===null||Array.isArray(value)||
     (Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)) {
    throw new TypeError(label+" debe ser un objeto JSON.");
  }
  return value;
}

function requireString(value,label,max=512) {
  if(typeof value!=="string"||!value.trim()||value.length>max) throw new TypeError(label+" no es válido.");
  return value;
}

function requireSha(value,label) {
  const digest=requireString(value,label,64);
  if(!/^[a-f0-9]{64}$/iu.test(digest)) throw new TypeError(label+" debe ser SHA-256 hexadecimal.");
  return digest.toLowerCase();
}

function languageBaseForTag(tag) {
  const primary=tag.split("-")[0].toLowerCase();
  return primary==="nb"||primary==="nn"?"no":primary;
}

function assertDraftStatus(registry,label) {
  assertPlainObject(registry,label);
  const staged=registry.status==="staged-pending-review";
  const statusConsistent=staged
    ? registry.packageIntegration===true&&registry.runtimeIntegration===false&&
      registry.registeredFamilyResourceCount===30&&registry.registeredSampleCount===180&&
      registry.approvedSampleCount===0&&registry.readyOfflinePackageCount===0
    : registry.status==="unregistered-draft"&&registry.packageIntegration===false;
  if(registry.schemaVersion!=="1.0.0"||!statusConsistent||
     registry.candidateFamily!=="punctuation-typography"||
     registry.sourcePolicy!==EXPECTED_SOURCE_POLICY||
     registry.authorship!==EXPECTED_AUTHORSHIP||
     registry.reviewStatus!==EXPECTED_REVIEW||
     registry.rightsReviewStatus!==EXPECTED_RIGHTS_REVIEW||
     (registry.empiricalStatus!==undefined&&registry.empiricalStatus!=="not-empirical-corpus")) {
    throw new Error(label+" perdió su clasificación de borrador propio pendiente o intenta promoverse a recurso empírico.");
  }
}

function splitJsonl(text,label) {
  if(!text.endsWith("\n")) throw new Error(label+" debe terminar con LF.");
  if(text.includes("\r")) throw new Error(label+" debe usar LF; se rechaza CR/CRLF para evitar digests ambiguos.");
  const lines=text.slice(0,-1).split("\n");
  if(lines.length===0||lines.some(line=>line.length===0||line.trim().length===0)) {
    throw new Error(label+" contiene una línea vacía.");
  }
  return lines;
}

function codePointLabels(text) {
  const labels=[];
  for(let offset=0;offset<text.length;) {
    const value=text.codePointAt(offset);
    if(value===undefined) break;
    if(value>=0xd800&&value<=0xdfff) throw new Error("La muestra contiene una unidad sustituta UTF-16 aislada.");
    labels.push("U+"+value.toString(16).toUpperCase().padStart(4,"0"));
    offset+=value>0xffff?2:1;
  }
  return labels;
}

function validateSample(raw,index,context,expected) {
  const row=assertPlainObject(raw,"muestra "+index);
  const keys=[
    "schemaVersion","sampleId","languageTag","variantTag","observedScripts","direction",
    "sampleType","text","noteEs","codePointCount","codePoints","authorship","sourcePolicy",
    "reviewStatus","rightsReviewStatus"
  ].sort();
  const actual=Object.keys(row).sort();
  if(JSON.stringify(actual)!==JSON.stringify(keys)) {
    throw new Error(context+" muestra "+index+" contiene campos ausentes o no admitidos.");
  }
  if(row.schemaVersion!=="1.0.0") throw new Error(context+" muestra "+index+" tiene schemaVersion inválido.");
  const sampleId=requireString(row.sampleId,context+".sampleId",256);
  if(row.languageTag!==expected.baseLanguage||
     row.variantTag!==expected.variantTag||
     languageBaseForTag(row.variantTag)!==expected.baseLanguage) {
    throw new Error(context+" muestra "+sampleId+" no coincide con su idioma/variante de registro.");
  }
  if(!Array.isArray(row.observedScripts)||row.observedScripts.length===0||
     row.observedScripts.some(script=>typeof script!=="string"||!ALLOWED_SCRIPTS.has(script))||
     new Set(row.observedScripts).size!==row.observedScripts.length||
     JSON.stringify(row.observedScripts)!==JSON.stringify(expected.observedScripts)) {
    throw new Error(context+" muestra "+sampleId+" no coincide con las escrituras declaradas.");
  }
  if(row.direction!==expected.direction) throw new Error(context+" muestra "+sampleId+" no coincide con la dirección declarada.");
  if(!SAMPLE_TYPES.includes(row.sampleType)) throw new Error(context+" muestra "+sampleId+" tiene sampleType desconocido.");
  const text=requireString(row.text,context+".text",20_000);
  requireString(row.noteEs,context+".noteEs",2_000);
  const actualCodePoints=codePointLabels(text);
  if(!Number.isSafeInteger(row.codePointCount)||row.codePointCount!==actualCodePoints.length||
     !Array.isArray(row.codePoints)||JSON.stringify(row.codePoints)!==JSON.stringify(actualCodePoints)) {
    throw new Error(context+" muestra "+sampleId+" tiene codePoints/codePointCount que no reproducen el texto literal.");
  }
  if(row.authorship!==EXPECTED_AUTHORSHIP||
     row.sourcePolicy!==EXPECTED_SOURCE_POLICY||
     row.reviewStatus!==EXPECTED_REVIEW||
     row.rightsReviewStatus!==EXPECTED_RIGHTS_REVIEW) {
    throw new Error(context+" muestra "+sampleId+" intenta alterar procedencia o revisión pendiente.");
  }
  return Object.freeze({
    sampleId,
    baseLanguage:expected.baseLanguage,
    variantTag:expected.variantTag,
    observedScripts:Object.freeze([...row.observedScripts]),
    direction:row.direction,
    sampleType:row.sampleType,
    text,
    codePointCount:row.codePointCount
  });
}

function verifyFileMetadata(file,expected,label) {
  if(file.byteLength!==expected.byteLength||file.sha256!==requireSha(expected.sha256,label+".sha256")) {
    throw new Error(label+" byteLength o SHA-256 no coincide con los bytes locales.");
  }
}

function createEmptyRoleCounts() {
  return {
    "sentence-terminal":0,interrogative:0,separator:0,
    "quotation-open":0,"quotation-close":0,"quotation-ambiguous":0,
    "bracket-open":0,"bracket-close":0,dash:0,ellipsis:0,slash:0,"other-mark":0
  };
}

function addCounts(target,source) {
  for(const key of Object.keys(target)) target[key]+=source[key]??0;
}

function summarizeSamples(samples,projectId) {
  const variants=new Map();
  const languages=new Map();
  const bySampleType=Object.fromEntries(SAMPLE_TYPES.map(type=>[type,{
    sampleCount:0,punctuationCandidateCount:0,countsByRole:createEmptyRoleCounts()
  }]));
  const globalRoles=createEmptyRoleCounts();
  const globalCodePoints=Object.create(null);
  let punctuationCandidateCount=0;
  let totalObservedCodePoints=0;
  for(const sample of samples) {
    const observation=observeNarrativePunctuation({
      projectId,
      documentId:sample.sampleId,
      revision:0,
      language:sample.baseLanguage,
      text:sample.text,
      sourceFormat:"txt"
    });
    if(observation.status!=="complete"||observation.processedTextUnits!==sample.text.length) {
      throw new Error("La sonda de puntuación quedó parcial para "+sample.sampleId+".");
    }
    if(!variants.has(sample.variantTag)) variants.set(sample.variantTag,{
      language:sample.baseLanguage,languageTag:sample.variantTag,sampleCount:0,
      punctuationCandidateCount:0,observedCodePointCount:0,
      sampleTypes:Object.create(null),countsByRole:createEmptyRoleCounts(),
      observedScripts:[...sample.observedScripts],direction:sample.direction
    });
    const variant=variants.get(sample.variantTag);
    variant.sampleCount+=1;
    variant.punctuationCandidateCount+=observation.markCount;
    variant.observedCodePointCount+=sample.codePointCount;
    variant.sampleTypes[sample.sampleType]=(variant.sampleTypes[sample.sampleType]??0)+1;
    addCounts(variant.countsByRole,observation.countsByRole);
    if(!languages.has(sample.baseLanguage)) languages.set(sample.baseLanguage,{
      language:sample.baseLanguage,variantCount:0,sampleCount:0,
      punctuationCandidateCount:0,observedCodePointCount:0
    });
    const language=languages.get(sample.baseLanguage);
    language.sampleCount+=1;
    language.punctuationCandidateCount+=observation.markCount;
    language.observedCodePointCount+=sample.codePointCount;
    const type=bySampleType[sample.sampleType];
    type.sampleCount+=1;
    type.punctuationCandidateCount+=observation.markCount;
    addCounts(type.countsByRole,observation.countsByRole);
    addCounts(globalRoles,observation.countsByRole);
    for(const [label,count] of Object.entries(observation.countsByCodePoint)) {
      globalCodePoints[label]=(globalCodePoints[label]??0)+count;
    }
    punctuationCandidateCount+=observation.markCount;
    totalObservedCodePoints+=observation.processedCodePointCount;
  }
  for(const variant of variants.values()) {
    const counts=Object.values(variant.sampleTypes);
    if(variant.sampleCount!==6||counts.length!==6||counts.some(count=>count!==1)) {
      throw new Error("La variante "+variant.languageTag+" no conserva exactamente seis tipos distintos.");
    }
    languages.get(variant.language).variantCount+=1;
  }
  const sortedVariants=[...variants.values()].sort((a,b)=>
    a.language<b.language?-1:a.language>b.language?1:a.languageTag.localeCompare(b.languageTag)
  ).map(item=>Object.freeze({
    ...item,
    sampleTypes:Object.freeze({...item.sampleTypes}),
    observedScripts:Object.freeze(item.observedScripts),
    countsByRole:Object.freeze({...item.countsByRole})
  }));
  return Object.freeze({
    variantCount:sortedVariants.length,
    sampleCount:samples.length,
    punctuationCandidateCount,
    observedCodePointCount:totalObservedCodePoints,
    countsByRole:Object.freeze(globalRoles),
    countsByCodePoint:Object.freeze(Object.fromEntries(
      Object.entries(globalCodePoints).sort((a,b)=>parseInt(a[0].slice(2),16)-parseInt(b[0].slice(2),16))
    )),
    bySampleType:Object.freeze(Object.fromEntries(SAMPLE_TYPES.map(type=>[type,Object.freeze({
      ...bySampleType[type],
      countsByRole:Object.freeze({...bySampleType[type].countsByRole})
    })]))),
    languages:Object.freeze([...languages.values()].sort((a,b)=>a.language.localeCompare(b.language)).map(item=>Object.freeze({...item}))),
    variants:Object.freeze(sortedVariants)
  });
}

async function verifyBaseCollection(registry,rawFile,expectedLanguages,areaRoot,packageManifests) {
  assertDraftStatus(registry,"punctuation base registry");
  if(registry.registryId!=="own-punctuation-typography-draft-v0.1.0-30-languages"||
     registry.languageCount!==30||registry.samplesPerLanguage!==6||registry.totalSamples!==180||
     registry.totalFiles!==1||registry.dataFile!=="samples.jsonl"||
     registry.runtimeIntegration!==false||registry.registeredFamilyResourceCount!==30||
     registry.registeredSampleCount!==180||registry.approvedSampleCount!==0||registry.readyOfflinePackageCount!==0||
     JSON.stringify(registry.languageOrder)!==JSON.stringify(expectedLanguages)) {
    throw new Error("El registro base no contiene las 30 fichas/180 muestras esperadas.");
  }
  verifyFileMetadata(rawFile,{byteLength:registry.dataFileByteLength,sha256:registry.dataFileSha256},"puntuación base");
  const lines=splitJsonl(rawFile.text,"puntuación base");
  if(lines.length!==180) throw new Error("La colección base debe contener 180 filas.");
  const metadata=new Map(registry.languages.map(item=>[item.languageTag,item]));
  if(metadata.size!==30) throw new Error("El registro base debe contener exactamente 30 idiomas únicos.");
  const rows=[];
  const sampleIds=new Set();
  for(let index=0;index<lines.length;index+=1) {
    const raw=parseJson(lines[index],"puntuación base línea "+(index+1));
    const baseLanguage=raw?.languageTag;
    const item=metadata.get(baseLanguage);
    if(!item) throw new Error("Idioma base desconocido en puntuación base línea "+(index+1)+".");
    if(item.variantTag!==baseLanguage||item.sampleCount!==6||
       !Array.isArray(item.sampleIds)||item.sampleIds.length!==6||
       !Array.isArray(item.observedScripts)||!["ltr","rtl"].includes(item.direction)) {
      throw new Error("Ficha base incompleta para "+baseLanguage+".");
    }
    const sample=validateSample(raw,index+1,"puntuación base",{
      baseLanguage,variantTag:baseLanguage,observedScripts:item.observedScripts,direction:item.direction
    });
    if(sampleIds.has(sample.sampleId)) throw new Error("sampleId duplicado: "+sample.sampleId+".");
    sampleIds.add(sample.sampleId);
    rows.push(sample);
  }
  for(const [language,item] of metadata) {
    const languageRows=rows.filter(row=>row.baseLanguage===language);
    if(languageRows.length!==6||
       JSON.stringify(languageRows.map(row=>row.sampleId))!==JSON.stringify(item.sampleIds)) {
      throw new Error("sampleIds o sampleCount no coincide con el registro base de "+language+".");
    }
    const subsetText=lines.filter(line=>{
      const row=parseJson(line,"muestra base");
      return row.languageTag===language;
    }).join("\n")+"\n";
    if(utf8ByteLength(subsetText)!==item.byteLength||sha256Utf8(subsetText)!==item.sha256) {
      throw new Error("Digest o byteLength por idioma no coincide en la colección base: "+language+".");
    }

    const manifest=packageManifests.get(language);
    if(!manifest||manifest.packageVersion!=="0.0.4"||!Array.isArray(manifest.resources)) {
      throw new Error("Manifiesto de paquete base ausente o incompatible: "+language+".");
    }
    const resources=manifest.resources.filter(resource=>resource?.family==="punctuation-typography");
    if(resources.length!==1)throw new Error("Debe existir exactamente un recurso punctuation-typography para "+language+".");
    const resource=resources[0];
    const expectedId="own-"+language+"-punctuation-typography-0.1.0";
    if(resource.resourceId!==expectedId||resource.languageTag!==language||
       JSON.stringify(resource.variantTags)!==JSON.stringify([language])||
       resource.byteLength!==item.byteLength||resource.sha256!==item.sha256||
       resource.review?.status!=="pending"||resource.review.reviewerReferences?.length!==0||
       resource.rightsHolderReference!=="project"||resource.origin!=="project-authored") {
      throw new Error("El recurso tipográfico registrado no conserva el estado pending en "+language+".");
    }
    const packageRoot=resolve(areaRoot,"data/own-language-packs/packages",language);
    const staged=await readRegularFile(packageRoot,resource.relativePath,
      "copia punctuation-typography "+language,MAX_JSONL_BYTES);
    if(staged.byteLength!==item.byteLength||staged.sha256!==item.sha256||staged.text!==subsetText) {
      throw new Error("La copia registrada no coincide byte-a-byte con el lote maestro en "+language+".");
    }
  }
  return rows;
}

function verifyRegionalCollection(registry,rawFiles,baseLanguageMetadata) {
  assertDraftStatus(registry,"regional punctuation registry");
  if(registry.registryId!=="own-regional-punctuation-draft-v0.1.0"||
     registry.baseLanguageCount!==30||registry.additionalVariantCount!==62||
     registry.excludedVariantCount!==5||registry.samplesPerVariant!==6||
     registry.totalSamples!==372||registry.packageIntegration!==false||
     registry.lexicalOrEditorialDifferenceClaimed!==false||
     !Array.isArray(registry.variants)||registry.variants.length!==62||
     !Array.isArray(registry.files)||registry.files.length!==2) {
    throw new Error("El registro regional no contiene las 62 variantes/372 muestras esperadas.");
  }
  const metadata=new Map(registry.variants.map(item=>[item.variantTag,item]));
  if(metadata.size!==62) throw new Error("El registro regional contiene variantes duplicadas.");
  const rows=[];
  const seenFiles=new Set();
  for(const fileMeta of registry.files) {
    const rawFile=rawFiles.get(fileMeta.fileName);
    if(!rawFile||seenFiles.has(fileMeta.fileName)) throw new Error("Falta o se repite el archivo regional "+fileMeta.fileName+".");
    seenFiles.add(fileMeta.fileName);
    verifyFileMetadata(rawFile,{byteLength:fileMeta.byteLength,sha256:fileMeta.sha256},"regional "+fileMeta.fileName);
    const lines=splitJsonl(rawFile.text,"regional "+fileMeta.fileName);
    if(lines.length!==fileMeta.sampleCount) throw new Error("sampleCount no coincide para "+fileMeta.fileName+".");
    const actualLanguages=new Set();
    for(let index=0;index<lines.length;index+=1) {
      const raw=parseJson(lines[index],"regional "+fileMeta.fileName+" línea "+(index+1));
      const meta=metadata.get(raw?.variantTag);
      if(!meta) throw new Error("Variante regional no registrada en "+fileMeta.fileName+": "+String(raw?.variantTag)+".");
      const baseLanguage=meta.baseLanguage;
      if(!fileMeta.languageCodes.includes(baseLanguage)) throw new Error("Idioma fuera del lote indicado en "+fileMeta.fileName+".");
      actualLanguages.add(baseLanguage);
      const baseMetadata=baseLanguageMetadata[baseLanguage];
      const sample=validateSample(raw,index+1,"regional "+fileMeta.fileName,{
        baseLanguage,
        variantTag:meta.variantTag,
        observedScripts:baseMetadata.observedScripts,
        direction:baseMetadata.direction
      });
      rows.push(sample);
    }
    if(actualLanguages.size!==fileMeta.languageCodes.length||
       fileMeta.languageCodes.some(code=>!actualLanguages.has(code))) {
      throw new Error("languageCodes no coincide con las muestras de "+fileMeta.fileName+".");
    }
  }
  if(seenFiles.size!==2||rows.length!==372) throw new Error("La colección regional no cubrió ambos archivos y 372 filas.");
  for(const meta of registry.variants) {
    const variantRows=rows.filter(row=>row.variantTag===meta.variantTag);
    if(variantRows.length!==6||meta.sampleCount!==6||
       variantRows.some(row=>row.baseLanguage!==meta.baseLanguage)) {
      throw new Error("Cobertura regional incorrecta para "+meta.variantTag+".");
    }
  }
  return rows;
}

function verifyTraditionalChineseCollection(registry,rawFile) {
  assertPlainObject(registry,"traditional Chinese registry");
  if(registry.schemaVersion!=="1.0.0"||
     registry.registryId!=="own-traditional-chinese-punctuation-v0.1.0"||
     registry.status!=="unregistered-draft"||
     registry.candidateFamily!=="punctuation-typography"||
     registry.baseLanguage!=="zh"||
     registry.sourcePolicy!==EXPECTED_SOURCE_POLICY||
     registry.authorship!==EXPECTED_AUTHORSHIP||
     registry.reviewStatus!==EXPECTED_REVIEW||
     registry.rightsReviewStatus!==EXPECTED_RIGHTS_REVIEW||
     registry.writingSystem!=="Hant"||
     registry.direction!=="ltr"||
     registry.variantCount!==5||registry.samplesPerVariant!==6||
     registry.totalSamples!==30||registry.packageIntegration!==false||
     registry.regionalOrEditorialDifferenceClaimed!==false||
     registry.empiricalStatus!=="not-empirical-corpus"||
     registry.dataFile!=="samples.jsonl") {
    throw new Error("El registro Hant no conserva sus cinco variantes independientes.");
  }
  verifyFileMetadata(rawFile,{byteLength:registry.dataFileByteLength,sha256:registry.dataFileSha256},"puntuación Hant");
  const lines=splitJsonl(rawFile.text,"puntuación Hant");
  if(lines.length!==30||!Array.isArray(registry.variants)||registry.variants.length!==5) {
    throw new Error("La colección Hant debe contener 5 variantes y 30 muestras.");
  }
  const metadata=new Map(registry.variants.map(item=>[item.variantTag,item]));
  if(metadata.size!==5) throw new Error("El registro Hant contiene variantes duplicadas.");
  const rows=[];
  for(let index=0;index<lines.length;index+=1) {
    const raw=parseJson(lines[index],"puntuación Hant línea "+(index+1));
    const item=metadata.get(raw?.variantTag);
    if(!item) throw new Error("Variante Hant desconocida: "+String(raw?.variantTag)+".");
    const sample=validateSample(raw,index+1,"puntuación Hant",{
      baseLanguage:"zh",variantTag:item.variantTag,
      observedScripts:registry.observedScripts,direction:registry.direction
    });
    rows.push(sample);
  }
  for(const item of registry.variants) {
    if(rows.filter(row=>row.variantTag===item.variantTag).length!==6||item.sampleCount!==6||
       !Array.isArray(item.sampleTypes)||JSON.stringify(item.sampleTypes)!==JSON.stringify(SAMPLE_TYPES)) {
      throw new Error("La cobertura Hant no conserva seis tipos para "+item.variantTag+".");
    }
  }
  return rows;
}

function getTargetVariantTags(areaRegistry,manifests) {
  if(!areaRegistry||areaRegistry.schemaVersion!=="1.0.0"||
     areaRegistry.registryId!=="OWN-LANGUAGE-PACKS-30"||
     areaRegistry.requiredLanguageCount!==30||
     !Array.isArray(areaRegistry.packages)||areaRegistry.packages.length!==30) {
    throw new Error("El registro maestro de Área 1 no contiene exactamente 30 paquetes.");
  }
  const tags=[];
  const codes=new Set();
  for(const packageEntry of areaRegistry.packages) {
    const code=packageEntry?.baseLanguage;
    if(!LANGUAGE_CODES.includes(code)||codes.has(code)) throw new Error("El registro maestro repite o invalida un idioma.");
    codes.add(code);
    const manifest=manifests.get(code);
    if(!manifest||manifest.baseLanguage!==code||!Array.isArray(manifest.targetVariantTags)||
       manifest.targetVariantTags.length===0||manifest.targetVariantTags.some(tag=>
         typeof tag!=="string"||languageBaseForTag(tag)!==code)) {
      throw new Error("El manifiesto vigente de "+code+" no declara tags objetivo válidos.");
    }
    tags.push(...manifest.targetVariantTags);
  }
  if(codes.size!==30||new Set(tags.map(tag=>tag.toLowerCase())).size!==97) {
    throw new Error("Los manifiestos actuales no describen exactamente 30 idiomas/97 tags únicos.");
  }
  return tags;
}

export async function runOwnPunctuationDraftAudit({
  area1Root=DEFAULT_AREA1_ROOT
}={}) {
  const areaRoot=await realpath(resolve(area1Root));
  const packRoot="data/own-language-packs";
  const registryFile=await readRegularFile(areaRoot,packRoot+"/registry.json","registro maestro de Área 1",MAX_REGISTRY_BYTES);
  const areaRegistry=parseJson(registryFile.text,"registro maestro de Área 1");
  const manifests=new Map();
  for(const entry of areaRegistry.packages??[]) {
    const file=await readRegularFile(areaRoot,packRoot+"/"+entry.manifestPath,
      "manifiesto "+String(entry.baseLanguage),MAX_REGISTRY_BYTES);
    manifests.set(entry.baseLanguage,parseJson(file.text,"manifiesto "+entry.baseLanguage));
  }
  const targetVariantTags=getTargetVariantTags(areaRegistry,manifests);
  const draftsRoot=packRoot+"/drafts/";
  const baseRegistryFile=await readRegularFile(areaRoot,draftsRoot+"punctuation-typography-v0.1.0/registry.json",
    "registro de puntuación base",MAX_REGISTRY_BYTES);
  const baseDataFile=await readRegularFile(areaRoot,draftsRoot+"punctuation-typography-v0.1.0/samples.jsonl",
    "muestras de puntuación base",MAX_JSONL_BYTES);
  const regionalRegistryFile=await readRegularFile(areaRoot,draftsRoot+"punctuation-regional-variants-67-v0.1.0/registry.json",
    "registro de puntuación regional",MAX_REGISTRY_BYTES);
  const regionalRegistry=parseJson(regionalRegistryFile.text,"registro de puntuación regional");
  const regionalFiles=new Map();
  for(const metadata of regionalRegistry.files??[]) {
    const file=await readRegularFile(areaRoot,draftsRoot+"punctuation-regional-variants-67-v0.1.0/"+metadata.fileName,
      "muestras regionales "+metadata.fileName,MAX_JSONL_BYTES);
    regionalFiles.set(metadata.fileName,file);
  }
  const traditionalRegistryFile=await readRegularFile(areaRoot,draftsRoot+"punctuation-traditional-chinese-v0.1.0/registry.json",
    "registro de puntuación tradicional",MAX_REGISTRY_BYTES);
  const traditionalDataFile=await readRegularFile(areaRoot,draftsRoot+"punctuation-traditional-chinese-v0.1.0/samples.jsonl",
    "muestras de puntuación tradicional",MAX_JSONL_BYTES);

  const baseRegistry=parseJson(baseRegistryFile.text,"registro de puntuación base");
  const traditionalRegistry=parseJson(traditionalRegistryFile.text,"registro de puntuación tradicional");
  const baseLanguageMetadata=Object.fromEntries(baseRegistry.languages.map(item=>[item.languageTag,item]));
  const baseRows=await verifyBaseCollection(baseRegistry,baseDataFile,LANGUAGE_CODES,areaRoot,manifests);
  const regionalRows=verifyRegionalCollection(regionalRegistry,regionalFiles,baseLanguageMetadata);
  const traditionalRows=verifyTraditionalChineseCollection(traditionalRegistry,traditionalDataFile);
  const allRows=[...baseRows,...regionalRows,...traditionalRows];
  const uniqueSampleIds=new Set(allRows.map(row=>row.sampleId));
  if(uniqueSampleIds.size!==582||allRows.length!==582) throw new Error("Los tres lotes deben producir 582 sampleId únicos.");
  const seenVariants=new Set(allRows.map(row=>row.variantTag.toLowerCase()));
  const expectedVariants=new Set(targetVariantTags.map(tag=>tag.toLowerCase()));
  if(seenVariants.size!==97||[...expectedVariants].some(tag=>!seenVariants.has(tag))||
     [...seenVariants].some(tag=>!expectedVariants.has(tag))) {
    throw new Error("Los borradores de puntuación no cubren exactamente los 97 tags de los manifiestos.");
  }
  const baseVariants=new Set(baseRows.map(row=>row.variantTag));
  const regionalVariants=new Set(regionalRows.map(row=>row.variantTag));
  const traditionalVariants=new Set(traditionalRows.map(row=>row.variantTag));
  if(baseVariants.size!==30||regionalVariants.size!==62||traditionalVariants.size!==5||
     [...baseVariants].some(tag=>regionalVariants.has(tag)||traditionalVariants.has(tag))||
     [...traditionalVariants].some(tag=>regionalVariants.has(tag))) {
    throw new Error("Las colecciones base, regional y Hant se solapan o tienen conteos incorrectos.");
  }

  const projectId="own-punctuation-draft-audit";
  const summary=summarizeSamples(allRows,projectId);
  if(summary.variantCount!==97||summary.sampleCount!==582||
     SAMPLE_TYPES.some(type=>summary.bySampleType[type].sampleCount!==97)) {
    throw new Error("La extracción tipográfica no cubrió seis tipos en cada uno de los 97 tags.");
  }

  const collections=[
    {
      collectionId:"punctuation-typography-v0.1.0",
      status:"staged-pending-review",
      languageCount:30,
      variantCount:baseVariants.size,
      sampleCount:baseRows.length,
      sourceFiles:[{
        path:draftsRoot+"punctuation-typography-v0.1.0/samples.jsonl",
        byteLength:baseDataFile.byteLength,sha256:baseDataFile.sha256
      }]
    },
    {
      collectionId:"punctuation-regional-variants-67-v0.1.0",
      status:"unregistered-draft",
      languageCount:30,
      variantCount:regionalVariants.size,
      excludedVariantCount:regionalRegistry.excludedVariantCount,
      sampleCount:regionalRows.length,
      sourceFiles:[...regionalFiles.values()].map(file=>({
        path:draftsRoot+"punctuation-regional-variants-67-v0.1.0/"+file.relativePath.split("/").at(-1),
        byteLength:file.byteLength,sha256:file.sha256
      }))
    },
    {
      collectionId:"punctuation-traditional-chinese-v0.1.0",
      status:"unregistered-draft",
      languageCount:1,
      variantCount:traditionalVariants.size,
      sampleCount:traditionalRows.length,
      sourceFiles:[{
        path:draftsRoot+"punctuation-traditional-chinese-v0.1.0/samples.jsonl",
        byteLength:traditionalDataFile.byteLength,sha256:traditionalDataFile.sha256
      }]
    }
  ];
  const publicSummary=Object.freeze({
    audit:"narrative-intelligence/own-punctuation-draft-audit",
    version:"0.1.0",
    status:"draft-integrity-and-extraction-complete",
    baseLanguageCount:30,
    targetVariantCount:97,
    sampleCount:582,
    sampleTypes:SAMPLE_TYPES,
    collectionCount:collections.length,
    collections:Object.freeze(collections.map(item=>Object.freeze({
      ...item,
      sourceFiles:Object.freeze(item.sourceFiles.map(file=>Object.freeze(file)))
    }))),
    punctuationCandidateCount:summary.punctuationCandidateCount,
    observedCodePointCount:summary.observedCodePointCount,
    uniquePunctuationCodePointCount:Object.keys(summary.countsByCodePoint).length,
    countsByRole:summary.countsByRole,
    countsByCodePoint:summary.countsByCodePoint,
    bySampleType:summary.bySampleType,
    languages:summary.languages,
    variants:summary.variants,
    authorshipClass:EXPECTED_AUTHORSHIP,
    humanAuthored:false,
    sourcePolicy:EXPECTED_SOURCE_POLICY,
    humanReviewStatus:EXPECTED_REVIEW,
    rightsReviewStatus:EXPECTED_RIGHTS_REVIEW,
    empiricalStatus:"non-empirical",
    productIntakeEligible:false,
    packageIntegration:true,
    runtimeIntegration:false,
    registeredBaseResourceCount:30,
    registeredBaseSampleCount:180,
    approvedBaseSampleCount:0,
    gateEffect:"none",
    officialGData30:"unchanged",
    officialGExtract30:"unchanged",
    interpretation:"BLOCKED",
    warnings:Object.freeze([
      "Las 582 muestras fueron compuestas con asistencia de IA como material original de QA; no son escritura humana observada ni corpus empírico.",
      "Las 62 variantes regionales reutilizan el texto base del idioma y declaran no afirmar diferencias léxicas/editoriales; no son validación dialectal.",
      "Las cinco variantes Hant tienen muestras propias separadas y no reutilizan el lote Hans/simplificado.",
      "La colección base está registrada en 30 paquetes como recurso candidato pending; las colecciones regional y Hant permanecen fuera de los manifiestos. La revisión nativa y la confirmación formal de derechos siguen pendientes.",
      "El observador usa una tabla tipográfica interna explícita y parcial; no implementa una clasificación Unicode completa ni certifica reglas normativas.",
      "La auditoría verifica integridad y señales de signos; no interpreta la corrección, naturalidad ni significado de las muestras.",
      "El registro en paquetes es solo custodia de candidatos; no convierte los ejemplos en corpus, norma editorial ni recurso de runtime. No copiar a literary-corpus/dialogue-corpus/gold-evaluation ni al intake productivo."
    ]),
    omissions:Object.freeze([
      "Revisión nativa independiente pendiente para los 97 tags.",
      "Confirmación formal de derechos/titularidad pendiente para las tres colecciones.",
      "La cobertura empírica de corpus literario/dialogal humano permanece en cero."
    ])
  });
  if(JSON.stringify(publicSummary).includes('"text":')||
     JSON.stringify(publicSummary).includes('"noteEs":')) {
    throw new Error("El informe no debe filtrar el texto ni las notas de las muestras.");
  }
  return publicSummary;
}

function parseArguments(argv) {
  const result={area1Root:DEFAULT_AREA1_ROOT,output:null,help:false};
  for(let index=0;index<argv.length;index+=1) {
    const token=argv[index];
    if(token==="--help"||token==="-h") { result.help=true; continue; }
    if(token!=="--area1-root"&&token!=="--output") throw new Error("Argumento no reconocido: "+token);
    const value=argv[index+1];
    if(typeof value!=="string"||value.length===0||value.startsWith("--")) throw new Error("Falta el valor de "+token+".");
    index+=1;
    if(token==="--area1-root") result.area1Root=resolve(value);
    if(token==="--output") result.output=resolve(value);
  }
  return result;
}

function printHelp() {
  return [
    "Auditoría de muestras propias de puntuación/tipografía (30 idiomas / 97 variantes).",
    "",
    "Uso:",
    "  npm --prefix 2 run audit:own-punctuation-drafts",
    "  npm --prefix 2 run audit:own-punctuation-drafts -- --area1-root ../1 --output ../private/punctuation-report.json",
    "",
    "Verifica tres colecciones locales de borradores: 180 muestras base, 372 regionales y 30 Hant.",
    "Comprueba UTF-8, byteLength, SHA-256, JSONL, code points, seis tipos por variante y los 97 tags.",
    "Ejecuta el observador propio de Área 2 y publica solo métricas; nunca copia texto ni registra recursos.",
    "Todos los borradores permanecen AI-assisted, no empíricos, sin revisión nativa ni derechos confirmados.",
    "No se incorporan a manifests, no elevan G-DATA-30/G-EXTRACT-30 y no desbloquean interpretación."
  ].join("\n");
}

export async function main(argv=process.argv.slice(2)) {
  const args=parseArguments(argv);
  if(args.help) { process.stdout.write(printHelp()+"\n"); return 0; }
  const report=await runOwnPunctuationDraftAudit({area1Root:args.area1Root});
  const json=JSON.stringify(report,null,2)+"\n";
  if(args.output) {
    await mkdir(dirname(args.output),{recursive:true});
    await writeFile(args.output,json,{encoding:"utf8",mode:0o600});
    process.stdout.write(JSON.stringify({
      status:report.status,
      baseLanguageCount:report.baseLanguageCount,
      targetVariantCount:report.targetVariantCount,
      sampleCount:report.sampleCount,
      punctuationCandidateCount:report.punctuationCandidateCount,
      productIntakeEligible:report.productIntakeEligible,
      output:args.output
    })+"\n");
  } else process.stdout.write(json);
  return 0;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
