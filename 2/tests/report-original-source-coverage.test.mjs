import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { auditOriginalSourceIntake, DEFAULT_WORKSPACE as DEFAULT_INTAKE_WORKSPACE } from "../scripts/audit-original-source-intake.mjs";
import { prepareOriginalSourceIntake } from "../scripts/prepare-original-source-intake.mjs";
import {
  buildOriginalSourceCoverageReport,
  DEFAULT_WORKSPACE as DEFAULT_COVERAGE_WORKSPACE,
  main,
  parseCoverageReportArguments,
  renderOriginalSourceCoverageMarkdown,
  renderOriginalSourceCoverageTsv
} from "../scripts/report-original-source-coverage.mjs";

test("DATA-51 produce una cola verificable de 30 idiomas, 97 variantes y 194 familias sin corpus", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-data51-coverage-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const workspace = join(directory, "private-intake");
  const prepared = await prepareOriginalSourceIntake({ workspace });
  assert.equal(prepared.baseLanguageCount, 30);
  assert.equal(prepared.targetVariantCount, 97);
  assert.equal(prepared.slotCount, 194);

  const audit = await auditOriginalSourceIntake({
    projectId: "qa-data51-empty-workspace",
    workspace
  });
  const report = buildOriginalSourceCoverageReport(audit);

  assert.equal(report.baseLanguageCount, 30);
  assert.equal(report.targetVariantCount, 97);
  assert.equal(report.expectedSlotCount, 194);
  assert.equal(report.receivedSlotCount, 0);
  assert.equal(report.notReceivedSlotCount, 194);
  assert.equal(report.documentCount, 0);
  assert.equal(report.variantsWithNoDocuments, 97);
  assert.equal(report.variantsWithAnyDocuments, 0);
  assert.equal(report.structurallyCompleteSlotCount, 0);
  assert.equal(report.gData30, "0/30");
  assert.equal(report.gExtract30, "0/30");
  assert.equal(report.gateEffect, "none");
  assert.equal(report.interpretation, "BLOCKED");
  assert.equal(report.languages.length, 30);
  assert.equal(report.slots.length, 194);
  assert.ok(report.languages.every(language => language.variants.length === language.targetVariantCount));
  assert.ok(report.languages.every(language => language.variants.every(variant =>
    variant.families.length === 2 &&
    variant.families[0].status === "not-received" &&
    variant.families[1].status === "not-received"
  )));
  assert.ok(report.slots.every(slot => slot.documentCount === 0 && slot.meetsStructuralMinimum === false));
  assert.ok(report.slots.every(slot => slot.nextAction.includes("documentos originales")));
  assert.equal(JSON.stringify(report).includes("resourceSha256"), false);
  assert.equal(JSON.stringify(report).includes("documentId"), false);
  assert.equal(JSON.stringify(report).includes(".private-source-intake"), false);

  const markdown = renderOriginalSourceCoverageMarkdown(report);
  const tsv = renderOriginalSourceCoverageTsv(report);
  assert.match(markdown, /97\/97/);
  assert.match(markdown, /194/);
  assert.match(markdown, /G-DATA-30 0\/30/);
  assert.match(markdown, /es \| es \| literary-corpus/);
  assert.equal(tsv.trimEnd().split("\n").length, 195);
  assert.match(tsv, /^baseLanguage\tlanguageTag\tfamily\tstatus/m);
});

test("DATA-51 distingue recepción, revisión pendiente y espacios aún vacíos por variante", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-data51-states-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const workspace = join(directory, "private-intake");
  await prepareOriginalSourceIntake({ workspace });
  const audit = await auditOriginalSourceIntake({
    projectId: "qa-data51-state-projection",
    workspace
  });

  const slots = audit.slots.map(slot => ({ ...slot, missingRequirements: [...slot.missingRequirements] }));
  const received = slots.find(slot => slot.languageTag === "en" && slot.family === "literary-corpus");
  received.status = "pending-human-review";
  received.documentCount = 3;
  received.meetsStructuralMinimum = true;
  received.missingRequirements = [];
  const report = buildOriginalSourceCoverageReport({ ...audit, slots });
  const english = report.languages.find(item => item.language === "en");
  const englishBase = english.variants.find(item => item.languageTag === "en");

  assert.equal(report.receivedSlotCount, 1);
  assert.equal(report.notReceivedSlotCount, 193);
  assert.equal(report.pendingHumanReviewSlotCount, 1);
  assert.equal(report.documentCount, 3);
  assert.equal(englishBase.status, "partial");
  assert.equal(englishBase.receivedFamilyCount, 1);
  assert.equal(englishBase.structurallyCompleteFamilyCount, 1);
  assert.equal(englishBase.families[0].nextAction.includes("revisión humana competente"), true);
  assert.equal(englishBase.families[1].status, "not-received");
  assert.equal(englishBase.families[1].nextAction.includes("documentos originales"), true);
});

