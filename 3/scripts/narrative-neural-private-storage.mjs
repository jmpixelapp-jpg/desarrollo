import { chmod, lstat, mkdir, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

function isInside(parent, candidate) {
  const rel = relative(parent, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
async function canonicalRepositoryRoot(repositoryRoot) {
  if (typeof repositoryRoot !== "string" || !repositoryRoot.trim()) {
    throw new TypeError("La raíz del repositorio no es válida.");
  }
  return realpath(resolve(repositoryRoot));
}

/** Resolve a private corpus file only when its canonical path is outside the repository. */
export async function resolvePrivateNarrativeCorpusFile(filename, repositoryRoot, maximumBytes = 512 * 1024 * 1024) {
  if (typeof filename !== "string" || !filename.trim()) {
    throw new TypeError("La ruta del paquete externo privado no es válida.");
  }
  const [root, canonical] = await Promise.all([
    canonicalRepositoryRoot(repositoryRoot), realpath(resolve(filename))
  ]);
  if (isInside(root, canonical)) {
    throw new TypeError("El paquete narrativo externo debe permanecer fuera del repositorio.");
  }
  const [linkMetadata, metadata] = await Promise.all([lstat(resolve(filename)), stat(canonical)]);
  if (linkMetadata.isSymbolicLink() || !linkMetadata.isFile() || !metadata.isFile() ||
      metadata.size < 2 || metadata.size > maximumBytes) {
    throw new RangeError("El paquete narrativo externo debe ser un archivo regular de hasta 512 MiB.");
  }
  if (process.platform !== "win32" && (metadata.mode & 0o077) !== 0) {
    throw new TypeError("El paquete narrativo externo debe tener permisos privados (0600 o más restrictivos).");
  }
  return canonical;
}

/** Create and harden an output directory for external-corpus checkpoints and reports. */
export async function preparePrivateNarrativeArtifactDirectory(directory, repositoryRoot) {
  if (typeof directory !== "string" || !directory.trim()) {
    throw new TypeError("COMPRENSION30_PRIVATE_ARTIFACT_DIR es obligatorio para entrenamiento externo.");
  }
  const root = await canonicalRepositoryRoot(repositoryRoot);
  const requested = resolve(directory);
  await mkdir(requested, { recursive: true, mode: 0o700 });
  const requestedMetadata = await lstat(requested);
  if (requestedMetadata.isSymbolicLink() || !requestedMetadata.isDirectory()) {
    throw new TypeError("El directorio de artefactos externos debe ser un directorio real, no un enlace simbólico.");
  }
  const canonical = await realpath(requested);
  if (isInside(root, canonical)) {
    throw new TypeError("Los checkpoints y reportes con corpus externo deben guardarse fuera del repositorio.");
  }
  await chmod(canonical, 0o700);
  const metadata = await stat(canonical);
  if (!metadata.isDirectory() || (process.platform !== "win32" && (metadata.mode & 0o077) !== 0)) {
    throw new TypeError("El directorio de artefactos externos debe conservar permisos privados (0700).");
  }
  return canonical;
}
