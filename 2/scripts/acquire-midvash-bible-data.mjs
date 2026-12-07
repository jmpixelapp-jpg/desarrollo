#!/usr/bin/env node
/**
 * Import only midvash Bible versions whose pinned metadata says
 * license=public-domain AND sourceVerified=true. All other versions are
 * excluded before their text directories are opened.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";

const DATASET_ID = "midvash-bible-data-pd";
const SOURCE_REPO = "midvash/bible-data";
const PINNED_COMMIT = "9586bd8228a747962df1ee8692730422fb7eb2ec";
const SOURCE_ROOT = resolve(process.argv[2] ?? "2/.private-training-corpus/sources/midvash-bible-data");
const OUT = resolve(process.argv[3] ?? "2/.private-training-corpus/sources/midvash-bible-task-examples");
const RIGHTS_PATH = resolve(process.argv[4] ?? "2/data/source-manifests/MIDVASH_BIBLE_DATA_PD_RIGHTS_2026-12-06.json");
const RAW_BASE = "https://raw.githubusercontent.com/" + SOURCE_REPO + "/" + PINNED_COMMIT;
const TASKS = ["language-recognition","syntax","context","comprehension","generation","translation","semantics"];
const LIMITS = Object.freeze({
  "language-recognition": { train: 40, dev: 5, test: 5 },
  syntax: { train: 40, dev: 5, test: 5 },
  context: { train: 40, dev: 5, test: 5 },
  comprehension: { train: 40, dev: 5, test: 5 },
  generation: { train: 40, dev: 5, test: 5 },
  translation: { train: 3, dev: 1, test: 1 },
  semantics: { train: 1, dev: 1, test: 1 }
});
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
const fail = message => { throw new Error(message); };
function splitForChapter(book, chapter) {
  const n = Number.parseInt(hash(book + ":" + chapter).slice(0, 8), 16) % 100;
  return n < 90 ? "train" : n < 95 ? "dev" : "test";
}
function bookUrl(language, slug, book) {
  return RAW_BASE + "/versions/" + language + "/" + slug + "/books/" + book + ".json";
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
  return "SENTENCES: " + sentences.join(" <SENT> ") + "\nTOKENS: " + segmentWords(text, locale).join(" | ");
}
function addBounded(rowsBySplit, counts, row, group) {
  const split = row.provenance.split;
  const key = row.task + "\u0000" + split + "\u0000" + group;
  const count = counts.get(key) ?? 0;
  if (count >= LIMITS[row.task][split]) return false;
  counts.set(key, count + 1);
  rowsBySplit[split].push(row);
  return true;
}
function makeMono(edition, item, task, inputText, targetText, kind, reviewStatus, definition, annotationSource) {
  const sourceUrl = bookUrl(edition.language, edition.slug, item.book);
  return {
    task, sourceLanguageTag: edition.languageTag, targetLanguageTag: edition.languageTag,
    inputText, targetText,
    provenance: {
      rightsBasis: "public-domain",
      rightsEvidence: edition.rightsEvidence,
      sourceUrl,
      sourceId: SOURCE_REPO + "@" + PINNED_COMMIT + ":" + edition.language + "/" + edition.slug,
      documentId: edition.slug + ":" + item.book + ":" + item.chapter + ":" + item.verse,
      sha256: hash(item.text),
      split: item.split,
      domain: "religious-scripture",
      versionSlug: edition.slug,
      upstreamSourceUrl: edition.sourceUrl
    },
    supervision: { kind, reviewStatus, definition, annotationSource }
  };
}
async function readJson(path) {
  try { return JSON.parse(await readFile(path, "utf8")); }
  catch (error) { fail("No se pudo leer " + path + ": " + (error?.message ?? String(error))); }
}
export function isVerifiedPinnedPublicDomainEditionMetadata(metadata, spec, allowedTags) {
  return Boolean(metadata && spec && allowedTags instanceof Set &&
    metadata.slug === spec.slug &&
    metadata.language === spec.language &&
    metadata.license === "public-domain" &&
    metadata.sourceVerified === true &&
    spec.license === "public-domain" &&
    spec.sourceVerified === true &&
    allowedTags.has(spec.languageTag));
}

async function loadEdition(sourceRoot, spec, allowedTags, sourcesText) {
  const versionRoot = join(sourceRoot, "versions", spec.language, spec.slug);
  const metadataText = await readFile(join(versionRoot, "metadata.json"), "utf8");
  const metadata = JSON.parse(metadataText);
  if (!isVerifiedPinnedPublicDomainEditionMetadata(metadata, spec, allowedTags)) {
    fail("La edición no satisface el pin per-version public-domain/sourceVerified: " + spec.language + "/" + spec.slug);
  }
  if (typeof metadata.licenseNote !== "string" || !metadata.licenseNote.toLowerCase().includes("public domain")) {
    fail("Falta nota explícita de dominio público para " + spec.slug);
  }
  if (typeof metadata.sourceUrl !== "string" || !metadata.sourceUrl.startsWith("https://")) {
    fail("Falta fuente upstream HTTPS para " + spec.slug);
  }
  if (!sourcesText.includes(spec.slug)) fail("SOURCES.md no registra la edición " + spec.slug);
  const booksRoot = join(versionRoot, "books");
  const bookFiles = (await readdir(booksRoot)).filter(name => name.endsWith(".json")).sort();
  const verses = new Map();
  for (const file of bookFiles) {
    const bookText = await readFile(join(booksRoot, file), "utf8");
    const bookData = JSON.parse(bookText);
    if (!Array.isArray(bookData.chapters) || typeof bookData.book !== "string") fail("Archivo de libro inválido: " + spec.slug + "/" + file);
    for (const chapterData of bookData.chapters) {
      if (!Number.isInteger(chapterData.chapter) || !Array.isArray(chapterData.verses)) continue;
      for (const rawVerse of chapterData.verses) {
        if (!Number.isInteger(rawVerse.number) || typeof rawVerse.text !== "string") continue;
        const text = rawVerse.text.normalize("NFC").replace(/\s+/gu, " ").trim();
        if (text.length < 12) continue;
        const id = bookData.book + ":" + chapterData.chapter + ":" + rawVerse.number;
        if (!verses.has(id)) verses.set(id, {
          verseId: id, book: bookData.book, bookName: bookData.englishName ?? bookData.book,
          chapter: chapterData.chapter, verse: rawVerse.number, text,
          split: splitForChapter(bookData.book, chapterData.chapter)
        });
      }
    }
  }
  if (verses.size < 1000) fail("Muy pocos versículos utilizables en " + spec.slug + ": " + verses.size);
  return {
    ...spec, metadata, metadataSha256: hash(metadataText),
    sourceUrl: metadata.sourceUrl, verses,
    bookFileCount: bookFiles.length, verseCount: verses.size,
    rightsEvidence: "Pinned metadata.json declares license=public-domain and sourceVerified=true. licenseNote: " +
      metadata.licenseNote + " Canonical per-version rights table: https://github.com/" + SOURCE_REPO +
      "/blob/" + PINNED_COMMIT + "/SOURCES.md"
  };
}
async function main() {
  assertArea2ExternalDatasetAllowed(DATASET_ID, "training-pinned-commit");
  const rights = await readJson(RIGHTS_PATH);
  if (rights.datasetId !== DATASET_ID || rights.repository !== SOURCE_REPO || rights.pinnedCommit !== PINNED_COMMIT) {
    fail("El manifiesto local de derechos no coincide con el pin midvash.");
  }
  const readme = await readFile(join(SOURCE_ROOT, "README.md"), "utf8");
  const sourcesText = await readFile(join(SOURCE_ROOT, "SOURCES.md"), "utf8");
  const dataLicense = await readFile(join(SOURCE_ROOT, "DATA-LICENSE.md"), "utf8");
  if (!readme.includes("public domain") || !sourcesText.includes("Unverified provenance") ||
      !dataLicense.includes("Each version keeps its own license")) {
    fail("Faltan los documentos canónicos de derechos de midvash.");
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const allowedTags = new Set(catalog.targets.map(item => item.languageTag));
  const editions = [];
  for (const spec of rights.allowedEditions) editions.push(await loadEdition(SOURCE_ROOT, spec, allowedTags, sourcesText));
  const rowsBySplit = { train: [], dev: [], test: [] };
  const counts = new Map();
  const taskCounts = Object.fromEntries(TASKS.map(task => [task, { train: 0, dev: 0, test: 0 }]));
  const add = (row, group) => {
    if (addBounded(rowsBySplit, counts, row, group)) taskCounts[row.task][row.provenance.split]++;
  };
  for (const edition of editions) {
    const ordered = [...edition.verses.values()].sort((a,b) => a.verseId.localeCompare(b.verseId));
    const previousByChapter = new Map();
    for (const item of ordered) {
      const group = edition.language + "/" + edition.slug;
      add(makeMono(edition,item,"language-recognition",item.text,edition.languageTag,
        "language-label","source-annotated","Exact base-language tag in the pinned version metadata.",
        "metadata.json language=" + edition.language + " for version " + edition.slug),group);
      add(makeMono(edition,item,"syntax",item.text,syntaxTarget(item.text,edition.languageTag),
        "syntactic-analysis","machine-derived","Deterministic sentence and word segmentation; not an expert syntactic parse.",
        "Intl.Segmenter sentence/word boundaries with Unicode punctuation fallback"),group);
      const chapterKey=item.book+":"+item.chapter;
      const previous=previousByChapter.get(chapterKey);
      if(previous)add(makeMono(edition,item,"context",previous.text,item.text,
        "discourse-context","machine-derived","Adjacent source verses in the same book and chapter.",
        "Exact sequential verse order in the pinned version"),group);
      previousByChapter.set(chapterKey,item);
      const words=segmentWords(item.text,edition.languageTag);
      if(words.length>=4){
        const pivot=Math.max(1,Math.min(words.length-1,Math.floor(words.length*0.6)));
        add(makeMono(edition,item,"generation",words.slice(0,pivot).join(" "),words.slice(pivot).join(" "),
          "continuation","machine-derived","Continue a deterministic prefix of the source verse.",
          "Token sequence split at 60 percent using Intl.Segmenter"),group);
        const masked=words[Math.floor(words.length/2)];
        if(masked){
          const maskedText=item.text.replace(masked,"____");
          if(maskedText!==item.text)add(makeMono(edition,item,"comprehension",
            "Complete the missing word in "+item.bookName+" "+item.chapter+":"+item.verse+": "+maskedText,
            masked,"evidence-grounded-qa","machine-derived","Single-token cloze whose answer is copied from the source verse.",
            "Deterministic middle-token mask; answer is the exact source token"),group);
        }
      }
    }
  }
  const pairStats=[];
  for(const sourceEdition of editions){
    for(const targetEdition of editions){
      if(sourceEdition.languageTag===targetEdition.languageTag)continue;
      const commonIds=[...sourceEdition.verses.keys()].filter(id=>targetEdition.verses.has(id)).sort();
      const pairGroup=sourceEdition.language+"/"+sourceEdition.slug+"=>"+targetEdition.language+"/"+targetEdition.slug;
      let translationAdded=0,semanticPositiveAdded=0,semanticNegativeAdded=0;
      for(const id of commonIds){
        const sourceVerse=sourceEdition.verses.get(id),targetVerse=targetEdition.verses.get(id);
        if(sourceVerse.split!==targetVerse.split)continue;
        const split=sourceVerse.split;
        const sourceUrl=bookUrl(sourceEdition.language,sourceEdition.slug,sourceVerse.book);
        const targetUrl=bookUrl(targetEdition.language,targetEdition.slug,targetVerse.book);
        const sourceId=SOURCE_REPO+"@"+PINNED_COMMIT+":"+sourceEdition.language+"/"+sourceEdition.slug+
          "+"+targetEdition.language+"/"+targetEdition.slug;
        const pairEvidence=sourceEdition.rightsEvidence+" Paired with: "+targetEdition.rightsEvidence;
        const pairText=sourceVerse.text+"\n"+targetVerse.text;
        const provenance={
          rightsBasis:"public-domain",rightsEvidence:pairEvidence,
          sourceUrl,pairedSourceUrl:targetUrl,sourceId,
          documentId:id+":"+sourceEdition.slug+"=>"+targetEdition.slug,
          sha256:hash(pairText),split,domain:"religious-scripture",
          sourceEdition:sourceEdition.slug,targetEdition:targetEdition.slug,
          upstreamSourceUrl:sourceEdition.sourceUrl,pairedUpstreamSourceUrl:targetEdition.sourceUrl
        };
        const translationRow={
          task:"translation",sourceLanguageTag:sourceEdition.languageTag,targetLanguageTag:targetEdition.languageTag,
          inputText:sourceVerse.text,targetText:targetVerse.text,provenance,
          supervision:{kind:"parallel-translation",reviewStatus:"source-annotated",
            definition:"Exact same OSIS book/chapter/verse key across two source-verified Public Domain editions.",
            annotationSource:"Shared verse ID "+id+" across "+sourceEdition.slug+" and "+targetEdition.slug}
        };
        if(addBounded(rowsBySplit,counts,translationRow,pairGroup)){taskCounts.translation[split]++;translationAdded++;}
        const positiveInput="A: "+sourceVerse.text+"\nB: "+targetVerse.text;
        const positiveRow={
          task:"semantics",sourceLanguageTag:sourceEdition.languageTag,targetLanguageTag:targetEdition.languageTag,
          inputText:positiveInput,targetText:"equivalent",
          provenance:{...provenance,documentId:id+":"+sourceEdition.slug+"=>"+targetEdition.slug+":positive",sha256:hash(positiveInput+"\u0000equivalent")},
          supervision:{kind:"semantic-relation",reviewStatus:"machine-derived",
            definition:"Positive semantic pair from the same exact verse identifier across two translations.",
            annotationSource:"Shared verse ID "+id+" across source-verified editions"}
        };
        if(addBounded(rowsBySplit,counts,positiveRow,pairGroup+":positive")){taskCounts.semantics[split]++;semanticPositiveAdded++;}
        const targetCandidates=[...targetEdition.verses.values()].filter(candidate=>candidate.split===split&&candidate.book!==sourceVerse.book);
        if(targetCandidates.length){
          const negative=targetCandidates[Number.parseInt(hash(id+pairGroup).slice(0,8),16)%targetCandidates.length];
          const negativeInput="A: "+sourceVerse.text+"\nB: "+negative.text;
          const negativeRow={
            task:"semantics",sourceLanguageTag:sourceEdition.languageTag,targetLanguageTag:targetEdition.languageTag,
            inputText:negativeInput,targetText:"not-equivalent",
            provenance:{...provenance,documentId:id+":"+sourceEdition.slug+"=>"+targetEdition.slug+":negative:"+negative.verseId,
              pairedSourceUrl:bookUrl(targetEdition.language,targetEdition.slug,negative.book),
              sha256:hash(negativeInput+"\u0000not-equivalent")},
            supervision:{kind:"semantic-relation",reviewStatus:"machine-derived",
              definition:"Negative pair sampled from a different book; weak heuristic, not expert judgment.",
              annotationSource:"Different OSIS book identifiers for source and target verses"}
          };
          if(addBounded(rowsBySplit,counts,negativeRow,pairGroup+":negative")){taskCounts.semantics[split]++;semanticNegativeAdded++;}
        }
      }
      pairStats.push({sourceVersion:sourceEdition.language+"/"+sourceEdition.slug,targetVersion:targetEdition.language+"/"+targetEdition.slug,
        alignedVerseIds:commonIds.length,translationExamplesAdded:translationAdded,
        semanticPositiveExamplesAdded:semanticPositiveAdded,semanticNegativeExamplesAdded:semanticNegativeAdded});
    }
  }
  await mkdir(OUT,{recursive:true,mode:0o700});
  for(const split of ["train","dev","test"]){
    const body=rowsBySplit[split].map(JSON.stringify).join("\n")+(rowsBySplit[split].length?"\n":"");
    await writeFile(join(OUT,split+".jsonl"),body,{mode:0o600});
  }
  const manifest={
    status:"MIDVASH_SOURCE_VERIFIED_PUBLIC_DOMAIN_BIBLE_CORPUS_ACQUIRED",
    datasetId:DATASET_ID,repository:SOURCE_REPO,pinnedCommit:PINNED_COMMIT,
    readmeSha256:hash(readme),sourcesSha256:hash(sourcesText),dataLicenseSha256:hash(dataLicense),
    rightsManifestSha256:hash(await readFile(RIGHTS_PATH,"utf8")),
    acceptedVersions:editions.map(x=>({language:x.language,slug:x.slug,languageTag:x.languageTag,name:x.metadata.name,displayName:x.name,
      license:x.metadata.license,sourceVerified:x.metadata.sourceVerified,metadataSha256:x.metadataSha256,
      sourceUrl:x.sourceUrl,booksRead:x.bookFileCount,versesAccepted:x.verseCount})),
    excludedVersions:rights.excludedEditions,
    pairStats,taskCounts,
    exampleCounts:Object.fromEntries(Object.entries(taskCounts).map(([task,splits])=>[task,Object.values(splits).reduce((a,b)=>a+b,0)])),
    split:"Deterministic chapter-level hash; aligned editions from the same book/chapter remain in the same split.",
    samplingLimits:LIMITS,sourceTextIncludedInManifest:false,domain:"religious-scripture",
    limitations:[
      "Scripture-domain supplement only; not general narrative coverage.",
      "Only metadata license=public-domain and sourceVerified=true versions were opened.",
      "CC-BY, WLC-license, sourceVerified=false and jurisdictionally uncertain versions were excluded.",
      "Syntax, context, comprehension, generation and semantic labels are machine-derived weak supervision, not expert annotations."
    ]
  };
  await writeFile(join(OUT,"ACQUISITION-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({status:manifest.status,acceptedVersions:manifest.acceptedVersions.map(x=>x.language+"/"+x.slug),
    taskCounts,pairCount:pairStats.length,outputDirectory:OUT,sourceTextIncludedInManifest:false},null,2)+"\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error=>{
    process.stderr.write("MIDVASH PD BIBLE ACQUISITION FAILED: "+(error?.stack??String(error))+"\n");
    process.exitCode=1;
  });
}
