import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { discoverUnpcTeiArchives, parseUnpcTeiArchiveLinks, probeUnpcArchiveMetadata, downloadUnpcArchiveChunks, verifyUnpcDownloadReceipt } from "../scripts/discover-un-parallel-corpus.mjs";

const page = (rows) => rows.map(([lang,chunk]) =>
  '<a href="/dgacm/sites/www.un.org.dgacm/files/files/UNCORPUS/UNv1.0-TEI.'+lang+'.tar.gz.'+chunk+'">part</a>'
).join("");

test("UNPC discovery accepts only exact official TEI chunks and requires complete contiguous language sets", () => {
  const html = page([
    ["ar","00"],["ar","01"],["en","00"],["en","01"],["es","00"],["es","01"],
    ["fr","00"],["fr","01"],["ru","00"],["ru","01"],["zh","00"]
  ]) + '<a href="https://evil.example/UNv1.0-TEI.en.tar.gz.02">bad host</a>' +
    '<a href="/UNv1.0.testsets.tar.gz">evaluation only</a>' +
    '<a href="http://www.un.org/UNv1.0-TEI.en.tar.gz.02">insecure</a>';
  const report = parseUnpcTeiArchiveLinks(html);
  assert.deepEqual(report.presentLanguages, ["ar","en","es","fr","ru","zh"]);
  assert.deepEqual(report.missingLanguages, []);
  assert.equal(report.archiveCount, 6);
  assert.equal(report.chunkCount, 11);
  assert.equal(report.metadataOnly, true);
  assert.equal(report.downloadPerformed, false);
  assert.equal(report.trainingAdmitted, false);
  assert.ok(report.archives.every(item => item.chunks[0].chunk === 0));
});

test("UNPC discovery rejects gaps and duplicate chunk identities", () => {
  const gap = parseUnpcTeiArchiveLinks(page([
    ["ar","00"],["ar","02"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]
  ]));
  assert.deepEqual(gap.invalidChunkSequences, ["ar"]);
  assert.throws(() => parseUnpcTeiArchiveLinks(page([["en","00"],["en","00"]])),
    /chunk duplicado/u);
});

test("UNPC discovery rejects untrusted source pages and non-HTTPS archive links", () => {
  assert.throws(() => parseUnpcTeiArchiveLinks("<a></a>", "http://www.un.org/download"),
    /HTTPS en un host oficial/u);
  const report = parseUnpcTeiArchiveLinks(
    '<a href="http://www.un.org/UNv1.0-TEI.en.tar.gz.00">bad</a>'
  );
  assert.deepEqual(report.presentLanguages, []);
  assert.equal(report.missingLanguages.length, 6);
});

test("UNPC live discovery fetches only the official page and records no acquisition", async () => {
  const calls = [];
  const html = page([["ar","00"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]]);
  const report = await discoverUnpcTeiArchives({
    fetchImpl: async (url, options) => {
      calls.push({url,options});
      return {ok:true,status:200,url, text:async()=>html, headers:{get:()=>null}};
    }
  });
  assert.deepEqual(calls.map(item=>item.url), ["https://www.un.org/dgacm/en/content/uncorpus/Download"]);
  assert.equal(report.status, "official-download-links-discovered-metadata-only");
  assert.equal(report.downloadPerformed, false);
  assert.equal(report.textOrXmlRead, false);
  assert.equal(report.chunkCount, 6);
});


test("UNPC live discovery refuses redirects to hosts outside the UN domain", async () => {
  await assert.rejects(() => discoverUnpcTeiArchives({
    fetchImpl: async () => ({
      ok: false, status: 302, url: "https://www.un.org/dgacm/en/content/uncorpus/Download",
      headers: { get: () => "https://evil.example/archives" }
    })
  }), /redirect fuera de los hosts oficiales/u);
});


test("UNPC live discovery rejects oversized HTML from Content-Length before reading its body", async () => {
  let bodyRead = false;
  await assert.rejects(() => discoverUnpcTeiArchives({
    fetchImpl: async url => ({
      ok: true, status: 200, url,
      headers: { get: name => name.toLowerCase() === "content-length" ? String(8 * 1024 * 1024 + 1) : null },
      text: async () => { bodyRead = true; return ""; }
    })
  }), /Content-Length supera el límite/u);
  assert.equal(bodyRead, false);
});

