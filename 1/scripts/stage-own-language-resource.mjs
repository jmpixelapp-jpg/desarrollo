#!/usr/bin/env node
/**
 * LNG-011B.3 — entrada y verificación de corpus propios por documento.
 * Preserva bytes, calcula SHA-256 y actualiza el manifiesto solo tras validar
 * el contrato. No descarga corpus ni certifica derechos o calidad humana.
 */
import { createReadStream } from "node:fs";
import { lstat, mkdir, open, readFile, realpath, rename, rm, unlink } from "node:fs/promises";
import { basename, extname, isAbsolute, relative, resolve, sep } from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES,
  MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES,
  MAX_LANGUAGE_DATA_PACKAGE_TOTAL_BYTES,
  validateLanguageDataPackageManifest
} from "../dist/language-data-package.js";
import { Sha256 } from "../dist/sha256.js";
import {
  MAX_LANGUAGE_CORPUS_JSONL_TEXT_UNITS,
  validateLanguageCorpusJsonl
} from "../dist/language-corpus-jsonl.js";
import {MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS,validateLanguageLexiconJsonl,validateLanguageLexiconCollection} from "../dist/language-lexicon-jsonl.js";
import {MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS,validateLanguageOrthographyJsonl,validateLanguageOrthographyCollection} from "../dist/language-orthography-jsonl.js";
import {MAX_PUNCTUATION_JSONL_TEXT_UNITS,validateLanguagePunctuationJsonl,validateLanguagePunctuationCollection} from "../dist/language-punctuation-jsonl.js";

const DEFAULT_AREA_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const LANGUAGE_COUNT = 30;
const FORMATS = new Set(["txt","markdown","jsonl","csv","tsv","conllu","xml","yaml","pdf","epub","docx","image-set","other"]);
const CORPUS_FAMILIES = new Set(["literary-corpus","dialogue-corpus","gold-evaluation"]);
const RESOURCE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u;

function fail(message) { throw new Error(message); }
function withinOrEqual(root, candidate) {
  const rel=relative(root,candidate);
  return rel==="" || (rel!==".." && !rel.startsWith(".."+sep) && !isAbsolute(rel));
}
function requiredString(value,name) {
  if(typeof value!=="string" || value.length===0 || value.trim()!==value) fail("Falta un valor válido para "+name+".");
  return value;
}
function stringList(value,name) {
  if(!Array.isArray(value) || value.length===0 ||
    !value.every(x=>typeof x==="string" && x.length>0 && x.trim()===x) ||
    new Set(value).size!==value.length) fail(name+" debe ser una lista no vacía de cadenas únicas.");
  return [...value];
}
async function ensureSafeDirectory(areaRoot,segments) {
  const root=await realpath(resolve(areaRoot));
  let cursor=root;
  for(const segment of segments) {
    if(typeof segment!=="string" || !segment || segment==="." || segment===".." ||
      segment.includes("/") || segment.includes("\\")) fail("Componente de ruta no permitido.");
    cursor=resolve(cursor,segment);
    if(!withinOrEqual(root,cursor)) fail("La ruta sale del área 1.");
    let info;
    try { info=await lstat(cursor,{bigint:true}); }
    catch(error) {
      if(error?.code!=="ENOENT") throw error;
      await mkdir(cursor,{mode:0o700});
      info=await lstat(cursor,{bigint:true});
    }
    if(info.isSymbolicLink() || !info.isDirectory()) fail("Se rechazó un directorio no regular o simbólico: "+cursor);
    if(await realpath(cursor)!==cursor) fail("La ruta contiene un enlace simbólico: "+cursor);
  }
  return {root,path:cursor};
}
async function requireRegularFile(path,label) {
  const info=await lstat(path,{bigint:true});
  if(info.isSymbolicLink() || !info.isFile()) fail(label+" debe ser un archivo regular, no un enlace simbólico.");
  if(await realpath(path)!==resolve(path)) fail(label+" resuelve fuera de su ruta declarada.");
  return info;
}
async function writeAll(handle,bytes) {
  let offset=0;
  while(offset<bytes.byteLength) {
    const result=await handle.write(bytes,offset,bytes.byteLength-offset,null);
    if(result.bytesWritten<=0) fail("No se pudo completar la escritura temporal.");
    offset+=result.bytesWritten;
  }
}
async function writeExclusiveFile(path,bytes) {
  const handle=await open(path,"wx",0o600);
  try { await writeAll(handle,bytes); await handle.sync(); }
  finally { await handle.close(); }
}
function bumpPatch(version) {
  const m=/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:[-+][0-9A-Za-z.-]+)?$/u.exec(version);
  if(!m) fail("La versión actual del paquete no es SemVer válida.");
  const patch=Number(m[3]);
  if(!Number.isSafeInteger(patch) || patch>=Number.MAX_SAFE_INTEGER) fail("La versión del paquete excede el límite seguro.");
  return m[1]+"."+m[2]+"."+String(patch+1);
}
function sameSourceSnapshot(a,b) {
  return a.dev===b.dev && a.ino===b.ino && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
}

