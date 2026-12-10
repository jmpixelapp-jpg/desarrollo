import { createHash } from "node:crypto";
import { mkdir, writeFile, chmod, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_MANIFEST = path.join(ROOT, "data/source-corpus-intake/mcm-cc0-narrative-manifest-2026-12-10.json");
const SOURCE_HOST = "https://raw.githubusercontent.com/tideswellgroup/multilingual-classics-markdown";
const REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
});
const fail = message => { throw new TypeError("MCM CC0 narrative intake: " + message); };
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const safeId = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(value);
const dateOnly = value => {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : "";
};
function gitBlobSha1(bytes) {
  const header = Buffer.from("blob " + bytes.length + "\0", "utf8");
  return createHash("sha1").update(Buffer.concat([header, bytes])).digest("hex");
}
function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/u);
  if (!match) fail("la fuente no contiene frontmatter YAML delimitado.");
  const metadata = Object.create(null);
  for (const line of match[1].split(/\r?\n/u)) {
    const field = line.match(/^([a-z_]+):\s*(.*)$/u);
    if (!field) continue;
    let value = field[2].trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1).replace(/\\(["\\])/gu, "$1");
    metadata[field[1]] = value;
  }
  return { metadata, body: match[2] };
}
function hasDirectContactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  return (text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [])
    .some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
export function splitNarrativeSections(text) {
  if (typeof text !== "string" || text.trim().length < 200) fail("texto de obra vacío o demasiado corto.");
  const lines = text.replace(/\r\n?/gu, "\n").split("\n");
  const sections = [];
  let heading = "opening";
  let buffer = [];
  let sawHeading = false;
  const flush = () => {
    const value = [heading === "opening" ? "" : heading, ...buffer].join("\n").trim();
    if ([...value].length >= 80) sections.push({ heading, text: value });
    buffer = [];
  };
  for (const line of lines) {
    if (/^#{1,3}\s+\S/u.test(line)) {
      flush();
      heading = line.trim();
      sawHeading = true;
    } else {
      buffer.push(line);
    }
  }
  flush();
  if (!sawHeading || sections.length < 2) fail("se requieren al menos dos secciones narrativas ordenadas por obra.");
  return Object.freeze(sections.map((section, index) => Object.freeze({
    ...section, sequenceIndex: index
  })));
}
function sourceBlobUrl(release, sourcePath) {
  return "https://github.com/" + REPOSITORY + "/blob/" + release + "/" +
    sourcePath.split("/").map(encodeURIComponent).join("/");
}
function layer(name, licenseId, evidenceUrl, reviewMethod, reviewedAt, reviewBasis) {
  return Object.freeze({
    layer: name, licenseId, evidenceUrl,
    rightsReview: {
      status: "approved", reviewerReference: "assistant-ai", reviewedAt,
      method: reviewMethod, jurisdiction: "Brazil", evidenceUrl, reviewBasis
    },
    permissions: PERMISSIONS, attributionRequired: false
  });
}
export function buildMcmNarrativeInput(manifest, sourceContents, licenseText, retrievedAt = manifest?.retrievedAt) {
  if (!manifest || manifest.schemaVersion !== "1.0.0" || manifest.datasetId !== "mcm-cc0-narrative" ||
      manifest.provider !== REPOSITORY || !/^[0-9a-f]{40}$/u.test(manifest.release ?? "") ||
      manifest.licenseId !== "CC0-1.0" || manifest.jurisdiction !== "Brazil" ||
      !Array.isArray(manifest.works) || manifest.works.length !== 2 ||
      !dateOnly(retrievedAt) || !sourceContents || typeof sourceContents !== "object") {
    fail("manifiesto de adquisición o conjunto de obras no admitido.");
  }
  if (typeof licenseText !== "string" ||
      !licenseText.includes("CC0 1.0 Universal Public Domain Dedication") ||
      !licenseText.includes("markdown rendition of each text") ||
      !licenseText.includes("even for commercial purposes")) {
    fail("la licencia CC0 exacta no acredita derechos de la contribución Markdown.");
  }
  const trainWorks = manifest.works.filter(work => work.split === "train");
  const testWorks = manifest.works.filter(work => work.split === "test");
  if (trainWorks.length !== 1 || testWorks.length !== 1) fail("el piloto exige una obra íntegra de train y otra de test.");
  const seenWorkIds = new Set();
  const records = [];
  const assignments = [];
  const privacyReviews = [];
  const workReports = [];
  const licenseUrl = "https://github.com/" + REPOSITORY + "/blob/" + manifest.release + "/" +
    manifest.licenseFilePath.split("/").map(encodeURIComponent).join("/");
  for (const work of manifest.works) {
    if (!work || !safeId(work.workId) || !safeId(work.sourceRecordPrefix) ||
        seenWorkIds.has(work.workId) || work.language !== "en" || work.variant !== "en-CA" ||
        !Number.isSafeInteger(work.publicationYear) || !Number.isSafeInteger(work.authorDeathYear) ||
        work.split !== "train" && work.split !== "test" ||
        !safeId(work.title.replace(/[^A-Za-z0-9]+/gu, "-").replace(/^-|-$/gu, "")) ||
        typeof work.author !== "string" || !work.author.trim() ||
        typeof work.sourcePath !== "string" || !work.sourcePath.startsWith("books/en-CA/") ||
        !/^[0-9a-f]{40}$/u.test(work.sourceBlobSha1 ?? "") ||
        !/^https:\/\//u.test(work.authorDeathEvidenceUrl ?? "") ||
        !/^https:\/\//u.test(work.sourceUrl ?? "") ||
        typeof work.variantReviewBasis !== "string" || work.variantReviewBasis.length < 80 || work.variantReviewBasis.length > 4000) {
      fail("identidad, derechos o variante de obra inválidos.");
    }
    seenWorkIds.add(work.workId);
    const publicDomainFromYear = work.authorDeathYear + 71;
    if (work.publicationYear >= publicDomainFromYear || publicDomainFromYear > Number(dateOnly(retrievedAt).slice(0, 4))) {
      fail("la obra no ha superado el plazo patrimonial brasileño calculado.");
    }
    const raw = sourceContents[work.sourcePath];
    if (typeof raw !== "string" || !raw.trim()) fail("falta el contenido de una obra fijada.");
    const bytes = Buffer.from(raw, "utf8");
    if (gitBlobSha1(bytes) !== work.sourceBlobSha1) fail("el blob SHA-1 de la obra no coincide con el commit fijado.");
    const { metadata, body } = parseFrontmatter(raw);
    if (metadata.title !== work.title || metadata.author !== work.author ||
        metadata.language !== work.variant || Number(metadata.year) !== work.publicationYear ||
        metadata.source !== "Project Gutenberg" || metadata.source_url !== work.sourceUrl ||
        metadata.license !== "Public domain in the United States") {
      fail("el frontmatter de la fuente no coincide con el manifiesto exacto.");
    }
    const sections = splitNarrativeSections(body);
    const sourceUrl = sourceBlobUrl(manifest.release, work.sourcePath);
    const workBasis = "Revisión asistida por IA de la obra exacta " + work.title + " (" + work.publicationYear +
      "), autor " + work.author + ", fallecido en " + work.authorDeathYear + ". La evidencia biográfica específica confirma el año de fallecimiento: " +
      work.authorDeathEvidenceUrl + ". La Lei brasileira 9.610/1998, art. 41 (https://www.planalto.gov.br/ccivil_03/leis/l9610.htm), " +
      "cuenta 70 años desde el 1 de enero siguiente al fallecimiento; el plazo termina el 31 de diciembre de " +
      (work.authorDeathYear + 70) + " y la obra está en dominio público en Brasil desde el 1 de enero de " +
      publicDomainFromYear + ". El repositorio MCM declara CC0 para su curation, frontmatter y rendition Markdown, sin reclamar derechos que no posee; " +
      "la obra subyacente se revisa separadamente. No es certificación jurídica.";
    const reviewDate = dateOnly(retrievedAt);
    const rightsLayers = [
      layer("text", "CC0-1.0", licenseUrl, "assistant-ai-evidence-review", reviewDate,
        "La licencia de contenido del commit fijado dedica la rendition Markdown a CC0 y permite uso comercial: " + licenseUrl),
      layer("underlying-work", "public-domain", work.authorDeathEvidenceUrl, "assistant-ai-evidence-review",
        reviewDate, workBasis),
      layer("transcription", "CC0-1.0", licenseUrl, "assistant-ai-evidence-review", reviewDate,
        "La contribución Markdown de esta obra está cubierta por la dedicación CC0 del repositorio; el texto original se verifica separadamente como dominio público en Brasil.")
    ];
    const privacyReview = {
      workId: work.workId, status: "approved", method: "assistant-ai-privacy-evidence-review",
      reviewerReference: "assistant-ai", confidence: "high", reviewedAt: reviewDate, evidenceUrl: sourceUrl,
      reviewBasis: "Cribado automatizado de correo y teléfono directo sobre cada fragmento; el corpus es literatura publicada y no se incluyen metadatos de lectores, trabajadores ni colaboradores."
    };
    privacyReviews.push(privacyReview);
    for (const section of sections) {
      if (hasDirectContactDetails(section.text)) fail("posible dato de contacto en una sección; obra en cuarentena.");
      const sourceRecordId = work.sourceRecordPrefix + "-section-" + String(section.sequenceIndex + 1).padStart(3, "0");
      if (!safeId(sourceRecordId)) fail("sourceRecordId no canónico.");
      const textSha256 = sha256(section.text);
      const rightsManifest = {
        provider: REPOSITORY, title: work.title, authorOrRightsholder: work.author,
        sourceUrl, release: manifest.release, retrievedAt, checksumSha256: textSha256,
        textLicenseId: "CC0-1.0", annotationLicenseId: "project-owned-internal",
        jurisdiction: "Brazil", permissions: PERMISSIONS, retention: "private-temporary-training-package; delete-after-training",
        accessControl: "outside-repository-restricted-file-mode-0600", attributionRequired: false,
        upstreamSourceUrl: work.sourceUrl, rightsLayers
      };
      const variantReview = {
        status: "approved", reviewerReference: "assistant-ai", reviewedAt: reviewDate,
        method: "assistant-ai-locale-evidence-review", evidenceUrl: sourceUrl,
        languageTag: work.variant, confidence: "high",
        evidenceReference: "El frontmatter del archivo exacto fijado en " + sourceUrl +
          " declara literalmente language: " + work.variant + " y documenta la edición de origen " + work.sourceUrl + ".",
        reviewBasis: work.variantReviewBasis
      };
      records.push({
        sourceRecordId, sourceId: manifest.datasetId + "-en-ca", title: work.title, creator: work.author,
        sourceUrl, release: manifest.release, text: section.text, textSha256,
        language: work.language, variant: work.variant, languageTagWasExplicit: true,
        speakerMetadataIncluded: false, audioIncluded: false, workId: work.workId,
        continuity: { continuityId: work.workId, sequenceIndex: section.sequenceIndex, sequenceOffset: 0 },
        licenseId: "CC0-1.0", rightsEvidenceUrl: licenseUrl, jurisdiction: "Brazil",
        rightsManifest, variantReview
      });
      assignments.push({
        sourceRecordId, workId: work.workId, sequenceIndex: section.sequenceIndex,
        sequenceOffset: 0, split: work.split
      });
    }
    workReports.push({
      workId: work.workId, split: work.split, sections: sections.length,
      sourceBlobVerified: true, brazilPublicDomainFrom: String(publicDomainFromYear),
      language: work.language, variant: work.variant
    });
  }
  return Object.freeze({
    records: Object.freeze(records), sequenceManifest: Object.freeze({
      schemaVersion: "1.0.0", datasetId: "data30-reviewed-narrative",
      datasetVersion: manifest.datasetVersion, retrievedAt,
      records: Object.freeze(assignments), privacyReviews: Object.freeze(privacyReviews)
    }),
    report: Object.freeze({
      status: "mcm-cc0-narrative-acquired-and-prepared-private",
      source: REPOSITORY, release: manifest.release, license: "CC0-1.0",
      sourceWorks: workReports.length, sourceRecords: records.length,
      trainWorks: trainWorks.length, testWorks: testWorks.length,
      sectionsBySplit: {
        train: assignments.filter(item => item.split === "train").length,
        test: assignments.filter(item => item.split === "test").length
      },
      languages: [...new Set(records.map(item => item.language))],
      variants: [...new Set(records.map(item => item.variant))],
      rawTextInReport: false, directContactPatternsDetected: 0,
      limitations: [
        "Dos obras y una variante regional: piloto, no cobertura 30/97.",
        "Las etiquetas de las ocho tareas se generan después mediante señales débiles del proyecto; no son gold humano.",
        "Revisión de derechos y variante asistida por IA, no certificación legal ni revisión humana independiente."
      ]
    })
  });
}
async function fetchPinnedText(release, sourcePath) {
  const url = SOURCE_HOST + "/" + release + "/" + sourcePath.split("/").map(encodeURIComponent).join("/");
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: "error", headers: { "accept": "text/plain" } });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, attempt * 1000));
    }
  }
  fail("no se pudo adquirir la fuente fijada.");
}
function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}
export async function acquireMcmCc0NarrativeTraining({ manifestPath = DEFAULT_MANIFEST, outputDir, retrievedAt } = {}) {
  if (typeof outputDir !== "string" || !path.isAbsolute(outputDir)) fail("outputDir debe ser una ruta absoluta privada.");
  const output = path.resolve(outputDir);
  const repo = await realpath(ROOT);
  await mkdir(output, { recursive: true, mode: 0o700 });
  await chmod(output, 0o700);
  const outputReal = await realpath(output);
  if (within(repo, outputReal)) fail("el staging privado debe quedar fuera del repositorio.");
  const manifest = JSON.parse(await (await import("node:fs/promises")).readFile(manifestPath, "utf8"));
  const fetched = {};
  for (const work of manifest.works) {
    const bytes = await fetchPinnedText(manifest.release, work.sourcePath);
    if (gitBlobSha1(bytes) !== work.sourceBlobSha1) fail("SHA-1 Git del archivo fuente no coincide.");
    fetched[work.sourcePath] = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  const licenseBytes = await fetchPinnedText(manifest.release, manifest.licenseFilePath);
  if (gitBlobSha1(licenseBytes) !== manifest.licenseFileBlobSha1) fail("SHA-1 Git de la licencia no coincide.");
  const licenseText = new TextDecoder("utf-8", { fatal: true }).decode(licenseBytes);
  const timestamp = retrievedAt ?? new Date().toISOString();
  const prepared = buildMcmNarrativeInput(manifest, fetched, licenseText, timestamp);
  const writePrivate = async (name, value) => writeFile(path.join(output, name), value, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writePrivate("fragments.jsonl", prepared.records.map(record => JSON.stringify(record)).join("\n") + "\n");
  await writePrivate("sequence-manifest.json", JSON.stringify(prepared.sequenceManifest, null, 2) + "\n");
  await writePrivate("acquisition-report.json", JSON.stringify(prepared.report, null, 2) + "\n");
  return Object.freeze({ ...prepared.report, outputDir: output, rawTextWrittenToReport: false });
}
const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  const outputIndex = process.argv.indexOf("--output-dir");
  const outputDir = outputIndex >= 0 ? process.argv[outputIndex + 1] : process.env.MCM_NARRATIVE_PRIVATE_ROOT;
  try {
    const result = await acquireMcmCc0NarrativeTraining({ outputDir });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
