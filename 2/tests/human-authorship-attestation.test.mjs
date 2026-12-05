import test from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildHumanAuthorshipSigningPayload,
  loadCreatorTrustStore,
  verifyHumanAuthorshipDeclaration
} from "../scripts/human-authorship-attestation.mjs";
import { signHumanAuthorshipDeclaration } from "../scripts/sign-human-authorship-declaration.mjs";

const creatorReference="internal-creator:attestation-test";
const keyId="creator-attestation-test-2026";
const keyPair=generateKeyPairSync("ed25519");
const privateKeyPem=keyPair.privateKey.export({type:"pkcs8",format:"pem"});
const publicKeyPem=keyPair.publicKey.export({type:"spki",format:"pem"});
const RESOURCE_BINDING={
  resourceId:"resource-attestation-test-en-literary",
  family:"literary-corpus",
  languageTag:"en",
  sha256:"a".repeat(64)
};
function unsignedDeclaration(overrides={}){
  return {
    schemaVersion:"1.0.0",
    classification:"human-original",
    humanAuthored:true,
    aiAssistance:"none",
    creatorReference,
    declarationReference:"internal-authorship-declaration:test-v1",
    declaredAt:"2026-12-01T00:00:00.000Z",
    ...overrides
  };
}
function signedDeclaration(overrides={}){
  const value=unsignedDeclaration(overrides);
  const signature=sign(
    null,
    Buffer.from(JSON.stringify(buildHumanAuthorshipSigningPayload(value,RESOURCE_BINDING)),"utf8"),
    keyPair.privateKey
  ).toString("base64");
  return {
    ...value,
    signature:{algorithm:"Ed25519",keyId,valueBase64:signature}
  };
}
function trustStore(overrides={}){
  return {
    schemaVersion:"1.0.0",
    storeId:"motor-literario/data30-creator-trust-store",
    keys:[{
      keyId,
      role:"creator",
      algorithm:"Ed25519",
      creatorReference,
      status:"active",
      validFrom:"2026-01-01T00:00:00.000Z",
      validUntil:"2030-01-01T00:00:00.000Z",
      publicKeyPem,
      ...overrides
    }]
  };
}
async function fixture(t){
  const root=await mkdtemp(join(tmpdir(),"data30-attestation-"));
  await import("node:fs/promises").then(fs=>fs.mkdir(join(root,"authority"),{recursive:true}));
  t.after(()=>rm(root,{recursive:true,force:true}));
  return root;
}

test("verifica una declaración Ed25519 contra una clave pública de creador confiada",()=>{
  const result=verifyHumanAuthorshipDeclaration(signedDeclaration(),creatorReference,trustStore(),RESOURCE_BINDING);
  assert.equal(result.status,"signature-verified-by-trusted-key");
  assert.equal(result.declaration.signature.algorithm,"Ed25519");
  assert.equal(result.declaration.creatorReference,creatorReference);
});

test("rechaza una declaración cuyo contenido cambió después de firmarse",()=>{
  const declaration=signedDeclaration({declarationReference:"internal-authorship-declaration:original"});
  declaration.declarationReference="internal-authorship-declaration:altered";
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(declaration,creatorReference,trustStore(),RESOURCE_BINDING),
    /firma Ed25519.*no es válida/u
  );
});

test("rechaza una firma de clave no inscrita",()=>{
  const declaration=signedDeclaration();
  declaration.signature.keyId="creator-not-trusted";
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(declaration,creatorReference,trustStore(),RESOURCE_BINDING),
    /previamente confiada/u
  );
});

test("rechaza reutilizar una firma en otro recurso o después de cambiar sus bytes",()=>{
  const declaration=signedDeclaration();
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(declaration,creatorReference,trustStore(),{
      ...RESOURCE_BINDING,
      resourceId:"another-resource"
    }),
    /firma Ed25519.*no es válida/u
  );
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(declaration,creatorReference,trustStore(),{
      ...RESOURCE_BINDING,
      sha256:"b".repeat(64)
    }),
    /firma Ed25519.*no es válida/u
  );
});

test("rechaza una clave inscrita para otro creador o fuera de vigencia",()=>{
  const declaration=signedDeclaration();
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(declaration,creatorReference,trustStore({creatorReference:"internal-creator:someone-else"}),RESOURCE_BINDING),
    /previamente confiada/u
  );
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(declaration,creatorReference,trustStore({validUntil:"2026-11-30T00:00:00.000Z"}),RESOURCE_BINDING),
    /no está vigente/u
  );
});

test("rechaza firmas Base64 truncadas y algoritmos distintos de Ed25519",()=>{
  const broken=signedDeclaration();
  broken.signature.valueBase64="AAAA";
  assert.throws(()=>verifyHumanAuthorshipDeclaration(broken,creatorReference,trustStore(),RESOURCE_BINDING),/codificación Base64 inválida/u);
  const other=signedDeclaration();
  other.signature.algorithm="RSA";
  assert.throws(()=>verifyHumanAuthorshipDeclaration(other,creatorReference,trustStore(),RESOURCE_BINDING),/firma Ed25519 completa/u);
});

