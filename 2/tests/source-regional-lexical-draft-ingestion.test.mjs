import test from "node:test";
import assert from "node:assert/strict";
import { ingestSourceRegionalLexicalDraftResource, sha256Bytes } from "../dist/index.js";

function row(tag, overrides = {}) {
  const languageCode = tag.split("-")[0];
  const direction = ["ar","fa","ur","he"].includes(languageCode) ? "rtl" : "ltr";
  const scriptCodes = languageCode === "zh" ? ["Hani"]
    : ["ar","fa","ur"].includes(languageCode) ? ["Arab"]
    : languageCode === "he" ? ["Hebr"]
    : languageCode === "ja" ? ["Jpan"]
    : languageCode === "ko" ? ["Hang"]
    : languageCode === "hi" ? ["Deva"]
    : languageCode === "bn" ? ["Beng"]
    : languageCode === "el" ? ["Grek"]
    : languageCode === "ru" || languageCode === "uk" ? ["Cyrl"]
    : languageCode === "ta" ? ["Taml"]
    : languageCode === "th" ? ["Thai"]
    : ["Latn"];
  const form = "candidate-" + tag;
  return {
    schemaVersion:"0.1.0",
    batchId:"OWN-REGIONAL-LEXICAL-67-2026-12-01",
    entryId:"own-reg-lex-" + tag + "-001",
    languageCode,
    languageName:"Idioma de prueba",
    languageTag:tag,
    variantTag:tag,
    scriptCodes,
    direction,
    family:"regional-variation",
    sampleKind:"contextual-regional-lexical-candidate",
    lemma:form,
    observedForm:form,
    partOfSpeech:"noun",
    glossEs:"glosa original de prueba",
    exampleText:"Frase original creada para el proyecto con " + form + ".",
    regionalNoteEs:"Candidato pendiente de revisión regional; no se afirma exclusividad territorial.",
    featureStatus:"candidate",
    authorship:{
      status:"assistant-authored-original-draft",
      writtenSpecificallyFor:"Motor Literario",
      writtenDirectlyInTargetLanguage:true,
      translatedFrom:null,
      externalTextCopied:false
    },
    sourcePolicy:"no-third-party-dataset-used",
    review:{
      nativeSpeakerStatus:"pending",
      regionalUsageStatus:"pending",
      rightsStatus:"pending-human-review",
      privacyStatus:"pending",
      goldStatus:"not-gold",
      empiricalCorpusStatus:"not-empirical-corpus"
    },
    packageIntegration:false,
    ...overrides
  };
}

function makeInput(rows, expectedVariantTags) {
  const jsonlText = rows.map(item => JSON.stringify(item)).join("\n") + "\n";
  const rawBytes = Buffer.from(jsonlText, "utf8");
  return { rawBytes, jsonlText, expectedVariantTags };
}

test("ingiere candidatos regionales propios y mantiene la integración de paquete desactivada",()=>{
  const input=makeInput([row("en-GB"),row("ar-AE"),row("nb-NO")],["en-GB","ar-AE","nb-NO"]);
  const result=ingestSourceRegionalLexicalDraftResource(input);
  assert.equal(result.status,"partial-unregistered-draft");
  assert.equal(result.missingLanguages.length,27);
  assert.equal(result.batchId,"OWN-REGIONAL-LEXICAL-67-2026-12-01");
  assert.equal(result.expectedLanguageCount,30);
  assert.equal(result.representedLanguageCount,3);
  assert.equal(result.expectedVariantCount,3);
  assert.equal(result.receivedVariantCount,3);
  assert.equal(result.candidateEntryCount,3);
  assert.equal(result.blockedEntryCount,0);
  assert.equal(result.reviewStatus,"pending-native-speaker-and-regional-review");
  assert.equal(result.packageIntegration,false);
  assert.equal(result.gateEffect,"none");
  assert.equal(result.candidateEntries.find(item=>item.languageTag==="nb-NO").canonicalLanguage,"no");
  assert.equal(result.candidateEntries[0].lemma,"candidate-en-GB");
});

test("bloquea una variante sin script y conserva los demás candidatos íntegros",()=>{
  const rows=[
    row("nb-NO"),
    row("nn-NO",{scriptCodes:[null]})
  ];
  const result=ingestSourceRegionalLexicalDraftResource(makeInput(rows,["nb-NO","nn-NO"]));
  assert.equal(result.status,"partial-unregistered-draft");
  assert.equal(result.candidateEntryCount,1);
  assert.equal(result.blockedEntryCount,1);
  assert.equal(result.blockedEntries[0].languageTag,"nn-NO");
  assert.deepEqual(result.blockedEntries[0].reasonCodes,["invalid-script-codes"]);
  assert.equal(result.perLanguage.find(item=>item.language==="no").expectedVariantCount,2);
  assert.equal(result.perLanguage.find(item=>item.language==="no").candidateEntryCount,1);
  assert.equal(result.packageIntegration,false);
});

