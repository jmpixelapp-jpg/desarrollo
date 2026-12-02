#!/usr/bin/env node
/**
 * Audita el paquete QA original asistido por IA (30 idiomas / 97 variantes).
 * No lo incorpora al intake productivo ni modifica G-DATA-30/G-EXTRACT-30.
 * Solo publica métricas y spans; nunca imprime cuerpos de texto.
 */
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  observeNarrativeSourceSurface,
  observeNarrativeTextUnits,
  segmentNarrativeGraphemes,
  observeNarrativeQuoteBoundaries,
  observeNarrativeNumericSequences,
  sha256Utf8,
  utf8ByteLength
} from "../dist/index.js";

export const ASSISTANT_CORPUS_PILOT_ID = "AREA2-ASSISTANT-GENERATED-CORPUS-PILOT-30-97";
export const ASSISTANT_CORPUS_PILOT_VERSION = "0.2.0";
const EXPECTED_LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const EXPECTED_PARTITIONS = new Set(["development","validation","test"]);
const EXPECTED_GENRES = new Set(["fiction","memoir","dialogue"]);
const REQUIRED_ROW_KEYS = Object.freeze([
  "schemaVersion","datasetId","baseLanguage","variantTag","documentId","sourceId",
  "partition","genre","expectedSourceScripts","expectedDigitSystem","direction","text","authorshipClass",
  "creatorReference","origin","humanAuthored","humanReviewStatus","goldStatus",
  "empiricalStatus","thirdPartyContentUsed","variantCoverageType",
  "productIntakeEligible","createdAt"
]);
const EXPECTED_AUTHOURSHIP = "assistant-generated-original-draft";
const EXPECTED_VARIANT_POLICY = "neutral-base-language-text-not-dialect-specific";
const EXPECTED_DIGIT_SYSTEM_BY_LANGUAGE = Object.freeze({
  en:"ascii",zh:"fullwidth",es:"ascii",fr:"ascii",de:"ascii",ru:"ascii",ja:"fullwidth",
  pt:"ascii",it:"ascii",ar:"arabic-indic",ko:"ascii",nl:"ascii",hi:"devanagari",
  bn:"bengali",ur:"ascii",tr:"ascii",pl:"ascii",sv:"ascii",fa:"extended-arabic-indic",
  id:"ascii",vi:"ascii",el:"ascii",he:"ascii",uk:"ascii",ro:"ascii",cs:"ascii",
  th:"thai",da:"ascii",no:"ascii",ta:"tamil"
});

function fail(message) {
  throw new Error("Auditor del corpus asistido por IA: " + message);
}

function isRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function languageForTag(tag) {
  const primary = tag.split("-")[0].toLowerCase();
  return primary === "nb" || primary === "nn" ? "no" : primary;
}

function assertSafeRegistry(registry) {
  if (!isRecord(registry) || registry.schemaVersion !== "1.0.0" ||
      registry.registryId !== ASSISTANT_CORPUS_PILOT_ID) {
    fail("registro ausente o incompatible.");
  }
  if (registry.creatorReference !== "assistant:openai-gpt-6" ||
      registry.authorshipClass !== EXPECTED_AUTHOURSHIP ||
      registry.origin !== "project-created-ai-assisted" ||
      registry.thirdPartyContentUsed !== false ||
      !Array.isArray(registry.thirdPartySources) || registry.thirdPartySources.length !== 0 ||
      registry.humanAuthored !== false ||
      registry.humanReviewStatus !== "pending-native-speaker-review" ||
      registry.goldStatus !== "not-gold" ||
      registry.empiricalStatus !== "non-human-empirical" ||
      registry.productIntakeEligible !== false ||
      registry.variantTextPolicy !== EXPECTED_VARIANT_POLICY) {
    fail("la procedencia, revisión o exclusión del intake no coincide con el contrato AI-assisted.");
  }
  if (registry.targetBaseLanguageCount !== 30 ||
      registry.targetVariantCount !== 97 ||
      registry.expectedDocumentCount !== 291 ||
      registry.expectedDocumentsPerVariant !== 3 ||
      !Array.isArray(registry.languages) || registry.languages.length !== 30) {
    fail("el alcance declarado no es exactamente 30 idiomas, 97 variantes y 291 documentos.");
  }
  const actualCodes = registry.languages.map(item => item?.baseLanguage);
  if (actualCodes.some((code,index) => code !== EXPECTED_LANGUAGES[index])) {
    fail("el orden/catálogo de idiomas no coincide con el alcance aprobado.");
  }
  const allTags = [];
  for (const language of registry.languages) {
    if (!isRecord(language) || !Array.isArray(language.variantTags) ||
        language.variantTags.length === 0 ||
        !Array.isArray(language.expectedSourceScripts) ||
        language.expectedSourceScripts.length === 0 ||
        language.expectedDigitSystem !== EXPECTED_DIGIT_SYSTEM_BY_LANGUAGE[language.baseLanguage] ||
        !["ltr","rtl"].includes(language.direction)) {
      fail("ficha de idioma incompleta: " + String(language?.baseLanguage));
    }
    for (const tag of language.variantTags) {
      if (typeof tag !== "string" || languageForTag(tag) !== language.baseLanguage) {
        fail("variante fuera de su idioma base: " + String(tag));
      }
      allTags.push(tag);
    }
  }
  if (allTags.length !== 97 || new Set(allTags).size !== 97) {
    fail("las 97 variantes no son únicas o están incompletas.");
  }
  const resource = registry.resource;
  if (!isRecord(resource) ||
      resource.path !== "2/data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl" ||
      resource.format !== "jsonl" || resource.rowCount !== 291 ||
      !Number.isSafeInteger(resource.utf8ByteLength) || resource.utf8ByteLength <= 0 ||
      typeof resource.sha256 !== "string" || !/^[a-f0-9]{64}$/u.test(resource.sha256)) {
    fail("metadatos del recurso JSONL inválidos.");
  }
}

function assertExactKeys(record, expected, label) {
  const actual = Object.keys(record).sort();
  const sortedExpected = [...expected].sort();
  if (actual.length !== sortedExpected.length ||
      actual.some((key,index) => key !== sortedExpected[index])) {
    fail(label + " contiene campos ausentes o no declarados.");
  }
}

