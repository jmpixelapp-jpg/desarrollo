import test from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import {
  createSourceCorpusJsonlAttestationPayload,
  ingestSourceCorpusJsonlResource,
  ingestVerifiedSourceCorpusJsonlResource,
  sha256Bytes,
  sha256Utf8,
  signSourceCorpusJsonlResource
} from "../dist/index.js";

function row({
  documentId, variantTag="es-ES", text, sourceId, sourceOwnerId,
  partition, genre, direction="ltr", script="Latn", overrides={}
}) {
  return {
    schemaVersion:"1.0.0", documentId, variantTag, script, direction, genre, sourceId,
    sourceOwnerId, rightsGrantReference:"grant:"+documentId, partition, text,
    sourceOrigin:"original", recordKind:"single-language", goldBaseLanguages:["es"],
    rightsBasis:"author-owned", dataClassification:"owned-nonpersonal",
    piiDisposition:"none-identified", sourceAvailable:true, rightsStatus:"approved",
    rightsReviewReference:"rights-review:"+documentId, privacyStatus:"approved",
    privacyReviewReference:"privacy-review:"+documentId, goldReviewStatus:"pending",
    goldReviewerReferences:[], goldAdjudicated:false, ...overrides
  };
}
function validRows() {
  return [
    row({documentId:"doc-1",text:"La primera historia comienza en una casa antigua.",sourceId:"source-1",sourceOwnerId:"owner-1",partition:"development",genre:"fiction"}),
    row({documentId:"doc-2",text:"Una segunda crónica describe el viaje de una familia.",sourceId:"source-2",sourceOwnerId:"owner-2",partition:"validation",genre:"memoir"}),
    row({documentId:"doc-3",text:"El tercer relato presenta un conflicto inesperado.",sourceId:"source-3",sourceOwnerId:"owner-1",partition:"test",genre:"fiction"})
  ];
}
function jsonl(rows) { return rows.map(item=>JSON.stringify(item)).join("\n")+"\n"; }
function makeResource(text,overrides={}) {
  const bytes=Buffer.from(text,"utf8");
  return {
    projectId:"project-owned",baseLanguage:"es",targetVariantTags:["es","es-ES","es-MX"],
    resource:{
      resourceId:"es-literary-001",family:"literary-corpus",
      relativePath:"resources/es-literary-001.jsonl",format:"jsonl",
      byteLength:bytes.byteLength,sha256:sha256Bytes(bytes),languageTag:"es-ES",
      variantTags:["es-ES"],observedScripts:["Latn"],direction:"ltr",
      origin:"project-authored",rightsHolderReference:"project",
      rightsGrantReference:"grant:project-es",creatorReference:"creator:writer-team-1",
      sourceReference:"expediente:es-es-001",createdAt:"2026-11-30T12:00:00.000Z",
      privacyStatus:"non-personal",
      review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:human-review"},
      ...overrides
    },
    rawBytes:bytes,jsonlText:text
  };
}

test("ingiere documentos JSONL y extrae señales sin devolver el contenido",()=>{
  const rows=validRows(),text=jsonl(rows);
  const result=ingestSourceCorpusJsonlResource(makeResource(text));
  assert.equal(result.status,"observed");
  assert.equal(result.documentCount,3);
  assert.equal(result.family,"literary-corpus");
  assert.equal(result.resourceReviewStatus,"pending");
  assert.equal(result.reviewAssurance,"caller-attested-not-authenticated");
  const variant=result.variantResults[0];
  assert.equal(variant.languageTag,"es-ES");
  assert.equal(variant.meetsStructuralMinimum,true);
  assert.equal(variant.distinctSourceCount,3);
  assert.equal(variant.distinctSourceOwnerCount,2);
  assert.deepEqual(variant.partitions,["development","test","validation"]);
  assert.ok(variant.familyCounts["unicode-scalar"]>0);
  assert.ok(variant.familyCounts["text-unit"]>0);
  assert.ok(variant.familyCounts["punctuation-mark"]>0);
  assert.equal(result.version,"0.3.0");
  assert.equal(result.documents[0].textSha256,sha256Utf8(rows[0].text));
  assert.equal(result.gateEffect,"none");
  const output=JSON.stringify(result);
  for(const item of rows) assert.equal(output.includes(item.text),false);
});


