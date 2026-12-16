import { lstat, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { PRIVATE_ROOT } from "./prepare-external-training-corpus.mjs";

const isWithin = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};

/**
 * Reuse only a Tatoeba feed retrieved on the current UTC date. Older private
 * exports are not silently treated as fresh snapshots.
 */
export async function discoverFreshTatoebaPreparedFeed({
  privateRoot = PRIVATE_ROOT,
  retrievalDate = new Date().toISOString().slice(0, 10)
} = {}) {
  if (typeof retrievalDate !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(retrievalDate) ||
      new Date(retrievalDate + "T00:00:00.000Z").toISOString().slice(0, 10) !== retrievalDate) {
    throw new Error("DATA-30 Tatoeba discovery requires a real UTC retrieval date.");
  }
  const rootPath = resolve(privateRoot, "tatoeba-cc0");
  let rootInfo;
  try { rootInfo = await lstat(rootPath); }
  catch (error) { if (error?.code === "ENOENT") return null; throw error; }
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error("DATA-30 Tatoeba private root must be a real directory.");
  }
  const root = await realpath(rootPath);
  const versionDirectory = resolve(root, retrievalDate);
  let versionInfo;
  try { versionInfo = await lstat(versionDirectory); }
  catch (error) { if (error?.code === "ENOENT") return null; throw error; }
  if (!versionInfo.isDirectory() || versionInfo.isSymbolicLink()) {
    throw new Error("DATA-30 Tatoeba version directory must be a real directory.");
  }
  const preparedPath = resolve(versionDirectory, "prepared-training.jsonl");
  let fileInfo;
  try { fileInfo = await lstat(preparedPath); }
  catch (error) { if (error?.code === "ENOENT") return null; throw error; }
  if (!fileInfo.isFile() || fileInfo.isSymbolicLink() || fileInfo.size <= 0) {
    throw new Error("DATA-30 Tatoeba prepared feed must be a non-empty regular file.");
  }
  const actual = await realpath(preparedPath);
  if (!isWithin(root, actual)) throw new Error("DATA-30 Tatoeba prepared feed escaped its private root.");
  return Object.freeze({ path: actual, datasetVersion: retrievalDate });
}