function assertSourceSpans(text, spans, label) {
  if (!Array.isArray(spans)) fail(label + " no devolvió una lista de spans.");
  for (const span of spans) {
    if (!isRecord(span) || !Number.isSafeInteger(span.start) ||
        !Number.isSafeInteger(span.end) || span.start < 0 ||
        span.end <= span.start || span.end > text.length ||
        typeof span.surface !== "string" ||
        text.slice(span.start,span.end) !== span.surface) {
      fail(label + " rompió el offset UTF-16 o la superficie literal.");
    }
  }
  return spans.length;
}

const STRESS_PROBE_BY_LANGUAGE = Object.freeze({
  en:"e\u0301",zh:"漢字\uFE0F",es:"a\u0301",fr:"e\u0301",de:"a\u0308",ru:"е\u0308",
  ja:"漢字か\u3099カ\u3099",pt:"a\u0303",it:"e\u0300",ar:"ب\u0651\u064e",ko:"\u1100\u1161\u11a8",
  nl:"e\u0301",hi:"क्‍ष",bn:"ক্ষ",ur:"ب\u0651\u064e",tr:"a\u0308",pl:"z\u0307",
  sv:"a\u0308",fa:"ب\u0651\u064e",id:"e\u0301",vi:"a\u0301",el:"α\u0301",he:"שָׁ",
  uk:"ї",ro:"a\u0306",cs:"r\u030c",th:"ก\u0e49",da:"a\u030a",no:"å",ta:"க்ஷ"
});

function buildAdversarialStressText(baseLanguage) {
  const scriptProbe=STRESS_PROBE_BY_LANGUAGE[baseLanguage];
  if(typeof scriptProbe!=="string")fail("no hay fixture adversarial de escritura para "+baseLanguage+".");
  return scriptProbe+
    " | e\u0301 | 👩🏽‍🚀 | 👨‍👩‍👧‍👦 | 🇧🇷 | 1\uFE0F\u20E3 "+
    "\"ASCII quote\" «guillemet» 「角括弧」 \"unclosed tail"+
    "\r\nCRLF\u2028LINE\u2029PARAGRAPH "+
    "\u200eLTR\u200fRTL\u2067ISOLATE\u2069 "+
    "12/٣٤ ５６ "+
    "عربي עברית "+
    "\uD800";
}

function assertPartitionSpans(text,spans,label) {
  if(!Array.isArray(spans)||spans.length===0)fail(label+" no devolvió una partición no vacía.");
  let offset=0;
  for(const span of spans) {
    if(!isRecord(span)||span.start!==offset||!Number.isSafeInteger(span.end)||
       span.end<=span.start||span.end>text.length||
       typeof span.surface!=="string"||text.slice(span.start,span.end)!==span.surface) {
      fail(label+" dejó un hueco, solapamiento o desplazamiento UTF-16.");
    }
    offset=span.end;
  }
  if(offset!==text.length)fail(label+" no cubrió el final literal del texto.");
  return spans.length;
}

function runVariantStressProbe(language,variantTag) {
  const text=buildAdversarialStressText(language.baseLanguage);
  const observation=observeNarrativeSourceSurface({
    projectId:"assistant-generated-corpus-stress",
    documentId:"stress-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text,
    sourceFormat:"txt"
  });
  if(observation.status!=="complete"||observation.processedTextUnits!==text.length) {
    fail("la prueba adversarial quedó parcial para "+variantTag+".");
  }
  const missingScripts=language.expectedSourceScripts.filter(script=>
    observation.counts.scripts[script]<=0);
  if(missingScripts.length>0) {
    fail("la prueba adversarial no observó la escritura esperada "+missingScripts.join(",")+" para "+variantTag+".");
  }
  if(observation.counts.malformedSurrogates!==1||
     observation.graphemeSegmentation.malformedSurrogateCount!==1) {
    fail("la prueba adversarial no contabilizó exactamente un surrogate aislado para "+variantTag+".");
  }
  const probeClusters=observation.graphemeSegmentation.clusters;
  const requiredClusters=[
    "e\u0301","👩🏽‍🚀","👨‍👩‍👧‍👦","🇧🇷","1\uFE0F\u20E3","\r\n"
  ];
  if(language.baseLanguage==="ja")requiredClusters.push("か\u3099","カ\u3099");
  if(language.baseLanguage==="ko")requiredClusters.push("\u1100\u1161\u11a8");
  if(language.baseLanguage==="hi")requiredClusters.push("क्‍ष");
  if(language.baseLanguage==="bn")requiredClusters.push("ক্ষ");
  if(language.baseLanguage==="ta")requiredClusters.push("க்ஷ");
  if(language.baseLanguage==="th")requiredClusters.push("ก\u0e49");
  if(language.baseLanguage==="ar"||language.baseLanguage==="ur"||language.baseLanguage==="fa")
    requiredClusters.push("ب\u0651\u064e");
  if(language.baseLanguage==="he")requiredClusters.push("שָׁ");
  for(const required of requiredClusters) {
    if(!probeClusters.some(cluster=>cluster.surface===required)) {
      fail("la segmentación separó indebidamente la secuencia adversarial "+JSON.stringify(required)+
        " en "+variantTag+".");
    }
  }
  const scalarCount=assertPartitionSpans(text,observation.observations,"scalar partition "+variantTag);
  const graphemeCount=assertPartitionSpans(text,probeClusters,"grapheme partition "+variantTag);
  const scriptRunCount=assertPartitionSpans(text,observation.scriptRuns.map(run=>({
    start:run.start,end:run.end,surface:text.slice(run.start,run.end)
  })),"script-run partition "+variantTag);
  const structure=observation.sourceStructure;
  const quote=observation.quoteBoundaries;
  const numeric=observation.numericSequences;
  const lineBreakCount=assertSourceSpans(text,structure.lineBreaks,"stress line breaks");
  const quoteSpanCount=assertSourceSpans(text,quote.quotedSpans,"stress quoted spans");
  const openQuoteCount=assertSourceSpans(text,quote.openCandidates.map(candidate=>({
    start:candidate.start,end:candidate.observedEnd,surface:candidate.observedSurface
  })),"stress open quote spans");
  const delimiterCount=assertSourceSpans(text,quote.delimiters,"stress quote delimiters");
  const numericCount=assertSourceSpans(text,numeric.candidates,"stress numeric spans");
  if(lineBreakCount<3||quoteSpanCount<3||openQuoteCount<1||numericCount<2||
     numeric.status!=="complete"||observation.counts.strongDirections[language.direction]<=0) {
    fail("la prueba adversarial no cubrió estructura/cita/número/dirección para "+variantTag+".");
  }
  return Object.freeze({
    baseLanguage:language.baseLanguage,
    variantTag,
    status:"complete",
    processedCodePoints:observation.counts.codePoints,
    scalarSpans:scalarCount,
    graphemeClusters:graphemeCount,
    scriptRuns:scriptRunCount,
    checkedAuxiliarySpans:lineBreakCount+quoteSpanCount+openQuoteCount+delimiterCount+numericCount,
    lineBreaks:lineBreakCount,
    quoteSpans:quoteSpanCount,
    openQuoteCandidates:openQuoteCount,
    numericCandidates:numericCount,
    malformedSurrogates:observation.counts.malformedSurrogates,
    scriptCoverageComplete:true,
    directionSignalPresent:true,
    zwjEmojiPreserved:probeClusters.some(cluster=>cluster.surface==="👩🏽‍🚀")&&
      probeClusters.some(cluster=>cluster.surface==="👨‍👩‍👧‍👦"),
    regionalIndicatorPairPreserved:probeClusters.some(cluster=>cluster.surface==="🇧🇷"),
    combiningSequenceCoverage:requiredClusters.length
  });
}

