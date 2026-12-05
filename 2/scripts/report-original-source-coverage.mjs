#!/usr/bin/env node
/**
 * DATA-51: reporte operativo de brechas del intake original.
 * Consume exclusivamente la auditoría local; nunca genera ni altera corpus.
 * La salida omite texto, IDs internos, hashes y metadatos de personas.
 */
import { mkdir, open } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditOriginalSourceIntake, auditExitCode } from "./audit-original-source-intake.mjs";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const DEFAULT_WORKSPACE = resolve(SCRIPT_DIRECTORY, "../.private-source-intake");
const LANGUAGE_CODES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const FAMILIES = Object.freeze(["literary-corpus", "dialogue-corpus"]);
const SLOT_STATUSES = Object.freeze([
  "not-received",
  "partial",
  "blocked",
  "pending-human-review",
  "pending-signature-verification"
]);

function countByStatus(slots) {
  return Object.fromEntries(SLOT_STATUSES.map(status => [
    status, slots.filter(slot => slot.status === status).length
  ]));
}

function slotNextAction(slot) {
  if (slot.status === "not-received") {
    return "Recibir documentos originales creados para esta variante y familia; no traducir una semilla ni importar contenido de terceros.";
  }
  if (slot.status === "blocked") {
    return "Resolver el bloqueo de integridad indicado en los requisitos pendientes; conservar los bytes recibidos y no sobrescribir el slot.";
  }
  if (slot.status === "partial") {
    return "Completar los requisitos estructurales pendientes: " +
      (slot.missingRequirements.length > 0 ? slot.missingRequirements.join(" ") : "revisar el preflight del recurso.");
  }
  if (slot.status === "pending-human-review") {
    return "Completar revisión humana competente para esta variante y familia, registrar evidencia verificable de dos revisores independientes y continuar al flujo de firmas.";
  }
  if (slot.status === "pending-signature-verification") {
    return "Completar la verificación de las firmas del creador y de los revisores inscritos mediante el flujo de ingesta firmado.";
  }
  return "Inspeccionar manualmente el estado del slot antes de continuar.";
}

function variantStatus(slots) {
  if (slots.some(slot => slot.status === "blocked")) return "blocked";
  if (slots.some(slot => slot.status === "partial")) return "partial";
  if (slots.every(slot => slot.status === "not-received")) return "not-received";
  if (slots.every(slot => slot.status === "pending-human-review")) return "pending-human-review";
  if (slots.every(slot => slot.status === "pending-signature-verification")) return "pending-signature-verification";
  if (slots.every(slot => slot.meetsStructuralMinimum)) return "review-state-mixed";
  return "partial";
}

