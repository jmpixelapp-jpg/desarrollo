import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("external corpus operations are hard-gated in package scripts", async () => {
  const area1 = JSON.parse(await read("../package.json"));
  const area2 = JSON.parse(await read("../../2/package.json"));
  const blocked1 = [
    "acquire:cldr-reference", "acquire:tatoeba", "import:common-voice",
    "prepare:external-training-manifest", "read:external-training-manifest",
    "prepare:external-training-data", "train:character-ngram-profiles",
    "prepare:and-train:external-profiles", "import:common-voice-batch",
    "prepare:ud-word-segmentation-profiles", "import:common-voice-archive",
    "audit:tatoeba", "audit:external-corpus-quality", "audit:common-voice",
    "audit:runtime-external-corpus", "template:common-voice-manifest",
    "verify:tatoeba-intake", "verify:tatoeba-regression", "verify:common-voice-import",
    "verify:external-training-manifest", "verify:external-training-reader",
    "verify:ud-word-segmentation-profiles", "verify:common-voice-archive",
    "verify:common-voice-archive-and-import", "verify:common-voice-archive-batch",
    "verify:common-voice-mdc-download",
    "acquire:test-corpus:cc0", "train:authorized-external-corpus",
    "import:common-voice-archives", "download:import:common-voice"
  ];
  for (const name of blocked1) {
    assert.match(area1.scripts[name], /external-corpus-policy-block\.mjs/u, name);
  }
  for (const name of [
    "prepare:external-training-corpus", "train:external-language-profiles",
    "download:tatoeba-cc0-training", "prepare:common-voice-30",
    "prepare:wikisource-training-corpus", "audit:external-training-coverage",
    "audit:cross-source-owned-overlap"
  ]) {
    assert.match(area2.scripts[name], /external-corpus-policy-block\.mjs/u, name);
  }
});

test("Area 2 project test runner excludes legacy third-party corpus ingestion/audit suites", async () => {
  const area2 = JSON.parse(await read("../../2/package.json"));
  const runner = await read("../../2/scripts/run-project-tests.mjs");
  assert.match(area2.scripts.test, /scripts\/run-project-tests\.mjs/u);
  assert.match(runner, /RETIRED_EXTERNAL_CORPUS_TEST_FILES/u);
  assert.match(runner, /!retiredFiles\.has\(basename\(entry\.name\)\)/u);
  for (const legacySuite of [
    "audit-cross-source-owned-overlap",
    "audit-wikisource-records",
    "data136-common-voice-locale-intake",
    "external-training-corpus",
    "external-training-coverage-audit",
    "external-training-release-discovery",
    "wikisource-training-corpus"
  ]) {
    assert.ok(
      runner.includes(legacySuite + ".test.mjs"),
      "la suite heredada debe permanecer fuera del test global: " + legacySuite
    );
  }
});

test("legacy acquisition and training workflows cannot run", async () => {
  const training = await read("../../.github/workflows/area-1-authorized-corpus-training.yml");
  const cc0 = await read("../../.github/workflows/area-1-cc0-test-corpus.yml");
  const area2 = await read("../../.github/workflows/area2-external-corpus-intake.yml");
  assert.match(training, /train-linguistic-profiles:\s*\n\s+if: false/u);
  assert.match(area2, /acquire-tatoeba-cc0:\s*\n\s+[^\n]*\n\s+if: false/u);
  assert.match(cc0, /synthetic regression and reference-policy verification/u);
  assert.match(cc0, /node --check "\$file"/u);
  assert.doesNotMatch(cc0, /run:.*(?:acquire-cc0-test-corpus|download-and-import-common-voice|acquire-tatoeba-corpus)/u);
  assert.match(cc0, /tests\/external-corpus-policy-hard-stop\.test\.mjs/u);
  assert.doesNotMatch(cc0, /upload-artifact/u);

  const commonVoice = await read("../../.github/workflows/area-1-common-voice-batch.yml");
  assert.match(commonVoice, /reference-only guard checks/u);
  assert.match(commonVoice, /external-corpus-policy-hard-stop\.test\.mjs/u);
  assert.doesNotMatch(commonVoice, /npm run verify:common-voice-import/u);
  assert.doesNotMatch(commonVoice, /node scripts\/(?:import|download)-common-voice/u);
  const area23 = await read("../../.github/workflows/area-2-3-integration.yml");
  assert.match(area23, /External corpus overlap audit \(retired by reference-only owner policy\)\s*\n\s+if: false/u);
});

test("legacy Windows launchers stop without invoking npm or node", async () => {
  for (const path of ["../ENTRENAR_30_IDIOMAS.bat", "../ADQUIRIR_30_IDIOMAS.bat", "../REINTENTAR_UD_30_IDIOMAS.bat", "../VERIFICAR_TATOEBA_30.bat"]) {
    const launcher = await read(path);
    assert.match(launcher, /exit \/b 9/u);
    assert.doesNotMatch(launcher, /npm |node /iu);
  }
});


