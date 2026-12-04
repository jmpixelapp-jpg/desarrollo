import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TARGET_LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const SHA1 = /^[a-f0-9]{40}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;

export async function auditPublicDomainHumanCorpus({
  assertExternalCorpusOperationDisabled("audit-public-domain-human-corpus.mjs"); root } = {}) {
  const areaRoot = path.resolve(root ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const manifestPath = path.join(areaRoot, "corpus", "human", "manifest.json");
  const manifestBytes = await readFile(manifestPath);
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  const errors = [];
  const authorization = manifest.policy?.standingUserAuthorization;
  let authorizationDocument = "";
  try { authorizationDocument = await readFile(path.join(areaRoot, "corpus", "human", "AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md"), "utf8"); } catch {}
  const standingAuthorizationRecorded =
    authorization?.authorized === true &&
    authorization?.repeatPermissionRequired === false &&
    authorization?.scope === "Area 3 / COMPRENSION-30 / 3/corpus/human/" &&
    authorizationDocument.includes("no es necesario volver a pedir permiso");
  if (!standingAuthorizationRecorded) errors.push("standing-user-acquisition-authorization-required");
  const seenLanguages = new Set();
  const seenIds = new Set();
  const seenFiles = new Set();
  const audited = [];
  if (manifest.schemaVersion !== "public-domain-human-corpus-manifest-1.0.0") errors.push("unsupported-manifest-schema");
  if (!Array.isArray(manifest.records)) errors.push("records-array-required");
  for (const record of manifest.records ?? []) {
    const prefix = record?.recordId ?? "(unknown-record)";
    if (typeof record.language !== "string" || !TARGET_LANGUAGES.includes(record.language)) errors.push(prefix + ":unsupported-language");
    if (seenLanguages.has(record.language)) errors.push(prefix + ":duplicate-language");
    seenLanguages.add(record.language);
    if (seenIds.has(record.recordId)) errors.push(prefix + ":duplicate-record-id");
    seenIds.add(record.recordId);
    if (seenFiles.has(record.targetFile)) errors.push(prefix + ":duplicate-target-file");
    seenFiles.add(record.targetFile);
    if (record.classification !== "human_authored_public_domain") errors.push(prefix + ":wrong-classification");
    if (record.upstreamContentLicense !== "CC0-1.0") errors.push(prefix + ":unapproved-upstream-license");
    const upstreamReference = record.upstreamBlobSha ?? record.upstreamRevision;
    if (!SHA1.test(upstreamReference ?? "")) errors.push(prefix + ":invalid-upstream-reference");
    if (record.countsAsHumanGold !== false || record.humanGoldStatus !== "not_annotated_not_validated") errors.push(prefix + ":must-not-count-as-human-gold");
    if (record.rightsReviewStatus !== "pending_local_jurisdiction_and_edition_check") errors.push(prefix + ":unexpected-rights-state");
    if (typeof record.targetFile !== "string" || record.targetFile.startsWith("/") || record.targetFile.includes("\\") || record.targetFile.split("/").includes("..")) {
      errors.push(prefix + ":unsafe-target-path");
      continue;
    }
    const filePath = path.resolve(areaRoot, record.targetFile);
    const corpusRoot = path.resolve(areaRoot, "corpus", "human") + path.sep;
    if (!filePath.startsWith(corpusRoot)) {
      errors.push(prefix + ":target-outside-corpus");
      continue;
    }
    let bytes;
    try { bytes = await readFile(filePath); }
    catch { errors.push(prefix + ":file-missing"); continue; }
    let content;
    try { content = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
    catch { errors.push(prefix + ":invalid-utf8"); continue; }
    const fmEnd = content.indexOf("\n---", 4);
    if (!content.startsWith("---\n") || fmEnd < 0) errors.push(prefix + ":yaml-frontmatter-required");
    else {
      const fm = content.slice(0, fmEnd);
      const upstreamReferenceKey = record.upstreamBlobSha ? "upstream_blob_sha" : "upstream_revision";
      const upstreamReferenceValue = record.upstreamBlobSha ?? record.upstreamRevision;
      for (const [key, expected] of [
        ["corpus_id", record.recordId],
        ["corpus_classification", "human_authored_public_domain"],
        ["corpus_license", "CC0-1.0 (upstream corpus content declaration)"],
        [upstreamReferenceKey, upstreamReferenceValue]
      ]) {
        if (!fm.split(/\r?\n/u).some(line => line === key + ": " + expected)) errors.push(prefix + ":frontmatter-" + key + "-mismatch");
      }
    }
    const body = fmEnd >= 0 ? content.slice(fmEnd + 4).trim() : "";
    const codePoints = [...body].length;
    if (codePoints < 500) errors.push(prefix + ":text-too-short");
    const contentSha256 = createHash("sha256").update(bytes).digest("hex");
    audited.push({
      recordId: record.recordId, language: record.language, locale: record.locale,
      file: record.targetFile, byteLength: bytes.byteLength, codePointLength: codePoints,
      contentSha256, upstreamReference: record.upstreamBlobSha ?? record.upstreamRevision
    });
  }
  const missingLanguages = TARGET_LANGUAGES.filter(language => !seenLanguages.has(language));
  if (manifest.summary?.acquiredLanguageCount !== seenLanguages.size) errors.push("manifest-acquired-language-count-mismatch");
  if (manifest.summary?.acquiredRecordCount !== (manifest.records?.length ?? 0)) errors.push("manifest-acquired-record-count-mismatch");
  if (JSON.stringify([...(manifest.summary?.missingLanguages ?? [])].sort()) !== JSON.stringify([...missingLanguages].sort())) {
    errors.push("manifest-missing-language-list-mismatch");
  }
  return Object.freeze({
    schemaVersion: "public-domain-human-corpus-audit-1.0.0",
    status: errors.length ? "invalid" : "integrity-verified-awaiting-rights-and-quality-review",
    targetLanguageCount: TARGET_LANGUAGES.length,
    acquiredLanguageCount: seenLanguages.size,
    missingLanguages,
    fileCount: audited.length,
    humanGoldValidated: false,
    countsAsHumanGold: false,
    standingAuthorizationRecorded,
    errors: Object.freeze(errors),
    files: Object.freeze(audited),
    limitations: Object.freeze([
      "La auditoría verifica integridad local y procedencia declarada; no autentica al autor ni emite una opinión legal.",
      "El estado CC0 se registra por repositorio y archivo/edición exactos; verificar derechos y jurisdicción antes de cualquier redistribución.",
      "Los textos no están anotados ni validados por revisores nativos; no constituyen corpus gold ni certifican comprensión."
    ])
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  try {
    const report = await auditPublicDomainHumanCorpus();
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    if (report.status !== "integrity-verified-awaiting-rights-and-quality-review") process.exitCode = 1;
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 2;
  }
}