const NO_SPACE_TEXT_UNIT_PROBES = Object.freeze({
  zh:"我爱猫，他在山中。",
  ja:"私は猫です。山中の物語。",
  th:"ฉันรักแมว"
});
const VIETNAMESE_SYLLABLE_PROBE = "Tôi yêu mèo.";
const KOREAN_EOJEOL_PROBE = "고양이 집.";

function runVariantTextUnitProbe(language,variantTag,sourceText) {
  let text=sourceText;
  if(Object.hasOwn(NO_SPACE_TEXT_UNIT_PROBES,language.baseLanguage))
    text=NO_SPACE_TEXT_UNIT_PROBES[language.baseLanguage];
  else if(language.baseLanguage==="vi") text=VIETNAMESE_SYLLABLE_PROBE;
  else if(language.baseLanguage==="ko") text=KOREAN_EOJEOL_PROBE;
  const result=observeNarrativeTextUnits({
    projectId:"assistant-generated-corpus-text-unit-qa",
    documentId:"unit-probe-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text,
    sourceFormat:"txt"
  });
  if(result.status!=="complete"||result.processedTextUnits!==text.length) {
    fail("el probe de unidades textuales quedó parcial para "+variantTag+".");
  }
  const unitSpanCount=assertPartitionSpans(text,result.units,"text-unit partition "+variantTag);
  const partial=observeNarrativeTextUnits({
    projectId:"assistant-generated-corpus-text-unit-budget-qa",
    documentId:"unit-budget-probe-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text,
    sourceFormat:"txt"
  },{maxUnits:1});
  const firstPartialUnit=partial.units[0];
  if(partial.status!=="partial"||partial.units.length!==1||
     !firstPartialUnit||firstPartialUnit.start!==0||
     partial.processedTextUnits!==firstPartialUnit.end||
     !partial.unprocessedRange||
     partial.unprocessedRange.start!==firstPartialUnit.end||
     partial.unprocessedRange.end!==text.length||
     partial.unprocessedRange.start>=partial.unprocessedRange.end||
     text.slice(partial.unprocessedRange.start,partial.unprocessedRange.end)!==
       text.slice(firstPartialUnit.end)) {
    fail("el probe parcial no conservó la cola exacta al agotar maxUnits para "+variantTag+".");
  }
  const partialSpanCount=assertPartitionSpans(text.slice(0,partial.processedTextUnits),
    partial.units.map(unit=>({...unit,end:unit.end,surface:text.slice(unit.start,unit.end)})),
    "partial text-unit prefix "+variantTag);
  const surfaces=result.wordCandidates.map(unit=>unit.surface);
  let expectedStrategy="whitespace-orthographic";
  let expectedUnresolved=[];
  if(language.baseLanguage==="zh") {
    expectedStrategy="provisional-longest-match-with-unresolved-runs";
    expectedUnresolved=["山中"];
    if(JSON.stringify(surfaces)!==JSON.stringify(["我","爱","猫","他","在"])) {
      fail("el lexicón QA chino no preservó coincidencias y límites esperados para "+variantTag+".");
    }
  } else if(language.baseLanguage==="ja") {
    expectedStrategy="provisional-longest-match-with-unresolved-runs";
    expectedUnresolved=["山中"];
    if(JSON.stringify(surfaces)!==JSON.stringify(["私","は","猫","です","の","物語"])) {
      fail("el lexicón QA japonés no preservó coincidencias y límites esperados para "+variantTag+".");
    }
  } else if(language.baseLanguage==="th") {
    expectedStrategy="provisional-longest-match-with-unresolved-runs";
    if(JSON.stringify(surfaces)!==JSON.stringify(["ฉัน","รัก","แมว"])) {
      fail("el lexicón QA tailandés no preservó coincidencias y límites esperados para "+variantTag+".");
    }
  } else if(language.baseLanguage==="vi") {
    expectedStrategy="space-delimited-syllabic";
    if(result.wordCandidates.length!==3||
       result.wordCandidates.some(unit=>unit.kind!=="syllable-candidate")) {
      fail("el probe vietnamita no conserva tres candidatos silábicos para "+variantTag+".");
    }
  } else if(language.baseLanguage==="ko") {
    expectedStrategy="space-delimited-orthographic-unit";
    const eojeolSurfaces=result.eojeolCandidates.map(unit=>unit.surface);
    if(JSON.stringify(surfaces)!==JSON.stringify(["고양이","집"])||
       JSON.stringify(eojeolSurfaces)!==JSON.stringify(["고양이","집"])||
       result.wordCandidates.some(unit=>unit.kind!=="eojeol-candidate")||
       result.eojeolCandidates.some(unit=>unit.kind!=="eojeol-candidate")) {
      fail("el probe coreano no conserva y clasifica las dos unidades eojeol para "+variantTag+".");
    }
  } else if(result.wordCandidates.some(unit=>unit.kind!=="orthographic-token-candidate")) {
    fail("el probe delimitado por espacios emitió una clase de candidato incorrecta para "+variantTag+".");
  }
  if(result.strategy!==expectedStrategy) {
    fail("la estrategia de unidades "+result.strategy+" no coincide con "+expectedStrategy+" para "+variantTag+".");
  }
  const unresolved=result.unresolvedRuns.map(unit=>unit.surface);
  if(JSON.stringify(unresolved)!==JSON.stringify(expectedUnresolved)) {
    fail("los tramos no resueltos se perdieron o se dividieron incorrectamente para "+variantTag+".");
  }
  return Object.freeze({
    baseLanguage:language.baseLanguage,
    variantTag,
    status:"complete",
    strategy:result.strategy,
    unitCount:result.counts.units,
    wordCandidateCount:result.counts.wordCandidates,
    eojeolCandidateCount:result.counts.eojeolCandidates,
    unresolvedRunCount:result.counts.unresolvedRuns,
    unresolvedSurfacePreserved:JSON.stringify(unresolved)===JSON.stringify(expectedUnresolved),
    checkedUnitSpans:unitSpanCount,
    processedTextUnits:result.processedTextUnits,
    budgetStatus:partial.status,
    budgetProcessedTextUnits:partial.processedTextUnits,
    budgetUnprocessedStart:partial.unprocessedRange.start,
    budgetUnprocessedLength:partial.unprocessedRange.end-partial.unprocessedRange.start,
    budgetOmissionPreserved:true,
    budgetCheckedSpans:partialSpanCount,
    algorithmCoverage:result.algorithmCoverage
  });
}

