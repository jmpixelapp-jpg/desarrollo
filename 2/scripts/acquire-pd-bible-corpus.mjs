// Artifact consumers must use the workflow's runner.temp/data30/bible output path; keep staged texts private.
#!/usr/bin/env node
/**
 * Import only explicitly Public Domain / CC0 Bible editions from a pinned,
 * per-edition-rights repository. The corpus is domain-specific supplemental
 * data; no CC-BY or rights-uncertain editions are opened.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";

const DATASET_ID = "pd-text-corpus-bible";
const SOURCE_REPO = "sangchy1972/pd-text-corpus";
const PINNED_COMMIT = "0bf4ed97ed6f115a37d9254d75f94bf97d0eab92";
const SOURCE_ROOT = resolve(process.argv[2] ?? "2/.private-training-corpus/sources/pd-text-corpus");
const OUT = resolve(process.argv[3] ?? "2/.private-training-corpus/sources/pd-text-corpus-task-examples");
const RIGHTS_PATH = resolve(process.argv[4] ?? "2/data/source-manifests/PD_TEXT_CORPUS_BIBLE_RIGHTS_2026-12-06.json");
const README_URL = "https://github.com/" + SOURCE_REPO + "/blob/" + PINNED_COMMIT + "/README.md";
const INDEX_URL = "https://github.com/" + SOURCE_REPO + "/blob/" + PINNED_COMMIT + "/bibles/manifest.json";
const RAW_BASE = "https://raw.githubusercontent.com/" + SOURCE_REPO + "/" + PINNED_COMMIT;
const TASKS = ["language-recognition","syntax","context","comprehension","generation","translation","semantics","regional-variant"];
const LIMITS = Object.freeze({
  "language-recognition": { train: 100, dev: 15, test: 15 },
  syntax: { train: 100, dev: 15, test: 15 },
  context: { train: 100, dev: 15, test: 15 },
  comprehension: { train: 100, dev: 15, test: 15 },
  generation: { train: 100, dev: 15, test: 15 },
  translation: { train: 50, dev: 10, test: 10 },
  semantics: { train: 25, dev: 5, test: 5 },
  "regional-variant": { train: 100, dev: 15, test: 15 }
});
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
const json = value => JSON.stringify(value);
const fail = message => { throw new Error(message); };

function splitForChapter(bookSlug, chapter) {
  const n = Number.parseInt(hash(bookSlug + ":" + chapter).slice(0, 8), 16) % 100;
  return n < 90 ? "train" : n < 95 ? "dev" : "test";
}
function rawChapterUrl(code, bookSlug, chapter) {
  return RAW_BASE + "/bibles/" + code + "/books/" + bookSlug + "/chapters/" + chapter + ".json";
}
function segmentWords(text, locale) {
  try {
    return [...new Intl.Segmenter(locale, { granularity: "word" }).segment(text)]
      .filter(item => item.isWordLike).map(item => item.segment);
  } catch {
    return text.match(/[\p{L}\p{N}]+/gu) ?? [];
  }
}
function syntaxTarget(text, locale) {
  let sentences;
  try {
    sentences = [...new Intl.Segmenter(locale, { granularity: "sentence" }).segment(text)]
      .map(item => item.segment.trim()).filter(Boolean);
  } catch {
    sentences = text.split(/(?<=[.!?。！？])\s+/u).map(item => item.trim()).filter(Boolean);
  }
  const words = segmentWords(text, locale);
  return "SENTENCES: " + sentences.join(" <SENT> ") + "\nTOKENS: " + words.join(" | ");
}
function makeProvenance({ edition, bookSlug, chapter, verse, split, text, sourceUrl }) {
  return {
    rightsBasis: edition.rightsBasis,
    rightsEvidence: edition.rightsEvidence,
    sourceUrl,
    sourceId: SOURCE_REPO + "@" + PINNED_COMMIT + ":" + edition.code,
    documentId: edition.code + ":" + bookSlug + ":" + chapter + ":" + verse,
    sha256: hash(text),
    split,
    domain: "religious-scripture",
    editionCode: edition.code,
    upstreamSourceUrl: edition.upstreamSourceUrl
  };
}
function pairRightsBasis(source, target) {
  return source.rightsBasis === "CC0-1.0" && target.rightsBasis === "CC0-1.0" ? "CC0-1.0" : "public-domain";
}
function addBounded(rowsBySplit, counts, row, group) {
  const split = row.provenance.split;
  const key = row.task + "\u0000" + split + "\u0000" + group;
  const limit = LIMITS[row.task][split];
  const count = counts.get(key) ?? 0;
  if (count >= limit) return false;
  counts.set(key, count + 1);
  rowsBySplit[split].push(row);
  return true;
}
function makeMonolingualRow(task, edition, item, inputText, targetText, kind, reviewStatus, definition, annotationSource) {
  const sourceUrl = rawChapterUrl(edition.code, item.bookSlug, item.chapter);
  return {
    task,
    sourceLanguageTag: edition.languageTag,
    targetLanguageTag: edition.languageTag,
    inputText,
    targetText,
    provenance: makeProvenance({
      edition, bookSlug: item.bookSlug, chapter: item.chapter, verse: item.verse,
      split: item.split, text: item.text, sourceUrl
    }),
    supervision: { kind, reviewStatus, definition, annotationSource }
  };
}
async function readJson(path) {
  try { return JSON.parse(await readFile(path, "utf8")); }
  catch (error) { fail("No se pudo leer JSON requerido " + path + ": " + (error?.message ?? String(error))); }
}
async function loadEdition(sourceRoot, editionSpec, allowedTags) {
  const indexPath = join(sourceRoot, "bibles", editionSpec.code, "index.json");
  const indexText = await readFile(indexPath, "utf8");
  const index = JSON.parse(indexText);
  if (index.code !== editionSpec.code || index.license !== "Public Domain" || !Array.isArray(index.books)) {
    fail("Índice de edición no coincide con el manifiesto de derechos: " + editionSpec.code);
  }
  if (!allowedTags.has(editionSpec.languageTag)) fail("Tag exacto no admitido por catálogo DATA-30: " + editionSpec.languageTag);
  const verses = new Map();
  let chapterFiles = 0;
  for (const book of index.books) {
    if (!book || typeof book.slug !== "string" || !Number.isInteger(book.chapters)) fail("Libro inválido en índice " + editionSpec.code);
    for (let chapter = 1; chapter <= book.chapters; chapter++) {
      const chapterPath = join(sourceRoot, "bibles", editionSpec.code, "books", book.slug, "chapters", chapter + ".json");
      const chapterData = await readJson(chapterPath);
      if (!Array.isArray(chapterData.verses)) fail("Capítulo sin lista de versículos: " + editionSpec.code + "/" + book.slug + "/" + chapter);
      chapterFiles++;
      for (const rawVerse of chapterData.verses) {
        if (!Number.isInteger(rawVerse.verse) || typeof rawVerse.text !== "string") continue;
        const text = rawVerse.text.normalize("NFC").replace(/\s+/gu, " ").trim();
        if (text.length < 12) continue;
        const verseId = book.slug + ":" + chapter + ":" + rawVerse.verse;
        if (verses.has(verseId)) continue;
        verses.set(verseId, {
          verseId, bookSlug: book.slug, bookName: book.name,
          chapter, verse: rawVerse.verse, text,
          split: splitForChapter(book.slug, chapter)
        });
      }
    }
  }
  return {
    ...editionSpec,
    index,
    indexSha256: hash(indexText),
    upstreamSourceUrl: index.source,
    verses,
    chapterFiles,
    verseCount: verses.size
  };
}
async function main() {
  assertArea2ExternalDatasetAllowed(DATASET_ID, "training-pinned-commit");
  const rights = await readJson(RIGHTS_PATH);
  if (rights.datasetId !== DATASET_ID || rights.repository !== SOURCE_REPO || rights.pinnedCommit !== PINNED_COMMIT) {
    fail("El manifiesto local de derechos no coincide con el pin del corpus.");
  }
  const readme = await readFile(join(SOURCE_ROOT, "README.md"), "utf8");
  if (!readme.includes("Public Domain") || !readme.includes("Berean Standard Bible") || !readme.includes("CC0")) {
    fail("README upstream no contiene las declaraciones de derechos esperadas.");
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const allowedTags = new Set(catalog.targets.map(item => item.languageTag));
  const editions = [];
  for (const spec of rights.allowedEditions) {
    if (!["public-domain","CC0-1.0"].includes(spec.rightsBasis)) fail("Base de derechos no admitida para " + spec.code);
    editions.push(await loadEdition(SOURCE_ROOT, spec, allowedTags));
  }
  const editionsByTag = new Map();
  for (const edition of editions) {
    const group = editionsByTag.get(edition.languageTag) ?? [];
    group.push(edition);
    editionsByTag.set(edition.languageTag, group);
  }
  const rowsBySplit = { train: [], dev: [], test: [] };
  const counts = new Map();
  const taskCounts = Object.fromEntries(TASKS.map(task => [task, { train: 0, dev: 0, test: 0 }]));
  const languageTagCounts = Object.create(null);
  const add = (row, group) => {
    if (addBounded(rowsBySplit, counts, row, group)) {
      taskCounts[row.task][row.provenance.split]++;
      languageTagCounts[row.task] ??= Object.create(null);
      languageTagCounts[row.task][row.sourceLanguageTag] = (languageTagCounts[row.task][row.sourceLanguageTag] ?? 0) + 1;
    }
  };
  for (const edition of editions) {
    const ordered = [...edition.verses.values()].sort((a,b) => a.verseId.localeCompare(b.verseId));
    const previousByChapter = new Map();
    for (const item of ordered) {
      const baseGroup = edition.code;
      add(makeMonolingualRow(
        "language-recognition", edition, item, item.text, edition.languageTag,
        "language-label", "source-annotated",
        "Exact language tag supplied by the per-edition source manifest.",
        "Pinned edition code " + edition.code + " maps to DATA-30 tag " + edition.languageTag
      ), baseGroup);
      add(makeMonolingualRow(
        "syntax", edition, item, item.text, syntaxTarget(item.text, edition.languageTag),
        "syntactic-analysis", "machine-derived",
        "Deterministic sentence and word segmentation; not an expert syntactic parse.",
        "Intl.Segmenter sentence/word boundaries with Unicode punctuation fallback"
      ), baseGroup);
      const chapterKey = item.bookSlug + ":" + item.chapter;
      const previous = previousByChapter.get(chapterKey);
      if (previous) {
        add(makeMonolingualRow(
          "context", edition, item, previous.text, item.text,
          "discourse-context", "machine-derived",
          "Adjacent source verses from the same book and chapter; document-level split is shared.",
          "Exact sequential verse order in the pinned edition"
        ), baseGroup);
      }
      previousByChapter.set(chapterKey, item);
      const words = segmentWords(item.text, edition.languageTag);
      if (words.length >= 4) {
        const pivot = Math.max(1, Math.min(words.length - 1, Math.floor(words.length * 0.6)));
        add(makeMonolingualRow(
          "generation", edition, item, words.slice(0, pivot).join(" "), words.slice(pivot).join(" "),
          "continuation", "machine-derived",
          "Continue the source verse from a deterministic prefix; not human-authored.",
          "Token sequence split at 60 percent using Intl.Segmenter"
        ), baseGroup);
        const masked = words[Math.floor(words.length / 2)];
        if (masked) {
          const maskedText = item.text.replace(masked, "____");
          if (maskedText !== item.text) {
            add(makeMonolingualRow(
              "comprehension", edition, item,
              "Complete the missing word in " + item.bookName + " " + item.chapter + ":" + item.verse + ": " + maskedText,
              masked,
              "evidence-grounded-qa", "machine-derived",
              "Single-token cloze whose answer is copied from the source verse.",
              "Deterministic middle-token mask; answer is the exact source token"
            ), baseGroup);
          }
        }
      }
      if (edition.languageTag === "zh-Hans" || edition.languageTag === "zh-Hant") {
        add(makeMonolingualRow(
          "regional-variant", edition, item, item.text, edition.languageTag,
          "regional-attestation", "source-annotated",
          "Exact script-specific language tag asserted by the edition index and rights manifest.",
          "Pinned edition code " + edition.code + " with exact DATA-30 tag " + edition.languageTag
        ), baseGroup);
      }
    }
  }
  const pairStats = [];
  for (const sourceEdition of editions) {
    for (const targetEdition of editions) {
      if (sourceEdition.languageTag === targetEdition.languageTag) continue;
      const commonIds = [...sourceEdition.verses.keys()].filter(id => targetEdition.verses.has(id)).sort();
      const pairGroup = sourceEdition.code + "=>" + targetEdition.code;
      let positiveAdded = 0, negativeAdded = 0;
      for (const id of commonIds) {
        const sourceVerse = sourceEdition.verses.get(id), targetVerse = targetEdition.verses.get(id);
        if (sourceVerse.split !== targetVerse.split) continue;
        const split = sourceVerse.split;
        const pairText = sourceVerse.text + "\n" + targetVerse.text;
        const rightsBasis = pairRightsBasis(sourceEdition, targetEdition);
        const rightsEvidence = sourceEdition.rightsEvidence + " Paired with: " + targetEdition.rightsEvidence;
        const sourceUrl = rawChapterUrl(sourceEdition.code, sourceVerse.bookSlug, sourceVerse.chapter);
        const targetUrl = rawChapterUrl(targetEdition.code, targetVerse.bookSlug, targetVerse.chapter);
        const provenance = {
          rightsBasis, rightsEvidence,
          sourceUrl, pairedSourceUrl: targetUrl,
          sourceId: SOURCE_REPO + "@" + PINNED_COMMIT + ":" + sourceEdition.code + "+" + targetEdition.code,
          documentId: id + ":" + sourceEdition.code + "=>" + targetEdition.code,
          sha256: hash(pairText), split, domain: "religious-scripture",
          sourceEdition: sourceEdition.code, targetEdition: targetEdition.code,
          upstreamSourceUrl: sourceEdition.upstreamSourceUrl,
          pairedUpstreamSourceUrl: targetEdition.upstreamSourceUrl
        };
        add({
          task: "translation",
          sourceLanguageTag: sourceEdition.languageTag,
          targetLanguageTag: targetEdition.languageTag,
          inputText: sourceVerse.text,
          targetText: targetVerse.text,
          provenance,
          supervision: {
            kind: "parallel-translation", reviewStatus: "source-annotated",
            definition: "Verse-aligned translation pair with identical book/chapter/verse identifier.",
            annotationSource: "Shared verse ID " + id + " across pinned editions " + sourceEdition.code + " and " + targetEdition.code
          }
        }, pairGroup);
        positiveAdded++;
        const targetCandidates = [...targetEdition.verses.values()].filter(candidate =>
          candidate.split === split && candidate.bookSlug !== sourceVerse.bookSlug
        );
        if (targetCandidates.length) {
          const negative = targetCandidates[Number.parseInt(hash(id + pairGroup).slice(0,8),16) % targetCandidates.length];
          const negativeText = sourceVerse.text + "\n" + negative.text;
          add({
            task: "semantics",
            sourceLanguageTag: sourceEdition.languageTag,
            targetLanguageTag: targetEdition.languageTag,
            inputText: "A: " + sourceVerse.text + "\nB: " + negative.text,
            targetText: "not-equivalent",
            provenance: {
              ...provenance,
              documentId: id + ":" + sourceEdition.code + "=>" + targetEdition.code + ":negative:" + negative.verseId,
              sha256: hash(negativeText),
              pairedSourceUrl: rawChapterUrl(targetEdition.code, negative.bookSlug, negative.chapter)
            },
            supervision: {
              kind: "semantic-relation", reviewStatus: "machine-derived",
              definition: "Negative semantic pair sampled from a different Bible book; weak heuristic, not expert judgment.",
              annotationSource: "Different book identifiers for source and target verses; source text is preserved"
            }
          }, pairGroup + ":negative");
          negativeAdded++;
        }
        add({
          task: "semantics",
          sourceLanguageTag: sourceEdition.languageTag,
          targetLanguageTag: targetEdition.languageTag,
          inputText: "A: " + sourceVerse.text + "\nB: " + targetVerse.text,
          targetText: "equivalent",
          provenance: { ...provenance, documentId: id + ":" + sourceEdition.code + "=>" + targetEdition.code + ":positive" },
          supervision: {
            kind: "semantic-relation", reviewStatus: "machine-derived",
            definition: "Positive semantic pair from the same exact verse identifier across two translations.",
            annotationSource: "Shared verse ID " + id + " across pinned editions"
          }
        }, pairGroup + ":positive");
      }
      pairStats.push({ sourceEdition: sourceEdition.code, targetEdition: targetEdition.code, alignedVerseIds: commonIds.length, positiveTranslationExamplesAdded: positiveAdded, negativeSemanticExamplesAdded: negativeAdded });
    }
  }
  await mkdir(OUT, { recursive: true, mode: 0o700 });
  for (const split of ["train","dev","test"]) {
    const body = rowsBySplit[split].map(json).join("\n") + (rowsBySplit[split].length ? "\n" : "");
    await writeFile(join(OUT, split + ".jsonl"), body, { mode: 0o600 });
  }
  const readmeSha256 = hash(readme);
  const manifest = {
    status: "PD_BIBLE_CORPUS_PER_EDITION_PD_CC0_ACQUIRED",
    datasetId: DATASET_ID, repository: SOURCE_REPO, pinnedCommit: PINNED_COMMIT,
    readmeSha256, rightsManifestSha256: hash(await readFile(RIGHTS_PATH, "utf8")),
    acceptedEditionCodes: editions.map(x => x.code),
    excludedEditionCodes: rights.excludedEditions.map(x => x.code),
    editionStats: editions.map(x => ({
      code: x.code, languageTag: x.languageTag, name: x.name, rightsBasis: x.rightsBasis,
      indexSha256: x.indexSha256, upstreamSourceUrl: x.upstreamSourceUrl,
      chapterFilesRead: x.chapterFiles, versesAccepted: x.verseCount
    })),
    pairStats, taskCounts, taskLanguageTagCounts: languageTagCounts,
    exampleCounts: Object.fromEntries(Object.entries(taskCounts).map(([task, splits]) => [task, Object.values(splits).reduce((a,b)=>a+b,0)])),
    split: "Deterministic chapter-level hash; all editions and aligned verse pairs from a chapter remain in the same split.",
    samplingLimits: LIMITS,
    sourceTextIncludedInManifest: false,
    domain: "religious-scripture",
    limitations: [
      "This is a scripture-domain supplement, not general narrative coverage.",
      "Only the seven explicitly approved PD/CC0 edition directories were read.",
      "Portuguese Almeida and all CC-BY editions were excluded.",
      "Syntax, context, comprehension, generation and semantic labels are machine-derived weak supervision, not expert annotations."
    ]
  };
  await writeFile(join(OUT, "ACQUISITION-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n", { mode: 0o600 });
  process.stdout.write(JSON.stringify({
    status: manifest.status, acceptedEditionCodes: manifest.acceptedEditionCodes,
    editionStats: manifest.editionStats.map(x => ({ code: x.code, languageTag: x.languageTag, versesAccepted: x.versesAccepted })),
    taskCounts, pairCount: pairStats.length, outputDirectory: OUT,
    sourceTextIncludedInManifest: false
  }, null, 2) + "\n");
}
main().catch(error => {
  process.stderr.write("PD BIBLE CORPUS ACQUISITION FAILED: " + (error?.stack ?? String(error)) + "\n");
  process.exitCode = 1;
});
