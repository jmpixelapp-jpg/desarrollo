import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  downloadAndImportCommonVoice,
  parseOptions
} from "../scripts/download-and-import-common-voice.mjs";

const catalog = {
  schemaVersion: "common-voice-package-availability/1.0.0",
  release: "27.0",
  license: "CC0-1.0",
  verifiedPackageMatchCount: 1,
  packages: [{
    languageBase: "ta",
    locale: "ta",
    datasetId: "cmu5x7cbc00dqo1071wdidlpf",
    datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf"
  }]
};
const registry = {
  projectOwnerAuthorization: {
    decisionId: "OWNER-AUTH-EXT-CORPUS-2026-12-02",
    status: "active",
    allowedUses: ["acquisition", "training", "evaluation"]
  },
  sources: [{
    id: "mozilla-common-voice",
    license: "CC0-1.0",
    trainingLicensePolicy: { allowed: ["CC0-1.0"] }
  }]
};

function mockResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    body: status === 200 ? new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("test archive bytes"));
        controller.close();
      }
    }) : null
  };
}

test("parsea los diez idiomas de refuerzo y rechaza rutas dentro del repositorio en el servicio", () => {
  const options = parseOptions(["--output-root=/tmp/private", "--languages=ko,ur,tr,fa,id,vi,el,ro,th,ta"]);
  assert.deepEqual(options.languages, ["ko", "ur", "tr", "fa", "id", "vi", "el", "ro", "th", "ta"]);
  assert.throws(() => parseOptions(["--output-root=/tmp/private", "--languages=ta,ta"]), /repetir/u);
  assert.throws(() => parseOptions(["--output-root=/tmp/private", "--max-archive-gib=0"]), /max-archive-gib/u);
});

test("dry-run valida catálogo y no requiere ni expone API key", async () => {
  const options = parseOptions(["--output-root=/tmp/private", "--languages=ta", "--dry-run"], {});
  const result = await downloadAndImportCommonVoice(options, {
    catalog,
    loadSourceRegistry: async () => ({ registry }),
    fetchImpl: async () => { throw new Error("no debe haber solicitudes"); }
  });
  assert.equal(result.status, "dry-run");
  assert.deepEqual(result.languages, ["ta"]);
  assert.equal(result.downloadsPerformed, false);
  assert.equal(result.apiKeyRequiredForLiveDownload, true);
});

