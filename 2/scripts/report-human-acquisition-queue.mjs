#!/usr/bin/env node
/**
 * DATA-149 — exporta una cola accionable de recepción humana original.
 *
 * El informe deriva exclusivamente del preflight privado. No crea obras,
 * autores, revisores, firmas ni evidencia; no incluye contenido, IDs ni hashes.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditOriginalSourceIntake } from "./audit-original-source-intake.mjs";
import { DEFAULT_SOURCE_INTAKE_WORKSPACE } from "./source-intake-workspace-path.mjs";

export const DEFAULT_WORKSPACE = DEFAULT_SOURCE_INTAKE_WORKSPACE;
const FAMILIES = Object.freeze(["literary-corpus", "dialogue-corpus"]);
const PARTITIONS = Object.freeze(["development", "validation", "test"]);

const ACTIONS = Object.freeze({
  "not-received": "receive-three-original-human-authored-documents",
  partial: "complete-document-source-and-structural-minimum",
  blocked: "resolve-integrity-or-provenance-blocker",
  "pending-human-review": "complete-independent-human-language-rights-and-privacy-review",
  "pending-signature-verification": "verify-creator-and-reviewer-ed25519-signatures"
});

const STATUS_ORDER = Object.freeze(Object.keys(ACTIONS));
const STATUS_PRIORITY = Object.freeze([
  "blocked", "partial", "not-received", "pending-human-review", "pending-signature-verification"
]);

function fail(message) {
  throw new Error("DATA-149 cola de adquisición humana: " + message);
}
function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/u.test(text) ? '"' + text.replace(/"/gu, '""') + '"' : text;
}
function compareCanonicalText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}
function percent(numerator, denominator) {
  if (!Number.isSafeInteger(numerator) || numerator < 0 ||
      !Number.isSafeInteger(denominator) || denominator <= 0 || numerator > denominator) {
    fail("no se puede calcular un porcentaje con contadores inconsistentes.");
  }
  return Number(((numerator / denominator) * 100).toFixed(2));
}

export function createHumanAcquisitionQueue(auditReport) {
  if (!auditReport || auditReport.audit !== "motor-literario/original-source-intake-preflight" ||
      !Array.isArray(auditReport.slots) || !Array.isArray(auditReport.languages) ||
      auditReport.expectedSlotCount !== 194 || auditReport.slots.length !== 194 ||
      auditReport.baseLanguageCount !== 30 || auditReport.targetVariantCount !== 97) {
    throw new TypeError("Se requiere el informe original de preflight con 30 idiomas, 97 tags y 194 slots.");
  }

  const rows = auditReport.slots.map(slot => {
    if (!slot || typeof slot.baseLanguage !== "string" || !slot.baseLanguage.trim() ||
        typeof slot.languageTag !== "string" || !slot.languageTag.trim() ||
        !FAMILIES.includes(slot.family) || !Object.hasOwn(ACTIONS, slot.status) ||
        !Number.isSafeInteger(slot.documentCount) || slot.documentCount < 0 ||
        typeof slot.meetsStructuralMinimum !== "boolean") {
      fail("el preflight contiene un slot fuera del esquema esperado.");
    }
    return Object.freeze({
      baseLanguage: slot.baseLanguage,
      languageTag: slot.languageTag,
      family: slot.family,
      status: slot.status,
      diagnosticCode: slot.diagnosticCode ?? "none",
      recommendedAction: slot.recommendedAction ?? "none",
      documentsReceived: slot.documentCount,
      minimumOriginalDocuments: 3,
      minimumDistinctSources: 3,
      minimumDistinctSourceOwners: 2,
      minimumGenres: 2,
      requiredPartitions: Object.freeze([...PARTITIONS]),
      nextAction: slot.status === "blocked" &&
        slot.recommendedAction === "manual-review-preserve-files"
        ? "preserve-intake-files-and-request-manual-recovery-review"
        : ACTIONS[slot.status],
      meetsStructuralMinimum: slot.meetsStructuralMinimum
    });
  }).sort((a, b) =>
    compareCanonicalText(a.baseLanguage, b.baseLanguage) ||
    compareCanonicalText(a.languageTag, b.languageTag) ||
    compareCanonicalText(a.family, b.family)
  );

  // Reconcilia el inventario exacto antes de publicar métricas agregadas:
  // 97 tags únicos, cada uno con una ranura por familia, sin huecos/duplicados.
  const slotKeys = new Set();
  const tags = new Map();
  for (const row of rows) {
    const slotKey = row.languageTag + "\\u0000" + row.family;
    if (slotKeys.has(slotKey)) fail("el preflight duplica una combinación tag/familia.");
    slotKeys.add(slotKey);
    const tag = tags.get(row.languageTag) ?? { baseLanguage: row.baseLanguage, rows: [] };
    if (tag.baseLanguage !== row.baseLanguage) fail("un tag está asociado a más de un idioma base.");
    tag.rows.push(row);
    tags.set(row.languageTag, tag);
  }
  if (tags.size !== 97 || slotKeys.size !== 194) {
    fail("el preflight no cubre exactamente los 97 tags y 194 ranuras.");
  }
  for (const [languageTag, tag] of tags) {
    const families = new Set(tag.rows.map(row => row.family));
    if (tag.rows.length !== 2 || families.size !== 2 ||
        !FAMILIES.every(family => families.has(family))) {
      fail("el tag " + languageTag + " no contiene exactamente las dos familias requeridas.");
    }
  }

  const languageCodes = auditReport.languages.map(item => item?.language);
  if (languageCodes.length !== 30 || new Set(languageCodes).size !== 30 ||
      languageCodes.some(code => typeof code !== "string" || !code.trim())) {
    fail("el preflight no declara exactamente los 30 idiomas base únicos.");
  }
  languageCodes.sort(compareCanonicalText);
  const tagBaseLanguages = new Set([...tags.values()].map(item => item.baseLanguage));
  if (tagBaseLanguages.size !== 30 || languageCodes.some(code => !tagBaseLanguages.has(code))) {
    fail("los idiomas base del resumen no coinciden con las 97 variantes recibidas.");
  }

  const byStatus = Object.fromEntries(STATUS_ORDER.map(status => [status, 0]));
  const byFamily = {};
  for (const family of FAMILIES) byFamily[family] = { slots: 0, received: 0, notReceived: 0, blocked: 0, pendingHumanReview: 0, pendingSignature: 0, partial: 0 };
  for (const row of rows) {
    byStatus[row.status] += 1;
    const item = byFamily[row.family];
    item.slots += 1;
    if (row.documentsReceived > 0) item.received += 1;
    if (row.status === "not-received") item.notReceived += 1;
    if (row.status === "blocked") item.blocked += 1;
    if (row.status === "pending-human-review") item.pendingHumanReview += 1;
    if (row.status === "pending-signature-verification") item.pendingSignature += 1;
    if (row.status === "partial") item.partial += 1;
  }

  const tagProgress = [...tags.entries()].map(([languageTag, tag]) => {
    const familyRows = tag.rows;
    const statusCounts = Object.fromEntries(STATUS_ORDER.map(status => [status, 0]));
    for (const row of familyRows) statusCounts[row.status] += 1;
    const nextActionStatus = STATUS_PRIORITY.find(status => statusCounts[status] > 0);
    const tagStatus = statusCounts.blocked > 0 ? "blocked"
      : statusCounts.partial > 0 || statusCounts["not-received"] === 1 ? "partial"
      : statusCounts["not-received"] === 2 ? "not-received"
      : statusCounts["pending-human-review"] > 0 ? "pending-human-review"
      : "pending-signature-verification";
    const families = FAMILIES.map(family => {
      const row = familyRows.find(item => item.family === family);
      return Object.freeze({
        family,
        status: row.status,
        diagnosticCode: row.diagnosticCode,
        recommendedAction: row.recommendedAction,
        documentsReceived: row.documentsReceived,
        meetsStructuralMinimum: row.meetsStructuralMinimum,
        nextAction: row.nextAction
      });
    });
    return Object.freeze({
      baseLanguage: tag.baseLanguage,
      languageTag,
      familySlotCount: 2,
      receivedSlotCount: familyRows.filter(row => row.documentsReceived > 0).length,
      documentsReceived: familyRows.reduce((sum, row) => sum + row.documentsReceived, 0),
      structurallyCompleteFamilyCount: familyRows.filter(row => row.meetsStructuralMinimum).length,
      notReceivedFamilyCount: statusCounts["not-received"],
      partialFamilyCount: statusCounts.partial,
      blockedFamilyCount: statusCounts.blocked,
      pendingHumanReviewFamilyCount: statusCounts["pending-human-review"],
      pendingSignatureFamilyCount: statusCounts["pending-signature-verification"],
      slotReceiptPercent: percent(familyRows.filter(row => row.documentsReceived > 0).length, familyRows.length),
      structuralCompletionPercent: percent(familyRows.filter(row => row.meetsStructuralMinimum).length, familyRows.length),
      humanReviewPendingPercent: percent(statusCounts["pending-human-review"], familyRows.length),
      signaturePendingPercent: percent(statusCounts["pending-signature-verification"], familyRows.length),
      status: tagStatus,
      diagnosticCount: familyRows.filter(row => row.diagnosticCode !== "none").length,
      diagnosticCodes: Object.freeze([...new Set(familyRows
        .map(row => row.diagnosticCode)
        .filter(code => code !== "none"))].sort(compareCanonicalText)),
      nextAction: familyRows.find(row =>
        row.status === "blocked" &&
        row.recommendedAction === "manual-review-preserve-files"
      )?.nextAction ?? ACTIONS[nextActionStatus],
      byStatus: Object.freeze(statusCounts),
      families: Object.freeze(families),
    });
  }).sort((a, b) =>
    compareCanonicalText(a.baseLanguage, b.baseLanguage) ||
    compareCanonicalText(a.languageTag, b.languageTag)
  );

  const aggregate = {
    receivedSlotCount: rows.filter(row => row.documentsReceived > 0).length,
    notReceivedSlotCount: byStatus["not-received"],
    blockedSlotCount: byStatus.blocked,
    partialSlotCount: byStatus.partial,
    pendingHumanReviewSlotCount: byStatus["pending-human-review"],
    pendingSignatureSlotCount: byStatus["pending-signature-verification"],
    structurallyCompleteSlotCount: rows.filter(row => row.meetsStructuralMinimum).length,
    documentCount: rows.reduce((sum, row) => sum + row.documentsReceived, 0)
  };
  for (const [field, actual] of Object.entries(aggregate)) {
    if (auditReport[field] !== actual) {
      fail("el contador agregado " + field + " no concilia con las 194 ranuras.");
    }
  }

  const languageProgress = languageCodes.map(language => {
    const items = tagProgress.filter(item => item.baseLanguage === language);
    return Object.freeze({
      baseLanguage: language,
      targetVariantCount: items.length,
      receivedSlotCount: items.reduce((sum, item) => sum + item.receivedSlotCount, 0),
      notReceivedSlotCount: items.reduce((sum, item) => sum + item.notReceivedFamilyCount, 0),
      blockedSlotCount: items.reduce((sum, item) => sum + item.blockedFamilyCount, 0),
      pendingHumanReviewCount: items.reduce((sum, item) => sum + item.pendingHumanReviewFamilyCount, 0),
      pendingSignatureCount: items.reduce((sum, item) => sum + item.pendingSignatureFamilyCount, 0),
      partialSlotCount: items.reduce((sum, item) => sum + item.partialFamilyCount, 0),
      documentCount: items.reduce((sum, item) => sum + item.documentsReceived, 0),
      slotReceiptPercent: percent(items.reduce((sum, item) => sum + item.receivedSlotCount, 0), items.length * 2),
      structuralCompletionPercent: percent(items.reduce((sum, item) => sum + item.structurallyCompleteFamilyCount, 0), items.length * 2),
      humanReviewPendingPercent: percent(items.reduce((sum, item) => sum + item.pendingHumanReviewFamilyCount, 0), items.length * 2),
      signaturePendingPercent: percent(items.reduce((sum, item) => sum + item.pendingSignatureFamilyCount, 0), items.length * 2)
    });
  });
  for (const family of FAMILIES) Object.freeze(byFamily[family]);
  Object.freeze(byFamily);
  Object.freeze(byStatus);
  Object.freeze(rows);
  Object.freeze(tagProgress);
  Object.freeze(languageProgress);

  const missing = rows.filter(row => row.status === "not-received");
  return Object.freeze({
    schemaVersion: "1.1.0",
    reportId: "AREA2-DATA149-HUMAN-ACQUISITION-ACTION-QUEUE",
    reportRevision: "DATA-150-exact-tag-progress",
    sourceAuditVersion: auditReport.version,
    projectId: auditReport.projectId,
    status: auditReport.status,
    baseLanguageCount: 30,
    targetVariantCount: 97,
    familyCount: 2,
    expectedSlotCount: 194,
    receivedSlotCount: auditReport.receivedSlotCount,
    notReceivedSlotCount: auditReport.notReceivedSlotCount,
    blockedSlotCount: auditReport.blockedSlotCount,
    pendingHumanReviewSlotCount: auditReport.pendingHumanReviewSlotCount,
    pendingSignatureSlotCount: auditReport.pendingSignatureSlotCount,
    documentCount: auditReport.documentCount,
    progress: Object.freeze({
      slotReceiptPercent: percent(aggregate.receivedSlotCount, 194),
      structuralCompletionPercent: percent(aggregate.structurallyCompleteSlotCount, 194),
      humanReviewPendingPercent: percent(aggregate.pendingHumanReviewSlotCount, 194),
      signaturePendingPercent: percent(aggregate.pendingSignatureSlotCount, 194),
      denominatorSlotCount: 194
    }),
    byStatus,
    byFamily,
    languageProgress,
    tagProgress,
    rows,
    privacy: Object.freeze({
      sourceTextIncluded: false,
      documentIdsIncluded: false,
      sourceHashesIncluded: false,
      sourcePathsIncluded: false,
      authorIdentitiesIncluded: false,
      reviewerIdentitiesIncluded: false
    }),
    gates: Object.freeze({
      humanAuthorshipAuthenticated: false,
      rightsReviewAuthenticated: false,
      signatureVerificationPerformed: false,
      productIntakeEligible: false,
      gData30Effect: "none",
      gExtract30Effect: "none",
      comprehension30: "BLOCKED"
    }),
    nextMilestone: missing.length === 194
      ? "obtain and stage the first independently authored submissions; prioritize base-language tags then regional tags"
      : "advance each received slot through independent review and Ed25519 verification"
  });
}

export function renderHumanAcquisitionQueueCsv(queue) {
  const header = [
    "baseLanguage", "languageTag", "family", "status", "diagnosticCode",
    "recommendedAction", "documentsReceived", "minimumOriginalDocuments",
    "minimumDistinctSources", "minimumDistinctSourceOwners", "minimumGenres",
    "requiredPartitions", "nextAction", "meetsStructuralMinimum"
  ];
  const rows = queue.rows.map(row => [
    row.baseLanguage, row.languageTag, row.family, row.status, row.diagnosticCode,
    row.recommendedAction, row.documentsReceived, row.minimumOriginalDocuments,
    row.minimumDistinctSources, row.minimumDistinctSourceOwners, row.minimumGenres,
    row.requiredPartitions.join("|"), row.nextAction, row.meetsStructuralMinimum
  ]);
  return [header, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function renderHumanAcquisitionTagProgressCsv(queue) {
  const header = [
    "baseLanguage", "languageTag", "status", "familySlotCount", "receivedSlotCount",
    "documentsReceived", "structurallyCompleteFamilyCount", "slotReceiptPercent",
    "structuralCompletionPercent", "humanReviewPendingPercent", "signaturePendingPercent",
    "notReceivedFamilyCount", "partialFamilyCount", "blockedFamilyCount",
    "pendingHumanReviewFamilyCount", "pendingSignatureFamilyCount", "diagnosticCount",
    "diagnosticCodes", "nextAction"
  ];
  const rows = queue.tagProgress.map(item => [
    item.baseLanguage, item.languageTag, item.status, item.familySlotCount,
    item.receivedSlotCount, item.documentsReceived, item.structurallyCompleteFamilyCount,
    item.slotReceiptPercent, item.structuralCompletionPercent, item.humanReviewPendingPercent,
    item.signaturePendingPercent, item.notReceivedFamilyCount, item.partialFamilyCount,
    item.blockedFamilyCount, item.pendingHumanReviewFamilyCount,
    item.pendingSignatureFamilyCount, item.diagnosticCount,
    item.diagnosticCodes.join("|"), item.nextAction
  ]);
  return [header, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

function parseArguments(argv) {
  const args = {
    workspace: DEFAULT_WORKSPACE,
    projectId: null,
    format: "json",
    output: null,
    help: false
  };
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (key === "--help" || key === "-h") { args.help = true; continue; }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) fail("falta el valor de " + key + ".");
    if (key === "--workspace") args.workspace = resolve(value);
    else if (key === "--project-id") args.projectId = value;
    else if (key === "--format") args.format = value;
    else if (key === "--output") args.output = resolve(value);
    else fail("opción no reconocida: " + key + ".");
    index += 1;
  }
  if (args.help) return args;
  if (typeof args.projectId !== "string" || !args.projectId.trim() || args.projectId.length > 256) {
    fail("--project-id es obligatorio.");
  }
  if (!["json", "csv", "tag-csv"].includes(args.format)) fail("--format debe ser json, csv o tag-csv.");
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-149 — exporta la cola de recepción humana real desde el workspace privado.\n" +
      "npm --prefix 2 run report:human-acquisition-queue -- --project-id ID [--workspace PATH] [--format json|csv|tag-csv] [--output PATH]\n" +
      "tag-csv produce una fila agregada por cada uno de los 97 tags exactos.\n" +
      "La cola no incluye manuscritos, IDs, hashes, autores ni revisores. No crea contenido ni abre gates.\n"
    );
    return 0;
  }
  const audit = await auditOriginalSourceIntake({
    workspace: args.workspace,
    projectId: args.projectId
  });
  const queue = createHumanAcquisitionQueue(audit);
  const output = args.format === "csv"
    ? renderHumanAcquisitionQueueCsv(queue)
    : args.format === "tag-csv"
      ? renderHumanAcquisitionTagProgressCsv(queue)
      : JSON.stringify(queue, null, 2) + "\n";
  if (args.output) {
    await mkdir(dirname(args.output), { recursive: true, mode: 0o700 });
    await writeFile(args.output, output, { encoding: "utf8", flag: "wx", mode: 0o600 });
    process.stdout.write(JSON.stringify({
      reportId: queue.reportId,
      format: args.format,
      output: args.output,
      expectedSlotCount: queue.expectedSlotCount,
      receivedSlotCount: queue.receivedSlotCount,
      notReceivedSlotCount: queue.notReceivedSlotCount,
      blockedSlotCount: queue.blockedSlotCount,
      progress: queue.progress,
      productIntakeEligible: false
    }) + "\n");
  } else {
    process.stdout.write(output);
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
