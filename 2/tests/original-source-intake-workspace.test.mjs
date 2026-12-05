import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prepareOriginalSourceIntake } from "../scripts/prepare-original-source-intake.mjs";
import { auditOriginalSourceIntake, auditExitCode, readRegularFile } from "../scripts/audit-original-source-intake.mjs";
import { buildHumanAuthorshipSigningPayload } from "../scripts/human-authorship-attestation.mjs";

const LANGUAGES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];
const CREATOR_REFERENCE = "internal-creator:team-a";
const CREATOR_KEY_ID = "creator-team-a-2026";
const CREATOR_KEY_PAIR = generateKeyPairSync("ed25519");
const CREATOR_TRUST_STORE = {
  schemaVersion:"1.0.0",
  storeId:"motor-literario/data30-creator-trust-store",
  keys:[{
    keyId:CREATOR_KEY_ID,
    role:"creator",
    algorithm:"Ed25519",
    creatorReference:CREATOR_REFERENCE,
    status:"active",
    validFrom:"2026-01-01T00:00:00.000Z",
    validUntil:"2030-01-01T00:00:00.000Z",
    publicKeyPem:CREATOR_KEY_PAIR.publicKey.export({type:"spki",format:"pem"})
  }]
};
function signedAuthorshipDeclaration({creatorReference=CREATOR_REFERENCE, declarationReference="internal-human-authorship-declaration:team-a-v1", aiAssistance="none", resourceBinding}={}){
  const declaration={
    schemaVersion:"1.0.0",
    classification:"human-original",
    humanAuthored:true,
    aiAssistance,
    creatorReference,
    declarationReference,
    declaredAt:"2026-12-01T00:00:00.000Z"
  };
  const payload=Buffer.from(JSON.stringify(buildHumanAuthorshipSigningPayload(declaration,resourceBinding)),"utf8");
  return {
    ...declaration,
    signature:{
      algorithm:"Ed25519",
      keyId:CREATOR_KEY_ID,
      valueBase64:sign(null,payload,CREATOR_KEY_PAIR.privateKey).toString("base64")
    }
  };
}
async function installCreatorTrustStore(workspace){
  await writeFile(
    join(workspace,"authority","creator-trust-store.json"),
    JSON.stringify(CREATOR_TRUST_STORE,null,2)+"\n",
    "utf8"
  );
}

async function createArea1Fixture(root) {
  const packRoot=join(root,"data","own-language-packs");
  await mkdir(packRoot,{recursive:true});
  const packages=[];
  const tagsByLanguage=new Map(LANGUAGES.map(code=>[code,[code]]));
  for(let index=0;index<67;index+=1){
    const language=LANGUAGES[index%LANGUAGES.length];
    tagsByLanguage.get(language).push(language+"-x-"+String(index+1));
  }
  for(const language of LANGUAGES){
    const manifestPath="packages/"+language+"/manifest.json";
    const manifestDirectory=join(packRoot,"packages",language);
    await mkdir(manifestDirectory,{recursive:true});
    await writeFile(join(manifestDirectory,"manifest.json"),JSON.stringify({
      schemaVersion:"1.0.0",baseLanguage:language,
      targetVariantTags:tagsByLanguage.get(language),resources:[]
    }),"utf8");
    packages.push({baseLanguage:language,manifestPath});
  }
  await writeFile(join(packRoot,"registry.json"),JSON.stringify({
    schemaVersion:"1.0.0",registryId:"OWN-LANGUAGE-PACKS-30",
    requiredLanguageCount:30,packages
  }),"utf8");
  return {root,tagsByLanguage};
}

