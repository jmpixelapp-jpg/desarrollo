#!/usr/bin/env node
/**
 * DATA-30 Wikisource -> weak neural supervision adapter.
 * Acquires only exact AI-reviewed page/revision pins, preserves the public-
 * domain work and CC transcription layers, and emits positive cue examples
 * only. It does not infer negative labels or claim human/gold annotations.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_MANIFEST, runWikisourcePinnedPublicSeed } from "./run-wikisource-pinned-public-seed.mjs";
import { parseVariantCatalog, validateFeedRecords } from "./export-neural-training-feed.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = resolve(HERE, "..");
const PRIVATE_ROOT = resolve(AREA_ROOT, ".private-training-corpus");
const RIGHTS_EVIDENCE_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/2/docs/DATA_188_NEURAL_TRAINING_FEED_CONTRACT.md";
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
});
const MAX_PER_TASK_PER_PAGE = 40;
const TASKS = Object.freeze(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]);
const RULES = Object.freeze({
  es: Object.freeze({
    character: String.raw`(?<![\p{L}\p{M}\p{N}])(?:don|doña|señor|señora|dijo|respondió|preguntó|susurró|contestó|exclamó|murmuró)(?![\p{L}\p{M}\p{N}])`,
    memory: String.raw`(?<![\p{L}\p{M}\p{N}])(?:recordó|recordaba|recuerda|recordar|memoria|evocó|evocaba|rememoró|se acordó|se acordaba|olvidó|olvidaba|recuerdo)(?![\p{L}\p{M}\p{N}])`,
    event: String.raw`(?<![\p{L}\p{M}\p{N}])(?:llegó|llegaron|salió|salieron|abrió|abrieron|cerró|cerraron|encontró|encontraron|perdió|entró|regresó|volvió|comenzó|cambió|descubrió|decidió|esperó|cayó|levantó|partió)(?![\p{L}\p{M}\p{N}])`,
    dialogue: String.raw`«[^»\n]{3,240}»|„[^“\n]{3,240}“|“[^”\n]{3,240}”|"[^"\n]{3,240}"|^[ \t]*—[^\n]{3,240}`,
    reference: String.raw`(?<![\p{L}\p{M}\p{N}])(?:él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|aquel|aquella)(?![\p{L}\p{M}\p{N}])`,
    temporal: String.raw`(?<![\p{L}\p{M}\p{N}])(?:ayer|hoy|mañana|anoche|lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|al día siguiente|entonces)(?![\p{L}\p{M}\p{N}])`,
    causal: String.raw`(?<![\p{L}\p{M}\p{N}])(?:porque|por eso|por lo tanto|por consiguiente|a causa de|como consecuencia|ya que|debido a|pues|por esta razón|lo que llevó a)(?![\p{L}\p{M}\p{N}])`,
    coherence: String.raw`(?<![\p{L}\p{M}\p{N}])(?:sin embargo|aunque|mientras|mientras tanto|al mismo tiempo|aun así|no obstante|por el contrario|más tarde|posteriormente|por otro lado|primero|después|luego|finalmente|además)(?![\p{L}\p{M}\p{N}])`
  }),
  cs: Object.freeze({
    character: String.raw`(?<![\p{L}\p{M}\p{N}])(?:pan|paní|slečna|řekl|řekla|pravil|pravila|odpověděl|odpověděla|zeptal|zeptala|zvolal|zvolala)(?![\p{L}\p{M}\p{N}])`,
    memory: String.raw`(?<![\p{L}\p{M}\p{N}])(?:vzpomněl|vzpomněla|vzpomínal|vzpomínala|pamatoval|pamatovala|zapomněl|zapomněla|vzpomínka|paměť)(?![\p{L}\p{M}\p{N}])`,
    event: String.raw`(?<![\p{L}\p{M}\p{N}])(?:přišel|přišla|odešel|odešla|otevřel|otevřela|zavřel|zavřela|našel|našla|ztratil|ztratila|vstoupil|vstoupila|vrátil|vrátila|začal|začala|skončil|skončila|spadl|spadla)(?![\p{L}\p{M}\p{N}])`,
    dialogue: String.raw`„[^“\n]{3,240}“|«[^»\n]{3,240}»|"[^"\n]{3,240}"|^[ \t]*—[^\n]{3,240}`,
    reference: String.raw`(?<![\p{L}\p{M}\p{N}])(?:on|ona|oni|ony|jeho|jí|jim|jejich|to|ten|ta|toto|který|která)(?![\p{L}\p{M}\p{N}])`,
    temporal: String.raw`(?<![\p{L}\p{M}\p{N}])(?:včera|dnes|zítra|ráno|večer|v noci|pondělí|úterý|středa|čtvrtek|pátek|sobota|neděle|ledna|února|března|dubna|května|června|července|srpna|září|října|listopadu|prosince)(?![\p{L}\p{M}\p{N}])`,
    causal: String.raw`(?<![\p{L}\p{M}\p{N}])(?:protože|proto|tedy|z toho důvodu|v důsledku|kvůli|jelikož|poněvadž)(?![\p{L}\p{M}\p{N}])`,
    coherence: String.raw`(?<![\p{L}\p{M}\p{N}])(?:avšak|však|nicméně|mezitím|zatímco|poté|potom|nakonec|nejprve|dále|kromě toho)(?![\p{L}\p{M}\p{N}])`
  }),
  uk: Object.freeze({
    character: String.raw`(?<![\p{L}\p{M}\p{N}])(?:пан|пані|сказав|сказала|відповів|відповіла|запитав|запитала|мовив|мовила)(?![\p{L}\p{M}\p{N}])`,
    memory: String.raw`(?<![\p{L}\p{M}\p{N}])(?:пам'ятав|пам’ятав|пам'ятала|пам’ятала|згадав|згадала|згадував|згадувала|забув|забула|спогад|пам'ять|пам’ять)(?![\p{L}\p{M}\p{N}])`,
    event: String.raw`(?<![\p{L}\p{M}\p{N}])(?:прийшов|прийшла|пішов|пішла|відкрив|відкрила|закрив|закрила|знайшов|знайшла|загубив|загубила|увійшов|увійшла|повернувся|повернулася|почав|почала|закінчив|закінчила|впав|впала)(?![\p{L}\p{M}\p{N}])`,
    dialogue: String.raw`«[^»\n]{3,240}»|„[^“\n]{3,240}“|"[^"\n]{3,240}"|^[ \t]*—[^\n]{3,240}`,
    reference: String.raw`(?<![\p{L}\p{M}\p{N}])(?:він|вона|вони|його|її|їх|це|цей|ця|ті|який|яка)(?![\p{L}\p{M}\p{N}])`,
    temporal: String.raw`(?<![\p{L}\p{M}\p{N}])(?:вчора|сьогодні|завтра|вранці|увечері|вночі|понеділок|вівторок|середа|четвер|п'ятниця|п’ятниця|субота|неділя|січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня)(?![\p{L}\p{M}\p{N}])`,
    causal: String.raw`(?<![\p{L}\p{M}\p{N}])(?:тому що|тому|отже|через те що|внаслідок|завдяки|бо|оскільки)(?![\p{L}\p{M}\p{N}])`,
    coherence: String.raw`(?<![\p{L}\p{M}\p{N}])(?:однак|проте|тим часом|поки|згодом|потім|нарешті|спочатку|далі|крім того)(?![\p{L}\p{M}\p{N}])`
  })
});

const fail = message => { throw new TypeError("DATA-30 Wikisource neural feed: " + message); };
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
function resilientCurl(url, maxBytes) {
  return execFileSync("curl", [
    "--fail", "--silent", "--show-error", "--location",
    "--retry", "7", "--retry-all-errors", "--retry-delay", "5", "--retry-max-time", "240",
    "--connect-timeout", "15", "--max-time", "90",
    "--user-agent", "DATA-30-Wikisource-Pinned-Seed/1.0",
    url
  ], { encoding: "utf8", maxBuffer: maxBytes });
}
const isHttps = value => typeof value === "string" && /^https:\/\//u.test(value);
const isPlainDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value);
const normalizeLicense = value => String(value ?? "").trim().toUpperCase().replace(/[\s_]+/gu, "-");
const slugify = value => value.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/gu, "");

function hasDirectContactDetails(value) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(value)) return true;
  const candidates = value.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(candidate => (candidate.match(/[0-9]/gu) ?? []).length >= 10);
}

function contextFor(text, match) {
  const offset = match.index;
  const rawStart = Math.max(0, offset - 160);
  const rawEnd = Math.min(text.length, offset + match[0].length + 160);
  const raw = text.slice(rawStart, rawEnd);
  const leading = raw.match(/^\s*/u)?.[0].length ?? 0;
  const trailing = raw.match(/\s*$/u)?.[0].length ?? 0;
  const contextText = raw.slice(leading, raw.length - trailing);
  const start = offset - (rawStart + leading);
  const end = start + match[0].length;
  if (contextText.slice(start, end) !== match[0]) fail("el span de señal no coincide con el contexto de entrada.");
  return { text: contextText, start, end, sourceOffset: offset };
}

