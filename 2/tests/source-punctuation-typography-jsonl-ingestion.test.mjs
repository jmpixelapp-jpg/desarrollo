import test from "node:test";
import assert from "node:assert/strict";
import { sha256Bytes, ingestSourcePunctuationTypographyJsonlResource } from "../dist/index.js";

const types=["statement","question","quotation","dialogue","number-date","ellipsis"];
const texts=[
  "La puerta quedó cerrada.",
  "¿Has visto la llave de latón?",
  "Inez escribió: «La puerta oriental está abierta».",
  "—Volveré al amanecer —dijo Mara.",
  "La fecha anotada fue 04/12/2026.",
  "Esperó junto al umbral..."
];
function codePoints(text) {
  return [...text].map(char=>"U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
}
const rows=types.map((sampleType,index)=>{
  const text=texts[index];
  const points=codePoints(text);
  return {
    schemaVersion:"1.0.0",
    sampleId:"es-punct-"+String(index+1).padStart(3,"0"),
    languageTag:"es",
    variantTag:"es",
    observedScripts:["Latn"],
    direction:"ltr",
    sampleType,
    text,
    noteEs:"Borrador de puntuación original pendiente de revisión.",
    codePointCount:points.length,
    codePoints:points,
    authorship:"assistant-generated-original-sample",
    sourcePolicy:"no-third-party-dataset-used",
    reviewStatus:"pending-native-speaker-review",
    rightsReviewStatus:"pending-formal-human-confirmation"
  };
});
function makeInput(items=rows,resourceOverrides={}) {
  const jsonlText=items.map(item=>JSON.stringify(item)).join("\n")+"\n";
  const rawBytes=Buffer.from(jsonlText,"utf8");
  return {
    baseLanguage:"es",
    targetVariantTags:["es","es-ES","es-MX"],
    resource:{
      resourceId:"own-es-punctuation-test",
      family:"punctuation-typography",
      relativePath:"resources/es-punctuation.jsonl",
      format:"jsonl",
      byteLength:rawBytes.byteLength,
      sha256:sha256Bytes(rawBytes),
      languageTag:"es",
      variantTags:["es"],
      observedScripts:["Latn"],
      direction:"ltr",
      origin:"project-authored",
      rightsHolderReference:"project",
      rightsGrantReference:"owner-instruction:test",
      creatorReference:"assistant-authored:test",
      sourceReference:"project-original:punctuation-test",
      createdAt:"2026-12-01T00:00:00.000Z",
      privacyStatus:"non-personal",
      review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:test"},
      ...resourceOverrides
    },
    rawBytes,
    jsonlText
  };
}
test("ingesta seis clases de puntuación como borrador pending y no devuelve texto",()=>{
  const result=ingestSourcePunctuationTypographyJsonlResource(makeInput());
  assert.equal(result.status,"pending-review");
  assert.equal(result.sampleCount,6);
  assert.equal(result.sampleReviewStatus,"pending-native-speaker-review");
  assert.equal(result.rightsReviewStatus,"pending-formal-human-confirmation");
  assert.equal(result.resourceReviewStatus,"pending");
  assert.equal(result.gateEffect,"none");
  assert.equal(result.runtimeEffect,"none-until-human-review");
  assert.deepEqual(result.sampleTypeCounts,Object.fromEntries(types.map(type=>[type,1])));
  const serialized=JSON.stringify(result);
  for(const secret of texts) assert.equal(serialized.includes(secret),false);
  assert.equal(serialized.includes("Borrador de puntuación"),false);
});
test("rechaza bytes, SHA y texto que no corresponden al mismo archivo",()=>{
  const input=makeInput();
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource({...input,rawBytes:Buffer.from(input.jsonlText+" ")}),/byteLength\/SHA-256/);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource({...input,resource:{...input.resource,sha256:"0".repeat(64)}}),/byteLength\/SHA-256/);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource({...input,jsonlText:input.jsonlText+" "}),/no representa exactamente/);
});
test("rechaza muestras duplicadas, incompletas, de otra variante o con campos extra",()=>{
  const duplicate=rows.map((row,index)=>index===1?{...row,sampleId:rows[0].sampleId}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(duplicate)),/sampleId inválido/);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(rows.slice(0,5))),/exactamente seis/);
  const wrongVariant=rows.map((row,index)=>index===0?{...row,variantTag:"es-MX"}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(wrongVariant)),/variante exacta/);
  const extra=rows.map((row,index)=>index===0?{...row,sourceId:"third-party"}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(extra)),/campos ausentes o no admitidos/);
});
test("rechaza autoría externa y cualquier muestra marcada como aprobada sin revisión",()=>{
  const external=rows.map((row,index)=>index===0?{...row,authorship:"third-party-text"}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(external)),/autoría original/);
  const approved=rows.map((row,index)=>index===0?{...row,reviewStatus:"approved-native-speaker-review"}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(approved)),/revisión pendiente/);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(rows,{origin:"licensed-third-party"})),/contenido original/);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(rows,{review:{status:"approved",reviewerReferences:["a","b"],evidenceReference:"signed"}})),/pending/);
});
test("rechaza dirección, escritura, codepoints y UTF-16 malformados",()=>{
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(rows,{direction:"vertical"})),/direction/);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(rows,{observedScripts:["Latn","Latn"]})),/observedScripts/);
  const badPoints=rows.map((row,index)=>index===0?{...row,codePoints:["U+0000"],codePointCount:1}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(badPoints)),/codePoints/);
  const badUtf16=rows.map((row,index)=>index===0?{...row,text:String.fromCharCode(0xd800),codePoints:["U+D800"],codePointCount:1}:row);
  assert.throws(()=>ingestSourcePunctuationTypographyJsonlResource(makeInput(badUtf16)),/UTF-16 malformado/);
});