test("una revisión aprobada declarada no se presenta como autenticada en la ingesta JSONL",()=>{
  const text=jsonl(validRows());
  const result=ingestSourceCorpusJsonlResource(makeResource(text,{
    review:{
      status:"approved",
      reviewerReferences:["reviewer-a","reviewer-b"],
      evidenceReference:"review:approved-declaration",
      reviewedAt:"2026-12-01T14:00:00.000Z",
      adjudicationReference:"adjudication:declared"
    }
  }));
  assert.equal(result.resourceReviewStatus,"approved");
  assert.equal(result.reviewAssurance,"caller-attested-not-authenticated");
  assert.equal(result.gateEffect,"none");
  assert.ok(result.warnings.some(message=>message.includes("no autentica las referencias")));
  const serialized=JSON.stringify(result);
  for(const row of validRows()) assert.equal(serialized.includes(row.text),false);
});

test("verifica hash y longitud exacta del recurso original",()=>{
  const text=jsonl(validRows()),input=makeResource(text);
  const wrongBytes={...input,rawBytes:Buffer.from(text+" ")};
  assert.throws(()=>ingestSourceCorpusJsonlResource(wrongBytes),/SHA-256/);
  const wrongLength={...input,resource:{...input.resource,byteLength:input.resource.byteLength+1}};
  assert.throws(()=>ingestSourceCorpusJsonlResource(wrongLength),/byteLength\/SHA-256/);
  assert.equal(sha256Bytes(input.rawBytes),createHash("sha256").update(input.rawBytes).digest("hex"));
});

test("rechaza duplicados de texto con distinta composición Unicode y espaciado en el mismo tag",()=>{
  const rows=validRows();
  rows[0].text="Ｃafé   abre\r\nhoy.";
  rows[1].text="Cafe\u0301 abre hoy.";
  const input=makeResource(jsonl(rows));
  assert.throws(
    ()=>ingestSourceCorpusJsonlResource(input),
    /Texto duplicado tras normalización Unicode\/espacios en variante es-ES/u
  );
  assert.equal(input.jsonlText.includes("Ｃafé   abre"),true,
    "el texto original se conserva en el payload firmado; la vista normalizada es temporal");
  assert.equal(input.jsonlText.includes("Cafe\u0301"),true);
});

test("la deduplicación Unicode conserva diferencias de mayúsculas",()=>{
  const rows=validRows();
  rows[0].text="CAFÉ abre hoy.";
  rows[1].text="Café abre hoy.";
  const result=ingestSourceCorpusJsonlResource(makeResource(jsonl(rows)));
  assert.equal(result.documentCount,3);
  assert.deepEqual(result.documents.slice(0,2).map(item=>item.textSha256),[
    sha256Utf8(rows[0].text),
    sha256Utf8(rows[1].text)
  ]);
});

test("rechaza BOM UTF-8 en el recurso JSONL incluso cuando el hash coincide",()=>{
  const text="\\uFEFF"+jsonl(validRows());
  assert.throws(
    ()=>ingestSourceCorpusJsonlResource(makeResource(text)),
    /JSON inválido en la línea 1/u
  );
});

test("rechaza bytes UTF-8 inválidos aunque el manifiesto coincida con los bytes brutos",()=>{
  const validText=jsonl(validRows());
  const invalidBytes=Buffer.from(validText,"utf8");
  const marker=invalidBytes.indexOf(Buffer.from("primera","utf8"));
  assert.ok(marker>=0);
  invalidBytes[marker]=0xff;
  const replacementDecodedText=invalidBytes.toString("utf8");
  const input=makeResource(replacementDecodedText);
  const invalidInput={
    ...input,
    rawBytes:invalidBytes,
    resource:{
      ...input.resource,
      byteLength:invalidBytes.byteLength,
      sha256:sha256Bytes(invalidBytes)
    }
  };
  assert.throws(
    ()=>ingestSourceCorpusJsonlResource(invalidInput),
    /La decodificación UTF-8 del JSONL no representa exactamente sus bytes originales/u
  );
});