test("descarga, verifica licencia/locale y llama importador; nunca guarda clave o URL firmada", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "mdc-download-import-"));
  const calls = [];
  const options = parseOptions(["--output-root=" + root, "--languages=ta", "--max-archive-gib=0.1", "--delay-ms=0"], { MDC_API_KEY: "secret-test-key" });
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, authorization: init.headers?.Authorization });
    if (url.endsWith("/api/datasets/" + catalog.packages[0].datasetId)) {
      return mockResponse({
        id: catalog.packages[0].datasetId,
        name: "Common Voice Scripted Speech 27.0 - Tamil",
        locale: "ta",
        licenseAbbreviation: "CC0-1.0",
        datasetUrl: catalog.packages[0].datasetUrl
      });
    }
    if (url.endsWith("/download")) {
      assert.equal(init.headers.Authorization, "Bearer secret-test-key");
      return mockResponse({
        downloadUrl: "https://storage.example.test/archive.tar.gz?signature=secret",
        filename: "common-voice-scripted-speech-27-0-tamil.tar.gz",
        sizeBytes: String(Buffer.byteLength("test archive bytes")),
        checksum: createHash("sha256").update("test archive bytes").digest("hex")
      });
    }
    if (url.startsWith("https://storage.example.test/")) {
      return mockResponse({});
    }
    throw new Error("unexpected URL");
  };
  try {
    const result = await downloadAndImportCommonVoice(options, {
      catalog,
      loadSourceRegistry: async () => ({ registry }),
      fetchImpl,
      extractAndImportCommonVoiceArchive: async (input) => ({
        status: "acquired",
        importedTraining: { acceptedRecords: 42, outputFileSha256: "b".repeat(64) },
        dataset: input.datasetId
      })
    });
    assert.equal(result.status, "acquired");
    assert.equal(result.totalRecords, 42);
    assert.equal(result.apiKeyPersisted, false);
    assert.equal(result.downloadUrlsPersisted, false);
    assert.equal(result.languages[0].archiveSha256.length, 64);
    assert.equal(calls.some(item => item.authorization === "Bearer secret-test-key"), true);
    const saved = await readFile(result.reportPath, "utf8");
    assert.equal(saved.includes("secret-test-key"), false);
    assert.equal(saved.includes("signature=secret"), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("reutiliza archivos locales verificados sin pedir API key ni volver a descargarlos", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "mdc-reuse-"));
  const packageDirectory = path.join(root, "common-voice-packages");
  const archiveBytes = "official local archive fixture";
  const archiveSha256 = createHash("sha256").update(archiveBytes).digest("hex");
  await import("node:fs/promises").then(({ mkdir, writeFile }) =>
    mkdir(packageDirectory, { recursive: true }).then(async () => {
      await writeFile(path.join(packageDirectory, "ta.tar.gz"), archiveBytes);
      await writeFile(
        path.join(root, "common-voice-download-import-report.json"),
        JSON.stringify({
          schemaVersion: "common-voice-v27-authenticated-download-import/1.0.0",
          languages: [{
            languageBase: "ta",
            datasetId: catalog.packages[0].datasetId,
            sourceFileName: "common-voice-scripted-speech-27-0-tamil.tar.gz",
            archiveBytesProcessed: Buffer.byteLength(archiveBytes),
            archiveSha256
          }]
        })
      );
    })
  );
  try {
    const options = parseOptions(["--output-root=" + root, "--languages=ta", "--reuse-existing"], {});
    const result = await downloadAndImportCommonVoice(options, {
      catalog,
      loadSourceRegistry: async () => ({ registry }),
      fetchImpl: async (url, init = {}) => {
        assert.equal(init.method, "GET");
        assert.ok(url.endsWith("/api/datasets/" + catalog.packages[0].datasetId));
        return mockResponse({
          id: catalog.packages[0].datasetId,
          name: "Common Voice Scripted Speech 27.0 - Tamil",
          locale: "ta",
          licenseAbbreviation: "CC0-1.0",
          datasetUrl: catalog.packages[0].datasetUrl
        });
      },
      extractAndImportCommonVoiceArchive: async () => ({
        status: "acquired",
        importedTraining: {
          acceptedRecords: 42,
          outputFileSha256: "c".repeat(64)
        }
      })
    });
    assert.equal(result.status, "acquired");
    assert.equal(result.totalDownloadedBytes, 0);
    assert.equal(result.totalArchiveBytesProcessed, Buffer.byteLength(archiveBytes));
    assert.equal(result.languages[0].downloadedBytes, 0);
    assert.equal(result.languages[0].reusedExistingArchive, true);
    assert.equal(result.languages[0].archiveSha256, archiveSha256);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("detiene nuevas descargas al primer 429 y conserva el recibo para continuar al día siguiente", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "mdc-rate-limit-"));
  const twoPackages = structuredClone(catalog);
  twoPackages.verifiedPackageMatchCount = 2;
  twoPackages.packages.push({
    languageBase: "ur",
    locale: "ur",
    datasetId: "cmu5x1w3400cyo107st8cgsoq",
    datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq"
  });
  const options = parseOptions(
    ["--output-root=" + root, "--languages=ta,ur", "--delay-ms=0"],
    { MDC_API_KEY: "secret-test-key" }
  );
  const calls = [];
  try {
    const result = await downloadAndImportCommonVoice(options, {
      catalog: twoPackages,
      loadSourceRegistry: async () => ({ registry }),
      fetchImpl: async (url, init = {}) => {
        calls.push({ url, method: init.method });
        if (url.endsWith("/api/datasets/" + catalog.packages[0].datasetId)) {
          return mockResponse({
            id: catalog.packages[0].datasetId,
            name: "Common Voice Scripted Speech 27.0 - Tamil",
            locale: "ta",
            licenseAbbreviation: "CC0-1.0",
            datasetUrl: catalog.packages[0].datasetUrl
          });
        }
        if (url.endsWith("/api/datasets/" + catalog.packages[0].datasetId + "/download")) {
          return {
            ok: false,
            status: 429,
            headers: { get: (name) => name === "Retry-After" ? "86400" : null },
            body: null,
            json: async () => ({ error: "Too many requests" })
          };
        }
        throw new Error("unexpected request after rate limit");
      }
    });
    assert.equal(result.status, "blocked");
    assert.equal(result.rateLimitReached, true);
    assert.equal(result.rateLimitRetryAfter, "86400");
    assert.deepEqual(result.packagesDeferredByRateLimit, ["ur"]);
    assert.equal(calls.length, 2);
    assert.equal(calls.some(item => item.url.includes(twoPackages.packages[1].datasetId)), false);
    assert.equal(result.languages.find(item => item.languageBase === "ur").status, "deferred-rate-limit");
    const saved = JSON.parse(await readFile(result.reportPath, "utf8"));
    assert.equal(saved.languages.length, 2);
    assert.equal(saved.languages.find(item => item.languageBase === "ta").status, "failed");
    assert.equal(saved.languages.find(item => item.languageBase === "ur").status, "deferred-rate-limit");
    assert.equal(JSON.stringify(saved).includes("secret-test-key"), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("bloquea claves ausentes y registra denegaciones de acceso sin exponer secretos", async () => {
  const noKeyRoot = await mkdtemp(path.join(os.tmpdir(), "mdc-no-key-"));
  try {
    const options = parseOptions(["--output-root=" + noKeyRoot, "--languages=ta"], {});
    await assert.rejects(
      () => downloadAndImportCommonVoice(options, {
        catalog,
        loadSourceRegistry: async () => ({ registry }),
        fetchImpl: async () => { throw new Error("no debe usarse"); }
      }),
      /MDC_API_KEY/u
    );
  } finally {
    await rm(noKeyRoot, { recursive: true, force: true });
  }

  const root = await mkdtemp(path.join(os.tmpdir(), "mdc-denied-"));
  try {
    const live = parseOptions(["--output-root=" + root, "--languages=ta"], { MDC_API_KEY: "secret-test-key" });
    const result = await downloadAndImportCommonVoice(live, {
      catalog,
      loadSourceRegistry: async () => ({ registry }),
      fetchImpl: async (url) => {
        if (url.endsWith("/api/datasets/" + catalog.packages[0].datasetId)) {
          return mockResponse({
            id: catalog.packages[0].datasetId,
            name: "Common Voice Scripted Speech 27.0 - Tamil",
            locale: "ta",
            licenseAbbreviation: "CC0-1.0",
            datasetUrl: catalog.packages[0].datasetUrl
          });
        }
        return mockResponse({}, 403);
      }
    });
    assert.equal(result.status, "blocked");
    assert.match(result.languages[0].error, /términos o aprobación de acceso/u);
    const saved = await readFile(result.reportPath, "utf8");
    assert.equal(saved.includes("secret-test-key"), false);
    assert.equal(saved.includes("https://"), false);
    assert.equal(saved.includes("signature="), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