test("UNPC live discovery cancels an HTML stream as soon as it exceeds the byte cap", async () => {
  let cancelled = false;
  const oversized = new Uint8Array(8 * 1024 * 1024 + 1);
  const body = new ReadableStream({
    start(controller) { controller.enqueue(oversized); },
    cancel() { cancelled = true; }
  });
  await assert.rejects(() => discoverUnpcTeiArchives({
    fetchImpl: async url => ({
      ok: true, status: 200, url, body,
      headers: { get: () => null }
    })
  }), /HTML excede el límite de 8 MiB/u);
  assert.equal(cancelled, true);
});


test("UNPC discovery ignores malformed percent-encoded filenames without aborting valid candidates", () => {
  const malformed = '<a href="/dgacm/files/UNv1.0-TEI.%E0%A4%A.tar.gz.00">malformed</a>';
  const valid = page([["ar","00"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]]);
  const report = parseUnpcTeiArchiveLinks(malformed + valid);
  assert.deepEqual(report.presentLanguages, ["ar","en","es","fr","ru","zh"]);
  assert.deepEqual(report.missingLanguages, []);
});


test("UNPC HEAD probe records metadata only and never reads archive bodies", async () => {
  const html = page([["ar","00"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]]);
  const discovered = await discoverUnpcTeiArchives({
    fetchImpl: async url => ({ok:true,status:200,url,text:async()=>html,headers:{get:()=>null}})
  });
  const calls = [];
  const result = await probeUnpcArchiveMetadata(discovered, {
    fetchImpl: async (url, options) => {
      calls.push({url,options});
      return {
        ok:true,status:200,url,
        headers:{get:name => ({
          "content-length":"1024",
          "etag":'"unpc-test-etag"',
          "last-modified":"Sat, 12 Dec 2026 00:00:00 GMT"
        }[name.toLowerCase()] ?? null)},
        text:async()=>{throw new Error("HEAD probe must not read a body");}
      };
    }
  });
  assert.equal(calls.length, 6);
  assert.ok(calls.every(call => call.options.method === "HEAD" && call.options.redirect === "manual"));
  assert.equal(result.status, "all-chunks-head-available");
  assert.equal(result.downloadPerformed, false);
  assert.equal(result.archiveBytesRead, false);
  assert.equal(result.sha256Pinned, false);
  assert.equal(result.trainingAdmitted, false);
  assert.ok(result.results.every(item => item.contentLength === 1024 && item.etag === '"unpc-test-etag"' && item.sha256 === null));
});

test("UNPC HEAD probe refuses external redirects and oversized chunks", async () => {
  const html = page([["ar","00"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]]);
  const discovered = await discoverUnpcTeiArchives({
    fetchImpl: async url => ({ok:true,status:200,url,text:async()=>html,headers:{get:()=>null}})
  });
  await assert.rejects(() => probeUnpcArchiveMetadata(discovered, {
    fetchImpl: async url => ({
      ok:false,status:302,url,
      headers:{get:name => name.toLowerCase() === "location" ? "https://evil.example/archive" : null}
    })
  }), /redirect fuera de los hosts oficiales/u);
  const oversized = await probeUnpcArchiveMetadata(discovered, {
    fetchImpl: async url => ({
      ok:true,status:200,url,
      headers:{get:name => name.toLowerCase() === "content-length" ? String(1024*1024*1024+1) : null}
    })
  });
  assert.equal(oversized.status, "head-probe-requires-follow-up");
  assert.ok(oversized.results.every(item => item.status === "rejected-over-size-limit"));
  assert.equal(oversized.downloadPerformed, false);
});