test("rechaza sustitutos Unicode aislados dentro del texto de un documento",()=>{
  const rows=validRows();
  rows[0].text="Texto con sustituto aislado: \\uD800";
  assert.throws(
    ()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),
    /text vacío, mal formado o fuera del límite/u
  );
});

test("rechaza traducciones, adaptaciones y origen desconocido",()=>{
  const rows=validRows();rows[0].sourceOrigin="translated";
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/origen original monolingüe/);
});

test("rechaza variantes que no pertenecen al manifiesto o recurso",()=>{
  const rows=validRows();rows[0].variantTag="pt-BR";
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/variantTag no pertenece/);
  const input=makeResource(jsonl(validRows()),{languageTag:"es",variantTags:["es-MX"]});
  assert.throws(()=>ingestSourceCorpusJsonlResource(input),/no pertenecen al manifiesto/);
});

test("rechaza fuentes repartidas entre particiones",()=>{
  const rows=validRows();rows[1].sourceId="source-1";
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/Fuga de partición/);
});

test("rechaza cambios de titular para una misma fuente",()=>{
  const rows=validRows();
  rows[1].sourceId="source-1";rows[1].partition="development";rows[1].sourceOwnerId="owner-other";
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/cambió de sourceOwnerId/);
});

test("rechaza originales, derechos o privacidad sin aprobar",()=>{
  for(const overrides of [
    {rightsStatus:"pending"},{privacyStatus:"pending"},{sourceAvailable:false},
    {rightsBasis:"third-party-license"}
  ]) {
    const rows=validRows();rows[0]={...rows[0],...overrides};
    assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/falta original|rightsBasis|derechos|privacidad|titularidad original del proyecto/i);
  }
});

test("conserva dirección mixta sin atribuirla al observador de manera falsa",()=>{
  const rows=validRows().map(item=>({...item,direction:"mixed"}));
  const result=ingestSourceCorpusJsonlResource(makeResource(jsonl(rows)));
  assert.ok(result.documents.every(item=>item.sourceDirection==="mixed"));
  assert.ok(result.documents.every(item=>item.observerDirection==="ltr"));
  assert.ok(result.warnings.some(item=>item.includes("mixed/neutral")));
});

test("procesa RTL árabe con la dirección base propia del idioma",()=>{
  const rows=[
    row({documentId:"ar-1",variantTag:"ar-EG",text:"هذه حكاية أولى.",sourceId:"ar-source-1",sourceOwnerId:"ar-owner-1",partition:"development",genre:"fiction",direction:"rtl",script:"Arab",overrides:{goldBaseLanguages:["ar"]}}),
    row({documentId:"ar-2",variantTag:"ar-EG",text:"في القرية بدأت قصة ثانية.",sourceId:"ar-source-2",sourceOwnerId:"ar-owner-2",partition:"validation",genre:"memoir",direction:"rtl",script:"Arab",overrides:{goldBaseLanguages:["ar"]}}),
    row({documentId:"ar-3",variantTag:"ar-EG",text:"عاد المسافر في نهاية الرحلة.",sourceId:"ar-source-3",sourceOwnerId:"ar-owner-1",partition:"test",genre:"fiction",direction:"rtl",script:"Arab",overrides:{goldBaseLanguages:["ar"]}})
  ];
  const input=makeResource(jsonl(rows),{
    resourceId:"ar-literary-001",languageTag:"ar-EG",variantTags:["ar-EG"],
    observedScripts:["Arab"],direction:"rtl"
  });
  input.baseLanguage="ar";input.targetVariantTags=["ar","ar-EG"];
  const result=ingestSourceCorpusJsonlResource(input);
  assert.ok(result.documents.every(item=>item.language==="ar"&&item.observerDirection==="rtl"));
});

test("rechaza scripts no declarados por el recurso",()=>{
  const input=makeResource(jsonl(validRows()),{observedScripts:["Cyrl"]});
  assert.throws(()=>ingestSourceCorpusJsonlResource(input),/script no está declarado/);
});

