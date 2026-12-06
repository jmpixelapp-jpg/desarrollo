#!/usr/bin/env node
/**
 * DATA-187 — private, bounded intake for the pinned MOT v1.11 release.
 * The archive is CC-BY-4.0: keep the required paper citation with every record.
 * This tool never writes source archives or extracted text to Git.
 */
import { createHash } from "node:crypto";
import { createGunzip } from "node:zlib";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { pipeline } from "node:stream/promises";
import { Transform } from "node:stream";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { prepareExternalTrainingRecords } from "./prepare-external-training-corpus.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus/multilingual-open-text");
const RELEASE = "v1.11";
const RELEASE_ID = 217453338;
const MAX_ARCHIVE_BYTES = 1024 * 1024 * 1024;
const MAX_JSON_ENTRY_BYTES = 16 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 8 * 1024 * 1024 * 1024;
const CITATION = "Palen-Michel, Chester; Kim, June; Lignos, Constantine (2022). Multilingual Open Text Release 1: Public Domain News in 44 Languages. LREC 2022, pp. 2080–2089. https://aclanthology.org/2022.lrec-1.224";
const ASSETS = Object.freeze([
  ["ben","bn","ben_voabangla.tgz",106095407],
  ["cmn","zh","cmn_voachinese.tgz",757528067],
  ["ell","el","ell_gr_voanews.tgz",43205160],
  ["eng","en","eng_voanews.tgz",916062539],
  ["fas","fa","fas_ir_voanews.tgz",384135156],
  ["fra","fr","fra_voaafrique.tgz",118514957],
  ["ind","id","ind_voaindonesia.tgz",287744924],
  ["kor","ko","kor_voakorea.tgz",343095260],
  ["por","pt","por_voaportugues.tgz",90729276],
  ["rus","ru","rus_golosameriki.tgz",444157097],
  ["spa","es","spa_voanoticias.tgz",158451847],
  ["tha","th","tha_voathai.tgz",60610755],
  ["tur","tr","tur_voaturkce.tgz",264239626],
  ["ukr","uk","ukr_ukrainian_voanews.tgz",126059076],
  ["urd","ur","urd_urduvoa.tgz",267439194],
  ["vie","vi","vie_voatiengviet.tgz",356287673]
]);
const sha256 = value => createHash("sha256").update(value).digest("hex");
const inside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
function safeArchivePath(name) {
  if (typeof name !== "string" || !name || name.includes("\\") || name.startsWith("/") || /^[A-Za-z]:/.test(name)) {
    throw new Error("Ruta tar absoluta o inválida.");
  }
  const clean = name.replace(/^\.\//u, "").replace(/\/$/u, "");
  const parts = clean.split("/");
  if (!clean || parts.some(part => !part || part === "." || part === "..")) throw new Error("Ruta tar con traversal.");
  return parts.join(sep);
}
function parseOctal(field) {
  const value = field.toString("ascii").replace(/\0.*$/u, "").trim();
  if (!value) return 0;
  if (!/^[0-7]+$/u.test(value)) throw new Error("Campo octal tar inválido.");
  return Number.parseInt(value, 8);
}
function verifyTarHeader(header) {
  const expected = parseOctal(header.subarray(148, 156));
  let actual = 0;
  for (let i = 0; i < 512; i += 1) actual += i >= 148 && i < 156 ? 32 : header[i];
  if (actual !== expected) throw new Error("Checksum de cabecera tar incorrecto.");
}
class ByteReader {
  constructor(stream) { this.iterator = stream[Symbol.asyncIterator](); this.buffer = Buffer.alloc(0); this.done = false; }
  async read(size) {
    if (!Number.isSafeInteger(size) || size < 0) throw new Error("Tamaño de lectura inválido.");
    while (this.buffer.length < size && !this.done) {
      const next = await this.iterator.next();
      if (next.done) { this.done = true; break; }
      this.buffer = this.buffer.length ? Buffer.concat([this.buffer, next.value]) : Buffer.from(next.value);
    }
    if (this.buffer.length < size) throw new Error("Archivo tar truncado.");
    const result = this.buffer.subarray(0, size);
    this.buffer = this.buffer.subarray(size);
    return result;
  }
  async skip(size) {
    while (size > 0) { const take = Math.min(size, 1024 * 1024); await this.read(take); size -= take; }
  }
}
async function* readTarEntries(gzipStream) {
  const reader = new ByteReader(gzipStream);
  let expanded = 0;
  let pendingLongName = null;
  while (true) {
    const header = await reader.read(512);
    if (header.every(byte => byte === 0)) break;
    verifyTarHeader(header);
    const name = header.subarray(0,100).toString("utf8").replace(/\0.*$/u,"");
    const prefix = header.subarray(345,500).toString("utf8").replace(/\0.*$/u,"");
    const fullName = prefix ? prefix + "/" + name : name;
    const type = String.fromCharCode(header[156] || 48);
    const size = parseOctal(header.subarray(124,136));
    expanded += size;
    if (expanded > MAX_EXPANDED_BYTES) throw new RangeError("El contenido expandido supera 8 GiB.");
    if (type === "L") {
      if (size < 1 || size > 4096) throw new RangeError("GNU longname tar supera el límite de 4 KiB.");
      const rawName = await reader.read(size);
      const longName = new TextDecoder("utf-8", { fatal:true }).decode(rawName).replace(/\0.*$/u,"").replace(/\n$/u,"");
      safeArchivePath(longName);
      const padding = (512 - (size % 512)) % 512;
      if (padding) await reader.skip(padding);
      if (pendingLongName !== null) throw new Error("Metadatos GNU longname consecutivos no admitidos.");
      pendingLongName = longName;
      continue;
    }
    if (type === "5") {
      if (size) throw new Error("Directorio tar con payload inesperado.");
      pendingLongName = null;
      continue;
    }
    if (type !== "0" && type !== "\0") throw new Error("Tipo tar no admitido (links/PAX/sparse bloqueados): " + type);
    const relativePath = safeArchivePath(pendingLongName ?? fullName);
    pendingLongName = null;
    const isJson = relativePath.toLowerCase().endsWith(".json");
    if (isJson && size > MAX_JSON_ENTRY_BYTES) throw new RangeError("JSON MOT supera el límite de 16 MiB: " + relativePath);
    const data = isJson ? await reader.read(size) : (await reader.skip(size), null);
    const padding = (512 - (size % 512)) % 512;
    if (padding) await reader.skip(padding);
    if (isJson) yield { path: relativePath, data };
  }
}
async function ensurePrivate(path) {
  const base = resolve(HERE, "..");
  if (!inside(base, path)) throw new Error("Workspace privado fuera de Área 2.");
  const parts = relative(base, path).split(sep).filter(Boolean);
  let current = base;
  for (const part of parts) {
    current = join(current, part);
    try { await mkdir(current, { mode:0o700 }); }
    catch (error) { if (error?.code !== "EEXIST") throw error; }
    const info = await lstat(current);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Workspace privado inseguro: " + current);
  }
}
async function verifyPinnedReleaseAsset(asset) {
  const [,, name, expectedBytes] = asset;
  const response = await fetch("https://api.github.com/repos/bltlab/mot/releases/tags/" + RELEASE, {
    headers: { "Accept":"application/vnd.github+json", "User-Agent":"DATA-30-MOT-private-intake/1.0" }
  });
  if (!response.ok) throw new Error("No se pudo verificar metadatos del release MOT: HTTP " + response.status);
  const release = await response.json();
  if (release.id !== RELEASE_ID || release.tag_name !== RELEASE) throw new Error("El release MOT no coincide con el ID/tag fijado.");
  const published = Array.isArray(release.assets) ? release.assets.find(item => item.name === name) : null;
  if (!published || published.size !== expectedBytes || typeof published.browser_download_url !== "string" ||
      published.browser_download_url !== "https://github.com/bltlab/mot/releases/download/" + RELEASE + "/" + name) {
    throw new Error("El asset MOT no coincide con el manifiesto fijado: " + name);
  }
  return { releaseId:release.id, tag:release.tag_name, assetId:published.id, assetName:published.name, expectedBytes:published.size };
}
async function downloadAsset(asset, archivePath) {
  const [code, baseLanguage, name, expectedBytes] = asset;
  const url = "https://github.com/bltlab/mot/releases/download/" + RELEASE + "/" + name;
  const response = await fetch(url, { redirect: "follow", headers: { "User-Agent": "DATA-30-MOT-private-intake/1.0" } });
  if (!response.ok || !response.body) throw new Error("Descarga MOT fallida: HTTP " + response.status);
  const final = new URL(response.url);
  if (final.protocol !== "https:" || !["github.com","release-assets.githubusercontent.com","objects.githubusercontent.com"].includes(final.hostname)) {
    throw new Error("El asset terminó en un host no autorizado.");
  }
  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength !== expectedBytes) throw new Error("Content-Length no coincide con el manifiesto fijado.");
  const hash = createHash("sha256");
  let bytes = 0;
  const meter = new Transform({ transform(chunk, encoding, callback) {
    bytes += chunk.length;
    if (bytes > expectedBytes || bytes > MAX_ARCHIVE_BYTES) return callback(new RangeError("Asset MOT supera tamaño fijado."));
    hash.update(chunk); callback(null, chunk);
  }});
  await pipeline(response.body, meter, createWriteStream(archivePath, { flags:"wx", mode:0o600 }));
  if (bytes !== expectedBytes) throw new Error("Tamaño descargado no coincide con asset v1.11.");
  return { code, baseLanguage, name, bytes, sha256:hash.digest("hex"), downloadUrl:url, finalHost:final.hostname };
}
function extractText(document) {
  const paragraphs = Array.isArray(document?.paragraphs) ? document.paragraphs.filter(x => typeof x === "string" && x.trim()) : [];
  if (paragraphs.length) return paragraphs.join("\n\n");
  const sentences = Array.isArray(document?.sentences) ? document.sentences.filter(x => typeof x === "string" && x.trim()) : [];
  return sentences.join(" ");
}
async function writeLine(stream, value) {
  if (!stream.write(JSON.stringify(value) + "\n")) await once(stream, "drain");
}
async function run(argv) {
  if (argv.includes("--help")) {
    process.stdout.write("Uso: node scripts/prepare-mot-training-corpus.mjs --asset eng_voanews.tgz\nDescarga un asset exacto MOT v1.11, verifica tamaño/checksum de transporte, extrae JSON regular de forma segura y prepara registros privados CC-BY-4.0. No admite variantes regionales inferidas.\n");
    return;
  }
  const index = argv.indexOf("--asset");
  const assetName = index >= 0 ? argv[index + 1] : null;
  const asset = ASSETS.find(item => item[2] === assetName);
  if (!asset) throw new Error("--asset debe ser uno de los 16 nombres exactos del allowlist MOT v1.11.");
  await ensurePrivate(PRIVATE_ROOT);
  const [code, baseLanguage, name] = asset;
  const output = resolve(PRIVATE_ROOT, RELEASE, baseLanguage, name.replace(/\.tgz$/u,""));
  if (!inside(PRIVATE_ROOT, output)) throw new Error("Ruta de salida inválida.");
  await ensurePrivate(output);
  const archivePath = join(output, name);
  const pinnedAsset = await verifyPinnedReleaseAsset(asset);
  const receipt = { ...await downloadAsset(asset, archivePath), pinnedRelease: pinnedAsset };
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const exactBaseTag = catalog.targets.find(item => item.languageTag === baseLanguage);
  const jsonlPath = join(output, "prepared-training.jsonl");
  const attributionPath = join(output, "attributions.jsonl");
  const reportPath = join(output, "intake-report.json");
  const jsonl = createWriteStream(jsonlPath, { flags:"wx", mode:0o600 });
  const attributionStream = createWriteStream(attributionPath, { flags:"wx", mode:0o600 });
  let jsonFiles = 0, preparedRecords = 0, rejectedFiles = 0, duplicateRecords = 0, bytesOfText = 0;
  const seenTextHashes = new Set();
  try {
    for await (const entry of readTarEntries(createReadStream(archivePath).pipe(createGunzip()))) {
      jsonFiles += 1;
      let document;
      try { document = JSON.parse(new TextDecoder("utf-8", { fatal:true }).decode(entry.data)); }
      catch { rejectedFiles += 1; continue; }
      const text = extractText(document);
      if (!text || !exactBaseTag) { rejectedFiles += 1; continue; }
      const authors = Array.isArray(document.authors) ? document.authors.filter(x => typeof x === "string" && x.trim()) : [];
      const sourceUrl = typeof document.url === "string" && /^https:\/\//u.test(document.url)
        ? document.url : "https://github.com/bltlab/mot/releases/tag/" + RELEASE;
      const sourceRecordId = sha256(entry.path);
      const normalized = prepareExternalTrainingRecords([{
        sourceRecordId, language:baseLanguage, license:"CC-BY-4.0",
        creator:authors.length ? authors.join("; ") : "Palen-Michel, Chester; Kim, June; Lignos, Constantine",
        title:typeof document.title === "string" && document.title.trim() ? document.title.trim() : "MOT v1.11 document " + entry.path,
        sourceUrl, collection:"multilingual-open-text-mot", text
      }], { datasetId:"multilingual-open-text-mot", datasetVersion:RELEASE, allowAttribution:true, catalog });
      const record = normalized.accepted[0];
      if (!record) { rejectedFiles += 1; continue; }
      if (seenTextHashes.has(record.textSha256)) { duplicateRecords += 1; continue; }
      seenTextHashes.add(record.textSha256);
      record.sourcePath = entry.path;
      record.attribution = { ...record.attribution, citation:CITATION, dataset:"Multilingual Open Text (MOT) v1.11" };
      await writeLine(jsonl, record);
      await writeLine(attributionStream, { sourceRecordId:record.sourceRecordId, ...record.attribution });
      preparedRecords += 1;
      bytesOfText += Buffer.byteLength(text,"utf8");
    }
  } finally { jsonl.end(); attributionStream.end(); await Promise.all([once(jsonl,"finish"), once(attributionStream,"finish")]); }
  if (!preparedRecords) throw new Error("El asset no produjo documentos textuales elegibles; revisar el formato sin inferir cobertura.");
  const report = {
    datasetId:"multilingual-open-text-mot", release:RELEASE, releaseId:RELEASE_ID,
    languageCode:code, baseLanguage, languageTag:exactBaseTag.languageTag,
    collectionLicense:"CC-BY-4.0", attributionRequired:true, citation:CITATION,
    asset:receipt, jsonFiles, preparedRecords, rejectedFiles, duplicateRecords, bytesOfText,
    preparedPath:jsonlPath, attributionPath, reportPath,
    regionalVariantCoverage:0, data30OwnedInventoryEffect:"none", productRuntimeIntake:false,
    note:"Preparación privada para entrenamiento auxiliar. No equivale a revisión nativa, corpus original propio ni comprensión semántica."
  };
  await writeFile(reportPath, JSON.stringify(report,null,2)+"\n", { flag:"wx", mode:0o600 });
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
}
run(process.argv.slice(2)).catch(error => { process.stderr.write((error?.stack || String(error))+"\n"); process.exitCode=1; });
