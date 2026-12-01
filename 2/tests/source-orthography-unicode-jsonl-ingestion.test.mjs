import test from "node:test";
import assert from "node:assert/strict";
import { ingestSourceOrthographyUnicodeJsonlResource, sha256Bytes } from "../dist/index.js";

const types=[
  "base-script","distinctive-letter-sequence","combining-or-composition-sample",
  "punctuation-sample","digit-sample","mixed-script-sample"
];

function codePoints(text) {
  return [...text].map(char=>"U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
}

const rows=types.map((sampleType,index)=>{
  const base=["nube","ñ á","é / e","¿Qué?","12345","A-漢字"][index];
  const text=index===2?base+String.fromCharCode(0x0301):base;
  const points=codePoints(text);
  return {
    schemaVersion:"1.0.0",
    sampleId:"es-orthography-"+String(index+1).padStart(2,"0"),
    languageTag:"es",variantTag:"es",sampleType,text,
    codePoints:points,codePointCount:points.length,
    noteEs:"Nota original de fixture para validar estructura.",
    authorship:"assistant-generated-original-sample",
    sourcePolicy:"no-third-party-dataset-used",
    reviewStatus:"pending-native-speaker-review"
  };
});

function makeInput(items=rows,resourceOverrides={}) {
  const jsonlText=items.map(item=>JSON.stringify(item)).join("\n")+"\n";
  const rawBytes=Buffer.from(jsonlText,"utf8");
  return {
    baseLanguage:"es",targetVariantTags:["es","es-ES","es-MX"],
    resource:{
      resourceId:"own-es-orthography-test",family:"orthography-unicode",
      relativePath:"resources/own-es-orthography-test.jsonl",format:"jsonl",
      byteLength:rawBytes.byteLength,sha256:sha256Bytes(rawBytes),
      languageTag:"es",variantTags:["es"],observedScripts:["Latn"],direction:"ltr",
      origin:"project-authored",rightsHolderReference:"project",
      rightsGrantReference:"owner-instruction:test",creatorReference:"assistant-authored:test",
      sourceReference:"project-original:orthography-test",createdAt:"2026-12-01T00:00:00.000Z",
      privacyStatus:"non-personal",
      review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:test"},
      ...resourceOverrides
    },
    rawBytes,jsonlText
  };
}

test("recibe seis tipos de muestra y devuelve solo metadatos, sin texto",()=>{
  const result=ingestSourceOrthographyUnicodeJsonlResource(makeInput());
  assert.equal(result.status,"pending-review");
  assert.equal(result.sampleCount,6);
  assert.equal(result.sampleReviewStatus,"pending-native-speaker-review");
  assert.equal(result.resourceReviewStatus,"pending");
  assert.equal(result.gateEffect,"none");
  assert.equal(result.direction,"ltr");
  assert.deepEqual(result.sampleTypeCounts,Object.fromEntries(types.map(type=>[type,1])));
  assert.equal(result.mixedScriptAudit.status,"signal-present");
  assert.deepEqual(result.mixedScriptAudit.detectedScripts,["Hani","Latn"]);
  assert.equal(result.mixedScriptAudit.detectedScriptCount,2);
  const serialized=JSON.stringify(result);
  assert.equal(serialized.includes("nube"),false);
  assert.equal(serialized.includes("Nota original"),false);
  assert.equal(serialized.includes("U+00F1"),false);
});

test("advierte si la muestra de mezcla solo contiene una escritura reconocible",()=>{
  const oneScript=rows.map((row,index)=>{
    if(index!==5) return row;
    const text="ABC-123";
    const points=codePoints(text);
    return {...row,text,codePoints:points,codePointCount:points.length};
  });
  const result=ingestSourceOrthographyUnicodeJsonlResource(makeInput(oneScript));
  assert.equal(result.status,"pending-review");
  assert.equal(result.mixedScriptAudit.status,"warning");
  assert.deepEqual(result.mixedScriptAudit.detectedScripts,["Latn"]);
  assert.equal(result.mixedScriptAudit.warningCode,"fewer-than-two-recognized-letter-scripts");
  const serialized=JSON.stringify(result);
  for(const forbidden of ["ABC-123","sampleId","U+0041","Nota original"]) {
    assert.equal(serialized.includes(forbidden),false,forbidden);
  }
});

test("detecta escrituras árabe, china y coreana en muestras mixtas",()=>{
  const audit=(text)=>{
    const mixed=rows.map((row,index)=>{
      if(index!==5) return row;
      const points=codePoints(text);
      return {...row,text,codePoints:points,codePointCount:points.length};
    });
    return ingestSourceOrthographyUnicodeJsonlResource(makeInput(mixed)).mixedScriptAudit;
  };
  assert.deepEqual(audit("العربية ABC 123").detectedScripts,["Arab","Latn"]);
  assert.deepEqual(audit("日本語ABC123").detectedScripts,["Hani","Latn"]);
  assert.deepEqual(audit("한국어ABC123").detectedScripts,["Hang","Latn"]);
});

test("rechaza IDs de muestra cuyo prefijo no coincide con el idioma del paquete",()=>{
  const wrong=rows.map((row,index)=>index===0?{...row,sampleId:"en-orthography-01"}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(wrong)),/sampleId no corresponde/);
});

