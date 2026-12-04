import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";
import { understandMultilingualProject } from "../dist/multilingual-project-understanding.js";

export function analyzeDocumentSnapshotJSON(source) {
  if (typeof source !== "string") throw new TypeError("La entrada JSON debe ser texto UTF-8.");
  let snapshot;
  try {
    snapshot = JSON.parse(source);
  } catch (error) {
    throw new SyntaxError("El snapshot de entrada no contiene JSON válido: " +
      (error instanceof Error ? error.message : String(error)));
  }
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    throw new TypeError("El snapshot JSON debe ser un objeto.");
  }
  return understandMultilingualDocument(snapshot);
}


export function analyzeProjectJSON(source) {
  if (typeof source !== "string") throw new TypeError("La entrada JSON debe ser texto UTF-8.");
  let project;
  try {
    project = JSON.parse(source);
  } catch (error) {
    throw new SyntaxError("La entrada de proyecto no contiene JSON válido: " +
      (error instanceof Error ? error.message : String(error)));
  }
  if (!project || typeof project !== "object" || Array.isArray(project)) {
    throw new TypeError("El manifiesto de proyecto debe ser un objeto JSON.");
  }
  return understandMultilingualProject(project);
}

export function analyzeDocumentBatchJSON(source) {
  if (typeof source !== "string") throw new TypeError("La entrada JSON debe ser texto UTF-8.");
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    throw new SyntaxError("La entrada no contiene JSON válido: " +
      (error instanceof Error ? error.message : String(error)));
  }
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed) &&
      typeof parsed.projectId === "string" && Array.isArray(parsed.documents) &&
      (parsed.documents.length === 0 || parsed.documents.some(item =>
        item && typeof item === "object" && Object.hasOwn(item, "snapshot")))) {
    return Object.freeze({ mode: "project", ...analyzeProjectJSON(source) });
  }
  const isArray = Array.isArray(parsed);
  const snapshots = isArray ? parsed :
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (Array.isArray(parsed.snapshots) ? parsed.snapshots :
         Array.isArray(parsed.documents) ? parsed.documents : null)
      : null;
  if (snapshots === null) return analyzeDocumentSnapshotJSON(source);
  if (snapshots.length === 0 || snapshots.length > 10_000) {
    throw new RangeError("El lote debe contener entre 1 y 10.000 snapshots.");
  }
  const seen = new Set();
  const reports = snapshots.map((snapshot, index) => {
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
      throw new TypeError("El elemento " + index + " del lote no es un snapshot.");
    }
    const key = [snapshot.projectId, snapshot.documentId, snapshot.revision].join("\u0000");
    if (seen.has(key)) throw new TypeError("El lote contiene un snapshot duplicado: " + index + ".");
    seen.add(key);
    return understandMultilingualDocument(snapshot);
  });
  const byLanguage = Object.create(null);
  for (const report of reports) {
    const row = byLanguage[report.language] ??= {
      documents: 0,
      utf16Units: 0,
      sentenceUnits: 0,
      clauseBoundaryHypotheses: 0,
      connectiveCandidates: 0,
      negationCandidates: 0,
      modalityCandidates: 0,
      verbalFormCandidates: 0,
      quotedDialogueCandidates: 0,
      dialogueAttributionCandidates: 0,
      pronounReferenceCandidates: 0,
      narrativeSentences: 0,
      narrativeSignals: 0,
      narrativeEventCandidates: 0,
      temporalRelationCandidates: 0,
      unresolvedTemporalCues: 0,
      ambiguousTemporalRelations: 0,
      eventLikeSentences: 0,
      integrityFindings: 0
    };
    row.documents += 1;
    row.utf16Units += report.counts.utf16Units;
    row.sentenceUnits += report.counts.sentences;
    row.clauseBoundaryHypotheses += report.counts.clauseBoundaryHypotheses;
    row.connectiveCandidates += report.counts.connectiveCandidates;
    row.negationCandidates += report.counts.negationCandidates;
    row.modalityCandidates += report.counts.modalityCandidates;
    row.verbalFormCandidates += report.counts.verbalFormCandidates;
    row.quotedDialogueCandidates += report.counts.quotedDialogueCandidates;
    row.dialogueAttributionCandidates += report.dialogueAttribution.counts.cueCandidates;
    row.pronounReferenceCandidates += report.counts.pronounReferenceCandidates;
    row.narrativeSentences += report.counts.narrativeSentences;
    row.narrativeSignals += report.counts.narrativeSignals;
    row.narrativeEventCandidates += report.counts.narrativeEventCandidates;
    row.temporalRelationCandidates += report.counts.temporalRelationCandidates;
    row.unresolvedTemporalCues += report.counts.unresolvedTemporalCues;
    row.ambiguousTemporalRelations += report.counts.ambiguousTemporalRelations;
    row.eventLikeSentences += report.counts.eventLikeSentences;
    row.integrityFindings += report.counts.integrityFindings;
  }
  const languages = Object.keys(byLanguage).sort();
  return Object.freeze({
    version: "0.1.0",
    mode: "document-batch",
    documentCount: reports.length,
    languageCount: languages.length,
    byLanguage: Object.freeze(byLanguage),
    reports: Object.freeze(reports)
  });
}

function parseArguments(args) {
  let inputPath;
  let pretty = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") return { help: true };
    if (arg === "--pretty") { pretty = true; continue; }
    if (arg === "--input" || arg === "-i") {
      if (inputPath !== undefined || !args[index + 1]) {
        throw new TypeError("--input debe aparecer una sola vez y llevar una ruta.");
      }
      inputPath = args[++index];
      continue;
    }
    if (!arg.startsWith("-") && inputPath === undefined) {
      inputPath = arg;
      continue;
    }
    throw new TypeError("Argumento no reconocido: " + arg);
  }
  return { inputPath, pretty, help: false };
}

export async function runDocumentUnderstandingCli(args = process.argv.slice(2), io = {}) {
  const stdout = io.stdout ?? process.stdout;
  const stderr = io.stderr ?? process.stderr;
  const stdin = io.stdin ?? process.stdin;
  try {
    const options = parseArguments(args);
    if (options.help) {
      stdout.write([
        "Uso: npm run document:understand -- [--input] <snapshot.json> [--pretty]",
        "     cat snapshot.json | npm run document:understand  # lectura desde stdin",
        "",
        "Acepta un snapshot, un array JSON, un lote snapshots o un manifiesto de proyecto {projectId, documents:[{snapshot,...}]}.",
        "Cada snapshot debe contener projectId, documentId, revision, language, text y sourceFormat.",
        "La salida es un informe JSON; nunca modifica el escrito original."
      ].join("\n") + "\n");
      return 0;
    }
    let source;
    if (options.inputPath) {
      source = await readFile(options.inputPath, "utf8");
    } else if (typeof io.stdinText === "string") {
      source = io.stdinText;
    } else {
      const chunks = [];
      for await (const chunk of stdin) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      source = Buffer.concat(chunks).toString("utf8");
    }
    const report = analyzeDocumentBatchJSON(source);
    stdout.write(JSON.stringify(report, null, options.pretty ? 2 : 0) + "\n");
    return 0;
  } catch (error) {
    stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await runDocumentUnderstandingCli();
}
