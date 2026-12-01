import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const fixtureRoot = join(root, "fixtures", "iana", "2026-11-18");
const snapshotPath = join(fixtureRoot, "language-subtag-registry.txt");
const anchorPath = join(fixtureRoot, "trust-anchor.json");
const cli = join(root, "scripts", "audit-iana-language-subtag-registry.mjs");

test("snapshot IANA completo: hash, todos los registros y advertencias clasificadas", async () => {
  const directory = await mkdtemp(join(tmpdir(), "iana-official-audit-"));
  const reportPath = join(directory, "report.json");
  try {
    const [snapshot, anchor] = await Promise.all([
      readFile(snapshotPath),
      readFile(anchorPath, "utf8")
    ]);
    const manifest = JSON.parse(anchor);
    assert.equal(snapshot.length, 732254, "la longitud binaria del snapshot cambió");
    assert.equal(manifest.fileDate, "2026-11-18");
    assert.equal(manifest.sha256, "8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b");
    assert.equal(manifest.recordCount, 9298);

    const result = spawnSync(process.execPath, [
      cli, snapshotPath, anchorPath, "--report", reportPath
    ], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 4 * 1024 * 1024
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const stdout = JSON.parse(result.stdout);
    const report = JSON.parse(await readFile(reportPath, "utf8"));

    assert.equal(stdout.status, "matched");
    assert.equal(report.status, "matched");
    assert.deepEqual(report.actual, {
      fileDate:"2026-11-18",
      sha256:manifest.sha256,
      recordCount:9298
    });
    assert.equal(report.metadata.status, "valid-with-warnings");
    assert.equal(report.metadata.recordsChecked, 9298);
    assert.equal(report.metadata.errorCount, 0);
    assert.equal(report.metadata.warningCount, 27);
    assert.equal(report.metadata.issueCount, 27);
    assert.equal(report.metadata.issues.filter(issue =>
      issue.code === "deprecated-description-without-replacement"
    ).length, 23);
    assert.equal(report.metadata.issues.filter(issue =>
      issue.code === "private-use-region-description-reuse"
    ).length, 4);
    assert.deepEqual(report.recordTypeCounts, {
      language:8276,
      extlang:258,
      script:225,
      region:305,
      variant:141,
      grandfathered:26,
      redundant:67
    });
    assert.deepEqual(report.metadata.scopeCounts, {
      individual:8349,
      macrolanguage:63,
      collection:117,
      special:4,
      "private-use":1
    });
    assert.match(report.trustNote, /no autentica/i);
  } finally {
    await rm(directory, {recursive:true,force:true});
  }
});
