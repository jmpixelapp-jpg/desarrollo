import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (relativePath) => readFile(new URL(relativePath, import.meta.url), "utf8");

test("el estado público separa cobertura técnica de aceptación lingüística", async () => {
  const [rootReadme, areaReadme, phaseStatus] = await Promise.all([
    read("../../README.md"),
    read("../README.md"),
    read("../ESTADO_FASE_1_30_IDIOMAS.md")
  ]);
  assert.match(rootReadme, /rutas de prueba para las 30 bases y las 97 etiquetas/u);
  assert.match(rootReadme, /Evaluación lingüística RUNTIME-30:.*pendiente de medición AI-evaluated/u);
  assert.match(rootReadme, /Evaluación lingüística RUNTIME-30: pendiente de medición AI-evaluated/u);
  assert.match(phaseStatus, /Cobertura técnica de rutas base \| 30\/30 probadas/u);
  assert.match(phaseStatus, /Cobertura técnica de etiquetas catalogadas \| 97\/97 probadas/u);
  assert.match(phaseStatus, /Evaluación IA por idioma\/variante\/capa \| Pendiente de medición/u);
  assert.match(phaseStatus, /zh, ja, th y vi/u);
  assert.match(phaseStatus, /sin ese léxico.*other.*partial/iu);
  assert.match(areaReadme, /la evaluación IA funcional por idioma\/variante\/capa está pendiente de medición documentada/u);
});

test("los documentos reflejan el permiso de prueba/validación y mantienen bloqueos legacy", async () => {
  const [rootReadme, ownerInstructions, permissions, launcher, guard, registryRaw] = await Promise.all([
    read("../../README.md"),
    read("../../AGENTS.md"),
    read("../../PROJECT_PERMISSIONS.md"),
    read("../ADQUIRIR_30_IDIOMAS.bat"),
    read("../scripts/external-corpus-policy-block.mjs"),
    read("../data/external-corpus/authorized-literature-sources-v1.json")
  ]);
  const registry = JSON.parse(registryRaw);
  const policy = "OWNER-CC0-PD-TRAINING-2026-12-05";
  assert.match(rootReadme, new RegExp(policy, "u"));
  assert.match(ownerInstructions, new RegExp(policy, "u"));
  assert.match(ownerInstructions, /únicamente desde la lista cerrada/u);
  assert.match(ownerInstructions, /No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND/u);
  assert.match(ownerInstructions, /Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA/u);
  assert.match(permissions, new RegExp(policy, "u"));
  assert.match(permissions, /Adquirir los 30 textos exactos de la allowlist y utilizarlos para entrenamiento estadístico/u);
  assert.equal(registry.policyId, policy);
  assert.equal(registry.sources.length, 30);
  assert.equal(registry.trainingAllowed, true);
  assert.equal(registry.modelCreationAllowed, true);
  assert.equal(registry.derivedProfileCreationAllowed, true);
  assert.equal(registry.derivedProfileUseInRuntimeAllowed, true);
  assert.equal(registry.rawTextPersistenceAllowed, false);
  assert.equal(registry.rawTextPrintedAllowed, false);
  assert.equal(registry.rawTextUploadedAllowed, false);
  assert.equal(registry.rawTextCommittedAllowed, false);
  assert.equal(registry.productIncorporationAllowed, false);
  assert.equal(registry.runtimeValidationAllowed, true);
  assert.equal(new Set(registry.sources.map(item => item.sourceId)).size, 30);
  assert.match(launcher, /exit \/b 9/u);
  assert.doesNotMatch(launcher, /\b(?:npm|node)\s/iu);
  assert.match(guard, /EXTERNAL CORPUS OPERATION BLOCKED/u);
  assert.match(guard, /OWNER-CC0-PD-TRAINING-2026-12-05/u);
  assert.match(guard, /process\.exitCode = 9/u);
});

test("el índice y la bitácora señalan la fuente vigente del estado", async () => {
  const [index, progress, phaseStatus] = await Promise.all([
    read("../INDICE_OPERATIVO.md"),
    read("../ESTADO_Y_PROGRESO.md"),
    read("../ESTADO_FASE_1_30_IDIOMAS.md")
  ]);
  assert.match(index, /ÍNDICE VIGENTE — 2026-12-05/u);
  assert.match(progress, /Estado operativo anterior — 2026-12-05 \(supersedido por el permiso de entrenamiento\)/u);
  assert.match(progress, /ESTADO_FASE_1_30_IDIOMAS\.md/u);
  assert.match(index, /docs\/LANGUAGE_MORPHOLOGY_RUNTIME\.md/u);
  assert.match(index, /ESTADO_FASE_1_30_IDIOMAS\.md/u);
  assert.match(progress, /plantillas de raíz explícitas para morfología no concatenativa/u);
  assert.match(phaseStatus, /CI en main/u);
});
