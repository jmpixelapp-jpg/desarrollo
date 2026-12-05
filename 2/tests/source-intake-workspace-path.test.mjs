import test from "node:test";
import assert from "node:assert/strict";
import { basename } from "node:path";

import { DEFAULT_SOURCE_INTAKE_WORKSPACE } from "../scripts/source-intake-workspace-path.mjs";
import { DEFAULT_WORKSPACE as PREPARE_DEFAULT_WORKSPACE } from "../scripts/prepare-original-source-intake.mjs";
import { DEFAULT_WORKSPACE as AUDIT_DEFAULT_WORKSPACE } from "../scripts/audit-original-source-intake.mjs";
import { DEFAULT_PRIVATE_SOURCE_INTAKE_WORKSPACE } from "../scripts/ingest-source-corpus-jsonl.mjs";
import {
  DEFAULT_WORKSPACE as COVERAGE_DEFAULT_WORKSPACE,
  parseCoverageReportArguments
} from "../scripts/report-original-source-coverage.mjs";
import { parseSourceCorpusJsonlCliArguments } from "../scripts/ingest-source-corpus-jsonl.mjs";

test("DATA-186 usa una ruta canónica compartida en preparación, auditoría, ingesta y cobertura", () => {
  const defaults = [
    PREPARE_DEFAULT_WORKSPACE,
    AUDIT_DEFAULT_WORKSPACE,
    DEFAULT_PRIVATE_SOURCE_INTAKE_WORKSPACE,
    COVERAGE_DEFAULT_WORKSPACE
  ];

  for (const workspace of defaults) {
    assert.equal(workspace, DEFAULT_SOURCE_INTAKE_WORKSPACE);
    assert.equal(basename(workspace), ".private-source-intake-v2");
  }

  const coverageArgs = parseCoverageReportArguments([
    "--project-id",
    "qa-data186-default"
  ]);
  assert.equal(coverageArgs.workspace, DEFAULT_SOURCE_INTAKE_WORKSPACE);

  const ingestionArgs = parseSourceCorpusJsonlCliArguments([
    "--manifest",
    "manifest.json",
    "--input",
    "documents.jsonl",
    "--store-private-intake"
  ]);
  assert.equal(ingestionArgs.workspacePath, DEFAULT_SOURCE_INTAKE_WORKSPACE);
});

test("el importador solo permite reemplazar la ruta canónica mediante --workspace explícito", () => {
  const custom = parseSourceCorpusJsonlCliArguments([
    "--manifest",
    "manifest.json",
    "--input",
    "documents.jsonl",
    "--store-private-intake",
    "--workspace",
    "D:/private/intake-test"
  ]);
  assert.equal(custom.workspacePath, "D:/private/intake-test");
});
