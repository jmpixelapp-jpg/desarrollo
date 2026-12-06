#!/usr/bin/env node
/**
 * DATA-188 — read-only governance preflight for third-party linguistic sources.
 *
 * This tool does not access the network, download corpus text, train models,
 * modify registries, or enable existing importers. It reports whether the
 * repository's root policy and DATA-30's recorded owner authorization agree.
 * Even an aligned result still requires source/work/edition/license review.
 */
import { lstat, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MAX_POLICY_BYTES = 1024 * 1024;
const INPUTS = Object.freeze({
  agents: resolve(HERE, "../../AGENTS.md"),
  permissions: resolve(HERE, "../../PROJECT_PERMISSIONS.md"),
  area2Instructions: resolve(HERE, "../INSTRUCCIONES_IA.md"),
  area2Authorization: resolve(HERE, "../docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md"),
  sourceRegistry: resolve(HERE, "../data/external-training-sources/registry.json"),
  discovery: resolve(HERE, "../docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md")
});

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readUtf8(bytes, name) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(name + " is not valid UTF-8.");
  }
}

async function readPolicyFile(file, name) {
  const info = await lstat(file);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_POLICY_BYTES) {
    throw new Error(name + " must be a non-empty regular file no larger than 1 MiB.");
  }
  return readUtf8(await readFile(file), name);
}

function sourceDeclarations(registry) {
  if (!isPlainRecord(registry) || !Array.isArray(registry.sources)) return [];
  return registry.sources.map(source => ({
    datasetId: typeof source?.datasetId === "string" ? source.datasetId : "unknown",
    declaredStatus: typeof source?.status === "string" ? source.status : "not-declared",
    defaultAllowedLicenseCount: Array.isArray(source?.defaultAllowedLicenses)
      ? source.defaultAllowedLicenses.length
      : 0,
    requiresPerWorkOrDocumentReview: Array.isArray(source?.requires)
      ? source.requires.some(item => /per-work|per-document|jurisdiction|rights review/i.test(String(item)))
      : Array.isArray(source?.restrictions) &&
        source.restrictions.some(item => /per-work|per-document|jurisdiction|rights review/i.test(String(item)))
  }));
}