function sourceRows({
  variantTag="en",
  prefix="original-en",
  sharedSourceId=null,
  sharedText=null,
  textMarker=""
}={}){
  const values=[
    {partition:"development",genre:"narrative-prose",text:"An original project-authored account begins beside the old station."},
    {partition:"validation",genre:"personal-chronicle",text:"A second original account follows the quiet road toward the harbor."},
    {partition:"test",genre:"narrative-prose",text:"The third original account records a different evening at the station."}
  ];
  return values.map((item,index)=>{
    const documentId=prefix+"-doc-"+(index+1);
    return {
      schemaVersion:"1.0.0",
      documentId,
      sourceId:index===0&&sharedSourceId?sharedSourceId:prefix+"-source-"+(index+1),
      sourceOwnerId:index===1?"internal-author-b":"internal-author-a",
      ...item,
      text:index===0&&sharedText
        ?sharedText
        :(item.text+textMarker+(variantTag==="en"?"":" Independent "+variantTag+" original.")),
      variantTag,script:"Latn",direction:"ltr",
      rightsGrantReference:"internal-project-authorship:"+documentId,
      sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["en"],
      rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",
      piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",
      rightsReviewReference:"internal-rights-review:"+documentId,
      privacyStatus:"approved",privacyReviewReference:"internal-privacy-review:"+documentId,
      goldReviewStatus:"pending",goldReviewerReferences:[],goldAdjudicated:false
    };
  });
}
function jsonl(rows){return rows.map(row=>JSON.stringify(row)).join("\n")+"\n";}
function resourceFor(text,{variantTag="en",family="literary-corpus",...overrides}={}){
  const bytes=Buffer.from(text,"utf8");
  const resourceId="project-owned-"+variantTag+"-"+family+"-v1";
  const resourceBinding={
    resourceId,family,languageTag:variantTag,sha256:sha256BytesNode(bytes)
  };
  return {
    resourceId,family,
    relativePath:"corpora/"+variantTag+"/"+family+".jsonl",format:"jsonl",
    byteLength:bytes.byteLength,sha256:sha256BytesNode(bytes),
    languageTag:variantTag,variantTags:[variantTag],observedScripts:["Latn"],direction:"ltr",
    origin:"project-authored",rightsHolderReference:"project",
    rightsGrantReference:"internal-project-rights:"+variantTag,
    creatorReference:"internal-creator:team-a",sourceReference:"internal-original-work:"+variantTag+"-001",
    createdAt:"2026-12-01T00:00:00.000Z",privacyStatus:"non-personal",
    authorshipDeclaration:signedAuthorshipDeclaration({
      declarationReference:"internal-human-authorship-declaration:"+variantTag+"-"+family+"-v1",
      resourceBinding
    }),
    review:{status:"pending",reviewerReferences:[],evidenceReference:"awaiting-independent-review"},
    ...overrides
  };
}
import { sha256Bytes as sha256BytesNode } from "../dist/index.js";

async function stageLiterary(workspace,variantTag="en",{
  family="literary-corpus",
  resourceOverrides={},
  sharedSourceId=null,
  sharedText=null,
  sourcePrefix="original-"+variantTag,
  textMarker=""
}={}){
  const directory=join(workspace,"targets",variantTag,family);
  await installCreatorTrustStore(workspace);
  const rows=sourceRows({variantTag,prefix:sourcePrefix,sharedSourceId,sharedText,textMarker});
  const text=jsonl(rows),bytes=Buffer.from(text,"utf8");
  await writeFile(join(directory,"documents.jsonl"),bytes);
  await writeFile(join(directory,"resource.json"),JSON.stringify(
    resourceFor(text,{variantTag,family,...resourceOverrides}),null,2
  )+"\n");
  return {rows,text,bytes};
}
async function stageEnglishLiterary(workspace,resourceOverrides={}){
  return stageLiterary(workspace,"en",{resourceOverrides});
}
async function fixture(t){
  const root=join(tmpdir(),"area2-private-intake-"+process.pid+"-"+Math.random().toString(16).slice(2));
  const area1Root=join(root,"area1"),workspace=join(root,"workspace");
  await mkdir(root,{recursive:true});
  await createArea1Fixture(area1Root);
  t.after(async()=>rm(root,{recursive:true,force:true}));
  return {root,area1Root,workspace};
}

test("prepara 30 idiomas, 97 tags y 194 slots vacíos sin crear documentos",async t=>{
  const f=await fixture(t);
  const result=await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  assert.equal(result.status,"workspace-prepared-no-corpus-created");
  assert.equal(result.baseLanguageCount,30);
  assert.equal(result.targetVariantCount,97);
  assert.equal(result.familyCount,2);
  assert.equal(result.slotCount,194);
  assert.equal(result.corpusDocumentsCreated,0);
  assert.equal(result.contentGenerated,false);
  assert.equal(result.productIntakeEligible,false);
  assert.equal(await readFile(join(f.workspace,"targets","en","literary-corpus","documents.jsonl"),"utf8"),"");
  const template=JSON.parse(await readFile(join(f.workspace,"targets","en","literary-corpus","resource.template.json"),"utf8"));
  assert.equal(template.family,"literary-corpus");
  assert.equal(template.languageTag,"en");
  assert.equal(template.byteLength,null);
  assert.equal(template.authorshipDeclaration.schemaVersion,"1.0.0");
  assert.equal(template.authorshipDeclaration.classification,null);
  assert.equal(template.authorshipDeclaration.humanAuthored,null);
  assert.equal(template.authorshipDeclaration.aiAssistance,null);
  assert.deepEqual(template.authorshipDeclaration.signature,{algorithm:"Ed25519",keyId:null,valueBase64:null});
  const trustStore=JSON.parse(await readFile(join(f.workspace,"authority","creator-trust-store.json"),"utf8"));
  assert.equal(trustStore.schemaVersion,"1.0.0");
  assert.equal(trustStore.keys.length,0);
  const plan=JSON.parse(await readFile(join(f.workspace,"intake-plan.json"),"utf8"));
  assert.equal(plan.schemaVersion,"0.2.0");
  assert.equal(plan.targets.length,97);
  assert.equal(plan.slotCount,194);
});