test("distingue tags regionales ausentes de tags extra y no declara cobertura completa",()=>{
  const result=ingestSourceRegionalLexicalDraftResource(
    makeInput([row("en-GB"),row("en-AU")],["en-GB","ar-AE"])
  );
  assert.equal(result.status,"partial-unregistered-draft");
  assert.deepEqual(result.missingVariantTags,["ar-AE"]);
  assert.deepEqual(result.extraVariantTags,["en-AU"]);
  assert.equal(result.candidateEntryCount,1);
  assert.equal(result.blockedEntryCount,1);
  assert.deepEqual(result.blockedEntries[0].reasonCodes,["unexpected-variant-tag"]);
});

test("rechaza alteración de bytes, longitud o digest",()=>{
  const input=makeInput([row("es-MX")],["es-MX"]);
  const changed=Buffer.from(input.jsonlText+" ");
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource({...input,rawBytes:changed}),
    /no coincide exactamente con los bytes/
  );
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource({...input,rawBytes:Buffer.from("x")}),
    /no coincide exactamente con los bytes/
  );
});

test("rechaza idioma-base incorrecto y no permite etiquetar datos como aprobados",()=>{
  const mismatched=row("en-GB",{languageCode:"fr"});
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource(makeInput([mismatched],["en-GB"])),
    /idioma, languageTag o variantTag incompatibles/
  );
  const promoted=row("es-MX",{review:{
    nativeSpeakerStatus:"approved",
    regionalUsageStatus:"approved",
    rightsStatus:"approved",
    privacyStatus:"approved",
    goldStatus:"gold",
    empiricalCorpusStatus:"empirical"
  }});
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource(makeInput([promoted],["es-MX"])),
    /intenta promover revisión/
  );
});

test("rechaza contenido repetido entre tags de la misma lengua y IDs duplicados",()=>{
  const first=row("en-GB");
  const relabelled={...first,entryId:"own-reg-lex-en-AU-001",languageTag:"en-AU",variantTag:"en-AU"};
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource(makeInput([first,relabelled],["en-GB","en-AU"])),
    /reutiliza el mismo payload/
  );
  const duplicateId=[row("es-MX"),{...row("es-AR"),entryId:"own-reg-lex-es-MX-001"}];
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource(makeInput(duplicateId,["es-MX","es-AR"])),
    /entryId duplicados/
  );
});

test("rechaza JSONL malformado y filas vacías",()=>{
  const valid=makeInput([row("pt-BR")],["pt-BR"]);
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource({...valid,jsonlText:"{bad}\n"}),
    /no coincide exactamente con los bytes/
  );
  const text=JSON.stringify(row("pt-BR"))+"\n\n";
  assert.throws(
    ()=>ingestSourceRegionalLexicalDraftResource({
      rawBytes:Buffer.from(text,"utf8"),
      jsonlText:text,
      expectedVariantTags:["pt-BR"]
    }),
    /línea JSONL inválida/
  );
});

test("el resumen de candidato conserva estado pending y no abre puertas empíricas",()=>{
  const result=ingestSourceRegionalLexicalDraftResource(makeInput([row("zh-Hant-TW")],["zh-Hant-TW"]));
  const entry=result.candidateEntries[0];
  assert.equal(entry.review.status,undefined);
  assert.equal(entry.review.nativeSpeakerStatus,"pending");
  assert.equal(entry.review.goldStatus,"not-gold");
  assert.equal(entry.review.empiricalCorpusStatus,"not-empirical-corpus");
  assert.equal(entry.featureStatus,"candidate");
  assert.equal(entry.dataClass,"assistant-authored-original-candidate");
  assert.equal(result.gateEffect,"none");
});


test("bloquea una fila sin languageName y conserva los demás candidatos",()=>{
  const incomplete=row("no-NO");
  delete incomplete.languageName;
  const result=ingestSourceRegionalLexicalDraftResource(
    makeInput([incomplete,row("en-GB")],["no-NO","en-GB"])
  );
  assert.equal(result.status,"partial-unregistered-draft");
  assert.equal(result.candidateEntryCount,1);
  assert.equal(result.blockedEntryCount,1);
  assert.equal(result.blockedEntries[0].languageTag,"no-NO");
  assert.deepEqual(result.blockedEntries[0].reasonCodes,["missing-or-invalid-language-name"]);
});
