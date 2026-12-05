#!/usr/bin/env node
/**
 * DATA-163 — prepara el workspace privado para adquisición humana PD/CC0 autorizada.
 * No descarga ni copia textos; crea solo instrucciones y un manifiesto vacío de plantilla.
 */
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_HUMAN_TEST_WORKSPACE = resolve(SCRIPT_DIR, "../.private-human-test-corpus");
const MANIFEST_TEMPLATE = Object.freeze({
  schemaVersion: "1.0.0",
  corpusId: "AREA2-HUMAN-PD-CC0-TEST-CORPUS",
  purpose: "internal-tests-only",
  rightsScope: "per-work-edition-transcription-and-jurisdiction",
  usage: {
    testOnly: true,
    product: false,
    training: false,
    gold: false,
    redistribution: false
  },
  resources: []
});
const WORKSPACE_README = [
  "# DATA-163 — workspace privado autorizado para corpus humano PD/CC0",
  "",
  "Este directorio es privado y está excluido de Git. El propietario autoriza adquirir y procesar textos humanos reales de dominio público o CC0 para pruebas técnicas de DATA-30 y validación de COMPRENSIÓN-30, con revisión individual de derechos y condiciones de acceso.",
  "",
  "## Estado",
  "",
  "- manifest.template.json comienza con resources: []; añadir recursos solo después de verificar obra, edición, transcripción/OCR y jurisdicción.",
  "- Guardar textos recibidos solo en este workspace privado, excluido de Git; no subir manuscritos ni transcripciones al repositorio.",
  "- Usar los entrypoints DATA-163 reactivados para preparar, adquirir y auditar muestras revisadas.",
  "- Mantener separadas las muestras humanas externas, los escritos propios asistidos por IA y los originales humanos del proyecto.",
  "",
  "## Límites",
  "",
  "El permiso cubre pruebas y validación técnica/lingüística del desarrollo DATA-30 y la validación posterior de COMPRENSIÓN-30. No convierte estas obras en corpus original propio ni en gold, y no autoriza por sí solo entrenamiento de modelos, integración en producto o redistribución.",
  "El uso de cada obra queda limitado por sus derechos, términos de acceso, privacidad y atribución. No eludir autenticación, cuotas, DRM o restricciones del proveedor.",
  "Las muestras externas no incrementan los contadores de corpus original humano propio ni sustituyen la revisión de autores/revisores internos."
].join("\n") + "\n";

function assertDirectory(path, label) {
  return lstat(path, { bigint: true }).then(info => {
    if (info.isSymbolicLink() || !info.isDirectory()) {
      throw new Error(label + " debe ser un directorio real, no simbólico.");
    }
    return realpath(path);
  });
}

async function createFileWithoutOverwrite(path, contents) {
  try {
    await writeFile(path, contents, { encoding: "utf8", flag: "wx", mode: 0o600 });
    return "created";
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "EEXIST") {
      const info = await lstat(path, { bigint: true });
      if (info.isSymbolicLink() || !info.isFile()) {
        throw new Error("El archivo de plantilla existente no es regular: " + basename(path));
      }
      return "preserved";
    }
    throw error;
  }
}

export async function prepareHumanTestCorpusWorkspace({ workspace = DEFAULT_HUMAN_TEST_WORKSPACE } = {}) {
  const workspacePath = resolve(workspace);
  const parentPath = dirname(workspacePath);
  const parentReal = await realpath(parentPath);
  if (resolve(parentReal, basename(workspacePath)) !== workspacePath) {
    throw new Error("La ruta del workspace no coincide con su directorio padre real.");
  }

  let workspaceReal;
  try {
    workspaceReal = await assertDirectory(workspacePath, "workspace");
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "ENOENT") throw error;
    try {
      await mkdir(workspacePath, { mode: 0o700 });
    } catch (mkdirError) {
      if (!mkdirError || typeof mkdirError !== "object" || !("code" in mkdirError) || mkdirError.code !== "EEXIST") {
        throw mkdirError;
      }
    }
    workspaceReal = await assertDirectory(workspacePath, "workspace");
  }

  const textDirectory = resolve(workspaceReal, "texts");
  try {
    await assertDirectory(textDirectory, "texts");
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "ENOENT") throw error;
    await mkdir(textDirectory, { mode: 0o700 });
    await assertDirectory(textDirectory, "texts");
  }

  const files = [
    ["README.md", WORKSPACE_README],
    ["manifest.template.json", JSON.stringify(MANIFEST_TEMPLATE, null, 2) + "\n"]
  ];
  const fileStates = {};
  for (const [name, contents] of files) {
    fileStates[name] = await createFileWithoutOverwrite(resolve(workspaceReal, name), contents);
  }

  return Object.freeze({
    status: "ready-for-reviewed-input",
    createdWorkspace: workspaceReal,
    files: Object.freeze(fileStates),
    documentsCreated: 0,
    sourceTextDownloaded: false,
    networkRequests: 0,
    manifestReadyForAudit: false,
    note: "Workspace privado listo para recibir recursos revisados PD/CC0; validar derechos y completar manifest.json antes de auditar."
  });
}

function parseArguments(argv) {
  if (argv.length === 0) return { help: false };
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) return { help: true };
  throw new Error("Este comando no admite rutas ni opciones de descarga; solo prepara el workspace privado predeterminado.");
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-163 — prepara el workspace privado autorizado para textos humanos PD/CC0.\n" +
      "npm --prefix 2 run prepare:human-test-workspace\n"
    );
    return 0;
  }
  const result = await prepareHumanTestCorpusWorkspace();
  process.stdout.write(JSON.stringify({
    status: result.status,
    files: result.files,
    documentsCreated: result.documentsCreated,
    sourceTextDownloaded: result.sourceTextDownloaded,
    networkRequests: result.networkRequests,
    manifestReadyForAudit: result.manifestReadyForAudit,
    note: result.note
  }, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