test("la preparación repetida preserva documentos existentes y no sobrescribe el staging",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const path=join(f.workspace,"targets","en","literary-corpus","documents.jsonl");
  await writeFile(path,"contenido local que debe preservarse");
  const result=await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  assert.ok(result.counts.filesPreserved>=1);
  assert.equal(await readFile(path,"utf8"),"contenido local que debe preservarse");
});

test("rechaza un workspace existente sin plan para evitar apropiarse de archivos ajenos",async t=>{
  const f=await fixture(t);
  await mkdir(f.workspace,{recursive:true});
  await writeFile(join(f.workspace,"keep.txt"),"do not overwrite");
  await assert.rejects(
    ()=>prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace}),
    /ya contiene archivos y no tiene intake-plan/
  );
  assert.equal(await readFile(join(f.workspace,"keep.txt"),"utf8"),"do not overwrite");
});

test("el preflight vacío informa 194 slots no recibidos y conserva las puertas cerradas",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  assert.equal(report.status,"empty");
  assert.equal(report.baseLanguageCount,30);
  assert.equal(report.targetVariantCount,97);
  assert.equal(report.expectedSlotCount,194);
  assert.equal(report.notReceivedSlotCount,194);
  assert.equal(report.documentCount,0);
  assert.equal(report.signatureVerificationPerformed,false);
  assert.equal(report.humanAuthorshipAuthenticated,false);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  assert.equal(report.interpretation,"BLOCKED");
  assert.equal(auditExitCode(report),3);
});

test("extrae métricas de un original staged pero lo deja pending hasta revisión humana y firma",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const staged=await stageEnglishLiterary(f.workspace);
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"pending-human-review");
  assert.equal(slot.documentCount,3);
  assert.equal(slot.meetsStructuralMinimum,true);
  assert.equal(slot.distinctSourceCount,3);
  assert.equal(slot.distinctSourceOwnerCount,2);
  assert.equal(slot.genreCount,2);
  assert.deepEqual([...slot.partitions].sort(),["development","test","validation"]);
  assert.equal(slot.resourceReviewStatus,"pending");
  assert.equal(slot.reviewAssurance,"caller-attested-not-authenticated");
  assert.equal(slot.authorshipDeclarationStatus,"signature-verified-by-trusted-key");
  assert.equal(slot.creatorSignatureStatus,"verified");
  assert.equal(report.humanAuthorshipDeclarationCount,1);
  assert.equal(report.creatorSignatureVerifiedSlotCount,1);
  assert.equal(report.humanAuthorshipDeclarationAssurance,"signature-verified-by-trusted-key-not-human-identity-authentication");
  assert.equal(report.humanAuthorshipAuthenticated,false);
  assert.equal(report.documentCount,3);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  assert.equal(auditExitCode(report),4);
  const serialized=JSON.stringify(report);
  for(const row of staged.rows) assert.equal(serialized.includes(row.text),false);
  assert.equal(serialized.includes(staged.text),false);
  assert.equal(serialized.includes("original-en-source-1"),false);
  assert.equal(serialized.includes("internal-human-authorship-declaration:en-literary-corpus-v1"),false);
});

test("bloquea una declaración con firma Ed25519 alterada",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const staged=await stageEnglishLiterary(f.workspace);
  const slotDirectory=join(f.workspace,"targets","en","literary-corpus");
  const resource=JSON.parse(await readFile(join(slotDirectory,"resource.json"),"utf8"));
  const signature=resource.authorshipDeclaration.signature.valueBase64;
  resource.authorshipDeclaration.signature.valueBase64=(signature[0]==="A"?"B":"A")+signature.slice(1);
  await writeFile(join(slotDirectory,"resource.json"),JSON.stringify(resource,null,2)+"\n","utf8");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.creatorSignatureStatus,"invalid-or-untrusted");
  assert.equal(slot.documentCount,0);
  assert.match(slot.error,/firma Ed25519/u);
  assert.equal(report.humanAuthorshipAuthenticated,false);
  assert.equal(report.productIntakeEligible,false);
  assert.ok(staged.rows.length===3);
});