test("rechaza SHA-256 y byteLength incorrectos",()=>{
  const input=makeInput();
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource({
    ...input,rawBytes:Buffer.from(input.jsonlText+" ")
  }),/byteLength\/SHA-256/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource({
    ...input,resource:{...input.resource,sha256:"0".repeat(64)}
  }),/byteLength\/SHA-256/);
});

test("rechaza texto cuyo arreglo U+ no representa exactamente los caracteres",()=>{
  const wrong=rows.map((row,index)=>index===0?{...row,codePoints:row.codePoints.map((value,position)=>position===0?"U+0061":value)}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(wrong)),/codePoints no corresponde/);
  const badCount=rows.map((row,index)=>index===0?{...row,codePointCount:99}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(badCount)),/codePointCount/);
});

test("rechaza sustitutos incompletos, IDs duplicados y tipos ausentes",()=>{
  const surrogate=rows.map((row,index)=>index===0?{
    ...row,text:String.fromCharCode(0xd800),codePoints:["U+D800"],codePointCount:1
  }:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(surrogate)),/sustituto alto/);
  const duplicate=rows.map((row,index)=>index===1?{...row,sampleId:rows[0].sampleId}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(duplicate)),/sampleId duplicados/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(rows.slice(0,5))),/exactamente seis/);
});

test("rechaza campos desconocidos y tipos repetidos",()=>{
  const extra=rows.map((row,index)=>index===0?{...row,externalSource:"dataset"}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(extra)),/campos ausentes o no admitidos/);
  const duplicateType=rows.map((row,index)=>index===1?{...row,sampleType:rows[0].sampleType}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(duplicateType)),/repite un sampleType/);
});

test("rechaza autoría, procedencia, derechos o revisión no admitidos",()=>{
  const external=rows.map((row,index)=>index===0?{...row,authorship:"third-party-text"}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(external)),/autoría original o revisión pending/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(rows,{origin:"licensed-third-party"})),/contenido original creado/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(rows,{sourceReference:"external:dataset"})),/referencias internas/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(rows,{
    review:{status:"approved",reviewerReferences:["r1","r2"],evidenceReference:"evidence"}
  })),/revisión pending/);
});

test("rechaza idioma, escritura, dirección y JSONL malformados",()=>{
  const wrongTag=rows.map((row,index)=>index===0?{...row,variantTag:"pt"}:row);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(wrongTag)),/no corresponde al idioma/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(rows,{observedScripts:["Latn","Latn"]})),/observedScripts/);
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(makeInput(rows,{direction:"vertical"})),/direction/);
  const source=makeInput();
  const malformedText=["{bad json}",...rows.slice(1).map(row=>JSON.stringify(row))].join("\n")+"\n";
  const malformedBytes=Buffer.from(malformedText,"utf8");
  const malformed={...source,jsonlText:malformedText,rawBytes:malformedBytes,
    resource:{...source.resource,byteLength:malformedBytes.byteLength,sha256:sha256Bytes(malformedBytes)}};
  assert.throws(()=>ingestSourceOrthographyUnicodeJsonlResource(malformed),/no contiene JSON/);
});
