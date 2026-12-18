import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { chmod, lstat, readFile, readdir, rename, realpath, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";
import { fingerprintNarrativeNeuralModelArtifact } from "./narrative-neural-checkpoint-compatibility.mjs";

const ENVELOPE_FORMAT = "comprension30-encrypted-neural-checkpoint";
const BUNDLE_SCHEMA = "1.0.0";
const MANIFEST_NAME = "latest.json";
const MAX_RETAINED_CHECKPOINTS = 5;
// A damaged but syntactically valid manifest must not hide an authenticated backup.
const MAX_CHECKPOINT_SCAN = 100;

function isInside(parent, candidate) {
  const rel = relative(parent, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}

function keyBytes(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError("COMPRENSION30_CHECKPOINT_KEY es obligatorio para persistir pesos neuronales.");
  }
  const raw = value.trim();
  let key;
  if (/^[a-f0-9]{64}$/iu.test(raw)) key = Buffer.from(raw, "hex");
  else key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new TypeError("La clave del checkpoint debe contener exactamente 32 bytes (hexadecimal de 64 caracteres o Base64).");
  return key;
}

function keyIdentifier(key) {
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

const SEQUENCE_TASKS = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
const MAX_MODEL_WEIGHT = 1_000_000;

function validateSequenceArtifact(artifact, label) {
  const fail = () => { throw new TypeError(label + " neuronal incompleto o incompatible."); };
  if (!artifact || artifact.format !== "comprension30-sequence-neural-model" ||
      artifact.version !== "0.7.0" ||
      artifact.architecture !== "locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2" ||
      !Number.isSafeInteger(artifact.tokenSize) || artifact.tokenSize < 16 || artifact.tokenSize > 256 ||
      !Number.isSafeInteger(artifact.hiddenSize) || artifact.hiddenSize < 8 || artifact.hiddenSize > 256 ||
      !Number.isSafeInteger(artifact.maxTokens) || artifact.maxTokens < 8 || artifact.maxTokens > 256 ||
      !Number.isSafeInteger(artifact.seed) ||
      !Array.isArray(artifact.trainingWorkHashes) ||
      !artifact.trainingWorkHashes.every(value => typeof value === "string" && /^[0-9a-f]{8}$/u.test(value))) fail();
  const training = artifact.training;
  const sortedStrings = value => Array.isArray(value) && value.length > 0 &&
    value.every((item, index, values) => typeof item === "string" && item.length > 0 &&
      item.trim() === item && (index === 0 || values[index - 1] < item));
  if (!sortedStrings(training?.languages) || !sortedStrings(training?.variants) ||
      !Array.isArray(training?.languageVariants) || training.languageVariants.length === 0 ||
      !training.languageVariants.every((pair, index, values) =>
        typeof pair === "string" && pair.includes("/") && pair.indexOf("/") > 0 &&
        pair.indexOf("/") < pair.length - 1 && (index === 0 || values[index - 1] < pair) &&
        training.languages.includes(pair.slice(0, pair.indexOf("/"))) &&
        training.variants.includes(pair.slice(pair.indexOf("/") + 1))) ||
      (artifact.decisionThresholds !== undefined &&
        (!artifact.decisionThresholds || typeof artifact.decisionThresholds !== "object" ||
          Object.entries(artifact.decisionThresholds).some(([task, value]) =>
            !SEQUENCE_TASKS.includes(task) || !Number.isFinite(value) || value < 0 || value > 1)))) fail();
  const h = artifact.hiddenSize, t = artifact.tokenSize;
  const bounded = value => Number.isFinite(value) && Math.abs(value) <= MAX_MODEL_WEIGHT;
  const matrix = (value, rows, columns) => Array.isArray(value) && value.length === rows &&
    value.every(row => Array.isArray(row) && row.length === columns && row.every(bounded));
  if (!matrix(artifact.inputWeights, h, t) || !matrix(artifact.recurrentWeights, h, h) ||
      !Array.isArray(artifact.recurrentBias) || artifact.recurrentBias.length !== h ||
      !artifact.recurrentBias.every(bounded) ||
      (artifact.lexicalEmbeddingBuckets !== undefined &&
        !matrix(artifact.lexicalEmbeddingBuckets, 256, t))) fail();
  const heads = artifact.heads;
  if (!heads || typeof heads !== "object" ||
      JSON.stringify(Object.keys(heads).sort()) !== JSON.stringify([...SEQUENCE_TASKS].sort())) fail();
  for (const task of SEQUENCE_TASKS) {
    const head = heads[task];
    if (!head || !Array.isArray(head.labels) || head.labels.length < 2 ||
        !head.labels.every((value, index, values) => typeof value === "string" && value.length > 0 &&
          value.trim() === value && (index === 0 || values[index - 1] < value)) ||
        !matrix(head.weights, head.labels.length, h) ||
        !Array.isArray(head.bias) || head.bias.length !== head.labels.length ||
        !head.bias.every(bounded)) fail();
  }
}

function validateBundle(bundle) {
  if (!bundle || typeof bundle !== "object" || bundle.schemaVersion !== BUNDLE_SCHEMA ||
      !bundle.model || bundle.model.format !== "comprension30-sequence-neural-model" ||
      typeof bundle.model.version !== "string" || typeof bundle.model.architecture !== "string" ||
      !bundle.metadata || typeof bundle.metadata !== "object") {
    throw new TypeError("El paquete de checkpoint COMPRENSIÓN-30 tiene un esquema o modelo incompatible.");
  }
  validateSequenceArtifact(bundle.model, "El modelo principal");
  if (bundle.metadata.modelSha256 !== fingerprintNarrativeNeuralModelArtifact(bundle.model)) {
    throw new TypeError("La huella SHA-256 del modelo no coincide con los pesos del checkpoint.");
  }
  if (bundle.memoryEncoder !== null && bundle.memoryEncoder !== undefined) {
    validateSequenceArtifact(bundle.memoryEncoder, "El encoder de memoria");
  }
  if (bundle.memoryRetriever !== null && bundle.memoryRetriever !== undefined &&
      bundle.memoryRetriever.format !== "comprension30-joint-narrative-memory") {
    throw new TypeError("El recuperador de memoria del checkpoint es incompatible.");
  }
  const hasMemoryEncoder = bundle.memoryEncoder !== null && bundle.memoryEncoder !== undefined;
  const hasMemoryRetriever = bundle.memoryRetriever !== null && bundle.memoryRetriever !== undefined;
  if (hasMemoryEncoder !== hasMemoryRetriever) {
    throw new TypeError("El checkpoint debe conservar conjuntamente el encoder y el recuperador de memoria.");
  }
  if (hasMemoryEncoder) {
    const encoder = bundle.memoryEncoder;
    const retriever = bundle.memoryRetriever;
    if (typeof encoder.version !== "string" || !encoder.version ||
        !Number.isSafeInteger(encoder.hiddenSize) || encoder.hiddenSize < 8 ||
        typeof retriever.encoderModelVersion !== "string" || !retriever.encoderModelVersion ||
        !retriever.encoderModelVersion.startsWith(encoder.version + "@") ||
        !Array.isArray(retriever.weights) || retriever.weights.length !== encoder.hiddenSize ||
        !retriever.weights.every(value => Number.isFinite(value) && Math.abs(value) <= MAX_MODEL_WEIGHT) ||
        !Number.isFinite(retriever.bias) || Math.abs(retriever.bias) > MAX_MODEL_WEIGHT ||
        !Number.isFinite(retriever.noAnswerThreshold) ||
        retriever.noAnswerThreshold < 0 || retriever.noAnswerThreshold > 1 ||
        (retriever.pairScorer !== undefined &&
          !["joint-retrieval-bptt", "sequence-memory-classifier"].includes(retriever.pairScorer)) ||
        (retriever.queryAnswerability !== undefined && (() => {
          const head = retriever.queryAnswerability;
          const training = head?.training;
          return head?.featureVersion !== "max-second-margin-mean-v1" ||
            !Array.isArray(head.means) || head.means.length !== 4 || !head.means.every(Number.isFinite) ||
            !Array.isArray(head.scales) || head.scales.length !== 4 ||
            !head.scales.every(value => Number.isFinite(value) && value > 0) ||
            !Array.isArray(head.weights) || head.weights.length !== 4 || !head.weights.every(Number.isFinite) ||
            !Number.isFinite(head.bias) || training?.supervision !== "train-only" ||
            !Number.isSafeInteger(training.examples) || training.examples < 2 ||
            !Number.isSafeInteger(training.epochs) || training.epochs < 1 ||
            !Number.isFinite(training.learningRate) || training.learningRate <= 0 ||
            !Number.isFinite(training.l2) || training.l2 < 0 || !Number.isFinite(training.loss);
        })())) {
      throw new TypeError("El encoder y el recuperador de memoria tienen dimensiones o parámetros incompatibles.");
    }
  }
}

async function atomicWrite(directory, filename, data) {
  const temporary = resolve(directory, "." + filename + "." + randomBytes(8).toString("hex") + ".tmp");
  const target = resolve(directory, filename);
  await writeFile(temporary, data, { flag: "wx", mode: 0o600 });
  try {
    await chmod(temporary, 0o600);
    // rename preserves the already-restricted mode. Do not perform a fallible
    // post-rename chmod: that could report failure after replacing a valid index.
    await rename(temporary, target);
  } catch (error) {
    // A failed manifest replacement must not leave ambiguous temporary files.
    // The prior target remains untouched when rename itself fails.
    await unlink(temporary).catch(() => {});
    throw error;
  }
}

async function privateStoreDirectory(directory, repositoryRoot) {
  if (typeof directory !== "string" || !directory.trim()) {
    throw new TypeError("La ruta de persistencia de checkpoints no es válida.");
  }
  const root = await realpath(resolve(repositoryRoot));
  const canonical = await preparePrivateNarrativeArtifactDirectory(directory, root);
  const metadata = await lstat(canonical);
  if (metadata.isSymbolicLink() || !metadata.isDirectory() || isInside(root, canonical)) {
    throw new TypeError("El almacenamiento neuronal debe ser un directorio privado real fuera del repositorio.");
  }
  if (process.platform !== "win32" && (metadata.mode & 0o077) !== 0) {
    throw new TypeError("El almacenamiento neuronal debe conservar permisos 0700.");
  }
  return canonical;
}

async function listSafeCheckpointFiles(directory) {
  const names = (await readdir(directory))
    .filter(file => /^checkpoint-[A-Za-z0-9-]+\.enc$/u.test(file));
  // Filenames are generated from sortable UTC timestamps. Never let an
  // untrusted manifest reorder recovery or starve a newer on-disk checkpoint.
  const ordered = names.sort().reverse();
  const safe = [];
  for (const file of ordered) {
    try {
      const metadata = await lstat(resolve(directory, file));
      if (metadata.isSymbolicLink() || !metadata.isFile() ||
          metadata.size < 64 || metadata.size > 256 * 1024 * 1024) continue;
      if (process.platform !== "win32" && (metadata.mode & 0o077) !== 0) continue;
      safe.push(file);
    } catch { /* Ignore files that disappear or cannot be inspected. */ }
    if (safe.length >= MAX_CHECKPOINT_SCAN) break;
  }
  return safe;
}

function decodeEnvelope(envelope, key) {
  if (!envelope || envelope.format !== ENVELOPE_FORMAT || envelope.schemaVersion !== BUNDLE_SCHEMA ||
      envelope.algorithm !== "aes-256-gcm" || envelope.keyId !== keyIdentifier(key) ||
      typeof envelope.iv !== "string" || typeof envelope.tag !== "string" ||
      typeof envelope.ciphertext !== "string" || typeof envelope.sha256 !== "string") {
    throw new TypeError("Sobre de checkpoint inválido o incompatible con la clave disponible.");
  }
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  if (sha256(ciphertext) !== envelope.sha256) throw new Error("La suma SHA-256 del checkpoint no coincide.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64"));
  decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const bundle = JSON.parse(plaintext.toString("utf8"));
  validateBundle(bundle);
  return bundle;
}

/** Save an authenticated, encrypted model bundle without placing plaintext weights in Git. */
export async function savePrivateNeuralCheckpoint(directory, bundle, secret, repositoryRoot) {
  validateBundle(bundle);
  const key = keyBytes(secret);
  const targetDirectory = await privateStoreDirectory(directory, repositoryRoot);
  // Never silently prune backups encrypted with a previous key. Key rotation
  // requires an explicit decrypt-and-reencrypt migration with the old key.
  const existingCheckpointFiles = (await readdir(targetDirectory))
    .filter(file => /^checkpoint-[A-Za-z0-9-]+\.enc$/u.test(file));
  for (const file of existingCheckpointFiles) {
    try {
      const filePath = resolve(targetDirectory, file);
      const metadata = await lstat(filePath);
      if (metadata.isSymbolicLink() || !metadata.isFile() ||
          metadata.size < 64 || metadata.size > 256 * 1024 * 1024) continue;
      const storedEnvelope = JSON.parse(await readFile(filePath, "utf8"));
      if (storedEnvelope?.format === ENVELOPE_FORMAT &&
          typeof storedEnvelope.keyId === "string" &&
          storedEnvelope.keyId !== keyIdentifier(key)) {
        throw new Error("Se detectaron checkpoints cifrados con otra clave. Se conserva el historial; la rotación exige migración explícita con la clave anterior.");
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("rotación exige migración")) throw error;
    }
  }
  const plaintext = Buffer.from(JSON.stringify(bundle), "utf8");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const envelope = {
    format: ENVELOPE_FORMAT,
    schemaVersion: BUNDLE_SCHEMA,
    algorithm: "aes-256-gcm",
    keyId: keyIdentifier(key),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    sha256: sha256(ciphertext)
  };
  const timestamp = new Date().toISOString().replace(/[:.]/gu, "-");
  // Keep filenames lexicographically ordered even when several checkpoints are saved
  // within the same millisecond; random suffixes alone can select an older backup.
  const version = timestamp + "-" + process.hrtime.bigint().toString(36) + "-" + randomBytes(2).toString("hex");
  const filename = "checkpoint-" + version + ".enc";
  await atomicWrite(targetDirectory, filename, JSON.stringify(envelope) + "\n");

  // Rebuild retention from files that actually authenticate with this key.
  // A syntactically valid manifest is only an index, never proof that its
  // entries exist or that omitted backups may safely be deleted.
  const previous = [];
  // Prefer entries from the prior index, then inspect disk orphans. Bound the
  // work, but never delete files outside the set actually inspected.
  // Rebuild retention from the bounded on-disk scan, never from manifest order.
  const scannedFiles = new Set((await listSafeCheckpointFiles(targetDirectory))
    .filter(file => file !== filename));
  for (const file of scannedFiles) {
    try {
      const filePath = resolve(targetDirectory, file);
      const metadata = await lstat(filePath);
      if (metadata.isSymbolicLink() || !metadata.isFile() ||
          metadata.size < 64 || metadata.size > 256 * 1024 * 1024) continue;
      if (process.platform !== "win32" && (metadata.mode & 0o077) !== 0) continue;
      const storedEnvelope = JSON.parse(await readFile(filePath, "utf8"));
      const storedBundle = decodeEnvelope(storedEnvelope, key);
      previous.push({
        version: file.slice("checkpoint-".length, -".enc".length),
        file,
        createdAt: metadata.mtime.toISOString(),
        modelVersion: storedBundle.model.version,
        architecture: storedBundle.model.architecture,
        keyId: storedEnvelope.keyId,
        sha256: storedEnvelope.sha256
      });
      if (previous.length >= MAX_RETAINED_CHECKPOINTS - 1) break;
    } catch { /* Preserve only authenticated, compatible checkpoint files. */ }
  }
  const entry = {
    version, file: filename, createdAt: new Date().toISOString(),
    modelVersion: bundle.model.version, architecture: bundle.model.architecture,
    keyId: envelope.keyId, sha256: envelope.sha256
  };
  const uniquePrevious = [...new Map(previous
    .filter(item => item.file !== filename)
    .map(item => [item.file, item])).values()];
  const checkpoints = [entry, ...uniquePrevious].slice(0, MAX_RETAINED_CHECKPOINTS);
  await atomicWrite(targetDirectory, MANIFEST_NAME, JSON.stringify({
    format: "comprension30-checkpoint-index", schemaVersion: BUNDLE_SCHEMA, checkpoints
  }, null, 2) + "\n");
  // Prune only after the new index is durable. If the old index was damaged,
  // retain every old file until a later successful save can safely reconcile it.
  {
    const retained = new Set(checkpoints.map(item => item.file));
    const obsolete = (await readdir(targetDirectory))
      .filter(file => scannedFiles.has(file) && !retained.has(file));
    await Promise.all(obsolete.map(file => unlink(resolve(targetDirectory, file)).catch(() => {})));
  }
  // privateStoreDirectory already verified the directory mode before writing.
  // Avoid a fallible post-commit chmod that could report failure after the new
  // checkpoint and manifest have both been committed successfully.
  return Object.freeze({ version, filename, keyId: envelope.keyId, sha256: envelope.sha256,
    retainedVersions: checkpoints.length });
}

/** Load the newest decryptable checkpoint; corruption/incompatibility falls back to an older version. */
export async function loadLatestPrivateNeuralCheckpoint(directory, secret, repositoryRoot) {
  const key = keyBytes(secret);
  const targetDirectory = await privateStoreDirectory(directory, repositoryRoot);
  // The manifest is advisory only. Enumerate disk checkpoints directly so a
  // stale, truncated or attacker-reordered index cannot hide a newer backup.
  const diskCheckpointFiles = (await readdir(targetDirectory))
    .filter(file => /^checkpoint-[A-Za-z0-9-]+\.enc$/u.test(file));
  const checkpointFilesExist = diskCheckpointFiles.length > 0;
  const candidates = await listSafeCheckpointFiles(targetDirectory);
  const failures = [];
  for (const filename of candidates) {
    try {
      const filePath = resolve(targetDirectory, filename);
      const metadata = await lstat(filePath);
      if (metadata.isSymbolicLink() || !metadata.isFile() || metadata.size < 64 || metadata.size > 256 * 1024 * 1024) {
        throw new TypeError("Archivo de checkpoint inseguro o fuera de tamaño.");
      }
      if (process.platform !== "win32" && (metadata.mode & 0o077) !== 0) {
        throw new TypeError("El checkpoint no conserva permisos privados 0600.");
      }
      const envelope = JSON.parse(await readFile(filePath, "utf8"));
      const bundle = decodeEnvelope(envelope, key);
      return Object.freeze({ bundle, filename, keyId: envelope.keyId, sha256: envelope.sha256 });
    } catch (error) {
      failures.push(filename + ": " + (error instanceof Error ? error.message : String(error)));
    }
  }
  if (checkpointFilesExist) throw new Error("No existe un checkpoint recuperable; se rechazaron las versiones encontradas: " + failures.join(" | "));
  return null;
}
