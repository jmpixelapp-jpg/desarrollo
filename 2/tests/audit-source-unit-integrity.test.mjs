import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { existsSync } from "node:fs";
import testRunner from "node:test";
import { observeNarrativeTextUnits } from "../dist/index.js";
import {
  auditSourceTextUnitIntegrity,
  inspectSourceTextUnitObservation
} from "../scripts/audit-source-unit-integrity.mjs";

const fixtureCatalog = Object.freeze({
  baseLanguageCount: 1,
  targetVariantCount: 2,
  packages: new Map([
    ["en", Object.freeze({ baseLanguage: "en", targetVariantTags: ["en", "en-US"] })]
  ]),
  targets: Object.freeze([
    Object.freeze({ baseLanguage: "en", languageTag: "en" }),
    Object.freeze({ baseLanguage: "en", languageTag: "en-US" })
  ])
});

function snapshot(language, text, overrides = {}) {
  return {
    projectId: "data131-test",
    documentId: "data131-document",
    revision: 1,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

function record({ documentId, sourceId, tag, text }) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-DATA131-TEST",
    documentId,
    sourceId,
    baseLanguage: "en",
    variantTag: tag,
    revision: 1,
    text
  };
}

const LANGUAGE_SAMPLES = [
  ["en", "A quiet archive opens before sunrise."],
  ["zh", "清晨，档案室打开了大门。"],
  ["es", "La puerta del archivo se abrió al amanecer."],
  ["fr", "La porte des archives s’ouvrit à l’aube."],
  ["de", "Am Morgen öffnete das Archiv seine Türen."],
  ["ru", "Утром архив открыл свои двери."],
  ["ja", "朝、記録室の扉が静かに開いた。"],
  ["pt", "A porta do arquivo abriu ao amanhecer."],
  ["it", "La porta dell’archivio si aprì all’alba."],
  ["ar", "فُتح باب الأرشيف عند الفجر."],
  ["ko", "아침에 기록 보관소의 문이 열렸다."],
  ["nl", "De deur van het archief ging bij zonsopgang open."],
  ["hi", "सुबह अभिलेखागार का दरवाज़ा खुला।"],
  ["bn", "ভোরে নথিশালার দরজা খুলে গেল।"],
  ["ur", "صبح کے وقت محفوظات کا دروازہ کھل گیا۔"],
  ["tr", "Arşivin kapısı gün doğarken açıldı."],
  ["pl", "O świcie otwarto drzwi archiwum."],
  ["sv", "Arkivets dörr öppnades vid gryningen."],
  ["fa", "درِ بایگانی هنگام سپیده‌دم باز شد."],
  ["id", "Pintu arsip terbuka saat fajar."],
  ["vi", "Cánh cửa kho lưu trữ mở ra lúc bình minh."],
  ["el", "Η πόρτα του αρχείου άνοιξε την αυγή."],
  ["he", "דלת הארכיון נפתחה עם שחר."],
  ["uk", "На світанку двері архіву відчинилися."],
  ["ro", "Ușa arhivei s-a deschis în zori."],
  ["cs", "Dveře archivu se za úsvitu otevřely."],
  ["th", "ประตูหอจดหมายเหตุเปิดออกในยามรุ่งสาง"],
  ["da", "Arkivets dør blev åbnet ved daggry."],
  ["no", "Arkivdøren åpnet ved daggry."],
  ["ta", "விடியற்காலையில் ஆவணக் காப்பகத்தின் கதவு திறந்தது."]
];

testRunner("DATA-131 reconstruye sin pérdidas muestras de los 30 idiomas", () => {
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const observation = observeNarrativeTextUnits(snapshot(language, text));
    const result = inspectSourceTextUnitObservation(text, observation);
    assert.equal(result.valid, true, language + ": " + result.issueCodes.join(","));
    assert.equal(result.utf16Units, text.length, language);
    assert.equal(result.codePoints, Array.from(text).length, language);
  }
});

