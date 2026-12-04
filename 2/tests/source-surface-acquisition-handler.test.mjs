import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DOCUMENT_LANGUAGE_CODES,
  getSourceLanguageAcquisitionProfile,
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlers,
  getNarrativeModuleById,
  SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION,
  SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT,
  SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
} from "../dist/index.js";

const PROJECT_ID = "data52-source-acquisition";
const LANGUAGE_SAMPLES = [
  ["en", "The cat waits."],
  ["zh", "中文故事。"],
  ["es", "El niño llegó."],
  ["fr", "Élève calme."],
  ["de", "Die Straße."],
  ["ru", "Привет, мир."],
  ["ja", "日本語の物語。"],
  ["pt", "Coração aberto."],
  ["it", "L'azione continua."],
  ["ar", "مرحبا بالعالم؟"],
  ["ko", "한국어 문장."],
  ["nl", "De jongen wacht."],
  ["hi", "नमस्ते दुनिया।"],
  ["bn", "বাংলা ভাষা।"],
  ["ur", "اردو زبان۔"],
  ["tr", "Türkçe öykü."],
  ["pl", "Żółć rośnie."],
  ["sv", "Åäö står här."],
  ["fa", "فارسی زبان۔"],
  ["id", "Bahasa cerita."],
  ["vi", "Tiếng Việt hay."],
  ["el", "Ελληνικά λόγια."],
  ["he", "שלום עולם!"],
  ["uk", "Україна живе."],
  ["ro", "Știință nouă."],
  ["cs", "Příliš žluťoučký."],
  ["th", "ภาษาไทยวันนี้."],
  ["da", "Rødgrød smager."],
  ["no", "Bokmål tekst."],
  ["ta", "தமிழ் மொழி."]
];

function buildInput(documents) {
  const documentIds = documents.map(item => item.documentId);
  const documentRevisions = Object.fromEntries(
    documents.map(item => [item.documentId, item.revision])
  );
  const availableArtifact = {
    artifactId: SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT,
    projectId: PROJECT_ID,
    documentRevisions
  };
  const plan = createNarrativeExecutionPlan({
    requestId: "data52-request-" + documentIds.length,
    projectId: PROJECT_ID,
    documentIds,
    documentRevisions,
    requestedModuleIds: ["source-surface-acquisition"],
    availableArtifacts: [availableArtifact]
  });
  const initialArtifact = {
    artifactId: SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT,
    projectId: PROJECT_ID,
    documentRevisions,
    payload: {
      contractVersion: SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION,
      documents
    }
  };
  return { plan, initialArtifacts: [initialArtifact] };
}

function monotonicClock() {
  let value = 0;
  return () => value++;
}

async function runAcquisition(documents, options = {}) {
  const { plan, initialArtifacts } = buildInput(documents);
  const finalPlan = options.budgetOverrides
    ? createNarrativeExecutionPlan({
        requestId: "data52-budget-plan",
        projectId: PROJECT_ID,
        documentIds: documents.map(item => item.documentId),
        documentRevisions: Object.fromEntries(documents.map(item => [item.documentId, item.revision])),
        requestedModuleIds: ["source-surface-acquisition"],
        availableArtifacts: [{
          artifactId: SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT,
          projectId: PROJECT_ID,
          documentRevisions: Object.fromEntries(documents.map(item => [item.documentId, item.revision]))
        }],
        budgetOverrides: options.budgetOverrides
      })
    : plan;
  return executeNarrativeExecutionPlan({
    executionId: options.executionId ?? "data52-execution-" + documents.length,
    plan: finalPlan,
    initialArtifacts,
    handlers: getBuiltInNarrativeHandlers(finalPlan.includedModuleIds),
    now: monotonicClock()
  });
}

function documentsFromSamples(samples = LANGUAGE_SAMPLES) {
  return samples.map(([language, text], index) => ({
    projectId: PROJECT_ID,
    documentId: "source-" + language,
    revision: 1,
    language,
    languageTag: language,
    text,
    sourceFormat: "txt"
  }));
}

