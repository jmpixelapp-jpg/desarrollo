import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  sha256Bytes,
  sha256Utf8,
  signSourceCorpusJsonlResource
} from "../dist/index.js";
import { scanArea1Packages } from "../scripts/ingest-own-language-data.mjs";

const LANGUAGES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];
const PROJECT_ID = "project-cli-own-data";

function corpusRows() {
  return [
    {
      schemaVersion:"1.0.0",documentId:"es-doc-1",variantTag:"es-ES",script:"Latn",direction:"ltr",
      genre:"fiction",sourceId:"es-source-1",sourceOwnerId:"owner-a",
      rightsGrantReference:"grant-1",partition:"development",
      text:"La narración original comienza en una casa antigua.",
      sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],
      rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",
      sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-1",
      privacyStatus:"approved",privacyReviewReference:"privacy-1",
      goldReviewStatus:"pending",goldReviewerReferences:[],goldAdjudicated:false
    },
    {
      schemaVersion:"1.0.0",documentId:"es-doc-2",variantTag:"es-ES",script:"Latn",direction:"ltr",
      genre:"memoir",sourceId:"es-source-2",sourceOwnerId:"owner-b",
      rightsGrantReference:"grant-2",partition:"validation",
      text:"Un segundo texto original describe el viaje de una familia.",
      sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],
      rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",
      sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-2",
      privacyStatus:"approved",privacyReviewReference:"privacy-2",
      goldReviewStatus:"pending",goldReviewerReferences:[],goldAdjudicated:false
    },
    {
      schemaVersion:"1.0.0",documentId:"es-doc-3",variantTag:"es-ES",script:"Latn",direction:"ltr",
      genre:"fiction",sourceId:"es-source-3",sourceOwnerId:"owner-a",
      rightsGrantReference:"grant-3",partition:"test",
      text:"El tercer documento original presenta un conflicto inesperado.",
      sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],
      rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",
      sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-3",
      privacyStatus:"approved",privacyReviewReference:"privacy-3",
      goldReviewStatus:"pending",goldReviewerReferences:[],goldAdjudicated:false
    }
  ];
}