test("Area 2 external-data coverage and overlap audit commands are blocked", async () => {
  const area2 = JSON.parse(await read("../../2/package.json"));
  for (const name of ["audit:external-training-coverage", "audit:cross-source-owned-overlap"]) {
    assert.match(area2.scripts[name], /external-corpus-policy-block\.mjs/u, name);
  }
});

test("legacy corpus audit and manifest commands hard-stop at function boundaries", async () => {
  const paths = [
    "../scripts/audit-tatoeba-corpus.mjs",
    "../scripts/audit-common-voice-corpus.mjs",
    "../scripts/audit-external-corpus-quality.mjs",
    "../scripts/audit-runtime-on-external-corpus.mjs",
    "../scripts/create-common-voice-batch-manifest.mjs",
    "../scripts/audit-tatoeba-corpus.mjs",
    "../scripts/audit-common-voice-corpus.mjs",
    "../scripts/audit-external-corpus-quality.mjs",
    "../scripts/audit-runtime-on-external-corpus.mjs",
    "../../2/scripts/audit-external-training-coverage.mjs",
    "../../2/scripts/audit-cross-source-owned-overlap.mjs"
  ];
  for (const path of paths) {
    const source = await read(path);
    assert.match(source, /assertExternalCorpusOperationDisabled/u, path);
  }
});

