#!/usr/bin/env node
import { createHash, createPrivateKey, sign } from "node:crypto";
import { lstat, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildHumanAuthorshipSigningPayload } from "./human-authorship-attestation.mjs";

const INTERNAL_REFERENCE=/^internal-[A-Za-z0-9._:-]{3,200}$/u;
const KEY_ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/u;
const MAX_RESOURCE_BYTES=1024*1024;
const MAX_PRIVATE_KEY_BYTES=16*1024;

function canonicalTimestamp(value){
  if(typeof value!=="string")return false;
  const parsed=new Date(value);
  return Number.isFinite(parsed.getTime())&&parsed.toISOString()===value;
}
function payloadOf(declaration){
  return {
    schemaVersion:declaration.schemaVersion,
    classification:declaration.classification,
    humanAuthored:declaration.humanAuthored,
    aiAssistance:declaration.aiAssistance,
    creatorReference:declaration.creatorReference,
    declarationReference:declaration.declarationReference,
    declaredAt:declaration.declaredAt
  };
}
async function readRegularLocalFile(path,label,maxBytes){
  const absolute=resolve(path);
  const info=await lstat(absolute);
  if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>maxBytes){
    throw new Error(label+" debe ser archivo regular local y estar dentro del límite.");
  }
  return await readFile(absolute);
}

export async function signHumanAuthorshipDeclaration({
  resourcePath,
  documentsPath,
  privateKeyPath,
  keyId,
  outputPath
}={}){
  if(!resourcePath||!documentsPath||!privateKeyPath||!outputPath||!KEY_ID.test(keyId??"")){
    throw new TypeError("Se requieren --resource, --private-key, --key-id y --output válidos.");
  }
  const resourceBytes=await readRegularLocalFile(resourcePath,"resource.json",MAX_RESOURCE_BYTES);
  let resource;
  try{resource=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(resourceBytes));}
  catch{throw new Error("resource.json no contiene JSON UTF-8 válido.");}
  const declaration=resource?.authorshipDeclaration;
  const creatorReference=resource?.creatorReference;
  if(!declaration||typeof declaration!=="object"||Array.isArray(declaration)||
     declaration.schemaVersion!=="1.0.0"||
     declaration.classification!=="human-original"||
     declaration.humanAuthored!==true||
     declaration.aiAssistance!=="none"||
     !INTERNAL_REFERENCE.test(creatorReference??"")||
     declaration.creatorReference!==creatorReference||
     !INTERNAL_REFERENCE.test(declaration.declarationReference??"")||
     !canonicalTimestamp(declaration.declaredAt)){
    throw new Error("resource.json debe contener una declaración human-original válida antes de firmar.");
  }
  if(declaration.signature?.valueBase64){
    throw new Error("La declaración ya contiene una firma; no se sobrescribe ni se vuelve a firmar.");
  }
  const documentBytes=await readRegularLocalFile(documentsPath,"documents.jsonl",64*1024*1024);
  const resourceBinding={
    resourceId:resource.resourceId,
    family:resource.family,
    languageTag:resource.languageTag,
    sha256:createHash("sha256").update(documentBytes).digest("hex")
  };
  const keyBytes=await readRegularLocalFile(privateKeyPath,"La clave privada Ed25519",MAX_PRIVATE_KEY_BYTES);
  let privateKey;
  try{privateKey=createPrivateKey(keyBytes);}
  catch{throw new Error("No se pudo leer la clave privada Ed25519 local.");}
  if(privateKey.type!=="private"||privateKey.asymmetricKeyType!=="ed25519"){
    throw new Error("La clave privada debe ser Ed25519.");
  }
  const payload=Buffer.from(JSON.stringify(buildHumanAuthorshipSigningPayload(declaration,resourceBinding)),"utf8");
  const signature=sign(null,payload,privateKey).toString("base64");
  const signedResource={
    ...resource,
    authorshipDeclaration:{
      ...declaration,
      signature:{algorithm:"Ed25519",keyId,valueBase64:signature}
    }
  };
  const output=resolve(outputPath);
  await writeFile(output,JSON.stringify(signedResource,null,2)+"\n",{encoding:"utf8",flag:"wx",mode:0o600});
  return Object.freeze({
    status:"signature-created-not-verified",
    algorithm:"Ed25519",
    keyId,
    creatorReference,
    output,
    privateKeyPersisted:false,
    trustStoreVerificationRequired:true
  });
}

function parseArguments(argv){
  const values=Object.create(null);
  const names=new Set(["--resource","--documents","--private-key","--key-id","--output"]);
  for(let index=0;index<argv.length;index+=1){
    const token=argv[index];
    if(token==="--help"||token==="-h")return {help:true};
    if(!names.has(token)||Object.hasOwn(values,token))throw new Error("Argumento no reconocido o repetido: "+token);
    const value=argv[index+1];
    if(typeof value!=="string"||!value||value.startsWith("--"))throw new Error("Falta el valor de "+token+".");
    values[token]=value;
    index+=1;
  }
  for(const name of names)if(!values[name])throw new Error("Falta la opción "+name+".");
  return {
    help:false,
    resourcePath:values["--resource"],
    documentsPath:values["--documents"],
    privateKeyPath:values["--private-key"],
    keyId:values["--key-id"],
    outputPath:values["--output"]
  };
}
export async function main(argv=process.argv.slice(2)){
  const args=parseArguments(argv);
  if(args.help){
    process.stdout.write([
      "Firma local de una declaración de autoría DATA-30 con Ed25519.",
      "Uso: node 2/scripts/sign-human-authorship-declaration.mjs --resource resource.json --documents documents.jsonl --private-key autor-ed25519.pem --key-id CREATOR_KEY_ID --output resource.signed.json",
      "La clave privada se lee localmente y no se copia al workspace ni al repositorio.",
      "El resultado solo confirma creación de la firma; el preflight la verifica contra authority/creator-trust-store.json."
    ].join("\n")+"\n");
    return 0;
  }
  const report=await signHumanAuthorshipDeclaration(args);
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
  return 0;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
