import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_ROOT = fileURLToPath(new URL("../data/own-language-packs/", import.meta.url));
const LANGUAGES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const CONCEPTS = ["BREAD","MILK","EGG","SALT","SUGAR","FRUIT","VEGETABLE","MEAT","CLOTHING","SHOE","TABLE","CHAIR","BED","KITCHEN","SCHOOL","TEACHER","STUDENT","DOCTOR","MARKET","MONEY","MORNING","EVENING","WEEK","MONTH","YEAR","TODAY","TOMORROW","YESTERDAY","LOVE","FEAR","ANGER","HOPE"];
const NEWLINE = String.fromCharCode(10);
function fail(message) { throw new Error("[lexicon-v0.3.0-drafts] " + message); }
function parseJson(source, label) { try { return JSON.parse(source); } catch (error) { fail(label + " no contiene JSON válido: " + (error instanceof Error ? error.message : String(error))); } }
function decodeJsonl(bytes, label) {
  let source;
  try { source = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { fail(label + " no es UTF-8 válido."); }
  if (!source.endsWith(NEWLINE)) fail(label + " debe terminar con salto de línea.");
  const lines = source.slice(0, -1).split(NEWLINE);
  if (lines.some((line) => line.trim().length === 0)) fail(label + " contiene líneas vacías.");
  return lines.map((line, index) => parseJson(line, label + ": línea " + (index + 1)));
}
function isInside(root, target) { const relative = target.slice(root.length); return target !== root && relative.startsWith(sep); }
async function readResource(packageRoot, resource, expectedCount) {
  const root = resolve(packageRoot); const path = resolve(root, resource.relativePath);
  if (!isInside(root, path)) fail("La ruta sale del paquete: " + resource.resourceId);
  const bytes = await readFile(path);
  if (bytes.byteLength !== resource.byteLength) fail("byteLength incorrecto: " + resource.resourceId);
  if (createHash("sha256").update(bytes).digest("hex") !== resource.sha256) fail("SHA-256 incorrecto: " + resource.resourceId);
  const rows = decodeJsonl(bytes, resource.resourceId);
  if (rows.length !== expectedCount) fail(resource.resourceId + ": esperado " + expectedCount + ", observado " + rows.length + ".");
  return rows;
}

export async function verifyLexiconV030Drafts({ packageRoot = DEFAULT_ROOT } = {}) {
  const root = resolve(packageRoot);
  const registry = parseJson(await readFile(join(root, "drafts", "lexicon-v0.3.0", "registry.json"), "utf8"), "registry.json");
  if (registry.schemaVersion !== "1.0.0" || registry.registryId !== "own-lexicon-draft-v0.3.0-30-languages") fail("Versión o ID del registro incorrectos.");
  if (registry.status !== "unregistered-draft" || registry.packageIntegration !== false) fail("El registro no se marca como borrador separado.");
  if (registry.sourcePolicy !== "no-third-party-dataset-used" || registry.authorship !== "assistant-generated-original-draft" || registry.reviewStatus !== "pending-native-speaker-review") fail("Procedencia o revisión del registro incorrectas.");
  if (registry.languageCount !== 30 || registry.entriesPerLanguage !== 32 || registry.totalEntries !== 960 || registry.totalFiles !== 30 || !Array.isArray(registry.entries) || registry.entries.length !== 30) fail("Totales del índice incorrectos.");
  const byLanguage = new Map();
  for (const item of registry.entries) { if (!LANGUAGES.includes(item.languageTag) || byLanguage.has(item.languageTag)) fail("Idioma desconocido o duplicado."); byLanguage.set(item.languageTag, item); }
  let draftEntryCount = 0; let activeLexiconEntryCount = 0; let activeLexiconResourceCount = 0;
  for (const code of LANGUAGES) {
    const item = byLanguage.get(code);
    if (!item || item.variantTag !== code || item.entryCount !== 32 || item.packageManifestReference !== false) fail(code + ": metadata de índice incorrecta.");
    const expectedPath = "packages/" + code + "/drafts/own-expanded-lexicon-0.3.0.jsonl";
    if (item.relativePath !== expectedPath) fail(code + ": ruta de borrador inesperada.");
    const draftPath = resolve(root, item.relativePath); if (!isInside(root, draftPath)) fail(code + ": ruta fuera de la raíz.");
    const bytes = await readFile(draftPath);
    if (bytes.byteLength !== item.byteLength) fail(code + ": byteLength no coincide.");
    if (createHash("sha256").update(bytes).digest("hex") !== item.sha256) fail(code + ": SHA-256 no coincide.");
    const rows = decodeJsonl(bytes, item.relativePath); if (rows.length !== 32) fail(code + ": deben existir 32 filas.");
    const concepts = new Set();
    for (const row of rows) {
      if (row.schemaVersion !== "1.0.0" || row.languageTag !== code || row.variantTag !== code) fail(code + ": esquema, idioma o variante incorrectos.");
      if (!CONCEPTS.includes(row.conceptId) || concepts.has(row.conceptId)) fail(code + ": concepto desconocido o duplicado."); concepts.add(row.conceptId);
      if (row.entryId !== code + "-" + row.conceptId.toLowerCase() + "-003") fail(code + ": entryId inconsistente.");
      if (typeof row.lemma !== "string" || !row.lemma || typeof row.glossEs !== "string" || !row.glossEs || typeof row.definitionEs !== "string" || !row.definitionEs) fail(code + ": falta lema, glosa o definición.");
      if (row.authorship !== "assistant-generated-original-draft" || row.sourcePolicy !== "no-third-party-dataset-used" || row.reviewStatus !== "pending-native-speaker-review") fail(code + ": marcas de borrador incorrectas.");
    }
    if (concepts.size !== CONCEPTS.length || CONCEPTS.some((concept) => !concepts.has(concept))) fail(code + ": faltan conceptos.");
    draftEntryCount += rows.length;
    const manifest = parseJson(await readFile(join(root, "packages", code, "manifest.json"), "utf8"), code + "/manifest.json");
    if (manifest.packageVersion !== "0.0.3" || !Array.isArray(manifest.resources) || manifest.resources.length !== 3) fail(code + ": manifiesto activo inesperado.");
    if (manifest.resources.some((resource) => resource.resourceId === "own-" + code + "-lexicon-expanded-0.3.0" || resource.relativePath === "drafts/own-expanded-lexicon-0.3.0.jsonl")) fail(code + ": borrador registrado indebidamente.");
    const lexicons = manifest.resources.filter((resource) => resource.family === "lexicon"); if (lexicons.length !== 2) fail(code + ": se esperaban dos recursos léxicos activos.");
    let languageCount = 0; for (const resource of lexicons) languageCount += (await readResource(join(root, "packages", code), resource, resource.resourceId.includes("core") ? 16 : 32)).length;
    if (languageCount !== 48) fail(code + ": se esperaban 48 filas activas; observadas " + languageCount + ".");
    activeLexiconEntryCount += languageCount; activeLexiconResourceCount += lexicons.length;
  }
  if (draftEntryCount !== 960 || activeLexiconEntryCount !== 1440 || activeLexiconResourceCount !== 60) fail("Totales agregados incorrectos.");
  return { status: "verified-unregistered-draft", languageCount: 30, draftFileCount: 30, draftEntryCount, activeLexiconResourceCount, activeLexiconEntryCount, packageManifestVersion: "0.0.3", packageIntegration: false };
}
async function main() { const result = await verifyLexiconV030Drafts(); if (process.argv.includes("--json")) console.log(JSON.stringify(result, null, 2)); else console.log("Borradores v0.3.0 verificados: 30 archivos / 960 filas; activos: 1.440 filas / 60 recursos."); }
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch((error) => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