test("bloquea un original si cambian sus bytes después de firmarlo",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace);
  const documentsPath=join(f.workspace,"targets","en","literary-corpus","documents.jsonl");
  const original=await readFile(documentsPath,"utf8");
  await writeFile(documentsPath,original.replace("quiet road","changed road"),"utf8");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.creatorSignatureStatus,"invalid-or-untrusted");
  assert.equal(slot.documentCount,0);
  assert.match(slot.error,/byteLength declarado no coincide con el archivo/u);
  assert.equal(report.humanAuthorshipAuthenticated,false);
  assert.equal(report.productIntakeEligible,false);
});

test("bloquea una firma cuya clave pública no está inscrita en el trust store",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace);
  await writeFile(join(f.workspace,"authority","creator-trust-store.json"),JSON.stringify({
    schemaVersion:"1.0.0",storeId:"motor-literario/data30-creator-trust-store",keys:[]
  }),"utf8");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.creatorSignatureStatus,"invalid-or-untrusted");
  assert.match(slot.error,/clave de creador previamente confiada/u);
});

test("bloquea un recurso sin declaración explícita de autoría humana",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{authorshipDeclaration:null});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.authorshipDeclarationStatus,"invalid-or-missing");
  assert.equal(slot.documentCount,0);
  assert.match(slot.error,/authorshipDeclaration debe ser un objeto JSON/u);
  assert.equal(report.humanAuthorshipDeclarationCount,0);
  assert.equal(report.humanAuthorshipAuthenticated,false);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(auditExitCode(report),2);
});

test("rechaza un escrito asistido por IA en la recepción exclusiva de originales humanos",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{
    authorshipDeclaration:{
      schemaVersion:"1.0.0",classification:"human-original",humanAuthored:true,
      aiAssistance:"assisted",creatorReference:"internal-creator:team-a",
      declarationReference:"internal-human-authorship-declaration:en-assisted",
      declaredAt:"2026-12-01T00:00:00.000Z"
    }
  });
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.authorshipDeclarationStatus,"invalid-or-missing");
  assert.equal(slot.documentCount,0);
  assert.match(slot.error,/aiAssistance=none/u);
  assert.equal(report.humanAuthorshipAuthenticated,false);
  assert.equal(report.productIntakeEligible,false);
});

test("un recurso con revisión declarada approved queda pendiente de firma Ed25519",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{
    review:{
      status:"approved",
      reviewerReferences:["internal-reviewer-a","internal-reviewer-b"],
      evidenceReference:"internal-independent-review:en",
      reviewedAt:"2026-12-01T12:00:00.000Z",
      adjudicationReference:"internal-review-adjudication:en"
    }
  });
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"pending-signature-verification");
  assert.equal(slot.reviewAssurance,"caller-attested-not-authenticated");
  assert.equal(report.pendingSignatureSlotCount,1);
  assert.equal(report.signatureVerificationPerformed,false);
});

test("detecta hash incorrecto y no procesa un JSONL que no coincide con sus bytes",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{sha256:"0".repeat(64)});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.match(slot.error,/SHA-256 declarado no coincide/);
  assert.equal(slot.documentCount,0);
});

test("rechaza una fuente de terceros aunque tenga un permiso anotado",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{origin:"third-party-permission"});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.match(slot.error,/project-authored/);
});

test("bloquea sourceId reutilizado entre tags y señala todos los slots implicados",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const first=await stageEnglishLiterary(f.workspace);
  await stageLiterary(f.workspace,"en-x-1",{sharedSourceId:first.rows[0].sourceId});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const base=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const regional=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(report.version,"1.0.0");
  assert.equal(report.crossVariantDuplicateSourceGroupCount,1);
  assert.equal(report.crossVariantDuplicateTextGroupCount,0);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  assert.equal(base.status,"blocked");
  assert.equal(regional.status,"blocked");
  assert.equal(base.crossVariantDuplicateSourceCount,1);
  assert.equal(regional.crossVariantDuplicateSourceCount,1);
  assert.match(base.error,/identificador de fuente se reutiliza entre tags/u);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(first.rows[0].sourceId),false);
});

