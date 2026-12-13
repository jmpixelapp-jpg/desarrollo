import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_UNION_REGISTRY = resolve(ROOT, "data/external-training-sources/registry.json");
export const DEFAULT_UNION_REPORT = resolve(ROOT, "reports/data30-external-corpus-union-coverage-2026-12-08.json");

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}
function sameArray(left, right) {
  return Array.isArray(left) && Array.isArray(right) &&
    [...left].sort().join("\\n") === [...right].sort().join("\\n");
}
function sum(values) {
  return Object.values(values || {}).reduce((total, value) => total + value, 0);
}

export function summarizeExternalCorpusUnionCoverage({ registry, report }) {
  invariant(registry && Array.isArray(registry.sources), "El registro de fuentes no es válido.");
  invariant(report && report.reportId === "DATA30-EXTERNAL-CORPUS-UNION-COVERAGE", "El informe de unión DATA-30 no es válido.");
  const massive = registry.sources.find(source => source.datasetId === "amazon-massive");
  const tatoeba = registry.sources.find(source => source.datasetId === "tatoeba-cc0");
  invariant(massive && massive.license === "CC-BY-4.0" && massive.status === "approved-auxiliary-with-attribution",
    "MASSIVE no conserva el estado/licencia autorizados.");
  invariant(tatoeba && tatoeba.license === "CC0-1.0", "Tatoeba CC0 no está registrado con su licencia esperada.");
  const massiveReceipt = massive.lastImport;
  const tatoebaReceipt = tatoeba.lastImport;
  invariant(massiveReceipt && massiveReceipt.workflowConclusion === "success" && massiveReceipt.datasetVersion === "1.1",
    "Falta un recibo MASSIVE 1.1 completado.");
  invariant(tatoebaReceipt && tatoebaReceipt.datasetVersion === "2026-12-08",
    "Falta el recibo Tatoeba CC0 vigente.");

  const target = [...report.targetBaseLanguages].sort();
  const massiveLanguages = [...massiveReceipt.representedBaseLanguages].sort();
  const tatoebaTrained = [...tatoebaReceipt.trainedBaseLanguages].sort();
  const tatoebaLow = [...tatoebaReceipt.lowVolumeBaseLanguages].sort();
  const tatoebaAbsent = [...tatoebaReceipt.absentBaseLanguages].sort();
  const tatoebaRepresented = [...tatoebaTrained, ...tatoebaLow].sort();
  const union = [...new Set([...massiveLanguages, ...tatoebaRepresented])].sort();
  const missing = target.filter(language => !union.includes(language));
  const expectedMassiveLocales = [...massive.exactLocaleTags].sort();
  const receivedMassiveLocales = [...massiveReceipt.exactLocaleTags].sort();
  const localeCounts = massiveReceipt.recordsByLocale || {};
  const baseCounts = massiveReceipt.recordsByBaseLanguage || {};
  const splitCounts = massiveReceipt.recordsBySplit || {};
  const massiveModel = massiveReceipt.neuralTraining;
  const massiveReport = report.sources?.["amazon-massive"];
  const tatoebaReport = report.sources?.["tatoeba-cc0"];

  invariant(target.length === 30 && new Set(target).size === 30, "El catálogo objetivo debe contener 30 idiomas base únicos.");
  invariant(sameArray(target, [...tatoebaTrained, ...tatoebaLow, ...tatoebaAbsent]),
    "Las categorías Tatoeba no particionan exactamente los 30 idiomas objetivo.");
  invariant(tatoebaTrained.length === 5 && tatoebaLow.length === 15 && tatoebaAbsent.length === 10,
    "Los recuentos de volumen Tatoeba no coinciden con el recibo vigente.");
  invariant(massiveLanguages.length === 28 && massiveReceipt.baseLanguageCount === 28,
    "MASSIVE no demuestra 28 idiomas base.");
  invariant(sameArray(expectedMassiveLocales, receivedMassiveLocales) && expectedMassiveLocales.length === 29,
    "Los 29 locales MASSIVE no coinciden con el registro de fuente.");
  invariant(Object.keys(localeCounts).length === 29 && expectedMassiveLocales.every(locale =>
    Number.isSafeInteger(localeCounts[locale]) && localeCounts[locale] > 0
  ), "Uno o más locales MASSIVE carecen de ejemplos reales.");
  invariant(Object.keys(baseCounts).length === 28 && massiveLanguages.every(language =>
    Number.isSafeInteger(baseCounts[language]) && baseCounts[language] > 0
  ), "Uno o más idiomas base MASSIVE carecen de ejemplos reales.");
  invariant(sum(localeCounts) === massiveReceipt.acceptedDocuments &&
    sum(baseCounts) === massiveReceipt.acceptedDocuments &&
    sum(splitCounts) === massiveReceipt.acceptedDocuments,
  "Los recuentos MASSIVE por locale, idioma base y split no cuadran.");
  invariant(massiveReceipt.acceptedDocuments === 479109 &&
    massiveReceipt.recordsBySplit.train === 333906 &&
    massiveReceipt.recordsBySplit.validation === 58957 &&
    massiveReceipt.recordsBySplit.test === 86246,
  "Los recuentos del recibo MASSIVE no coinciden con la ejecución validada.");
  invariant(massiveReceipt.unsupportedTargetBaseLanguages?.length === 2 &&
    sameArray(massiveReceipt.unsupportedTargetBaseLanguages, ["cs", "uk"]),
  "El conjunto de idiomas aún no cubiertos por MASSIVE debe ser cs y uk.");
  const slotHead = massiveModel?.slotHead;
  invariant(massiveModel && massiveModel.status === "trained-from-real-public-supervised-data" &&
    massiveModel.testSetUsedForOptimization === false && massiveModel.slotHeadTrained === true &&
    massiveModel.rawUtterancesStored === false && massiveModel.workerIdentifiersUsed === false,
  "El recibo del modelo MASSIVE no conserva las salvaguardas de entrenamiento.");
  invariant(slotHead && slotHead.task === "multi-label-slot-type-presence-classification" &&
    slotHead.slotTypeCount === 55 && slotHead.trainingExamples === massiveReceipt.recordsBySplit.train &&
    slotHead.validation?.examples === massiveReceipt.recordsBySplit.validation &&
    slotHead.test?.examples === massiveReceipt.recordsBySplit.test &&
    slotHead.testSetUsedForOptimization === false &&
    slotHead.supervisionLocalesBySplit?.train === 29 &&
    slotHead.supervisionLocalesBySplit?.validation === 29 &&
    slotHead.supervisionLocalesBySplit?.test === 29 &&
    Number.isFinite(slotHead.test?.microF1) && slotHead.test.microF1 >= 0 && slotHead.test.microF1 <= 1 &&
    Number.isFinite(slotHead.test?.macroF1) && slotHead.test.macroF1 >= 0 && slotHead.test.macroF1 <= 1,
  "La cabeza MASSIVE de presencia de slots carece de evidencia completa en train/validation/test para los 29 locales.");
  invariant(massiveReport && massiveReport.totalRecords === massiveReceipt.acceptedDocuments &&
    massiveReport.sourceArchiveSha256 === massiveReceipt.sourceArchiveSha256 &&
    massiveReport.model?.modelId === massiveModel.modelId &&
    massiveReport.model?.test?.accuracy === massiveModel.test.accuracy,
  "El informe agregado MASSIVE no coincide con el recibo registrado.");

  invariant(tatoebaReceipt.acceptedDocuments === 86954 && tatoebaReceipt.acceptedLanguageCount === 20,
    "El recuento Tatoeba vigente no coincide con su recibo.");
  invariant(tatoebaReport && tatoebaReport.acceptedDocuments === tatoebaReceipt.acceptedDocuments &&
    tatoebaReport.exportSha256 === tatoebaReceipt.exportSha256 &&
    sameArray(tatoebaReport.trainedBaseLanguages, tatoebaTrained) &&
    sameArray(tatoebaReport.lowVolumeBaseLanguages, tatoebaLow) &&
    sameArray(tatoebaReport.absentBaseLanguages, tatoebaAbsent),
  "El informe agregado Tatoeba no coincide con el recibo registrado.");

  invariant(report.union?.representedBaseLanguageCount === union.length &&
    sameArray(report.union.representedBaseLanguages, union) &&
    sameArray(report.union.missingBaseLanguages, missing),
  "La unión de idiomas del informe no coincide con los recibos de fuente.");
  invariant(missing.length === 0 && union.length === 30,
    "La unión de corpus externos no cubre los 30 idiomas base.");
  invariant(report.targetVariantCount === 97 &&
    report.interpretation?.variantCoverage97Proven === false,
  "El informe debe separar explícitamente la cobertura de 97 variantes de la presencia por idioma base.");
  invariant(report.interpretation?.narrativeTrainingCoverageProven === false,
    "No se debe presentar la cobertura de intención/identificación como entrenamiento narrativo.");

  return {
    status: "base-language-presence-validated; regional-variant-coverage-incomplete",
    targetBaseLanguageCount: target.length,
    representedBaseLanguageCount: union.length,
    missingBaseLanguages: missing,
    massiveIntentBaseLanguageCount: massiveLanguages.length,
    massiveExactLocaleCount: expectedMassiveLocales.length,
    massiveTrainingExamples: massiveReceipt.recordsBySplit.train,
    massiveValidationExamples: massiveReceipt.recordsBySplit.validation,
    massiveTestExamples: massiveReceipt.recordsBySplit.test,
    massiveTestAccuracy: massiveModel.test.accuracy,
    massiveTestMacroF1: massiveModel.test.macroF1,
    massiveSlotHeadTypeCount: slotHead.slotTypeCount,
    massiveSlotHeadTestMicroF1: slotHead.test.microF1,
    massiveSlotHeadTestMacroF1: slotHead.test.macroF1,
    massiveSlotHeadSupervisionLocalesBySplit: slotHead.supervisionLocalesBySplit,
    tatoebaRepresentedBaseLanguageCount: tatoebaRepresented.length,
    tatoebaTrainedBaseLanguages: tatoebaTrained,
    tatoebaLowVolumeBaseLanguages: tatoebaLow,
    tatoebaAbsentBaseLanguages: tatoebaAbsent,
    targetVariantCount: 97,
    variantCoverage97Proven: false,
    narrativeTrainingCoverageProven: false
  };
}

export async function auditExternalCorpusUnionCoverage({
  registryPath = DEFAULT_UNION_REGISTRY,
  reportPath = DEFAULT_UNION_REPORT
} = {}) {
  const [registryText, reportText] = await Promise.all([
    readFile(registryPath, "utf8"),
    readFile(reportPath, "utf8")
  ]);
  return summarizeExternalCorpusUnionCoverage({
    registry: JSON.parse(registryText),
    report: JSON.parse(reportText)
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  auditExternalCorpusUnionCoverage().then(result => {
    process.stdout.write(JSON.stringify(result, null, 2) + "\\n");
  }).catch(error => {
    process.stderr.write(JSON.stringify({ error: error instanceof Error ? error.message : "Error de cobertura externa desconocido." }) + "\\n");
    process.exitCode = 2;
  });
}