/** areaRoot solo se expone para pruebas; el CLI siempre usa la carpeta 1/. */
export async function stageOwnLanguageResource(input) {
  if(input===null || typeof input!=="object") fail("La entrada debe ser un objeto.");
  const language=requiredString(input.language,"--language");
  const resourceId=requiredString(input.resourceId,"--resource-id");
  if(!RESOURCE_ID.test(resourceId)) fail("resourceId contiene caracteres no permitidos.");
  const family=requiredString(input.family,"--family");
  if(!LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.includes(family)) fail("Familia de recurso no admitida: "+family);
  const inputPath=resolve(requiredString(input.inputPath,"--input"));
  const format=requiredString(input.format,"--format");
  if(!FORMATS.has(format)) fail("Formato no admitido: "+format);
  const isCorpusFamily=CORPUS_FAMILIES.has(family);
  let languageTag;
  let variantTags;
  let observedScripts;
  let direction;
  if(isCorpusFamily) {
    if(format!=="jsonl") fail("Los corpus y gold deben recibirse como JSONL con inventario documento por documento.");
    if(input.languageTag!==undefined && input.languageTag!==language) {
      fail("Para JSONL, la identidad base del recurso debe coincidir con --language; cada variante se deriva de los registros.");
    }
    if(input.variantTags===undefined) {
      fail("Los corpus JSONL requieren --variant-tags explícito para permitir recepción incremental por variante.");
    }
    variantTags=stringList(input.variantTags,"--variant-tags");
    if(input.observedScripts!==undefined) observedScripts=stringList(input.observedScripts,"--observed-scripts");
    if(input.direction!==undefined) direction=requiredString(input.direction,"--direction");
    languageTag=language;
  } else {
    languageTag=requiredString(input.languageTag,"--language-tag");
    variantTags=stringList(input.variantTags,"--variant-tags");
    observedScripts=stringList(input.observedScripts,"--observed-scripts");
    direction=requiredString(input.direction,"--direction");
  }
  const origin=requiredString(input.origin,"--origin");
  if(origin!=="project-authored" && origin!=="project-commissioned") fail("El origen debe ser project-authored o project-commissioned.");
  const rightsGrantReference=requiredString(input.rightsGrantReference,"--rights-grant-reference");
  const creatorReference=requiredString(input.creatorReference,"--creator-reference");
  const sourceReference=requiredString(input.sourceReference,"--source-reference");
  const createdAt=requiredString(input.createdAt,"--created-at");
  const privacyStatus=requiredString(input.privacyStatus,"--privacy-status");
  if(privacyStatus!=="non-personal" && privacyStatus!=="deidentified") fail("--privacy-status debe ser non-personal o deidentified.");

  const reviewStatus=input.reviewStatus??"pending";
  if(reviewStatus!=="pending" && reviewStatus!=="approved") fail("Solo se admiten revisiones pending o approved; no incorporar recursos rechazados.");
  const reviewerReferences=input.reviewerReferences===undefined?[]:[...input.reviewerReferences];
  if(!reviewerReferences.every(x=>typeof x==="string")) fail("--reviewers contiene una referencia inválida.");
  if(reviewStatus==="approved" && (reviewerReferences.length<2 || !input.reviewedAt || !input.reviewEvidenceReference)) {
    fail("Una revisión approved requiere dos revisores, fecha y evidencia explícita.");
  }
  const review={
    status:reviewStatus,
    reviewerReferences,
    evidenceReference:input.reviewEvidenceReference??("pending:await-human-review:"+resourceId),
    ...(input.reviewedAt===undefined?{}:{reviewedAt:input.reviewedAt}),
    ...(input.adjudicationReference===undefined?{}:{adjudicationReference:input.adjudicationReference})
  };
  let corpusStats;
  let lexiconResult;

  const areaRoot=resolve(input.areaRoot??DEFAULT_AREA_ROOT);
  const {path:dataRoot}=await ensureSafeDirectory(areaRoot,["data","own-language-packs"]);
  const registryPath=resolve(dataRoot,"registry.json");
  await requireRegularFile(registryPath,"registry.json");
  let registry;
  try { registry=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readFile(registryPath))); }
  catch { fail("registry.json no es JSON UTF-8 válido."); }
  if(registry?.schemaVersion!=="1.0.0" || registry?.registryId!=="OWN-LANGUAGE-PACKS-30" ||
    registry?.requiredLanguageCount!==LANGUAGE_COUNT || !Array.isArray(registry?.packages) ||
    registry.packages.length!==LANGUAGE_COUNT) fail("El registro maestro debe declarar exactamente 30 paquetes.");
  const codes=registry.packages.map(x=>x?.baseLanguage);
  if(codes.some(x=>typeof x!=="string") || new Set(codes).size!==LANGUAGE_COUNT) fail("El registro maestro contiene idiomas inválidos o duplicados.");
  const entry=registry.packages.find(x=>x.baseLanguage===language);
  if(!entry || entry.manifestPath!=="packages/"+language+"/manifest.json") fail("El idioma no está registrado o su ruta no es la canónica.");

  const {path:packageRoot}=await ensureSafeDirectory(areaRoot,["data","own-language-packs","packages",language]);
  const manifestPath=resolve(packageRoot,"manifest.json");
  await requireRegularFile(manifestPath,"manifest.json");
  const lockPath=resolve(packageRoot,"manifest.json.lock");
  let lock;
  try { lock=await open(lockPath,"wx",0o600); }
  catch(error) {
    if(error?.code==="EEXIST") fail("El paquete está bloqueado por otra operación local; no se modificó.");
    throw error;
  }
  const token=randomBytes(10).toString("hex");
  let tempAsset;
  let tempManifest;
  try {
    await lock.writeFile(JSON.stringify({operation:"stage-own-language-resource",resourceId,processId:process.pid,createdAt:new Date().toISOString()}));
    const manifestBytes=await readFile(manifestPath);
    let manifest;
    try { manifest=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(manifestBytes)); }
    catch { fail("El manifiesto del idioma no es JSON UTF-8 válido."); }
    const current=validateLanguageDataPackageManifest(manifest);
    if(current.status!=="valid") fail("El manifiesto actual no pasa validación: "+current.error.code+" — "+current.error.message);
    if(manifest.baseLanguage!==language) fail("El idioma del manifiesto no coincide con el registro.");
    if(isCorpusFamily && variantTags.some(tag=>!manifest.targetVariantTags.includes(tag))) {
      fail("--variant-tags contiene etiquetas que no pertenecen al alcance objetivo del manifiesto.");
    }
    if(manifest.resources.some(x=>x.resourceId===resourceId)) fail("resourceId ya existe en el paquete: "+resourceId);
    const existingLexiconGroups=[];
    const existingOrthographyGroups=[];
    const existingPunctuationGroups=[];
    for(const existing of manifest.resources.filter(x=>x.family==="lexicon")){
      if(existing.format!=="jsonl")fail("Recurso lexicon existente no es JSONL.");
      const path=resolve(packageRoot,existing.relativePath);if(!withinOrEqual(packageRoot,path))fail("Ruta lexicon fuera del paquete.");
      await requireRegularFile(path,"recurso lexicon");const bytes=await readFile(path);
      if(bytes.byteLength!==existing.byteLength)fail("byteLength incorrecto en recurso lexicon.");
      const hash=new Sha256();hash.update(bytes);if(hash.digestHex()!==existing.sha256)fail("SHA-256 incorrecto en recurso lexicon.");
      let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("Recurso lexicon existente no es UTF-8.");}
      const result=validateLanguageLexiconJsonl({text,baseLanguage:language,targetVariantTags:existing.variantTags});
      if(result.status!=="valid")fail("Recurso lexicon existente inválido: "+result.error.code);
      if(existing.review.status==="approved"&&result.reviewStatus!=="approved")fail("Manifiesto aprueba filas lexicon pendientes.");
      existingLexiconGroups.push({resourceId:existing.resourceId,entries:result.entries});
    }
    const existingCollection=validateLanguageLexiconCollection(existingLexiconGroups);
    if(existingCollection.status!=="valid")fail("Colección lexicon existente duplicada.");
    for(const existing of manifest.resources.filter(x=>x.family==="orthography-unicode"&&x.format==="jsonl")){
      const path=resolve(packageRoot,existing.relativePath);if(!withinOrEqual(packageRoot,path))fail("Ruta orthography-unicode fuera del paquete.");
      await requireRegularFile(path,"recurso orthography-unicode");const bytes=await readFile(path);
      if(bytes.byteLength!==existing.byteLength)fail("byteLength incorrecto en recurso orthography-unicode.");
      const hash=new Sha256();hash.update(bytes);if(hash.digestHex()!==existing.sha256)fail("SHA-256 incorrecto en recurso orthography-unicode.");
      let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("Recurso orthography-unicode no es UTF-8.");}
      const result=validateLanguageOrthographyJsonl({text,baseLanguage:language,targetVariantTags:existing.variantTags});
      if(result.status!=="valid")fail("Recurso orthography-unicode inválido: "+result.error.code);
      if(existing.review.status==="approved"&&result.reviewStatus!=="approved")fail("Manifiesto aprueba muestras orthography-unicode pendientes.");
      existingOrthographyGroups.push({resourceId:existing.resourceId,samples:result.samples});
    }
    const existingOrthographyCollection=validateLanguageOrthographyCollection(existingOrthographyGroups);
    if(existingOrthographyCollection.status!=="valid")fail("Colección orthography-unicode existente duplicada.");
    for(const existing of manifest.resources.filter(x=>x.family==="punctuation-typography"&&x.format==="jsonl")){
      const path=resolve(packageRoot,existing.relativePath);if(!withinOrEqual(packageRoot,path))fail("Ruta punctuation-typography fuera del paquete.");
      await requireRegularFile(path,"recurso punctuation-typography");const bytes=await readFile(path);
      if(bytes.byteLength!==existing.byteLength)fail("byteLength incorrecto en recurso punctuation-typography.");
      const hash=new Sha256();hash.update(bytes);if(hash.digestHex()!==existing.sha256)fail("SHA-256 incorrecto en recurso punctuation-typography.");
      let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("Recurso punctuation-typography no es UTF-8.");}
      const result=validateLanguagePunctuationJsonl({text,baseLanguage:language,targetVariantTags:existing.variantTags});
      if(result.status!=="valid")fail("Recurso punctuation-typography inválido: "+result.error.code);
      if(existing.review.status==="approved"&&(result.reviewStatus!=="approved"||result.rightsReviewStatus!=="approved"))fail("Manifiesto aprueba punctuation-typography sin aprobación lingüística y de derechos por fila.");
      existingPunctuationGroups.push({resourceId:existing.resourceId,samples:result.samples});
    }
    const existingPunctuationCollection=validateLanguagePunctuationCollection(existingPunctuationGroups);
    if(existingPunctuationCollection.status!=="valid")fail("Colección punctuation-typography existente duplicada.");
    const sourceBefore=await requireRegularFile(inputPath,"archivo de entrada");
    if(sourceBefore.size<=0n || sourceBefore.size>BigInt(MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES)) fail("El archivo está vacío o supera el límite máximo por recurso.");
    if(isCorpusFamily) {
      if(sourceBefore.size>BigInt(MAX_LANGUAGE_CORPUS_JSONL_TEXT_UNITS*4)) fail("El JSONL supera el límite de bytes de validación.");
      let corpusText;
      try { corpusText=new TextDecoder("utf-8",{fatal:true}).decode(await readFile(inputPath)); }
      catch { fail("El corpus JSONL no es UTF-8 válido."); }
      const corpus=validateLanguageCorpusJsonl({
        text:corpusText,
        baseLanguage:language,
        targetVariantTags:variantTags,
        family
      });
      if(corpus.status!=="valid") {
        fail("El inventario JSONL no supera la validación: "+corpus.error.code+
          (corpus.error.variantTag ? " ["+corpus.error.variantTag+"]" : "")+
          (corpus.error.lineNumber ? " línea "+corpus.error.lineNumber : "")+
          " — "+corpus.error.message);
      }
      const actualVariants=[...corpus.variantTags];
      if(actualVariants.length===0) fail("El corpus no cubre ninguna variante objetivo.");
      languageTag=actualVariants[0];
      const actualScripts=[...corpus.observedScripts];
      if(variantTags!==undefined &&
          (variantTags.length!==actualVariants.length || actualVariants.some(tag=>!variantTags.includes(tag)))) {
        fail("variantTags declaradas no coinciden con las variantes realmente presentes en el JSONL.");
      }
      if(observedScripts!==undefined &&
          (observedScripts.length!==actualScripts.length || actualScripts.some(script=>!observedScripts.includes(script)))) {
        fail("observedScripts declarados no coinciden con los scripts realmente presentes en el JSONL.");
      }
      if(direction!==undefined && direction!==corpus.direction) {
        fail("direction declarada no coincide con la dirección agregada de los documentos JSONL.");
      }
      variantTags=actualVariants;
      observedScripts=actualScripts;
      direction=corpus.direction;
      corpusStats={
        documentCount:corpus.documentCount,
        independentSourceCount:corpus.independentSourceCount,
        genreCount:corpus.genreCount,
        testDocumentCount:corpus.testDocumentCount
      };
      if(input.corpusStats!==undefined &&
          ["documentCount","independentSourceCount","genreCount","testDocumentCount"].some(
            key=>input.corpusStats?.[key]!==corpusStats[key]
          )) {
        fail("Los contadores manuales no coinciden con el inventario JSONL; los contadores se calculan desde los documentos.");
      }
    } else if(family==="lexicon"){
      if(format!=="jsonl")fail("La familia lexicon solo admite JSONL.");
      if(!manifest.targetVariantTags.includes(languageTag)||!variantTags.includes(languageTag)||variantTags.some(x=>!manifest.targetVariantTags.includes(x)))fail("La variante lexicon no pertenece al alcance objetivo del paquete.");
      if(sourceBefore.size>BigInt(MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS*4))fail("Léxico JSONL supera límite de bytes.");
      let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(await readFile(inputPath));}catch{fail("Léxico JSONL no es UTF-8.");}
      lexiconResult=validateLanguageLexiconJsonl({text,baseLanguage:language,targetVariantTags:variantTags});
      if(lexiconResult.status!=="valid")fail("JSONL lexicon inválido: "+lexiconResult.error.code+(lexiconResult.error.lineNumber?" línea "+lexiconResult.error.lineNumber:""));
      if(reviewStatus==="approved"&&lexiconResult.reviewStatus!=="approved")fail("No se aprueba recurso con filas léxicas pendientes.");
      const collection=validateLanguageLexiconCollection([...existingLexiconGroups,{resourceId,entries:lexiconResult.entries}]);
      if(collection.status!=="valid")fail("El lote duplica IDs o conceptos léxicos del paquete.");
    } else if(family==="orthography-unicode"&&format==="jsonl"){
      if(!manifest.targetVariantTags.includes(languageTag)||!variantTags.includes(languageTag)||variantTags.some(x=>!manifest.targetVariantTags.includes(x)))fail("La variante orthography-unicode no pertenece al alcance objetivo.");
      if(sourceBefore.size>BigInt(MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS*4))fail("Orthography JSONL supera límite de bytes.");
      let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(await readFile(inputPath));}catch{fail("Orthography JSONL no es UTF-8.");}
      const result=validateLanguageOrthographyJsonl({text,baseLanguage:language,targetVariantTags:variantTags});
      if(result.status!=="valid")fail("JSONL orthography-unicode inválido: "+result.error.code+(result.error.lineNumber?" línea "+result.error.lineNumber:""));
      if(reviewStatus==="approved"&&result.reviewStatus!=="approved")fail("No se aprueba orthography-unicode con muestras pendientes.");
      const collection=validateLanguageOrthographyCollection([...existingOrthographyGroups,{resourceId,samples:result.samples}]);
      if(collection.status!=="valid")fail("El lote duplica IDs o tipos de muestra de orthography-unicode.");
    } else if(family==="punctuation-typography"&&format==="jsonl"){
      if(!manifest.targetVariantTags.includes(languageTag)||!variantTags.includes(languageTag)||variantTags.some(x=>!manifest.targetVariantTags.includes(x)))fail("La variante punctuation-typography no pertenece al alcance objetivo.");
      if(sourceBefore.size>BigInt(MAX_PUNCTUATION_JSONL_TEXT_UNITS*4))fail("Punctuation JSONL supera límite de bytes.");
      let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(await readFile(inputPath));}catch{fail("Punctuation JSONL no es UTF-8.");}
      const result=validateLanguagePunctuationJsonl({text,baseLanguage:language,targetVariantTags:variantTags});
      if(result.status!=="valid")fail("JSONL punctuation-typography inválido: "+result.error.code+(result.error.lineNumber?" línea "+result.error.lineNumber:""));
      if(reviewStatus==="approved"&&(result.reviewStatus!=="approved"||result.rightsReviewStatus!=="approved"))fail("No se aprueba punctuation-typography mientras revisión lingüística o de derechos siga pendiente.");
      const collection=validateLanguagePunctuationCollection([...existingPunctuationGroups,{resourceId,samples:result.samples}]);
      if(collection.status!=="valid")fail("El lote duplica IDs o clases de muestra punctuation-typography.");
    } else {
      if(!manifest.targetVariantTags.includes(languageTag)) fail("languageTag no pertenece a las variantes objetivo del paquete.");
      if(!variantTags.includes(languageTag) || variantTags.some(x=>!manifest.targetVariantTags.includes(x))) {
        fail("variantTags debe incluir languageTag y limitarse a las variantes objetivo.");
      }
    }
    const existingBytes=manifest.resources.reduce((sum,x)=>sum+x.byteLength,0);
    if(!Number.isSafeInteger(existingBytes) || existingBytes+Number(sourceBefore.size)>MAX_LANGUAGE_DATA_PACKAGE_TOTAL_BYTES) {
      fail("El paquete superaría el presupuesto total de bytes.");
    }
    const ext=extname(basename(inputPath)).toLowerCase();
    const knownExtensions={
      txt:".txt",markdown:".md",jsonl:".jsonl",csv:".csv",tsv:".tsv",
      conllu:".conllu",xml:".xml",yaml:".yaml",pdf:".pdf",epub:".epub",docx:".docx",
      "image-set":".imageset"
    };
    const extension=knownExtensions[format] ?? (/^\.[a-z0-9]{1,10}$/u.test(ext)?ext:".dat");
    const relativePath="resources/"+resourceId+extension;
    const {path:resourcesRoot}=await ensureSafeDirectory(areaRoot,["data","own-language-packs","packages",language,"resources"]);
    const finalAsset=resolve(resourcesRoot,resourceId+extension);
    try { await lstat(finalAsset); fail("El destino ya existe; no se sobrescriben recursos."); }
    catch(error) { if(error?.code!=="ENOENT") throw error; }

    tempAsset=resolve(resourcesRoot,"."+resourceId+"."+token+".tmp");
    const output=await open(tempAsset,"wx",0o600);
    const hasher=new Sha256();
    let byteLength=0;
    try {
      for await(const chunk of createReadStream(inputPath,{highWaterMark:64*1024})) {
        if(!(chunk instanceof Uint8Array)) fail("La fuente entregó un bloque inválido.");
        byteLength+=chunk.byteLength;
        if(byteLength>MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES || existingBytes+byteLength>MAX_LANGUAGE_DATA_PACKAGE_TOTAL_BYTES) {
          fail("La entrada excedió los límites durante la lectura.");
        }
        hasher.update(chunk);
        await writeAll(output,chunk);
      }
      await output.sync();
    } finally { await output.close(); }
    const sourceAfter=await lstat(inputPath,{bigint:true});
    if(!sameSourceSnapshot(sourceBefore,sourceAfter) || byteLength!==Number(sourceBefore.size)) {
      fail("El archivo fuente cambió durante la lectura; se descartó la copia.");
    }

    const resource={
      resourceId,family,relativePath,format,byteLength,sha256:hasher.digestHex(),
      languageTag,variantTags,observedScripts,direction,origin,
      rightsHolderReference:"project",rightsGrantReference,creatorReference,sourceReference,
      createdAt,privacyStatus,review,
      ...(CORPUS_FAMILIES.has(family)?{corpusStats}:{})
    };
    const nextManifest={...manifest,packageVersion:bumpPatch(manifest.packageVersion),resources:[...manifest.resources,resource]};
    const validation=validateLanguageDataPackageManifest(nextManifest);
    if(validation.status!=="valid") fail("El recurso no cumple el contrato de datos: "+validation.error.code+" — "+validation.error.message);

    tempManifest=resolve(packageRoot,".manifest."+token+".tmp");
    await writeExclusiveFile(tempManifest,Buffer.from(JSON.stringify(nextManifest,null,2)+"\n","utf8"));
    if(!manifestBytes.equals(await readFile(manifestPath))) fail("El manifiesto cambió durante la operación; se descartó la actualización.");
    await rename(tempAsset,finalAsset);
    try { await rename(tempManifest,manifestPath); }
    catch(error) { await rm(finalAsset,{force:true}); throw error; }

    return Object.freeze({
      status:"staged",baseLanguage:language,packageId:nextManifest.packageId,
      packageVersion:nextManifest.packageVersion,resourceId,family,relativePath,byteLength,
      sha256:resource.sha256,reviewStatus:review.status,
      completenessStatus:validation.completeness.status,
      missingFamilyVariantPairs:validation.completeness.missingFamilyVariantPairs.length,
      gateGData30:"BLOCKED",
      note:"Recurso incorporado sin normalizar; su revisión y la auditoría del paquete siguen pendientes."
    });
  } finally {
    try { await lock.close(); } catch {}
    for(const path of [tempAsset,tempManifest]) if(path) { try { await rm(path,{force:true}); } catch {} }
    try { await unlink(lockPath); } catch(error) { if(error?.code!=="ENOENT") throw error; }
  }
}