function assertExactBudgetResult({label,text,result,expectedStatus}) {
  if(result.status!==expectedStatus||!result.unprocessedRange) {
    fail(label+" no informó estado "+expectedStatus+" ni unprocessedRange.");
  }
  const range=result.unprocessedRange;
  if(!Number.isSafeInteger(result.processedTextUnits)||
     result.processedTextUnits!==range.start||range.end!==text.length||
     range.start<0||range.start>=range.end||
     text.slice(range.start,range.end)!==text.slice(result.processedTextUnits)) {
    fail(label+" no preservó exactamente la cola no procesada.");
  }
  return Object.freeze({
    status:result.status,
    processedTextUnits:result.processedTextUnits,
    unprocessedStart:range.start,
    unprocessedEnd:range.end,
    unprocessedLength:range.end-range.start,
    omissionPreserved:true
  });
}

function runVariantLayerBudgetProbe(language,variantTag) {
  const text=buildAdversarialStressText(language.baseLanguage);
  const snapshot={
    projectId:"assistant-generated-corpus-layer-budget",
    documentId:"layer-budget-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text,
    sourceFormat:"txt"
  };
  const graphemes=segmentNarrativeGraphemes(snapshot,{maxGraphemes:1});
  const graphemeBudget=assertExactBudgetResult({
    label:"grapheme budget "+variantTag,text,result:graphemes,expectedStatus:"partial"
  });
  if(graphemes.clusters.length!==1||
     graphemes.clusters[0].start!==0||
     graphemes.clusters[0].end!==graphemes.processedTextUnits||
     text.slice(0,graphemes.processedTextUnits)!==graphemes.clusters[0].surface) {
    fail("grapheme budget no conservó el prefijo exacto para "+variantTag+".");
  }

  const quotes=observeNarrativeQuoteBoundaries(snapshot,{maxQuoteMarks:1});
  const quoteBudget=assertExactBudgetResult({
    label:"quote budget "+variantTag,text,result:quotes,expectedStatus:"partial"
  });
  if(quotes.openCandidates.length<1||
     quotes.openCandidates[0].status!=="open-at-budget"||
     quotes.openCandidates[0].observedEnd!==quotes.processedTextUnits) {
    fail("quote budget no conservó la apertura y el punto de corte para "+variantTag+".");
  }
  for(const delimiter of quotes.delimiters) {
    if(delimiter.start>=quotes.processedTextUnits||
       delimiter.end>quotes.processedTextUnits||
       text.slice(delimiter.start,delimiter.end)!==delimiter.surface) {
      fail("quote budget publicó un delimitador fuera del prefijo procesado para "+variantTag+".");
    }
  }

  const numericText="12/٣٤ ５６";
  const numericSnapshot={...snapshot,documentId:"numeric-budget-"+variantTag,text:numericText};
  const numeric=observeNarrativeNumericSequences(numericSnapshot,{maxCandidates:1});
  const numericBudget=assertExactBudgetResult({
    label:"numeric budget "+variantTag,text:numericText,result:numeric,expectedStatus:"partial"
  });
  if(numeric.candidates.length!==1||
     numeric.candidates[0].surface!=="12/٣٤"||
     numeric.candidates[0].start!==0||
     numeric.candidates[0].end!==5||
     numeric.unprocessedRange.start!==6||
     numericText.slice(numeric.unprocessedRange.start,numeric.unprocessedRange.end)!=="５６") {
    fail("numeric budget no conservó la siguiente secuencia exacta para "+variantTag+".");
  }
  return Object.freeze({
    baseLanguage:language.baseLanguage,
    variantTag,
    grapheme:graphemeBudget,
    graphemeClusterCount:graphemes.clusters.length,
    quote:quoteBudget,
    quoteOpenCandidateCount:quotes.openCandidates.length,
    quoteDelimiterCount:quotes.delimiters.length,
    numeric:numericBudget,
    numericCandidateCount:numeric.candidates.length,
    numericNextCandidatePreserved:true
  });
}

function assertLiteralRange(text,range,label) {
  if(!range||!Number.isSafeInteger(range.start)||!Number.isSafeInteger(range.end)||
     range.start<0||range.start>=range.end||range.end!==text.length||
     text.slice(range.start,range.end)!==text.slice(range.start)) {
    fail(label+" no conservó el rango UTF-16 literal.");
  }
  return Object.freeze({
    start:range.start,end:range.end,length:range.end-range.start,
    literalPreserved:true
  });
}

