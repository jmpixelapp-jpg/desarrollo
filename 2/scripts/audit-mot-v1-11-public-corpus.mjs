async function executeMotV111({
  fetchJson = requestJson,
  prepareTraining = false,
  maxDocumentsPerLanguage = 512
} = {}) {
  invariant(Number.isSafeInteger(maxDocumentsPerLanguage) &&
    maxDocumentsPerLanguage >= 32 && maxDocumentsPerLanguage <= 2048,
    "el límite de documentos por idioma debe estar entre 32 y 2048.");
  const registry = JSON.parse(await readFile(REGISTRY_PATH, "utf8"));
  const source = registry.sources.find(item => item.datasetId === SOURCE_ID);
  const release = await fetchJson(API_RELEASE_URL);
  validateMotReleaseMetadata(release, source);
  if (prepareTraining) {
    invariant(source.trainingEligibility === "conditional-train-only-after-runtime-gates",
      "la fuente MOT no está habilitada para admisión condicional train-only.");
  }
  const apiAssets = new Map(release.assets.map(asset => [asset.name, asset]));
  const basePrivate = resolve(process.env.DATA30_MOT_PRIVATE_ROOT ||
    join(process.env.RUNNER_TEMP || tmpdir(), "area2-wikisource-private", "mot-v1.11"));
  await mkdir(basePrivate, { recursive: true, mode: 0o700 });
  const privateRoot = await mkdtemp(join(basePrivate, "work-"));
  const selectedByLanguage = new Map();
  try {
    const collect = prepareTraining
      ? (spec, data) => addDeterministicMotCandidate(
          selectedByLanguage, spec, data, source, maxDocumentsPerLanguage)
      : undefined;
    const results = [];
    const downloadConcurrency = 2;
    for (let offset = 0; offset < MOT_V111_ASSETS.length; offset += downloadConcurrency) {
      const batch = MOT_V111_ASSETS.slice(offset, offset + downloadConcurrency);
      const downloadReceipts = await mapMotAssetsWithConcurrency(
        batch,
        downloadConcurrency,
        async spec => withMotAuditStage(spec.asset, "download", () =>
          downloadAsset(apiAssets.get(spec.asset), join(privateRoot, spec.asset), spec.sha256))
      );
      // Keep archive listing, extraction, article validation and cleanup sequential:
      // the overlap is network-only, limiting peak disk use to one extraction plus
      // at most two compressed archives.
      for (let index = 0; index < batch.length; index += 1) {
        const spec = batch[index];
        results.push(await auditAsset(
          spec, apiAssets.get(spec.asset), privateRoot, collect, downloadReceipts[index]
        ));
      }
    }
    const total = results.reduce((sum, item) => ({
      compressedBytes: sum.compressedBytes + item.compressedBytes,
      uncompressedBytes: sum.uncompressedBytes + item.uncompressedBytes,
      articleFiles: sum.articleFiles + item.articleFiles,
      validArticleDocuments: sum.validArticleDocuments + item.validArticleDocuments,
      invalidArticleDocuments: sum.invalidArticleDocuments + item.invalidArticleDocuments,
      invalidJsonDocuments: sum.invalidJsonDocuments + item.invalidJsonDocuments,
      nonArticleJsonDocuments: sum.nonArticleJsonDocuments + item.nonArticleJsonDocuments,
      shortOrEmptyArticles: sum.shortOrEmptyArticles + item.shortOrEmptyArticles,
      siteLanguageMismatches: sum.siteLanguageMismatches + item.siteLanguageMismatches,
      missingSourceUrls: sum.missingSourceUrls + item.missingSourceUrls,
      invalidSourceUrls: sum.invalidSourceUrls + item.invalidSourceUrls,
      validHttpsSourceUrls: sum.validHttpsSourceUrls + item.validHttpsSourceUrls,
      publishedDatesPresent: sum.publishedDatesPresent + item.publishedDatesPresent,
      paragraphs: sum.paragraphs + item.paragraphs,
      unicodeCodePoints: sum.unicodeCodePoints + item.unicodeCodePoints
    }), {
      compressedBytes:0,uncompressedBytes:0,articleFiles:0,validArticleDocuments:0,
      invalidArticleDocuments:0,invalidJsonDocuments:0,nonArticleJsonDocuments:0,
      shortOrEmptyArticles:0,siteLanguageMismatches:0,
      missingSourceUrls:0,invalidSourceUrls:0,validHttpsSourceUrls:0,
      publishedDatesPresent:0,paragraphs:0,unicodeCodePoints:0
    });
    const languages = [...new Set(results.map(item => item.baseLanguage))].sort();
    invariant(languages.length === 9 &&
      results.every(item => item.validArticleDocuments > 0 &&
        item.invalidArticleDocuments === 0 &&
        item.siteLanguageMismatches === 0 &&
        item.invalidSourceUrls === 0 &&
        item.archiveSha256 === MOT_V111_ASSETS.find(pin => pin.asset === item.asset).sha256),
      "la cobertura, la procedencia o la integridad de alguno de los nueve assets MOT está incompleta.");
    let preparedTrainingPath = null;
    let preparedDocuments = 0;
    let preparedByLanguage = {};
    if (prepareTraining) {
      const languageRows = Object.fromEntries([...selectedByLanguage.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([language, state]) => [language, state.documents.map(item => item.document)]));
      preparedByLanguage = Object.fromEntries(Object.entries(languageRows)
        .map(([language, documents]) => [language, documents.length]));
      invariant(Object.keys(languageRows).length === 9 &&
        Object.values(languageRows).every(documents => documents.length >= 32),
        "el muestreo train-only no produjo al menos 32 artículos verificables por idioma.");
      const documents = Object.values(languageRows).flat();
      const seenTextHashes = new Set();
      for (const document of documents) {
        invariant(document.split === "train" && document.sourceId === SOURCE_ID &&
          document.datasetVersion === "v1.11" && document.license === "CC-BY-4.0" &&
          document.textSha256 === sha256MotValue(document.text) &&
          document.language === document.variant &&
          typeof document.sourceUrl === "string" && document.sourceUrl.startsWith("https://"),
          "un documento MOT preparado no cumple train-only, licencia, locale o integridad.");
        invariant(!seenTextHashes.has(document.textSha256),
          "el muestreo MOT contiene documentos de texto duplicados.");
        seenTextHashes.add(document.textSha256);
      }
      preparedTrainingPath = join(basePrivate, "prepared-training.jsonl");
      await writeFile(preparedTrainingPath,
        documents.map(document => JSON.stringify(document)).join("\n") + "\n",
        { encoding: "utf8", mode: 0o600, flag: "w" });
      preparedDocuments = documents.length;
    }
    const report = {
      status: prepareTraining
        ? "sha-pinned-article-audit-passed-train-only-sample-prepared"
        : "sha-pinned-article-audit-passed",
      datasetId: SOURCE_ID,
      datasetVersion: "v1.11",
      releasePublishedAt: release.published_at,
      license: "CC-BY-4.0",
      attribution: source.attribution,
      rightsEvidence: source.rightsEvidence,
      contentTypesIncluded: ["article"],
      contentTypesExcluded: ["audio","photo","video"],
      targetLanguages: languages,
      targetLanguageTags: results.map(item => item.languageTag),
      assets: results,
      totals: total,
      trainingDocumentsPrepared: preparedDocuments,
      trainingDocumentsPreparedByLanguage: preparedByLanguage,
      downloadConcurrency: 2,
      downloadStrategy: "bounded-parallel-download-pairs; sequential-archive-validation-and-extraction",
      trainingPerformed: false,
      trainingEligibility: prepareTraining ? "admitted-train-only-after-current-run-gates" : "not-requested",
      sourceTextIncluded: false,
      sourceUrlsIncluded: false,
      individualDocumentIdsIncluded: false,
      individualTextHashesIncluded: false,
      sha256PinsRequiredBeforeTraining: false,
      articleLanguageAndHttpsGatesPassed: true
    };
    return { report, preparedTrainingPath };
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
}

export async function auditMotV111(options = {}) {
  const { report } = await executeMotV111({ ...options, prepareTraining: false });
  return report;
}

export async function prepareMotV111TrainingCorpus(options = {}) {
  return executeMotV111({ ...options, prepareTraining: true });
}

async function main() {
  const report = await auditMotV111();
  const outputPath = process.env.DATA30_MOT_AUDIT_REPORT ||
    join(tmpdir(), "data30-mot-v111-audit-report.json");
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n",
    { encoding: "utf8", mode: 0o600 });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  process.stdout.write("Reporte agregado: " + outputPath + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
function summarizeMotAssetFailure(spec, error) {
  const allowedStages = new Set([
    "staging", "download", "tar-listing", "archive-extraction",
    "article-directory-discovery", "article-validation"
  ]);
  const stage = allowedStages.has(error?.motStage) ? error.motStage : "unknown";
  const errorName = typeof error?.name === "string" &&
    /^[A-Za-z][A-Za-z0-9]{0,39}$/u.test(error.name) ? error.name : "Error";
  const errorCode = typeof error?.code === "string" &&
    /^[A-Z0-9_]{1,24}$/u.test(error.code) ? error.code : null;
  return {
    asset: spec.asset,
    baseLanguage: spec.baseLanguage,
    languageTag: spec.languageTag,
    stage,
    errorName,
    errorCode
  };
}

async function executeMotV111({
  fetchJson = requestJson,
  prepareTraining = false,
  maxDocumentsPerLanguage = 512
} = {}) {
  invariant(Number.isSafeInteger(maxDocumentsPerLanguage) &&
    maxDocumentsPerLanguage >= 32 && maxDocumentsPerLanguage <= 2048,
    "el límite de documentos por idioma debe estar entre 32 y 2048.");
  const registry = JSON.parse(await readFile(REGISTRY_PATH, "utf8"));
  const source = registry.sources.find(item => item.datasetId === SOURCE_ID);
  const release = await fetchJson(API_RELEASE_URL);
  validateMotReleaseMetadata(release, source);
  if (prepareTraining) {
    invariant(source.trainingEligibility === "conditional-train-only-after-runtime-gates",
      "la fuente MOT no está habilitada para admisión condicional train-only.");
  }
  const apiAssets = new Map(release.assets.map(asset => [asset.name, asset]));
  const basePrivate = resolve(process.env.DATA30_MOT_PRIVATE_ROOT ||
    join(process.env.RUNNER_TEMP || tmpdir(), "area2-wikisource-private", "mot-v1.11"));
  await mkdir(basePrivate, { recursive: true, mode: 0o700 });
  const privateRoot = await mkdtemp(join(basePrivate, "work-"));
  const selectedByLanguage = new Map();
  try {
    const results = [];
    const assetFailures = [];
    const downloadConcurrency = 2;
    for (let offset = 0; offset < MOT_V111_ASSETS.length; offset += downloadConcurrency) {
      const batch = MOT_V111_ASSETS.slice(offset, offset + downloadConcurrency);
      const settledDownloads = await mapMotAssetsSettledWithConcurrency(
        batch,
        downloadConcurrency,
        async spec => withMotAuditStage(spec.asset, "download", () =>
          downloadAsset(apiAssets.get(spec.asset), join(privateRoot, spec.asset), spec.sha256))
      );

      // Download concurrency is bounded at two. Extraction and article
      // validation remain sequential so only one expanded archive is live.
      for (let index = 0; index < batch.length; index += 1) {
        const spec = batch[index];
        const downloaded = settledDownloads[index];
        if (downloaded.status !== "fulfilled") {
          assetFailures.push(summarizeMotAssetFailure(spec, downloaded.reason));
          await rm(join(privateRoot, spec.asset), { force: true });
          await rm(join(privateRoot, spec.asset.replace(/\.tgz$/u, "")),
            { recursive: true, force: true });
          continue;
        }

        // Candidate documents are staged per asset and committed only if the
        // complete archive/article audit succeeds. A late invalid article must
        // not leak earlier partial rows into the training corpus.
        const assetCandidates = new Map();
        const collect = prepareTraining
          ? (assetSpec, data) => addDeterministicMotCandidate(
              assetCandidates, assetSpec, data, source, maxDocumentsPerLanguage)
          : undefined;
        try {
          const audited = await auditAsset(
            spec, apiAssets.get(spec.asset), privateRoot, collect, downloaded.value
          );
          results.push(audited);
          for (const [language, state] of assetCandidates) {
            invariant(!selectedByLanguage.has(language),
              "más de un asset MOT intenta contribuir al mismo idioma base.");
            selectedByLanguage.set(language, state);
          }
        } catch (error) {
          assetFailures.push(summarizeMotAssetFailure(spec, error));
          await rm(join(privateRoot, spec.asset), { force: true });
          await rm(join(privateRoot, spec.asset.replace(/\.tgz$/u, "")),
            { recursive: true, force: true });
        }
      }
    }

    invariant(results.length > 0,
      "ninguno de los nueve assets MOT superó la descarga, integridad, estructura y validación de artículos.");

    const total = results.reduce((sum, item) => ({
      compressedBytes: sum.compressedBytes + item.compressedBytes,
      uncompressedBytes: sum.uncompressedBytes + item.uncompressedBytes,
      articleFiles: sum.articleFiles + item.articleFiles,
      validArticleDocuments: sum.validArticleDocuments + item.validArticleDocuments,
      invalidArticleDocuments: sum.invalidArticleDocuments + item.invalidArticleDocuments,
      invalidJsonDocuments: sum.invalidJsonDocuments + item.invalidJsonDocuments,
      nonArticleJsonDocuments: sum.nonArticleJsonDocuments + item.nonArticleJsonDocuments,
      shortOrEmptyArticles: sum.shortOrEmptyArticles + item.shortOrEmptyArticles,
      siteLanguageMismatches: sum.siteLanguageMismatches + item.siteLanguageMismatches,
      missingSourceUrls: sum.missingSourceUrls + item.missingSourceUrls,
      invalidSourceUrls: sum.invalidSourceUrls + item.invalidSourceUrls,
      validHttpsSourceUrls: sum.validHttpsSourceUrls + item.validHttpsSourceUrls,
      publishedDatesPresent: sum.publishedDatesPresent + item.publishedDatesPresent,
      paragraphs: sum.paragraphs + item.paragraphs,
      unicodeCodePoints: sum.unicodeCodePoints + item.unicodeCodePoints
    }), {
      compressedBytes:0,uncompressedBytes:0,articleFiles:0,validArticleDocuments:0,
      invalidArticleDocuments:0,invalidJsonDocuments:0,nonArticleJsonDocuments:0,
      shortOrEmptyArticles:0,siteLanguageMismatches:0,
      missingSourceUrls:0,invalidSourceUrls:0,validHttpsSourceUrls:0,
      publishedDatesPresent:0,paragraphs:0,unicodeCodePoints:0
    });
    const auditedLanguages = [...new Set(results.map(item => item.baseLanguage))].sort();
    const pinnedExpectedLanguages = [...new Set(MOT_V111_ASSETS.map(item => item.baseLanguage))].sort();
    const languagesMissingAssets = pinnedExpectedLanguages.filter(language =>
      !auditedLanguages.includes(language));

    invariant(results.every(item => item.validArticleDocuments > 0 &&
      item.invalidArticleDocuments === 0 &&
      item.siteLanguageMismatches === 0 &&
      item.invalidSourceUrls === 0 &&
      item.archiveSha256 === MOT_V111_ASSETS.find(pin => pin.asset === item.asset).sha256),
      "un asset contabilizado no supera los controles de artículo, idioma, HTTPS o hash.");

    let preparedTrainingPath = null;
    let preparedDocuments = 0;
    let preparedByLanguage = {};
    let trainingLanguagesExcluded = [];
    let trainingTargetLanguages = auditedLanguages;
    if (prepareTraining) {
      const allLanguageRows = Object.fromEntries([...selectedByLanguage.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([language, state]) => [language, state.documents.map(item => item.document)]));
      trainingLanguagesExcluded = Object.entries(allLanguageRows)
        .filter(([, documents]) => documents.length < 32)
        .map(([language, documents]) => ({
          language,
          selectedDocuments: documents.length,
          minimumRequiredDocuments: 32,
          reason: "below-minimum-train-only-document-count"
        }));
      const languageRows = Object.fromEntries(Object.entries(allLanguageRows)
        .filter(([, documents]) => documents.length >= 32));
      trainingTargetLanguages = Object.keys(languageRows).sort();
      invariant(trainingTargetLanguages.length > 0,
        "ningún idioma MOT superó el mínimo de 32 artículos únicos train-only después del muestreo.");
      preparedByLanguage = Object.fromEntries(Object.entries(languageRows)
        .map(([language, documents]) => [language, documents.length]));
      const documents = Object.values(languageRows).flat();
      const seenTextHashes = new Set();
      for (const document of documents) {
        invariant(document.split === "train" && document.sourceId === SOURCE_ID &&
          document.datasetVersion === "v1.11" && document.license === "CC-BY-4.0" &&
          document.textSha256 === sha256MotValue(document.text) &&
          document.language === document.variant &&
          typeof document.sourceUrl === "string" && document.sourceUrl.startsWith("https://"),
          "un documento MOT preparado no cumple train-only, licencia, locale o integridad.");
        invariant(!seenTextHashes.has(document.textSha256),
          "el muestreo MOT contiene documentos de texto duplicados.");
        seenTextHashes.add(document.textSha256);
      }
      preparedTrainingPath = join(basePrivate, "prepared-training.jsonl");
      await writeFile(preparedTrainingPath,
        documents.map(document => JSON.stringify(document)).join("\n") + "\n",
        { encoding: "utf8", mode: 0o600, flag: "w" });
      preparedDocuments = documents.length;
    }

    const targetLanguages = prepareTraining ? trainingTargetLanguages : auditedLanguages;
    const report = {
      status: prepareTraining
        ? "sha-pinned-article-audit-passed-train-only-sample-prepared"
        : "sha-pinned-article-audit-passed",
      datasetId: SOURCE_ID,
      datasetVersion: "v1.11",
      releasePublishedAt: release.published_at,
      license: "CC-BY-4.0",
      attribution: source.attribution,
      rightsEvidence: source.rightsEvidence,
      contentTypesIncluded: ["article"],
      contentTypesExcluded: ["audio","photo","video"],
      expectedTargetLanguages: pinnedExpectedLanguages,
      auditedTargetLanguages: auditedLanguages,
      targetLanguages,
      targetLanguageTags: results
        .filter(item => targetLanguages.includes(item.baseLanguage))
        .map(item => item.languageTag),
      assets: results,
      assetFailures,
      assetFailureCount: assetFailures.length,
      languagesMissingAssets,
      trainingLanguagesExcluded,
      coverageStatus: targetLanguages.length === pinnedExpectedLanguages.length ? "complete" : "partial",
      partialCoverage: targetLanguages.length < pinnedExpectedLanguages.length,
      totals: total,
      trainingDocumentsPrepared: preparedDocuments,
      trainingDocumentsPreparedByLanguage: preparedByLanguage,
      downloadConcurrency: 2,
      downloadStrategy: "bounded-parallel-download-pairs; sequential-archive-validation-and-extraction",
      trainingPerformed: false,
      trainingEligibility: prepareTraining ? "admitted-train-only-after-current-run-gates" : "not-requested",
      sourceTextIncluded: false,
      sourceUrlsIncluded: false,
      individualDocumentIdsIncluded: false,
      individualTextHashesIncluded: false,
      sha256PinsRequiredBeforeTraining: true,
      articleLanguageAndHttpsGatesPassed: true
    };
    return { report, preparedTrainingPath };
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
}
export async function auditMotV111(options = {}) {
  const { report } = await executeMotV111({ ...options, prepareTraining: false });
  return report;
}

export async function prepareMotV111TrainingCorpus(options = {}) {
  return executeMotV111({ ...options, prepareTraining: true });
}

async function main() {
  const report = await auditMotV111();
  const outputPath = process.env.DATA30_MOT_AUDIT_REPORT ||
    join(tmpdir(), "data30-mot-v111-audit-report.json");
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n",
    { encoding: "utf8", mode: 0o600 });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  process.stdout.write("Reporte agregado: " + outputPath + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