test("DATA-52 ejecuta desde el DAG los siete observadores para los 30 idiomas base", async () => {
  assert.equal(DOCUMENT_LANGUAGE_CODES.length, 30);
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  const documents = documentsFromSamples();
  const run = await runAcquisition(documents);

  assert.equal(run.status, "complete");
  assert.deepEqual(run.stages.map(stage => [stage.moduleId, stage.status]), [
    ["source-surface-acquisition", "completed"]
  ]);
  const artifact = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  );
  assert.ok(artifact);
  assert.equal(artifact.producedBy, "source-surface-acquisition");
  assert.equal(artifact.payload.documentCount, 30);
  assert.equal(artifact.payload.baseLanguageCount, 30);
  assert.equal(artifact.payload.completeDocumentCount, 30);
  assert.equal(artifact.payload.partialDocumentCount, 0);
  assert.equal(artifact.payload.status, "complete");
  assert.equal(artifact.payload.documents.length, 30);

  for (const document of artifact.payload.documents) {
    const source = documents.find(item => item.documentId === document.documentId);
    assert.ok(source, document.documentId);
    assert.equal(document.language, source.language);
    assert.equal(document.languageTag, source.languageTag);
    assert.equal(document.status, "complete");
    assert.equal(document.observation.declaredLanguage, source.language);
    assert.equal(document.observation.observations.map(item => item.surface).join(""), source.text);
    assert.equal(document.observation.textUnits.units.map(item => item.surface).join(""), source.text);
    assert.equal(document.observation.processedTextUnits, source.text.length);
    assert.equal(document.observation.version, "0.10.0");
    assert.equal(document.observation.orthographicEvidence.processingStatus, "complete");
    assert.equal(document.observation.orthographicEvidence.processedTextUnits, source.text.length);
    assert.equal(document.observation.orthographicEvidence.assessment.language, source.language);
    assert.ok(
      document.observation.orthographicEvidence.assessment.profileId.startsWith(source.language + "-"),
      source.language + ": identidad del perfil ortográfico integrado"
    );
    const languageProfile = getSourceLanguageAcquisitionProfile(source.language);
    assert.equal(document.observation.languageFit.profileId, languageProfile.profileId);
    assert.equal(document.observation.languageFit.status, "consistent", source.language);
    assert.deepEqual(
      document.observation.languageFit.expectedScripts,
      languageProfile.expectedScripts,
      source.language
    );
    assert.ok(
      document.observation.languageFit.observedScripts.some(script =>
        languageProfile.expectedScripts.includes(script)
      ),
      source.language + ": sin evidencia de escritura compatible"
    );
    assert.deepEqual(
      document.observation.languageFit.unexpectedScripts,
      [],
      source.language + ": escritura observada fuera del perfil"
    );
    assert.equal(document.observation.languageFit.scriptStatus, "consistent");
    assert.equal(document.observation.languageFit.directionStatus, "consistent");
    assert.equal(document.observation.declaredDirection, languageProfile.expectedDirection);
    assert.equal(document.observation.textUnits.languageProfileId, languageProfile.profileId);
    assert.equal(document.observation.textUnits.strategy, languageProfile.textUnitStrategy);
    assert.equal(document.variantAssessment.profile.baseLanguage, source.language);
    assert.equal(document.variantAssessment.profile.languageTag, source.languageTag);
    assert.equal(document.variantAssessment.status, "not-applicable", source.language);
    assert.ok(document.observation.scriptRuns.length > 0);
    assert.ok(document.observation.graphemeSegmentation.clusters.length > 0);
    assert.ok(document.observation.sourceStructure.lines.length >= 1);
    assert.ok(Array.isArray(document.observation.quoteBoundaries.quotedSpans));
    assert.ok(Array.isArray(document.observation.numericSequences.candidates));
    assert.ok(Array.isArray(document.observation.punctuation.marks));
  }
});