function workIdentity(page) {
  const slash = page.pageTitle.lastIndexOf("/");
  const baseTitle = slash > 0 ? page.pageTitle.slice(0, slash) : page.pageTitle;
  return "wikisource-" + page.baseLanguage + "-" + slugify(baseTitle);
}

function buildRightsManifest(record, retrievedAt) {
  const licenseId = normalizeLicense(record.license);
  const review = record.wikisource.rightsReview;
  const pageUrl = record.sourceUrl;
  const licenseUrl = record.wikisource.platformLicenseUrl;
  const attributionRequired = record.attributionRequired === true;
  const attributionText = attributionRequired
    ? record.creator + ", " + record.title + ", " + pageUrl + ", " + licenseId + "."
    : undefined;
  const platformVerification = {
    status: "exact-match",
    method: "mediawiki-rest-page-license-metadata",
    pageId: record.wikisource.pageId,
    revisionId: record.wikisource.revisionId,
    licenseId,
    evidenceUrl: pageUrl
  };
  const rightsReview = {
    status: "approved",
    reviewerReference: review.reviewerReference,
    reviewedAt: review.reviewedAt,
    method: review.reviewMethod,
    jurisdiction: review.jurisdiction,
    evidenceUrl: review.evidenceUrl
  };
  const common = {
    permissions: { ...PERMISSIONS },
    attributionRequired,
    ...(attributionRequired ? { attributionText } : {}),
    ...(licenseId.startsWith("CC-BY-SA-") ? { shareAlikeRequired: true } : {})
  };
  const rightsLayers = [
    { layer: "text", licenseId, evidenceUrl: licenseUrl, platformVerification, ...common },
    {
      layer: "underlying-work", licenseId: "PUBLIC-DOMAIN",
      evidenceUrl: record.wikisource.workLicenseEvidenceUrl,
      rightsReview,
      permissions: { ...PERMISSIONS }, attributionRequired: false
    },
    { layer: "transcription", licenseId, evidenceUrl: licenseUrl, platformVerification, ...common },
    {
      layer: "annotation", licenseId: "project-owned-internal",
      evidenceUrl: RIGHTS_EVIDENCE_URL,
      ownershipAttestation: {
        status: "project-owned", project: "COMPRENSION-30",
        method: "DATA-30 language-specific lexical-cue weak labels with exact text evidence; not human/gold annotation",
        version: "1.0.0", evidenceUrl: RIGHTS_EVIDENCE_URL
      },
      permissions: { ...PERMISSIONS }, attributionRequired: false
    }
  ];
  return {
    provider: "Wikisource",
    title: record.title,
    authorOrRightsholder: record.creator,
    sourceUrl: pageUrl,
    release: record.datasetVersion,
    retrievedAt,
    checksumSha256: record.textSha256,
    textLicenseId: licenseId,
    annotationLicenseId: "project-owned-internal",
    jurisdiction: "Brazil",
    permissions: { ...PERMISSIONS },
    privacyReview: {
      status: "approved", reviewerReference: "assistant-ai",
      reviewedAt: retrievedAt.slice(0, 10), evidenceUrl: pageUrl,
      method: "Assistant-AI privacy screen: pinned literary text scanned for direct email addresses and phone numbers"
    },
    retention: "private training staging; delete after model training",
    accessControl: "private temporary workspace with owner-only file permissions",
    attributionRequired,
    ...(attributionRequired ? { attributionText } : {}),
    rightsLayers
  };
}

