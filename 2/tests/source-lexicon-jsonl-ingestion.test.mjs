import test from "node:test";
import assert from "node:assert/strict";
import { ingestSourceLexiconJsonlResource, sha256Bytes } from "../dist/index.js";

const rows = [
  {schemaVersion:"1.0.0",entryId:"es-home-001",conceptId:"HOME",languageTag:"es",variantTag:"es",lemma:"hogar",partOfSpeech:"noun",glossEs:"hogar",definitionEs:"Definición de prueba original.",authorship:"project-original-ai-assisted-draft",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review"},
  {schemaVersion:"1.0.0",entryId:"es-water-001",conceptId:"WATER",languageTag:"es",variantTag:"es",lemma:"agua",partOfSpeech:"noun",glossEs:"agua",definitionEs:"Otra definición original de prueba.",authorship:"project-original-ai-assisted-draft",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review"}
];

function makeInput(items=rows,resourceOverrides={}) {
  const text=items.map(row=>JSON.stringify(row)).join("\n")+"\n";
  const rawBytes=Buffer.from(text,"utf8");
  return {
    baseLanguage:"es",
    targetVariantTags:["es","es-ES","es-MX"],
    resource:{
      resourceId:"own-es-lexicon-test",family:"lexicon",format:"jsonl",
      byteLength:rawBytes.byteLength,sha256:sha256Bytes(rawBytes),
      languageTag:"es",variantTags:["es"],origin:"project-authored",
      rightsHolderReference:"project",rightsGrantReference:"owner-instruction:test",
      creatorReference:"assistant-authored:test",sourceReference:"project-original:test",
      createdAt:"2026-11-30T00:00:00.000Z",privacyStatus:"non-personal",
      review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:test"},
      ...resourceOverrides
    },
    rawBytes,jsonlText:text
  };
}

test("acepta borradores léxicos propios asistidos por IA sin exponer palabras",()=>{
  const result=ingestSourceLexiconJsonlResource(makeInput());
  assert.equal(result.status,"pending-review");
  assert.equal(result.baseLanguage,"es");
  assert.equal(result.entryCount,2);
  assert.equal(result.distinctConceptCount,2);
  assert.deepEqual(result.conceptIds,["HOME","WATER"]);
  assert.equal(result.resourceReviewStatus,"pending");
  assert.equal(result.gateEffect,"none");
  const serialized=JSON.stringify(result);
  assert.equal(serialized.includes("hogar"),false);
  assert.equal(serialized.includes("Definición de prueba"),false);
});

test("bloquea SHA-256 o byteLength incorrectos",()=>{
  const input=makeInput();
  assert.throws(()=>ingestSourceLexiconJsonlResource({...input,rawBytes:Buffer.from(input.jsonlText+" ")}),/byteLength\/SHA-256/);
  assert.throws(()=>ingestSourceLexiconJsonlResource({...input,resource:{...input.resource,sha256:"0".repeat(64)}}),/byteLength\/SHA-256/);
});

test("rechaza contenido con titularidad u origen externo y políticas ajenas",()=>{
  const input=makeInput();
  assert.throws(()=>ingestSourceLexiconJsonlResource({...input,resource:{...input.resource,origin:"licensed-third-party"}}),/contenido original creado/);
  assert.throws(()=>ingestSourceLexiconJsonlResource({...input,resource:{...input.resource,creatorReference:"unknown:creator"}}),/referencias internas/);
  assert.throws(()=>ingestSourceLexiconJsonlResource({...input,resource:{...input.resource,sourceReference:"third-party:source"}}),/referencias internas/);
  const altered={...rows[0],sourcePolicy:"public-dataset"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([altered])),/autoría AI-assisted/);
});

test("rechaza variantes y lenguas que no coinciden con el paquete",()=>{
  const otherLanguage={...rows[0],languageTag:"pt",variantTag:"pt"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([otherLanguage])),/no coincide con idioma\/variante|no corresponde a uno de los 30 idiomas/);
  const otherVariant={...rows[0],variantTag:"es-MX"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([otherVariant])),/no coincide con idioma\/variante|no corresponde a uno de los 30 idiomas/);
});

test("rechaza duplicados, campos adicionales y líneas vacías",()=>{
  const duplicate=[rows[0],{...rows[1],entryId:rows[0].entryId}];
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput(duplicate)),/entryId duplicados/);
  const extra={...rows[0],privateField:"unexpected"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([extra])),/campos ausentes o no admitidos/);
  const input=makeInput();
  const text=input.jsonlText+"\n";
  const bytes=Buffer.from(text,"utf8");
  const malformed={...input,jsonlText:text,rawBytes:bytes,resource:{...input.resource,byteLength:bytes.byteLength,sha256:sha256Bytes(bytes)}};
  assert.throws(()=>ingestSourceLexiconJsonlResource(malformed),/línea vacía/);
});

test("no permite declarar revisión aprobada sin un expediente humano",()=>{
  const approved={...rows[0],reviewStatus:"approved-native-speaker-review"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([approved])),/autoría AI-assisted y revisión pendiente/);
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput(rows,{review:{status:"approved",reviewerReferences:["r1","r2"],evidenceReference:"approved"}})),/revisión pending/);
});


test("acepta la etiqueta original AI-assisted de la expansión y conserva la trazabilidad",()=>{
  const expandedRows=rows.map((row,index)=>({...row,authorship:"assistant-generated-original-draft",...(index===0?{semanticScopeEs:"Alcance semántico de prueba, escrito por el proyecto."}:{})}));
  const result=ingestSourceLexiconJsonlResource(makeInput(expandedRows));
  assert.equal(result.authorship,"assistant-generated-original-draft");
  assert.equal(result.entryCount,2);
  assert.equal(result.status,"pending-review");
});

test("rechaza mezcla de etiquetas de autoría dentro de un mismo recurso",()=>{
  const mixed=[rows[0],{...rows[1],authorship:"assistant-generated-original-draft"}];
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput(mixed)),/mezcla etiquetas de autoría/);
});

test("rechaza autoría humana no acreditada o etiquetas desconocidas",()=>{
  const human={...rows[0],authorship:"human-authored"};
  const unknown={...rows[0],authorship:"third-party-derived"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([human])),/etiqueta admitida de autoría/);
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([unknown])),/etiqueta admitida de autoría/);
});


test("rechaza propiedades JSONL no declaradas incluso si semanticScopeEs es admitido",()=>{
  const extra={...rows[0],unknownScopeField:"unexpected"};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([extra])),/campos ausentes o no admitidos/);
  const invalidScope={...rows[0],semanticScopeEs:""};
  assert.throws(()=>ingestSourceLexiconJsonlResource(makeInput([invalidScope])),/semanticScopeEs no es una cadena válida/);
});
