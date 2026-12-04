#!/usr/bin/env node
/**
 * Revisión humana doble de los léxicos originales del proyecto.
 * Cada revisión queda ligada al SHA-256 del recurso y de la línea fuente.
 * El consenso y la adjudicación nunca aprueban ni integran datos automáticamente.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateLanguageDataPackageManifest } from "../dist/language-data-package.js";
import { validateLanguageLexiconJsonl } from "../dist/language-lexicon-jsonl.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_ROOT = resolve(ROOT, "data/own-language-packs");
const OUTPUT = resolve(DATA_ROOT, "reviews/lexicon-review-kit-v0.1.0");
const LANGUAGE_COUNT = 30;
const REVIEW_KEYS = new Set([
  "recordType", "schemaVersion", "reviewItemId", "baseLanguage", "variantTag",
  "resourceId", "resourceSha256", "sourceEntrySha256", "reviewerReference",
  "competenceEvidenceReference", "reviewedAt", "independenceDeclaration",
  "decision", "suggestedLemma", "suggestedPartOfSpeech", "suggestedGlossEs",
  "suggestedDefinitionEs", "reason", "reviewEvidenceReference"
]);
const ADJUDICATION_KEYS = new Set([
  "recordType", "schemaVersion", "reviewItemId", "baseLanguage", "variantTag",
  "resourceId", "resourceSha256", "sourceEntrySha256", "adjudicatorReference",
  "competenceEvidenceReference", "adjudicatedAt", "outcome", "suggestedLemma",
  "suggestedPartOfSpeech", "suggestedGlossEs", "suggestedDefinitionEs",
  "reason", "evidenceReference"
]);
const REF = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const sha = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const fail = (message) => { throw new Error(message); };
const validText = (value, max) => typeof value === "string" &&
  value.length > 0 && value.length <= max && value.trim() === value &&
  !/[\u0000-\u001f\u007f]/u.test(value);
const validRef = (value) => typeof value === "string" && REF.test(value) &&
  !/^(?:pending|todo|placeholder|example):/iu.test(value);
const validUtc = (value) => typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(Date.parse(value)).toISOString() === value;
const inside = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};

function parseJsonl(text, label) {
  if (typeof text !== "string" || !text.length || !text.endsWith("\n")) {
    fail(label + " debe ser JSONL no vacío y terminar en LF.");
  }
  return text.slice(0, -1).split("\n").map((line, index) => {
    if (!line) fail(label + " contiene líneas vacías.");
    let value;
    try { value = JSON.parse(line); }
    catch { fail(label + " contiene JSON inválido en línea " + (index + 1) + "."); }
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      fail(label + " línea " + (index + 1) + " no es un objeto.");
    }
    return { line, value, lineNumber: index + 1 };
  });
}

export function buildLexiconReviewKit({ packages, expectedLanguageCount = LANGUAGE_COUNT }) {
  if (!Array.isArray(packages) || !Number.isSafeInteger(expectedLanguageCount) ||
      expectedLanguageCount < 1 || packages.length !== expectedLanguageCount) {
    fail("El kit requiere exactamente " + expectedLanguageCount + " paquetes de idioma.");
  }
  const languages = new Set();
  const templates = [];
  const sourceResources = [];
  const languageCounts = new Map();
  const resourceCounts = new Map();
  let existingApprovedEntryCount = 0;

  for (const item of packages) {
    const baseLanguage = item?.baseLanguage;
    const manifest = item?.manifest;
    if (typeof baseLanguage !== "string" || languages.has(baseLanguage) ||
        !manifest || manifest.baseLanguage !== baseLanguage || !Array.isArray(manifest.resources)) {
      fail("Paquete duplicado o manifiesto inconsistente: " + String(baseLanguage));
    }
    languages.add(baseLanguage);
    const manifestResult = validateLanguageDataPackageManifest(manifest);
    if (manifestResult.status !== "valid") {
      fail("Manifiesto inválido para " + baseLanguage + ": " + manifestResult.error.code);
    }
    languageCounts.set(baseLanguage, {
      entryCount: 0, pendingEntryCount: 0, reviewSlotsRequired: 0, reviewSlotsFilled: 0
    });

    const resources = (item.resources ?? []).filter((resource) => resource?.family === "lexicon");
    const manifestLexicons = manifest.resources.filter((resource) => resource.family === "lexicon");
    if (resources.length !== manifestLexicons.length) {
      fail("Faltan recursos léxicos cargados para " + baseLanguage + ".");
    }
    const loadedIds = new Set(resources.map((resource) => resource.resourceId));
    if (loadedIds.size !== resources.length ||
        manifestLexicons.some((resource) => !loadedIds.has(resource.resourceId))) {
      fail("Los recursos cargados no corresponden al manifiesto de " + baseLanguage + ".");
    }

    for (const resource of resources) {
      const metadata = manifestLexicons.find((candidate) => candidate.resourceId === resource.resourceId);
      if (!metadata || metadata.format !== "jsonl" || typeof resource.content !== "string") {
        fail("Recurso léxico no JSONL o sin contenido: " + String(resource.resourceId));
      }
      if (Buffer.byteLength(resource.content, "utf8") !== metadata.byteLength ||
          sha(resource.content) !== metadata.sha256 ||
          (resource.sha256 !== undefined && resource.sha256 !== metadata.sha256)) {
        fail("ByteLength o SHA-256 no coincide para " + baseLanguage + "/" + resource.resourceId + ".");
      }
      const parsed = validateLanguageLexiconJsonl({
        text: resource.content,
        baseLanguage,
        targetVariantTags: metadata.variantTags
      });
      if (parsed.status !== "valid") {
        fail("JSONL léxico inválido " + resource.resourceId + ": " + parsed.error.code);
      }
      const lines = parseJsonl(resource.content, resource.resourceId);
      if (lines.length !== parsed.entries.length) fail("El conteo de líneas no coincide en " + resource.resourceId + ".");

      sourceResources.push({
        baseLanguage,
        resourceId: metadata.resourceId,
        relativePath: metadata.relativePath,
        byteLength: metadata.byteLength,
        sha256: metadata.sha256,
        entryCount: lines.length,
        variantTags: [...metadata.variantTags]
      });
      resourceCounts.set(metadata.resourceId, {
        baseLanguage, entryCount: 0, pendingEntryCount: 0,
        reviewSlotsRequired: 0, reviewSlotsFilled: 0
      });

      for (const row of lines) {
        const entry = row.value;
        if (entry.reviewStatus === "approved-native-speaker-review") {
          existingApprovedEntryCount++;
          continue;
        }
        if (entry.reviewStatus !== "pending-native-speaker-review") {
          fail("Estado de revisión de léxico no reconocido en " + entry.entryId + ".");
        }
        const reviewItemId = baseLanguage + "/" + metadata.resourceId + "/" + entry.entryId;
        templates.push(Object.freeze({
          recordType: "lexicon-human-review-template",
          schemaVersion: "1.0.0",
          reviewItemId,
          baseLanguage,
          variantTag: entry.variantTag,
          resourceId: metadata.resourceId,
          resourceRelativePath: metadata.relativePath,
          resourceSha256: metadata.sha256,
          sourceEntrySha256: sha(row.line),
          sourceLineNumber: row.lineNumber,
          entry: Object.freeze({
            entryId: entry.entryId,
            conceptId: entry.conceptId,
            languageTag: entry.languageTag,
            variantTag: entry.variantTag,
            lemma: entry.lemma,
            partOfSpeech: entry.partOfSpeech,
            glossEs: entry.glossEs,
            definitionEs: entry.definitionEs,
            ...(entry.semanticScopeEs === undefined ? {} : { semanticScopeEs: entry.semanticScopeEs })
          }),
          requiredIndependentReviewerCount: 2,
          reviewerSlots: Object.freeze([
            Object.freeze({ slotId: "reviewer-1", state: "awaiting-human-review" }),
            Object.freeze({ slotId: "reviewer-2", state: "awaiting-human-review" })
          ]),
          reviewRequirements: Object.freeze({
            decisionCodes: Object.freeze(["accept", "revise", "reject"]),
            requireIndependenceDeclaration: true,
            requireCompetenceEvidenceReference: true,
            requireReviewEvidenceReference: true,
            timestampFormat: "YYYY-MM-DDTHH:mm:ss.sssZ",
            noPersonalIdentifiers: true,
            correctionsAreSuggestionsOnly: true
          }),
          authorship: entry.authorship,
          sourcePolicy: entry.sourcePolicy,
          initialReviewStatus: entry.reviewStatus,
          packageIntegration: false,
          gData30Effect: "none"
        }));
        const lang = languageCounts.get(baseLanguage);
        lang.entryCount++;
        lang.pendingEntryCount++;
        lang.reviewSlotsRequired += 2;
        const resourceCount = resourceCounts.get(metadata.resourceId);
        resourceCount.entryCount++;
        resourceCount.pendingEntryCount++;
        resourceCount.reviewSlotsRequired += 2;
      }
    }
  }

  if (languages.size !== expectedLanguageCount) fail("El kit no cubre idiomas únicos.");
  templates.sort((a, b) => a.baseLanguage.localeCompare(b.baseLanguage) ||
    a.resourceId.localeCompare(b.resourceId) || a.reviewItemId.localeCompare(b.reviewItemId));
  sourceResources.sort((a, b) => a.baseLanguage.localeCompare(b.baseLanguage) ||
    a.resourceId.localeCompare(b.resourceId));
  const text = templates.map((item) => JSON.stringify(item)).join("\n") +
    (templates.length ? "\n" : "");
  const registry = Object.freeze({
    schemaVersion: "1.0.0",
    kitId: "project-lexicon-human-review-kit-v0.1.0",
    status: "empty-review-template",
    sourceRegistryId: "OWN-LANGUAGE-PACKS-30",
    sourceLanguageCount: languages.size,
    sourceResourceCount: sourceResources.length,
    sourceResources: Object.freeze(sourceResources),
    pendingEntryCount: templates.length,
    existingApprovedEntryCount,
    requiredIndependentReviewersPerEntry: 2,
    reviewerSlotsRequired: templates.length * 2,
    reviewerSlotsFilled: 0,
    templateFile: "review-templates.jsonl",
    templateFileByteLength: Buffer.byteLength(text, "utf8"),
    templateFileSha256: sha(text),
    packageIntegration: false,
    gData30Effect: "none",
    notice: "Empty slots are not human reviews. Consensus and adjudication do not approve or integrate entries."
  });
  const byLanguage = [...languageCounts].map(([baseLanguage, value]) => ({
    baseLanguage, ...value
  }));
  const byResource = [...resourceCounts].map(([resourceId, value]) => ({
    resourceId, ...value
  }));
  return Object.freeze({
    templates: Object.freeze(templates),
    text,
    registry,
    coverageByLanguage: Object.freeze(byLanguage),
    coverageByResource: Object.freeze(byResource)
  });
}

function validateDecisionFields(record, decisionField) {
  const decision = record[decisionField];
  const suggestions = ["suggestedLemma", "suggestedPartOfSpeech", "suggestedGlossEs", "suggestedDefinitionEs"];
  if (!["accept", "revise", "reject"].includes(decision)) fail("Decisión léxica inválida.");
  if (decision === "accept" &&
      (suggestions.some((key) => record[key] !== undefined) || record.reason !== undefined)) {
    fail("accept no puede alterar ni sugerir cambios al contenido fuente.");
  }
  if (decision === "revise" &&
      (!suggestions.some((key) => record[key] !== undefined) ||
       suggestions.some((key) => record[key] !== undefined &&
         !validText(record[key], key === "suggestedDefinitionEs" ? 4096 : 512)) ||
       !validText(record.reason, 4000))) {
    fail("revise requiere al menos una sugerencia y una razón.");
  }
  if (decision === "reject" &&
      (suggestions.some((key) => record[key] !== undefined) || !validText(record.reason, 4000))) {
    fail("reject requiere una razón y no admite sugerencias de sustitución.");
  }
  return Object.freeze({
    decision,
    suggestions: Object.freeze(Object.fromEntries(
      suggestions.filter((key) => record[key] !== undefined).map((key) => [key, record[key]])
    )),
    reason: record.reason
  });
}

function validateIdentity(row, sample, kind) {
  for (const key of ["reviewItemId", "baseLanguage", "variantTag", "resourceId", "resourceSha256", "sourceEntrySha256"]) {
    const expected = sample[key];
    if (row[key] !== expected) fail(kind + " no corresponde a la entrada/hash esperado: " + key + ".");
  }
}
function parseReview(row, sample) {
  if (!row || typeof row !== "object" || Array.isArray(row) ||
      Object.keys(row).some((key) => !REVIEW_KEYS.has(key))) {
    fail("La revisión contiene campos inesperados.");
  }
  validateIdentity(row, sample, "La revisión");
  if (row.recordType !== "review" || row.schemaVersion !== "1.0.0" ||
      !validRef(row.reviewerReference) || !validRef(row.competenceEvidenceReference) ||
      !validRef(row.reviewEvidenceReference) || !validUtc(row.reviewedAt) ||
      row.independenceDeclaration !== true) {
    fail("Faltan referencias opacas reales, independencia o fecha UTC de la revisión.");
  }
  return Object.freeze({
    reviewerReference: row.reviewerReference,
    ...validateDecisionFields(row, "decision")
  });
}
function parseAdjudication(row, sample, reviews) {
  if (!row || typeof row !== "object" || Array.isArray(row) ||
      Object.keys(row).some((key) => !ADJUDICATION_KEYS.has(key))) {
    fail("La adjudicación contiene campos inesperados.");
  }
  validateIdentity(row, sample, "La adjudicación");
  if (row.recordType !== "adjudication" || row.schemaVersion !== "1.0.0" ||
      !validRef(row.adjudicatorReference) || !validRef(row.competenceEvidenceReference) ||
      !validRef(row.evidenceReference) || !validUtc(row.adjudicatedAt) ||
      !validText(row.reason, 4000)) {
    fail("La adjudicación requiere referencia, evidencia, razón y fecha UTC válidas.");
  }
  if (reviews.some((review) => review.reviewerReference === row.adjudicatorReference)) {
    fail("El adjudicador debe ser distinto de ambos revisores.");
  }
  const decisionInput = row.outcome === "accept" ? { ...row, reason: undefined } : row;
  return Object.freeze({
    adjudicatorReference: row.adjudicatorReference,
    ...validateDecisionFields(decisionInput, "outcome")
  });
}
function parseRows(text, label) {
  if (text === "" || text === undefined) return [];
  if (typeof text !== "string" || !text.endsWith("\n")) fail(label + " debe ser JSONL y terminar en LF.");
  return text.slice(0, -1).split("\n").map((line, index) => {
    if (!line) fail(label + " contiene una línea vacía.");
    try { return JSON.parse(line); }
    catch { fail(label + " JSON inválido en línea " + (index + 1) + "."); }
  });
}
function sameDecision(a, b) {
  return a.decision === b.decision &&
    JSON.stringify(a.suggestions) === JSON.stringify(b.suggestions) &&
    (a.decision === "accept" || a.reason === b.reason);
}

export function auditLexiconReviews({
  packages, expectedLanguageCount = LANGUAGE_COUNT, reviewsText = "", adjudicationsText = ""
}) {
  const kit = buildLexiconReviewKit({ packages, expectedLanguageCount });
  const samples = new Map(kit.templates.map((item) => [item.reviewItemId, item]));
  const reviews = new Map();
  const adjudications = new Map();
  for (const row of parseRows(reviewsText, "reviews.jsonl")) {
    const sample = samples.get(row?.reviewItemId);
    if (!sample) fail("Revisión de entrada desconocida: " + String(row?.reviewItemId));
    const value = parseReview(row, sample);
    const group = reviews.get(sample.reviewItemId) ?? [];
    if (group.some((item) => item.reviewerReference === value.reviewerReference) || group.length >= 2) {
      fail("Revisor duplicado o más de dos revisiones para " + sample.reviewItemId + ".");
    }
    group.push(value);
    reviews.set(sample.reviewItemId, group);
  }
  for (const row of parseRows(adjudicationsText, "adjudications.jsonl")) {
    const key = row?.reviewItemId;
    if (adjudications.has(key)) fail("Adjudicación duplicada: " + String(key));
    adjudications.set(key, row);
  }

  const languages = new Map(kit.coverageByLanguage.map((item) => [item.baseLanguage, {
    ...item, reviewSlotsFilled: 0, consensusAcceptedCount: 0,
    adjudicationRequiredCount: 0, adjudicatedAwaitingProjectAcceptanceCount: 0,
    awaitingTwoReviewersCount: 0
  }]));
  const resources = new Map(kit.coverageByResource.map((item) => [item.resourceId, {
    ...item, reviewSlotsFilled: 0, consensusAcceptedCount: 0,
    adjudicationRequiredCount: 0, adjudicatedAwaitingProjectAcceptanceCount: 0,
    awaitingTwoReviewersCount: 0
  }]));
  const details = [];
  let consensusAcceptedCount = 0, adjudicationRequiredCount = 0;
  let adjudicatedAwaitingProjectAcceptanceCount = 0, awaitingTwoReviewersCount = 0;
  let rejectedConsensusCount = 0, revisionConsensusCount = 0;

  for (const sample of kit.templates) {
    const group = reviews.get(sample.reviewItemId) ?? [];
    const language = languages.get(sample.baseLanguage);
    const resource = resources.get(sample.resourceId);
    language.reviewSlotsFilled += group.length;
    resource.reviewSlotsFilled += group.length;
    let status = group.length === 0 ? "awaiting-two-independent-reviews" :
      group.length === 1 ? "awaiting-second-independent-review" : "two-reviewer-consensus-awaiting-project-acceptance";
    if (group.length < 2) {
      awaitingTwoReviewersCount++;
      language.awaitingTwoReviewersCount++;
      resource.awaitingTwoReviewersCount++;
    } else if (sameDecision(group[0], group[1])) {
      if (group[0].decision === "accept") {
        consensusAcceptedCount++;
        language.consensusAcceptedCount++;
        resource.consensusAcceptedCount++;
      } else if (group[0].decision === "revise") {
        revisionConsensusCount++;
        status = "two-reviewer-revision-consensus-awaiting-project-acceptance";
      } else {
        rejectedConsensusCount++;
        status = "two-reviewer-rejection-consensus-awaiting-project-action";
      }
    } else {
      const raw = adjudications.get(sample.reviewItemId);
      if (raw === undefined) {
        adjudicationRequiredCount++;
        language.adjudicationRequiredCount++;
        resource.adjudicationRequiredCount++;
        status = "adjudication-required";
      } else {
        const adjudication = parseAdjudication(raw, sample, group);
        adjudicatedAwaitingProjectAcceptanceCount++;
        language.adjudicatedAwaitingProjectAcceptanceCount++;
        resource.adjudicatedAwaitingProjectAcceptanceCount++;
        status = "adjudicated-awaiting-project-acceptance";
        details.push(Object.freeze({
          reviewItemId: sample.reviewItemId, status, outcome: adjudication.decision
        }));
        continue;
      }
    }
    if (group.length === 2 && sameDecision(group[0], group[1]) &&
        adjudications.has(sample.reviewItemId)) {
      fail("No se admite adjudicación cuando ya existe consenso: " + sample.reviewItemId);
    }
    details.push(Object.freeze({
      reviewItemId: sample.reviewItemId,
      status,
      ...(group.length === 2 ? { consensusDecision: group[0].decision } : {})
    }));
  }
  for (const [itemId] of adjudications) {
    const sample = samples.get(itemId);
    const group = reviews.get(itemId) ?? [];
    if (!sample) fail("Adjudicación de entrada desconocida: " + String(itemId));
    if (group.length !== 2 || sameDecision(group[0], group[1])) {
      fail("La adjudicación solo se admite tras dos revisiones discrepantes: " + itemId);
    }
  }

  const languageRows = [...languages.values()].map((item) => Object.freeze({
    ...item,
    reviewSlotsRequired: item.pendingEntryCount * 2,
    reviewSlotsRemaining: item.pendingEntryCount * 2 - item.reviewSlotsFilled,
    reviewCoverageStatus: item.reviewSlotsFilled === 0 ? "not-started" :
      item.reviewSlotsFilled < item.pendingEntryCount * 2 ? "in-progress" : "two-independent-reviews-complete"
  }));
  const resourceRows = [...resources.values()].map((item) => Object.freeze({
    ...item,
    reviewSlotsRequired: item.pendingEntryCount * 2,
    reviewSlotsRemaining: item.pendingEntryCount * 2 - item.reviewSlotsFilled,
    reviewCoverageStatus: item.reviewSlotsFilled === 0 ? "not-started" :
      item.reviewSlotsFilled < item.pendingEntryCount * 2 ? "in-progress" : "two-independent-reviews-complete"
  }));
  const reviewerSlotsFilled = details.reduce((sum, item) =>
    sum + (reviews.get(item.reviewItemId)?.length ?? 0), 0);
  return Object.freeze({
    schemaVersion: "1.0.0",
    kitId: kit.registry.kitId,
    status: "review-intake-only",
    sourceLanguageCount: expectedLanguageCount,
    sourceResourceCount: kit.registry.sourceResourceCount,
    pendingEntryCount: kit.templates.length,
    existingApprovedEntryCount: kit.registry.existingApprovedEntryCount,
    requiredIndependentReviewersPerEntry: 2,
    reviewerSlotsRequired: kit.templates.length * 2,
    reviewerSlotsFilled,
    reviewerSlotsRemaining: kit.templates.length * 2 - reviewerSlotsFilled,
    awaitingTwoReviewersCount,
    consensusAcceptedCount,
    revisionConsensusCount,
    rejectedConsensusCount,
    adjudicationRequiredCount,
    adjudicatedAwaitingProjectAcceptanceCount,
    projectAcceptedEntryCount: 0,
    packageIntegration: false,
    gData30Effect: "none",
    coverageByLanguage: Object.freeze(languageRows),
    coverageByResource: Object.freeze(resourceRows),
    details: Object.freeze(details)
  });
}

async function regularFile(path, label) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile()) fail(label + " debe ser un archivo regular sin enlace simbólico.");
  if (await realpath(path) !== resolve(path)) fail(label + " resuelve fuera de su ruta declarada.");
}
async function loadProjectPackages() {
  const registryPath = resolve(DATA_ROOT, "registry.json");
  await regularFile(registryPath, "registry.json");
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  if (registry.registryId !== "OWN-LANGUAGE-PACKS-30" ||
      registry.requiredLanguageCount !== LANGUAGE_COUNT ||
      !Array.isArray(registry.packages) || registry.packages.length !== LANGUAGE_COUNT) {
    fail("El registro debe contener exactamente los 30 paquetes de idioma.");
  }
  if (new Set(registry.packages.map((item) => item.baseLanguage)).size !== LANGUAGE_COUNT) {
    fail("El registro contiene idiomas duplicados.");
  }
  const packages = [];
  for (const item of registry.packages) {
    const manifestPath = resolve(DATA_ROOT, item.manifestPath);
    if (!inside(DATA_ROOT, manifestPath)) fail("Ruta de manifiesto fuera del registro: " + item.manifestPath);
    await regularFile(manifestPath, "manifiesto " + item.baseLanguage);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    const resources = [];
    for (const resource of manifest.resources.filter((value) => value.family === "lexicon")) {
      if (resource.format !== "jsonl" || typeof resource.relativePath !== "string" ||
          resource.relativePath.startsWith("/") || resource.relativePath.includes("\\") ||
          resource.relativePath.split("/").some((part) => !part || part === "." || part === "..")) {
        fail("Ruta o formato de recurso inválido: " + resource.resourceId);
      }
      const packageRoot = dirname(manifestPath);
      const filePath = resolve(packageRoot, resource.relativePath);
      if (!inside(packageRoot, filePath)) fail("Recurso fuera del paquete: " + resource.resourceId);
      await regularFile(filePath, "recurso " + resource.resourceId);
      resources.push({
        resourceId: resource.resourceId,
        family: resource.family,
        sha256: resource.sha256,
        content: await readFile(filePath, "utf8")
      });
    }
    packages.push({ baseLanguage: item.baseLanguage, manifest, resources });
  }
  return packages;
}
async function safeInput(relativePath) {
  const path = resolve(ROOT, relativePath);
  if (!inside(ROOT, path)) fail("El archivo de revisión debe estar dentro del área 1.");
  await regularFile(path, "entrada de revisión");
  return readFile(path, "utf8");
}
async function createTemplate(kit) {
  await mkdir(OUTPUT, { recursive: true });
  const templatesPath = resolve(OUTPUT, "review-templates.jsonl");
  const registryPath = resolve(OUTPUT, "registry.json");
  const registryText = JSON.stringify(kit.registry, null, 2) + "\n";
  const expected = [[templatesPath, kit.text], [registryPath, registryText]];
  const existing = [];
  for (const [path, content] of expected) {
    try { existing.push([path, await readFile(path, "utf8"), content]); }
    catch (error) {
      if (error?.code !== "ENOENT") throw error;
      existing.push([path, null, content]);
    }
  }
  if (existing.every(([, current, content]) => current === content)) return "already-current";
  if (existing.some(([, current]) => current !== null)) fail("Kit divergente o incompleto; no se sobrescribió.");
  try {
    for (const [path, , content] of existing) {
      await writeFile(path, content, { flag: "wx", mode: 0o600 });
    }
  } catch (error) {
    await Promise.all(existing.map(([path]) => rm(path, { force: true })));
    throw error;
  }
  return "created";
}
async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("--help")) {
    process.stdout.write("Crear: node scripts/lexicon-review-intake.mjs --create-template\nAuditar: node scripts/lexicon-review-intake.mjs --audit [--reviews ruta] [--adjudications ruta]\n");
    return;
  }
  const options = {};
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === "--create-template" || arg === "--audit") options[arg] = true;
    else if (arg === "--reviews" || arg === "--adjudications") {
      if (!args[index + 1] || args[index + 1].startsWith("--")) fail("Falta valor para " + arg + ".");
      options[arg] = args[++index];
    } else fail("Argumento desconocido: " + arg);
  }
  if (Boolean(options["--create-template"]) === Boolean(options["--audit"])) {
    fail("Selecciona --create-template o --audit.");
  }
  const packages = await loadProjectPackages();
  if (options["--create-template"]) {
    const kit = buildLexiconReviewKit({ packages });
    const status = await createTemplate(kit);
    process.stdout.write(JSON.stringify({
      status,
      languages: kit.registry.sourceLanguageCount,
      resources: kit.registry.sourceResourceCount,
      pendingEntries: kit.registry.pendingEntryCount,
      requiredIndependentReviews: kit.registry.reviewerSlotsRequired,
      packageIntegration: false,
      gData30Effect: "none"
    }, null, 2) + "\n");
    return;
  }
  const reviewsText = options["--reviews"] ? await safeInput(options["--reviews"]) : "";
  const adjudicationsText = options["--adjudications"] ? await safeInput(options["--adjudications"]) : "";
  process.stdout.write(JSON.stringify(
    auditLexiconReviews({ packages, reviewsText, adjudicationsText }), null, 2
  ) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write("Lexicon review intake failed: " +
      (error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