test("rechaza un trust store con claves duplicadas o claves públicas que no son Ed25519",()=>{
  const duplicate=trustStore();
  duplicate.keys.push({...duplicate.keys[0]});
  assert.throws(()=>verifyHumanAuthorshipDeclaration(signedDeclaration(),creatorReference,duplicate,RESOURCE_BINDING),/inválida o duplicada/u);
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(signedDeclaration(),creatorReference,trustStore({
      publicKeyPem:generateKeyPairSync("rsa",{modulusLength:2048}).publicKey.export({type:"spki",format:"pem"})
    }),RESOURCE_BINDING),
    /solo acepta claves públicas Ed25519/u
  );
  assert.throws(
    ()=>verifyHumanAuthorshipDeclaration(signedDeclaration(),creatorReference,trustStore({
      publicKeyPem:privateKeyPem
    }),RESOURCE_BINDING),
    /único bloque PEM PUBLIC KEY SPKI; no admite claves privadas/u
  );
});

test("carga el trust store solo desde archivo privado regular del workspace",async t=>{
  const root=await fixture(t);
  const path=join(root,"authority","creator-trust-store.json");
  await writeFile(path,JSON.stringify(trustStore()),"utf8");
  const loaded=await loadCreatorTrustStore(root);
  assert.equal(verifyHumanAuthorshipDeclaration(signedDeclaration(),creatorReference,loaded,RESOURCE_BINDING).status,"signature-verified-by-trusted-key");
});

test("la utilidad firma resource.json local sin guardar ni incluir la clave privada",async t=>{
  const root=await fixture(t);
  const resourcePath=join(root,"resource.json");
  const privateKeyPath=join(root,"creator-private.pem");
  const outputPath=join(root,"resource.signed.json");
  const documentsPath=join(root,"documents.jsonl");
  const documentBytes=Buffer.from('{"documentId":"test-1","text":"An original test passage."}\n',"utf8");
  const resourceBinding={
    resourceId:"resource-signing-tool-test",
    family:"literary-corpus",
    languageTag:"en",
    sha256:createHash("sha256").update(documentBytes).digest("hex")
  };
  const resource={
    ...resourceBinding,
    creatorReference,
    authorshipDeclaration:unsignedDeclaration()
  };
  await writeFile(resourcePath,JSON.stringify(resource,null,2),"utf8");
  await writeFile(documentsPath,documentBytes);
  await writeFile(privateKeyPath,privateKeyPem,{mode:0o600});
  const report=await signHumanAuthorshipDeclaration({
    resourcePath,documentsPath,privateKeyPath,keyId,outputPath
  });
  assert.equal(report.status,"signature-created-not-verified");
  assert.equal(report.privateKeyPersisted,false);
  assert.equal(report.trustStoreVerificationRequired,true);
  const output=JSON.parse(await readFile(outputPath,"utf8"));
  assert.equal(output.authorshipDeclaration.signature.keyId,keyId);
  assert.equal(output.authorshipDeclaration.signature.algorithm,"Ed25519");
  const loaded=trustStore();
  assert.equal(
    verifyHumanAuthorshipDeclaration(output.authorshipDeclaration,creatorReference,loaded,resourceBinding).status,
    "signature-verified-by-trusted-key"
  );
  assert.equal(JSON.stringify(output).includes(privateKeyPem),false);
});

test("la utilidad no sobreescribe salidas ni firma una declaración ya firmada",async t=>{
  const root=await fixture(t);
  const resourcePath=join(root,"resource.json");
  const privateKeyPath=join(root,"creator-private.pem");
  const outputPath=join(root,"resource.signed.json");
  await writeFile(privateKeyPath,privateKeyPem,{mode:0o600});
  const documentsPath=join(root,"documents.jsonl");
  const documentBytes=Buffer.from('{"documentId":"test-1","text":"An original test passage."}\n',"utf8");
  await writeFile(documentsPath,documentBytes);
  await writeFile(resourcePath,JSON.stringify({
    resourceId:"resource-signing-tool-test",
    family:"literary-corpus",
    languageTag:"en",
    creatorReference,
    authorshipDeclaration:unsignedDeclaration()
  }),"utf8");
  await writeFile(outputPath,"keep");
  await assert.rejects(
    signHumanAuthorshipDeclaration({resourcePath,documentsPath,privateKeyPath,keyId,outputPath}),
    {code:"EEXIST"}
  );
  const signed=await signHumanAuthorshipDeclaration({
    resourcePath,documentsPath,privateKeyPath,keyId,outputPath:join(root,"new.signed.json")
  });
  const signedResource=JSON.parse(await readFile(signed.output,"utf8"));
  await writeFile(resourcePath,JSON.stringify(signedResource),"utf8");
  await assert.rejects(
    signHumanAuthorshipDeclaration({resourcePath,documentsPath,privateKeyPath,keyId,outputPath:join(root,"second.signed.json")}),
    /ya contiene una firma/u
  );
});
