import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  observeNarrativeNumericSequences,
  sha256Utf8,
  utf8ByteLength
} from "../dist/index.js";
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
  assert.equal(report.variants.filter(item=>item.baseLanguage==="ko").length,3);
  assert.ok(report.variants.filter(item=>item.baseLanguage==="ko").every(item=>item.eojeolCandidateCount>0));
  assert.ok(report.variants.filter(item=>item.baseLanguage!=="ko").every(item=>item.eojeolCandidateCount===0));
  assert.equal(report.eojeolCandidateCount,report.languages.reduce((sum,item)=>sum+item.eojeolCandidateCount,0));
  assert.ok(report.eojeolCandidateCount>0);
  assert.equal(report.adversarialStressProbeCount,97);
  assert.equal(report.adversarialStressCompleteCount,97);
  assert.equal(report.adversarialStressPartialCount,0);
  assert.equal(report.adversarialStressVariants.length,97);
  assert.ok(report.adversarialStressVariants.every(item=>item.status==="complete"));
  assert.ok(report.adversarialStressVariants.every(item=>item.scriptCoverageComplete));
  assert.ok(report.adversarialStressVariants.every(item=>item.directionSignalPresent));
  assert.ok(report.adversarialStressVariants.every(item=>item.malformedSurrogates===1));
  assert.ok(report.adversarialStressVariants.every(item=>item.zwjEmojiPreserved));
  assert.ok(report.adversarialStressVariants.every(item=>item.regionalIndicatorPairPreserved));
  assert.ok(report.adversarialStressCheckedSpans>0);
  assert.ok(report.adversarialStressGraphemeClusters>0);
  assert.equal(report.textUnitProbeCount,97);
  assert.equal(report.textUnitProbeCompleteCount,97);
  assert.equal(report.textUnitProbePartialCount,0);
  assert.ok(report.textUnitProbeCandidateCount>0);
  assert.equal(report.textUnitProbeEojeolCandidateCount,6);
  const koreanProbes=report.textUnitProbeVariants.filter(item=>item.baseLanguage==="ko");
  assert.equal(koreanProbes.length,3);
  assert.ok(koreanProbes.every(item=>item.eojeolCandidateCount===2));
  assert.ok(report.textUnitProbeVariants.filter(item=>item.baseLanguage!=="ko")
    .every(item=>item.eojeolCandidateCount===0));
  assert.ok(report.textUnitProbeCheckedSpans>0);
  assert.ok(report.textUnitProbeVariants.every(item=>item.status==="complete"));
  assert.ok(report.textUnitProbeVariants.every(item=>item.unresolvedSurfacePreserved));
  assert.equal(report.textUnitBudgetPartialCount,97);
  assert.ok(report.textUnitBudgetUnprocessedTextUnits>0);
  assert.ok(report.textUnitBudgetCheckedSpans>0);
  assert.equal(report.unicodeBoundaryProbeCount,97);
  assert.equal(report.unicodeBoundaryProbeVerifiedCount,97);
  assert.equal(report.unicodeBoundaryProbeVariants.length,97);
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.status==="verified"));
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.combiningBoundary.clustersEmitted===0));
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.combiningBoundary.unprocessed.start===0));
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.surrogateBoundary.delimitersEmitted===0));
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.surrogateBoundary.unprocessed.start===0));
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.numericBoundary.firstCandidate==="12/٣٤"));
  assert.ok(report.unicodeBoundaryProbeVariants.every(item=>item.numericBoundary.nextCandidatePreserved));
  assert.equal(report.layerBudgetProbeCount,97);
  assert.equal(report.layerBudgetCompleteCount,97);
  assert.deepEqual(report.layerBudgetPartialTextUnitCounts,{
    grapheme:97,quote:97,numeric:97
  });
  assert.ok(report.graphemeBudgetUnprocessedTextUnits>0);
  assert.ok(report.quoteBudgetUnprocessedTextUnits>0);
  assert.ok(report.numericBudgetUnprocessedTextUnits>0);
  assert.ok(report.layerBudgetVariants.every(item=>item.grapheme.status==="partial"));
  assert.ok(report.layerBudgetVariants.every(item=>item.quote.status==="partial"));
  assert.ok(report.layerBudgetVariants.every(item=>item.numeric.status==="partial"));
  assert.ok(report.layerBudgetVariants.every(item=>item.grapheme.omissionPreserved));
  assert.ok(report.layerBudgetVariants.every(item=>item.quote.omissionPreserved));
  assert.ok(report.layerBudgetVariants.every(item=>item.numeric.omissionPreserved));
  assert.ok(report.layerBudgetVariants.every(item=>item.numericNextCandidatePreserved));
  assert.ok(report.textUnitProbeVariants.every(item=>item.budgetStatus==="partial"));
  assert.ok(report.textUnitProbeVariants.every(item=>item.budgetOmissionPreserved));
  assert.ok(report.textUnitProbeVariants.every(item=>item.budgetUnprocessedLength>0));
  const noSpace=report.textUnitProbeVariants.filter(item=>["zh","ja","th"].includes(item.baseLanguage));
  assert.equal(noSpace.length,13);
  assert.ok(noSpace.every(item=>item.strategy==="provisional-longest-match-with-unresolved-runs"));
  assert.ok(report.textUnitProbeVariants.filter(item=>item.baseLanguage==="zh"||item.baseLanguage==="ja")
    .every(item=>item.unresolvedRunCount===1));
  assert.ok(report.textUnitProbeVariants.filter(item=>item.baseLanguage==="th")
    .every(item=>item.unresolvedRunCount===0));
  assert.ok(report.textUnitProbeVariants.filter(item=>item.baseLanguage==="ko")
    .every(item=>item.strategy==="space-delimited-orthographic-unit"));
  assert.ok(report.textUnitProbeVariants.filter(item=>item.baseLanguage==="vi")
    .every(item=>item.strategy==="space-delimited-syllabic"));
  assert.ok(report.variants.every(item=>item.scriptCoverageComplete));
  assert.ok(report.variants.every(item=>item.directionSignalPresent));
  assert.ok(report.variants.every(item=>item.graphemeClusters>0));
  assert.ok(report.variants.every(item=>item.numericCandidates>=1));
  assert.ok(report.variants.every(item=>item.expectedDigitCandidateCount===3));
  assert.ok(report.variants.every(item=>item.expectedDigitSystemPresent));
  assert.ok(report.variants.some(item=>item.quoteSpans>0));
  assert.equal(report.expectedDigitCandidateCount,291);
  // numericCandidates also counts the 49 literal CJK ideographic numeral spans
  // introduced by DATA-36; expectedDigitCandidateCount remains decimal-only.
  assert.equal(report.numericCandidates,340);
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