async function createFixture(t) {
  const root = await mkdtemp(join(tmpdir(),"area2-own-data-cli-"));
  const registryRoot = join(root,"data","own-language-packs");
  const packagesRoot = join(registryRoot,"packages");
  const privateRoot = join(root,"private");
  const attestationsRoot = join(privateRoot,"attestations");
  await mkdir(packagesRoot,{recursive:true});
  await mkdir(attestationsRoot,{recursive:true});
  t.after(async()=>rm(root,{recursive:true,force:true}));

  const packages = LANGUAGES.map(baseLanguage=>({
    baseLanguage,
    displayName:baseLanguage,
    manifestPath:"packages/"+baseLanguage+"/manifest.json"
  }));
  await writeFile(join(registryRoot,"registry.json"),JSON.stringify({
    schemaVersion:"1.0.0",
    registryId:"OWN-LANGUAGE-PACKS-30",
    status:"tracking-only",
    createdAt:"2026-12-01T00:00:00.000Z",
    requiredLanguageCount:30,
    packages
  }),"utf8");

  let resource = null;
  let ingestionInput = null;
  let attestations = [];
  let trustStore = null;

  for(const code of LANGUAGES) {
    const packageRoot = join(packagesRoot,code);
    const resourceDirectory = join(packageRoot,"resources");
    await mkdir(resourceDirectory,{recursive:true});
    const targetVariantTags = code==="es" ? ["es","es-ES"] : [code];
    const resources = [];
    if(code==="es") {
      const rows = corpusRows();
      const jsonlText = rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
      const rawBytes = Buffer.from(jsonlText,"utf8");
      resource = {
        resourceId:"own-es-literary-fixture",
        family:"literary-corpus",
        relativePath:"resources/es-literary.jsonl",
        format:"jsonl",
        byteLength:rawBytes.byteLength,
        sha256:sha256Bytes(rawBytes),
        languageTag:"es-ES",
        variantTags:["es-ES"],
        observedScripts:["Latn"],
        direction:"ltr",
        origin:"project-authored",
        rightsHolderReference:"project",
        rightsGrantReference:"grant:project-es",
        creatorReference:"creator:writer-team",
        sourceReference:"project-original:es-fixture",
        createdAt:"2026-12-01T00:00:00.000Z",
        privacyStatus:"non-personal",
        review:{
          status:"approved",
          reviewerReferences:["reviewer-a","reviewer-b"],
          evidenceReference:"review:es-approved",
          reviewedAt:"2026-12-01T14:00:00.000Z",
          adjudicationReference:"adjudication:es-approved"
        }
      };
      await writeFile(join(packageRoot,resource.relativePath),rawBytes);
      resources.push(resource);
      ingestionInput = {
        projectId:PROJECT_ID,
        baseLanguage:"es",
        targetVariantTags,
        resource,
        rawBytes,
        jsonlText
      };
    }
    await writeFile(join(packageRoot,"manifest.json"),JSON.stringify({
      schemaVersion:"1.0.0",
      packageId:"own-"+code+"-test",
      packageVersion:"0.0.0-test",
      baseLanguage:code,
      ownerReference:"project",
      targetVariantTags,
      resources
    }),"utf8");
  }

  const signers = [
    ["creator:writer-team","creator","key-creator"],
    ["reviewer-a","reviewer","key-reviewer-a"],
    ["reviewer-b","reviewer","key-reviewer-b"]
  ];
  const keys = [];
  for(const [signerReference,role,keyId] of signers) {
    const pair = generateKeyPairSync("ed25519");
    const privateKeyPem = pair.privateKey.export({type:"pkcs8",format:"pem"}).toString();
    const publicKeyPem = pair.publicKey.export({type:"spki",format:"pem"}).toString();
    keys.push({
      keyId,signerReference,algorithm:"Ed25519",publicKeyPem,roles:[role],status:"active"
    });
    attestations.push(signSourceCorpusJsonlResource(
      ingestionInput,signerReference,keyId,role,privateKeyPem
    ));
  }
  trustStore = {version:"1",projectId:PROJECT_ID,keys};
  const trustStorePath = join(privateRoot,"trust-store.json");
  await writeFile(trustStorePath,JSON.stringify(trustStore),"utf8");
  const envelopeName = sha256Utf8(resource.resourceId)+".attestations.json";
  await writeFile(join(attestationsRoot,envelopeName),JSON.stringify({
    schemaVersion:"1.0.0",
    resourceId:resource.resourceId,
    attestations
  }),"utf8");

  return {
    root,trustStorePath,attestationsRoot,resource,ingestionInput,trustStore,attestations,
    envelopeName,privateRoot
  };
}

test("la CLI recorre 30 paquetes y mantiene las aprobaciones declaradas como no autenticadas por defecto",async t=>{
  const fixture=await createFixture(t);
  const report=await scanArea1Packages({area1Root:fixture.root,projectId:PROJECT_ID});
  assert.equal(report.regionalLexicalDraftAudit.status,"not-present");
  assert.equal(report.regionalLexicalDraftAudit.packageIntegration,false);
  assert.equal(report.expectedLanguageCount,30);
  assert.equal(report.area1ManifestCount,30);
  assert.equal(report.declaredApprovedCorpusResourceCount,1);
  assert.equal(report.approvedCorpusResourceCount,0);
  assert.equal(report.pendingCorpusResourceCount,1);
  const resource=report.resources.find(item=>item.resourceId===fixture.resource.resourceId);
  assert.equal(resource.reviewAssurance,"caller-attested-not-authenticated");
  assert.equal(report.variants.find(item=>item.languageTag==="es-ES").approvedResourceCount,0);
  assert.equal(report.status,"partial");
});

test("la CLI solo cuenta corpus aprobado cuando firma el creador y todos los revisores",async t=>{
  const fixture=await createFixture(t);
  const report=await scanArea1Packages({
    area1Root:fixture.root,
    projectId:PROJECT_ID,
    trustStorePath:fixture.trustStorePath,
    attestationsDir:fixture.attestationsRoot
  });
  assert.equal(report.expectedLanguageCount,30);
  assert.equal(report.declaredApprovedCorpusResourceCount,1);
  assert.equal(report.approvedCorpusResourceCount,1);
  assert.equal(report.pendingCorpusResourceCount,0);
  const resource=report.resources.find(item=>item.resourceId===fixture.resource.resourceId);
  assert.equal(resource.reviewAssurance,"first-party-ed25519-signatures-verified");
  assert.equal(resource.authenticatedSignerCount,3);
  assert.equal(report.variants.find(item=>item.languageTag==="es-ES").approvedResourceCount,1);
});

