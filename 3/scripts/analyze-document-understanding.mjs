import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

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
        "El snapshot JSON debe contener projectId, documentId, revision, language, text y sourceFormat.",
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
    const report = analyzeDocumentSnapshotJSON(source);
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