export function buildOriginalSourceCoverageReport(audit) {
  if (!audit || !Array.isArray(audit.slots)) {
    throw new TypeError("La auditoría del intake debe incluir la lista de slots.");
  }
  if (audit.baseLanguageCount !== 30 || audit.targetVariantCount !== 97 ||
      audit.expectedSlotCount !== 194 || audit.slots.length !== 194) {
    throw new Error("La auditoría no contiene la cobertura canónica de 30 idiomas, 97 variantes y 194 slots.");
  }

  const byLanguage = new Map(LANGUAGE_CODES.map(code => [code, []]));
  const uniqueSlots = new Set();
  for (const slot of audit.slots) {
    if (!byLanguage.has(slot.baseLanguage) || !FAMILIES.includes(slot.family) ||
        typeof slot.languageTag !== "string") {
      throw new Error("La auditoría contiene un slot fuera del catálogo admitido.");
    }
    const identity = slot.languageTag + "\u0000" + slot.family;
    if (uniqueSlots.has(identity)) throw new Error("La auditoría contiene un slot duplicado.");
    uniqueSlots.add(identity);
    byLanguage.get(slot.baseLanguage).push(slot);
  }

  let allSlots = 0;
  let receivedSlotCount = 0;
  let documentCount = 0;
  let structurallyCompleteSlotCount = 0;
  const allProjectedSlots = [];
  const languages = LANGUAGE_CODES.map(language => {
    const languageSlots = byLanguage.get(language);
    const tags = [...new Set(languageSlots.map(slot => slot.languageTag))];
    const variants = tags.map(languageTag => {
      const matching = FAMILIES.map(family => {
        const slot = languageSlots.find(item =>
          item.languageTag === languageTag && item.family === family
        );
        if (!slot) throw new Error("Falta un slot obligatorio para " + languageTag + "/" + family + ".");
        const projected = Object.freeze({
          baseLanguage: language,
          languageTag,
          family,
          status: slot.status,
          documentCount: slot.documentCount,
          meetsStructuralMinimum: slot.meetsStructuralMinimum === true,
          missingRequirements: Object.freeze([...slot.missingRequirements]),
          duplicateTextCount: slot.duplicateTextCount ?? 0,
          duplicateDocumentIdCount: slot.duplicateDocumentIdCount ?? 0,
          nextAction: slotNextAction(slot)
        });
        allProjectedSlots.push(projected);
        allSlots += 1;
        if (slot.documentCount > 0) {
          receivedSlotCount += 1;
          documentCount += slot.documentCount;
        }
        if (slot.meetsStructuralMinimum === true) structurallyCompleteSlotCount += 1;
        return projected;
      });
      return Object.freeze({
        languageTag,
        status: variantStatus(matching),
        receivedFamilyCount: matching.filter(item => item.documentCount > 0).length,
        structurallyCompleteFamilyCount: matching.filter(item => item.meetsStructuralMinimum).length,
        families: Object.freeze(matching)
      });
    });
    const slots = languageSlots;
    return Object.freeze({
      language,
      targetVariantCount: tags.length,
      receivedSlotCount: slots.filter(slot => slot.documentCount > 0).length,
      notReceivedSlotCount: slots.filter(slot => slot.status === "not-received").length,
      partialSlotCount: slots.filter(slot => slot.status === "partial").length,
      blockedSlotCount: slots.filter(slot => slot.status === "blocked").length,
      pendingHumanReviewSlotCount: slots.filter(slot => slot.status === "pending-human-review").length,
      pendingSignatureSlotCount: slots.filter(slot => slot.status === "pending-signature-verification").length,
      structurallyCompleteSlotCount: slots.filter(slot => slot.meetsStructuralMinimum === true).length,
      variantsWithNoDocuments: variants.filter(item => item.receivedFamilyCount === 0).length,
      variantsWithAnyDocuments: variants.filter(item => item.receivedFamilyCount > 0).length,
      variantsWithBothFamiliesStructurallyComplete: variants.filter(item => item.structurallyCompleteFamilyCount === 2).length,
      variants: Object.freeze(variants)
    });
  });

  if (allSlots !== 194 || languages.reduce((sum, item) => sum + item.targetVariantCount, 0) !== 97) {
    throw new Error("El reporte no pudo reconstruir los 97 tags y los 194 slots sin pérdida.");
  }

  const statusCounts = countByStatus(allProjectedSlots);
  return Object.freeze({
    schemaVersion: "1.0.0",
    report: "motor-literario/original-source-acquisition-coverage",
    reportVersion: "0.1.0",
    auditStatus: audit.status,
    baseLanguageCount: 30,
    targetVariantCount: 97,
    familyCount: 2,
    expectedSlotCount: 194,
    receivedSlotCount,
    notReceivedSlotCount: statusCounts["not-received"],
    partialSlotCount: statusCounts.partial,
    blockedSlotCount: statusCounts.blocked,
    pendingHumanReviewSlotCount: statusCounts["pending-human-review"],
    pendingSignatureSlotCount: statusCounts["pending-signature-verification"],
    structurallyCompleteSlotCount,
    documentCount,
    duplicateTextGroupCount: audit.crossSlotDuplicateTextGroupCount ?? audit.crossVariantDuplicateTextGroupCount ?? 0,
    duplicateDocumentIdGroupCount: audit.duplicateDocumentIdGroupCount ?? 0,
    variantsWithNoDocuments: languages.reduce((sum, item) => sum + item.variantsWithNoDocuments, 0),
    variantsWithAnyDocuments: languages.reduce((sum, item) => sum + item.variantsWithAnyDocuments, 0),
    variantsWithBothFamiliesStructurallyComplete: languages.reduce(
      (sum, item) => sum + item.variantsWithBothFamiliesStructurallyComplete, 0
    ),
    statusCounts: Object.freeze(statusCounts),
    languages: Object.freeze(languages),
    slots: Object.freeze(allProjectedSlots),
    sourceTextIncluded: false,
    internalIdentifiersIncluded: false,
    resourceHashesIncluded: false,
    humanAuthorshipAuthenticated: false,
    rightsReviewAuthenticated: false,
    signatureVerificationPerformed: false,
    productIntakeEligible: false,
    gateEffect: "none",
    gData30: "0/30",
    gExtract30: "0/30",
    interpretation: "BLOCKED",
    nextGlobalAction: "Aportar originales propios reales por cada variante y familia; completar preflight, revisión humana y firmas sin reutilizar textos entre variantes."
  });
}