test("DATA-189 propaga diagnósticos estables a JSON, Markdown y TSV sin exponer contenido fuente", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-data189-diagnostics-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const workspace = join(directory, "private-intake");
  await prepareOriginalSourceIntake({ workspace });
  const audit = await auditOriginalSourceIntake({
    projectId: "qa-data189-diagnostics",
    workspace
  });

  const blockedMessage = "resource.json declara un recurso, pero documents.jsonl está vacío.";
  const slots = audit.slots.map(slot => ({
    ...slot,
    missingRequirements: [...slot.missingRequirements]
  }));
  const blocked = slots.find(slot =>
    slot.languageTag === "es" && slot.family === "literary-corpus"
  );
  blocked.status = "blocked";
  blocked.diagnosticCode = "receipt-resource-with-empty-payload";
  blocked.recommendedAction = "manual-review-preserve-files";
  blocked.error = blockedMessage;
  blocked.missingRequirements = [blockedMessage];

  const report = buildOriginalSourceCoverageReport({ ...audit, slots });
  const projected = report.slots.find(slot =>
    slot.languageTag === "es" && slot.family === "literary-corpus"
  );

  assert.equal(projected.diagnosticCode, "receipt-resource-with-empty-payload");
  assert.equal(projected.recommendedAction, "manual-review-preserve-files");
  assert.match(projected.nextAction, /Preservar todos los archivos/u);
  assert.match(projected.nextAction, /no reintentar, truncar ni sobrescribir/u);

  const markdown = renderOriginalSourceCoverageMarkdown(report);
  const tsv = renderOriginalSourceCoverageTsv(report);
  assert.match(markdown, /Diagnóstico \| Acción recomendada/u);
  assert.match(markdown, /receipt-resource-with-empty-payload \| manual-review-preserve-files/u);
  assert.match(tsv, /^baseLanguage\tlanguageTag\tfamily\tstatus\tdiagnosticCode\trecommendedAction/m);
  assert.match(tsv, /receipt-resource-with-empty-payload\tmanual-review-preserve-files/u);
  assert.equal(JSON.stringify(report).includes(blockedMessage), true);
  assert.equal(JSON.stringify(report).includes("private-intake"), false);
  assert.equal(JSON.stringify(report).includes("documentsPath"), false);
  assert.equal(JSON.stringify(report).includes("resourceSha256"), false);
});

test("el reporte rechaza cobertura incompleta y slots duplicados", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-data51-invalid-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const workspace = join(directory, "private-intake");
  await prepareOriginalSourceIntake({ workspace });
  const audit = await auditOriginalSourceIntake({
    projectId: "qa-data51-invalid-audit",
    workspace
  });

  assert.throws(() => buildOriginalSourceCoverageReport({
    ...audit,
    slots: audit.slots.slice(1)
  }), /cobertura canónica/);
  assert.throws(() => buildOriginalSourceCoverageReport({
    ...audit,
    slots: [...audit.slots.slice(0, -1), audit.slots[0]]
  }), /duplicado/);
});

test("el CLI valida formatos, crea el informe una sola vez y conserva privacidad de salida", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-data51-cli-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const workspace = join(directory, "private-intake");
  await prepareOriginalSourceIntake({ workspace });
  const outputPath = join(directory, "coverage.tsv");
  const stdout = [];
  const io = { stdout: { write(value) { stdout.push(value); } } };

  assert.equal(parseCoverageReportArguments(["--help"]).help, true);
  assert.throws(() => parseCoverageReportArguments([
    "--project-id", "qa", "--format", "html"
  ]), /markdown, json o tsv/);
  assert.throws(() => parseCoverageReportArguments([
    "--project-id", "qa", "--format", "json", "--format", "tsv"
  ]), /repetido/);
  assert.throws(() => parseCoverageReportArguments(["--format", "json"]), /--project-id es obligatorio/);

  const exitCode = await main([
    "--project-id", "qa-data51-cli",
    "--workspace", workspace,
    "--format", "tsv",
    "--output", outputPath
  ], io);
  assert.equal(exitCode, 3);
  assert.equal(stdout.length, 1);
  const output = await readFile(outputPath, "utf8");
  assert.equal(output.trimEnd().split("\n").length, 195);
  assert.equal(output.includes("resourceSha256"), false);
  await assert.rejects(main([
    "--project-id", "qa-data51-cli",
    "--workspace", workspace,
    "--format", "tsv",
    "--output", outputPath
  ], io), error => error?.code === "EEXIST");
});


test("DATA-185 comparte el workspace privado v2 del auditor y no vuelve al staging heredado", () => {
  assert.equal(DEFAULT_COVERAGE_WORKSPACE, DEFAULT_INTAKE_WORKSPACE);
  assert.equal(basename(DEFAULT_COVERAGE_WORKSPACE), ".private-source-intake-v2");
  assert.equal(
    parseCoverageReportArguments(["--project-id", "qa-data185-default"]).workspace,
    DEFAULT_INTAKE_WORKSPACE
  );
});
