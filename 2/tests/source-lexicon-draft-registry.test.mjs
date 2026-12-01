import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  auditUnregisteredSourceLexiconDraftRegistry,
  gitBlobSha1
} from "../dist/index.js";

const LANGUAGES=[
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];

function blobSha1(bytes) {
  return createHash("sha1")
    .update("blob "+bytes.byteLength+"\0","utf8")
    .update(bytes)
    .digest("hex");
}

function rowsFor(language) {
  return Array.from({length:32},(_,index)=>{
    const conceptId="DRAFT"+String(index+1).padStart(2,"0");
    return {
      schemaVersion:"1.0.0",
      entryId:language+"-"+conceptId.toLowerCase()+"-003",
      conceptId,
      languageTag:language,
      variantTag:language,
      lemma:"lema-"+language+"-"+(index+1),
      partOfSpeech:index===31?"adverb":"noun",
      glossEs:"glosa de prueba",
      definitionEs:"Definición sintética original para comprobar el validador.",
      authorship:"assistant-generated-original-draft",
      sourcePolicy:"no-third-party-dataset-used",
      reviewStatus:"pending-native-speaker-review"
    };
  });
}

function makeFixture() {
  const files=[];
  const entries=[];
  for(const languageTag of LANGUAGES) {
    const text=rowsFor(languageTag).map(row=>JSON.stringify(row)).join("\n")+"\n";
    const rawBytes=Buffer.from(text,"utf8");
    const relativePath="packages/"+languageTag+"/drafts/own-expanded-lexicon-0.3.0.jsonl";
    files.push({languageTag,rawBytes});
    entries.push({
      languageTag,
      languageLabel:languageTag,
      variantTag:languageTag,
      relativePath,
      entryCount:32,
      byteLength:rawBytes.byteLength,
      gitBlobSha1:blobSha1(rawBytes),
      reviewStatus:"pending-native-speaker-review",
      packageManifestReference:false
    });
  }
  const registry={
    schemaVersion:"1.0.0",
    registryId:"own-lexicon-draft-v0.3.0-30-languages",
    createdAt:"2026-12-01",
    status:"unregistered-draft",
    candidateFamily:"lexicon",
    packageIntegration:false,
    sourcePolicy:"no-third-party-dataset-used",
    authorship:"assistant-generated-original-draft",
    reviewStatus:"pending-native-speaker-review",
    reasonForSeparation:"Borrador separado mientras se completa revisión lingüística humana.",
    languageCount:30,
    entriesPerLanguage:32,
    totalEntries:960,
    totalFiles:30,
    hashPolicy:{
      pinnedIdentity:"git-blob-sha1",
      runtimeDigest:"sha256",
      runtimeDigestAuthority:"node:crypto over exact file bytes"
    },
    entries
  };
  const activeConceptIdsByLanguage=Object.fromEntries(LANGUAGES.map(language=>[language,
    Array.from({length:48},(_,index)=>"ACTIVE"+String(index+1).padStart(2,"0"))
  ]));
  const packageManifestResourcePathsByLanguage=Object.fromEntries(LANGUAGES.map(language=>[language,[]]));
  return {registry,files,activeConceptIdsByLanguage,packageManifestResourcePathsByLanguage};
}

test("calcula Git blob SHA-1 del proyecto de forma determinista",()=>{
  assert.equal(
    gitBlobSha1(Buffer.from("hello","utf8")),
    "b6fc4c620b67d95f953a5c1c1230aaab5db5a1b0"
  );
});