test("DATA-92 procesa los 97 escritos originales de los 30 idiomas por el DAG real en lotes acotados", async () => {
  const source = await readFile(new URL("../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl", import.meta.url), "utf8");
  const records = source.trimEnd().split("\n").map(line => JSON.parse(line));
  assert.equal(records.length, 97);
  const documents = records.map(record => ({
    projectId: PROJECT_ID,
    documentId: record.documentId,
    revision: record.revision,
    language: record.baseLanguage,
    languageTag: record.variantTag,
    text: record.text,
    sourceFormat: "txt"
  }));
  const sourceById = new Map(documents.map(item => [item.documentId, item]));
  const processedIds = new Set();
  const processedLanguages = new Set();
  const processedTags = new Set();
  const batchSize = 16;
  let batchCount = 0;

  for (let start = 0; start < documents.length; start += batchSize) {
    const batch = documents.slice(start, start + batchSize);
    const run = await runAcquisition(batch, {
      executionId: "data92-dag-batch-" + batchCount,
      budgetOverrides: { "source-surface-acquisition": { documents: batch.length } }
    });
    assert.equal(run.status, "complete", JSON.stringify({
      batch: batchCount,
      stages: run.stages.map(stage => ({
        moduleId: stage.moduleId,
        status: stage.status,
        error: stage.error,
        warnings: stage.warnings,
        omissions: stage.omissions
      })),
      warnings: run.warnings,
      omissions: run.omissions,
      payloadUtf16Units: run.payloadUtf16Units
    }));
    assert.deepEqual(run.stages.map(stage => [stage.moduleId, stage.status]), [
      ["source-surface-acquisition", "completed"]
    ]);
    const artifact = run.artifacts.find(item =>
      item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
    );
    assert.ok(artifact);
    assert.equal(artifact.payload.documentCount, batch.length);
    assert.equal(artifact.payload.completeDocumentCount, batch.length);
    assert.equal(artifact.payload.partialDocumentCount, 0);
    assert.equal(artifact.payload.status, "complete");
    assert.equal(artifact.payload.documents.length, batch.length);

    for (const document of artifact.payload.documents) {
      const sourceDocument = sourceById.get(document.documentId);
      assert.ok(sourceDocument, document.documentId);
      assert.equal(processedIds.has(document.documentId), false, document.documentId);
      processedIds.add(document.documentId);
      processedLanguages.add(document.language);
      processedTags.add(document.languageTag);
      assert.equal(document.language, sourceDocument.language);
      assert.equal(document.languageTag, sourceDocument.languageTag);
      assert.equal(document.status, "complete");
      assert.notEqual(document.observation.languageFit.status, "mismatch", document.languageTag);
      assert.notEqual(document.observation.languageFit.scriptStatus, "mismatch", document.languageTag);
      assert.notEqual(document.observation.languageFit.directionStatus, "mismatch", document.languageTag);
      const observation = document.observation;
      assert.ok(observation.languageFit.profileId.length > 0, document.languageTag);
      assert.equal(observation.version, "0.10.0", document.languageTag);
      assert.equal(observation.orthographicEvidence.processingStatus, "complete", document.languageTag);
      assert.equal(
        observation.orthographicEvidence.processedTextUnits,
        sourceDocument.text.length,
        document.languageTag
      );
      assert.equal(
        observation.orthographicEvidence.assessment.language,
        document.language,
        document.languageTag
      );
      assert.ok(
        observation.orthographicEvidence.assessment.profileId.startsWith(document.language + "-"),
        document.languageTag
      );
      assert.ok(observation.languageProfileVersion.length > 0, document.languageTag);
      assert.equal(observation.textUnits.languageProfileId, observation.languageFit.profileId, document.languageTag);
      assert.equal(observation.textUnits.languageProfileVersion, observation.languageProfileVersion, document.languageTag);

      const spanMatches = span => {
        assert.equal(sourceDocument.text.slice(span.start, span.end), span.surface,
          document.languageTag + " span " + span.start + ":" + span.end);
      };
      const units = observation.textUnits.units;
      assert.ok(units.length > 0, document.languageTag);
      assert.equal(units.map(unit => unit.surface).join(""), sourceDocument.text, document.languageTag);
      for (const unit of units) spanMatches(unit);

      assert.equal(observation.graphemeSegmentation.status, "complete", document.languageTag);
      assert.equal(observation.graphemeSegmentation.clusters.map(item => item.surface).join(""), sourceDocument.text, document.languageTag);
      for (const cluster of observation.graphemeSegmentation.clusters) spanMatches(cluster);

      assert.equal(observation.sourceStructure.status, "complete", document.languageTag);
      for (const span of [
        ...observation.sourceStructure.lines,
        ...observation.sourceStructure.paragraphs,
        ...observation.sourceStructure.sentenceCandidates,
        ...observation.sourceStructure.sectionBoundaries,
        ...observation.sourceStructure.lineBreaks,
        ...observation.sourceStructure.blankLines,
        ...observation.sourceStructure.whitespaceGaps
      ]) spanMatches(span);

      assert.equal(observation.quoteBoundaries.status, "complete", document.languageTag);
      for (const span of observation.quoteBoundaries.quotedSpans) spanMatches(span);
      for (const delimiter of observation.quoteBoundaries.delimiters) spanMatches(delimiter);
      for (const candidate of observation.quoteBoundaries.openCandidates) {
        assert.equal(sourceDocument.text.slice(candidate.start, candidate.observedEnd), candidate.observedSurface,
          document.languageTag + " open quote span");
        assert.equal(sourceDocument.text.slice(candidate.contentStart, candidate.observedEnd), candidate.observedContent,
          document.languageTag + " open quote content");
      }

      assert.equal(observation.numericSequences.status, "complete", document.languageTag);
      for (const candidate of observation.numericSequences.candidates) spanMatches(candidate);

      assert.equal(observation.punctuation.status, "complete", document.languageTag);
      for (const mark of observation.punctuation.marks) spanMatches(mark);
    }
    batchCount += 1;
  }

  assert.equal(batchCount, 7);
  assert.equal(processedIds.size, 97);
  assert.equal(processedLanguages.size, 30);
  assert.equal(processedTags.size, 97);
});

