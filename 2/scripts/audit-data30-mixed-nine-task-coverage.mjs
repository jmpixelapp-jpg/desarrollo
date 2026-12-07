#!/usr/bin/env node
/**
 * DATA-30 partial/full coverage audit for the nine-objective PD/CC0 dataset.
 * Reports gaps per task and split without weakening the strict launch gate.
 * Never prints corpus text.
 */
import { lstat, readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const TASKS = Object.freeze(["language-recognition","morphology","syntax","semantics","context","comprehension","generation","translation","regional-variant"]);
const SPLITS = Object.freeze(["train","dev","test"]);
const SUPERVISION = Object.freeze({
  "language-recognition":"language-label",
  morphology:"morphological-analysis",
  syntax:"syntactic-analysis",
  semantics:"semantic-relation",
  context:"discourse-context",
  comprehension:"evidence-grounded-qa",
  generation:"continuation",
  translation:"parallel-translation",
  "regional-variant":"regional-attestation"
});
const fail = message => { throw new Error(message); };

async function readRows(path, split, allowedTags, baseByTag, documentSplits) {
  let info;
  try { info = await lstat(path); }
  catch (error) { if (error?.code === "ENOENT") return []; throw error; }
  if (info.isSymbolicLink() || !info.isFile() || info.size > 512 * 1024 * 1024) fail("Dataset file inválido: " + path);
  const raw = await readFile(path, "utf8"), rows = [];
  for (const [index,line] of raw.split(/\r?\n/u).entries()) {
    if (!line.trim()) continue;
    let row; try { row = JSON.parse(line); } catch { fail("JSONL inválido en " + path + ":" + (index + 1)); }
    if (!row || typeof row !== "object" || Array.isArray(row) || !TASKS.includes(row.task)) fail("Tarea/registro inválido en " + path + ":" + (index + 1));
    if (!allowedTags.has(row.sourceLanguageTag) || !allowedTags.has(row.targetLanguageTag)) fail("Tag fuera del registro DATA-30 en " + path + ":" + (index + 1));
    if (typeof row.inputText !== "string" || !row.inputText.trim() || typeof row.targetText !== "string" || !row.targetText.trim()) fail("Texto de entrada/salida vacío en " + path + ":" + (index + 1));
    const p = row.provenance;
    if (!p || typeof p !== "object" || !["public-domain","CC0-1.0"].includes(p.rightsBasis) ||
        typeof p.sourceUrl !== "string" || !p.sourceUrl.startsWith("https://") ||
        typeof p.rightsEvidence !== "string" || !p.rightsEvidence.trim() ||
        typeof p.sourceId !== "string" || !p.sourceId.trim() ||
        typeof p.documentId !== "string" || !p.documentId.trim() ||
        typeof p.sha256 !== "string" || !/^[a-f0-9]{64}$/u.test(p.sha256) || p.split !== split) {
      fail("Procedencia/derechos/evidencia/hash/partición inválidos en " + path + ":" + (index + 1));
    }
    const supervision = row.supervision;
    const allowedStatuses = ["language-recognition","morphology","translation","regional-variant"].includes(row.task)
      ? ["verified","source-annotated"] : ["verified","source-annotated","machine-derived"];
    if (!supervision || supervision.kind !== SUPERVISION[row.task] ||
        !allowedStatuses.includes(supervision.reviewStatus) ||
        typeof supervision.definition !== "string" || !supervision.definition.trim() ||
        typeof supervision.annotationSource !== "string" || !supervision.annotationSource.trim()) {
      fail("Supervisión específica inválida en " + path + ":" + (index + 1));
    }
    const documentKey = p.sourceId + "::" + p.documentId;
    const previousSplit = documentSplits.get(documentKey);
    if (previousSplit && previousSplit !== split) fail("Fuga de documento entre particiones: " + documentKey);
    documentSplits.set(documentKey, split);
    if (row.task === "language-recognition" && row.targetText.trim() !== baseByTag.get(row.sourceLanguageTag)) {
      fail("Etiqueta de reconocimiento no coincide con el idioma base en " + path + ":" + (index + 1));
    }
    if (row.task === "regional-variant" && row.targetText.trim() !== row.sourceLanguageTag) {
      fail("Etiqueta regional no coincide con el tag exacto en " + path + ":" + (index + 1));
    }
    rows.push(row);
  }
  return rows;
}

async function main() {
  const directory = process.argv[2];
  if (!directory || process.argv.includes("--help")) {
    process.stdout.write("Uso: node scripts/audit-data30-mixed-nine-task-coverage.mjs <directorio-dataset>\n");
    if (!directory) process.exitCode = 2;
    return;
  }
  const root = resolve(directory), catalog = await loadArea2SourceCorpusTargetCatalog();
  const allTags = new Set(catalog.targets.map(item => item.languageTag));
  const baseByTag = new Map(catalog.targets.map(item => [item.languageTag,item.baseLanguage]));
  const documentSplits = new Map();
  const bases = [...catalog.packages.keys()].sort();
  const requiredRegionalTags = catalog.targets.filter(item => item.languageTag !== item.baseLanguage).map(item => item.languageTag).sort();
  const report = { schemaVersion:"1.0.0", status:"PARTIAL_COVERAGE", baseLanguageTarget:catalog.baseLanguageCount, regionalVariantTarget:catalog.targetVariantCount, splits:{}, rawTextIncluded:false };
  let allBaseTasksComplete = true, regionalComplete = true;
  for (const split of SPLITS) {
    const rows = await readRows(join(root,split+".jsonl"),split,allTags,baseByTag,documentSplits);
    const byTask = {};
    for (const task of TASKS) {
      const taskRows = rows.filter(row => row.task === task);
      const sourceBases = new Set(taskRows.map(row => baseByTag.get(row.sourceLanguageTag)));
      const targetBases = new Set(taskRows.map(row => baseByTag.get(row.targetLanguageTag)));
      const sourceExact = new Set(taskRows.map(row => row.sourceLanguageTag));
      const targetExact = new Set(taskRows.map(row => row.targetLanguageTag));
      const missingSource = bases.filter(tag => !sourceBases.has(tag));
      const missingTarget = bases.filter(tag => !targetBases.has(tag));
      const missingRegionalSource = task === "regional-variant" ? requiredRegionalTags.filter(tag => !sourceExact.has(tag)) : [];
      const missingRegionalTarget = task === "regional-variant" ? requiredRegionalTags.filter(tag => !targetExact.has(tag)) : [];
      byTask[task] = {records:taskRows.length,sourceBaseLanguages:sourceBases.size,targetBaseLanguages:targetBases.size,missingSourceBaseLanguages:missingSource,missingTargetBaseLanguages:missingTarget,sourceExactTags:sourceExact.size,targetExactTags:targetExact.size,...(task === "regional-variant" ? {missingSourceRegionalTags:missingRegionalSource,missingTargetRegionalTags:missingRegionalTarget} : {})};
      if (split === "train" && (missingSource.length || missingTarget.length)) allBaseTasksComplete = false;
      if (split === "train" && task === "regional-variant" && (missingRegionalSource.length || missingRegionalTarget.length)) regionalComplete = false;
    }
    report.splits[split] = {recordCount:rows.length,tasks:byTask};
  }
  report.status = allBaseTasksComplete && regionalComplete ? "COMPLETE_TRAIN_COVERAGE_30_BASE_97_VARIANTS" : "PARTIAL_COVERAGE";
  report.completionCriteria = {allNineTasksCover30BaseLanguagesInTrain:allBaseTasksComplete,regionalVariantTaskCoversAll67RegionalTagsInTrain:regionalComplete};
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
}
main().catch(error => { process.stderr.write("DATA-30 COVERAGE AUDIT FAILED: "+(error?.message ?? String(error))+"\n"); process.exitCode=1; });