test("bloquea texto exacto duplicado entre tags aunque los sourceId sean distintos",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const first=await stageEnglishLiterary(f.workspace);
  await stageLiterary(f.workspace,"en-x-1",{sharedText:first.rows[0].text});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const base=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const regional=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(report.crossVariantDuplicateSourceGroupCount,0);
  assert.equal(report.crossVariantDuplicateTextGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  assert.equal(base.crossVariantDuplicateTextCount,1);
  assert.equal(regional.crossVariantDuplicateTextCount,1);
  assert.equal(base.status,"blocked");
  assert.equal(regional.status,"blocked");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(first.rows[0].text),false);
  assert.equal(serialized.includes(first.rows[0].sourceId),false);
});


test("bloquea resourceId reutilizado entre tags aunque sourceId y textos sean distintos",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const first=await stageEnglishLiterary(f.workspace,{resourceId:"shared-resource-id"});
  const second=await stageLiterary(f.workspace,"en-x-1",{
    resourceOverrides:{resourceId:"shared-resource-id"}
  });
  assert.notEqual(first.rows[0].sourceId,second.rows[0].sourceId);
  assert.notEqual(first.rows[0].text,second.rows[0].text);
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const base=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const regional=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(report.version,"1.0.0");
  assert.equal(report.crossVariantDuplicateSourceGroupCount,0);
  assert.equal(report.crossVariantDuplicateTextGroupCount,0);
  assert.equal(report.crossVariantDuplicateResourceGroupCount,1);
  assert.equal(report.duplicateResourceIdGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  assert.equal(base.status,"blocked");
  assert.equal(regional.status,"blocked");
  assert.equal(base.crossVariantDuplicateResourceCount,1);
  assert.equal(regional.crossVariantDuplicateResourceCount,1);
  const englishSummary=report.languages.find(item=>item.language==="en");
  assert.equal(englishSummary.blockedSlotCount,2);
  assert.match(base.error,/resourceId se reutiliza entre slots de ingesta/u);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes("shared-resource-id"),false);
  assert.equal(serialized.includes(first.rows[0].text),false);
  assert.equal(serialized.includes(second.rows[0].text),false);
});

test("un resourceId duplicado sigue bloqueando aunque la primera carga falle por hash",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const first=await stageEnglishLiterary(f.workspace,{
    resourceId:"shared-resource-with-invalid-first-payload",
    sha256:"0".repeat(64)
  });
  const second=await stageLiterary(f.workspace,"en-x-1",{
    resourceOverrides:{resourceId:"shared-resource-with-invalid-first-payload"}
  });
  assert.notEqual(first.rows[0].sourceId,second.rows[0].sourceId);
  assert.notEqual(first.rows[0].text,second.rows[0].text);
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const base=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const regional=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(base.status,"blocked");
  assert.match(base.error,/SHA-256 declarado no coincide/u);
  assert.equal(regional.status,"blocked");
  assert.equal(report.crossVariantDuplicateResourceGroupCount,1);
  assert.equal(report.duplicateResourceIdGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes("shared-resource-with-invalid-first-payload"),false);
  assert.equal(serialized.includes(first.rows[0].text),false);
  assert.equal(serialized.includes(second.rows[0].text),false);
});

test("bloquea resourceId compartido entre literatura y diálogo del mismo idioma",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const sharedResourceId="shared-project-resource-between-families";
  const literary=await stageEnglishLiterary(f.workspace,{resourceId:sharedResourceId});
  const dialogue=await stageLiterary(f.workspace,"en",{
    family:"dialogue-corpus",
    resourceOverrides:{resourceId:sharedResourceId},
    sourcePrefix:"original-en-dialogue",
    textMarker:" This account belongs only to the original dialogue collection."
  });
  assert.notEqual(literary.rows[0].sourceId,dialogue.rows[0].sourceId);
  assert.notEqual(literary.rows[0].text,dialogue.rows[0].text);
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const literarySlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const dialogueSlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="dialogue-corpus");
  assert.equal(report.version,"1.0.0");
  assert.equal(report.duplicateResourceIdGroupCount,1);
  assert.equal(report.crossVariantDuplicateSourceGroupCount,0);
  assert.equal(report.crossVariantDuplicateTextGroupCount,0);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  assert.equal(literarySlot.status,"blocked");
  assert.equal(dialogueSlot.status,"blocked");
  assert.equal(literarySlot.duplicateResourceIdCount,1);
  assert.equal(dialogueSlot.duplicateResourceIdCount,1);
  const englishSummary=report.languages.find(item=>item.language==="en");
  assert.equal(englishSummary.blockedSlotCount,2);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(sharedResourceId),false);
  assert.equal(serialized.includes(literary.rows[0].text),false);
  assert.equal(serialized.includes(dialogue.rows[0].text),false);
});

