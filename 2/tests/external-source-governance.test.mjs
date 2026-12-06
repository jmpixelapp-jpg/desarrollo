import test from "node:test";
import assert from "node:assert/strict";
import { analyzeExternalSourceGovernance } from "../scripts/audit-external-source-governance.mjs";

function snapshot(overrides = {}) {
  return {
    agentsText: "Política operativa central: RUNTIME-30 solamente. Lista cerrada OWNER-CC0-PD-TRAINING-2026-12-05.",
    permissionsText: "ÁMBITO: exclusivamente RUNTIME-30. Solo se permite la lista cerrada.",
    area2InstructionsText: "Prevalece DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION como autorización vigente.",
    area2AuthorizationText: "Sí: el proyecto está autorizado a utilizar materiales lingüísticos reales externos para desarrollar DATA-30 y entrenar cuando la licencia lo permita.",
    discoveryText: "Se detectaron instrucciones incompatibles entre AGENTS.md, PROJECT_PERMISSIONS.md y DATA-159.",
    registry: {
      schemaVersion: "1.0.0",
      sources: [
        {
          datasetId: "mozilla-common-voice",
          status: "approved-text-only-bulk-directory-import",
          defaultAllowedLicenses: ["CC0-1.0"],
          requires: ["per-document license and release review"]
        }
      ]
    },
    ...overrides
  };
}

test("detects the root policy versus DATA-159 scope conflict", () => {
  const report = analyzeExternalSourceGovernance(snapshot());
  assert.equal(report.status, "blocked-policy-conflict");
  assert.equal(report.conflictEvidence.rootScopeVsArea2Authorization, true);
  assert.equal(report.rootPolicy.restrictsScopeToRuntime30, true);
  assert.equal(report.area2Policy.declaresBroadExternalDevelopmentAuthorization, true);
  assert.equal(report.safety.mayDownload, false);
  assert.equal(report.safety.mayTrain, false);
  assert.equal(report.safety.mayInvokeBlockedImporters, false);
  assert.equal(report.sourceDeclarations.length, 1);
});

test("a source registry declaration does not override root policy", () => {
  const report = analyzeExternalSourceGovernance(snapshot({
    registry: {
      schemaVersion: "1.0.0",
      sources: [
        { datasetId: "example", status: "approved", defaultAllowedLicenses: ["CC0-1.0"] }
      ]
    }
  }));
  assert.equal(report.status, "blocked-policy-conflict");
  assert.equal(report.safety.mayDownload, false);
});

test("even aligned top-level scope still requires source-specific rights review", () => {
  const report = analyzeExternalSourceGovernance(snapshot({
    agentsText: "The repository supports parallel work across DATA-30 and RUNTIME-30.",
    permissionsText: "ÁMBITO: DATA-30 and RUNTIME-30 under source-specific review.",
    discoveryText: "The policy files describe the current source-specific review process."
  }));
  assert.equal(report.status, "source-specific-rights-review-required");
  assert.equal(report.conflictEvidence.rootScopeVsArea2Authorization, false);
  assert.equal(report.safety.mayDownload, false);
  assert.equal(report.safety.mayTrain, false);
});

test("missing policy inputs are reported rather than treated as permission", () => {
  const report = analyzeExternalSourceGovernance(snapshot({ permissionsText: "" }));
  assert.equal(report.status, "incomplete-policy-input");
  assert.ok(report.missingInputs.includes("permissionsText"));
  assert.equal(report.safety.mayDownload, false);
});

test("registry declarations are summarized without exposing source text or URLs", () => {
  const report = analyzeExternalSourceGovernance(snapshot());
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("raw source text"), false);
  assert.equal(serialized.includes("https://"), false);
  assert.equal(report.sourceDeclarations[0].datasetId, "mozilla-common-voice");
  assert.equal(report.sourceDeclarations[0].requiresPerWorkOrDocumentReview, true);
});


test("explicit DATA-30 owner authorization prevents a false runtime-only scope conflict", () => {
  const report = analyzeExternalSourceGovernance(snapshot({
    agentsText: "Política de RUNTIME-30 solamente. Política independiente — DATA-30. El propietario autoriza DATA-30 a adquirir y utilizar corpus externos; DATA-30 no tiene una allowlist global cerrada.",
    permissionsText: "ÁMBITO: exclusivamente RUNTIME-30. Autorización del propietario — DATA-30. DATA-30 no tiene una allowlist global cerrada.",
    discoveryText: "La política actual separa DATA-30 de RUNTIME-30 y exige revisión por recurso."
  }));
  assert.equal(report.status, "source-specific-rights-review-required");
  assert.equal(report.rootPolicy.restrictsScopeToRuntime30, false);
  assert.equal(report.conflictEvidence.rootScopeVsArea2Authorization, false);
  assert.equal(report.safety.mayDownload, false);
  assert.equal(report.safety.mayTrain, false);
});
