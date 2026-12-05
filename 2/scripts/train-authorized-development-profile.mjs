#!/usr/bin/env node
/**
 * DATA-194 — bounded private training for DATA-185 reviewed external sources.
 * Builds only hashed Unicode character n-gram frequency profiles.
 * Source text is read locally and never copied into the derived profile or logs.
 */
import { createHash } from "node:crypto";
import {
  lstat, mkdir, readFile, realpath, writeFile
} from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

export const DATA194_PROFILE_SCHEMA = "data30-authorized-character-ngram-profile/0.1.0";
export const DATA194_PROFILE_RELATIVE_PATH = "derived/character-ngram-profile.json";
export const DATA194_TRAINING_POLICY = "OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04";
const NGRAM_ORDERS = Object.freeze([1, 2, 3]);
const MAX_SOURCE_BYTES = 8 * 1024 * 1024;

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function isWithin(root, candidate) {
  const p = relative(resolve(root), resolve(candidate));
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function safeRelativePath(value, label) {
  if (typeof value !== "string" || !value || value.startsWith("/") ||
      value.includes("\\") || value.includes(":") ||
      value.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error(label + " no es una ruta relativa segura.");
  }
  return value;
}
function eligibilityReasons(summary) {
  const reasons = [];
  if (summary.complete !== true) reasons.push("incomplete-observation");
  if (summary.omissionCount !== 0) reasons.push("observation-omissions");
  if (summary.languageFit !== "consistent") reasons.push("language-fit-not-consistent");
  if (summary.scriptFit !== "consistent") reasons.push("script-fit-not-consistent");
  if (summary.directionFit !== "consistent") reasons.push("direction-fit-not-consistent");
  return reasons;
}
function hashNgram(order, gram) {
  return createHash("sha256")
    .update(String(order) + "\u0000" + gram, "utf8")
    .digest("hex");
}
function countNgrams(text, languageBase) {
  const normalized = text.normalize("NFC").toLocaleLowerCase(languageBase);
  const characters = Array.from(normalized);
  const orders = {};
  for (const order of NGRAM_ORDERS) {
    const counts = new Map();
    for (let index = 0; index + order <= characters.length; index += 1) {
      const gram = characters.slice(index, index + order).join("");
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
    const hashed = new Map();
    for (const [gram, count] of counts) {
      const key = hashNgram(order, gram);
      hashed.set(key, (hashed.get(key) ?? 0) + count);
    }
    const entries = [...hashed.entries()].sort(([a], [b]) => a.localeCompare(b));
    orders[String(order)] = {
      order,
      totalNgrams: entries.reduce((sum, [, count]) => sum + count, 0),
      vocabularySize: entries.length,
      countsBySha256: Object.fromEntries(entries)
    };
  }
  return {
    totalCodePoints: characters.length,
    orders
  };
}
async function readReviewedSource(workspaceRoot, summary) {
  const sourceRoot = resolve(workspaceRoot, summary.sourceId);
  if (!isWithin(workspaceRoot, sourceRoot)) throw new Error("sourceId sale del workspace privado.");
  const rootInfo = await lstat(sourceRoot, { bigint: true });
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    throw new Error("El directorio de la fuente no es regular: " + summary.sourceId);
  }
  const rootReal = await realpath(sourceRoot);
  if (!isWithin(workspaceRoot, rootReal)) throw new Error("La fuente resuelve fuera del workspace privado.");
  const manifestPath = resolve(rootReal, "manifest.json");
  const manifestInfo = await lstat(manifestPath, { bigint: true });
  if (manifestInfo.isSymbolicLink() || !manifestInfo.isFile() ||
      manifestInfo.size <= 0n || manifestInfo.size > 2n * 1024n * 1024n) {
    throw new Error("El manifiesto DATA-185 no es un archivo regular válido.");
  }
  const manifestBytes = await readFile(manifestPath);
  let manifest;
  try {
    manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  } catch {
    throw new Error("El manifiesto DATA-185 no contiene JSON UTF-8 válido.");
  }
  const data185Source = manifest?.corpusId === "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS" &&
    manifest?.policyId === DATA194_TRAINING_POLICY;
  const data196ProjectGutenbergSource =
    manifest?.corpusId === "AREA2-DATA196-PG-DANISH-DEVELOPMENT-CORPUS" &&
    manifest?.policyId === "OWNER-AUTHORIZED-PG-13175-DATA30-2026-12-05";
  const data199RoDraCorSource =
    manifest?.corpusId === "AREA2-DATA199-RODRACOR-ROMANIAN-DEV-CORPUS" &&
    manifest?.policyId === "OWNER-AUTHORIZED-RODRACOR-RO000021-DATA30-2026-12-05";
  if (manifest?.schemaVersion !== "1.0.0" ||
      (!data185Source && !data196ProjectGutenbergSource && !data199RoDraCorSource) ||
      manifest?.purpose !== "internal-component-development" ||
      manifest?.sourceId !== summary.sourceId ||
      manifest?.usage?.development !== true ||
      manifest?.usage?.training !== true ||
      manifest?.usage?.runtime !== false ||
      manifest?.usage?.product !== false ||
      manifest?.usage?.gold !== false ||
      manifest?.usage?.redistribution !== false) {
    throw new Error("La fuente no tiene autorización de entrenamiento externa específica y vigente.");
  }
  const resource = manifest.resource;
  const rights = resource?.rights;
  const commonResourceValid = resource?.baseLanguage === summary.baseLanguage &&
    resource?.languageTag === summary.languageTag &&
    rights?.status === "reviewed-for-development-scope" &&
    resource?.license?.attributionRetainedInMetadata === true;
  const data185RightsValid = data185Source &&
    rights?.workBasis === "public-domain" &&
    rights?.editionBasis === "public-domain" &&
    rights?.transcriptionBasis === "CC0-1.0" &&
    resource?.license?.datasetRendition === "CC0-1.0";
  const data196RightsValid = data196ProjectGutenbergSource &&
    summary.sourceId === "DATA196-DA-VED-VEJEN-13175" &&
    resource?.documentId === "DATA196-DA-VED-VEJEN-13175" &&
    resource?.sourceWorkId === "HERMAN-BANG-VED-VEJEN-1886" &&
    resource?.sourceProvider === "Project Gutenberg" &&
    resource?.baseLanguage === "da" &&
    resource?.languageTag === "da" &&
    resource?.originalLanguageTag === "da" &&
    rights?.jurisdictionCode === "BR" &&
    rights?.reviewerReference === "DATA196-PG13175-BR-LIFETIME-70-2026-12-05" &&
    rights?.workBasis === "public-domain-brazil-author-term" &&
    rights?.editionBasis === "public-domain-underlying-work-not-exact-print-edition" &&
    rights?.transcriptionBasis === "PROJECT-GUTENBERG-LICENSE-EBOOK-13175" &&
    typeof rights?.legalBasis === "string" &&
    rights.legalBasis.includes("Lei 9.610/1998 art. 41") &&
    rights.legalBasis.includes("31 December 1982") &&
    resource?.license?.datasetRendition === "PROJECT-GUTENBERG-EBOOK-13175" &&
    resource?.license?.ebookId === 13175 &&
    resource?.license?.licenseUrl === "https://www.gutenberg.org/policy/license" &&
    resource?.license?.landingPage === "https://www.gutenberg.org/ebooks/13175";
  const data199RightsValid = data199RoDraCorSource &&
    summary.sourceId === "DATA199-RO-FARMAZONUL-DIN-HARLAU-1840" &&
    resource?.documentId === "DATA199-RO-FARMAZONUL-DIN-HARLAU-1840" &&
    resource?.sourceWorkId === "VASILE-ALECSANDRI-FARMAZONUL-DIN-HARLAU-1840" &&
    resource?.sourceProvider === "RoDraCor / Biblioteca Metropolitană Bucureşti" &&
    resource?.baseLanguage === "ro" &&
    resource?.languageTag === "ro" &&
    resource?.originalLanguageTag === "ro" &&
    rights?.jurisdictionCode === "BR" &&
    rights?.reviewerReference === "DATA199-RODRACOR-RO000021-BR-LIFETIME-70-2026-12-05" &&
    rights?.workBasis === "public-domain-brazil-author-term" &&
    rights?.editionBasis === "public-domain-original-edition-1840" &&
    rights?.transcriptionBasis === "CC-BY-3.0-digital-source-attribution" &&
    typeof rights?.legalBasis === "string" &&
    rights.legalBasis.includes("Lei 9.610/1998 art. 41") &&
    rights.legalBasis.includes("31 December 1960") &&
    resource?.license?.datasetRendition === "CC0-1.0" &&
    resource?.license?.digitalSourceLicense === "CC-BY-3.0" &&
    resource?.license?.digitalSourceProvider === "Biblioteca Metropolitană Bucureşti" &&
    resource?.license?.attributionRetainedInMetadata === true &&
    resource?.license?.repository === "dracor-org/rodracor" &&
    resource?.license?.pinnedCommit === "973767c79485fc66d27c13cb0b87b798c6481dfc";
  if (!commonResourceValid || (!data185RightsValid && !data196RightsValid && !data199RightsValid)) {
    throw new Error("La revisión de derechos de la fuente no coincide con una autorización DATA-185, DATA-196 o DATA-199 cerrada.");
  }
  const retrieval = resource.retrieval;
  if (!retrieval || !Number.isSafeInteger(retrieval.byteLength) ||
      !/^[a-f0-9]{64}$/u.test(String(retrieval.sha256 ?? ""))) {
    throw new Error("El recibo de adquisición no tiene bytes/SHA-256 válidos.");
  }
  const relativePath = safeRelativePath(retrieval.relativePath, "retrieval.relativePath");
  const textPath = resolve(rootReal, relativePath);
  if (!isWithin(rootReal, textPath)) throw new Error("El texto sale del workspace privado.");
  const textInfo = await lstat(textPath, { bigint: true });
  if (textInfo.isSymbolicLink() || !textInfo.isFile() ||
      textInfo.size <= 0n || textInfo.size > BigInt(MAX_SOURCE_BYTES)) {
    throw new Error("El texto debe ser archivo regular no vacío dentro del límite.");
  }
  const textReal = await realpath(textPath);
  if (!isWithin(rootReal, textReal)) throw new Error("El texto resuelve fuera del workspace privado.");
  const bytes = await readFile(textReal);
  if (bytes.byteLength !== retrieval.byteLength || sha256(bytes) !== retrieval.sha256) {
    throw new Error("La integridad SHA-256/byteLength cambió antes del entrenamiento.");
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("El texto autorizado no contiene UTF-8 válido.");
  }
  if (text.startsWith("\uFEFF") || text.trim().length === 0) {
    throw new Error("El texto autorizado está vacío o contiene BOM UTF-8.");
  }
  return Object.freeze({
    manifest,
    text,
    sourceTextSha256: retrieval.sha256,
    sourceByteLength: bytes.byteLength
  });
}
function finalizeLanguage(languageBase, bucket) {
  const orders = {};
  for (const order of NGRAM_ORDERS) {
    const counts = bucket.counts.get(order);
    const entries = [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
    orders[String(order)] = {
      order,
      totalNgrams: entries.reduce((sum, [, count]) => sum + count, 0),
      vocabularySize: entries.length,
      countsBySha256: Object.fromEntries(entries)
    };
  }
  return {
    languageBase,
    documentCount: bucket.documentCount,
    sourceCount: bucket.sourceIds.size,
    totalCodePoints: bucket.totalCodePoints,
    orders
  };
}
export async function trainAuthorizedDevelopmentProfile({
  workspace,
  summaries,
  outputRelativePath = DATA194_PROFILE_RELATIVE_PATH
} = {}) {
  if (typeof workspace !== "string" || !Array.isArray(summaries) || summaries.length === 0) {
    throw new TypeError("DATA-194 requiere workspace privado y auditorías DATA-185 no vacías.");
  }
  const workspacePath = resolve(workspace);
  const workspaceInfo = await lstat(workspacePath, { bigint: true });
  if (workspaceInfo.isSymbolicLink() || !workspaceInfo.isDirectory()) {
    throw new Error("El workspace de entrenamiento debe ser un directorio privado real.");
  }
  const workspaceRoot = await realpath(workspacePath);
  const selected = summaries.filter(item => eligibilityReasons(item).length === 0);
  const excluded = summaries.filter(item => eligibilityReasons(item).length > 0);
  if (selected.length === 0) {
    throw new Error("Ninguna fuente cumple los diagnósticos mínimos para entrenar; no se creó perfil.");
  }
  const buckets = new Map();
  const trainingSources = [];
  for (const summary of selected) {
    const reasons = eligibilityReasons(summary);
    if (reasons.length) throw new Error("Una fuente dejó de cumplir los diagnósticos de entrenamiento.");
    const source = await readReviewedSource(workspaceRoot, summary);
    const languageBase = summary.baseLanguage;
    let bucket = buckets.get(languageBase);
    if (!bucket) {
      bucket = {
        documentCount: 0,
        totalCodePoints: 0,
        sourceIds: new Set(),
        counts: new Map(NGRAM_ORDERS.map(order => [order, new Map()]))
      };
      buckets.set(languageBase, bucket);
    }
    const counted = countNgrams(source.text, languageBase);
    bucket.documentCount += 1;
    bucket.totalCodePoints += counted.totalCodePoints;
    bucket.sourceIds.add(summary.sourceId);
    for (const order of NGRAM_ORDERS) {
      const target = bucket.counts.get(order);
      for (const [hash, count] of Object.entries(counted.orders[String(order)].countsBySha256)) {
        target.set(hash, (target.get(hash) ?? 0) + count);
      }
    }
    trainingSources.push({
      sourceId: summary.sourceId,
      languageBase,
      languageTag: summary.languageTag,
      title: source.manifest.resource.title,
      author: source.manifest.resource.author,
      sourceTextSha256: source.sourceTextSha256,
      sourceByteLength: source.sourceByteLength,
      workLicense: source.manifest.resource.rights.workBasis,
      editionLicense: source.manifest.resource.rights.editionBasis,
      transcriptionLicense: source.manifest.resource.rights.transcriptionBasis,
      sourceCorpusId: source.manifest.corpusId,
      sourcePolicyId: source.manifest.policyId,
      licenseRendition: source.manifest.resource.license.datasetRendition,
      digitalSourceLicense: source.manifest.resource.license.digitalSourceLicense ?? null,
      digitalSourceProvider: source.manifest.resource.license.digitalSourceProvider ?? null,
      digitalSourceAttribution: source.manifest.resource.license.digitalSourceAttribution ?? null,
      digitalSourceLicenseUrl: source.manifest.resource.license.digitalSourceLicenseUrl ?? null,
      datasetLicenseUrl: source.manifest.resource.license.datasetLicenseUrl ?? null,
      jurisdictionCode: source.manifest.resource.rights.jurisdictionCode,
      rightsReviewReference: source.manifest.resource.rights.reviewerReference
    });
  }
  const languages = [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([languageBase, bucket]) => finalizeLanguage(languageBase, bucket));
  const model = {
    schemaVersion: DATA194_PROFILE_SCHEMA,
    modelType: "hashed-unicode-character-ngram-frequency-profile",
    modelScope: "DATA-30 internal orthographic acquisition and source-quality development",
    trainingPolicy: DATA194_TRAINING_POLICY,
    trainingMethod: "frequency-counts-of-SHA256-hashed-Unicode-character-ngrams",
    normalization: "NFC followed by locale-aware lowercase",
    normalizationRuntime: {
      node: process.versions.node,
      icu: process.versions.icu ?? null,
      unicode: process.versions.unicode ?? null
    },
    ngramOrders: [...NGRAM_ORDERS],
    training: {
      candidateSourceCount: summaries.length,
      trainedSourceCount: trainingSources.length,
      excludedSourceCount: excluded.length,
      independentHoldout: false,
      goldEvaluation: false,
      nativeValidation: false
    },
    trainingSources,
    excludedSources: excluded.map(item => ({
      sourceId: item.sourceId,
      languageBase: item.baseLanguage,
      languageTag: item.languageTag,
      reasonCodes: eligibilityReasons(item)
    })),
    languageCount: languages.length,
    languages,
    privacy: {
      rawTextStored: false,
      rawTextPrinted: false,
      excerptsStored: false,
      literalNgramStringsStored: false,
      hashedNgramKeys: "SHA-256(order + NUL + normalized Unicode code-point n-gram)",
      privateOutputRequired: true
    },
    limitations: [
      "This is a statistical orthographic baseline, not a neural language model.",
      "It does not establish semantic, syntactic, morphological, pragmatic or narrative understanding.",
      "One work per language is insufficient to represent genre, author, era, register or dialect diversity.",
      "No independent holdout, gold annotation or native-speaker validation is included.",
      "Only sources passing complete, no-omission, consistent language/script/direction diagnostics enter the profile."
    ]
  };
  const outputPath = resolve(workspaceRoot, safeRelativePath(outputRelativePath, "outputRelativePath"));
  if (!isWithin(workspaceRoot, outputPath)) throw new Error("La salida del perfil sale del workspace.");
  const outputDirectory = dirname(outputPath);
  await mkdir(outputDirectory, { recursive: true, mode: 0o700 });
  const directoryInfo = await lstat(outputDirectory, { bigint: true });
  const directoryReal = await realpath(outputDirectory);
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory() ||
      !isWithin(workspaceRoot, directoryReal)) {
    throw new Error("El directorio del perfil no es privado o resuelve fuera del workspace.");
  }
  const serialized = JSON.stringify(model, null, 2) + "\n";
  const bytes = Buffer.from(serialized, "utf8");
  try {
    await writeFile(outputPath, bytes, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error?.code === "EEXIST") {
      throw new Error("El perfil DATA-194 ya existe; no se sobrescribió.");
    }
    throw error;
  }
  return Object.freeze({
    status: "trained-private-profile",
    relativePath: outputRelativePath,
    profileSha256: sha256(bytes),
    trainedSourceCount: trainingSources.length,
    trainedLanguageCount: languages.length,
    excludedSourceCount: excluded.length,
    totalCodePoints: languages.reduce((sum, item) => sum + item.totalCodePoints, 0),
    ngramOrders: NGRAM_ORDERS
  });
}
export async function auditAuthorizedDevelopmentProfile({
  workspace,
  summaries,
  expectedSha256,
  profileRelativePath = DATA194_PROFILE_RELATIVE_PATH
} = {}) {
  if (typeof expectedSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(expectedSha256)) {
    throw new TypeError("El índice no declara SHA-256 del perfil DATA-194.");
  }
  const workspaceRoot = await realpath(resolve(workspace));
  const profilePath = resolve(workspaceRoot, safeRelativePath(profileRelativePath, "profileRelativePath"));
  if (!isWithin(workspaceRoot, profilePath)) throw new Error("El perfil sale del workspace privado.");
  const fileInfo = await lstat(profilePath, { bigint: true });
  if (fileInfo.isSymbolicLink() || !fileInfo.isFile() ||
      fileInfo.size <= 0n || fileInfo.size > 64n * 1024n * 1024n) {
    throw new Error("El perfil DATA-194 debe ser un archivo regular dentro del límite.");
  }
  const bytes = await readFile(profilePath);
  if (sha256(bytes) !== expectedSha256) throw new Error("SHA-256 del perfil DATA-194 no coincide con el índice.");
  let model;
  try {
    model = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("El perfil DATA-194 no contiene JSON UTF-8 válido.");
  }
  if (model?.schemaVersion !== DATA194_PROFILE_SCHEMA ||
      model?.trainingPolicy !== DATA194_TRAINING_POLICY ||
      model?.modelType !== "hashed-unicode-character-ngram-frequency-profile" ||
      model?.training?.independentHoldout !== false ||
      model?.training?.goldEvaluation !== false ||
      model?.training?.nativeValidation !== false ||
      model?.privacy?.rawTextStored !== false ||
      model?.privacy?.rawTextPrinted !== false ||
      model?.privacy?.excerptsStored !== false ||
      model?.privacy?.literalNgramStringsStored !== false ||
      !Array.isArray(model.trainingSources) || !Array.isArray(model.excludedSources) ||
      !Array.isArray(model.languages) || model.trainingSources.length === 0) {
    throw new Error("El perfil DATA-194 no satisface el contrato de privacidad/entrenamiento.");
  }
  const summariesById = new Map((summaries ?? []).map(item => [item.sourceId, item]));
  const trainedIds = new Set();
  const excludedIds = new Set();
  if (summariesById.size !== (summaries ?? []).length ||
      model.training.candidateSourceCount !== summariesById.size ||
      model.trainingSources.length !== model.training.trainedSourceCount ||
      model.excludedSources.length !== model.training.excludedSourceCount ||
      model.trainingSources.length + model.excludedSources.length !== summariesById.size ||
      model.languages.length !== model.languageCount) {
    throw new Error("Los contadores del perfil DATA-194 no reconcilian con el inventario auditado.");
  }
  const expectedLanguages = new Map();
  for (const source of model.trainingSources) {
    const summary = summariesById.get(source.sourceId);
    if (!summary || eligibilityReasons(summary).length ||
        trainedIds.has(source.sourceId) ||
        summary.baseLanguage !== source.languageBase ||
        summary.languageTag !== source.languageTag) {
      throw new Error("El perfil DATA-194 incluye una fuente no elegible, repetida o desconocida.");
    }
    const reviewed = await readReviewedSource(workspaceRoot, summary);
    if (reviewed.sourceTextSha256 !== source.sourceTextSha256 ||
        reviewed.sourceByteLength !== source.sourceByteLength) {
      throw new Error("La procedencia/hash de una fuente entrenada no coincide.");
    }
    trainedIds.add(source.sourceId);
    expectedLanguages.set(source.languageBase, (expectedLanguages.get(source.languageBase) ?? 0) + 1);
  }
  for (const excluded of model.excludedSources) {
    const summary = summariesById.get(excluded.sourceId);
    const reasons = summary ? eligibilityReasons(summary) : [];
    if (!summary || trainedIds.has(excluded.sourceId) || excludedIds.has(excluded.sourceId) ||
        summary.baseLanguage !== excluded.languageBase ||
        summary.languageTag !== excluded.languageTag ||
        reasons.length === 0 ||
        JSON.stringify(excluded.reasonCodes) !== JSON.stringify(reasons)) {
      throw new Error("El perfil DATA-194 contiene una exclusión no conciliada.");
    }
    excludedIds.add(excluded.sourceId);
  }
  const allProfileIds = new Set([...trainedIds, ...excludedIds]);
  if (allProfileIds.size !== summariesById.size ||
      [...summariesById.keys()].some(id => !allProfileIds.has(id))) {
    throw new Error("El perfil DATA-194 omitió una fuente del inventario auditado.");
  }
  const actualLanguages = new Map(model.languages.map(item => [item.languageBase, item]));
  if (actualLanguages.size !== expectedLanguages.size ||
      [...expectedLanguages.keys()].some(language => !actualLanguages.has(language))) {
    throw new Error("La cobertura lingüística del perfil DATA-194 no coincide con sus fuentes.");
  }
  for (const language of model.languages) {
    if (language.documentCount !== expectedLanguages.get(language.languageBase) ||
        language.sourceCount !== expectedLanguages.get(language.languageBase) ||
        !Number.isSafeInteger(language.totalCodePoints) || language.totalCodePoints < 1) {
      throw new Error("Las métricas por idioma del perfil DATA-194 no reconcilian.");
    }
    for (const order of NGRAM_ORDERS) {
      const profile = language.orders?.[String(order)];
      if (!profile || profile.order !== order ||
          !Number.isSafeInteger(profile.totalNgrams) || profile.totalNgrams < 0 ||
          !Number.isSafeInteger(profile.vocabularySize) || profile.vocabularySize < 0 ||
          !profile.countsBySha256 || typeof profile.countsBySha256 !== "object") {
        throw new Error("El perfil DATA-194 contiene un orden de n-gramas inválido.");
      }
      const entries = Object.entries(profile.countsBySha256);
      const countTotal = entries.reduce((sum, [, count]) => sum + count, 0);
      if (entries.length !== profile.vocabularySize || countTotal !== profile.totalNgrams) {
        throw new Error("Las frecuencias del perfil DATA-194 no reconcilian.");
      }
      for (const [key, count] of entries) {
        if (!/^[a-f0-9]{64}$/u.test(key) || !Number.isSafeInteger(count) || count < 1) {
          throw new Error("El perfil DATA-194 contiene claves o frecuencias no válidas.");
        }
      }
    }
  }
  return Object.freeze({
    status: "profile-audit-passed",
    trainedSourceCount: model.trainingSources.length,
    trainedLanguageCount: model.languageCount,
    excludedSourceCount: model.training.excludedSourceCount,
    profileSha256: expectedSha256
  });
}