test("un resourceId declarado en un slot vacío también bloquea su reutilización",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const sharedResourceId="resource-claim-without-payload";
  const empty=await stageEnglishLiterary(f.workspace,{resourceId:sharedResourceId});
  await writeFile(join(f.workspace,"targets","en","literary-corpus","documents.jsonl"),"");
  const regional=await stageLiterary(f.workspace,"en-x-1",{
    resourceOverrides:{resourceId:sharedResourceId},
    sourcePrefix:"original-en-x-1",
    textMarker:" This is an independently written regional source."
  });
  assert.notEqual(empty.rows[0].sourceId,regional.rows[0].sourceId);
  assert.notEqual(empty.rows[0].text,regional.rows[0].text);
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const emptySlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const regionalSlot=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(emptySlot.status,"blocked");
  assert.match(emptySlot.error,/documents.jsonl está vacío/u);
  assert.equal(regionalSlot.status,"blocked");
  assert.equal(report.duplicateResourceIdGroupCount,1);
  assert.equal(report.crossVariantDuplicateResourceGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(sharedResourceId),false);
  assert.equal(serialized.includes(empty.rows[0].text),false);
  assert.equal(serialized.includes(regional.rows[0].text),false);
});

test("una declaración resourceId sin payload impide clasificar el lote como vacío",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{resourceId:"declared-resource-without-payload"});
  await writeFile(join(f.workspace,"targets","en","literary-corpus","documents.jsonl"),"");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(report.version,"1.0.0");
  assert.equal(report.status,"blocked");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.diagnosticCode,"receipt-resource-with-empty-payload");
  assert.equal(slot.recommendedAction,"manual-review-preserve-files");
  assert.equal(report.blockedSlotCount,1);
  assert.equal(report.notReceivedSlotCount,193);
  assert.equal(auditExitCode(report),2);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  assert.equal(JSON.stringify(report).includes("declared-resource-without-payload"),false);
});

test("clasifica metadatos de recepción corruptos con payload vacío para revisión manual",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const resourcePath=join(f.workspace,"targets","en","literary-corpus","resource.json");
  await writeFile(resourcePath,"{\"resourceId\":","utf8");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.diagnosticCode,"receipt-resource-metadata-invalid");
  assert.equal(slot.recommendedAction,"manual-review-preserve-files");
  assert.match(slot.error,/JSON válido/u);
  assert.equal(report.blockedSlotCount,1);
  assert.equal(report.gateEffect,"none");
});

test("un resourceId declarado con documents.jsonl ausente también bloquea su reutilización",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const sharedResourceId="resource-claim-with-missing-jsonl";
  const missingPayload=await stageEnglishLiterary(f.workspace,{resourceId:sharedResourceId});
  await rm(join(f.workspace,"targets","en","literary-corpus","documents.jsonl"),{force:true});
  const regional=await stageLiterary(f.workspace,"en-x-1",{
    resourceOverrides:{resourceId:sharedResourceId},
    sourcePrefix:"original-en-x-1",
    textMarker:" This is a separately authored regional source."
  });
  assert.notEqual(missingPayload.rows[0].sourceId,regional.rows[0].sourceId);
  assert.notEqual(missingPayload.rows[0].text,regional.rows[0].text);
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const missingSlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const regionalSlot=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(report.version,"1.0.0");
  assert.equal(missingSlot.status,"blocked");
  assert.match(missingSlot.error,/documents.jsonl está ausente/u);
  assert.equal(missingSlot.diagnosticCode,"receipt-resource-without-payload");
  assert.equal(missingSlot.recommendedAction,"manual-review-preserve-files");
  assert.equal(regionalSlot.status,"blocked");
  assert.equal(report.duplicateResourceIdGroupCount,1);
  assert.equal(report.crossVariantDuplicateResourceGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(sharedResourceId),false);
  assert.equal(serialized.includes(missingPayload.rows[0].text),false);
  assert.equal(serialized.includes(regional.rows[0].text),false);
});

test("documents.jsonl ausente sin resource.json sigue siendo not-received",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await rm(join(f.workspace,"targets","en","literary-corpus","documents.jsonl"),{force:true});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const missingSlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(missingSlot.status,"not-received");
  assert.equal(missingSlot.diagnosticCode,"none");
  assert.equal(missingSlot.recommendedAction,"none");
  assert.equal(report.status,"empty");
  assert.equal(report.notReceivedSlotCount,194);
  assert.equal(report.blockedSlotCount,0);
  assert.equal(auditExitCode(report),3);
});