export function buildWikisourceNeuralFeedRowsFromPreparedRecords({ records, manifest, retrievedAt = new Date().toISOString() }) {
  if (!Array.isArray(records) || records.length === 0 || !manifest || !Array.isArray(manifest.pages)) {
    fail("faltan registros preparados o manifiesto pinneado.");
  }
  const pageById = new Map(manifest.pages.map(page => [page.expectedPageId, page]));
  const workSequence = new Map();
  const usedOffsets = new Map();
  const rows = [];
  const counts = { byTask: {}, byLanguage: {}, byVariant: {}, byWork: {} };
  for (const record of records) {
    const pageId = record?.wikisource?.pageId;
    const page = pageById.get(pageId);
    if (!page || record.wikisource.revisionId !== page.expectedRevisionId ||
        record.languageTag !== page.languageTag || record.baseLanguage !== page.baseLanguage ||
        normalizeLicense(record.license) !== normalizeLicense(page.expectedTranscriptionLicenseId) ||
        record.wikisource.workLicense !== "public-domain" ||
        !isHttps(record.sourceUrl) || !isHttps(record.wikisource.workLicenseEvidenceUrl) ||
        !isHttps(record.wikisource.platformLicenseUrl) ||
        typeof record.text !== "string" || !record.text.trim() ||
        !/^[0-9a-f]{64}$/u.test(record.textSha256 ?? "") || sha256(record.text) !== record.textSha256) {
      fail("el texto preparado no coincide con los pins de obra, revisión, idioma o licencia.");
    }
    if (hasDirectContactDetails(record.text)) fail("el texto preparado contiene datos de contacto directos.");
    const workId = workIdentity(page);
    const sequenceIndex = workSequence.get(workId) ?? 0;
    workSequence.set(workId, sequenceIndex + 1);
    const usedKey = workId + ":" + sequenceIndex;
    const offsets = usedOffsets.get(usedKey) ?? new Set();
    usedOffsets.set(usedKey, offsets);
    const rightsManifest = buildRightsManifest(record, retrievedAt);
    const patterns = RULES[record.baseLanguage];
    if (!patterns) fail("no existe un conjunto de señales revisado para " + record.baseLanguage + ".");
    for (const task of TASKS) {
      const regex = new RegExp(patterns[task], "gimu");
      let emitted = 0;
      for (const match of record.text.matchAll(regex)) {
        if (emitted >= MAX_PER_TASK_PER_PAGE) break;
        const context = contextFor(record.text, match);
        if (offsets.has(context.sourceOffset)) continue;
        offsets.add(context.sourceOffset);
        const label = "signal-present";
        const annotationMethod = "DATA-30 language-specific lexical-cue weak labeler v1.0.0; positive cue only; no absent labels inferred";
        rows.push({
          schemaVersion: "data30-neural-feed-example/v1",
          example: {
            id: "wikisource-" + page.expectedPageId + "-" + task + "-" + context.sourceOffset,
            task, text: context.text, label,
            language: record.baseLanguage, variant: record.languageTag,
            continuity: { continuityId: workId, sequenceIndex, sequenceOffset: context.sourceOffset },
            provenance: {
              origin: "external-corpus", sourceId: "wikisource", workId,
              release: record.datasetVersion, licenseId: normalizeLicense(record.license),
              rightsVerified: true, rightsEvidenceUrl: record.wikisource.workLicenseEvidenceUrl,
              jurisdiction: "Brazil", purpose: "training", split: "train"
            }
          },
          annotation: {
            task, label, status: "rule-based-weak", method: annotationMethod,
            reviewerReference: "DATA-30-rule-engine", reviewedAt: retrievedAt.slice(0, 10),
            confidence: 0.55, licenseId: "project-owned-internal",
            rightsEvidenceUrl: RIGHTS_EVIDENCE_URL,
            evidence: [{ start: context.start, end: context.end, excerpt: match[0] }]
          },
          rightsManifest,
          ...(record.wikisource.variantReview ? { variantReview: record.wikisource.variantReview } : {})
        });
        emitted += 1;
        counts.byTask[task] = (counts.byTask[task] ?? 0) + 1;
        counts.byLanguage[record.baseLanguage] = (counts.byLanguage[record.baseLanguage] ?? 0) + 1;
        counts.byVariant[record.languageTag] = (counts.byVariant[record.languageTag] ?? 0) + 1;
        counts.byWork[workId] = (counts.byWork[workId] ?? 0) + 1;
      }
    }
  }
  if (rows.length === 0) fail("no se encontraron señales positivas revisadas en los textos pinneados.");
  return Object.freeze({
    rows: Object.freeze(rows),
    report: Object.freeze({
      status: "assistant-rule-based-weak-labels-prepared",
      examples: rows.length, byTask: counts.byTask, byLanguage: counts.byLanguage,
      byVariant: counts.byVariant, byWork: counts.byWork,
      origin: "external-corpus", annotationStatus: "weak",
      positiveSignalsOnly: true, negativeLabelsInferred: false,
      humanReviewed: false, gold: false, rawTextPublished: false,
      limitations: [
        "Las etiquetas son señales léxicas débiles, no anotaciones humanas ni gold.",
        "Solo se generan positivos con evidencia exacta; ausencia de coincidencia no se convierte en señal-absent.",
        "Los patrones están implementados para español, checo y ucraniano; no se extrapolan a otros idiomas.",
        "Las cinco páginas pertenecen a tres idiomas base y no demuestran cobertura de 30 idiomas/97 variantes."
      ]
    })
  });
}