test("rechaza JSONL vacío, líneas vacías y texto Unicode mal formado",()=>{
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource("")),/jsonlText está vacío/);
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(validRows())+"\n")),/Línea JSONL vacía/);
  const rows=validRows();rows[0].text="texto \ud800";
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/text vacío, mal formado/);
});

test("rechaza campos gold en recursos literarios y acepta solo revisión pending",()=>{
  const rows=validRows();rows[0].goldReviewReference="fake";
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(rows))),/no puede incluir gold/);
  const input=makeResource(jsonl(validRows()),{
    review:{status:"rejected",reviewerReferences:["reviewer"],evidenceReference:"rejected"}
  });
  assert.throws(()=>ingestSourceCorpusJsonlResource(input),/No se procesan recursos rechazados/);
});

test("rechaza recursos encargados o de terceros aunque tengan cesión al proyecto",()=>{
  const text=jsonl(validRows());
  const commissioned=makeResource(text,{origin:"project-commissioned"});
  assert.throws(()=>ingestSourceCorpusJsonlResource(commissioned),/project-authored|terceros/);
  const directPermissionRows=validRows().map(item=>({...item,rightsBasis:"direct-permission"}));
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(jsonl(directPermissionRows))),/titularidad original del proyecto|terceros/);
});

test("no fusiona variantes: solo informa los tags que contiene el recurso",()=>{
  const result=ingestSourceCorpusJsonlResource(makeResource(jsonl(validRows())));
  assert.deepEqual(result.variantResults.map(item=>item.languageTag),["es-ES"]);
  assert.equal(result.variantResults.some(item=>item.languageTag==="es-MX"),false);
});


function makeApprovedResource() {
  const text=jsonl(validRows());
  return makeResource(text,{
    review:{
      status:"approved",
      reviewerReferences:["reviewer-a","reviewer-b"],
      evidenceReference:"review:approved-original",
      reviewedAt:"2026-12-01T14:00:00.000Z",
      adjudicationReference:"adjudication:approved-original"
    }
  });
}

function signApprovedResource(input=makeApprovedResource()) {
  const signers=[
    ["creator:writer-team-1","creator","key-creator"],
    ["reviewer-a","reviewer","key-reviewer-a"],
    ["reviewer-b","reviewer","key-reviewer-b"]
  ];
  const keys=[];
  const attestations=[];
  for(const [signerReference,role,keyId] of signers) {
    const pair=generateKeyPairSync("ed25519");
    const privateKeyPem=pair.privateKey.export({type:"pkcs8",format:"pem"}).toString();
    const publicKeyPem=pair.publicKey.export({type:"spki",format:"pem"}).toString();
    keys.push({
      keyId,signerReference,algorithm:"Ed25519",publicKeyPem,
      roles:[role],status:"active"
    });
    attestations.push(signSourceCorpusJsonlResource(
      input,signerReference,keyId,role,privateKeyPem
    ));
  }
  return {
    input,
    attestations,
    trustStore:{version:"1",projectId:input.projectId,keys}
  };
}

test("payload firmado del JSONL vincula manifiesto y bytes sin incorporar texto literal",()=>{
  const input=makeApprovedResource();
  const payload=createSourceCorpusJsonlAttestationPayload(input);
  assert.ok(payload.includes(input.resource.sha256));
  assert.ok(payload.includes(String(input.rawBytes.byteLength)));
  assert.equal(payload.includes(validRows()[0].text),false);
  assert.equal(payload.includes("La primera historia comienza"),false);
  assert.equal(payload.includes(input.resource.creatorReference),true);
  assert.equal(payload.includes("reviewer-a"),true);
});