test("UNPC HEAD probe rejects partial responses and redirects that change the archive identity", async () => {
  const html = page([["ar","00"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]]);
  const discovered = await discoverUnpcTeiArchives({
    fetchImpl: async url => ({ok:true,status:200,url,text:async()=>html,headers:{get:()=>null}})
  });
  const partial = await probeUnpcArchiveMetadata(discovered, {
    fetchImpl: async url => ({
      ok:true,status:206,url,
      headers:{get:name => name.toLowerCase() === "content-length" ? "1024" : null}
    })
  });
  assert.equal(partial.status, "head-probe-requires-follow-up");
  assert.ok(partial.results.every(item => item.status === "partial-content-untrusted"));
  await assert.rejects(() => probeUnpcArchiveMetadata(discovered, {
    fetchImpl: async url => ({
      ok:true,status:200,url:"https://www.un.org/other/archive.tar.gz",
      headers:{get:()=>null}
    })
  }), /no conserva el archivo esperado/u);
});


test("UNPC chunk acquisition streams bytes to private staging and pins the received SHA-256", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const bytes = new TextEncoder().encode("UNPC test archive bytes");
  try {
    const result = await downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async (url, options) => ({
        ok: true, status: 200, url,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(bytes.slice(0, 7));
            controller.enqueue(bytes.slice(7));
            controller.close();
          }
        }),
        headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null }
      })
    });
    assert.equal(result.downloadPerformed, true);
    assert.equal(result.sha256Pinned, true);
    assert.equal(result.extractionPerformed, false);
    assert.equal(result.trainingAdmitted, false);
    assert.equal(result.checkedChunkCount, 1);
    assert.equal(result.results[0].sha256, createHash("sha256").update(bytes).digest("hex"));
    assert.equal(await readFile(result.results[0].path, "utf8"), "UNPC test archive bytes");
    assert.deepEqual((await readdir(directory)).sort(), ["UNv1.0-TEI.en.tar.gz.00", "data30-unpc-download-receipt.json"].sort());
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("UNPC chunk acquisition rejects incomplete bodies and removes partial staging files", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  try {
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({
        ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([1,2,3])); controller.close(); } }),
        headers: { get: name => name.toLowerCase() === "content-length" ? "9" : null }
      })
    }), /no coinciden con Content-Length/u);
    assert.deepEqual(await readdir(directory), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("UNPC chunk acquisition rejects unsafe redirects and oversized declared files before reading bodies", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  try {
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({
        ok: false, status: 302, url,
        headers: { get: name => name.toLowerCase() === "location" ? "https://evil.example/file" : null }
      })
    }), /redirect fuera de los hosts oficiales/u);
    let bodyOpened = false;
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({
        ok: true, status: 200, url,
        headers: { get: name => name.toLowerCase() === "content-length" ? String(1024*1024*1024+1) : null },
        get body() { bodyOpened = true; return new ReadableStream(); }
      })
    }), /Content-Length supera el límite/u);
    assert.equal(bodyOpened, false);
    assert.deepEqual(await readdir(directory), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("UNPC chunk acquisition refuses to overwrite a previously staged file", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const filename = "UNv1.0-TEI.en.tar.gz.00";
  const original = new TextEncoder().encode("existing pinned bytes");
  try {
    const { writeFile } = await import("node:fs/promises");
    await writeFile(join(directory, filename), original, { flag: "wx" });
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({
        ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([9,8,7])); controller.close(); } }),
        headers: { get: name => name.toLowerCase() === "content-length" ? "3" : null }
      })
    }), /EEXIST/u);
    assert.equal(await readFile(join(directory, filename), "utf8"), "existing pinned bytes");
    assert.deepEqual(await readdir(directory), [filename]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("UNPC chunk acquisition enforces an aggregate budget and rolls back earlier chunks", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"],["en","01"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const bytes = new Uint8Array([1,2,3,4]);
  try {
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      maxTotalBytes: 6,
      fetchImpl: async url => ({
        ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(bytes); controller.close(); } }),
        headers: { get: name => name.toLowerCase() === "content-length" ? "4" : null }
      })
    }), /tamaño declarado acumulado supera/u);
    assert.deepEqual(await readdir(directory), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("UNPC chunk acquisition enforces actual aggregate bytes when Content-Length is absent", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"],["en","01"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const bytes = new Uint8Array([1,2,3,4]);
  try {
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      maxTotalBytes: 6,
      fetchImpl: async url => ({
        ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(bytes); controller.close(); } }),
        headers: { get: () => null }
      })
    }), /descarga acumulada supera/u);
    assert.deepEqual(await readdir(directory), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("UNPC chunk acquisition rejects duplicate and non-contiguous manifest identities before network access", async () => {
  const base = parseUnpcTeiArchiveLinks(page([["en","00"],["en","01"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  let calls = 0;
  try {
    const duplicate = structuredClone(base);
    duplicate.archives[0].chunks[1].chunk = 0;
    await assert.rejects(() => downloadUnpcArchiveChunks(duplicate, {
      outputDirectory: directory,
      fetchImpl: async () => { calls += 1; throw new Error("network must not be called"); }
    }), /duplicados, discontinuos/u);
    assert.equal(calls, 0);
    const repeatedLanguage = structuredClone(base);
    repeatedLanguage.archives.push(structuredClone(repeatedLanguage.archives[0]));
    await assert.rejects(() => downloadUnpcArchiveChunks(repeatedLanguage, {
      outputDirectory: directory,
      fetchImpl: async () => { calls += 1; throw new Error("network must not be called"); }
    }), /repite un idioma/u);
    assert.equal(calls, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("UNPC chunk acquisition refuses symlink and group/world-accessible staging directories", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const parent = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const actual = join(parent, "actual");
  const linked = join(parent, "linked");
  await mkdir(actual, { mode: 0o700 });
  try {
    await symlink(actual, linked);
    let calls = 0;
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: linked,
      fetchImpl: async () => { calls += 1; throw new Error("network must not be called"); }
    }), /directorio real, no un enlace simbólico/u);
    assert.equal(calls, 0);
    await chmod(actual, 0o755);
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: actual,
      fetchImpl: async () => { calls += 1; throw new Error("network must not be called"); }
    }), /permisos 0700/u);
    assert.equal(calls, 0);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});


test("UNPC CLI rejects misplaced or invalid download options before contacting the source", () => {
  const script = fileURLToPath(new URL("../scripts/discover-un-parallel-corpus.mjs", import.meta.url));
  const misplaced = spawnSync(process.execPath, [script, "--output-dir=/tmp/data30-unpc"], { encoding: "utf8" });
  assert.equal(misplaced.status, 1);
  assert.match(misplaced.stderr, /--output-dir solo se admite junto con --download/u);
  const invalidBudget = spawnSync(process.execPath, [
    script, "--download", "--output-dir=/tmp/data30-unpc", "--max-total-bytes=not-a-number"
  ], { encoding: "utf8" });
  assert.equal(invalidBudget.status, 1);
  assert.match(invalidBudget.stderr, /--max-total-bytes debe ser un entero positivo/u);
});


test("UNPC CLI rejects unknown and duplicate flags before contacting the source", () => {
  const script = fileURLToPath(new URL("../scripts/discover-un-parallel-corpus.mjs", import.meta.url));
  const unknown = spawnSync(process.execPath, [script, "--dowload"], { encoding: "utf8" });
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /argumento CLI desconocido/u);
  const duplicate = spawnSync(process.execPath, [script, "--probe", "--probe"], { encoding: "utf8" });
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /flags CLI duplicados/u);
});


test("UNPC CLI rejects empty output directories and conflicting modes before network access", () => {
  const script = fileURLToPath(new URL("../scripts/discover-un-parallel-corpus.mjs", import.meta.url));
  const emptyOutput = spawnSync(process.execPath, [
    script, "--download", "--output-dir="
  ], { encoding: "utf8" });
  assert.equal(emptyOutput.status, 1);
  assert.match(emptyOutput.stderr, /--download requiere --output-dir no vacío/u);
  const conflicting = spawnSync(process.execPath, [
    script, "--probe", "--download", "--output-dir=/tmp/data30-unpc"
  ], { encoding: "utf8" });
  assert.equal(conflicting.status, 1);
  assert.match(conflicting.stderr, /modos excluyentes/u);
});


test("UNPC chunk acquisition persists a complete hash receipt beside the downloaded archives", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const bytes = new TextEncoder().encode("durable receipt fixture");
  try {
    const result = await downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({
        ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(bytes); controller.close(); } }),
        headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null }
      })
    });
    const receiptText = await readFile(join(directory, "data30-unpc-download-receipt.json"), "utf8");
    const receipt = JSON.parse(receiptText);
    assert.equal(result.receiptPath, join(directory, "data30-unpc-download-receipt.json"));
    assert.equal(receipt.trainingAdmitted, false);
    assert.equal(receipt.extractionPerformed, false);
    assert.equal(receipt.results[0].sha256, createHash("sha256").update(bytes).digest("hex"));
    assert.ok(receiptText.endsWith("\n"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("UNPC chunk acquisition refuses an existing receipt before making network requests", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const receiptPath = join(directory, "data30-unpc-download-receipt.json");
  const fs = await import("node:fs/promises");
  await fs.writeFile(receiptPath, "previous receipt", { flag: "wx" });
  let calls = 0;
  try {
    await assert.rejects(() => downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async () => { calls += 1; throw new Error("network must not be called"); }
    }), /EEXIST/u);
    assert.equal(calls, 0);
    assert.equal(await readFile(receiptPath, "utf8"), "previous receipt");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("UNPC receipt verifier checks every chunk hash without network access", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"],["en","01"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const payloads = [new TextEncoder().encode("chunk zero"), new TextEncoder().encode("chunk one")];
  try {
    await downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => {
        const chunk = Number(new URL(url).pathname.slice(-2));
        const bytes = payloads[chunk];
        return { ok: true, status: 200, url,
          body: new ReadableStream({ start(controller) { controller.enqueue(bytes); controller.close(); } }),
          headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null } };
      }
    });
    const verified = await verifyUnpcDownloadReceipt({ inputDirectory: directory });
    assert.equal(verified.status, "download-receipt-and-chunks-verified");
    assert.equal(verified.checkedChunkCount, 2);
    assert.equal(verified.trainingAdmitted, false);
    assert.ok(verified.results.every(item => item.verified && !item.trainingAdmitted));
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("UNPC receipt verifier detects a modified archive byte", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const fs = await import("node:fs/promises");
  try {
    await downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({ ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("original")); controller.close(); } }),
        headers: { get: name => name.toLowerCase() === "content-length" ? "8" : null } })
    });
    await fs.writeFile(join(directory, "UNv1.0-TEI.en.tar.gz.00"), "tampered", { mode: 0o600 });
    await assert.rejects(() => verifyUnpcDownloadReceipt({ inputDirectory: directory }), /SHA-256 o el tamaño real no coincide/u);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("UNPC receipt verifier rejects a manipulated receipt path", async () => {
  const report = parseUnpcTeiArchiveLinks(page([["en","00"]]));
  const directory = await mkdtemp(join(tmpdir(), "data30-unpc-"));
  const fs = await import("node:fs/promises");
  try {
    await downloadUnpcArchiveChunks(report, {
      outputDirectory: directory,
      fetchImpl: async url => ({ ok: true, status: 200, url,
        body: new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("safe")); controller.close(); } }),
        headers: { get: name => name.toLowerCase() === "content-length" ? "4" : null } })
    });
    const receiptPath = join(directory, "data30-unpc-download-receipt.json");
    const receipt = JSON.parse(await readFile(receiptPath, "utf8"));
    receipt.results[0].path = join(directory, "..", "outside");
    await fs.writeFile(receiptPath, JSON.stringify(receipt), { mode: 0o600 });
    await assert.rejects(() => verifyUnpcDownloadReceipt({ inputDirectory: directory }), /ruta fuera del staging/u);
  } finally { await rm(directory, { recursive: true, force: true }); }
});


test("UNPC CLI rejects verification without an input directory before network access", () => {
  const script = fileURLToPath(new URL("../scripts/discover-un-parallel-corpus.mjs", import.meta.url));
  const missing = spawnSync(process.execPath, [script, "--verify"], { encoding: "utf8" });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /--verify requiere --input-dir no vacío/u);
  const misplaced = spawnSync(process.execPath, [script, "--input-dir=/tmp/data30-unpc"], { encoding: "utf8" });
  assert.equal(misplaced.status, 1);
  assert.match(misplaced.stderr, /--input-dir solo se admite junto con --verify/u);
});
