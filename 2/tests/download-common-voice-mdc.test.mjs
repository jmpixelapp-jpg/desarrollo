import test from "node:test";
import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import {
  validateCommonVoiceLocaleRecord,
  parseMdcDownloadMetadata,
  validateMdcDatasetDetails,
  selectValidatedSentencesMember,
  validateCommonVoiceTsvHeader,
  mergeCommonVoiceLicenseManifest,
  writePrivate,
  fetchWithTransientRetry,
  MAX_ARCHIVE_BYTES
} from "../scripts/download-common-voice-mdc.mjs";

const locale = {
  languageTag: "nl", baseLanguage: "nl", datasetId: "cmu62gjbl00nso107n7ct8dyl",
  datasetUrl: "https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl",
  license: "CC0-1.0", release: "v27.0", verifiedAt: "2026-12-07"
};

test("accepts only exact CC0 locale attestations from the DATA-30 source registry", () => {
  const source = {
    datasetId: "mozilla-common-voice",
    status: "approved-text-only-bulk-directory-import",
    verifiedRelease: "v27.0",
    license: "CC0-1.0",
    requiresPerLocaleDatasetManifest: true,
    importFields: ["sentence"],
    excludedFields: ["audio", "client_id", "age", "gender"],
    releaseDiscovery: { verifiedPublishedLocales: [locale] }
  };
  assert.deepEqual(validateCommonVoiceLocaleRecord(source, "nl"), locale);
  assert.throws(() => validateCommonVoiceLocaleRecord(source, "nl-BE"), /No existe una atestación CC0 exacta/u);
  assert.throws(() => validateCommonVoiceLocaleRecord({...source, license:"CC-BY-4.0"}, "nl"), /no está autorizado/u);
  const norwegianVariant = {...locale, languageTag:"nb-NO", baseLanguage:"no",
    datasetId:"cmu62gjbl00nso107n7ct8dyl",
    datasetUrl:"https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl"};
  assert.equal(validateCommonVoiceLocaleRecord({
    ...source, releaseDiscovery:{verifiedPublishedLocales:[norwegianVariant]}
  }, "nb-NO").baseLanguage, "no");
});

test("preflights the public MDC dataset record and rejects paid or mismatched datasets", () => {
  const details = {
    id: locale.datasetId, datasetUrl: locale.datasetUrl, locale: "nl",
    licenseAbbreviation: "CC0-1.0", name: "Common Voice Scripted Speech 27.0 - Dutch",
    pricing: { isPaid: false }, visibility: "public"
  };
  assert.equal(validateMdcDatasetDetails(details, locale).isPaid, false);
  assert.throws(() => validateMdcDatasetDetails({...details, pricing:{isPaid:true}}, locale), /condición gratuita/u);
  assert.throws(() => validateMdcDatasetDetails({...details, licenseAbbreviation:"CC-BY-4.0"}, locale), /licencia CC0/u);
  assert.throws(() => validateMdcDatasetDetails({...details, locale:"nl-BE"}, locale), /locale/u);
  assert.throws(() => validateMdcDatasetDetails({...details, name:"Common Voice Scripted Speech 26.0"}, locale), /v27.0/u);
});

test("validates the official MDC presigned download response without retaining credentials", () => {
  const result = parseMdcDownloadMetadata({
    accessRecordId: "access-123",
    downloadUrl: "https://storage.example.net/common-voice.tar.gz?signature=secret",
    sizeBytes: "123456",
    checksum: "a".repeat(64),
    contentType: "application/gzip",
    filename: "common-voice.tar.gz"
  });
  assert.equal(result.sizeBytes, 123456);
  assert.equal(result.checksum, "a".repeat(64));
  assert.equal(result.filename, "common-voice.tar.gz");
  assert.equal("downloadToken" in result, false);
  assert.throws(() => parseMdcDownloadMetadata({
    accessRecordId: "x", downloadUrl: "http://localhost/file.tar.gz",
    sizeBytes: "1", checksum: "a".repeat(64), contentType: "application/gzip", filename: "file.tar.gz"
  }), /HTTPS/u);
  assert.throws(() => parseMdcDownloadMetadata({
    accessRecordId: "x", downloadUrl: "https://storage.example.net/file",
    sizeBytes: String(MAX_ARCHIVE_BYTES+1), checksum: "a".repeat(64), filename: "file.tar.gz"
  }), /Tamaño/u);
  assert.throws(() => parseMdcDownloadMetadata({
    accessRecordId: "x", downloadUrl: "https://storage.example.net/file",
    sizeBytes: "1", checksum: "bad", filename: "file.tar.gz"
  }), /SHA-256/u);
  assert.throws(() => parseMdcDownloadMetadata({
    accessRecordId: "x", downloadUrl: "https://storage.example.net/file",
    sizeBytes: "1", checksum: "a".repeat(64), filename: "../escape.tar.gz"
  }), /Nombre/u);
});

test("extracts exactly one regular validated_sentences.tsv member and rejects symlinks or traversal", () => {
  const listing = "cv-corpus-27.0/nl/validated_sentences.tsv\ncv-corpus-27.0/nl/clips/a.mp3\n";
  const verbose = "-rw-r--r-- user/group 123 2026-09-11 12:00 cv-corpus-27.0/nl/validated_sentences.tsv\n";
  assert.equal(selectValidatedSentencesMember(listing, verbose), "cv-corpus-27.0/nl/validated_sentences.tsv");
  assert.throws(() => selectValidatedSentencesMember(listing, "lrwxrwxrwx user/group 0 2026-09-11 12:00 cv-corpus-27.0/nl/validated_sentences.tsv -> target\n"), /archivo regular/u);
  assert.throws(() => selectValidatedSentencesMember("../validated_sentences.tsv\n", "-rw-r--r-- user/group 1 date ../validated_sentences.tsv\n"), /Ruta de miembro/u);
  assert.throws(() => selectValidatedSentencesMember(listing+ "other/validated_sentences.tsv\n", verbose), /exactamente un/u);
});