test("audita los 30 borradores y 960 entradas sin convertirlos en recursos aceptados",()=>{
  const fixture=makeFixture();
  const result=auditUnregisteredSourceLexiconDraftRegistry(fixture);
  assert.equal(result.status,"verified-unregistered-draft");
  assert.equal(result.packageIntegration,false);
  assert.equal(result.languageCount,30);
  assert.equal(result.fileCount,30);
  assert.equal(result.entryCount,960);
  assert.equal(result.entriesPerLanguage,32);
  assert.equal(result.reviewStatus,"pending-native-speaker-review");
  assert.equal(result.authorship,"assistant-generated-original-draft");
  assert.equal(result.activeOverlapCheckStatus,"complete");
  assert.equal(result.activeOverlapCheckedLanguageCount,30);
  assert.equal(result.activeConceptOverlapCount,0);
  assert.equal(result.manifestReferenceCheckStatus,"complete");
  assert.equal(result.manifestReferenceCheckedLanguageCount,30);
  assert.equal(result.activeManifestDraftReferenceCount,0);
  assert.ok(result.languages.every(item=>item.entryCount===32&&item.resourceRegistered===false));
  const serialized=JSON.stringify(result);
  assert.equal(serialized.includes("lema-en-1"),false);
  assert.equal(serialized.includes("glosa de prueba"),false);
  assert.equal(serialized.includes("Definición sintética original"),false);
  assert.equal(result.gateEffect,"none");
});

test("distingue una auditoría de integridad válida de una comparación activa incompleta",()=>{
  const fixture=makeFixture();
  delete fixture.activeConceptIdsByLanguage.ta;
  const result=auditUnregisteredSourceLexiconDraftRegistry(fixture);
  assert.equal(result.status,"partial-unregistered-draft");
  assert.equal(result.activeOverlapCheckStatus,"partial");
  assert.equal(result.activeOverlapCheckedLanguageCount,29);
  assert.ok(result.warnings.some(item=>item.includes("comparación de conceptId")));
});

test("rechaza registro ausente, archivos ausentes o idiomas duplicados",()=>{
  const fixture=makeFixture();
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,files:fixture.files.slice(0,29)}),
    /30 archivos/
  );
  const duplicate=[...fixture.files];
  duplicate[29]={...duplicate[29],languageTag:duplicate[0].languageTag};
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,files:duplicate}),
    /duplicada/
  );
  const duplicateRegistry={
    ...fixture.registry,
    entries:fixture.registry.entries.map((entry,index)=>index===29
      ? {...entry,languageTag:"en",variantTag:"en",relativePath:"packages/en/drafts/own-expanded-lexicon-0.3.0.jsonl"}
      : entry)
  };
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry:duplicateRegistry}),
    /idioma desconocido o duplicado/
  );
});

test("rechaza cambios de bytes, identidad Git blob y tamaño del borrador",()=>{
  const fixture=makeFixture();
  const changed=[...fixture.files];
  changed[0]={...changed[0],rawBytes:Buffer.from(changed[0].rawBytes.toString("utf8")+" ")};
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,files:changed}),
    /byteLength|Git blob SHA-1/
  );
  const wrongHash={
    ...fixture.registry,
    entries:fixture.registry.entries.map((entry,index)=>index===0
      ? {...entry,gitBlobSha1:"0".repeat(40)}
      : entry)
  };
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry:wrongHash}),
    /Git blob SHA-1/
  );
});

test("rechaza entradas externas, revisión no pendiente, Unicode inválido y tags cambiados",()=>{
  const fixture=makeFixture();
  const first=fixture.files[0];
  const text=first.rawBytes.toString("utf8");
  const rows=text.trimEnd().split("\n").map(line=>JSON.parse(line));
  rows[0].sourcePolicy="public-dataset";
  const changedBytes=Buffer.from(rows.map(row=>JSON.stringify(row)).join("\n")+"\n");
  const files=[...fixture.files];
  files[0]={...first,rawBytes:changedBytes};
  const registry={
    ...fixture.registry,
    entries:fixture.registry.entries.map((entry,index)=>index===0
      ? {...entry,byteLength:changedBytes.byteLength,gitBlobSha1:blobSha1(changedBytes)}
      : entry)
  };
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry,files}),
    /autoría\/revisión/
  );
  const badTagRows=rowsFor("en").map((row,index)=>index===0?{...row,variantTag:"en-US"}:row);
  const badTagBytes=Buffer.from(badTagRows.map(row=>JSON.stringify(row)).join("\n")+"\n");
  const badTagFiles=[...fixture.files];badTagFiles[0]={languageTag:"en",rawBytes:badTagBytes};
  const badTagRegistry={...fixture.registry,entries:fixture.registry.entries.map((entry,index)=>index===0
    ? {...entry,byteLength:badTagBytes.byteLength,gitBlobSha1:blobSha1(badTagBytes)}
    : entry)};
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry:badTagRegistry,files:badTagFiles}),
    /campos inválidos o un tag distinto/
  );
});

