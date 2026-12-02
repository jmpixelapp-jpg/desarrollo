import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCatalogUrl,
  discoverCommonVoiceV27
} from "../scripts/discover-common-voice-v27.mjs";

const capturedAt = "2026-12-02T16:00:00.000Z";
const dataset = (overrides = {}) => ({
  id: "cmu5jplf300nwmh07iqvk9leo",
  name: "Common Voice Scripted Speech 27.0 - English",
  locale: "en",
  licenseAbbreviation: "CC0-1.0",
  task: "ASR",
  format: "MP3",
  sizeBytes: 1000000000,
  datasetUrl: "https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo",
  filename: "common-voice-en.tar.gz",
  checksum: "a".repeat(64),
  organization: { name: "Mozilla Common Voice" },
  ...overrides
});

test("construye una consulta pública con filtros de release, tarea y licencia", () => {
  const url = buildCatalogUrl(2, 50);
  assert.equal(url.origin, "https://mozilladatacollective.com");
  assert.equal(url.pathname, "/api/datasets");
  assert.equal(url.searchParams.has("q"), false);
  assert.equal(url.searchParams.get("sort"), "newest");
  assert.equal(url.searchParams.get("sortDirection"), "desc");
  assert.equal(url.searchParams.get("task"), "ASR");
  assert.equal(url.searchParams.get("license"), "CC0-1.0");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("limit"), "50");
  assert.throws(() => buildCatalogUrl(0));
  assert.throws(() => buildCatalogUrl(1, 101));
});

test("pagina catálogo y separa locales exactos de variantes y registros no oficiales", async () => {
  const pages = new Map([
    [1, [
      dataset(),
      dataset({
        id: "cmu62svvariant00000000000",
        name: "Common Voice Scripted Speech 27.0 - Swedish",
        locale: "sv-SE",
        datasetUrl: "https://mozilladatacollective.com/datasets/cmu62svvariant00000000000"
      })
    ]],
    [2, [
      dataset({
        id: "cmu5wsxwp00e0nq07m8v0274j",
        name: "Common Voice Scripted Speech 27.0 - Polish",
        locale: "pl",
        datasetUrl: "https://mozilladatacollective.com/datasets/cmu5wsxwp00e0nq07m8v0274j"
      }),
      dataset({
        id: "cmu62wrongorg000000000000",
        locale: "fr",
        name: "Common Voice Scripted Speech 27.0 - French",
        datasetUrl: "https://mozilladatacollective.com/datasets/cmu62wrongorg000000000000",
        organization: { name: "Unrelated Publisher" }
      })
    ]],
    [3, [
      dataset({
        id: "cmu62oldrelease0000000000",
        locale: "de",
        name: "Common Voice Scripted Speech 26.0 - German",
        datasetUrl: "https://mozilladatacollective.com/datasets/cmu62oldrelease0000000000"
      })
    ]]
  ]);
  const calls = [];
  const fetchImpl = async (url) => {
    const parsed = new URL(url);
    const page = Number(parsed.searchParams.get("page"));
    calls.push(page);
    return {
      ok: true,
      json: async () => ({ items: pages.get(page), total: 5 })
    };
  };
  const result = await discoverCommonVoiceV27(
    { pageSize: 2, capturedAt },
    { fetchImpl, sleep: async () => {}, maxPages: 5 }
  );
  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(result.status, "discovery-only");
  assert.equal(result.downloadPerformed, false);
  assert.equal(result.exactMatchCount, 2);
  assert.deepEqual(result.exactMatches.map((item) => item.languageBase), ["en", "pl"]);
  assert.equal(result.variantCandidateCount, 1);
  assert.equal(result.variantCandidates[0].languageBase, "sv");
  assert.equal(result.variantCandidates[0].locale, "sv-SE");
  assert.equal(result.searchMode, "unfiltered-public-catalog");
  assert.equal(result.searchScope, "unfiltered-public-catalog-results-filtered-by-task-ASR-and-license-CC0-1.0");
  assert.ok(result.unmatchedTargetLanguagesInSearchResults.includes("fr"));
  assert.ok(result.unmatchedTargetLanguages.includes("fr"));
  assert.ok(result.unmatchedTargetLanguages.includes("sv"));
  assert.equal(result.unmatchedTargetLanguages.includes("en"), false);
});

test("ignora dataset con licencia, tarea, organización o ID incorrectos", async () => {
  const items = [
    dataset({ id: "short", locale: "es" }),
    dataset({ id: "cmu62wronglic000000000000", locale: "es", datasetUrl: "https://mozilladatacollective.com/datasets/cmu62wronglic000000000000", licenseAbbreviation: "CC-BY-4.0" }),
    dataset({ id: "cmu62wrongtask00000000000", locale: "es", datasetUrl: "https://mozilladatacollective.com/datasets/cmu62wrongtask00000000000", task: "MT" }),
    dataset({ id: "cmu62wrongowner0000000000", locale: "es", datasetUrl: "https://mozilladatacollective.com/datasets/cmu62wrongowner000000", organization: { name: "Other" } })
  ];
  const result = await discoverCommonVoiceV27(
    { capturedAt },
    { fetchImpl: async () => ({ ok: true, json: async () => ({ items, total: items.length }) }) }
  );
  assert.equal(result.exactMatchCount, 0);
  assert.equal(result.downloadPerformed, false);
});

test("reintenta HTTP 429 usando Retry-After y no oculta el límite de errores", async () => {
  let calls = 0;
  const sleeps = [];
  const result = await discoverCommonVoiceV27(
    { capturedAt },
    {
      fetchImpl: async () => {
        calls++;
        if (calls === 1) return {
          ok: false,
          status: 429,
          headers: { get: () => "0" }
        };
        return { ok: true, json: async () => ({ items: [], total: 0 }) };
      },
      sleep: async (duration) => sleeps.push(duration)
    }
  );
  assert.equal(calls, 2);
  assert.deepEqual(sleeps, [0]);
  assert.equal(result.apiItemCount, 0);
  assert.equal(result.exactMatchCount, 0);
});

test("bloquea páginas vacías antes del total comunicado para no declarar cobertura incompleta como final", async () => {
  let page = 0;
  await assert.rejects(
    discoverCommonVoiceV27(
      { pageSize: 2, capturedAt },
      {
        fetchImpl: async () => {
          page++;
          return {
            ok: true,
            json: async () => ({
              items: page === 1 ? [dataset(), dataset({
                id: "cmu62seconddataset0000000000",
                locale: "pl",
                datasetUrl: "https://mozilladatacollective.com/datasets/cmu62seconddataset0000000000",
                name: "Common Voice Scripted Speech 27.0 - Polish"
              })] : [],
              total: 3
            })
          };
        },
        sleep: async () => {}
      }
    ),
    /página vacía antes de alcanzar el total/u
  );
  assert.equal(page, 2);
});

test("bloquea respuestas de catálogo mal formadas y cambios de total durante la paginación", async () => {
  await assert.rejects(
    discoverCommonVoiceV27(
      { capturedAt },
      { fetchImpl: async () => ({ ok: true, json: async () => ({ items: "bad", total: 1 }) }) }
    ),
    /respuesta de catálogo inválida/u
  );
  let page = 0;
  await assert.rejects(
    discoverCommonVoiceV27(
      { pageSize: 1, capturedAt },
      {
        fetchImpl: async () => {
          page++;
          return { ok: true, json: async () => ({ items: [dataset()], total: page === 1 ? 2 : 3 }) };
        }
      }
    ),
    /total del catálogo cambió/u
  );
});
