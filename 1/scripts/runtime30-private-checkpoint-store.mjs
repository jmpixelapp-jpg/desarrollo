#!/usr/bin/env node
/**
 * Encrypted transport for private RUNTIME-30 checkpoints.
 * The remote endpoint stores only AES-256-GCM ciphertext; plaintext is written
 * to a mode-0600 file outside the repository and remains transient on the runner.
 */
import {createCipheriv,createDecipheriv,createHash,randomBytes} from "node:crypto";
import {gzipSync,gunzipSync} from "node:zlib";
import {access,lstat,mkdir,readFile,realpath,rename,rm,writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

export const RUNTIME30_CHECKPOINT_ENVELOPE_SCHEMA="runtime30-encrypted-checkpoint-envelope/2";
const AAD="RUNTIME30-PRIVATE-CHECKPOINT/1";
const MAX_COMPRESSED_BYTES=50*1024*1024;
const MAX_PLAINTEXT_BYTES=128*1024*1024;
const MAX_ENVELOPE_BYTES=Math.ceil(MAX_COMPRESSED_BYTES*4/3)+16_384;
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..","..");

function sha256(value){return createHash("sha256").update(value).digest("hex");}
function requiredKey(value){
  if(typeof value!=="string"||!value)throw new Error("RUNTIME30_CHECKPOINT_ENCRYPTION_KEY is required.");
  const key=Buffer.from(value,"base64");
  if(key.length!==32)throw new Error("RUNTIME30_CHECKPOINT_ENCRYPTION_KEY must be base64 for exactly 32 random bytes.");
  return key;
}
function validateEndpoint(value){
  let url;
  try{url=new URL(value);}catch{throw new Error("RUNTIME30_CHECKPOINT_STORE_URL must be a valid HTTPS URL.");}
  if(url.protocol!=="https:")throw new Error("RUNTIME30 checkpoint storage requires HTTPS.");
  if(url.username||url.password||url.hash)throw new Error("Checkpoint endpoint URL cannot contain credentials or a fragment.");
  return url.toString();
}
export function encryptRuntime30Checkpoint(plaintext,keyBase64){
  if(typeof plaintext!=="string"||Buffer.byteLength(plaintext,"utf8")>MAX_PLAINTEXT_BYTES)throw new Error("Checkpoint plaintext is invalid or exceeds the 128 MiB safety limit.");
  JSON.parse(plaintext);
  const compressed=gzipSync(Buffer.from(plaintext,"utf8"),{level:6});
  if(compressed.length>MAX_COMPRESSED_BYTES)throw new Error("Compressed checkpoint exceeds the 50 MiB transport limit.");
  const key=requiredKey(keyBase64),nonce=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",key,nonce);
  cipher.setAAD(Buffer.from(AAD,"utf8"));
  const ciphertext=Buffer.concat([cipher.update(compressed),cipher.final()]);
  const envelope={
    schema:RUNTIME30_CHECKPOINT_ENVELOPE_SCHEMA,
    algorithm:"AES-256-GCM",
    compression:"gzip",
    aad:AAD,
    plaintextSha256:sha256(Buffer.from(plaintext,"utf8")),
    nonce:nonce.toString("base64"),
    tag:cipher.getAuthTag().toString("base64"),
    ciphertextSha256:sha256(ciphertext),
    ciphertext:ciphertext.toString("base64")
  };
  return JSON.stringify(envelope)+"\n";
}
export function decryptRuntime30Checkpoint(envelopeText,keyBase64){
  if(typeof envelopeText!=="string"||Buffer.byteLength(envelopeText,"utf8")>MAX_ENVELOPE_BYTES)throw new Error("Encrypted checkpoint envelope is invalid or too large.");
  let envelope;
  try{envelope=JSON.parse(envelopeText);}catch{throw new Error("Encrypted checkpoint envelope is not valid JSON.");}
  if(envelope?.schema!==RUNTIME30_CHECKPOINT_ENVELOPE_SCHEMA||envelope.algorithm!=="AES-256-GCM"||envelope.compression!=="gzip"||envelope.aad!==AAD||
     typeof envelope.nonce!=="string"||typeof envelope.tag!=="string"||typeof envelope.ciphertext!=="string"||
     !/^[a-f0-9]{64}$/u.test(envelope.plaintextSha256??"")||! /^[a-f0-9]{64}$/u.test(envelope.ciphertextSha256??""))throw new Error("Encrypted checkpoint envelope metadata is invalid.");
  const ciphertext=Buffer.from(envelope.ciphertext,"base64");
  if(ciphertext.length>MAX_COMPRESSED_BYTES||sha256(ciphertext)!==envelope.ciphertextSha256)throw new Error("Encrypted checkpoint ciphertext digest mismatch.");
  const nonce=Buffer.from(envelope.nonce,"base64"),tag=Buffer.from(envelope.tag,"base64");
  if(nonce.length!==12||tag.length!==16)throw new Error("Encrypted checkpoint nonce or authentication tag is invalid.");
  const decipher=createDecipheriv("aes-256-gcm",requiredKey(keyBase64),nonce);
  decipher.setAAD(Buffer.from(AAD,"utf8"));
  decipher.setAuthTag(tag);
  let compressed;
  try{compressed=Buffer.concat([decipher.update(ciphertext),decipher.final()]);}
  catch{throw new Error("Checkpoint authentication failed: wrong key or modified ciphertext.");}
  if(compressed.length>MAX_COMPRESSED_BYTES)throw new Error("Decrypted compressed checkpoint exceeds the transport limit.");
  let plaintextBytes;
  try{plaintextBytes=gunzipSync(compressed,{maxOutputLength:MAX_PLAINTEXT_BYTES});}
  catch{throw new Error("Checkpoint decompression failed or exceeded the 128 MiB safety limit.");}
  if(sha256(plaintextBytes)!==envelope.plaintextSha256)throw new Error("Decompressed checkpoint digest mismatch.");
  const plaintext=plaintextBytes.toString("utf8");
  try{JSON.parse(plaintext);}catch{throw new Error("Decrypted checkpoint is not valid JSON.");}
  return plaintext;
}
async function writePrivateFile(outputPath,content){
  const absolute=path.resolve(outputPath);
  if(path.relative(ROOT,absolute)===""||(!path.relative(ROOT,absolute).startsWith(".."+path.sep)&&path.relative(ROOT,absolute)!==".."&&!path.isAbsolute(path.relative(ROOT,absolute)))){
    throw new Error("Decrypted checkpoint output must remain outside the Git repository.");
  }
  const directory=path.dirname(absolute);
  await mkdir(directory,{recursive:true,mode:0o700});
  const [rootReal,directoryReal,directoryStat]=await Promise.all([realpath(ROOT),realpath(directory),lstat(directory)]);
  const realRelative=path.relative(rootReal,directoryReal);
  if(!directoryStat.isDirectory()||directoryStat.isSymbolicLink()||realRelative===""||
     (realRelative!==".."&&!realRelative.startsWith(".."+path.sep)&&!path.isAbsolute(realRelative))){
    throw new Error("Decrypted checkpoint directory must be a real directory outside the Git repository.");
  }
  const temporary=absolute+".tmp-"+process.pid;
  try{await writeFile(temporary,content,{encoding:"utf8",flag:"wx",mode:0o600});await rename(temporary,absolute);}
  catch(error){await rm(temporary,{force:true});throw error;}
}
function authHeaders(token,extra={}){
  if(typeof token!=="string"||token.length<16)throw new Error("RUNTIME30_CHECKPOINT_STORE_TOKEN is required.");
  return {authorization:"Bearer "+token,...extra};
}
function githubContentsRepository(endpoint){
  const url=new URL(endpoint);
  const match=/^\/repos\/([^/]+)\/([^/]+)\/contents\/.+/u.exec(url.pathname);
  if(url.hostname!=="api.github.com"||!match)return null;
  return {owner:decodeURIComponent(match[1]),repository:decodeURIComponent(match[2])};
}
async function assertPrivateGitHubRepository(endpoint,token,fetchImpl){
  const target=githubContentsRepository(endpoint);
  if(!target)return;
  const url="https://api.github.com/repos/"+encodeURIComponent(target.owner)+"/"+encodeURIComponent(target.repository);
  const response=await fetchImpl(url,{method:"GET",headers:githubHeaders(token)});
  if(!response.ok)throw new Error("Private checkpoint repository verification failed with HTTP "+response.status+".");
  let repository;
  try{repository=await response.json();}catch{throw new Error("Private checkpoint repository metadata is invalid.");}
  if(repository?.private!==true)throw new Error("RUNTIME-30 checkpoint repository must be verified private; refusing transfer.");
}
function githubHeaders(token,extra={}){
  return authHeaders(token,{"accept":"application/vnd.github+json","x-github-api-version":"2022-11-28",...extra});
}
export async function pullRuntime30Checkpoint({url,token,key,outputPath,fetchImpl=fetch}){
  const endpoint=validateEndpoint(url);
  const githubContents=githubContentsRepository(endpoint)!==null;
  await assertPrivateGitHubRepository(endpoint,token,fetchImpl);
  const pullHeaders=githubContents
    ?authHeaders(token,{"accept":"application/vnd.github.raw+json","x-github-api-version":"2022-11-28"})
    :authHeaders(token,{accept:"application/json"});
  const response=await fetchImpl(endpoint,{method:"GET",headers:pullHeaders});
  if(response.status===404||response.status===204)return Object.freeze({found:false});
  if(!response.ok)throw new Error("Private checkpoint download failed with HTTP "+response.status+".");
  const encryptedPayload=await response.text();
  const plaintext=decryptRuntime30Checkpoint(encryptedPayload,key);
  await writePrivateFile(outputPath,plaintext);
  return Object.freeze({found:true,sha256:sha256(plaintext),bytes:Buffer.byteLength(plaintext,"utf8")});
}
export async function pushRuntime30Checkpoint({url,token,key,inputPath,fetchImpl=fetch}){
  const endpoint=validateEndpoint(url);
  const plaintext=await readFile(inputPath,"utf8");
  const encrypted=encryptRuntime30Checkpoint(plaintext,key);
  if(githubContentsRepository(endpoint)!==null){
    await assertPrivateGitHubRepository(endpoint,token,fetchImpl);
    const current=await fetchImpl(endpoint,{method:"GET",headers:githubHeaders(token)});
    let existingSha;
    if(current.ok){
      const record=await current.json();
      if(typeof record?.sha!=="string")throw new Error("GitHub private checkpoint response has no blob SHA.");
      existingSha=record.sha;
    }else if(current.status!==404){
      throw new Error("Private checkpoint lookup before update failed with HTTP "+current.status+".");
    }
    const body={message:"RUNTIME-30 encrypted multi-engine checkpoint bundle update",content:Buffer.from(encrypted,"utf8").toString("base64"),branch:"main",...(existingSha?{sha:existingSha}:{})};
    const response=await fetchImpl(endpoint,{method:"PUT",headers:githubHeaders(token,{"content-type":"application/json"}),body:JSON.stringify(body)});
    if(!response.ok)throw new Error("Private GitHub checkpoint update failed with HTTP "+response.status+".");
  }else{
    const response=await fetchImpl(endpoint,{method:"PUT",headers:authHeaders(token,{"content-type":"application/json","accept":"application/json"}),body:encrypted});
    if(!response.ok)throw new Error("Private checkpoint upload failed with HTTP "+response.status+".");
  }
  return Object.freeze({uploaded:true,sha256:sha256(plaintext),bytes:Buffer.byteLength(plaintext,"utf8")});
}
function parseArgs(args){
  const [operation,...rest]=args,values=new Map();
  if(operation!=="pull"&&operation!=="push")throw new Error("Usage: runtime30-private-checkpoint-store.mjs pull --output=PATH | push --input=PATH");
  for(const item of rest){
    const match=/^--(input|output)=(.*)$/u.exec(item);
    if(!match||values.has(match[1])||!match[2])throw new Error("Invalid or duplicate checkpoint-store option: "+item);
    values.set(match[1],match[2]);
  }
  const key=operation==="pull"?"output":"input";
  if(!values.has(key))throw new Error("Missing --"+key+"=PATH.");
  return {operation,path:values.get(key)};
}
async function main(){
  const parsed=parseArgs(process.argv.slice(2));
  const config={url:process.env.RUNTIME30_CHECKPOINT_STORE_URL,token:process.env.RUNTIME30_CHECKPOINT_STORE_TOKEN,key:process.env.RUNTIME30_CHECKPOINT_ENCRYPTION_KEY};
  if(parsed.operation==="pull"){
    const result=await pullRuntime30Checkpoint({...config,outputPath:parsed.path});
    process.stdout.write(JSON.stringify({operation:"pull",...result})+"\n");
  }else{
    const result=await pushRuntime30Checkpoint({...config,inputPath:parsed.path});
    process.stdout.write(JSON.stringify({operation:"push",...result})+"\n");
  }
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  main().catch(error=>{process.stderr.write(JSON.stringify({code:"RUNTIME30_CHECKPOINT_STORE_FAILED",message:String(error?.message??error)})+"\n");process.exitCode=1;});
}