test("DATA-91 procesa el lote japonés residual por el handler DAG y conserva spans", async () => {
  const terms = ["確認","古い","小さな","いる","する","地図","場所","午前"];
  const text = terms.join(" ");
  const documents = documentsFromSamples([["ja", text]]);
  const run = await runAcquisition(documents);
  assert.equal(run.status, "complete");
  const artifact = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  );
  assert.ok(artifact);
  const result = artifact.payload.documents[0];
  assert.equal(result.status, "complete");
  assert.equal(result.observation.textUnits.status, "complete");
  assert.deepEqual(result.observation.textUnits.wordCandidates.map(unit => unit.surface), terms);
  assert.equal(result.observation.textUnits.units.map(unit => unit.surface).join(""), text);
  for (const unit of result.observation.textUnits.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
  assert.equal(result.observation.languageFit.status, "consistent");
});
test("DATA-90 procesa los candidatos chinos residuales por el handler DAG", async () => {
  const terms = ["十二月","一次","記下","检查","负责","下次","重新","设备","同一","存放","尺寸","避免"];
  const text = terms.join(" ");
  const documents = documentsFromSamples([["zh", text]]);
  const run = await runAcquisition(documents);
  assert.equal(run.status, "complete");
  const artifact = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  );
  assert.ok(artifact);
  const result = artifact.payload.documents[0];
  assert.equal(result.status, "complete");
  assert.equal(result.observation.textUnits.status, "complete");
  assert.deepEqual(result.observation.textUnits.wordCandidates.map(unit => unit.surface), terms);
  assert.equal(result.observation.textUnits.units.map(unit => unit.surface).join(""), text);
  for (const unit of result.observation.textUnits.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
  assert.equal(result.observation.languageFit.status, "consistent");
});
test("DATA-89 procesa el lote chino provisional por el handler DAG y conserva spans", async () => {
  const terms = ["日期","位置","管理","保留","整理","照片","工作","時間","不同","回答","使用","记录","記錄","发现","發現","檢查","資料","完成","通知","入口","是否","登记","核对","核對","人员","确认","编号","編號","公告","上次","市場","找到","说明","需要","沒有"];
  const text = terms.join(" ");
  const documents = documentsFromSamples([["zh", text]]);
  const run = await runAcquisition(documents);
  assert.equal(run.status, "complete");
  const artifact = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  );
  assert.ok(artifact);
  const result = artifact.payload.documents[0];
  assert.equal(result.status, "complete");
  assert.equal(result.observation.textUnits.status, "complete");
  assert.deepEqual(result.observation.textUnits.wordCandidates.map(unit => unit.surface), terms);
  assert.equal(result.observation.textUnits.units.map(unit => unit.surface).join(""), text);
  for (const unit of result.observation.textUnits.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
  assert.equal(result.observation.languageFit.status, "consistent");
});
test("DATA-88 procesa candidatos tailandeses por el handler DAG y conserva spans fuente", async () => {
  const text = "ตรวจเวลา บันทึกเอกสารข้อมูล";
  const documents = documentsFromSamples([["th", text]]);
  const run = await runAcquisition(documents);
  assert.equal(run.status, "complete");
  const artifact = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  );
  assert.ok(artifact);
  const result = artifact.payload.documents[0];
  assert.equal(result.status, "complete");
  assert.equal(result.observation.textUnits.status, "complete");
  assert.deepEqual(result.observation.textUnits.wordCandidates.map(unit => unit.surface), [
    "ตรวจ", "เวลา", "บันทึก", "เอกสาร", "ข้อมูล"
  ]);
  assert.equal(result.observation.textUnits.units.map(unit => unit.surface).join(""), text);
  for (const unit of result.observation.textUnits.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
  assert.equal(result.observation.languageFit.status, "consistent");
});