function markdownCell(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\r", " ").replaceAll("\n", " ");
}
export function renderOriginalSourceCoverageMarkdown(report) {
  const lines = [
    "# DATA-51 — cobertura operativa de adquisición original",
    "",
    "> Informe local generado desde el preflight. No contiene manuscritos, IDs internos ni hashes; no crea ni aprueba corpus.",
    "",
    "## Resumen",
    "",
    "| Métrica | Resultado |",
    "|---|---:|",
    "| Idiomas base | " + report.baseLanguageCount + "/30 |",
    "| Variantes catalogadas | " + report.targetVariantCount + "/97 |",
    "| Espacios esperados | " + report.expectedSlotCount + " |",
    "| Espacios con documentos recibidos | " + report.receivedSlotCount + " |",
    "| Espacios sin recepción | " + report.notReceivedSlotCount + " |",
    "| Espacios parciales | " + report.partialSlotCount + " |",
    "| Espacios bloqueados | " + report.blockedSlotCount + " |",
    "| Pendientes de revisión humana | " + report.pendingHumanReviewSlotCount + " |",
    "| Pendientes de firma | " + report.pendingSignatureSlotCount + " |",
    "| Mínimo estructural alcanzado | " + report.structurallyCompleteSlotCount + " |",
    "| Documentos observados | " + report.documentCount + " |",
    "| Grupos de textos duplicados entre slots de variante/familia | " + report.duplicateTextGroupCount + " |",
    "| Grupos de documentId duplicados entre slots | " + report.duplicateDocumentIdGroupCount + " |",
    "| Variantes sin documentos | " + report.variantsWithNoDocuments + " |",
    "| Variantes con ambas familias estructuralmente completas | " + report.variantsWithBothFamiliesStructurallyComplete + " |",
    "",
    "**Puertas:** G-DATA-30 " + report.gData30 + "; G-EXTRACT-30 " + report.gExtract30 + "; interpretación " + report.interpretation + ". Este reporte no cambia ninguna puerta.",
    "",
    "## Resumen por idioma",
    "",
    "| Idioma | Variantes | Slots recibidos | Sin recepción | Parciales | Bloqueados | Revisión humana |",
    "|---|---:|---:|---:|---:|---:|---:|"
  ];
  for (const language of report.languages) {
    lines.push("| " + [
      language.language,
      language.targetVariantCount,
      language.receivedSlotCount,
      language.notReceivedSlotCount,
      language.partialSlotCount,
      language.blockedSlotCount,
      language.pendingHumanReviewSlotCount
    ].join(" | ") + " |");
  }
  lines.push(
    "",
    "## Cola exacta por variante y familia",
    "",
    "| Idioma | Variante | Familia | Estado | Documentos | Mínimo estructural | Requisitos pendientes | Acción siguiente |",
    "|---|---|---|---|---:|---|---|---|"
  );
  for (const slot of report.slots) {
    lines.push("| " + [
      slot.baseLanguage,
      slot.languageTag,
      slot.family,
      slot.status,
      slot.documentCount,
      slot.meetsStructuralMinimum ? "sí" : "no",
      slot.missingRequirements.length ? slot.missingRequirements.join("; ") : "—",
      slot.nextAction
    ].map(markdownCell).join(" | ") + " |");
  }
  lines.push(
    "",
    "## Reglas de lectura",
    "",
    "- not-received significa que no hay documentos para ese idioma/variante/familia.",
    "- partial significa que el recurso llegó, pero aún no satisface todos los controles estructurales.",
    "- blocked exige resolver el error de integridad; no se deben sobrescribir los bytes recibidos.",
    "- pending-human-review y pending-signature-verification no equivalen a admisión al producto.",
    "- Las dos familias son independientes: literatura y diálogo requieren originales propios para cada variante.",
    "- Las pruebas sintéticas, borradores asistidos por IA y traducciones de una semilla no cuentan como corpus humano original."
  );
  return lines.join("\n") + "\n";
}

