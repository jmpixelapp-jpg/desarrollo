import { createHash } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SHA256 = /^[a-f0-9]{64}$/u;

// Unicode Script properties used for a conservative content/script smoke check.
// Chinese simplified/traditional both use Han; Japanese is intentionally mixed.
const LANGUAGE_SCRIPT_CHECKS = Object.freeze({
  en: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  zh: { declared: ["Hans", "Hant"], pattern: /\p{Script=Han}/gu },
  es: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  fr: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  de: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  ru: { declared: ["Cyrl"], pattern: /\p{Script=Cyrillic}/gu },
  ja: { declared: ["Jpan"], pattern: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu },
  pt: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  it: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  ar: { declared: ["Arab"], pattern: /\p{Script=Arabic}/gu },
  ko: { declared: ["Kore"], pattern: /\p{Script=Hangul}/gu },
  nl: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  hi: { declared: ["Deva"], pattern: /\p{Script=Devanagari}/gu },
  bn: { declared: ["Beng"], pattern: /\p{Script=Bengali}/gu },
  ur: { declared: ["Arab"], pattern: /\p{Script=Arabic}/gu },
  tr: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  pl: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  sv: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  fa: { declared: ["Arab"], pattern: /\p{Script=Arabic}/gu },
  id: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  vi: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  el: { declared: ["Grek"], pattern: /\p{Script=Greek}/gu },
  he: { declared: ["Hebr"], pattern: /\p{Script=Hebrew}/gu },
  uk: { declared: ["Cyrl"], pattern: /\p{Script=Cyrillic}/gu },
  ro: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  cs: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  th: { declared: ["Thai"], pattern: /\p{Script=Thai}/gu },
  da: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  no: { declared: ["Latn"], pattern: /\p{Script=Latin}/gu },
  ta: { declared: ["Taml"], pattern: /\p{Script=Tamil}/gu }
});

function scriptEvidence(text, language, declaredScripts) {
  const requirement = LANGUAGE_SCRIPT_CHECKS[language];
  if (!requirement) return ["canonical-text-language-unsupported-for-script-check"];
  const findings = [];
  if (!Array.isArray(declaredScripts) ||
      !declaredScripts.some(script => requirement.declared.includes(script))) {
    findings.push("gold-script-language-mismatch");
  }
  const matches = text.match(requirement.pattern) ?? [];
  if (matches.length < 3) findings.push("canonical-text-script-mismatch");
  return findings;
}

function contentObservations(text, language) {
 const out=[];
 const chars=Array.from(text);
 if(Array.from(text.trim()).length<40) out.push("canonical-text-short-review");
 if(chars.length>=40&&chars.filter(ch=>/\s/u.test(ch)).length/chars.length>0.45) out.push("canonical-text-whitespace-heavy-review");
 const blocks=text.split(/\n\s*\n/u).map(x=>x.normalize("NFC").trim().replace(/\s+/gu," ")).filter(x=>Array.from(x).length>=80),counts=new Map();
 for(const block of blocks) counts.set(block,(counts.get(block)??0)+1);
 if([...counts.values()].some(n=>n>=2)) out.push("canonical-text-repeated-paragraph-review");
 if(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/u.test(text)) out.push("canonical-text-bidi-control-review");
 const requirement=LANGUAGE_SCRIPT_CHECKS[language];
 if(requirement&&chars.length>=100){
   const scriptCount=(text.match(requirement.pattern)??[]).length;
   if(scriptCount/chars.length<0.15) out.push("canonical-text-low-expected-script-ratio-review");
 }
 return out;
}
function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function isInside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}

async function readConfinedFile(root, relativePath, field, findings) {
  if (typeof relativePath !== "string" || relativePath.length === 0 || path.isAbsolute(relativePath) ||
      relativePath.split(/[\\/]/u).some(part => part === ".." || part === "")) {
    findings.push(field + "-path-invalid");
    return null;
  }
  const candidate = path.resolve(root, relativePath);
  if (!isInside(root, candidate)) {
    findings.push(field + "-path-escapes-staging");
    return null;
  }
  try {
    const actualPath = await realpath(candidate);
    if (!isInside(root, actualPath)) {
      findings.push(field + "-symlink-escapes-staging");
      return null;
    }
    const metadata = await stat(actualPath);
    if (!metadata.isFile()) {
      findings.push(field + "-not-a-regular-file");
      return null;
    }
    return await readFile(actualPath);
  } catch {
    findings.push(field + "-file-unavailable");
    return null;
  }
}

/**
 * Audits a JSONL manifest against the actual bytes of source and canonical files.
 * Paths are relative to the manifest directory and may not escape that directory.
 * Recalculates byte integrity and checks deterministic snapshot defects. It also
 * emits non-blocking content observations for human review; none proves authorship,
 * rights, privacy, language identity, or linguistic quality.
 */
