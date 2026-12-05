import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (relativePath) =>
  readFile(new URL(relativePath, import.meta.url), "utf8");

test("el estado público separa cobertura técnica de aceptación lingüística", async () => {
  const [rootReadme, areaReadme, phaseStatus] = await Promise.all([
    read("../../README.md"),
    read("../README.md"),
    read("../ESTADO_FASE_1_30_IDIOMAS.md")
  ]);

  assert.match(rootReadme, /rutas de prueba para las 30 bases y las 97 etiquetas/u);
  assert.match(
    rootReadme,
    /RUNTIME-30 0\/30 bases y 0\/97 variantes; DATA-30 0\/30; COMPRENSIÓN-30 0\/30/u
  );

  assert.match(phaseStatus, /Cobertura técnica de rutas base \| 30\/30 probadas/u);
  assert.match(phaseStatus, /Cobertura técnica de etiquetas catalogadas \| 97\/97 probadas/u);
  assert.match(phaseStatus, /Aceptación lingüística integral \| 0\/30 bases; 0\/97 variantes/u);
  assert.match(phaseStatus, /zh, ja, th y vi/u);
  assert.match(phaseStatus, /[Ss]in ese léxico, el runtime conserva las secuencias no clasificadas como `other` y declara `partial`/u);

  assert.match(
    areaReadme,
    /la aceptación lingüística sigue en 0\/30 bases y 0\/97 variantes/u
  );
});

test("los documentos operativos reflejan DATA-159 y conservan bloqueados los adaptadores legacy", async () => {
  const [rootReadme, ownerInstructions, launcher, guard] = await Promise.all([
    read("../../README.md"),
    read("../../AGENTS.md"),
    read("../ADQUIRIR_30_IDIOMAS.bat"),
    read("../scripts/external-corpus-policy-block.mjs")
  ]);

  assert.match(rootReadme, /OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04/u);
  assert.match(rootReadme, /DATA-159/u);
  assert.match(ownerInstructions, /OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04/u);
  assert.match(ownerInstructions, /DATA-185/u);
  assert.match(ownerInstructions, /adaptadores heredados.*siguen bloqueados/isu);

  assert.match(launcher, /exit \/b 9/u);
  assert.doesNotMatch(launcher, /\b(?:npm|node)\s/iu);
  assert.match(guard, /EXTERNAL CORPUS OPERATION BLOCKED/u);
  assert.match(guard, /DATA-185 only authorizes its five individually reviewed PD\/CC0 sources/u);
  assert.match(guard, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(guard, /process\.exitCode = 9/u);
});

test("el índice y la bitácora señalan la fuente vigente del estado", async () => {
  const [index, progress, phaseStatus] = await Promise.all([
    read("../INDICE_OPERATIVO.md"),
    read("../ESTADO_Y_PROGRESO.md"),
    read("../ESTADO_FASE_1_30_IDIOMAS.md")
  ]);

  assert.match(index, /ÍNDICE VIGENTE — 2026-12-04/u);
  assert.match(progress, /Estado operativo vigente — 2026-12-04/u);
  assert.match(progress, /ESTADO_FASE_1_30_IDIOMAS\.md/u);
  assert.match(index, /Área 1 #47278461730/u);
  assert.match(index, /Integración transversal #47278461668/u);
  assert.match(phaseStatus, /CI en main/u);
});