test("la ingesta JSONL verificada exige firmas del creador y todos los revisores",()=>{
  const signed=signApprovedResource();
  const result=ingestVerifiedSourceCorpusJsonlResource(
    signed.input,signed.trustStore,signed.attestations
  );
  assert.equal(result.resourceReviewStatus,"approved");
  assert.equal(result.reviewAssurance,"first-party-ed25519-signatures-verified");
  assert.equal(result.authenticatedSignerCount,3);
  assert.equal(result.documentCount,3);
  assert.equal(result.gateEffect,"none");
  assert.ok(result.warnings.some(message=>message.includes("recalculó SHA-256")));
  const serialized=JSON.stringify(result);
  for(const item of validRows()) assert.equal(serialized.includes(item.text),false);
});

test("la firma del recurso falla si cambian los bytes del JSONL y se actualizan sus hashes",()=>{
  const signed=signApprovedResource();
  const alteredText=signed.input.jsonlText.replace("primera historia","historia modificada");
  const alteredBytes=Buffer.from(alteredText,"utf8");
  const alteredInput={
    ...signed.input,
    jsonlText:alteredText,
    rawBytes:alteredBytes,
    resource:{
      ...signed.input.resource,
      byteLength:alteredBytes.byteLength,
      sha256:sha256Bytes(alteredBytes)
    }
  };
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(alteredInput,signed.trustStore,signed.attestations),
    /firma inválida o un payload alterado/
  );
});

test("la ingesta firmada rechaza firma ausente, duplicada o firmante inesperado",()=>{
  const signed=signApprovedResource();
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(
      signed.input,signed.trustStore,signed.attestations.filter(item=>item.signerReference!=="reviewer-b")
    ),
    /exactamente una firma/
  );
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(
      signed.input,signed.trustStore,[...signed.attestations,signed.attestations[0]]
    ),
    /exactamente una firma/
  );
  const unexpected=signed.attestations.map(item=>item.signerReference==="reviewer-b"
    ? {...item,signerReference:"reviewer-outsider"}
    : item);
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(signed.input,signed.trustStore,unexpected),
    /rol o referencia no corresponde/
  );
});

test("la ingesta firmada verifica las atestaciones antes de ejecutar la extracción",()=>{
  const signed=signApprovedResource();
  const constrainedInput={...signed.input,maxDocuments:0};
  const missingReviewer=signed.attestations.filter(item=>item.signerReference!=="reviewer-b");
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(
      constrainedInput,signed.trustStore,missingReviewer
    ),
    /exactamente una firma/
  );
});

test("la ingesta firmada rechaza trust store de otro proyecto y claves revocadas",()=>{
  const signed=signApprovedResource();
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(
      signed.input,{...signed.trustStore,projectId:"other-project"},signed.attestations
    ),
    /otro proyecto/
  );
  const revoked={
    ...signed.trustStore,
    keys:signed.trustStore.keys.map(key=>key.keyId==="key-reviewer-a"
      ? {...key,status:"revoked"}
      : key)
  };
  assert.throws(
    ()=>ingestVerifiedSourceCorpusJsonlResource(signed.input,revoked,signed.attestations),
    /revocada/
  );
});

test("la ingesta firmada exige revisión aprobada, fecha y adjudicación explícitas",()=>{
  const pending=makeResource(jsonl(validRows()));
  assert.throws(
    ()=>createSourceCorpusJsonlAttestationPayload(pending),
    /status = approved/
  );
  const missingAdjudication=makeApprovedResource();
  missingAdjudication.resource={
    ...missingAdjudication.resource,
    review:{...missingAdjudication.resource.review,adjudicationReference:undefined}
  };
  assert.throws(
    ()=>createSourceCorpusJsonlAttestationPayload(missingAdjudication),
    /adjudicationReference/
  );
});

test("la ruta normal conserva la garantía no autenticada aunque el manifiesto declare approved",()=>{
  const input=makeApprovedResource();
  const result=ingestSourceCorpusJsonlResource(input);
  assert.equal(result.resourceReviewStatus,"approved");
  assert.equal(result.reviewAssurance,"caller-attested-not-authenticated");
  assert.equal(result.authenticatedSignerCount,undefined);
});