test("conserva una secuencia con dígitos mezclados y offsets UTF-16 tras un emoji",()=>{
  const text="📚 12/٣٤ y ５６";
  const result=observeNarrativeNumericSequences({
    projectId:"numeric-qa",
    documentId:"mixed-digit-systems",
    revision:0,
    language:"ar",
    text,
    sourceFormat:"txt"
  });
  assert.equal(result.status,"complete");
  assert.equal(result.candidates.length,2);
  assert.deepEqual(result.candidates[0],{
    start:3,
    end:8,
    surface:"12/٣٤",
    ordinal:1,
    digitCount:4,
    ideographicNumeralCount:0,
    numericSymbolCount:4,
    separatorCount:1,
    leadingSign:null,
    trailingScaleMarker:null,
    digitSystems:["ascii","arabic-indic"],
    numericSystems:["ascii","arabic-indic"],
    mixedDigitSystems:true
  });
  assert.deepEqual(result.candidates[1],{
    start:11,
    end:13,
    surface:"５６",
    ordinal:2,
    digitCount:2,
    ideographicNumeralCount:0,
    numericSymbolCount:2,
    separatorCount:0,
    leadingSign:null,
    trailingScaleMarker:null,
    digitSystems:["fullwidth"],
    numericSystems:["fullwidth"],
    mixedDigitSystems:false
  });
  assert.equal(text.slice(result.candidates[0].start,result.candidates[0].end),"12/٣٤");
  assert.equal(text.slice(result.candidates[1].start,result.candidates[1].end),"５６");
});

test("preserva partial y el offset de la próxima secuencia cuando se agota el presupuesto",()=>{
  const text="12 ٣٤ ５６";
  const result=observeNarrativeNumericSequences({
    projectId:"numeric-qa",
    documentId:"numeric-budget",
    revision:0,
    language:"es",
    text,
    sourceFormat:"txt"
  },{maxCandidates:2});
  assert.equal(result.status,"partial");
  assert.equal(result.candidates.length,2);
  assert.equal(result.processedTextUnits,6);
  assert.deepEqual(result.unprocessedRange,{start:6,end:text.length});
  assert.equal(text.slice(result.unprocessedRange.start,result.unprocessedRange.end),"５６");
});