export async function prepareWikisourceNeuralFeedInput(outputPath = resolve(PRIVATE_ROOT, "wikisource-neural-feed-input.jsonl")) {
  const output = resolve(outputPath);
  if (!within(PRIVATE_ROOT, output)) fail("la salida debe permanecer en 2/.private-training-corpus/.");
  await mkdir(PRIVATE_ROOT, { recursive: true });
  const rootInfo = await lstat(PRIVATE_ROOT);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) fail("el workspace privado debe ser un directorio real.");
  const rootReal = await realpath(PRIVATE_ROOT);
  await mkdir(dirname(output), { recursive: true });
  if (!within(rootReal, await realpath(dirname(output)))) fail("la ruta de salida resuelve fuera del workspace privado.");
  const acquisitionReportPath = resolve(PRIVATE_ROOT, "wikisource-neural-acquisition-report.json");
  let acquisition;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      acquisition = await runWikisourcePinnedPublicSeed({
        manifestPath: DEFAULT_MANIFEST,
        reportPath: acquisitionReportPath,
        curlImpl: resilientCurl
      });
      break;
    } catch (error) {
      const stderr = Buffer.isBuffer(error?.stderr) ? error.stderr.toString("utf8") : String(error?.stderr ?? "");
      const message = [String(error?.message ?? error), stderr].join(" ");
      const rateLimited = /429|too many requests|rate.?limit/iu.test(message);
      if (!rateLimited || attempt === 2) throw error;
      await rm(resolve(PRIVATE_ROOT, "wikimedia-wikisource"), { recursive: true, force: true });
      await rm(acquisitionReportPath, { force: true });
      await new Promise(resolveDelay => setTimeout(resolveDelay, 5000 * (attempt + 1)));
    }
  }
  if (!acquisition) fail("la adquisición pinneada no produjo resultado tras los reintentos permitidos.");
  const manifest = JSON.parse(await readFile(DEFAULT_MANIFEST, "utf8"));
  const preparedPath = resolve(PRIVATE_ROOT, "wikimedia-wikisource", manifest.datasetVersion, "prepared-training.jsonl");
  const preparedRaw = await readFile(preparedPath, "utf8");
  const records = preparedRaw.trimEnd().split(/\r?\n/u).map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail("JSONL preparado inválido en línea " + (index + 1) + "."); }
  });
  const built = buildWikisourceNeuralFeedRowsFromPreparedRecords({ records, manifest });
  const catalogSource = await readFile(resolve(AREA_ROOT, "../3/src/multilingual-corpus-target-variants.ts"), "utf8");
  const validated = validateFeedRecords(built.rows, { variantCatalog: parseVariantCatalog(catalogSource) });
  await writeFile(output, validated.examples.map(example => JSON.stringify(built.rows.find(row => row.example.id === example.id))).join("\n") + "\n",
    { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({
    outputPath: output, acquisitionPages: acquisition.report.pagesPrepared,
    acquisitionLanguages: acquisition.report.languageCount,
    ...built.report, validatedExamples: validated.counts.total
  });
}

async function main(argv) {
  let outputPath;
  for (let index = 2; index < argv.length; index += 1) {
    if (argv[index] === "--output" && argv[index + 1]) outputPath = argv[++index];
    else fail("uso: node scripts/prepare-wikisource-neural-feed-input.mjs [--output <ruta-privada>].");
  }
  const report = await prepareWikisourceNeuralFeedInput(outputPath);
  process.stdout.write(JSON.stringify({ ...report, outputPath: "<private-temporary-path>" }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(process.argv); }
  catch (error) { process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n"); process.exitCode = 1; }
}
