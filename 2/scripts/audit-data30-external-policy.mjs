#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REPOSITORY_ROOT = resolve(SCRIPT_DIR, "../..");
const MAX_POLICY_FILE_BYTES = 2 * 1024 * 1024;

export const DATA30_POLICY_DOCUMENTS = Object.freeze([
  "PROJECT_PERMISSIONS.md",
  "AGENTS.md",
  "2/INSTRUCCIONES_IA.md",
  "2/README.md",
  "2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md",
  "2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md"
]);

function isInside(root, candidate) {
  const relativePath = relative(root, candidate);
  return relativePath === "" ||
    (relativePath !== ".." && !relativePath.startsWith(".." + sep) && !isAbsolute(relativePath));
}

async function readPolicyDocument(root, relativePath) {
  const absolutePath = resolve(root, relativePath);
  if (!isInside(root, absolutePath)) {
    return { path: relativePath, status: "unsafe-path" };
  }

  try {
    const stat = await lstat(absolutePath);
    if (stat.isSymbolicLink() || !stat.isFile() ||
        stat.size <= 0 || stat.size > MAX_POLICY_FILE_BYTES) {
      return { path: relativePath, status: "invalid-file" };
    }

    const bytes = await readFile(absolutePath);
    let content;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return { path: relativePath, status: "invalid-utf8" };
    }

    return Object.freeze({
      path: relativePath,
      status: "read",
      sha256: createHash("sha256").update(bytes).digest("hex"),
      content
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return { path: relativePath, status: "missing" };
    }
    throw error;
  }
}

function includesRuntimeOnlyScope(text) {
  const value = text.toLocaleLowerCase("es");
  return (
    /ámbito[^\\n]{0,160}exclusivamente[^\\n]{0,80}runtime-30/u.test(value) ||
    /runtime-30 solamente/u.test(value) ||
    /política operativa central[^\\n]{0,120}runtime-30/u.test(value)
  );
}

function declaresData30ExternalAcquisition(text) {
  const value = text.toLocaleLowerCase("es");
  const explicitPermission =
    /autorizad[oa][\\s\\S]{0,220}(?:buscar,\\s*adquirir,\\s*descargar|adquirir,\\s*descargar,\\s*almacenar)/u.test(value) ||
    /pueden\\s+(?:buscar|consultar)[\\s\\S]{0,180}adquirir[\\s\\S]{0,100}descargar/u.test(value);
  const scopeSignal = /data-30[\\s\\S]{0,240}(?:desarrollo|entrenamiento|adquisición)/u.test(value) ||
    /carpeta 2[\\s\\S]{0,240}(?:desarrollo|entrenamiento|adquisición)/u.test(value);
  return explicitPermission && scopeSignal;
}

function declaresReferenceOnly(text) {
  const value = text.toLocaleLowerCase("es");
  return (
    /solo como referencia técnica/u.test(value) ||
    /exclusivamente como referencias/u.test(value) ||
    /consulta[^\\n]{0,100}no autoriza[^\\n]{0,100}(?:adquirir|descargar|entrenamiento)/u.test(value)
  );
}

function declaresOwnerData159(text) {
  const value = text.toLocaleLowerCase("es");
  return value.includes("data-159") &&
    /autorizad[oa][\\s\\S]{0,260}(?:materiales lingüísticos externos|materiales externos|textos y corpus)/u.test(value) &&
    /desarrollo[\\s\\S]{0,160}entrenamiento/u.test(value);
}

function summarizeDocument(documents, path) {
  const document = documents.find(item => item.path === path);
  if (!document || document.status !== "read") {
    return Object.freeze({ path, status: document?.status ?? "missing" });
  }
  return Object.freeze({ path, status: "read", sha256: document.sha256 });
}

/**
 * Compares the repository's root policy with DATA-30's area instructions.
 *
 * This is a documentation-consistency audit, not a legal opinion or a license
 * verifier. It never downloads or processes corpus content and never grants
 * permission. The root policy remains controlling when Area 2 says it does.
 */