test("bloquea sourceId y texto repetidos aunque el primer payload falle por hash",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const sharedSourceId="shared-source-before-hash-validation";
  const sharedText="An original sentence deliberately repeated only to test duplicate detection before import.";
  const first=await stageLiterary(f.workspace,"en",{
    resourceOverrides:{sha256:"0".repeat(64)},
    sharedSourceId,sharedText
  });
  const second=await stageLiterary(f.workspace,"en-x-1",{
    sharedSourceId,sharedText
  });
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const firstSlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const secondSlot=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(firstSlot.status,"blocked");
  assert.match(firstSlot.error,/SHA-256 declarado no coincide/u);
  assert.equal(firstSlot.diagnosticCode,"slot-validation-failed");
  assert.equal(firstSlot.recommendedAction,"manual-review-preserve-files");
  assert.equal(secondSlot.status,"blocked");
  assert.equal(report.crossVariantDuplicateSourceGroupCount,1);
  assert.equal(report.crossVariantDuplicateTextGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  assert.equal(firstSlot.crossVariantDuplicateSourceCount,1);
  assert.equal(secondSlot.crossVariantDuplicateSourceCount,1);
  assert.equal(firstSlot.crossVariantDuplicateTextCount,1);
  assert.equal(secondSlot.crossVariantDuplicateTextCount,1);
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(sharedSourceId),false);
  assert.equal(serialized.includes(sharedText),false);
  assert.equal(serialized.includes(first.rows[0].text),false);
  assert.equal(serialized.includes(second.rows[0].text),false);
});

test("registra sourceId y huella de texto antes de rechazar metadata ausente",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const sharedSourceId="shared-source-before-missing-metadata";
  const sharedText="An independently created original passage repeated for the intake integrity test.";
  const first=await stageLiterary(f.workspace,"en",{sharedSourceId,sharedText});
  await rm(join(f.workspace,"targets","en","literary-corpus","resource.json"),{force:true});
  const second=await stageLiterary(f.workspace,"en-x-1",{sharedSourceId,sharedText});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const firstSlot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  const secondSlot=report.slots.find(item=>item.languageTag==="en-x-1"&&item.family==="literary-corpus");
  assert.equal(firstSlot.status,"blocked");
  assert.match(firstSlot.error,/Falta resource.json/u);
  assert.equal(firstSlot.diagnosticCode,"receipt-payload-without-resource-metadata");
  assert.equal(firstSlot.recommendedAction,"manual-review-preserve-files");
  assert.equal(secondSlot.status,"blocked");
  assert.equal(report.crossVariantDuplicateSourceGroupCount,1);
  assert.equal(report.crossVariantDuplicateTextGroupCount,1);
  assert.equal(report.crossVariantConflictSlotCount,2);
  assert.equal(report.blockedSlotCount,2);
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(sharedSourceId),false);
  assert.equal(serialized.includes(sharedText),false);
  assert.equal(serialized.includes(first.rows[0].text),false);
  assert.equal(serialized.includes(second.rows[0].text),false);
});

test("rechaza un resourceId vacío antes de procesar el corpus",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace,{resourceId:" "});
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.documentCount,0);
  assert.match(slot.error,/resourceId no vacío/u);
});

test("bloquea un documents.jsonl simbólico sin leer ni exponer el archivo externo",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const outside=join(f.root,"outside-documents.jsonl");
  const privateMarker="PRIVATE_EXTERNAL_INTAKE_SENTINEL_7f3c";
  await writeFile(outside,JSON.stringify({sourceId:"outside-source",text:privateMarker})+"\n","utf8");
  const target=join(f.workspace,"targets","en","literary-corpus","documents.jsonl");
  await rm(target);
  await symlink(outside,target,"file");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.diagnosticCode,"slot-validation-failed");
  assert.equal(slot.recommendedAction,"manual-review-preserve-files");
  assert.equal(report.gateEffect,"none");
  assert.equal(JSON.stringify(report).includes(privateMarker),false);
  assert.equal(JSON.stringify(report).includes(outside),false);
});

test("bloquea un resource.json simbólico sin leer ni exponer el archivo externo",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  await stageEnglishLiterary(f.workspace);
  const outside=join(f.root,"outside-resource.json");
  const privateMarker="PRIVATE_EXTERNAL_RESOURCE_SENTINEL_8a4d";
  await writeFile(outside,JSON.stringify({resourceId:privateMarker}),"utf8");
  const target=join(f.workspace,"targets","en","literary-corpus","resource.json");
  await rm(target);
  await symlink(outside,target,"file");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.diagnosticCode,"slot-validation-failed");
  assert.equal(slot.recommendedAction,"manual-review-preserve-files");
  assert.equal(report.gateEffect,"none");
  assert.equal(JSON.stringify(report).includes(privateMarker),false);
  assert.equal(JSON.stringify(report).includes(outside),false);
});