test("la CLI bloquea un corpus aprobado sin archivo de firmas y no hace fallback",async t=>{
  const fixture=await createFixture(t);
  await rm(join(fixture.attestationsRoot,fixture.envelopeName));
  const report=await scanArea1Packages({
    area1Root:fixture.root,
    projectId:PROJECT_ID,
    trustStorePath:fixture.trustStorePath,
    attestationsDir:fixture.attestationsRoot
  });
  assert.equal(report.declaredApprovedCorpusResourceCount,1);
  assert.equal(report.approvedCorpusResourceCount,0);
  assert.equal(report.pendingCorpusResourceCount,1);
  const resource=report.resources.find(item=>item.resourceId===fixture.resource.resourceId);
  assert.equal(resource.status,"blocked");
  assert.match(resource.error,/ENOENT|atestaciones/);
  assert.equal(report.variants.find(item=>item.languageTag==="es-ES").pendingResourceCount,1);
});


test("el registro real de Área 1 contiene los 30 idiomas y las 97 variantes declaradas",async()=>{
  const report=await scanArea1Packages({projectId:"project-live-registry-audit"});
  assert.equal(report.expectedLanguageCount,30);
  assert.equal(report.area1ManifestCount,30);
  assert.equal(report.expectedVariantCount,97);
  assert.equal(report.languages.length,30);
  assert.equal(report.manifestErrors.length,0);
  assert.equal(report.unregisteredLexiconDraftAudit.status,"verified-unregistered-draft",JSON.stringify(report.unregisteredLexiconDraftAudit));
  assert.equal(report.unregisteredLexiconDraftAudit.packageIntegration,false);
  assert.equal(report.unregisteredLexiconDraftAudit.languageCount,30);
  assert.equal(report.unregisteredLexiconDraftAudit.fileCount,30);
  assert.equal(report.unregisteredLexiconDraftAudit.entryCount,960);
  assert.equal(report.unregisteredLexiconDraftAudit.reviewStatus,"pending-native-speaker-review");
  assert.equal(report.unregisteredLexiconDraftAudit.activeOverlapCheckStatus,"complete");
  assert.equal(report.unregisteredLexiconDraftAudit.activeOverlapCheckedLanguageCount,30);
  assert.equal(report.unregisteredLexiconDraftAudit.activeConceptOverlapCount,0);
  assert.equal(report.unregisteredLexiconDraftAudit.manifestReferenceCheckStatus,"complete");
  assert.equal(report.unregisteredLexiconDraftAudit.manifestReferenceCheckedLanguageCount,30);
  assert.equal(report.unregisteredLexiconDraftAudit.activeManifestDraftReferenceCount,0);
  assert.equal(report.unregisteredLexiconDraftEntryCount,960);
  const regional=report.regionalLexicalDraftAudit;
  assert.equal(regional.status,"partial-unregistered-draft",JSON.stringify(regional));
  assert.equal(regional.batchId,"OWN-REGIONAL-LEXICAL-67-2026-12-01");
  assert.equal(regional.expectedLanguageCount,30);
  assert.equal(regional.representedLanguageCount,30);
  assert.equal(regional.expectedVariantCount,67);
  assert.equal(regional.receivedVariantCount,67);
  assert.equal(regional.candidateEntryCount,65);
  assert.equal(regional.blockedEntryCount,2);
  assert.deepEqual(regional.blockedEntries.map(item=>item.languageTag).sort(),["nb-NO","nn-NO"]);
  assert.ok(regional.blockedEntries.every(item=>item.reasonCodes.includes("missing-or-invalid-language-name")));
  assert.ok(regional.blockedEntries.every(item=>item.reasonCodes.includes("invalid-script-codes")));
  assert.ok(regional.blockedEntries.every(item=>item.reasonCodes.includes("missing-or-invalid-language-name")));
  assert.ok(regional.blockedEntries.every(item=>item.reasonCodes.includes("invalid-script-codes")));
  assert.equal(regional.packageIntegration,false);
  assert.equal(regional.gateEffect,"none");
  assert.equal(JSON.stringify(report).includes("sidewalk"),false);
  assert.equal(JSON.stringify(report).includes("The café has two benches"),false);

  assert.equal(report.languages.reduce((sum,item)=>sum+(item.unregisteredLexiconDraftEntryCount??0),0),960);
  assert.equal(report.punctuationResourceCount,30);
  assert.equal(report.punctuationSampleCount,180);
  assert.equal(report.pendingPunctuationResourceCount,30);
  assert.equal(report.lexiconEntryCount,1440);
  assert.equal(report.baseLanguageResourceCoverageCount,30);
  assert.equal(report.baseLanguageResourceCoverage.length,30);
  for(const row of report.baseLanguageResourceCoverage) {
    assert.equal(row.status,"base-resources-present-pending-review",row.language);
    assert.equal(row.lexiconResourceCount,2,row.language);
    assert.equal(row.lexiconEntryCount,48,row.language);
    assert.equal(row.orthographyResourceCount,1,row.language);
    assert.equal(row.orthographySampleCount,6,row.language);
    assert.equal(row.punctuationResourceCount,1,row.language);
    assert.equal(row.punctuationSampleCount,6,row.language);
    assert.equal(row.punctuationStatus,"pending-review",row.language);
  }
});