function splitArgument(value,name) {
  const parts=value.split(",").map(x=>x.trim());
  if(parts.some(x=>!x) || new Set(parts).size!==parts.length) fail(name+" debe ser una lista separada por comas sin vacíos ni duplicados.");
  return parts;
}
function parseInteger(value,name) {
  if(!/^(0|[1-9][0-9]*)$/u.test(value)) fail(name+" debe ser un entero no negativo.");
  const n=Number(value);
  if(!Number.isSafeInteger(n)) fail(name+" excede el límite seguro.");
  return n;
}
function parseArguments(argv) {
  const values=new Map();
  for(let i=0;i<argv.length;i++) {
    const arg=argv[i];
    if(arg==="--help") return {help:true};
    if(!arg.startsWith("--")) fail("Argumento no reconocido: "+arg);
    const key=arg.slice(2);
    if(values.has(key) || i+1>=argv.length || argv[i+1].startsWith("--")) fail("Argumento repetido o sin valor: "+arg);
    values.set(key,argv[++i]);
  }
  const allowed=new Set(["language","resource-id","family","input","format","language-tag","variant-tags","observed-scripts","direction","origin","rights-grant-reference","creator-reference","source-reference","created-at","privacy-status","review-status","reviewers","review-evidence-reference","reviewed-at","adjudication-reference","document-count","independent-source-count","genre-count","test-document-count"]);
  for(const key of values.keys()) if(!allowed.has(key)) fail("Opción no permitida: --"+key);
  const get=k=>values.get(k);
  const result={
    language:get("language"),resourceId:get("resource-id"),family:get("family"),inputPath:get("input"),
    format:get("format"),languageTag:get("language-tag"),
    variantTags:get("variant-tags")===undefined?undefined:splitArgument(get("variant-tags"),"--variant-tags"),
    observedScripts:get("observed-scripts")===undefined?undefined:splitArgument(get("observed-scripts"),"--observed-scripts"),
    direction:get("direction"),origin:get("origin"),rightsGrantReference:get("rights-grant-reference"),
    creatorReference:get("creator-reference"),sourceReference:get("source-reference"),createdAt:get("created-at"),
    privacyStatus:get("privacy-status"),reviewStatus:get("review-status")??"pending",
    reviewerReferences:get("reviewers")===undefined?[]:splitArgument(get("reviewers"),"--reviewers"),
    reviewEvidenceReference:get("review-evidence-reference"),reviewedAt:get("reviewed-at"),
    adjudicationReference:get("adjudication-reference")
  };
  const statFields=[["document-count","documentCount"],["independent-source-count","independentSourceCount"],["genre-count","genreCount"],["test-document-count","testDocumentCount"]];
  const stats={}; let supplied=false;
  for(const [key,field] of statFields) if(get(key)!==undefined) { stats[field]=parseInteger(get(key),"--"+key); supplied=true; }
  if(supplied) result.corpusStats=stats;
  return result;
}
const USAGE=[
  "Uso:",
  "  Corpus JSONL (variantTags, scripts, dirección y contadores se derivan del contenido):",
  "  npm --prefix 1 run stage:own-data -- --language es --resource-id es-lit-001",
  "    --family literary-corpus --input \"/ruta/corpus.jsonl\" --format jsonl --variant-tags es-ES",
  "    --origin project-commissioned --rights-grant-reference \"grant:contrato-001\"",
  "    --creator-reference \"autor:001\" --source-reference \"expediente:corpus-001\"",
  "    --created-at 2026-11-30T20:00:00.000Z --privacy-status non-personal",
  "",
  "  Cada JSONL declara con --variant-tags el subconjunto de variantes que cubre por completo.",
  "  Los demás tags objetivo permanecen pendientes y pueden recibirse en lotes posteriores.",
  "  Recurso no corpus: añadir --language-tag, --variant-tags, --observed-scripts y --direction.",
  "  La revisión queda pending por defecto. Gold requiere dos revisores y adjudicación."
].join("\n");
async function main() {
  if(process.argv.includes("--help")) { process.stdout.write(USAGE+"\n"); return; }
  const input=parseArguments(process.argv.slice(2));
  if(input.help) { process.stdout.write(USAGE+"\n"); return; }
  process.stdout.write(JSON.stringify(await stageOwnLanguageResource(input),null,2)+"\n");
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  main().catch(error=>{
    process.stderr.write("OWN-DATA staging failed: "+(error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
