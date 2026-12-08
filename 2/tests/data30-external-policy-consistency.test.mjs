import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  auditData30ExternalPolicyConsistency,
  DATA30_POLICY_DOCUMENTS
} from "../scripts/audit-data30-external-policy.mjs";

const rootPolicy = "# Policy\n**Ámbito:** exclusivamente RUNTIME-30 (1/).\nLa autorización no se extiende a DATA-30.\n";
const rootAgents = "Política operativa central: RUNTIME-30 solamente.\nEl permiso no habilita adquisición ni entrenamiento en DATA-30.\n";
const referenceOnly = "Los materiales externos solo pueden consultarse como referencia técnica.\nLa consulta no autoriza adquirir, descargar o entrenar.\n";
const data30OwnerPolicy = "# Política del propietario\n**Política vigente:** OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05\nEl propietario autoriza expresamente buscar, identificar, consultar, adquirir y procesar textos humanos reales.\nLa autorización se aplica al desarrollo práctico de DATA-30 y a las pruebas y validaciones posteriores.\nEntrenamiento de modelos, integración en producto, publicación o redistribución requieren que los derechos de cada capa permitan expresamente esa modalidad y que la finalidad esté registrada en el manifiesto.\n";
const agentsData30Policy = "POLÍTICA VIGENTE: propietario autoriza la búsqueda, adquisición privada y procesamiento para el desarrollo y las pruebas/validaciones de DATA-30 y COMPRENSIÓN-30.\nEl entrenamiento requiere compatibilidad explícita con los derechos y condiciones de la fuente y una finalidad documentada.\n";
const readmeData30Policy = "OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05 autoriza adquirir material humano real para desarrollo, pruebas y validación de DATA-30.\n";
const dataInstructionsWithBroadPermission = "### A. Material externo licenciado para el desarrollo real\nEl propietario autorizó buscar, adquirir, descargar, almacenar, preparar y utilizar materiales lingüísticos externos siempre que la licencia permita cada operación concreta.\n";
const data159WithBroadPermission = "# DATA-159\nEl proyecto está autorizado a utilizar materiales lingüísticos externos para desarrollo y entrenamiento o ajuste estadístico/de modelos.\n";
const data187Conflict = "La documentación contiene instrucciones incompatibles y una inconsistencia entre políticas.\n";

async function createPolicyFixture(files) {
  const root = await mkdtemp(join(tmpdir(), "data30-policy-audit-"));
  for (const [path, content] of Object.entries(files)) {
    const absolute = join(root, path);
    await mkdir(join(absolute, ".."), { recursive: true });
    await writeFile(absolute, content, "utf8");
  }
  return root;
}

test("refleja el régimen de permisos realmente vigente en main", async () => {
  const report = await auditData30ExternalPolicyConsistency();
  assert.ok(["conflict", "aligned-reference-only", "conditionally-aligned"].includes(report.status));
  assert.equal(report.acquisitionAndTrainingEnabledByThisAudit, false);
  assert.ok(report.documents.every(item => /^[a-f0-9]{64}$/u.test(item.sha256)));
  assert.equal(JSON.stringify(report).includes("buscar, adquirir, descargar"), false);

  if (report.status === "conflict") {
    assert.equal(report.rootPolicySignals.rootRestrictsData30ExternalUse, true);
    assert.equal(report.operationPolicy.externalAcquisitionForDevelopmentTestingAndValidation, "blocked-pending-root-policy-alignment");
    assert.equal(report.operationPolicy.modelTraining, "blocked-pending-root-policy-alignment");
    assert.ok(report.findings.some(item => item.code === "ROOT_SCOPE_CONFLICTS_WITH_DATA159"));
  } else if (report.status === "conditionally-aligned") {
    assert.equal(report.operationPolicy.externalAcquisitionForDevelopmentTestingAndValidation, "conditionally-authorized-per-source-private-staging");
    assert.equal(report.operationPolicy.modelTraining, "requires-explicit-rights-for-each-layer-and-recorded-purpose");
  } else {
    assert.equal(report.operationPolicy.externalAcquisitionForDevelopmentTestingAndValidation, "reference-only");
    assert.equal(report.operationPolicy.modelTraining, "blocked");
  }
});

test("reconoce una política coherente de solo referencia", async () => {
  const root = await createPolicyFixture({
    "PROJECT_PERMISSIONS.md": rootPolicy,
    "AGENTS.md": rootAgents,
    "2/INSTRUCCIONES_IA.md": referenceOnly,
    "2/README.md": referenceOnly,
    "2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md": "Documento histórico sin autorización vigente.",
    "2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md": "No hay discrepancias pendientes."
  });
  try {
    const report = await auditData30ExternalPolicyConsistency({ repositoryRoot: root });
    assert.equal(report.status, "aligned-reference-only");
    assert.equal(report.effectiveExternalUse, "reference-only-no-data30-acquisition-or-training");
    assert.equal(report.data30PolicySignals.instructionsClaimExternalAcquisition, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("reconoce el régimen DATA-30 condicionado y separa entrenamiento", async () => {
  const root = await createPolicyFixture({
    "PROJECT_PERMISSIONS.md": data30OwnerPolicy,
    "AGENTS.md": agentsData30Policy,
    "2/INSTRUCCIONES_IA.md": dataInstructionsWithBroadPermission,
    "2/README.md": readmeData30Policy,
    "2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md": data159WithBroadPermission,
    "2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md": data187Conflict
  });
  try {
    const report = await auditData30ExternalPolicyConsistency({ repositoryRoot: root });
    assert.equal(report.status, "conditionally-aligned");
    assert.equal(report.operationPolicy.externalAcquisitionForDevelopmentTestingAndValidation, "conditionally-authorized-per-source-private-staging");
    assert.equal(report.operationPolicy.modelTraining, "requires-explicit-rights-for-each-layer-and-recorded-purpose");
    assert.equal(report.operationPolicy.productPublicationAndRedistribution, "requires-separate-explicit-rights-and-purpose-review");
    assert.ok(report.findings.some(item => item.code === "MODEL_TRAINING_REQUIRES_EXPLICIT_SOURCE_RIGHTS"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("bloquea una decisión automática cuando falta un documento de política", async () => {
  const files = Object.fromEntries(DATA30_POLICY_DOCUMENTS
    .filter(path => path !== "AGENTS.md")
    .map(path => [path, path === "PROJECT_PERMISSIONS.md" ? rootPolicy : referenceOnly]));
  const root = await createPolicyFixture(files);
  try {
    const report = await auditData30ExternalPolicyConsistency({ repositoryRoot: root });
    assert.equal(report.status, "unresolved");
    assert.equal(report.effectiveExternalUse, "blocked-pending-policy-verification");
    assert.ok(report.findings.some(item => item.code === "POLICY_DOCUMENT_MISSING_OR_INVALID"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("registra seis documentos mediante SHA-256 sin copiar su contenido", async () => {
  const root = await createPolicyFixture({
    "PROJECT_PERMISSIONS.md": rootPolicy,
    "AGENTS.md": rootAgents,
    "2/INSTRUCCIONES_IA.md": referenceOnly,
    "2/README.md": referenceOnly,
    "2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md": "Sin permiso amplio activo.",
    "2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md": "No hay discrepancias."
  });
  try {
    const report = await auditData30ExternalPolicyConsistency({ repositoryRoot: root });
    assert.equal(report.documents.length, 6);
    assert.ok(report.documents.every(item => item.sha256.length === 64));
    assert.ok(report.documents.every(item => !Object.hasOwn(item, "content")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
