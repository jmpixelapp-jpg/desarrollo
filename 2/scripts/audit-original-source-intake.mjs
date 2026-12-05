#!/usr/bin/env node
/**
 * Preflight local de fuentes originales. Extrae señales con el importador propio,
 * pero no autentica firmas ni admite recursos al producto/G-DATA/G-EXTRACT.
 * El informe solo contiene métricas y estados; nunca IDs internos, hashes de texto ni contenido fuente.
 */
import { constants as fsConstants } from "node:fs";
import { lstat, mkdir, open, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ingestSourceCorpusJsonlResource, sha256Bytes, sha256Utf8, utf8ByteLength } from "../dist/index.js";
import { DEFAULT_SOURCE_CORPUS_TARGET_CATALOG, loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { loadCreatorTrustStore, verifyHumanAuthorshipDeclaration } from "./human-authorship-attestation.mjs";
import { DEFAULT_SOURCE_INTAKE_WORKSPACE } from "./source-intake-workspace-path.mjs";

const SCRIPT_DIRECTORY=dirname(fileURLToPath(import.meta.url));
const DEFAULT_AREA1_ROOT=resolve(SCRIPT_DIRECTORY,"../../1");
const DEFAULT_TARGET_CATALOG=DEFAULT_SOURCE_CORPUS_TARGET_CATALOG;
export const DEFAULT_WORKSPACE=DEFAULT_SOURCE_INTAKE_WORKSPACE;
const LANGUAGE_CODES=Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const FAMILIES=Object.freeze(["literary-corpus","dialogue-corpus"]);
const WORKSPACE_ID="motor-literario/original-source-intake-workspace";
const WORKSPACE_VERSION="0.2.0";
const MAX_METADATA_BYTES=1024*1024;
const MAX_RESOURCE_BYTES=256*1024*1024;

function within(root,candidate){
  const path=relative(root,candidate);
  return path===""||(path!==".."&&!path.startsWith(".."+sep)&&!isAbsolute(path));
}
function safeRelative(value,label){
  if(typeof value!=="string"||!value||value.includes("\\")||value.includes(":")||
     value.split("/").some(part=>part===""||part==="."||part===".."))throw new Error(label+" contiene una ruta relativa no segura.");
  return value;
}
export async function readRegularFile(root,relativePath,label,maxBytes){
  if(!Number.isSafeInteger(maxBytes)||maxBytes<=0){
    throw new Error(label+" requiere un límite de bytes entero positivo y seguro.");
  }
  safeRelative(relativePath,label);
  const rootReal=await realpath(root);
  const segments=relativePath.split("/");
  let parent=rootReal;
  for(const segment of segments.slice(0,-1)){
    parent=resolve(parent,segment);
    const parentInfo=await lstat(parent,{bigint:true});
    if(parentInfo.isSymbolicLink()||!parentInfo.isDirectory()){
      throw new Error(label+" requiere directorios padre reales dentro de la raíz permitida.");
    }
  }
  const path=resolve(parent,segments.at(-1));
  if(!within(rootReal,path))throw new Error(label+" sale de la raíz permitida.");
  const real=await realpath(path);
  if(!within(rootReal,real))throw new Error(label+" resuelve fuera de la raíz permitida.");
  // Open the final component without following a symlink. Reading through the
  // handle avoids the lstat/readFile(path) substitution window for that file.
  const noFollow=fsConstants.O_NOFOLLOW??0;
  const handle=await open(path,fsConstants.O_RDONLY|noFollow);
  try{
    const before=await handle.stat({bigint:true});
    const openedReal=await realpath(path);
    if(!within(rootReal,openedReal)){
      throw new Error(label+" resolvió fuera de la raíz permitida durante la apertura.");
    }
    const canonicalInfo=await stat(openedReal,{bigint:true});
    if(before.dev!==canonicalInfo.dev||before.ino!==canonicalInfo.ino){
      throw new Error(label+" cambió de destino durante la apertura y requiere una nueva auditoría.");
    }
    if(!before.isFile()||before.size>BigInt(maxBytes))throw new Error(label+" debe ser archivo regular dentro del límite.");
    // Read in bounded chunks: maxBytes is a policy ceiling, not an allocation
    // request. A small metadata file must not reserve the full 256 MiB resource cap.
    const chunks=[];
    let bytesRead=0;
    while(bytesRead<=maxBytes){
      const chunk=Buffer.alloc(Math.min(64*1024,maxBytes-bytesRead+1));
      const result=await handle.read(chunk,0,chunk.length,bytesRead);
      if(result.bytesRead===0)break;
      chunks.push(chunk.subarray(0,result.bytesRead));
      bytesRead+=result.bytesRead;
    }
    if(bytesRead>maxBytes)throw new Error(label+" supera el límite durante la lectura.");
    const after=await handle.stat({bigint:true});
    if(before.dev!==after.dev||before.ino!==after.ino||before.size!==after.size||
       before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs){
      throw new Error(label+" cambió durante la lectura y requiere una nueva auditoría.");
    }
    return {path,bytes:Buffer.concat(chunks,bytesRead),byteLength:bytesRead};
  }finally{
    await handle.close();
  }
}
function parseJson(text,label){
  try{return JSON.parse(text);}catch{throw new Error(label+" no contiene JSON válido.");}
}
async function loadArea1Catalog(area1Root){
  const root=await realpath(resolve(area1Root));
  const registryFile=await readRegularFile(root,"data/own-language-packs/registry.json","registro maestro",2*1024*1024);
  const registry=parseJson(new TextDecoder("utf-8",{fatal:true}).decode(registryFile.bytes),"registro maestro");
  if(registry?.schemaVersion!=="1.0.0"||registry?.registryId!=="OWN-LANGUAGE-PACKS-30"||
     registry?.requiredLanguageCount!==30||!Array.isArray(registry.packages)||registry.packages.length!==30) {
    throw new Error("El registro de Área 1 no contiene exactamente 30 paquetes.");
  }
  const packages=new Map();
  const targets=[];
  for(const entry of registry.packages){
    const code=entry?.baseLanguage;
    if(!LANGUAGE_CODES.includes(code)||packages.has(code))throw new Error("Idioma inválido o duplicado en el registro maestro.");
    const manifestPath=safeRelative(entry.manifestPath,"manifestPath");
    const file=await readRegularFile(root,"data/own-language-packs/"+manifestPath,"manifiesto "+code,2*1024*1024);
    const manifest=parseJson(new TextDecoder("utf-8",{fatal:true}).decode(file.bytes),"manifiesto "+code);
    if(manifest?.baseLanguage!==code||!Array.isArray(manifest.targetVariantTags)||manifest.targetVariantTags.length===0) {
      throw new Error("Manifiesto incompleto para "+code+".");
    }
    const tags=manifest.targetVariantTags;
    if(tags.some(tag=>typeof tag!=="string"||tag.trim()!==tag||tag.split("-")[0].toLowerCase()!==code)||
       new Set(tags.map(tag=>tag.toLowerCase())).size!==tags.length)throw new Error("Tags inválidos o duplicados en "+code+".");
    packages.set(code,{manifestPath,targetVariantTags:[...tags]});
    for(const tag of tags)targets.push({baseLanguage:code,languageTag:tag,manifestPath});
  }
  if(packages.size!==30||targets.length!==97||new Set(targets.map(item=>item.languageTag.toLowerCase())).size!==97) {
    throw new Error("La cobertura debe coincidir con los 30 idiomas y los 97 tags actuales.");
  }
  return {root,packages,targets};
}
function assertPlan(plan,catalog){
  if(plan?.workspaceId!==WORKSPACE_ID||plan?.schemaVersion!==WORKSPACE_VERSION||
     plan?.status!=="template-only-not-data"||plan?.baseLanguageCount!==30||
     plan?.targetVariantCount!==97||plan?.familyCount!==2||plan?.slotCount!==194||
     !Array.isArray(plan.targets)||plan.targets.length!==97)throw new Error("intake-plan.json no es una plantilla compatible.");
  const planTags=new Set();
  for(const item of plan.targets){
    const primary=item.languageTag?.split("-")[0].toLowerCase();
    const mappedBase=primary==="nb"||primary==="nn"?"no":primary;
    if(!catalog.packages.has(item.baseLanguage)||typeof item.languageTag!=="string"||
       mappedBase!==item.baseLanguage||planTags.has(item.languageTag.toLowerCase())) {
      throw new Error("intake-plan.json contiene un idioma/tag inválido.");
    }
    planTags.add(item.languageTag.toLowerCase());
    const live=catalog.targets.find(target=>target.languageTag.toLowerCase()===item.languageTag.toLowerCase());
    if(!live||live.baseLanguage!==item.baseLanguage)throw new Error("intake-plan.json no coincide con el catálogo de objetivos vigente.");
    if(!Array.isArray(item.families)||item.families.length!==2||
       item.families.some(family=>!FAMILIES.includes(family.family)))throw new Error("Familias inválidas en intake-plan.json.");
  }
  if(planTags.size!==97)throw new Error("El plan no cubre exactamente 97 tags.");
}
function safeError(error){
  const message=error instanceof Error?error.message:"Error de preflight desconocido.";
  return message.length>500?message.slice(0,500):message;
}
function slotIdentity(languageTag,family){
  return languageTag+"\u0000"+family;
}
const MAX_DOCUMENT_TEXT_UNITS=2*1024*1024;
const MAX_JSONL_LINE_UNITS=MAX_DOCUMENT_TEXT_UNITS+16_384;
const MAX_JSONL_DOCUMENTS=20_000;
function isWellFormedUnicode(value){
  for(let index=0;index<value.length;index+=1){
    const code=value.charCodeAt(index);
    if(code>=0xd800&&code<=0xdbff){
      if(index+1>=value.length)return false;
      const next=value.charCodeAt(index+1);
      if(next<0xdc00||next>0xdfff)return false;
      index+=1;
    }else if(code>=0xdc00&&code<=0xdfff)return false;
  }
  return true;
}
function isValidClaimString(value,maxLength){
  return typeof value==="string"&&value.length>0&&value.length<=maxLength&&
    value.trim()===value&&!/[\u0000-\u001f\u007f]/u.test(value);
}
function addDocumentIdentityOccurrence(occurrenceMap,key,target,family){
  const occurrence=occurrenceMap.get(key)??{tags:new Set(),slots:new Set()};
  occurrence.tags.add(target.languageTag);
  occurrence.slots.add(slotIdentity(target.languageTag,family));
  occurrenceMap.set(key,occurrence);
}
function recordDocumentIdentityClaims(jsonlText,target,family,sourceOccurrences,textOccurrences){
  let cursor=0;
  let lineNumber=0;
  while(cursor<=jsonlText.length&&lineNumber<MAX_JSONL_DOCUMENTS+1){
    const newline=jsonlText.indexOf("\n",cursor);
    const hasNewline=newline!==-1;
    let line=jsonlText.slice(cursor,hasNewline?newline:jsonlText.length);
    lineNumber+=1;
    if(line.endsWith("\r"))line=line.slice(0,-1);
    if(lineNumber===1&&line.startsWith("\uFEFF"))line=line.slice(1);
    if(line.length>0&&line.length<=MAX_JSONL_LINE_UNITS){
      let value;
      try{value=JSON.parse(line);}catch{value=null;}
      if(value!==null&&typeof value==="object"&&!Array.isArray(value)){
        if(isValidClaimString(value.sourceId,128)){
          addDocumentIdentityOccurrence(sourceOccurrences,value.sourceId,target,family);
        }
        if(typeof value.text==="string"&&value.text.trim().length>0&&
           value.text.length<=MAX_DOCUMENT_TEXT_UNITS&&isWellFormedUnicode(value.text)){
          addDocumentIdentityOccurrence(textOccurrences,sha256Utf8(value.text),target,family);
        }
      }
    }
    if(!hasNewline)break;
    cursor=newline+1;
  }
}
function emptySlot(target,family){
  return {
    baseLanguage:target.baseLanguage,languageTag:target.languageTag,family,
    status:"not-received",documentCount:0,resourceByteLength:0,resourceSha256:null,
    totalTextUnits:0,distinctSourceCount:0,distinctSourceOwnerCount:0,genreCount:0,
    partitions:[],resourceReviewStatus:"not-present",reviewAssurance:"not-authenticated",
    authorshipDeclarationStatus:"not-present",
    creatorSignatureStatus:"not-present",
    meetsStructuralMinimum:false,missingRequirements:["No se ha recibido un JSONL original."],
    warningCount:0,omissionCount:0,
    crossVariantDuplicateSourceCount:0,
    crossVariantDuplicateTextCount:0,
    crossVariantDuplicateResourceCount:0,
    duplicateResourceIdCount:0,
    error:null,
    diagnosticCode:"none",
    recommendedAction:"none",
    documentsPath:"targets/"+target.languageTag+"/"+family+"/documents.jsonl",
    resourcePath:"targets/"+target.languageTag+"/"+family+"/resource.json"
  };
}
function makeLanguageSummary(targets,slots){
  return LANGUAGE_CODES.map(language=>{
    const tags=targets.filter(item=>item.baseLanguage===language).map(item=>item.languageTag);
    const items=slots.filter(item=>item.baseLanguage===language);
    return Object.freeze({
      language,
      targetVariantCount:tags.length,
      receivedSlotCount:items.filter(item=>item.documentCount>0).length,
      notReceivedSlotCount:items.filter(item=>item.status==="not-received").length,
      preflightCompleteSlotCount:items.filter(item=>item.meetsStructuralMinimum).length,
      pendingHumanReviewCount:items.filter(item=>item.status==="pending-human-review").length,
      pendingSignatureCount:items.filter(item=>item.status==="pending-signature-verification").length,
      blockedSlotCount:items.filter(item=>item.status==="blocked").length,
      partialSlotCount:items.filter(item=>item.status==="partial").length,
      documentCount:items.reduce((sum,item)=>sum+item.documentCount,0)
    });
  });
}
export async function auditOriginalSourceIntake({
  area1Root=null,
  catalogPath=DEFAULT_TARGET_CATALOG,
  workspace=DEFAULT_WORKSPACE,
  projectId
}={}){
  if(typeof projectId!=="string"||!projectId.trim()||projectId.length>256)throw new TypeError("projectId debe proporcionarse explícitamente.");
  const catalog=area1Root?await loadArea1Catalog(area1Root):await loadArea2SourceCorpusTargetCatalog(catalogPath);
  const workspacePath=resolve(workspace);
  const workspaceInfo=await lstat(workspacePath,{bigint:true});
  if(workspaceInfo.isSymbolicLink()||!workspaceInfo.isDirectory())throw new Error("workspace debe ser un directorio real, no simbólico.");
  const workspaceReal=await realpath(workspacePath);
  const planFile=await readRegularFile(workspaceReal,"intake-plan.json","intake-plan.json",4*1024*1024);
  const plan=parseJson(new TextDecoder("utf-8",{fatal:true}).decode(planFile.bytes),"intake-plan.json");
  assertPlan(plan,catalog);
  const creatorTrustStore=await loadCreatorTrustStore(workspaceReal);
  const slots=[];
  // Identificadores internos y hashes solo viven en memoria; el informe nunca los expone.
  const sourceOccurrences=new Map();
  const textOccurrences=new Map();
  const resourceOccurrences=new Map();
  function recordResourceOccurrence(resourceId,target,family){
    const occurrence=resourceOccurrences.get(resourceId)??{tags:new Set(),slots:new Set()};
    occurrence.tags.add(target.languageTag);
    occurrence.slots.add(slotIdentity(target.languageTag,family));
    resourceOccurrences.set(resourceId,occurrence);
  }
  async function readResourceDeclaration(target,family,result){
    const resourceFile=await readRegularFile(workspaceReal,result.resourcePath,"resource.json",MAX_METADATA_BYTES);
    const resourceText=new TextDecoder("utf-8",{fatal:true}).decode(resourceFile.bytes);
    if(resourceText.startsWith("\uFEFF"))throw new Error("resource.json no admite BOM.");
    const resource=parseJson(resourceText,"resource.json");
    if(typeof resource.resourceId!=="string"||!resource.resourceId.trim()){
      throw new Error("resource.json requiere un resourceId no vacío.");
    }
    recordResourceOccurrence(resource.resourceId,target,family);
    return resource;
  }
  for(const target of catalog.targets){
    for(const family of FAMILIES){
      const result=emptySlot(target,family);
      try{
        const raw=await readRegularFile(workspaceReal,result.documentsPath,"documents.jsonl",MAX_RESOURCE_BYTES);
        result.resourceByteLength=raw.byteLength;
        if(raw.byteLength===0){
          // Un workspace realmente vacío no reclama ningún recurso. Pero si hay
          // resource.json, su ID declarado debe participar en la unicidad global.
          try{
            await readResourceDeclaration(target,family,result);
            result.status="blocked";
            result.diagnosticCode="receipt-resource-with-empty-payload";
            result.recommendedAction="manual-review-preserve-files";
            result.error="resource.json declara un recurso, pero documents.jsonl está vacío.";
            result.missingRequirements=[result.error];
          }catch(error){
            if(error?.code!=="ENOENT"){
              result.status="blocked";
              result.diagnosticCode="receipt-resource-metadata-invalid";
              result.recommendedAction="manual-review-preserve-files";
              result.error=safeError(error);
              result.missingRequirements=[result.error];
            }
          }
          slots.push(Object.freeze(result));
          continue;
        }
        // Capturar reclamos de filas antes de que falte metadata, falle el hash o
        // el importador rechace otra parte del recurso. Solo se conservan IDs/hashes en memoria.
        let decoded;
        let decodingError=null;
        try{decoded=new TextDecoder("utf-8",{fatal:true}).decode(raw.bytes);}
        catch(error){decodingError=error;}
        let resource;
        let resourceError=null;
        try{resource=await readResourceDeclaration(target,family,result);}
        catch(error){resourceError=error;}
        if(decoded!==undefined){
          const claimText=decoded.startsWith("\uFEFF")?decoded.slice(1):decoded;
          recordDocumentIdentityClaims(claimText,target,family,sourceOccurrences,textOccurrences);
          if(decoded.startsWith("\uFEFF"))decodingError=new Error("documents.jsonl no admite BOM UTF-8.");
          else if(utf8ByteLength(decoded)!==raw.byteLength)decodingError=new Error("La representación UTF-8 no coincide con los bytes recibidos.");
        }
        if(resourceError)throw resourceError;
        if(decodingError)throw decodingError;
        const digest=sha256Bytes(raw.bytes);
        if(resource?.family!==family||resource?.languageTag!==target.languageTag||
           !Array.isArray(resource.variantTags)||resource.variantTags.length!==1||
           resource.variantTags[0]!==target.languageTag||
           resource.relativePath!=="corpora/"+target.languageTag+"/"+family+".jsonl") {
          throw new Error("resource.json no coincide con familia, tag o relativePath canónico.");
        }
        const hasCreatorSignature=typeof resource?.authorshipDeclaration?.signature?.valueBase64==="string"&&
          resource.authorshipDeclaration.signature.valueBase64.length>0;
        if(hasCreatorSignature){
          result.authorshipDeclarationStatus="invalid-or-untrusted";
          result.creatorSignatureStatus="invalid-or-untrusted";
        }
        if(Number.isSafeInteger(resource.byteLength)&&resource.byteLength!==raw.byteLength)throw new Error("byteLength declarado no coincide con el archivo.");
        if(typeof resource.sha256==="string"&&resource.sha256.toLowerCase()!==digest)throw new Error("SHA-256 declarado no coincide con el archivo.");
        let ingestionResource;
        try{
          const attestation=verifyHumanAuthorshipDeclaration(
            resource.authorshipDeclaration,
            resource.creatorReference,
            creatorTrustStore,
            {
              resourceId:resource.resourceId,
              family:resource.family,
              languageTag:resource.languageTag,
              sha256:digest
            }
          );
          result.authorshipDeclarationStatus=attestation.status;
          result.creatorSignatureStatus="verified";
          ingestionResource={...resource};
          delete ingestionResource.authorshipDeclaration;
        }catch(error){
          const signatureValue=resource?.authorshipDeclaration?.signature?.valueBase64;
          result.authorshipDeclarationStatus=signatureValue?"invalid-or-untrusted":"invalid-or-missing";
          result.creatorSignatureStatus=signatureValue?"invalid-or-untrusted":"not-present";
          throw error;
        }
        const ingestion=ingestSourceCorpusJsonlResource({
          projectId,
          baseLanguage:target.baseLanguage,
          targetVariantTags:catalog.packages.get(target.baseLanguage).targetVariantTags,
          resource:ingestionResource,
          rawBytes:raw.bytes,
          jsonlText:decoded
        });
        const coverage=ingestion.variantResults.find(item=>item.languageTag===target.languageTag);
        if(!coverage)throw new Error("El importador no devolvió cobertura para el tag de la fuente.");
        Object.assign(result,{
          status:coverage.meetsStructuralMinimum
            ?(resource.review.status==="pending"?"pending-human-review":"pending-signature-verification")
            :(ingestion.documentCount>0?"partial":"not-received"),
          documentCount:ingestion.documentCount,
          resourceSha256:digest,
          totalTextUnits:ingestion.totalTextUnits,
          distinctSourceCount:coverage.distinctSourceCount,
          distinctSourceOwnerCount:coverage.distinctSourceOwnerCount,
          genreCount:coverage.genreCount,
          partitions:[...coverage.partitions],
          resourceReviewStatus:resource.review.status,
          reviewAssurance:ingestion.reviewAssurance,
          meetsStructuralMinimum:coverage.meetsStructuralMinimum,
          missingRequirements:[...coverage.missingRequirements],
          warningCount:ingestion.warnings.length,
          omissionCount:ingestion.omissions.length,
          error:null
        });
      }catch(error){
        if(error?.code==="ENOENT"){
          if(result.resourceByteLength>0){
            result.status="blocked";
            result.diagnosticCode="receipt-payload-without-resource-metadata";
            result.recommendedAction="manual-review-preserve-files";
            result.error="Falta resource.json para un JSONL recibido.";
            result.missingRequirements=[result.error];
          }else{
            // documents.jsonl ausente no equivale a falta de declaración:
            // resource.json por sí solo reclama una identidad y requiere payload.
            try{
              await readResourceDeclaration(target,family,result);
              result.status="blocked";
              result.diagnosticCode="receipt-resource-without-payload";
              result.recommendedAction="manual-review-preserve-files";
              result.error="resource.json declara un recurso, pero documents.jsonl está ausente.";
              result.missingRequirements=[result.error];
            }catch(metadataError){
              if(metadataError?.code!=="ENOENT"){
                result.status="blocked";
                result.diagnosticCode="receipt-resource-metadata-invalid";
                result.recommendedAction="manual-review-preserve-files";
                result.error=safeError(metadataError);
                result.missingRequirements=[result.error];
              }
            }
          }
        }else{
          result.status="blocked";
          result.diagnosticCode="slot-validation-failed";
          result.recommendedAction="manual-review-preserve-files";
          result.error=safeError(error);
          result.missingRequirements=[result.error];
        }
      }
      slots.push(Object.freeze(result));
    }
  }
  const conflictsBySlot=new Map();
  function registerConflict(occurrenceMap,kind){
    let groupCount=0;
    for(const occurrence of occurrenceMap.values()){
      // Las identidades resourceId son globales al workspace y no pueden repetirse
      // entre familias aunque los slots pertenezcan al mismo tag BCP 47.
      const distinctClaims=kind==="resource"?occurrence.slots.size:occurrence.tags.size;
      if(distinctClaims<2)continue;
      groupCount+=1;
      for(const key of occurrence.slots){
        const conflict=conflictsBySlot.get(key)??{sourceCount:0,textCount:0,resourceCount:0};
        if(kind==="source")conflict.sourceCount+=1;
        else if(kind==="text")conflict.textCount+=1;
        else conflict.resourceCount+=1;
        conflictsBySlot.set(key,conflict);
      }
    }
    return groupCount;
  }
  const crossVariantDuplicateSourceGroupCount=registerConflict(sourceOccurrences,"source");
  const crossVariantDuplicateTextGroupCount=registerConflict(textOccurrences,"text");
  const crossVariantDuplicateResourceGroupCount=registerConflict(resourceOccurrences,"resource");
  const assessedSlots=slots.map(item=>{
    const conflict=conflictsBySlot.get(slotIdentity(item.languageTag,item.family));
    if(!conflict)return item;
    const reasons=[];
    if(conflict.sourceCount>0)reasons.push("Un identificador de fuente se reutiliza entre tags BCP 47; cada variante requiere fuentes originales independientes.");
    if(conflict.textCount>0)reasons.push("El mismo texto fuente aparece en más de un tag BCP 47 y no demuestra adquisición independiente.");
    if(conflict.resourceCount>0)reasons.push("Un resourceId se reutiliza entre slots de ingesta (variantes o familias); cada slot requiere una identidad de recurso independiente.");
    return Object.freeze({
      ...item,
      status:"blocked",
      meetsStructuralMinimum:false,
      crossVariantDuplicateSourceCount:conflict.sourceCount,
      crossVariantDuplicateTextCount:conflict.textCount,
      crossVariantDuplicateResourceCount:conflict.resourceCount,
      duplicateResourceIdCount:conflict.resourceCount,
      missingRequirements:[...item.missingRequirements,...reasons],
      error:[item.error,...reasons].filter(Boolean).join(" ")
    });
  });
  const crossVariantConflictSlotCount=conflictsBySlot.size;
  const received=assessedSlots.filter(item=>item.documentCount>0);
  const notReceived=assessedSlots.filter(item=>item.status==="not-received").length;
  const blocked=assessedSlots.filter(item=>item.status==="blocked").length;
  const partial=assessedSlots.filter(item=>item.status==="partial").length;
  const pendingReview=assessedSlots.filter(item=>item.status==="pending-human-review").length;
  const pendingSignature=assessedSlots.filter(item=>item.status==="pending-signature-verification").length;
  const structurallyComplete=assessedSlots.filter(item=>item.meetsStructuralMinimum).length;
  const status=blocked>0&&received.length===0?"blocked":
    received.length===0?"empty":
    (blocked>0||partial>0||notReceived>0)?"partial":
    pendingReview>0?"pending-human-review":
    "pending-signature-verification";
  const report=Object.freeze({
    audit:"motor-literario/original-source-intake-preflight",
    version:"1.0.0",
    status,
    projectId,
    catalogSource:catalog.catalogSource??"area1-compatibility",
    baseLanguageCount:30,
    targetVariantCount:97,
    familyCount:2,
    expectedSlotCount:194,
    receivedSlotCount:received.length,
    notReceivedSlotCount:notReceived,
    structurallyCompleteSlotCount:structurallyComplete,
    partialSlotCount:partial,
    blockedSlotCount:blocked,
    crossVariantDuplicateSourceGroupCount,
    crossVariantDuplicateTextGroupCount,
    crossVariantDuplicateResourceGroupCount,
    duplicateResourceIdGroupCount:crossVariantDuplicateResourceGroupCount,
    crossVariantConflictSlotCount,
    pendingHumanReviewSlotCount:pendingReview,
    pendingSignatureSlotCount:pendingSignature,
    humanAuthorshipDeclarationCount:assessedSlots.filter(item=>
      item.authorshipDeclarationStatus==="signature-verified-by-trusted-key").length,
    creatorSignatureVerifiedSlotCount:assessedSlots.filter(item=>item.creatorSignatureStatus==="verified").length,
    humanAuthorshipDeclarationAssurance:assessedSlots.some(item=>
      item.authorshipDeclarationStatus==="signature-verified-by-trusted-key")
      ?"signature-verified-by-trusted-key-not-human-identity-authentication":"none",
    documentCount:received.reduce((sum,item)=>sum+item.documentCount,0),
    totalTextUnits:received.reduce((sum,item)=>sum+item.totalTextUnits,0),
    totalResourceBytes:received.reduce((sum,item)=>sum+item.resourceByteLength,0),
    languages:Object.freeze(makeLanguageSummary(catalog.targets,assessedSlots)),
    slots:Object.freeze(assessedSlots),
    evidenceAssurance:"caller-attested-not-authenticated",
    humanAuthorshipAuthenticated:false,
    rightsReviewAuthenticated:false,
    signatureVerificationPerformed:false,
    productIntakeEligible:false,
    gateEffect:"none",
    interpretation:"BLOCKED",
    warnings:Object.freeze([
      "El preflight procesa los bytes localmente y emite solo métricas; no copia manuscritos al informe.",
      "La firma de autoría Ed25519 se verifica contra claves públicas previamente confiadas; ello prueba posesión de clave e integridad de declaración, no identidad civil ni humanidad del autor.",
      "Este paso tampoco autentica revisión lingüística, derechos ni firmas de revisores Ed25519.",
      "La extracción estructural completa no equivale a corpus aprobado ni abre G-DATA-30/G-EXTRACT-30.",
      "La integración en Área 1 y la ingesta firmada existente son pasos separados.",
      ...(crossVariantDuplicateSourceGroupCount>0||crossVariantDuplicateTextGroupCount>0||crossVariantDuplicateResourceGroupCount>0
        ?["Se detectaron reutilizaciones de fuente/texto entre tags o de resourceId entre slots de ingesta (incluidas familias); los slots afectados se bloquean."]
        :[])
    ]),
    omissions:Object.freeze([
      "Todo tag/familia sin archivo JSONL aparece como not-received.",
      "Los recursos pending requieren revisión humana independiente.",
      "Los recursos approved requieren firmas del creador y de todos los revisores en la ingesta Ed25519.",
      ...(crossVariantDuplicateSourceGroupCount>0?["Los identificadores de fuente repetidos entre tags requieren originales independientes."]:[]),
      ...(crossVariantDuplicateTextGroupCount>0?["Los textos repetidos entre tags requieren una fuente original distinta para cada variante."]:[]),
      ...(crossVariantDuplicateResourceGroupCount>0?["Los resourceId repetidos entre tags requieren referencias de recurso independientes."]:[])
    ])
  });
  return report;
}
function parseArguments(argv){
  const result={area1Root:null,catalogPath:DEFAULT_TARGET_CATALOG,catalogExplicit:false,workspace:DEFAULT_WORKSPACE,projectId:null,output:null,help:false};
  for(let index=0;index<argv.length;index++){
    const token=argv[index];
    if(token==="--help"||token==="-h"){result.help=true;continue;}
    if(!["--area1-root","--catalog","--workspace","--project-id","--output"].includes(token))throw new Error("Argumento no reconocido: "+token);
    const value=argv[index+1];
    if(typeof value!=="string"||!value||value.startsWith("--"))throw new Error("Falta el valor de "+token+".");
    index++;
    if(token==="--area1-root")result.area1Root=resolve(value);
    if(token==="--catalog"){result.catalogPath=resolve(value);result.catalogExplicit=true;}
    if(token==="--workspace")result.workspace=resolve(value);
    if(token==="--project-id")result.projectId=value;
    if(token==="--output")result.output=resolve(value);
  }
  if(result.area1Root&&result.catalogExplicit)throw new Error("Usa --catalog o --area1-root, no ambos.");
  if(!result.help&&(!result.projectId||!result.projectId.trim()))throw new Error("--project-id es obligatorio.");
  return result;
}
function helpText(){
  return [
    "Audita originales locales propios antes de su registro y firma.",
    "Uso: npm --prefix 2 run audit:original-intake -- --project-id ID [--catalog RUTA] [--workspace RUTA] [--output RUTA]",
    "Usa por defecto el catálogo propio de Área 2 y lee 97 tags × 2 familias.",
    "No requiere Área 1. --area1-root se conserva como compatibilidad con workspaces anteriores.",
    "Verifica bytes/hash/JSONL y ejecuta el extractor propio.",
    "Detecta resourceId, sourceId y textos reutilizados entre variantes; bloquea todos los slots afectados.",
    "El informe no contiene texto; la revisión firmada se realiza después con ingest:own-data.",
    "Códigos: 0 preflight sin bloqueos de integridad, 2 bloqueado, 3 vacío, 4 parcial."
  ].join("\n");
}
export function auditExitCode(report){
  if(report.status==="empty")return 3;
  if(report.blockedSlotCount>0)return 2;
  if(report.status==="partial")return 4;
  if(report.pendingHumanReviewSlotCount>0||report.pendingSignatureSlotCount>0)return 4;
  return 0;
}
export async function main(argv=process.argv.slice(2)){
  const args=parseArguments(argv);
  if(args.help){process.stdout.write(helpText()+"\n");return 0;}
  const report=await auditOriginalSourceIntake(args);
  const exitCode=auditExitCode(report);
  const output=JSON.stringify({...report,cliExitCode:exitCode},null,2)+"\n";
  if(args.output){
    await mkdir(dirname(args.output),{recursive:true});
    await writeFile(args.output,output,{encoding:"utf8",mode:0o600});
    process.stdout.write(JSON.stringify({
      status:report.status,exitCode,receivedSlotCount:report.receivedSlotCount,
      notReceivedSlotCount:report.notReceivedSlotCount,structurallyCompleteSlotCount:report.structurallyCompleteSlotCount,
      blockedSlotCount:report.blockedSlotCount,
      crossVariantDuplicateSourceGroupCount:report.crossVariantDuplicateSourceGroupCount,
      crossVariantDuplicateTextGroupCount:report.crossVariantDuplicateTextGroupCount,
      crossVariantDuplicateResourceGroupCount:report.crossVariantDuplicateResourceGroupCount,
      duplicateResourceIdGroupCount:report.duplicateResourceIdGroupCount,
      crossVariantConflictSlotCount:report.crossVariantConflictSlotCount,
      pendingHumanReviewSlotCount:report.pendingHumanReviewSlotCount,
      pendingSignatureSlotCount:report.pendingSignatureSlotCount,documentCount:report.documentCount,
      catalogSource:report.catalogSource,output:args.output
    })+"\n");
  }else process.stdout.write(output);
  return exitCode;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
