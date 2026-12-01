#!/usr/bin/env node
/**
 * Local IANA Language Subtag Registry auditor.
 *
 * Inputs:
 *   1. Snapshot file downloaded by a trusted acquisition process.
 *   2. Trust-anchor JSON supplied from a separately trusted source.
 *
 * This CLI performs no network requests and never downloads or updates data.
 */
import { readFile, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import {
  verifyIanaLanguageSubtagRegistrySnapshot
} from "../dist/language-subtag-registry.js";

const EXIT = Object.freeze({
  matched: 0,
  usage: 64,
  invalidManifest: 65,
  inputError: 66,
  mismatch: 2,
  rejected: 3,
  reportWriteError: 73
});

function usage() {
  return [
    "Uso:",
    "  npm run audit:iana -- <snapshot.txt> <trust-anchor.json> [--report <informe.json>]",
    "",
    "El JSON del ancla debe contener sourceUrl, fileDate, sha256 y recordCount.",
    "El ancla debe provenir de configuración/manifiesto confiable; el CLI no",
    "verifica firmas y no realiza solicitudes de red."
  ].join("\n");
}

function parseArguments(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    return { help: true };
  }

  const positional = [];
  let reportPath;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--report") {
      if (reportPath !== undefined || !argv[i + 1] || argv[i + 1].startsWith("--")) {
        return { error: "La opción --report requiere una ruta y solo puede usarse una vez." };
      }
      reportPath = argv[++i];
      continue;
    }
    if (token.startsWith("-")) {
      return { error: "Opción desconocida: " + token };
    }
    positional.push(token);
  }

  if (positional.length !== 2) {
    return { error: "Se requieren exactamente un snapshot y un ancla JSON." };
  }
  return {
    snapshotPath: resolve(positional[0]),
    manifestPath: resolve(positional[1]),
    ...(reportPath ? { reportPath: resolve(reportPath) } : {})
  };
}

function writeStdout(value) {
  process.stdout.write(JSON.stringify(value, null, 2) + "\n");
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(usage() + "\n");
    process.exitCode = 0;
    return;
  }
  if (args.error) {
    process.stderr.write(args.error + "\n\n" + usage() + "\n");
    process.exitCode = EXIT.usage;
    return;
  }
  if (args.reportPath &&
      (args.reportPath === args.snapshotPath || args.reportPath === args.manifestPath)) {
    process.stderr.write("El informe no puede sobrescribir el snapshot ni el ancla.\n");
    process.exitCode = EXIT.usage;
    return;
  }

  let snapshotBytes;
  let manifestText;
  try {
    [snapshotBytes, manifestText] = await Promise.all([
      readFile(args.snapshotPath),
      readFile(args.manifestPath, "utf8")
    ]);
  } catch (error) {
    const report = {
      schemaVersion: "1.0.0",
      status: "input-error",
      snapshotFile: basename(args.snapshotPath),
      manifestFile: basename(args.manifestPath),
      issues: [{
        code: "input-file-unavailable",
        message: error instanceof Error ? error.message : String(error)
      }]
    };
    writeStdout(report);
    process.exitCode = EXIT.inputError;
    return;
  }

  let trustAnchor;
  try {
    trustAnchor = JSON.parse(manifestText);
  } catch (error) {
    writeStdout({
      schemaVersion: "1.0.0",
      status: "rejected",
      snapshotFile: basename(args.snapshotPath),
      manifestFile: basename(args.manifestPath),
      issues: [{
        code: "invalid-manifest-json",
        message: error instanceof Error ? error.message : String(error)
      }]
    });
    process.exitCode = EXIT.invalidManifest;
    return;
  }

  let snapshotText;
  try {
    snapshotText = new TextDecoder("utf-8", { fatal: true }).decode(snapshotBytes);
  } catch (error) {
    writeStdout({
      schemaVersion: "1.0.0",
      status: "rejected",
      snapshotFile: basename(args.snapshotPath),
      manifestFile: basename(args.manifestPath),
      issues: [{
        code: "invalid-utf8-snapshot",
        message: error instanceof Error ? error.message : String(error)
      }]
    });
    process.exitCode = EXIT.rejected;
    return;
  }

  const verification = verifyIanaLanguageSubtagRegistrySnapshot(snapshotText, trustAnchor);
  const report = Object.freeze({
    schemaVersion: "1.0.0",
    status: verification.status,
    snapshotFile: basename(args.snapshotPath),
    manifestFile: basename(args.manifestPath),
    sourceUrl: verification.sourceUrl,
    expected: verification.expected,
    actual: verification.actual,
    recordTypeCounts: verification.registry?.counts ?? null,
    metadata: verification.metadataValidation ? {
      status: verification.metadataValidation.status,
      recordsChecked: verification.metadataValidation.recordsChecked,
      issueCount: verification.metadataValidation.issueCount,
      errorCount: verification.metadataValidation.errorCount,
      warningCount: verification.metadataValidation.warningCount,
      scopeCounts: verification.metadataValidation.scopeCounts,
      issues: verification.metadataValidation.issues
    } : null,
    issues: verification.issues,
    trustNote: "La igualdad con el ancla no autentica el origen del ancla. El host debe protegerlo por separado."
  });

  if (args.reportPath) {
    try {
      await writeFile(args.reportPath, JSON.stringify(report, null, 2) + "\n", {
        encoding: "utf8",
        flag: "wx"
      });
    } catch (error) {
      writeStdout({
        ...report,
        reportWriteError: error instanceof Error ? error.message : String(error)
      });
      process.exitCode = EXIT.reportWriteError;
      return;
    }
  }

  writeStdout(report);
  switch (verification.status) {
    case "matched":
      process.exitCode = EXIT.matched;
      break;
    case "mismatch":
      process.exitCode = EXIT.mismatch;
      break;
    default:
      process.exitCode = EXIT.rejected;
      break;
  }
}

main().catch(error => {
  process.stderr.write((error instanceof Error ? error.stack : String(error)) + "\n");
  process.exitCode = EXIT.inputError;
});
