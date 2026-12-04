#!/usr/bin/env node
/**
 * Convierte el reporte completo del minero CJK v5 en una cola de revisión.
 * Une canales por superficie, conserva métricas de train/holdout y omite
 * cualquier ruta/ID/hash/pasaje del corpus de origen.
 */
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MINER_REPORT = resolve(HERE, "../reports/cjk-residual-ngram-candidates.json");
export const DEFAULT_REVIEW_QUEUE = resolve(HERE, "../reports/cjk-residual-candidate-review-queue.json");
const LANGUAGES = Object.freeze(["zh", "ja", "th"]);
const CHANNELS = Object.freeze([
  ["exactBoundaryNgram", "candidates", "eligibleCandidateCount"],
  ["icuWholeWord", "wholeWordCandidates", "eligibleWholeWordCandidateCount"]
]);

function fail(message) {
  throw new Error("CJK review queue: " + message);
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function count(value, name, { minimum = 0 } = {}) {
  if (!Number.isSafeInteger(value) || value < minimum) fail(name + " debe ser un entero >= " + minimum + ".");
  return value;
}

function validateEvidence(item, language, channel, thresholds) {
  if (!isPlainRecord(item)) fail(language + "/" + channel + ": candidato no es un objeto plano.");
  if (typeof item.surface !== "string" || !item.surface.trim() ||
      item.surface !== item.surface.trim() || Array.from(item.surface).length > 64 ||
      /\s/u.test(item.surface) || /[\u0000-\u001F\u007F]/u.test(item.surface)) {
    fail(language + "/" + channel + ": superficie vacía, excesiva o con espacios/controles.");
  }
  const evidence = {
    trainDocuments: count(item.trainDocuments, "trainDocuments", { minimum: thresholds.minTrainDocuments }),
    trainOccurrences: count(item.trainOccurrences, "trainOccurrences", { minimum: thresholds.minTrainOccurrences }),
    holdoutDocuments: count(item.holdoutDocuments, "holdoutDocuments", { minimum: thresholds.minHoldoutDocuments }),
    holdoutOccurrences: count(item.holdoutOccurrences, "holdoutOccurrences", { minimum: thresholds.minHoldoutOccurrences })
  };
  if (evidence.trainOccurrences < evidence.trainDocuments ||
      evidence.holdoutOccurrences < evidence.holdoutDocuments) {
    fail(language + "/" + channel + ": occurrences deben ser >= documentos con evidencia.");
  }
  return { surface: item.surface, evidence };
}

function validateThresholds(report) {
  const source = report.thresholds;
  if (!isPlainRecord(source)) fail("falta el bloque thresholds.");
  const result = {};
  for (const name of ["minTrainDocuments", "minTrainOccurrences", "minHoldoutDocuments", "minHoldoutOccurrences"]) {
    result[name] = count(source[name], "thresholds." + name, { minimum: 1 });
  }
  return result;
}

function parseCandidateState(report, label, language, thresholds) {
  if (!isPlainRecord(report)) fail(label + ": el bloque de evidencia debe ser un objeto.");
  const documents = count(report.documents, label + ".documents");
  const trainDocuments = count(report.trainDocuments, label + ".trainDocuments");
  const holdoutDocuments = count(report.holdoutDocuments, label + ".holdoutDocuments");
  const partialDocuments = count(report.partialDocuments, label + ".partialDocuments");
  if (trainDocuments + holdoutDocuments + partialDocuments !== documents) {
    fail(label + ": los documentos no cuadran con train/holdout/parciales.");
  }

  const channels = {};
  const eligibleCounts = {};
  for (const [channelName, candidateKey, countKey] of CHANNELS) {
    const list = report[candidateKey];
    if (!Array.isArray(list)) fail(label + ": falta " + candidateKey + ".");
    const declared = count(report[countKey], label + "." + countKey);
    if (declared !== list.length) fail(label + ": " + countKey + " no coincide con su lista completa.");
    const candidates = new Map();
    for (const rawCandidate of list) {
      const parsed = validateEvidence(rawCandidate, language, channelName, thresholds);
      if (parsed.evidence.trainDocuments > trainDocuments ||
          parsed.evidence.holdoutDocuments > holdoutDocuments) {
        fail(label + "/" + channelName + ": la evidencia excede los documentos disponibles.");
      }
      if (candidates.has(parsed.surface)) fail(label + ": candidato duplicado en " + channelName + ".");
      candidates.set(parsed.surface, parsed.evidence);
    }
    channels[channelName] = candidates;
    eligibleCounts[channelName] = declared;
  }
  const surfaces = new Set([
    ...channels.exactBoundaryNgram.keys(),
    ...channels.icuWholeWord.keys()
  ]);
  const candidates = [...surfaces].map(surface=>{
    const ngram=channels.exactBoundaryNgram.get(surface)??null;
    const wholeWord=channels.icuWholeWord.get(surface)??null;
    const usedChannels=[];
    if(ngram)usedChannels.push("exactBoundaryNgram");
    if(wholeWord)usedChannels.push("icuWholeWord");
    const channelEvidence=[ngram,wholeWord].filter(Boolean);
    const reviewEvidence={
      supportingChannelCount:channelEvidence.length,
      minimumTrainDocuments:Math.min(...channelEvidence.map(item=>item.trainDocuments)),
      minimumHoldoutDocuments:Math.min(...channelEvidence.map(item=>item.holdoutDocuments)),
      minimumTrainOccurrences:Math.min(...channelEvidence.map(item=>item.trainOccurrences)),
      minimumHoldoutOccurrences:Math.min(...channelEvidence.map(item=>item.holdoutOccurrences))
    };
    return {
      surface,
      channels:usedChannels,
      channelOverlap:usedChannels.length===2,
      reviewPriority:usedChannels.length===2
        ? "cross-channel-corroboration"
        : "single-channel-evidence",
      reviewEvidence,
      exactBoundaryNgram:ngram,
      icuWholeWord:wholeWord,
      reviewStatus:"pending-native-linguistic-review"
    };
  }).sort((a,b)=>
    Number(b.channelOverlap)-Number(a.channelOverlap) ||
    b.reviewEvidence.minimumHoldoutDocuments-a.reviewEvidence.minimumHoldoutDocuments ||
    b.reviewEvidence.minimumTrainDocuments-a.reviewEvidence.minimumTrainDocuments ||
    b.reviewEvidence.minimumHoldoutOccurrences-a.reviewEvidence.minimumHoldoutOccurrences ||
    b.reviewEvidence.minimumTrainOccurrences-a.reviewEvidence.minimumTrainOccurrences ||
    (a.surface<b.surface?-1:a.surface>b.surface?1:0)
  ).map((item,index)=>({...item,reviewOrder:index+1}));
  return {
    documents,trainDocuments,holdoutDocuments,partialDocuments,
    eligibleCandidateCounts:eligibleCounts,
    uniqueCandidateCount:candidates.length,
    overlapCandidateCount:candidates.filter(item=>item.channelOverlap).length,
    candidates
  };
}

/**
 * Construye una salida determinista para una entrada fija del minero v5.
 * No copia sourceFiles, documentId, sourceId, texto ni hashes.
 */
export function buildCjkResidualCandidateReviewQueue(minerReport) {
  if (!isPlainRecord(minerReport)) fail("el informe del minero debe ser un objeto plano.");
  if (minerReport.schemaVersion !== "1.0.0") fail("schemaVersion no compatible.");
  if (typeof minerReport.algorithm !== "string" || !minerReport.algorithm.includes("v5") ||
      !minerReport.algorithm.includes("icu-wordlike-whole-segments")) {
    fail("se requiere el algoritmo de minería CJK v5 con segmentos ICU completos.");
  }
  const sourceDocumentCount = count(minerReport.sourceDocumentCount, "sourceDocumentCount", { minimum: 1 });
  if (!isPlainRecord(minerReport.partition) ||
      typeof minerReport.partition.method !== "string" ||
      !Number.isSafeInteger(minerReport.partition.partitionCount) ||
      minerReport.partition.partitionCount < 2 ||
      !Number.isSafeInteger(minerReport.partition.holdoutBucket) ||
      minerReport.partition.holdoutBucket < 0 ||
      minerReport.partition.holdoutBucket >= minerReport.partition.partitionCount) {
    fail("partición documental inválida.");
  }
  if (!isPlainRecord(minerReport.policy) ||
      minerReport.policy.automaticLexiconInsertion !== false ||
      minerReport.policy.manualReviewRequired !== true ||
      minerReport.policy.partialDocumentsExcluded !== true ||
      minerReport.policy.fullSourceDocumentsIncluded !== false ||
      minerReport.policy.candidateSurfacesAreSourceDerived !== true ||
      minerReport.policy.wholeWordCandidatesRequireExactIcuWordlikeSegments !== true) {
    fail("la política del minero no satisface los requisitos de revisión manual/privacidad.");
  }

  const thresholds = validateThresholds(minerReport);
  if (!Array.isArray(minerReport.languages) || minerReport.languages.length !== LANGUAGES.length) {
    fail("se requieren exactamente zh, ja y th.");
  }

  const byLanguage = new Map();
  for (const languageReport of minerReport.languages) {
    if (!isPlainRecord(languageReport) || !LANGUAGES.includes(languageReport.language) ||
        byLanguage.has(languageReport.language)) {
      fail("idioma ausente, duplicado o no admitido.");
    }
    byLanguage.set(languageReport.language,
      parseCandidateState(languageReport, languageReport.language, languageReport.language, thresholds)
    );
  }
  if (LANGUAGES.some(language => !byLanguage.has(language))) fail("falta uno de los idiomas CJK.");
  const summedDocuments = [...byLanguage.values()].reduce((sum, item) => sum + item.documents, 0);
  if (summedDocuments !== sourceDocumentCount) fail("sourceDocumentCount no coincide con zh+ja+th.");

  const languages = LANGUAGES.map(language => ({
    language,
    ...byLanguage.get(language)
  }));

  if(!Array.isArray(minerReport.byTag)||minerReport.byTag.length===0){
    fail("el informe v5 requiere evidencia separada por tag (byTag).");
  }
  let byTag = [];
  let tagPartitionTotals=new Map();
  if (minerReport.byTag !== undefined) {
    if (!Array.isArray(minerReport.byTag) || minerReport.byTag.length === 0) {
      fail("byTag debe ser una lista no vacía cuando el minero la incluye.");
    }
    const seenTags = new Set();
    byTag = minerReport.byTag.map(tagReport => {
      if (!isPlainRecord(tagReport) || typeof tagReport.tag !== "string" ||
          typeof tagReport.baseLanguage !== "string" || !LANGUAGES.includes(tagReport.baseLanguage) ||
          (tagReport.tag !== tagReport.baseLanguage && !tagReport.tag.startsWith(tagReport.baseLanguage + "-")) ||
          seenTags.has(tagReport.tag)) {
        fail("tag CJK ausente, duplicado o inconsistente con su idioma base.");
      }
      seenTags.add(tagReport.tag);
      return {
        tag: tagReport.tag,
        baseLanguage: tagReport.baseLanguage,
        ...parseCandidateState(tagReport, tagReport.tag, tagReport.baseLanguage, thresholds)
      };
    }).sort((a,b)=>a.tag.localeCompare(b.tag));
    const tagDocumentCount = byTag.reduce((sum,item)=>sum+item.documents,0);
    if(tagDocumentCount!==sourceDocumentCount)fail("byTag no concilia con sourceDocumentCount.");
    const languageDocuments=new Map(LANGUAGES.map(language=>[language,0]));
    tagPartitionTotals=new Map(LANGUAGES.map(language=>[language,{
      documents:0,trainDocuments:0,holdoutDocuments:0,partialDocuments:0
    }]));
    for(const item of byTag){
      languageDocuments.set(item.baseLanguage,languageDocuments.get(item.baseLanguage)+item.documents);
      const totals=tagPartitionTotals.get(item.baseLanguage);
      for(const field of ["documents","trainDocuments","holdoutDocuments","partialDocuments"]){
        totals[field]+=item[field];
      }
    }
    for(const language of LANGUAGES){
      const languageState=byLanguage.get(language);
      if(languageDocuments.get(language)!==languageState.documents){
        fail("byTag no concilia documentos para "+language+".");
      }
      const totals=tagPartitionTotals.get(language);
      for(const field of ["documents","trainDocuments","holdoutDocuments","partialDocuments"]){
        if(totals[field]!==languageState[field]){
          fail("byTag no concilia particiones train/holdout/parciales para "+language+" ("+field+").");
        }
      }
    }
  }

  // Cuando el agregado por idioma conserva una candidata visible, la evidencia
  // de cada tag debe ser un subconjunto de su agregado en el mismo canal. Los
  // candidatos omitidos por límites de top-N no se infieren ni se reconstruyen.
  let tagCandidateEvidenceComparisons=0;
  for(const tagState of byTag){
    const languageCandidates=new Map(byLanguage.get(tagState.baseLanguage).candidates
      .map(candidate=>[candidate.surface,candidate]));
    for(const tagCandidate of tagState.candidates){
      const aggregateCandidate=languageCandidates.get(tagCandidate.surface);
      if(!aggregateCandidate)continue;
      for(const [channelName] of CHANNELS){
        const tagEvidence=tagCandidate[channelName];
        const aggregateEvidence=aggregateCandidate[channelName];
        if(!tagEvidence||!aggregateEvidence)continue;
        for(const field of ["trainDocuments","trainOccurrences","holdoutDocuments","holdoutOccurrences"]){
          if(tagEvidence[field]>aggregateEvidence[field]){
            fail("la evidencia por tag excede el agregado del idioma para "+tagState.tag+"/"+channelName+"/"+field+".");
          }
        }
        tagCandidateEvidenceComparisons+=1;
      }
    }
  }
  const partitionConservation=byTag.length===0?[]:LANGUAGES.map(language=>{
    const totals=tagPartitionTotals.get(language);
    return {language,...totals,reconciled:true};
  });

  const totalNgrams = languages.reduce((sum, item) => sum + item.eligibleCandidateCounts.exactBoundaryNgram, 0);
  const totalWholeWords = languages.reduce((sum, item) => sum + item.eligibleCandidateCounts.icuWholeWord, 0);
  const uniqueCandidates = languages.reduce((sum, item) => sum + item.uniqueCandidateCount, 0);
  const overlaps = languages.reduce((sum, item) => sum + item.overlapCandidateCount, 0);
  const tagCandidateMentions = byTag.reduce((sum,item)=>sum+item.uniqueCandidateCount,0);
  const tagNgrams = byTag.reduce((sum,item)=>sum+item.eligibleCandidateCounts.exactBoundaryNgram,0);
  const tagWholeWords = byTag.reduce((sum,item)=>sum+item.eligibleCandidateCounts.icuWholeWord,0);

  return {
    schemaVersion: "1.0.0",
    reportId: "AREA2-CJK-RESIDUAL-CANDIDATE-REVIEW-QUEUE",
    sourceReportId: typeof minerReport.reportId === "string" ? minerReport.reportId : null,
    sourceAlgorithm: minerReport.algorithm,
    sourceGeneratedAt: typeof minerReport.generatedAt === "string" ? minerReport.generatedAt : null,
    sourceDocumentCount,
    partition: {
      method: minerReport.partition.method,
      partitionCount: minerReport.partition.partitionCount,
      holdoutBucket: minerReport.partition.holdoutBucket
    },
    thresholds,
    summary: {
      languageCount: languages.length,
      uniqueCandidatesAcrossLanguages: uniqueCandidates,
      eligibleNgramCandidatesByChannel: totalNgrams,
      eligibleIcuWholeWordCandidatesByChannel: totalWholeWords,
      crossChannelOverlaps: overlaps,
      tagCount:byTag.length,
      tagPartitionConservationVerified:byTag.length>0,
      tagCandidateEvidenceComparisons,
      candidateMentionsByTag:tagCandidateMentions,
      eligibleNgramCandidatesByTag:tagNgrams,
      eligibleIcuWholeWordCandidatesByTag:tagWholeWords,
      automaticLexiconInsertions: 0
    },
    languages,
    byTag,
    partitionConservation,
    privacy: {
      sourcePassagesIncluded: false,
      sourceTextIncluded: false,
      documentIdsIncluded: false,
      sourceIdsIncluded: false,
      sourceFilePathsIncluded: false,
      contentHashesIncluded: false,
      candidateSurfacesAreSourceDerived: true
    },
    policy: {
      candidateSource: "project-authored AI-assisted corpus; not human-certified",
      humanReviewStatus: "pending-native-linguistic-review",
      automaticLexiconInsertion: false,
      approvedLexiconInsertions: 0,
      phase2Interpretation: "blocked",
      gates: { gData30: "0/30", gExtract30: "0/30" }
    }
  };
}

function parseArguments(argv) {
  const options = { input: DEFAULT_MINER_REPORT, output: DEFAULT_REVIEW_QUEUE, write: true, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--input" || token === "--output") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Falta la ruta para " + token + ".");
      options[token === "--input" ? "input" : "output"] = resolve(value);
      index += 1;
    } else if (token === "--no-write") {
      options.write = false;
    } else if (token === "--help") {
      options.help = true;
    } else {
      throw new Error("Opción no admitida: " + token);
    }
  }
  return options;
}

export async function runCjkResidualReviewQueueCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "Cola reproducible de revisión de candidatos CJK\n" +
      "Uso: node scripts/build-cjk-residual-review-queue.mjs [--input PATH] [--output PATH] [--no-write]\n\n" +
      "Une las propuestas n-grama e ICU whole-word por superficie y conserva train/holdout.\n" +
      "No incluye pasajes, IDs, rutas de corpus ni hashes. No inserta candidatos al léxico.\n"
    );
    return 0;
  }
  const parsed = JSON.parse(await readFile(options.input, "utf8"));
  const queue = buildCjkResidualCandidateReviewQueue(parsed);
  if (options.write) {
    await mkdir(dirname(options.output), { recursive: true });
    const temporary = options.output + ".tmp";
    await writeFile(temporary, JSON.stringify(queue, null, 2) + "\n", "utf8");
    await rename(temporary, options.output);
  }
  io.stdout.write(JSON.stringify({
    reportId: queue.reportId,
    sourceDocumentCount: queue.sourceDocumentCount,
    uniqueCandidates: queue.summary.uniqueCandidatesAcrossLanguages,
    channelOverlap: queue.summary.crossChannelOverlaps,
    output: options.write ? options.output : null,
    automaticLexiconInsertion: false
  }) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCjkResidualReviewQueueCli().then(code => { process.exitCode = code; }).catch(error => {
    const message = error instanceof Error ? error.message : "Error desconocido al construir cola CJK.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