function runVariantUnicodeBoundaryProbe(language,variantTag) {
  const combiningText="a\u0301b";
  const grapheme=segmentNarrativeGraphemes({
    projectId:"assistant-generated-corpus-boundary",
    documentId:"combining-cut-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text:combiningText,
    sourceFormat:"txt"
  },{maxCodePoints:1});
  if(grapheme.status!=="partial"||grapheme.clusters.length!==0||
     grapheme.processedTextUnits!==0||!grapheme.unprocessedRange||
     grapheme.unprocessedRange.start!==0||grapheme.unprocessedRange.end!==combiningText.length) {
    fail("el límite entre base y marca combinante publicó un grafema incompleto para "+variantTag+".");
  }
  const combiningRange=assertLiteralRange(combiningText,grapheme.unprocessedRange,
    "combining-mark boundary "+variantTag);

  const emojiText="😀«cita»";
  const quote=observeNarrativeQuoteBoundaries({
    projectId:"assistant-generated-corpus-boundary",
    documentId:"surrogate-cut-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text:emojiText,
    sourceFormat:"txt"
  },{maxTextUnits:1});
  if(quote.status!=="partial"||quote.processedTextUnits!==0||
     quote.quotedSpans.length!==0||quote.delimiters.length!==0||
     !quote.unprocessedRange||quote.unprocessedRange.start!==0||
     quote.unprocessedRange.end!==emojiText.length) {
    fail("el límite de una unidad UTF-16 dividió un par surrogate para "+variantTag+".");
  }
  const surrogateRange=assertLiteralRange(emojiText,quote.unprocessedRange,
    "surrogate boundary "+variantTag);

  const numericText="12/٣٤ ５６";
  const numeric=observeNarrativeNumericSequences({
    projectId:"assistant-generated-corpus-boundary",
    documentId:"numeric-next-candidate-"+variantTag,
    revision:0,
    language:language.baseLanguage,
    text:numericText,
    sourceFormat:"txt"
  },{maxCandidates:1});
  if(numeric.status!=="partial"||numeric.candidates.length!==1||
     numeric.candidates[0].surface!=="12/٣٤"||
     !numeric.unprocessedRange||numeric.unprocessedRange.start!==6||
     numericText.slice(numeric.unprocessedRange.start,numeric.unprocessedRange.end)!=="５６") {
    fail("el presupuesto numérico no preservó el candidato siguiente para "+variantTag+".");
  }
  const numericRange=assertLiteralRange(numericText,numeric.unprocessedRange,
    "numeric next candidate "+variantTag);
  return Object.freeze({
    baseLanguage:language.baseLanguage,
    variantTag,
    status:"verified",
    combiningBoundary:{
      status:grapheme.status,clustersEmitted:grapheme.clusters.length,
      processedTextUnits:grapheme.processedTextUnits,
      unprocessed:combiningRange
    },
    surrogateBoundary:{
      status:quote.status,processedTextUnits:quote.processedTextUnits,
      delimitersEmitted:quote.delimiters.length,
      unprocessed:surrogateRange
    },
    numericBoundary:{
      status:numeric.status,firstCandidate:numeric.candidates[0].surface,
      nextCandidatePreserved:numericRange.literalPreserved,
      unprocessed:numericRange
    }
  });
}

function validateDocument(row, language, index) {
  assertExactKeys(row, REQUIRED_ROW_KEYS, "La fila " + index);
  if (row.schemaVersion !== "1.0.0" || row.datasetId !== ASSISTANT_CORPUS_PILOT_ID ||
      row.baseLanguage !== language.baseLanguage ||
      !language.variantTags.includes(row.variantTag) ||
      languageForTag(row.variantTag) !== row.baseLanguage) {
    fail("identidad o variante incorrecta en la fila " + index + ".");
  }
  if (typeof row.documentId !== "string" || !row.documentId.trim() ||
      typeof row.sourceId !== "string" || !row.sourceId.trim() ||
      typeof row.text !== "string" || row.text.trim().length === 0 ||
      row.text.length > 2_000_000) {
    fail("documento sin identidad o texto válido en la fila " + index + ".");
  }
  if (!EXPECTED_PARTITIONS.has(row.partition) || !EXPECTED_GENRES.has(row.genre)) {
    fail("partición o género no admitido en la fila " + index + ".");
  }
  if (!Array.isArray(row.expectedSourceScripts) ||
      row.expectedSourceScripts.length !== language.expectedSourceScripts.length ||
      row.expectedSourceScripts.some((script,i) => script !== language.expectedSourceScripts[i]) ||
      row.expectedDigitSystem !== language.expectedDigitSystem ||
      row.direction !== language.direction) {
    fail("metadatos de escritura/dirección no coinciden en la fila " + index + ".");
  }
  if (row.authorshipClass !== EXPECTED_AUTHOURSHIP ||
      row.creatorReference !== "assistant:openai-gpt-6" ||
      row.origin !== "project-created-ai-assisted" ||
      row.humanAuthored !== false ||
      row.humanReviewStatus !== "pending-native-speaker-review" ||
      row.goldStatus !== "not-gold" ||
      row.empiricalStatus !== "non-human-empirical" ||
      row.thirdPartyContentUsed !== false ||
      row.variantCoverageType !== EXPECTED_VARIANT_POLICY ||
      row.productIntakeEligible !== false ||
      row.createdAt !== "2026-12-01") {
    fail("la fila " + index + " intenta cambiar o perder su procedencia AI-assisted.");
  }
}