test("incluye puntuación en los recibos JSONL y declara parcialidad por presupuesto",()=>{
  const rows=validRows().map((item,index)=>({...item,text:"Texto, con signo? y final " + ["A","B","C"][index] + "."}));
  const text=jsonl(rows);
  const result=ingestSourceCorpusJsonlResource(makeResource(text));
  assert.ok(result.documents.every(item=>item.familyCounts["punctuation-mark"]===3));
  assert.equal(result.variantResults[0].familyCounts["punctuation-mark"],9);
  assert.ok(result.documents.every(item=>!item.partialFamilies.includes("punctuation-mark")));

  const partial=ingestSourceCorpusJsonlResource({
    ...makeResource(text),
    maxPunctuationMarksPerDocument:1
  });
  assert.equal(partial.status,"partial");
  assert.ok(partial.documents.every(item=>item.familyCounts["punctuation-mark"]===1));
  assert.ok(partial.documents.every(item=>item.partialFamilies.includes("punctuation-mark")));
  assert.ok(partial.documents.every(item=>item.extractionStatus==="partial"));
});

test("ingiere y cuenta eojeol coreanos como familia independiente por variante",()=>{
  const rows=[
    row({documentId:"ko-1",variantTag:"ko",script:"Hang",direction:"ltr",text:"나는 학교에 간다.",sourceId:"ko-source-1",sourceOwnerId:"ko-owner-1",partition:"development",genre:"fiction",overrides:{goldBaseLanguages:["ko"]}}),
    row({documentId:"ko-2",variantTag:"ko",script:"Hang",direction:"ltr",text:"오늘 이야기를 쓴다.",sourceId:"ko-source-2",sourceOwnerId:"ko-owner-2",partition:"validation",genre:"memoir",overrides:{goldBaseLanguages:["ko"]}}),
    row({documentId:"ko-3",variantTag:"ko",script:"Hang",direction:"ltr",text:"작가가 장면을 기록한다.",sourceId:"ko-source-3",sourceOwnerId:"ko-owner-1",partition:"test",genre:"fiction",overrides:{goldBaseLanguages:["ko"]}})
  ];
  const text=jsonl(rows);
  const base=makeResource(text,{
    resourceId:"ko-literary-001",
    relativePath:"resources/ko-literary-001.jsonl",
    languageTag:"ko",
    variantTags:["ko"],
    observedScripts:["Hang"],
    direction:"ltr"
  });
  const result=ingestSourceCorpusJsonlResource({
    ...base,
    baseLanguage:"ko",
    targetVariantTags:["ko"]
  });
  assert.equal(result.version,"0.3.0");
  assert.ok(result.documents.every(item=>item.familyCounts["eojeol-candidate"]===3));
  assert.equal(result.variantResults[0].familyCounts["eojeol-candidate"],9);
  assert.ok(result.documents.every(item=>!item.partialFamilies.includes("eojeol-candidate")));
  assert.equal(result.gateEffect,"none");
});

test("rechaza un presupuesto inválido de marcas en la ingesta JSONL",()=>{
  assert.throws(
    ()=>ingestSourceCorpusJsonlResource({
      ...makeResource(jsonl(validRows())),
      maxPunctuationMarksPerDocument:0
    }),
    /maxPunctuationMarksPerDocument/
  );
});

test("limita el anidamiento JSON para evitar agotamiento de pila durante la auditoría de claves",()=>{
  let deepValue=0;
  for(let depth=0;depth<140;depth+=1) deepValue=[deepValue];
  const rows=validRows();
  const deepText=[JSON.stringify({...rows[0],nested:deepValue}),...rows.slice(1).map(item=>JSON.stringify(item))].join("\n");
  assert.throws(
    ()=>ingestSourceCorpusJsonlResource(makeResource(deepText)),
    /Anidamiento JSON superior a 128 niveles en línea 1/u
  );
});

test("rechaza claves JSON duplicadas incluso cuando JSON.parse conservaría silenciosamente la última",()=>{
  const text=jsonl(validRows());
  const ambiguous=text.replace('"documentId":"doc-1"','"documentId":"doc-1","\\u0064ocumentId":"shadow-doc"');
  assert.throws(()=>ingestSourceCorpusJsonlResource(makeResource(ambiguous)),/Clave JSON duplicada en línea 1: documentId/u);
});