export function renderOriginalSourceCoverageTsv(report) {
  const escape = value => String(value ?? "").replaceAll("\\", "\\\\").replaceAll("\t", " ").replaceAll("\r", " ").replaceAll("\n", " ");
  const lines = [
    ["baseLanguage","languageTag","family","status","documentCount","duplicateTextCount","duplicateDocumentIdCount","meetsStructuralMinimum","missingRequirements","nextAction"].join("\t")
  ];
  for (const slot of report.slots) {
    lines.push([
      slot.baseLanguage,
      slot.languageTag,
      slot.family,
      slot.status,
      slot.documentCount,
      slot.duplicateTextCount ?? 0,
      slot.duplicateDocumentIdCount ?? 0,
      slot.meetsStructuralMinimum,
      slot.missingRequirements.join("; "),
      slot.nextAction
    ].map(escape).join("\t"));
  }
  return lines.join("\n") + "\n";
}

export function parseCoverageReportArguments(argv) {
  const args = {
    projectId: null,
    workspace: DEFAULT_WORKSPACE,
    format: "markdown",
    output: null,
    help: false
  };
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (!["--project-id","--workspace","--format","--output"].includes(token)) {
      throw new Error("Argumento no reconocido: " + token);
    }
    if (seen.has(token)) throw new Error("Argumento repetido: " + token);
    seen.add(token);
    const value = argv[index + 1];
    if (typeof value !== "string" || value.length === 0 || value.startsWith("--")) {
      throw new Error("Falta el valor de " + token + ".");
    }
    index += 1;
    if (token === "--project-id") args.projectId = value;
    if (token === "--workspace") args.workspace = resolve(value);
    if (token === "--format") args.format = value;
    if (token === "--output") args.output = resolve(value);
  }
  if (!["markdown","json","tsv"].includes(args.format)) {
    throw new Error("--format debe ser markdown, json o tsv.");
  }
  if (!args.help && (typeof args.projectId !== "string" || !args.projectId.trim())) {
    throw new Error("--project-id es obligatorio.");
  }
  return Object.freeze(args);
}

function helpText() {
  return [
    "Reporte operativo de brechas del intake de originales en 30 idiomas.",
    "Uso: npm --prefix 2 run report:original-coverage -- --project-id ID [--workspace RUTA] [--format markdown|json|tsv] [--output RUTA]",
    "Incluye los 97 tags y los 194 slots (literary-corpus/dialogue-corpus).",
    "No modifica el staging ni imprime texto fuente, IDs internos o hashes.",
    "La salida a --output es exclusiva: no sobrescribe archivos existentes.",
    "Estados de auditoría: el código de salida conserva los códigos del preflight."
  ].join("\n");
}

export async function main(argv = process.argv.slice(2), io = process) {
  const args = parseCoverageReportArguments(argv);
  if (args.help) {
    io.stdout.write(helpText() + "\n");
    return 0;
  }
  const audit = await auditOriginalSourceIntake({
    projectId: args.projectId,
    workspace: args.workspace
  });
  const report = buildOriginalSourceCoverageReport(audit);
  const output = args.format === "json"
    ? JSON.stringify(report, null, 2) + "\n"
    : args.format === "tsv"
      ? renderOriginalSourceCoverageTsv(report)
      : renderOriginalSourceCoverageMarkdown(report);

  if (args.output) {
    await mkdir(dirname(args.output), { recursive: true });
    const handle = await open(args.output, "wx", 0o600);
    try {
      await handle.writeFile(output, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    io.stdout.write(JSON.stringify({
      report: report.report,
      auditStatus: report.auditStatus,
      format: args.format,
      expectedSlotCount: report.expectedSlotCount,
      receivedSlotCount: report.receivedSlotCount,
      notReceivedSlotCount: report.notReceivedSlotCount,
      output: args.output
    }) + "\n");
  } else {
    io.stdout.write(output);
  }
  return auditExitCode(audit);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => {
    process.exitCode = code;
  }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido del reporte.") + "\n");
    process.exitCode = 1;
  });
}