test("rechaza una ruta de workspace que sea un enlace simbólico",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const link=join(f.root,"workspace-link");
  await symlink(f.workspace,link,"dir");
  await assert.rejects(
    ()=>auditOriginalSourceIntake({area1Root:f.area1Root,workspace:link,projectId:"project-test-intake"}),
    /directorio real, no simbólico/
  );
});

test("prepara y audita los 194 slots por defecto con el catálogo local de Área 2",async t=>{
  const root=await mkdtemp(join(tmpdir(),"area2-local-intake-"));
  const workspace=join(root,"workspace");
  t.after(async()=>rm(root,{recursive:true,force:true}));
  const prepared=await prepareOriginalSourceIntake({workspace});
  assert.equal(prepared.catalogSource,"area2-local-target-registry");
  assert.equal(prepared.baseLanguageCount,30);
  assert.equal(prepared.targetVariantCount,97);
  const plan=JSON.parse(await readFile(join(workspace,"intake-plan.json"),"utf8"));
  assert.equal(plan.targets.length,97);
  assert.equal(plan.targets.reduce((count,item)=>count+item.families.length,0),194);
  const report=await auditOriginalSourceIntake({workspace,projectId:"project-area2-standalone"});
  assert.equal(report.catalogSource,"area2-local-target-registry");
  assert.equal(report.status,"empty");
  assert.equal(report.documentCount,0);
  assert.equal(report.targetVariantCount,97);
  assert.equal(report.expectedSlotCount,194);
  assert.equal(report.notReceivedSlotCount,194);
  assert.equal(report.gateEffect,"none");
  assert.equal(report.interpretation,"BLOCKED");
});


test("bloquea directorios padre simbólicos aunque resuelvan dentro del workspace",async t=>{
  const f=await fixture(t);
  await prepareOriginalSourceIntake({area1Root:f.area1Root,workspace:f.workspace});
  const originalDirectory=join(f.workspace,"targets","en","literary-corpus");
  const alternateDirectory=join(f.workspace,"internal-alternate-target");
  await mkdir(alternateDirectory,{recursive:true});
  const privateMarker="PRIVATE_INTERNAL_SYMLINK_PARENT_SENTINEL_91bd";
  await writeFile(join(alternateDirectory,"documents.jsonl"),JSON.stringify({
    sourceId:"internal-alternate-source",text:privateMarker
  })+"\n","utf8");
  await writeFile(join(alternateDirectory,"resource.json"),JSON.stringify({resourceId:privateMarker}),"utf8");
  await rm(originalDirectory,{recursive:true,force:true});
  await symlink(alternateDirectory,originalDirectory,"dir");
  const report=await auditOriginalSourceIntake({
    area1Root:f.area1Root,workspace:f.workspace,projectId:"project-test-intake"
  });
  const slot=report.slots.find(item=>item.languageTag==="en"&&item.family==="literary-corpus");
  assert.equal(slot.status,"blocked");
  assert.equal(slot.diagnosticCode,"slot-validation-failed");
  assert.equal(slot.recommendedAction,"manual-review-preserve-files");
  assert.equal(report.gateEffect,"none");
  assert.equal(JSON.stringify(report).includes(privateMarker),false);
  assert.equal(JSON.stringify(report).includes(alternateDirectory),false);
});


test("readRegularFile rechaza límites de bytes no positivos o no enteros antes de tocar el filesystem",async()=>{
  for(const maxBytes of [0,-1,1.5,Number.NaN,Number.POSITIVE_INFINITY,Number.MAX_SAFE_INTEGER+1]){
    await assert.rejects(
      ()=>readRegularFile("/ruta-inexistente","file.json","file.json",maxBytes),
      /límite de bytes entero positivo y seguro/u
    );
  }
});


test("readRegularFile no reserva el máximo declarado cuando el archivo es pequeño",async()=>{
  const root=await mkdtemp(join(tmpdir(),"data30-bounded-reader-"));
  try{
    await writeFile(join(root,"small.json"),"{\"ok\":true}","utf8");
    const result=await readRegularFile(root,"small.json","small.json",Number.MAX_SAFE_INTEGER);
    assert.equal(result.bytes.toString("utf8"),"{\"ok\":true}");
    assert.equal(result.byteLength,11);
  }finally{
    await rm(root,{recursive:true,force:true});
  }
});