testRunner("rechaza huecos, solapamientos, superficies alteradas y offsets inconsistentes", () => {
  const text = "A small archive keeps a careful record.";
  const observation = observeNarrativeTextUnits(snapshot("en", text));
  assert.equal(inspectSourceTextUnitObservation(text, observation).valid, true);

  const unitsWithGap = observation.units.map((unit, index) =>
    index === 1 ? { ...unit, start: unit.start + 1, end: unit.end + 1 } : unit
  );
  const withGap = inspectSourceTextUnitObservation(text, { ...observation, units: unitsWithGap });
  assert.equal(withGap.valid, false);
  assert.ok(withGap.issueCodes.includes("non-contiguous-unit-spans"));
  assert.ok(withGap.issueCodes.includes("literal-surface-mismatch"));

  const unitsWithWrongSurface = observation.units.map((unit, index) =>
    index === 0 ? { ...unit, surface: "corrupted" } : unit
  );
  const withWrongSurface = inspectSourceTextUnitObservation(text, {
    ...observation,
    units: unitsWithWrongSurface
  });
  assert.ok(withWrongSurface.issueCodes.includes("literal-surface-mismatch"));
  assert.ok(withWrongSurface.issueCodes.includes("source-reconstruction-mismatch"));

  const withWrongOrdinal = inspectSourceTextUnitObservation(text, {
    ...observation,
    units: observation.units.map((unit, index) =>
      index === 0 ? { ...unit, ordinal: 7 } : unit
    )
  });
  assert.ok(withWrongOrdinal.issueCodes.includes("ordinal-sequence-mismatch"));
});

testRunner("reconcilia contadores y listas derivadas con las unidades originales", () => {
  const text = "A quiet archive stores 12 records.";
  const observation = observeNarrativeTextUnits(snapshot("en", text));
  const badCounts = inspectSourceTextUnitObservation(text, {
    ...observation,
    counts: { ...observation.counts, punctuation: observation.counts.punctuation + 1 }
  });
  assert.ok(badCounts.issueCodes.includes("count-punctuation-mismatch"));

  const badCandidates = inspectSourceTextUnitObservation(text, {
    ...observation,
    wordCandidates: [...observation.wordCandidates, observation.wordCandidates[0]]
  });
  assert.ok(badCandidates.issueCodes.includes("wordCandidates-membership-mismatch"));
  assert.ok(badCandidates.issueCodes.includes("wordCandidates-coverage-mismatch"));
});

testRunner("la auditoría del inventario devuelve solo métricas agregadas", async () => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "data131-unit-integrity-"));
  try {
    const corpusDirectory = join(temporaryRoot, "original-written-fixture");
    await mkdir(corpusDirectory, { recursive: true });
    const rows = [
      record({
        documentId: "private-doc-001",
        sourceId: "private-source-001",
        tag: "en",
        text: "The river archive records the bridge inspection carefully."
      }),
      record({
        documentId: "private-doc-002",
        sourceId: "private-source-002",
        tag: "en-US",
        text: "A second archive preserves the neighborhood repair notes."
      })
    ];
    await writeFile(
      join(corpusDirectory, "fixture.jsonl"),
      rows.map(row => JSON.stringify(row)).join("\n") + "\n",
      "utf8"
    );

    const report = await auditSourceTextUnitIntegrity({
      dataRoot: temporaryRoot,
      catalog: fixtureCatalog,
      requireCompleteCatalog: false,
      writeReport: false
    });
    assert.equal(report.status, "passed");
    assert.equal(report.sourceDocumentCount, 2);
    assert.equal(report.integrity.validDocuments, 2);
    assert.equal(report.integrity.invalidDocuments, 0);
    assert.equal(report.coverage.representedBaseLanguages, 1);
    assert.equal(report.coverage.representedTags, 2);
    assert.equal(report.byTag.length, 2);
    assert.equal(report.byTag.find(item => item.key === "en-US").validDocuments, 1);

    const serialized = JSON.stringify(report);
    assert.equal(serialized.includes("private-doc-001"), false);
    assert.equal(serialized.includes("private-source-001"), false);
    assert.equal(serialized.includes(rows[0].text), false);
    assert.equal(report.privacy.sourceTextIncluded, false);
    assert.equal(report.privacy.documentIdsIncluded, false);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});

testRunner("DATA-131 ejecuta la comprobación integral sobre el inventario real cuando está disponible", {
  skip: !existsSync(resolve("data/original-written-corpus-30"))
}, async () => {
  const report = await auditSourceTextUnitIntegrity({ writeReport: false });
  assert.equal(report.status, "passed");
  assert.equal(report.coverage.expectedBaseLanguages, 30);
  assert.equal(report.coverage.representedBaseLanguages, 30);
  assert.equal(report.coverage.expectedTags, 97);
  assert.equal(report.coverage.representedTags, 97);
  assert.equal(report.integrity.invalidDocuments, 0);
  assert.equal(report.sourceDocumentCount, report.integrity.validDocuments);
  assert.equal(report.integrity.totalCodePoints, report.integrity.totalProcessedCodePoints);
});