export async function auditData30ExternalPolicyConsistency({
  repositoryRoot = DEFAULT_REPOSITORY_ROOT
} = {}) {
  const root = resolve(repositoryRoot);
  const documents = await Promise.all(
    DATA30_POLICY_DOCUMENTS.map(path => readPolicyDocument(root, path))
  );
  const missingOrInvalid = documents.filter(document => document.status !== "read");
  const byPath = new Map(documents.map(document => [document.path, document]));

  const projectPermissions = byPath.get("PROJECT_PERMISSIONS.md");
  const agents = byPath.get("AGENTS.md");
  const instructions = byPath.get("2/INSTRUCCIONES_IA.md");
  const readme = byPath.get("2/README.md");
  const data159 = byPath.get("2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md");
  const data187 = byPath.get("2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md");

  const rootProjectScopeIsRuntimeOnly =
    projectPermissions?.status === "read" && includesRuntimeOnlyScope(projectPermissions.content);
  const rootAgentScopeIsRuntimeOnly =
    agents?.status === "read" && includesRuntimeOnlyScope(agents.content);
  const rootRestrictsData30ExternalUse =
    rootProjectScopeIsRuntimeOnly && rootAgentScopeIsRuntimeOnly;

  const instructionsClaimExternalAcquisition =
    instructions?.status === "read" && declaresData30ExternalAcquisition(instructions.content);
  const data159ClaimsOwnerAuthorization =
    data159?.status === "read" && declaresOwnerData159(data159.content);
  const readmeDeclaresReferenceOnly =
    readme?.status === "read" && declaresReferenceOnly(readme.content);
  const data187RecordsConflict =
    data187?.status === "read" &&
    /instrucciones incompatibles|inconsistencia|contradictorias/u.test(data187.content.toLocaleLowerCase("es"));

  let status = "unresolved";
  let effectiveExternalUse = "blocked-pending-policy-verification";
  const findings = [];

  if (missingOrInvalid.length > 0) {
    findings.push({
      code: "POLICY_DOCUMENT_MISSING_OR_INVALID",
      severity: "error",
      summary: "Falta uno o más documentos de política válidos; no se puede establecer una regla efectiva."
    });
  } else if (rootRestrictsData30ExternalUse &&
      (instructionsClaimExternalAcquisition || data159ClaimsOwnerAuthorization)) {
    status = "conflict";
    effectiveExternalUse = "reference-only-no-data30-acquisition-or-training";
    findings.push({
      code: "ROOT_SCOPE_CONFLICTS_WITH_DATA159",
      severity: "error",
      summary: "La política raíz limita el permiso externo a RUNTIME-30, mientras las instrucciones de DATA-30 y/o DATA-159 describen adquisición o entrenamiento externo para el área 2."
    });
    findings.push({
      code: "ROOT_POLICY_TAKES_PRECEDENCE",
      severity: "warning",
      summary: "Las instrucciones de DATA-30 remiten a PROJECT_PERMISSIONS.md y AGENTS.md como autoridad; hasta resolver la discrepancia, no ejecutar adquisición ni entrenamiento externo en 2/."
    });
  } else if (rootRestrictsData30ExternalUse && readmeDeclaresReferenceOnly) {
    status = "aligned-reference-only";
    effectiveExternalUse = "reference-only-no-data30-acquisition-or-training";
    findings.push({
      code: "REFERENCE_ONLY_POLICY_ALIGNED",
      severity: "info",
      summary: "La política raíz y la documentación operativa de DATA-30 coinciden en permitir solo consulta de referencia."
    });
  } else {
    findings.push({
      code: "DATA30_PERMISSION_NOT_EXPLICITLY_RESOLVED",
      severity: "error",
      summary: "No se encontró una autorización raíz inequívoca y coherente para adquirir o entrenar con fuentes externas en DATA-30."
    });
  }

  if (readmeDeclaresReferenceOnly && instructionsClaimExternalAcquisition) {
    findings.push({
      code: "README_INSTRUCTIONS_DISAGREE",
      severity: "warning",
      summary: "README de 2/ e INSTRUCCIONES_IA.md expresan alcances distintos para materiales externos."
    });
  }
  if (data187RecordsConflict) {
    findings.push({
      code: "DATA187_PREVIOUSLY_RECORDED_CONFLICT",
      severity: "info",
      summary: "DATA-187 ya registra una discrepancia entre los documentos raíz y las instrucciones del área."
    });
  }

  return Object.freeze({
    schemaVersion: "1.0.0",
    auditId: "DATA30-EXTERNAL-POLICY-CONSISTENCY",
    status,
    effectiveExternalUse,
    acquisitionAndTrainingEnabledByThisAudit: false,
    rootPolicySignals: Object.freeze({
      projectPermissionsRuntimeOnly: rootProjectScopeIsRuntimeOnly,
      agentsRuntimeOnly: rootAgentScopeIsRuntimeOnly,
      rootRestrictsData30ExternalUse
    }),
    data30PolicySignals: Object.freeze({
      instructionsClaimExternalAcquisition,
      data159ClaimsOwnerAuthorization,
      readmeDeclaresReferenceOnly,
      data187RecordsConflict
    }),
    documents: Object.freeze(
      DATA30_POLICY_DOCUMENTS.map(path => summarizeDocument(documents, path))
    ),
    findings: Object.freeze(findings.map(item => Object.freeze(item))),
    requiredResolution: Object.freeze([
      "Alinear PROJECT_PERMISSIONS.md y AGENTS.md con la decisión vigente del propietario para DATA-30.",
      "Alinear 2/INSTRUCCIONES_IA.md y 2/README.md con esa misma decisión.",
      "Mantener la revisión de licencia, titularidad, edición, transcripción, jurisdicción y uso previsto por fuente.",
      "Solo después de la alineación, revisar cada guard y workflow antes de habilitar adquisiciones o entrenamiento externos."
    ])
  });
}

export async function main() {
  const report = await auditData30ExternalPolicyConsistency();
  process.stdout.write(JSON.stringify(report, null, 2) + "\\n");
  if (report.status === "conflict" || report.status === "unresolved") {
    process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\\n");
    process.exitCode = 1;
  });
}