test("la auditoría confirma que los 30 manifiestos reales no referencian el JSONL de borrador",()=>{
  const fixture=makeFixture();
  const references={...fixture.packageManifestResourcePathsByLanguage};
  references.en=["drafts/own-expanded-lexicon-0.3.0.jsonl"];
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({
      ...fixture,
      packageManifestResourcePathsByLanguage:references
    }),
    /manifiesto activo referencia el borrador/
  );
});

test("rechaza rutas no canónicas en el inventario de recursos de los manifiestos",()=>{
  const fixture=makeFixture();
  const paths={...fixture.packageManifestResourcePathsByLanguage};
  paths.en=["../packages/en/drafts/own-expanded-lexicon-0.3.0.jsonl"];
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({
      ...fixture,
      packageManifestResourcePathsByLanguage:paths
    }),
    /ruta no canónica/
  );
});

test("la auditoría no declara verified si falta la comprobación de un manifiesto",()=>{
  const fixture=makeFixture();
  const manifestPaths={...fixture.packageManifestResourcePathsByLanguage};
  delete manifestPaths.ta;
  const result=auditUnregisteredSourceLexiconDraftRegistry({
    ...fixture,
    packageManifestResourcePathsByLanguage:manifestPaths
  });
  assert.equal(result.status,"partial-unregistered-draft");
  assert.equal(result.manifestReferenceCheckStatus,"partial");
  assert.equal(result.manifestReferenceCheckedLanguageCount,29);
  assert.equal(result.activeManifestDraftReferenceCount,0);
});

test("rechaza solapamientos de conceptId con los recursos léxicos activos",()=>{
  const fixture=makeFixture();
  const overlaps=Object.fromEntries(LANGUAGES.map(language=>[language,
    ["DRAFT01",...Array.from({length:47},(_,index)=>"ACTIVE"+String(index+1).padStart(2,"0"))]
  ]));
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,activeConceptIdsByLanguage:overlaps}),
    /se solapan con léxicos activos/
  );
});

test("rechaza una referencia a manifiesto activo o una ruta distinta del borrador esperado",()=>{
  const fixture=makeFixture();
  const registered={
    ...fixture.registry,
    entries:fixture.registry.entries.map((entry,index)=>index===0
      ? {...entry,packageManifestReference:true}
      : entry)
  };
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry:registered}),
    /no coincide con el contrato fijo/
  );
  const alteredPath={
    ...fixture.registry,
    entries:fixture.registry.entries.map((entry,index)=>index===0
      ? {...entry,relativePath:"../outside.jsonl"}
      : entry)
  };
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry:alteredPath}),
    /no coincide con el contrato fijo/
  );
});


test("rechaza bytes UTF-8 inválidos aunque byteLength y Git blob SHA-1 coincidan",()=>{
  const fixture=makeFixture();
  const invalidBytes=Buffer.from([0xff]);
  const files=[...fixture.files];
  files[0]={languageTag:"en",rawBytes:invalidBytes};
  const registry={
    ...fixture.registry,
    entries:fixture.registry.entries.map((entry,index)=>index===0
      ? {...entry,byteLength:invalidBytes.byteLength,gitBlobSha1:blobSha1(invalidBytes)}
      : entry)
  };
  assert.throws(
    ()=>auditUnregisteredSourceLexiconDraftRegistry({...fixture,registry,files}),
    /UTF-8 inválido|byteLength|Git blob SHA-1/
  );
});