export async function auditMultilingualCorpusManifest(manifestPath) {
  if (typeof manifestPath !== "string" || manifestPath.trim() === "") {
    throw new TypeError("Se requiere la ruta del manifiesto JSONL.");
  }
  const actualManifestPath = await realpath(path.resolve(manifestPath));
  const root = path.dirname(actualManifestPath);
  const manifestBytes = await readFile(actualManifestPath);
  let manifestText;
  try {
    manifestText = new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes);
  } catch {
    throw new TypeError("El manifiesto no contiene UTF-8 válido.");
  }
  const lines = manifestText.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const ids = new Set();
  const records = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "") {
      records.push({ line: index + 1, recordId: null, status: "blocked", findings: ["blank-manifest-line"] });
      continue;
    }
    let record;
    try { record = JSON.parse(line); }
    catch {
      records.push({ line: index + 1, recordId: null, status: "blocked", findings: ["invalid-json"] });
      continue;
    }
    const findings = [];
    const observations = [];
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      records.push({ line: index + 1, recordId: null, status: "blocked", findings: ["record-must-be-object"] });
      continue;
    }
    const recordId = typeof record.recordId === "string" ? record.recordId : null;
    if (!recordId || recordId.trim() !== recordId) findings.push("record-id-invalid");
    else if (ids.has(recordId)) findings.push("duplicate-record-id");
    else ids.add(recordId);
    const source = await readConfinedFile(root, record.sourceFile, "source", findings);
    const canonical = await readConfinedFile(root, record.canonicalTextFile, "canonical", findings);
    if (source) {
      const actualHash = sha256(source);
      if (!SHA256.test(record.sourceSha256 ?? "") || record.sourceSha256 !== actualHash) findings.push("source-sha256-mismatch");
      if (!Number.isSafeInteger(record.sourceByteLength) || record.sourceByteLength !== source.byteLength) findings.push("source-byte-length-mismatch");
    }
    if (canonical) {
      const actualHash = sha256(canonical);
      if (!SHA256.test(record.canonicalTextSha256 ?? "") || record.canonicalTextSha256 !== actualHash) findings.push("canonical-sha256-mismatch");
      if (!Number.isSafeInteger(record.canonicalTextUtf8ByteLength) || record.canonicalTextUtf8ByteLength !== canonical.byteLength) findings.push("canonical-utf8-byte-length-mismatch");
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(canonical);
        if (!Number.isSafeInteger(record.canonicalTextLengthUtf16) || record.canonicalTextLengthUtf16 !== text.length) {
          findings.push("canonical-utf16-length-mismatch");
        }
        if (text.trim().length === 0) findings.push("canonical-text-empty-or-whitespace");
        if (text.includes(String.fromCodePoint(0xfffd))) findings.push("canonical-text-replacement-character");
        observations.push(...contentObservations(text, record.language));
        if (text !== text.normalize("NFC")) findings.push("canonical-text-not-nfc");
        if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u.test(text)) {
          findings.push("canonical-text-control-character");
        }
        findings.push(...scriptEvidence(text, record.language, record.scripts));
      } catch { findings.push("canonical-text-invalid-utf8"); }
    }
    records.push({ line: index + 1, recordId, status: findings.length === 0 ? "verified-bytes" : "blocked", findings, observations });
  }
  const verifiedCount = records.filter(record => record.status === "verified-bytes").length;
  const observationCount = records.reduce((sum,row)=>sum+(row.observations?.length??0),0);
  const observedRecordCount = records.filter(row=>(row.observations?.length??0)>0).length;
  return Object.freeze({
    schemaVersion: "multilingual-file-audit-1.0.0",
    status: records.length > 0 && verifiedCount === records.length ? "verified-bytes" : "blocked",
    manifestRecordCount: records.length,
    verifiedRecordCount: verifiedCount,
    blockedRecordCount: records.length - verifiedCount,
    observedRecordCount,
    observationCount,
    records: Object.freeze(records),
    limitations: Object.freeze([
      "La auditoría recalcula integridad de bytes; no acredita autoría, originalidad, derechos ni consentimiento.",
      "No autentica revisores, no valida calidad lingüística y no convierte los documentos en corpus admitido.",
      "Los archivos se leen sin modificarlos; los paths deben ser relativos al directorio del manifiesto."
    ])
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    process.stderr.write("Uso: node scripts/multilingual-corpus-file-audit.mjs <manifest.jsonl>\n");
    process.exitCode = 2;
  } else {
    try {
      const report = await auditMultilingualCorpusManifest(manifestPath);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.status !== "verified-bytes") process.exitCode = 1;
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 2;
    }
  }
}