test("central hard stop clearly identifies the governing policy", async () => {
  const guard = await read("../scripts/external-corpus-policy-block.mjs");
  assert.match(guard, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(guard, /process\.exitCode = 9/u);
});

test("legacy external corpus CLI entrypoints call the central policy assertion", async () => {
  const scripts = [
    "../scripts/acquire-tatoeba-corpus.mjs",
    "../scripts/acquire-cc0-test-corpus.mjs",
    "../scripts/acquire-cldr-reference-data.mjs",
    "../scripts/prepare-private-external-training-data.mjs",
    "../scripts/train-character-ngram-profiles.mjs",
    "../scripts/import-common-voice-transcripts.mjs",
    "../scripts/import-common-voice-batch.mjs",
    "../scripts/prepare-and-train-external-corpus-profiles.mjs",
    "../scripts/prepare-external-training-manifest.mjs",
    "../scripts/read-external-training-manifest.mjs",
    "../scripts/prepare-ud-word-segmentation-profiles.mjs",
    "../scripts/extract-common-voice-train-from-archive.mjs",
    "../scripts/import-common-voice-archives.mjs",
    "../scripts/download-and-import-common-voice.mjs",
    "../../2/scripts/prepare-wikisource-training-corpus.mjs"
  ];
  for (const path of scripts) {
    const source = await read(path);
    assert.match(source, /assertExternalCorpusOperationDisabled/u, path);
  }
});

test("legacy verification and PowerShell launchers stop under the current policy", async () => {
  const verifyBatch = await read("../VERIFICAR_TATOEBA_30.bat");
  const powershell = await read("../scripts/prepare-private-training-data.ps1");
  assert.match(verifyBatch, /exit \/b 9/u);
  assert.match(powershell, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(powershell, /exit 9/u);
  assert.doesNotMatch(powershell, /npm |Invoke-WebRequest|Invoke-RestMethod/u);
});

test("legacy external-corpus workflows are disabled and Windows CI only tests policy guards", async () => {
  const area2 = await read("../../.github/workflows/area2-external-corpus-intake.yml");
  const windows = await read("../../.github/workflows/windows-private-corpus-launcher.yml");
  const runtime = await read("../../.github/workflows/area-1-runtime-and-corpus.yml");
  assert.match(area2, /acquire-tatoeba-cc0:\s*\n\s+name:[^\n]*\n\s+if: false/u);
  assert.match(windows, /windows-policy-check:\s*\n\s+name:[^\n]*\n\s+runs-on: windows-latest/u);
  assert.match(windows, /node --test 1\/tests\/external-corpus-policy-hard-stop\.test\.mjs/u);
  assert.doesNotMatch(windows, /run:.*(?:ENTRENAR_30_IDIOMAS|ADQUIRIR_30_IDIOMAS|prepare-private-training-data\.ps1)/u);
  assert.match(runtime, /Preflight external corpus queries \(no download\)\s*\n\s+if: false/u);
  assert.match(runtime, /One-time live Tatoeba sample[^\n]*\s*\n\s+if: false/u);
  assert.match(runtime, /One-time live private external-data preparation[^\n]*\s*\n\s+if: false/u);
  const runtimeSteps = runtime.split(/(?=^      - name: )/mu)
    .filter(step => step.startsWith("      - name: "));
  const externalOperationSteps = runtimeSteps.filter(step =>
    /1\/scripts\/(?:acquire-tatoeba-corpus|audit-tatoeba-corpus|prepare-private-external-training-data|prepare-and-train-external-corpus-profiles|prepare-ud-word-segmentation-profiles|import-common-voice|download-and-import-common-voice)\.mjs/u.test(step)
  );
  assert.ok(externalOperationSteps.length >= 6, "all external acquisition/import/training steps must be located");
  for (const step of externalOperationSteps) {
    const name = step.match(/^      - name: ([^\n]+)/mu)?.[1] ?? "unknown";
    assert.match(step, /^        if: false\b/mu, name + " must remain disabled");
  }
  const catalogReferenceStep = runtimeSteps.find(step =>
    step.includes("One-time live Common Voice catalog metadata discovery (no archive download)")
  );
  assert.ok(catalogReferenceStep, "metadata-only catalogue reference discovery must remain explicit");
  assert.match(catalogReferenceStep, /discoverCommonVoiceV27/u);
  assert.match(catalogReferenceStep, /result\.downloadPerformed !== false/u);
  assert.doesNotMatch(catalogReferenceStep, /importCommonVoice|download-and-import-common-voice|\.tsv|transcriptText/u);
});

test("Area 1 AI instructions supersede the revoked 2026-12-02 corpus-training authorization", async () => {
  const instructions = await read("../INSTRUCCIONES_IA.md");
  const ownerPolicy = await read("../../AGENTS.md");
  const currentPolicyPosition = instructions.indexOf("POLÍTICA VIGENTE — 2026-12-03");
  const historicalPolicyPosition = instructions.indexOf("Política histórica revocada — autorización externa del 2026-12-02");
  assert.ok(currentPolicyPosition >= 0, "the current reference-only notice must be present");
  assert.ok(historicalPolicyPosition > currentPolicyPosition, "the current notice must precede the historical authorization");
  assert.match(instructions, /La autorización descrita en esta sección quedó \*\*revocada el 3 de diciembre de 2026\*\*/u);
  assert.match(ownerPolicy, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(ownerPolicy, /material externo consultado no se descarga\/importa ni se usa como fixture/u);
});

test("Area 1 index, directive and owner acquisition plan cannot reactivate superseded corpus workflows", async () => {
  const index = await read("../INDICE_OPERATIVO.md");
  const directive = await read("../DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md");
  const acquisitionPlan = await read("../docs/PLAN_CAPTACION_ORIGINAL_30_IDIOMAS.md");
  assert.match(index, /ÍNDICE VIGENTE — 2026-12-04/u);
  assert.doesNotMatch(index, /ÍNDICE VIGENTE — 2026-12-03/u);
  assert.match(index, /REGISTRO HISTÓRICO; NO EJECUTAR/u);
  assert.match(index, /REINTENTAR_UD_30_IDIOMAS\.bat` es un launcher bloqueado/u);
  assert.match(directive, /SUPERSEDIDA EL 2026-12-03 — NO EJECUTAR/u);
  assert.match(directive, /Las órdenes de adquirir Tatoeba\/Common Voice\/UD, guardar corpus, ejecutar DATA-179 o entrenar perfiles ya no están vigentes/iu);
  assert.match(acquisitionPlan, /ADENDA DE CORPUS EXTERNOS REVOCADA — 2026-12-03/u);
  assert.match(acquisitionPlan, /Adenda histórica del propietario — REVOCADA el 2026-12-03/u);
});


test("CLDR reference snapshot verification is offline and direct acquisition is blocked", async () => {
  const verifier = await read("../scripts/acquire-cldr-reference-data.mjs");
  const area1 = JSON.parse(await read("../package.json"));
  const guardPosition = verifier.indexOf("assertExternalCorpusOperationDisabled(\"acquire-cldr-reference-data.mjs\")");
  const manifestPosition = verifier.indexOf("const manifest = JSON.parse");
  assert.ok(guardPosition >= 0, "la CLI debe aplicar la política de referencia-only");
  assert.ok(guardPosition < manifestPosition, "el bloqueo debe ocurrir antes de leer o adquirir recursos");
  assert.match(verifier, /args\.length !== 1 \|\| args\[0\] !== "--check"/u);
  assert.doesNotMatch(verifier, /\bfetch\s*\(/u, "el verificador no puede abrir conexiones externas");
  assert.doesNotMatch(verifier, /\b(?:mkdir|rename|rm|writeFile)\s*\(/u, "el verificador no puede persistir material externo");
  assert.match(area1.scripts["acquire:cldr-reference"], /external-corpus-policy-block\.mjs/u);
  assert.match(area1.scripts["verify:cldr-reference"], /--check/u);
});