test("DATA-52 procesa tags BCP 47 declarados sin afirmar reglas regionales no desarrolladas", async () => {
  const documents = [
    {
      projectId: PROJECT_ID, documentId: "zh-traditional", revision: 3,
      language: "zh", languageTag: "zh-Hant-TW", text: "這是一個語言測試。",
      sourceFormat: "txt"
    },
    {
      projectId: PROJECT_ID, documentId: "es-mexico", revision: 8,
      language: "es", languageTag: "es-MX", text: "La historia continúa.",
      sourceFormat: "md"
    }
  ];
  const run = await runAcquisition(documents);
  assert.equal(run.status, "complete");
  const payload = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  ).payload;
  const chinese = payload.documents.find(item => item.documentId === "zh-traditional");
  const spanish = payload.documents.find(item => item.documentId === "es-mexico");

  assert.equal(chinese.variantAssessment.profile.expectedChineseOrthography, "traditional");
  assert.equal(chinese.variantAssessment.profile.ruleCoverage, "project-authored-script-specific-rules");
  assert.equal(spanish.variantAssessment.profile.ruleCoverage, "base-language-rules-only");
  assert.equal(spanish.variantAssessment.profile.regionalRulesStatus, "not-yet-profiled");
  assert.equal(spanish.variantAssessment.status, "not-profiled");
});

test("DATA-52 conserva artefacto y rango UTF-16 cuando una observación individual es parcial", async () => {
  const documents = documentsFromSamples([["es", "😀 El niño llegó y volvió."]]);
  const run = await runAcquisition(documents, {
    budgetOverrides: { "source-surface-acquisition": { codePoints: 2 } }
  });
  assert.equal(run.status, "complete");
  const artifact = run.artifacts.find(item =>
    item.artifactId === SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT
  );
  assert.ok(artifact);
  assert.equal(artifact.payload.status, "partial");
  assert.equal(artifact.payload.completeDocumentCount, 0);
  assert.equal(artifact.payload.partialDocumentCount, 1);
  const result = artifact.payload.documents[0];
  assert.equal(result.status, "partial");
  assert.equal(result.observation.unprocessedRange.start, 2);
  assert.equal(result.observation.unprocessedRange.end, documents[0].text.length);
  assert.equal(result.observation.observations.map(item => item.surface).join(""), "😀 ");
  assert.equal(result.observation.orthographicEvidence.processingStatus, "partial");
  assert.equal(
    result.observation.orthographicEvidence.processedTextUnits,
    result.observation.processedTextUnits
  );
  assert.equal(result.observation.orthographicEvidence.assessment.status, "no-marker-observed");
  assert.ok(documents[0].text.slice(
    result.observation.orthographicEvidence.processedTextUnits
  ).includes("ñ"));
  assert.ok(result.observation.warnings.some(warning =>
    warning.includes("solo cubre el prefijo procesado")
  ));
  assert.ok(run.omissions.some(item => item.includes("UTF-16 pendiente 2..")));
});

test("DATA-52 rechaza variantes incompatibles, revisiones ajenas y duplicados", async () => {
  const baseDocument = documentsFromSamples([["es", "El texto original."]])[0];
  const badVariant = { ...baseDocument, languageTag: "fr-FR" };
  const variantRun = await runAcquisition([badVariant]);
  assert.equal(variantRun.status, "failed");
  assert.match(variantRun.stages[0].error, /no pertenece al idioma base/u);

  const { plan: stalePlan, initialArtifacts: staleArtifacts } = buildInput([baseDocument]);
  staleArtifacts[0].payload.documents = [{ ...baseDocument, revision: 2 }];
  const staleRun = await executeNarrativeExecutionPlan({
    executionId: "data52-stale-revision",
    plan: stalePlan,
    initialArtifacts: staleArtifacts,
    handlers: getBuiltInNarrativeHandlers(stalePlan.includedModuleIds),
    now: monotonicClock()
  });
  assert.equal(staleRun.status, "failed");
  assert.match(staleRun.stages[0].error, /no coincide con los documentos\/revisiones/u);

  const duplicateDocuments = [baseDocument, { ...baseDocument, documentId: "source-es-second" }];
  const { plan, initialArtifacts } = buildInput(duplicateDocuments);
  initialArtifacts[0].payload.documents = [baseDocument, baseDocument];
  const duplicateRun = await executeNarrativeExecutionPlan({
    executionId: "data52-duplicate",
    plan,
    initialArtifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: monotonicClock()
  });
  assert.equal(duplicateRun.status, "failed");
  assert.match(duplicateRun.stages[0].error, /duplicados/u);
});

test("DATA-52 publica el módulo y su handler como capacidad del planificador", async () => {
  const module = getNarrativeModuleById("source-surface-acquisition");
  assert.ok(module);
  assert.equal(module.operation, "source-surface-acquisition");
  assert.deepEqual(module.requiredArtifacts, [SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT]);
  assert.deepEqual(module.producedArtifacts, [SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT]);
  assert.deepEqual(module.executionPrerequisites, []);
  assert.ok(module.capabilities.includes("source-surface.grapheme-spans-utf16"));
});