test("validates required text-only TSV columns before private import", () => {
  const header = Buffer.from("sentence_id\tsentence\tis_used\tclips_count\tvariant\tsource\n1\tHola\ttrue\t1\n");
  assert.ok(validateCommonVoiceTsvHeader(header).includes("sentence"));
  assert.throws(() => validateCommonVoiceTsvHeader(Buffer.from("sentence_id\tsentence\tvariant\n")), /columna obligatoria/u);
});

test("creates a private manifest from verified exact locale attestations only", () => {
  const first = mergeCommonVoiceLicenseManifest(null, locale);
  assert.deepEqual(first, {
    schemaVersion:"1.0.0", provider:"Mozilla Data Collective", release:"v27.0",
    datasets:[{languageTag:"nl",datasetUrl:locale.datasetUrl,license:"CC0-1.0",verifiedAt:"2026-12-07"}]
  });
  const second = mergeCommonVoiceLicenseManifest(first, {...locale,languageTag:"el",datasetUrl:"https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc"});
  assert.deepEqual(second.datasets.map(x=>x.languageTag),["el","nl"]);
  assert.equal(second.datasets.find(x=>x.languageTag==="nl").datasetUrl,locale.datasetUrl);
});


test("updates the existing private locale manifest when a second locale is acquired", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-cv-manifest-"));
  const target = join(directory, "cv-v27-licenses.json");
  try {
    await writeFile(target, JSON.stringify({schemaVersion:"1.0.0",provider:"Mozilla Data Collective",release:"v27.0",datasets:[{languageTag:"nl"}]}), {mode:0o600});
    const manifest = mergeCommonVoiceLicenseManifest(
      JSON.parse(await readFile(target, "utf8")),
      {...locale, languageTag:"el", baseLanguage:"el",
        datasetId:"cmu62fru800nko107kvyi4hrc",
        datasetUrl:"https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc"}
    );
    await writePrivate(target, JSON.stringify(manifest, null, 2) + "\n", true);
    const persisted = JSON.parse(await readFile(target, "utf8"));
    assert.deepEqual(persisted.datasets.map(item => item.languageTag), ["el", "nl"]);
  } finally {
    await rm(directory, {recursive:true, force:true});
  }
});

test("refuses to update a symlink as a private manifest", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-cv-symlink-"));
  const target = join(directory, "manifest.json");
  const link = join(directory, "link.json");
  try {
    await writeFile(target, "{}", {mode:0o600});
    await symlink(target, link);
    await assert.rejects(writePrivate(link, "{ }", true), /inseguro/u);
    assert.equal(await readFile(target, "utf8"), "{}");
  } finally {
    await rm(directory, {recursive:true, force:true});
  }
});


test("admits the independently verified Polish v27 CC0 locale by exact tag and dataset ID", () => {
  const polish = {
    languageTag:"pl", baseLanguage:"pl", datasetId:"cmu5wsxwp00e0nq07m8v0274j",
    datasetUrl:"https://mozilladatacollective.com/datasets/cmu5wsxwp00e0nq07m8v0274j",
    license:"CC0-1.0", release:"v27.0", verifiedAt:"2026-12-07"
  };
  const source = {
    datasetId:"mozilla-common-voice",
    status:"approved-text-only-bulk-directory-import",
    verifiedRelease:"v27.0",
    license:"CC0-1.0",
    requiresPerLocaleDatasetManifest:true,
    importFields:["sentence"],
    excludedFields:["audio","client_id","age","gender"],
    releaseDiscovery:{verifiedPublishedLocales:[polish]}
  };
  assert.deepEqual(validateCommonVoiceLocaleRecord(source,"pl"),polish);
  assert.throws(() => validateCommonVoiceLocaleRecord(source,"pl-PL"), /No existe una atestación CC0 exacta/u);
});


test("retries bounded transient MDC 5xx responses and succeeds without retrying authorization or quota errors", async () => {
  const waits = [];
  const statuses = [503, 502, 200];
  const response = status => ({
    status, headers: { get: name => name === "retry-after" ? null : null },
    body: { cancel: async () => {} }
  });
  const result = await fetchWithTransientRetry("https://mozilladatacollective.com/api/test", {}, {
    fetchImpl: async () => response(statuses.shift()),
    sleep: async ms => { waits.push(ms); },
    maxAttempts: 3
  });
  assert.equal(result.status, 200);
  assert.deepEqual(waits, [500, 1000]);

  let calls = 0;
  const quota = await fetchWithTransientRetry("https://mozilladatacollective.com/api/test", {}, {
    fetchImpl: async () => { calls += 1; return response(429); },
    sleep: async () => { throw new Error("429 must not be retried"); }
  });
  assert.equal(quota.status, 429);
  assert.equal(calls, 1);
});

test("respects Retry-After for transient server errors with a bounded wait", async () => {
  const waits = [];
  const responses = [
    {status:503, headers:{get:()=>"90"}, body:{cancel:async()=>{}}},
    {status:200, headers:{get:()=>null}, body:null}
  ];
  const result = await fetchWithTransientRetry("https://mozilladatacollective.com/api/test", {}, {
    fetchImpl: async () => responses.shift(),
    sleep: async ms => { waits.push(ms); }
  });
  assert.equal(result.status, 200);
  assert.deepEqual(waits, [5000]);
});
