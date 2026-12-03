import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UCD = resolve(ROOT, "data/reference/ucd/18.0.0");
const OUTPUT = resolve(ROOT, "src/unicode-normalization-data.ts");

function parseRange(value) {
  const [startText, endText = startText] = value.split("..");
  const start = Number.parseInt(startText, 16);
  const end = Number.parseInt(endText, 16);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 0x10ffff || start > end) {
    throw new Error("Rango Unicode inválido: " + value);
  }
  return [start, end];
}

function parseUnicodeData(source) {
  const decompositions = new Map();
  const combiningClasses = new Map();
  for (const raw of source.split(/\r?\n/u)) {
    if (!raw) continue;
    const fields = raw.split(";");
    if (fields.length < 6) throw new Error("Fila UnicodeData truncada: " + raw);
    const codePoint = Number.parseInt(fields[0], 16);
    const combiningClass = Number.parseInt(fields[3], 10);
    const decomposition = fields[5].trim();
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff ||
        !Number.isInteger(combiningClass) || combiningClass < 0 || combiningClass > 255) {
      throw new Error("Fila UnicodeData inválida: " + raw);
    }
    if (combiningClass !== 0) combiningClasses.set(codePoint, combiningClass);
    if (decomposition && !decomposition.startsWith("<")) {
      const mapping = decomposition.split(/\s+/u).map(value => Number.parseInt(value, 16));
      if (mapping.length === 0 || mapping.some(value => !Number.isInteger(value) || value < 0 || value > 0x10ffff)) {
        throw new Error("Descomposición canónica inválida: " + raw);
      }
      decompositions.set(codePoint, mapping);
    }
  }
  return { decompositions, combiningClasses };
}

function parseExclusions(source, derived) {
  const excluded = new Set();
  for (const raw of source.split(/\r?\n/u)) {
    const value = raw.split("#", 1)[0].trim();
    if (!value) continue;
    const [start, end] = parseRange(value);
    for (let cp = start; cp <= end; cp++) excluded.add(cp);
  }
  for (const raw of derived.split(/\r?\n/u)) {
    const line = raw.split("#", 1)[0].trim();
    if (!line) continue;
    const [rangeText, property] = line.split(";").map(value => value.trim());
    if (property !== "Full_Composition_Exclusion") continue;
    const [start, end] = parseRange(rangeText);
    for (let cp = start; cp <= end; cp++) excluded.add(cp);
  }
  return excluded;
}

function renderDecompositions(entries) {
  const rows = [...entries.entries()].sort((a, b) => a[0] - b[0]);
  return "export const CANONICAL_DECOMPOSITION_ENTRIES: readonly (readonly [number, readonly number[]])[] = Object.freeze([\n" +
    rows.map(([codePoint, mapping]) =>
      "  Object.freeze([0x" + codePoint.toString(16).toUpperCase() +
      ", Object.freeze([" + mapping.map(value => "0x" + value.toString(16).toUpperCase()).join(", ") +
      "]) as readonly number[]] as [number, readonly number[]])"
    ).join(",\n") + "\n]);\n";
}

function renderCombiningClasses(entries) {
  const rows = [...entries.entries()].sort((a, b) => a[0] - b[0]);
  return "export const COMBINING_CLASS_ENTRIES: readonly (readonly [number, number])[] = Object.freeze([\n" +
    rows.map(([codePoint, combiningClass]) =>
      "  Object.freeze([0x" + codePoint.toString(16).toUpperCase() + ", " + combiningClass + "] as [number, number])"
    ).join(",\n") + "\n]);\n";
}

function renderCompositions(entries) {
  const rows = [...entries].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return "export const CANONICAL_COMPOSITION_ENTRIES: readonly (readonly [number, number, number])[] = Object.freeze([\n" +
    rows.map(([starter, combining, composite]) =>
      "  Object.freeze([0x" + starter.toString(16).toUpperCase() + ", 0x" +
      combining.toString(16).toUpperCase() + ", 0x" +
      composite.toString(16).toUpperCase() + "] as [number, number, number])"
    ).join(",\n") + "\n]);\n";
}

export function buildUnicodeNormalizationDataModule({ unicodeData, compositionExclusions, derivedNormalizationProps }) {
  if (!compositionExclusions.startsWith("# CompositionExclusions-18.0.0.txt") ||
      !derivedNormalizationProps.startsWith("# DerivedNormalizationProps-18.0.0.txt")) {
    throw new Error("Las fuentes deben pertenecer a Unicode 18.0.0.");
  }
  const { decompositions, combiningClasses } = parseUnicodeData(unicodeData);
  const exclusions = parseExclusions(compositionExclusions, derivedNormalizationProps);
  const compositions = [];
  for (const [composite, mapping] of decompositions) {
    if (mapping.length === 2 && !exclusions.has(composite)) {
      compositions.push([mapping[0], mapping[1], composite]);
    }
  }
  const header = [
    "/**",
    " * Generated canonical Unicode normalization tables.",
    " * Source: Unicode 18.0.0 UCD UnicodeData.txt, CompositionExclusions.txt and DerivedNormalizationProps.txt.",
    " * Generator: scripts/generate-unicode-normalization-data.mjs.",
    " * Hangul decomposition/composition is algorithmic in unicode-canonical-normalization.ts.",
    " */",
    'export const UNICODE_NORMALIZATION_DATA_VERSION = "18.0.0" as const;',
    ""
  ].join("\n");
  return header +
    renderDecompositions(decompositions) + "\n" +
    renderCombiningClasses(combiningClasses) + "\n" +
    renderCompositions(compositions);
}

async function main() {
  const [unicode, exclusions, derived] = await Promise.all([
    readFile(resolve(UCD, "UnicodeData.txt"), "utf8"),
    readFile(resolve(UCD, "CompositionExclusions.txt"), "utf8"),
    readFile(resolve(UCD, "DerivedNormalizationProps.txt"), "utf8")
  ]);
  const generated = buildUnicodeNormalizationDataModule({
    unicodeData: unicode,
    compositionExclusions: exclusions,
    derivedNormalizationProps: derived
  });
  if (process.argv.includes("--check")) {
    const current = await readFile(OUTPUT, "utf8");
    if (current.replace(/\r\n/gu, "\n") !== generated) throw new Error("unicode-normalization-data.ts no coincide con las fuentes Unicode 18.0.0.");
    process.stdout.write("Unicode canonical normalization tables: reproducción exacta (Unicode 18.0.0).\n");
    return;
  }
  await writeFile(OUTPUT, generated, "utf8");
  process.stdout.write("Unicode canonical normalization tables: " + Buffer.byteLength(generated, "utf8") + " bytes.\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error) + "\n");
    process.exitCode = 1;
  });
}