export function auditAssistantGeneratedCorpus({registry,jsonlText}) {
  assertSafeRegistry(registry);
  if (typeof jsonlText !== "string" || jsonlText.length === 0) {
    fail("el archivo JSONL está vacío o no es texto UTF-8.");
  }
  const resource = registry.resource;
  if (utf8ByteLength(jsonlText) !== resource.utf8ByteLength ||
      sha256Utf8(jsonlText) !== resource.sha256) {
    fail("byteLength o SHA-256 no coincide con el registro.");
  }
  if (!jsonlText.endsWith("\n")) fail("JSONL debe terminar con un salto de línea.");
  const lines = jsonlText.slice(0,-1).split("\n");
  if (lines.length !== resource.rowCount) fail("el número de filas no coincide.");
  const languageByCode = new Map(registry.languages.map(item => [item.baseLanguage,item]));
  const documents = new Set();
  const sources = new Set();
  const variantRows = new Map();
  const languageTotals = new Map();
  for (const language of registry.languages) {
    languageTotals.set(language.baseLanguage,{
      baseLanguage:language.baseLanguage,variantCount:language.variantTags.length,
      documentCount:0,processedCodePoints:0,checkedUtf16Spans:0,
      sentenceCandidates:0,textUnitCandidates:0,eojeolCandidateCount:0,graphemeClusters:0,
      quoteSpans:0,numericCandidates:0,expectedDigitCandidateCount:0,
      scriptCoverageFailures:0,directionSignalFailures:0,
      surfaceCompleteCount:0,surfacePartialCount:0,unprocessedTextUnits:0
    });
    for (const tag of language.variantTags) {
      variantRows.set(tag,{
        baseLanguage:language.baseLanguage,variantTag:tag,documentCount:0,
        processedCodePoints:0,checkedUtf16Spans:0,sentenceCandidates:0,
        textUnitCandidates:0,eojeolCandidateCount:0,graphemeClusters:0,quoteSpans:0,
        numericCandidates:0,expectedDigitCandidateCount:0,
        surfaceCompleteCount:0,surfacePartialCount:0,
        unprocessedTextUnits:0,observedScripts:new Set(),
        scriptCoverageComplete:true,directionSignalPresent:true,
        partitions:new Set(),genres:new Set(),documentIds:new Set(),sourceIds:new Set()
      });
    }
  }

  let processedDocumentCount=0;
  let checkedUtf16Spans=0;
  let completeObservationCount=0;
  let partialObservationCount=0;
  let unprocessedTextUnits=0;
  const unitProbeSourceByLanguage=new Map();
  for (let index=0;index<lines.length;index+=1) {
    let row;
    try { row=JSON.parse(lines[index]); }
    catch { fail("JSON inválido en la línea " + (index+1) + "."); }
    if (!isRecord(row)) fail("la línea " + (index+1) + " no es un objeto.");
    const language=languageByCode.get(row.baseLanguage);
    if (!language) fail("idioma no declarado en línea " + (index+1) + ".");
    validateDocument(row,language,index+1);
    if(!unitProbeSourceByLanguage.has(row.baseLanguage))
      unitProbeSourceByLanguage.set(row.baseLanguage,row.text);
    if (documents.has(row.documentId) || sources.has(row.sourceId)) {
      fail("documentId o sourceId duplicado en línea " + (index+1) + ".");
    }
    documents.add(row.documentId);
    sources.add(row.sourceId);
    const stats=variantRows.get(row.variantTag);
    if (!stats) fail("variante no registrada: " + row.variantTag);
    stats.documentCount+=1;
    stats.partitions.add(row.partition);
    stats.genres.add(row.genre);
    stats.documentIds.add(row.documentId);
    stats.sourceIds.add(row.sourceId);

    const observation=observeNarrativeSourceSurface({
      projectId:"assistant-generated-corpus-pilot",
      documentId:row.documentId,
      revision:0,
      language:row.baseLanguage,
      text:row.text,
      sourceFormat:"txt"
    });
    if (!["complete","partial"].includes(observation.status) ||
        observation.counts.codePoints === 0 ||
        !Number.isSafeInteger(observation.processedTextUnits) ||
        observation.processedTextUnits < 0 ||
        observation.processedTextUnits > row.text.length) {
      fail("el observador de superficie devolvió un recibo inválido en la fila " + (index+1) + ".");
    }
    const unprocessedUnits=row.text.length-observation.processedTextUnits;
    if (observation.status === "complete") {
      stats.surfaceCompleteCount+=1;
      languageTotals.get(row.baseLanguage).surfaceCompleteCount+=1;
      completeObservationCount+=1;
    } else {
      stats.surfacePartialCount+=1;
      languageTotals.get(row.baseLanguage).surfacePartialCount+=1;
      partialObservationCount+=1;
    }
    stats.unprocessedTextUnits+=unprocessedUnits;
    languageTotals.get(row.baseLanguage).unprocessedTextUnits+=unprocessedUnits;
    unprocessedTextUnits+=unprocessedUnits;
    for (const [script,count] of Object.entries(observation.counts.scripts)) {
      if (count > 0) stats.observedScripts.add(script);
    }
    const scriptFailure=language.expectedSourceScripts.some(script=>
      observation.counts.scripts[script] <= 0);
    const directionCount=observation.counts.strongDirections[language.direction];
    if (scriptFailure) stats.scriptCoverageComplete=false;
    if (directionCount <= 0) stats.directionSignalPresent=false;

    const expectedDigitCandidatePresent=observation.numericSequences.candidates.some(candidate=>
      candidate.digitSystems.includes(language.expectedDigitSystem));
    if (!expectedDigitCandidatePresent) {
      fail("no se detectó el sistema de dígitos " + language.expectedDigitSystem +
        " en la fila " + (index+1) + ".");
    }
    const spanChecks=[];
    spanChecks.push(assertSourceSpans(row.text,observation.observations,"code-point observations"));
    spanChecks.push(assertSourceSpans(row.text,observation.graphemeSegmentation.clusters,"grapheme clusters"));
    spanChecks.push(assertSourceSpans(row.text,observation.scriptRuns.map(run=>({
      start:run.start,end:run.end,surface:row.text.slice(run.start,run.end)
    })),"script runs"));
    spanChecks.push(assertSourceSpans(row.text,observation.sourceStructure.lines,"line spans"));
    spanChecks.push(assertSourceSpans(row.text,observation.sourceStructure.paragraphs,"paragraph spans"));
    spanChecks.push(assertSourceSpans(row.text,observation.sourceStructure.sentenceCandidates,"sentence spans"));
    spanChecks.push(assertSourceSpans(row.text,observation.textUnits.units,"text-unit spans"));
    spanChecks.push(assertSourceSpans(row.text,observation.quoteBoundaries.quotedSpans,"quoted spans"));
    spanChecks.push(assertSourceSpans(row.text,observation.quoteBoundaries.openCandidates.map(candidate=>({
      start:candidate.start,end:candidate.observedEnd,surface:candidate.observedSurface
    })),"open quote spans"));
    spanChecks.push(assertSourceSpans(row.text,observation.quoteBoundaries.delimiters,"quote delimiters"));
    spanChecks.push(assertSourceSpans(row.text,observation.numericSequences.candidates,"numeric candidates"));
    const spanCount=spanChecks.reduce((sum,count)=>sum+count,0);
    stats.processedCodePoints+=observation.counts.codePoints;
    stats.checkedUtf16Spans+=spanCount;
    stats.sentenceCandidates+=observation.sourceStructure.counts.sentenceCandidates;
    stats.textUnitCandidates+=observation.textUnits.counts.wordCandidates;
    stats.eojeolCandidateCount+=observation.textUnits.counts.eojeolCandidates;
    stats.graphemeClusters+=observation.graphemeSegmentation.graphemeCount;
    stats.quoteSpans+=observation.quoteBoundaries.quotedSpans.length;
    stats.numericCandidates+=observation.numericSequences.candidates.length;
    if (expectedDigitCandidatePresent) stats.expectedDigitCandidateCount+=1;
    const languageSummary=languageTotals.get(row.baseLanguage);
    languageSummary.documentCount+=1;
    languageSummary.processedCodePoints+=observation.counts.codePoints;
    languageSummary.checkedUtf16Spans+=spanCount;
    languageSummary.sentenceCandidates+=observation.sourceStructure.counts.sentenceCandidates;
    languageSummary.textUnitCandidates+=observation.textUnits.counts.wordCandidates;
    languageSummary.eojeolCandidateCount+=observation.textUnits.counts.eojeolCandidates;
    languageSummary.graphemeClusters+=observation.graphemeSegmentation.graphemeCount;
    languageSummary.quoteSpans+=observation.quoteBoundaries.quotedSpans.length;
    languageSummary.numericCandidates+=observation.numericSequences.candidates.length;
    if (expectedDigitCandidatePresent) languageSummary.expectedDigitCandidateCount+=1;
    if (scriptFailure) languageSummary.scriptCoverageFailures+=1;
    if (directionCount <= 0) languageSummary.directionSignalFailures+=1;
    checkedUtf16Spans+=spanCount;
    processedDocumentCount+=1;
  }

  const textUnitProbeSummaries=[];
  let textUnitProbeCandidateCount=0;
  let textUnitProbeEojeolCandidateCount=0;
  let textUnitProbeUnresolvedRunCount=0;
  let textUnitProbeCheckedSpans=0;
  let textUnitBudgetPartialCount=0;
  let textUnitBudgetUnprocessedTextUnits=0;
  let textUnitBudgetCheckedSpans=0;
  for(const language of registry.languages) {
    for(const tag of language.variantTags) {
      const sourceText=unitProbeSourceByLanguage.get(language.baseLanguage);
      if(typeof sourceText!=="string")fail("falta texto QA fuente para el probe de unidades: "+language.baseLanguage+".");
      const probe=runVariantTextUnitProbe(language,tag,sourceText);
      textUnitProbeSummaries.push(probe);
      textUnitProbeCandidateCount+=probe.wordCandidateCount;
      textUnitProbeEojeolCandidateCount+=probe.eojeolCandidateCount;
      textUnitProbeUnresolvedRunCount+=probe.unresolvedRunCount;
      textUnitProbeCheckedSpans+=probe.checkedUnitSpans;
      if(probe.budgetStatus==="partial")textUnitBudgetPartialCount+=1;
      textUnitBudgetUnprocessedTextUnits+=probe.budgetUnprocessedLength;
      textUnitBudgetCheckedSpans+=probe.budgetCheckedSpans;
    }
  }

  const unicodeBoundaryProbeSummaries=[];
  for(const language of registry.languages) {
    for(const tag of language.variantTags) {
      unicodeBoundaryProbeSummaries.push(runVariantUnicodeBoundaryProbe(language,tag));
    }
  }

  const layerBudgetProbeSummaries=[];
  let graphemeBudgetUnprocessedTextUnits=0;
  let quoteBudgetUnprocessedTextUnits=0;
  let numericBudgetUnprocessedTextUnits=0;
  for(const language of registry.languages) {
    for(const tag of language.variantTags) {
      const probe=runVariantLayerBudgetProbe(language,tag);
      layerBudgetProbeSummaries.push(probe);
      graphemeBudgetUnprocessedTextUnits+=probe.grapheme.unprocessedLength;
      quoteBudgetUnprocessedTextUnits+=probe.quote.unprocessedLength;
      numericBudgetUnprocessedTextUnits+=probe.numeric.unprocessedLength;
    }
  }

  const stressProbeSummaries=[];
  let stressProcessedCodePoints=0;
  let stressCheckedSpans=0;
  let stressGraphemeClusters=0;
  let stressQuoteSpans=0;
  let stressNumericCandidates=0;
  for(const language of registry.languages) {
    for(const tag of language.variantTags) {
      const probe=runVariantStressProbe(language,tag);
      stressProbeSummaries.push(probe);
      stressProcessedCodePoints+=probe.processedCodePoints;
      stressCheckedSpans+=probe.scalarSpans+probe.graphemeClusters+probe.scriptRuns+
        probe.checkedAuxiliarySpans;
      stressGraphemeClusters+=probe.graphemeClusters;
      stressQuoteSpans+=probe.quoteSpans;
      stressNumericCandidates+=probe.numericCandidates;
    }
  }

  const variantSummaries=[];
  for (const language of registry.languages) {
    for (const tag of language.variantTags) {
      const item=variantRows.get(tag);
      if (item.documentCount !== registry.expectedDocumentsPerVariant ||
          item.partitions.size !== 3 || item.genres.size !== 3 ||
          item.documentIds.size !== 3 || item.sourceIds.size !== 3) {
        fail("variante incompleta: " + tag + ".");
      }
      if (!item.scriptCoverageComplete || !item.directionSignalPresent) {
        fail("escritura/dirección declarada no observada para " + tag + ".");
      }
      variantSummaries.push(Object.freeze({
        baseLanguage:item.baseLanguage,variantTag:item.variantTag,
        documentCount:item.documentCount,processedCodePoints:item.processedCodePoints,
        checkedUtf16Spans:item.checkedUtf16Spans,sentenceCandidates:item.sentenceCandidates,
        surfaceCompleteCount:item.surfaceCompleteCount,
        surfacePartialCount:item.surfacePartialCount,
        unprocessedTextUnits:item.unprocessedTextUnits,
        textUnitCandidates:item.textUnitCandidates,
        eojeolCandidateCount:item.eojeolCandidateCount,
        graphemeClusters:item.graphemeClusters,quoteSpans:item.quoteSpans,
        numericCandidates:item.numericCandidates,
        expectedDigitCandidateCount:item.expectedDigitCandidateCount,
        expectedDigitSystem:language.expectedDigitSystem,
        expectedDigitSystemPresent:item.expectedDigitCandidateCount===item.documentCount,
        observedScripts:Object.freeze([...item.observedScripts].sort()),
        partitions:Object.freeze([...item.partitions].sort()),
        genres:Object.freeze([...item.genres].sort()),
        scriptCoverageComplete:item.scriptCoverageComplete,
        directionSignalPresent:item.directionSignalPresent
      }));
    }
  }
  if (processedDocumentCount !== 291 || checkedUtf16Spans <= 0) {
    fail("la auditoría no cubrió los 291 documentos y sus spans.");
  }
  const languages=registry.languages.map(item=>Object.freeze(languageTotals.get(item.baseLanguage)));
  const report=Object.freeze({
    audit:"narrative-intelligence/assistant-generated-corpus-pilot",
    version:ASSISTANT_CORPUS_PILOT_VERSION,
    status:"technical-input-audit-complete",
    datasetId:ASSISTANT_CORPUS_PILOT_ID,
    baseLanguageCount:30,
    variantCount:97,
    documentCount:processedDocumentCount,
    documentsPerVariant:3,
    completeObservationCount,
    partialObservationCount,
    unprocessedTextUnits,
    processedCodePoints:languages.reduce((sum,item)=>sum+item.processedCodePoints,0),
    checkedUtf16Spans,
    sentenceCandidates:languages.reduce((sum,item)=>sum+item.sentenceCandidates,0),
    textUnitCandidates:languages.reduce((sum,item)=>sum+item.textUnitCandidates,0),
    eojeolCandidateCount:languages.reduce((sum,item)=>sum+item.eojeolCandidateCount,0),
    graphemeClusters:languages.reduce((sum,item)=>sum+item.graphemeClusters,0),
    quoteSpans:languages.reduce((sum,item)=>sum+item.quoteSpans,0),
    numericCandidates:languages.reduce((sum,item)=>sum+item.numericCandidates,0),
    expectedDigitCandidateCount:languages.reduce((sum,item)=>sum+item.expectedDigitCandidateCount,0),
    digitSystemCoverage:Object.freeze([...new Set(registry.languages.map(item=>item.expectedDigitSystem))].sort()),
    adversarialStressProbeCount:stressProbeSummaries.length,
    adversarialStressProcessedCodePoints:stressProcessedCodePoints,
    adversarialStressCheckedSpans:stressCheckedSpans,
    adversarialStressGraphemeClusters:stressGraphemeClusters,
    adversarialStressQuoteSpans:stressQuoteSpans,
    adversarialStressNumericCandidates:stressNumericCandidates,
    adversarialStressCompleteCount:stressProbeSummaries.filter(item=>item.status==="complete").length,
    adversarialStressPartialCount:stressProbeSummaries.filter(item=>item.status==="partial").length,
    textUnitProbeCount:textUnitProbeSummaries.length,
    textUnitProbeCompleteCount:textUnitProbeSummaries.filter(item=>item.status==="complete").length,
    textUnitProbePartialCount:textUnitProbeSummaries.filter(item=>item.status==="partial").length,
    textUnitProbeCandidateCount,
    textUnitProbeEojeolCandidateCount,
    textUnitProbeUnresolvedRunCount,
    textUnitProbeCheckedSpans,
    textUnitBudgetPartialCount,
    textUnitBudgetUnprocessedTextUnits,
    textUnitBudgetCheckedSpans,
    layerBudgetProbeCount:layerBudgetProbeSummaries.length,
    layerBudgetCompleteCount:layerBudgetProbeSummaries.filter(item=>
      item.grapheme.status==="partial"&&item.quote.status==="partial"&&item.numeric.status==="partial").length,
    layerBudgetPartialTextUnitCounts:{
      grapheme:layerBudgetProbeSummaries.filter(item=>item.grapheme.status==="partial").length,
      quote:layerBudgetProbeSummaries.filter(item=>item.quote.status==="partial").length,
      numeric:layerBudgetProbeSummaries.filter(item=>item.numeric.status==="partial").length
    },
    graphemeBudgetUnprocessedTextUnits,
    quoteBudgetUnprocessedTextUnits,
    numericBudgetUnprocessedTextUnits,
    layerBudgetVariants:Object.freeze(layerBudgetProbeSummaries),
    unicodeBoundaryProbeCount:unicodeBoundaryProbeSummaries.length,
    unicodeBoundaryProbeVerifiedCount:unicodeBoundaryProbeSummaries.filter(item=>item.status==="verified").length,
    unicodeBoundaryProbeVariants:Object.freeze(unicodeBoundaryProbeSummaries),
    textUnitProbeVariants:Object.freeze(textUnitProbeSummaries),
    adversarialStressVariants:Object.freeze(stressProbeSummaries),
    languages:Object.freeze(languages),
    variants:Object.freeze(variantSummaries),
    authorshipClass:EXPECTED_AUTHOURSHIP,
    humanAuthored:false,
    humanReviewStatus:"pending-native-speaker-review",
    goldStatus:"not-gold",
    empiricalStatus:"non-human-empirical",
    productIntakeEligible:false,
    gateEffect:"none",
    officialGData30:"unchanged",
    officialGExtract30:"unchanged",
    interpretation:"BLOCKED",
    warnings:Object.freeze([
      "Este paquete fue creado por IA como material original de QA; no es escritura humana ni corpus empírico.",
      "Cada variante recibe el mismo texto base neutral de su idioma; no es evidencia de dialecto ni validación regional.",
      "La auditoría ejecuta los extractores propios sobre los 291 documentos, verifica offsets UTF-16 y registra aparte resultados complete/partial y unidades no procesadas.",
      "La auditoría también ejecuta fixtures adversariales de QA por cada uno de los 97 tags para validar grafemas, escrituras combinantes, ZWJ, pares regionales, citas, CRLF, bidi, números y offsets.",
      "Los fixtures adversariales son sintéticos de software, no corpus lingüístico ni dialectal.",
      "La segmentación no separada usa un lexicón interno pequeño y marca lo desconocido como unresolved; sus coincidencias no son palabras validadas.",
      "La ejecución técnica no demuestra calidad lingüística ni cobertura por dialecto, gold o cobertura productiva.",
      "No copiar estos documentos a manifest.resources ni al intake productivo."
    ])
  });
  if (JSON.stringify(report).includes('"text":')) {
    fail("el reporte técnico no debe filtrar contenido fuente.");
  }
  return report;
}

export async function runAssistantGeneratedCorpusAudit({
  registryPath=resolve(dirname(fileURLToPath(import.meta.url)),"../data/assistant-generated-corpus-pilot/registry.json"),
  jsonlPath=resolve(dirname(fileURLToPath(import.meta.url)),"../data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl")
}={}) {
  const [registryText,jsonlText]=await Promise.all([
    readFile(registryPath,"utf8"),
    readFile(jsonlPath,"utf8")
  ]);
  let registry;
  try { registry=JSON.parse(registryText); }
  catch { fail("registry.json no contiene JSON válido."); }
  return auditAssistantGeneratedCorpus({registry,jsonlText});
}

export async function main() {
  const report=await runAssistantGeneratedCorpusAudit();
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
  return 0;
}

if (process.argv[1] &&
    import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
