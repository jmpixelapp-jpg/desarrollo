import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const cli = join(root, "scripts", "audit-iana-language-subtag-registry.mjs");
const canonicalUrl = "https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry";
const snapshot = [
  "File-Date: 2026-11-18",
  "%%",
  "Type: language",
  "Subtag: en",
  "Description: English",
  "Added: 2005-10-16"
].join("\n");

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "iana-audit-"));
  const snapshotPath = join(directory, "registry.txt");
  const manifestPath = join(directory, "trust-anchor.json");
  const reportPath = join(directory, "report.json");
  const anchor = {
    sourceUrl: canonicalUrl,
    fileDate: "2026-11-18",
    sha256: createHash("sha256").update(snapshot, "utf8").digest("hex"),
    recordCount: 1
  };
  await writeFile(snapshotPath, snapshot, "utf8");
  await writeFile(manifestPath, JSON.stringify(anchor), "utf8");
  return { directory, snapshotPath, manifestPath, reportPath, anchor };
}

function run(args) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8"
  });
}

test("CLI devuelve cero y escribe informe ante ancla coincidente", async () => {
  const f = await fixture();
  try {
    const result = run([f.snapshotPath, f.manifestPath, "--report", f.reportPath]);
    assert.equal(result.status, 0, result.stderr);
    const stdout = JSON.parse(result.stdout);
    assert.equal(stdout.status, "matched");
    assert.equal(stdout.actual.recordCount, 1);
    const saved = JSON.parse(await readFile(f.reportPath, "utf8"));
    assert.equal(saved.status, "matched");
    assert.equal(saved.metadata.status, "valid");
  } finally {
    await rm(f.directory, { recursive: true, force: true });
  }
});

test("CLI devuelve código 2 cuando el contenido difiere del ancla", async () => {
  const f = await fixture();
  try {
    await writeFile(f.snapshotPath, snapshot.replace("English", "English variant"), "utf8");
    const result = run([f.snapshotPath, f.manifestPath]);
    assert.equal(result.status, 2);
    assert.equal(JSON.parse(result.stdout).status, "mismatch");
  } finally {
    await rm(f.directory, { recursive: true, force: true });
  }
});

test("CLI distingue JSON inválido del manifiesto y entrada no disponible", async () => {
  const f = await fixture();
  try {
    await writeFile(f.manifestPath, "{not-json", "utf8");
    const malformedManifest = run([f.snapshotPath, f.manifestPath]);
    assert.equal(malformedManifest.status, 65);
    assert.equal(JSON.parse(malformedManifest.stdout).status, "rejected");

    const missingInput = run([join(f.directory, "missing.txt"), f.manifestPath]);
    assert.equal(missingInput.status, 66);
    assert.equal(JSON.parse(missingInput.stdout).status, "input-error");
  } finally {
    await rm(f.directory, { recursive: true, force: true });
  }
});

test("CLI rechaza UTF-8 inválido y no sobrescribe rutas de entrada", async () => {
  const f = await fixture();
  try {
    await writeFile(f.snapshotPath, Buffer.from([0xff, 0xfe, 0xfd]));
    const invalidUtf8 = run([f.snapshotPath, f.manifestPath]);
    assert.equal(invalidUtf8.status, 3);
    assert.equal(JSON.parse(invalidUtf8.stdout).issues[0].code, "invalid-utf8-snapshot");

    const overwriteAttempt = run([f.snapshotPath, f.manifestPath, "--report", f.snapshotPath]);
    assert.equal(overwriteAttempt.status, 64);
    assert.match(overwriteAttempt.stderr, /no puede sobrescribir/);
  } finally {
    await rm(f.directory, { recursive: true, force: true });
  }
});

test("CLI muestra ayuda y valida argumentos antes de abrir archivos", () => {
  const help = run(["--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /trust-anchor\.json/);

  const missingArgs = run([]);
  assert.equal(missingArgs.status, 64);
  assert.match(missingArgs.stderr, /Se requieren exactamente/);
});