export function analyzeExternalSourceGovernance(snapshot) {
  const missing = [];
  const requiredTextFields = [
    "agentsText",
    "permissionsText",
    "area2InstructionsText",
    "area2AuthorizationText",
    "discoveryText"
  ];
  for (const field of requiredTextFields) {
    if (typeof snapshot?.[field] !== "string" || snapshot[field].trim() === "") missing.push(field);
  }
  if (!isPlainRecord(snapshot?.registry) ||
      !Array.isArray(snapshot.registry.sources)) missing.push("registry");

  const agentsText = typeof snapshot?.agentsText === "string" ? snapshot.agentsText : "";
  const permissionsText = typeof snapshot?.permissionsText === "string" ? snapshot.permissionsText : "";
  const area2InstructionsText = typeof snapshot?.area2InstructionsText === "string" ? snapshot.area2InstructionsText : "";
  const area2AuthorizationText = typeof snapshot?.area2AuthorizationText === "string" ? snapshot.area2AuthorizationText : "";
  const discoveryText = typeof snapshot?.discoveryText === "string" ? snapshot.discoveryText : "";

  const rootDeclaresData30Scope = (
    /(?:Autorización del propietario|Política independiente)[^\n]{0,40}DATA-30/iu.test(agentsText + "\n" + permissionsText) &&
    /DATA-30 no tiene una allowlist global cerrada|DATA-30.{0,100}(?:autorizado|autoriza).{0,100}corpus externos/iu.test(agentsText + "\n" + permissionsText)
  );
  const rootScopeRestrictsRuntime = !rootDeclaresData30Scope && (
    /RUNTIME-30\s+solamente/iu.test(agentsText) ||
    /ÁMBITO:\s*exclusivamente\s+RUNTIME-30/iu.test(permissionsText) ||
    /scope:\s*exclusively\s+RUNTIME-30/iu.test(permissionsText)
  );
  const rootDeclaresClosedAllowlist = (
    /lista cerrada/iu.test(agentsText + "\n" + permissionsText) &&
    /OWNER-CC0-PD-TRAINING-2026-12-05/iu.test(agentsText + "\n" + permissionsText)
  );
  const area2ClaimsBroadExternalAuthorization = (
    /autorizado a utilizar materiales lingüísticos reales externos/iu.test(area2AuthorizationText) &&
    /DATA-30/iu.test(area2AuthorizationText)
  );
  const area2InstructionsAdoptData159 = (
    /DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION/iu.test(area2InstructionsText) &&
    /prevalecen|vigente|autorizaci[oó]n/iu.test(area2InstructionsText)
  );
  const discoveryRecordsConflict = (
    /instrucciones incompatibles/iu.test(discoveryText) &&
    /AGENTS\.md/iu.test(discoveryText) &&
    /PROJECT_PERMISSIONS\.md/iu.test(discoveryText) &&
    /DATA-159/iu.test(discoveryText)
  );

  const policyConflict = rootScopeRestrictsRuntime && area2ClaimsBroadExternalAuthorization;
  let status = "manual-owner-scope-review-required";
  if (missing.length > 0) {
    status = "incomplete-policy-input";
  } else if (policyConflict) {
    status = "blocked-policy-conflict";
  } else if (area2ClaimsBroadExternalAuthorization && !rootScopeRestrictsRuntime) {
    status = "source-specific-rights-review-required";
  }

  const reasons = [];
  if (rootScopeRestrictsRuntime) {
    reasons.push("La política raíz restringe su ámbito a RUNTIME-30.");
  }
  if (rootDeclaresClosedAllowlist) {
    reasons.push("RUNTIME-30 conserva su allowlist cerrada; esa lista no se hereda a DATA-30.");
  }
  if (area2ClaimsBroadExternalAuthorization) {
    reasons.push("DATA-159 declara autorización amplia para materiales externos destinados al desarrollo de DATA-30.");
  }
  if (area2InstructionsAdoptData159) {
    reasons.push("Las instrucciones de Área 2 adoptan DATA-159 como autorización vigente.");
  }
  if (discoveryRecordsConflict) {
    reasons.push("DATA-187 registra expresamente la incompatibilidad entre la política raíz y DATA-159.");
  }
  if (missing.length > 0) {
    reasons.push("Faltan entradas normativas o el registro de fuentes no tiene el formato esperado.");
  }

  return {
    schemaVersion: "1.0.0",
    auditId: "DATA-188-EXTERNAL-SOURCE-GOVERNANCE",
    status,
    rootPolicy: {
      restrictsScopeToRuntime30: rootScopeRestrictsRuntime,
      declaresClosedAllowlist: rootDeclaresClosedAllowlist
    },
    area2Policy: {
      declaresBroadExternalDevelopmentAuthorization: area2ClaimsBroadExternalAuthorization,
      instructionsAdoptData159: area2InstructionsAdoptData159
    },
    conflictEvidence: {
      rootScopeVsArea2Authorization: policyConflict,
      previouslyDocumentedByData187: discoveryRecordsConflict
    },
    sourceDeclarations: sourceDeclarations(snapshot?.registry),
    missingInputs: missing,
    reasons,
    safety: {
      mayDownload: false,
      mayTrain: false,
      mayInvokeBlockedImporters: false,
      sourceTextRead: false,
      networkAccessed: false,
      note: "Esta auditoría es de solo lectura. Un resultado sin conflicto no concede derechos ni sustituye la revisión por obra, edición, transcripción, jurisdicción, licencia y términos de acceso."
    },
    nextSteps: policyConflict
      ? [
          "Alinear AGENTS.md y PROJECT_PERMISSIONS.md con una decisión expresa de alcance para DATA-30.",
          "Alinear los guards y workflows de importación con esa política raíz, sin eliminar verificaciones específicas por fuente.",
          "Revalidar cada recurso y operación con su manifiesto de obra/documento antes de descargar o entrenar."
        ]
      : missing.length > 0
        ? [
            "Restaurar las entradas normativas y el registro de fuentes que faltan.",
            "Repetir esta auditoría antes de cualquier operación de importación externa."
          ]
        : [
            "Revisar derechos y condiciones de cada obra, edición, transcripción, anotación y compilación.",
            "Comprobar idioma y variante exactos; no inferir tags regionales.",
            "Mantener corpus externo separado de escritos propios, autoría humana y datos gold."
          ]
  };
}

async function main() {
  const values = {};
  const errors = [];
  for (const [key, file] of Object.entries(INPUTS)) {
    try {
      values[key] = await readPolicyFile(file, key);
    } catch (error) {
      errors.push(key + ": " + (error instanceof Error ? error.message : String(error)));
    }
  }

  let registry = null;
  if (typeof values.sourceRegistry === "string") {
    try {
      registry = JSON.parse(values.sourceRegistry);
    } catch {
      errors.push("sourceRegistry: invalid JSON.");
    }
  }

  const report = analyzeExternalSourceGovernance({
    agentsText: values.agents,
    permissionsText: values.permissions,
    area2InstructionsText: values.area2Instructions,
    area2AuthorizationText: values.area2Authorization,
    discoveryText: values.discovery,
    registry
  });
  report.inputErrors = errors;
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (report.status === "blocked-policy-conflict" || report.status === "incomplete-policy-input") {
    process.exitCode = 2;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
