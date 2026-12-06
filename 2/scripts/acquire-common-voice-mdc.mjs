#!/usr/bin/env node
/**
 * DATA-189 — descarga oficial Common Voice v27 por la API autenticada de MDC.
 *
 * Solo se escribe el texto validado y preparado en staging privado.
 * El archivo TAR original y el TSV bruto se eliminan al terminar.
 * Nunca se extrae audio, client_id, edad, género, acentos ni datos de hablantes.
 */
import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { Transform, Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import {
  parseCommonVoiceValidatedSentencesTsv,
  prepareExternalTrainingRecords,
  trainCharacterNgramProfiles
} from "./prepare-external-training-corpus.mjs";
import {
  assertArea2CommonVoicePreparedRecords,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2ExternalDatasetAllowed
} from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const PRIVATE_ROOT=resolve(HERE,"../.private-training-corpus");
const REGISTRY_PATH=resolve(HERE,"../data/external-training-sources/registry.json");
const MDC_API="https://mozilladatacollective.com/api";
export function buildMdcApiUrl(path){
  if(typeof path!=="string"||!path.trim())throw new TypeError("MDC API path must be a non-empty string.");
  let relativePath=path;
  while(relativePath.startsWith("/"))relativePath=relativePath.slice(1);
  return new URL(MDC_API+"/"+relativePath);
}
const MDC_SITE="https://mozilladatacollective.com";
const RELEASE="v27.0";
const RELEASE_NUMBER="27.0";
const MAX_DEFAULT_DOWNLOAD_BYTES=1_000_000_000;
const MAX_TSV_BYTES=128*1024*1024;
const MAX_TAR_EXPANDED_BYTES=16*1024*1024*1024;
const MAX_HTTP_MS=60*60*1000;

function fail(message){throw new Error("DATA-189 Common Voice MDC: "+message);}
function within(root,candidate){
  const part=relative(root,candidate);
  return part===""||(part!==".."&&!part.startsWith(".."+sep)&&!isAbsolute(part));
}
function sha256(bytes){return createHash("sha256").update(bytes).digest("hex");}
function safeLocale(value){
  return typeof value==="string"&&/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(value);
}
function parseArguments(argv){
  const args={maxDownloadBytes:MAX_DEFAULT_DOWNLOAD_BYTES};
  for(let i=0;i<argv.length;i+=1){
    const flag=argv[i];
    if(flag==="--confirm-terms-accepted"){args.confirmTermsAccepted=true;continue;}
    const value=argv[i+1];
    if(!value||value.startsWith("--"))fail("falta el valor de "+flag+".");
    if(flag==="--dataset-id")args.datasetId=value;
    else if(flag==="--language-tag")args.languageTag=value;
    else if(flag==="--max-download-bytes"){
      if(!/^\d+$/u.test(value))fail("--max-download-bytes debe ser entero.");
      args.maxDownloadBytes=Number(value);
    }else if(flag==="--help"){args.help=true;continue;}
    else fail("opción no reconocida: "+flag+".");
    i+=1;
  }
  if(args.help)return args;
  if(typeof args.datasetId!=="string"||!/^[A-Za-z0-9_-]{8,100}$/u.test(args.datasetId))fail("--dataset-id es obligatorio y debe ser un ID oficial MDC.");
  if(!safeLocale(args.languageTag))fail("--language-tag debe ser un tag BCP 47 del catálogo 30/97.");
  if(!Number.isSafeInteger(args.maxDownloadBytes)||args.maxDownloadBytes<1||args.maxDownloadBytes>20_000_000_000)fail("límite de descarga fuera del rango 1 byte–20 GB.");
  if(args.confirmTermsAccepted!==true)fail("antes de descargar, acepta en la web los términos del dataset y usa --confirm-terms-accepted.");
  if(typeof process.env.MDC_API_KEY!=="string"||!process.env.MDC_API_KEY.trim())fail("falta MDC_API_KEY. Crea la clave en Profile > API; nunca la compartas ni la guardes en Git.");
  return args;
}
async function readJson(path){
  const info=await lstat(path);
  if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>2*1024*1024)fail("el registro de fuentes debe ser un archivo regular y pequeño.");
  const bytes=await readFile(path);
  let value;
  try{value=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}
  catch{fail("el registro externo no contiene JSON UTF-8 válido.");}
  return value;
}
async function loadApprovedLocale(datasetId,languageTag){
  const registry=await readJson(REGISTRY_PATH);
  const source=registry?.sources?.find(item=>item?.datasetId==="mozilla-common-voice");
  if(registry?.schemaVersion!=="1.0.0"||registry?.registryId!=="AREA2-EXTERNAL-TRAINING-SOURCES"||
     registry?.purpose!=="training-only-not-product-corpus"||
     source?.status!=="approved-text-only-bulk-directory-import"||
     source?.verifiedRelease!==RELEASE||source?.license!=="CC0-1.0"||
     source?.requiresPerLocaleDatasetManifest!==true||
     !Array.isArray(source.importFields)||source.importFields.join("|")!=="sentence"||
     !Array.isArray(source.excludedFields)||
     !["audio","client_id","age","gender","accents","path"].every(x=>source.excludedFields.includes(x))||
     !Array.isArray(source.restrictions)||
     !source.restrictions.some(x=>/(never|not).*identify.*speaker/i.test(x))||
     !source.restrictions.some(x=>/(never|not).*re.host|(never|not).*re.share/i.test(x))){
    fail("la autorización actual de Common Voice v27 no cumple la política text-only / no rehost.");
  }
  const locale=source.releaseDiscovery?.verifiedPublishedLocales?.find(item=>
    item?.languageTag===languageTag&&item?.datasetId===datasetId&&item?.release===RELEASE&&item?.license==="CC0-1.0");
  if(!locale)fail("el par datasetId/languageTag no está en la evidencia de fuente aprobada; no se infiere un locale.");
  if(locale.datasetLocale!==languageTag){
    fail("el locale publicado debe coincidir literalmente con el languageTag objetivo; no se asignan locales base a variantes regionales.");
  }
  return locale;
}
async function mdcJson(path,{method="GET",apiKey=null}={}){
  const url=buildMdcApiUrl(path);
  const headers={Accept:"application/json"};
  if(apiKey)headers.Authorization="Bearer "+apiKey;
  const response=await fetch(url,{method,headers,signal:AbortSignal.timeout(60_000)});
  if(!response.ok){
    const safeBody=(await response.text()).slice(0,500);
    fail("MDC API "+method+" "+url.pathname+" devolvió HTTP "+response.status+
      (response.status===403?"; confirma acceso aprobado y aceptación de términos en la interfaz web.":"")+
      (response.status===429?"; respeta Retry-After y el límite diario de descargas.":"")+
      (safeBody?" ("+safeBody+")":""));
  }
  try{return await response.json();}
  catch{fail("MDC API devolvió JSON inválido en "+url.pathname+".");}
}
function verifyPublicMetadata(details,croissant,{datasetId,languageTag,approvedLocale}){
  const pageUrl=MDC_SITE+"/datasets/"+datasetId;
  if(details?.id!==datasetId||details?.datasetUrl!==pageUrl||
     details?.locale!==approvedLocale.datasetLocale||
     details?.licenseAbbreviation!=="CC0-1.0"||
     details?.task!=="ASR"||
     typeof details?.filename!=="string"||!details.filename.endsWith(".tar.gz")){
    fail("el detalle oficial del dataset no coincide con ID, página, locale, CC0, tarea ASR o archivo TAR esperado.");
  }
  if(!croissant||croissant.version!==RELEASE_NUMBER||
     croissant.inLanguage!==approvedLocale.datasetLocale||
     croissant.license!=="https://creativecommons.org/publicdomain/zero/1.0/"||
     croissant.url!==pageUrl){
    fail("los metadatos Croissant oficiales no confirman release 27.0, locale exacto y licencia CC0.");
  }
  const description=[details.name,details.shortDescription,details.longDescription,details.slug].filter(Boolean).join(" ");
  if(!/common\s*voice/i.test(description)||!/27(?:\.0)?/u.test(description)){
    fail("el dataset no se identifica inequívocamente como Common Voice v27.0.");
  }
  if(!Number.isSafeInteger(Number(details.sizeBytes))||Number(details.sizeBytes)<=0){
    fail("MDC no aporta sizeBytes válidos para el dataset.");
  }
  return Object.freeze({
    datasetId,languageTag,datasetLocale:approvedLocale.datasetLocale,
    datasetUrl:pageUrl,license:"CC0-1.0",release:RELEASE,
    publishedName:String(details.name??details.shortDescription??""),
    expectedPackageBytes:Number(details.sizeBytes),
    expectedPackageSha256:typeof details.checksum==="string"?details.checksum.toLowerCase():null,
    filename:details.filename
  });
}
function parseTarOctal(field,label){
  const raw=field.toString("ascii").replace(/\0.*$/u,"").trim();
  if(!raw)return 0;
  if(!/^[0-7]+$/u.test(raw))fail("campo octal TAR inválido: "+label+".");
  const value=Number.parseInt(raw,8);
  if(!Number.isSafeInteger(value)||value<0)fail("tamaño TAR inválido: "+label+".");
  return value;
}
function parseTarText(field,label){
  const end=field.indexOf(0);
  const bytes=end<0?field:field.subarray(0,end);
  try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
  catch{fail("nombre TAR no es UTF-8 válido: "+label+".");}
}
function validateTarHeader(header){
  const expected=parseTarOctal(header.subarray(148,156),"checksum");
  let actual=0;
  for(let i=0;i<header.length;i+=1)actual+=i>=148&&i<156?32:header[i];
  if(actual!==expected)fail("checksum de cabecera TAR incorrecto.");
  const name=parseTarText(header.subarray(0,100),"name");
  const prefix=parseTarText(header.subarray(345,500),"prefix");
  const fullName=prefix?prefix+"/"+name:name;
  const type=String.fromCharCode(header[156]||0);
  const size=parseTarOctal(header.subarray(124,136),"size");
  const normalizedName=type==="5"?fullName.replace(/\/$/u,""):fullName;
  const parts=normalizedName.replaceAll("\\","/").split("/");
  if(normalizedName.startsWith("/")||parts.some(part=>part===".."||part==="."||part==="")){
    fail("ruta insegura en cabecera TAR.");
  }
  return {name:normalizedName,type,size,parts};
}
/** Stream a gzip TAR and retain only <locale>/validated_sentences.tsv. */
export async function extractValidatedSentencesFromTarGz(archivePath,{
  expectedLocale,maxTsvBytes=MAX_TSV_BYTES,maxExpandedBytes=MAX_TAR_EXPANDED_BYTES
}={}){
  if(!safeLocale(expectedLocale))throw new TypeError("expectedLocale debe ser un locale BCP 47.");
  const localeDirectory=expectedLocale.split("-")[0];
  const info=await lstat(archivePath);
  if(info.isSymbolicLink()||!info.isFile()||info.size<=0)fail("archivo TAR-GZ debe ser archivo regular no vacío.");
  const gunzip=createGunzip();
  const source=createReadStream(archivePath);
  source.on("error",error=>gunzip.destroy(error));
  source.pipe(gunzip);
  let pending=Buffer.alloc(0),state="header",remaining=0,padding=0;
  let isTarget=false,targetBuffers=[],targetBytes=0,found=0,totalExpanded=0,finished=false;
  try{
    for await(const chunk of gunzip){
      totalExpanded+=chunk.length;
      if(totalExpanded>maxExpandedBytes)fail("el TAR expandido supera el límite de seguridad.");
      pending=pending.length?Buffer.concat([pending,chunk]):chunk;
      while(true){
        if(state==="header"){
          if(pending.length<512)break;
          const header=pending.subarray(0,512);pending=pending.subarray(512);
          if(header.every(byte=>byte===0)){finished=true;break;}
          const item=validateTarHeader(header);
          if(item.type==="1"||item.type==="2")fail("el TAR contiene enlace duro/simbólico; se rechaza por seguridad.");
          if(["L","K","x","g","S","s","M"].includes(item.type))fail("el TAR usa extensiones no admitidas: "+item.type+".");
          if(item.type==="0"||item.type==="\0"){
            if(item.name.endsWith("/"))fail("entrada TAR regular con sufijo de directorio inválido.");
            const target=item.parts.at(-1)==="validated_sentences.tsv"&&[localeDirectory,expectedLocale].includes(item.parts.at(-2));
            if(target){
              found+=1;
              if(found>1)fail("el TAR contiene más de un validated_sentences.tsv para el locale esperado.");
              if(item.size<=0||item.size>maxTsvBytes)fail("el TSV excede el límite de tamaño permitido.");
            }
            isTarget=target;targetBytes=0;targetBuffers=[];
          }else if(item.type==="5"){
            if(item.size!==0)fail("directorio TAR con tamaño no nulo.");
            isTarget=false;
          }else{
            fail("tipo de entrada TAR no admitido: "+JSON.stringify(item.type)+".");
          }
          remaining=item.size;padding=(512-(item.size%512))%512;
          state=remaining>0?(isTarget?"file":"skip"):"padding";
          if(remaining===0&&padding===0)state="header";
          continue;
        }
        if(state==="file"||state==="skip"){
          if(pending.length===0)break;
          const take=Math.min(pending.length,remaining);
          const piece=pending.subarray(0,take);pending=pending.subarray(take);
          if(state==="file"){
            targetBytes+=piece.length;
            targetBuffers.push(Buffer.from(piece));
          }
          remaining-=take;
          if(remaining===0)state=padding>0?"padding":"header";
          continue;
        }
        if(state==="padding"){
          if(pending.length===0)break;
          const take=Math.min(pending.length,padding);pending=pending.subarray(take);padding-=take;
          if(padding===0)state="header";
          continue;
        }
      }
      if(finished)break;
    }
  }finally{
    source.destroy();
    gunzip.destroy();
  }
  if(found!==1||targetBytes===0)fail("no se encontró un único validated_sentences.tsv para "+expectedLocale+".");
  const output=Buffer.concat(targetBuffers,targetBytes);
  try{new TextDecoder("utf-8",{fatal:true}).decode(output);}
  catch{fail("validated_sentences.tsv contiene UTF-8 inválido.");}
  return Object.freeze({bytes:output,byteLength:output.byteLength,sha256:sha256(output),expandedBytes:totalExpanded});
}
async function ensurePrivateRoot(rootPath=PRIVATE_ROOT){
  try{
    const info=await lstat(rootPath);
    if(info.isSymbolicLink()||!info.isDirectory())fail("workspace privado inseguro.");
  }catch(error){
    if(error?.code!=="ENOENT")throw error;
    await mkdir(rootPath,{recursive:true,mode:0o700});
    const info=await lstat(rootPath);
    if(info.isSymbolicLink()||!info.isDirectory())fail("workspace privado inseguro tras su creación.");
  }
  return realpath(rootPath);
}
async function ensurePrivateDirectory(directory,{privateRoot=PRIVATE_ROOT}={}){
  const root=await ensurePrivateRoot(privateRoot),target=resolve(directory);
  if(!within(root,target))fail("el directorio de salida queda fuera del staging privado.");
  let cursor=root;
  for(const segment of relative(root,target).split(sep).filter(Boolean)){
    cursor=resolve(cursor,segment);
    try{
      const info=await lstat(cursor);
      if(info.isSymbolicLink()||!info.isDirectory())fail("directorio privado con componente no seguro.");
    }catch(error){
      if(error?.code!=="ENOENT")throw error;
      await mkdir(cursor,{mode:0o700});
      const info=await lstat(cursor);
      if(info.isSymbolicLink()||!info.isDirectory())fail("directorio privado inseguro tras su creación.");
    }
  }
  return target;
}
async function writePrivateNew(path,content,{privateRoot=PRIVATE_ROOT}={}){
  const root=await ensurePrivateRoot(privateRoot),target=resolve(path);
  if(!within(root,target))fail("la salida queda fuera del staging privado.");
  let cursor=root;
  for(const segment of relative(root,dirname(target)).split(sep).filter(Boolean)){
    cursor=resolve(cursor,segment);
    try{
      const info=await lstat(cursor);
      if(info.isSymbolicLink()||!info.isDirectory())fail("ruta privada con componente no seguro.");
    }catch(error){
      if(error?.code!=="ENOENT")throw error;
      await mkdir(cursor,{mode:0o700});
      const info=await lstat(cursor);
      if(info.isSymbolicLink()||!info.isDirectory())fail("componente privado inseguro tras su creación.");
    }
  }
  await writeFile(target,content,{encoding:"utf8",flag:"wx",mode:0o600});
}
async function downloadArchive(downloadUrl,destination,{maxBytes,expectedBytes,expectedSha256,fetchImpl=fetch}){
  let url;
  try{url=new URL(downloadUrl);}catch{fail("URL presigned inválida.");}
  if(url.protocol!=="https:"||url.username||url.password)fail("MDC entregó una URL de descarga no HTTPS o con credenciales embebidas.");
  const response=await fetchImpl(url,{redirect:"follow",signal:AbortSignal.timeout(MAX_HTTP_MS)});
  if(!response.ok||!response.body)fail("la descarga del almacenamiento MDC falló con HTTP "+response.status+".");
  const lengthHeader=response.headers.get("content-length");
  if(lengthHeader&&/^\d+$/u.test(lengthHeader)&&Number(lengthHeader)!==expectedBytes){
    fail("Content-Length no coincide con sizeBytes de la API.");
  }
  let received=0;
  const hash=createHash("sha256");
  const meter=new Transform({
    transform(chunk,encoding,callback){
      received+=chunk.length;
      if(received>maxBytes){callback(new Error("la descarga excede --max-download-bytes."));return;}
      hash.update(chunk);callback(null,chunk);
    }
  });
  try{
    await pipeline(Readable.fromWeb(response.body),meter,createWriteStream(destination,{flags:"wx",mode:0o600}));
  }catch(error){throw error;}
  const actualSha=hash.digest("hex");
  if(received!==expectedBytes)fail("bytes recibidos no coinciden con el tamaño anunciado por MDC.");
  if(expectedSha256&&/^[a-f0-9]{64}$/u.test(expectedSha256)&&actualSha!==expectedSha256){
    fail("SHA-256 del paquete descargado no coincide con el checksum de MDC.");
  }
  return Object.freeze({bytes:received,sha256:actualSha});
}
async function requestAuthorizedDownload(datasetId,apiKey){
  return mdcJson("/datasets/"+encodeURIComponent(datasetId)+"/download",{method:"POST",apiKey});
}
function buildHelp(){
  return [
    "DATA-189 — adquisición Common Voice v27 mediante API oficial MDC",
    "MDC_API_KEY=<clave personal> npm --prefix 2 run acquire:common-voice-mdc -- --dataset-id ID --language-tag TAG --confirm-terms-accepted",
    "Requisitos: aceptar los términos en la página web de MDC antes de descargar; crear la API key en Profile > API.",
    "No enviar la API key por chat, no guardarla en GitHub, no publicar paquetes ni datos derivados.",
    "El importador conserva únicamente frases validadas elegibles y un perfil de entrenamiento agregado; nunca audio ni metadatos de hablantes."
  ].join("\n")+"\n";
}
export async function acquireCommonVoiceMdc({
  datasetId,languageTag,maxDownloadBytes=MAX_DEFAULT_DOWNLOAD_BYTES,
  apiKey=process.env.MDC_API_KEY,confirmTermsAccepted=false,
  fetchImpl=fetch,privateRoot=PRIVATE_ROOT
}={}){
  if(typeof datasetId!=="string"||!/^[A-Za-z0-9_-]{8,100}$/u.test(datasetId))fail("datasetId inválido.");
  if(!safeLocale(languageTag))fail("languageTag inválido.");
  if(confirmTermsAccepted!==true)fail("se requiere confirmación de aceptación humana previa de términos MDC.");
  if(typeof apiKey!=="string"||!apiKey.trim())fail("MDC_API_KEY no está configurada.");
  if(!Number.isSafeInteger(maxDownloadBytes)||maxDownloadBytes<1||maxDownloadBytes>20_000_000_000)fail("maxDownloadBytes fuera de rango.");
  assertArea2ExternalDatasetAllowed("mozilla-common-voice","text-import");
  const approvedLocale=await loadApprovedLocale(datasetId,languageTag);
  const apiCall=async(path,method="GET")=>{
    const response=await fetchImpl(buildMdcApiUrl(path),{
      method,headers:{Accept:"application/json",Authorization:"Bearer "+apiKey},
      signal:AbortSignal.timeout(60_000)
    });
    if(!response.ok){
      if(response.status===401)fail("MDC rechazó la API key; revísala en Profile > API.");
      if(response.status===403)fail("MDC no concede descarga: perfil incompleto, términos no aceptados o acceso aún no aprobado.");
      if(response.status===429)fail("MDC aplicó rate-limit/cuota; no reintentar automáticamente.");
      fail("MDC API devolvió HTTP "+response.status+" en "+path+".");
    }
    return response.json();
  };
  const details=await apiCall("/datasets/"+encodeURIComponent(datasetId));
  const croissant=await apiCall("/datasets/"+encodeURIComponent(datasetId)+"/metadata");
  const verified=verifyPublicMetadata(details,croissant,{datasetId,languageTag,approvedLocale});
  if(verified.expectedPackageBytes>maxDownloadBytes){
    fail("el paquete ocupa "+verified.expectedPackageBytes+" bytes y supera el límite configurado de "+maxDownloadBytes+".");
  }
  assertArea2CommonVoiceLocaleAttestation({
    languageTag,datasetUrl:verified.datasetUrl,license:verified.license,release:verified.release
  });
  const download=await apiCall("/datasets/"+encodeURIComponent(datasetId)+"/download","POST");
  const expectedBytes=Number(download.sizeBytes);
  if(!Number.isSafeInteger(expectedBytes)||expectedBytes<=0||expectedBytes>maxDownloadBytes||
     expectedBytes!==verified.expectedPackageBytes||
     download.filename!==verified.filename||!/^application\/(gzip|x-gzip)$/iu.test(download.contentType??"")){
    fail("respuesta de descarga de MDC no concilia tamaño, nombre o tipo MIME con el detalle público.");
  }
  const expectedHash=typeof download.checksum==="string"&&/^[a-f0-9]{64}$/iu.test(download.checksum)
    ?download.checksum.toLowerCase():verified.expectedPackageSha256;
  if(typeof expectedHash!=="string"||!/^[a-f0-9]{64}$/iu.test(expectedHash))fail("MDC no proporcionó un SHA-256 válido del paquete; no se descarga un archivo sin integridad verificable.");
  let expiresAt;
  try{expiresAt=new Date(download.expiresAt);}catch{fail("presigned URL sin expiración válida.");}
  if(!Number.isFinite(expiresAt.valueOf())||expiresAt.valueOf()<=Date.now())fail("URL presigned expirada o inválida.");
  const root=await ensurePrivateRoot(privateRoot);
  const targetDirectory=resolve(root,"mozilla-common-voice",RELEASE,languageTag);
  if(!within(root,targetDirectory))fail("ruta de locale fuera del staging privado.");
  await ensurePrivateDirectory(targetDirectory,{privateRoot});
  const archivePath=resolve(targetDirectory,"."+randomUUID()+".source-package.partial.tar.gz");
  const finalPreparedPath=resolve(targetDirectory,"prepared-training.jsonl");
  const modelPath=resolve(targetDirectory,"character-ngram-profiles.json");
  const reportPath=resolve(targetDirectory,"preparation-report.json");
  try{
    const packageReceipt=await downloadArchive(download.downloadUrl,archivePath,{
      maxBytes:maxDownloadBytes,expectedBytes,expectedSha256:expectedHash,fetchImpl
    });
    const extracted=await extractValidatedSentencesFromTarGz(archivePath,{expectedLocale:approvedLocale.datasetLocale});
    const tsv=new TextDecoder("utf-8",{fatal:true}).decode(extracted.bytes);
    const sourceTsvRows=tsv.split(/\r?\n/u).slice(1).filter(line=>line.length>0).length;
    const rows=parseCommonVoiceValidatedSentencesTsv(tsv,{
      language:languageTag,datasetVersion:RELEASE,
      sourceNamespace:datasetId,sourceUrl:verified.datasetUrl
    });
    if(rows.length===0)fail("no hay filas elegibles: is_used=true y clips_count>=1.");
    if(sourceTsvRows<rows.length)fail("el parser aceptó más frases que filas presentes en el TSV fuente.");
    const catalog=await loadArea2SourceCorpusTargetCatalog();
    const prepared=prepareExternalTrainingRecords(rows,{
      datasetId:"mozilla-common-voice",datasetVersion:RELEASE,allowAttribution:false,catalog
    });
    if(prepared.accepted.length===0)fail("ninguna frase elegible pasó la preparación y validación de DATA-30.");
    assertArea2CommonVoicePreparedRecords(prepared.accepted);
    const model=trainCharacterNgramProfiles(prepared.accepted);
    model.datasets=["mozilla-common-voice@"+RELEASE+"/"+languageTag];
    model.licenses=["cc0-1.0"];
    model.trainingOnly=true;
    model.sourceLocale=approvedLocale.datasetLocale;
    model.sourceModelScope="provisional-base-language-surface-profile";
    await writePrivateNew(finalPreparedPath,prepared.accepted.map(item=>JSON.stringify(item)).join("\n")+"\n",{privateRoot});
    await writePrivateNew(modelPath,JSON.stringify(model,null,2)+"\n",{privateRoot});
    const report={
      schemaVersion:"1.0.0",
      reportId:"DATA189-COMMON-VOICE-MDC-ACQUISITION",
      datasetId,datasetVersion:RELEASE,datasetName:verified.publishedName,
      datasetUrl:verified.datasetUrl,license:"CC0-1.0",datasetLocale:approvedLocale.datasetLocale,
      targetLanguageTag:languageTag,baseLanguage:prepared.accepted[0].baseLanguage,
      downloadedPackageBytes:packageReceipt.bytes,downloadedPackageSha256:packageReceipt.sha256,
      extractedTsvBytes:extracted.byteLength,extractedTsvSha256:extracted.sha256,
      sourceCandidateRows:sourceTsvRows,
      rowsExcludedByProviderFlags:sourceTsvRows-rows.length,
      eligibleSentenceRows:rows.length,acceptedTrainingRecords:prepared.accepted.length,
      rejectedRecords:prepared.rejected.length,duplicateTexts:prepared.duplicates.length,
      rowFilter:{is_used:true,clips_count:">=1",importedColumn:"sentence"},
      excludedFields:["sentence_id","variant","sentence_domain","source","is_used","clips_count","client_id","path","age","gender","accents","audio"],
      audioIncluded:false,speakerIdentifiersIncluded:false,demographicMetadataIncluded:false,
      textIncludedInReport:false,packageRetained:false,rawTsvRetained:false,
      modelBaseLanguageCount:Object.keys(model.languages).length,
      provisionallyTrainedBaseLanguages:Object.entries(model.languages).filter(([,profile])=>profile.status==="trained-provisional").map(([language])=>language),
      lowVolumeBaseLanguages:Object.entries(model.languages).filter(([,profile])=>profile.status!=="trained-provisional").map(([language])=>language),
      trainingDocuments:model.trainingDocuments,holdoutDocuments:model.holdoutDocuments,
      holdoutEvaluation:model.holdoutEvaluation,
      modelType:model.modelType,modelPurpose:model.purpose,
      preparedPath:finalPreparedPath,modelPath,reportPath,
      privateStaging:true,trainingOnly:true,
      data30InventoryEffect:"none",originalWrittenCorpusEffect:"none",
      productRuntimeIntake:false,gateEffect:"none"
    };
    await writePrivateNew(reportPath,JSON.stringify(report,null,2)+"\n",{privateRoot});
    return Object.freeze(report);
  }finally{
    await rm(archivePath,{force:true});
  }
}
export async function main(argv=process.argv.slice(2)){
  const args=parseArguments(argv);
  if(args.help){process.stdout.write(buildHelp());return 0;}
  const report=await acquireCommonVoiceMdc({
    ...args,apiKey:process.env.MDC_API_KEY,confirmTermsAccepted:args.confirmTermsAccepted
  });
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
  return 0;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:"Error DATA-189 desconocido.")+"\n");
    process.exitCode=1;
  });
}
