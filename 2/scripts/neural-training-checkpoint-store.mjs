import { createHash, randomUUID } from "node:crypto";
import {
  chmodSync, lstatSync, mkdirSync, readFileSync, realpathSync,
  renameSync, rmSync, writeFileSync
} from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 neural checkpoint store: " + message);
}

function isWithin(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}

/**
 * Private, atomic, resumable epoch-checkpoint storage.
 *
 * Checkpoints contain neural parameters and training metadata only. Callers
 * must not pass source records, utterances, worker IDs or other raw corpus data.
 */
export function createNeuralTrainingCheckpointStore(directory, { maxBytes = 64 * 1024 * 1024 } = {}) {
  invariant(typeof directory === "string" && directory.trim().length > 0,
    "directory must be a non-empty path.");
  invariant(Number.isSafeInteger(maxBytes) && maxBytes >= 1024 && maxBytes <= 512 * 1024 * 1024,
    "maxBytes is outside the supported range.");

  const requestedRoot = resolve(directory);
  mkdirSync(requestedRoot, { recursive: true, mode: 0o700 });
  const rootInfo = lstatSync(requestedRoot);
  invariant(!rootInfo.isSymbolicLink() && rootInfo.isDirectory(),
    "checkpoint directory must be a real directory, not a symlink.");
  chmodSync(requestedRoot, 0o700);
  const root = realpathSync(requestedRoot);
  // POSIX mode bits are not equivalent to Windows ACLs. On Windows, the
  // configured directory must be under a user-controlled location (for example
  // LOCALAPPDATA); inherited ACLs provide the confidentiality boundary.
  const enforcePosixPermissions = process.platform !== "win32";
  if (enforcePosixPermissions) {
    invariant((lstatSync(root).mode & 0o077) === 0,
      "checkpoint directory must not be accessible by group or other users.");
  }

  function resolveCheckpointPath(checkpointId) {
    invariant(typeof checkpointId === "string" &&
      /^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(checkpointId),
    "checkpointId contains unsupported characters.");
    const path = resolve(root, checkpointId + ".json");
    invariant(isWithin(root, path), "checkpoint path escapes the private directory.");
    return path;
  }

  function inspectExisting(path) {
    let info;
    try {
      info = lstatSync(path);
    } catch (error) {
      if (error?.code === "ENOENT") return null;
      throw error;
    }
    invariant(!info.isSymbolicLink() && info.isFile(),
      "checkpoint target must be a regular file, not a symlink.");
    invariant(info.size > 0 && info.size <= maxBytes,
      "checkpoint file is empty or exceeds the configured size limit.");
    if (enforcePosixPermissions) {
      invariant((info.mode & 0o077) === 0,
        "checkpoint file must not be accessible by group or other users.");
    }
    return info;
  }

  return Object.freeze({
    directory: root,

    load(checkpointId) {
      const path = resolveCheckpointPath(checkpointId);
      const info = inspectExisting(path);
      if (!info) return null;
      const bytes = readFileSync(path);
      invariant(bytes.length === info.size && bytes.length <= maxBytes,
        "checkpoint changed while it was being read.");
      let envelope;
      try {
        envelope = JSON.parse(bytes.toString("utf8"));
      } catch {
        throw new Error("DATA-30 neural checkpoint store: checkpoint JSON is invalid.");
      }
      invariant(envelope && typeof envelope === "object" && !Array.isArray(envelope) &&
        envelope.schemaVersion === "data30-neural-checkpoint-store/1.0.0" &&
        envelope.payload && typeof envelope.payload === "object" && !Array.isArray(envelope.payload),
      "checkpoint envelope is invalid.");
      const payloadBytes = Buffer.from(JSON.stringify(envelope.payload), "utf8");
      const expectedPayloadSha256 = createHash("sha256").update(payloadBytes).digest("hex");
      invariant(envelope.payloadSha256 === expectedPayloadSha256,
        "checkpoint payload integrity verification failed.");
      return envelope.payload;
    },

    save(checkpointId, checkpoint) {
      const path = resolveCheckpointPath(checkpointId);
      const existing = inspectExisting(path);
      invariant(checkpoint && typeof checkpoint === "object" && !Array.isArray(checkpoint),
        "checkpoint payload must be an object.");
      const serialized = JSON.stringify(checkpoint);
      invariant(typeof serialized === "string", "checkpoint payload is not serializable.");
      const payloadSha256 = createHash("sha256").update(serialized, "utf8").digest("hex");
      const envelope = JSON.stringify({
        schemaVersion: "data30-neural-checkpoint-store/1.0.0",
        payloadSha256,
        payload: checkpoint
      });
      const bytes = Buffer.from(envelope + "\n", "utf8");
      invariant(bytes.length > 0 && bytes.length <= maxBytes,
        "checkpoint payload is empty or exceeds the configured size limit.");

      const temporary = resolve(root, "." + checkpointId + "." + process.pid + "." + randomUUID() + ".tmp");
      invariant(isWithin(root, temporary), "temporary checkpoint path escapes the private directory.");
      try {
        writeFileSync(temporary, bytes, { flag: "wx", mode: 0o600 });
        chmodSync(temporary, 0o600);
        // Same-directory rename makes replacement atomic on supported filesystems.
        renameSync(temporary, path);
        chmodSync(path, 0o600);
      } catch (error) {
        rmSync(temporary, { force: true });
        throw error;
      }
      return {
        bytes: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        replaced: Boolean(existing)
      };
    }
  });
}
