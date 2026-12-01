import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sha256Utf8, utf8ByteLength } from "../dist/index.js";
import { auditAssistantGeneratedCorpus } from "../scripts/audit-assistant-generated-corpus.mjs";

const TEST_DIRECTORY=dirname(fileURLToPath(import.meta.url));
const DATA_DIRECTORY=resolve(TEST_DIRECTORY,"../data/assistant-generated-corpus-pilot");

async function loadPilot() {
  const [registryText,jsonlText]=await Promise.all([
    readFile(resolve(DATA_DIRECTORY,"registry.json"),"utf8"),
    readFile(resolve(DATA_DIRECTORY,"corpus-pilot-30-97.jsonl"),"utf8")
  ]);
  return {registry:JSON.parse(registryText),jsonlText};
}

test("audita 30 idiomas, 97 variantes y 291 borradores AI-assisted sin abrir puertas",async()=>{
  const input=await loadPilot();
  const report=auditAssistantGeneratedCorpus(input);
  assert.equal(report.status,"technical-input-audit-complete");
  assert.equal(report.baseLanguageCount,30);
  assert.equal(report.variantCount,97);
  assert.equal(report.documentCount,291);
  assert.equal(report.documentsPerVariant,3);
  assert.ok(report.processedCodePoints>0);
  assert.ok(report.checkedUtf16Spans>0);
  assert.equal(report.variants.length,97);
  assert.ok(report.variants.every(item=>item.documentCount===3));
  assert.ok(report.variants.every(item=>item.scriptCoverageComplete));
  assert.ok(report.variants.every(item=>item.directionSignalPresent));
  assert.ok(report.variants.every(item=>item.graphemeClusters>0));
  assert.ok(report.variants.every(item=>item.numericCandidates>=1));
  assert.ok(report.variants.every(item=>item.expectedDigitCandidateCount===3));
  assert.ok(report.variants.every(item=>item.expectedDigitSystemPresent));
  assert.ok(report.variants.some(item=>item.quoteSpans>0));
  assert.equal(report.expectedDigitCandidateCount,291);
  assert.equal(report.numericCandidates,291);
  assert.equal(report.digitSystemCoverage.length,8);
  assert.equal(report.humanAuthored,false);
  assert.equal(report.goldStatus,"not-gold");
  assert.equal(report.empiricalStatus,"non-human-empirical");
  assert.equal(report.productIntakeEligible,false);
  assert.equal(report.gateEffect,"none");
  assert.equal(report.officialGData30,"unchanged");
  assert.equal(report.officialGExtract30,"unchanged");
  assert.equal(report.interpretation,"BLOCKED");
  const serialized=JSON.stringify(report);
  assert.equal(serialized.includes('"text":'),false);
  assert.equal(serialized.includes("At dawn, Mara"),false);
});

test("rechaza bytes distintos del SHA-256 registrado",async()=>{
  const input=await loadPilot();
  assert.throws(
    ()=>auditAssistantGeneratedCorpus({...input,jsonlText:input.jsonlText+" "}),
    /byteLength o SHA-256/
  );
});

test("rechaza una fila que intente presentarse como escritura humana",async()=>{
  const input=await loadPilot();
  const lines=input.jsonlText.trimEnd().split("\n");
  const row=JSON.parse(lines[0]);
  row.humanAuthored=true;
  lines[0]=JSON.stringify(row);
  const jsonlText=lines.join("\n")+"\n";
  const registry={
    ...input.registry,
    resource:{
      ...input.registry.resource,
      utf8ByteLength:utf8ByteLength(jsonlText),
      sha256:sha256Utf8(jsonlText),
      rowCount:lines.length
    }
  };
  assert.throws(
    ()=>auditAssistantGeneratedCorpus({registry,jsonlText}),
    /procedencia AI-assisted/
  );
});

test("rechaza la pérdida de una variante aunque el archivo conserve JSONL válido",async()=>{
  const input=await loadPilot();
  const lines=input.jsonlText.trimEnd().split("\n");
  const filtered=lines.filter(line=>JSON.parse(line).variantTag!=="en-US");
  const jsonlText=filtered.join("\n")+"\n";
  const registry={
    ...input.registry,
    resource:{
      ...input.registry.resource,
      utf8ByteLength:utf8ByteLength(jsonlText),
      sha256:sha256Utf8(jsonlText),
      rowCount:input.registry.resource.rowCount
    }
  };
  assert.throws(
    ()=>auditAssistantGeneratedCorpus({registry,jsonlText}),
    /número de filas no coincide|variante incompleta/
  );
});


test("rechaza una ficha de idioma que falsea el sistema de dígitos esperado",async()=>{
  const input=await loadPilot();
  const registry={
    ...input.registry,
    languages:input.registry.languages.map(language=>language.baseLanguage==="ar"
      ?{...language,expectedDigitSystem:"ascii"}
      :language)
  };
  assert.throws(
    ()=>auditAssistantGeneratedCorpus({registry,jsonlText:input.jsonlText}),
    /ficha de idioma incompleta/
  );
});

test("cubre los ocho sistemas numéricos internos sin mezclarlos con gold",async()=>{
  const input=await loadPilot();
  const report=auditAssistantGeneratedCorpus(input);
  assert.deepEqual(report.digitSystemCoverage,[
    "arabic-indic","ascii","bengali","devanagari",
    "extended-arabic-indic","fullwidth","tamil","thai"
  ]);
  assert.ok(report.languages.every(language=>language.expectedDigitCandidateCount===language.documentCount));
  assert.equal(report.gateEffect,"none");
  assert.equal(report.goldStatus,"not-gold");
});