test("ingesta punctuation-typography original como muestras pending sin exponer los textos",async t=>{
  const fixture=await createFixture(t);
  const resourceDirectory=join(fixture.root,"data","own-language-packs","packages","es","resources");
  const types=["statement","question","quotation","dialogue","number-date","ellipsis"];
  const texts=[
    "La puerta quedó cerrada.",
    "¿Has visto la llave de latón?",
    "Inez escribió: «La puerta oriental está abierta».",
    "—Volveré al amanecer —dijo Mara.",
    "La fecha anotada fue 04/12/2026.",
    "Esperó junto al umbral..."
  ];
  const rows=types.map((sampleType,index)=>{
    const text=texts[index];
    const codePoints=[...text].map(char=>"U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
    return {
      schemaVersion:"1.0.0",sampleId:"es-punct-"+String(index+1).padStart(3,"0"),
      languageTag:"es",variantTag:"es",observedScripts:["Latn"],direction:"ltr",sampleType,text,
      noteEs:"Borrador propio pendiente de revisión.",codePointCount:codePoints.length,codePoints,
      authorship:"assistant-generated-original-sample",sourcePolicy:"no-third-party-dataset-used",
      reviewStatus:"pending-native-speaker-review",rightsReviewStatus:"pending-formal-human-confirmation"
    };
  });
  const jsonlText=rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
  const rawBytes=Buffer.from(jsonlText,"utf8");
  const resource={
    resourceId:"own-es-punctuation-fixture",family:"punctuation-typography",
    relativePath:"resources/es-punctuation.jsonl",format:"jsonl",
    byteLength:rawBytes.byteLength,sha256:sha256Bytes(rawBytes),
    languageTag:"es",variantTags:["es"],observedScripts:["Latn"],direction:"ltr",
    origin:"project-authored",rightsHolderReference:"project",
    rightsGrantReference:"owner-instruction:punctuation-test",
    creatorReference:"assistant-authored:punctuation-test",
    sourceReference:"project-original:punctuation-test",createdAt:"2026-12-04T00:00:00.000Z",
    privacyStatus:"non-personal",
    review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:native-and-rights-review"}
  };
  await writeFile(join(resourceDirectory,"es-punctuation.jsonl"),rawBytes);
  const manifestPath=join(fixture.root,"data","own-language-packs","packages","es","manifest.json");
  const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
  manifest.resources.push(resource);
  await writeFile(manifestPath,JSON.stringify(manifest,null,2));
  const report=await scanArea1Packages({area1Root:fixture.root,projectId:PROJECT_ID});
  assert.equal(report.punctuationResourceCount,1);
  assert.equal(report.unhandledResourceCount,0);
  const summary=report.resources.find(item=>item.resourceId===resource.resourceId);
  assert.ok(summary,JSON.stringify(report.resources));
  assert.equal(summary.status,"pending-review",JSON.stringify(summary));
  assert.equal(summary.resourceReviewStatus,"pending");
  assert.equal(report.punctuationSampleCount,6,JSON.stringify(summary));
  assert.equal(report.pendingPunctuationResourceCount,1);
  assert.deepEqual(summary.sampleTypeCounts,Object.fromEntries(types.map(type=>[type,1])));
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes(texts[0]),false);
  assert.equal(serialized.includes("Borrador propio pendiente"),false);
});
