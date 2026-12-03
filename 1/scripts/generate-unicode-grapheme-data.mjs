import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UCD = resolve(ROOT, "data/reference/ucd/18.0.0");
const OUTPUT = resolve(ROOT, "src/unicode-grapheme-data.ts");
const GCB_NAMES = ["Other", "CR", "LF", "Control", "Extend", "ZWJ", "Regional_Indicator", "Prepend", "SpacingMark", "L", "V", "T", "LV", "LVT"];
const INCB_NAMES = ["None", "Consonant", "Extend", "Linker"];
function readPropertyRows(source, selector, propertyIndex) {
  const rows = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.split("#", 1)[0].trim();
    if (!line) continue;
    const fields = line.split(";").map((item) => item.trim());
    if (!selector(fields)) continue;
    const match = fields[0].match(/^([0-9A-F]+)(?:\.\.([0-9A-F]+))?$/);
    if (!match) throw new Error("Rango UCD inválido: " + raw);
    rows.push([Number.parseInt(match[1], 16), Number.parseInt(match[2] ?? match[1], 16), fields[propertyIndex]]);
  }
  rows.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const row of rows) {
    const last = merged.at(-1);
    if (last && last[2] === row[2] && last[1] + 1 === row[0]) last[1] = row[1];
    else merged.push([...row]);
  }
  return merged;
}
function flatten(rows, ids) {
  return rows.flatMap(([start, end, property]) => ids ? [start, end, ids.get(property)] : [start, end]);
}
function formatArray(name, values, stride) {
  const rows = [];
  for (let index = 0; index < values.length; index += stride * 4) {
    rows.push("  " + values.slice(index, index + stride * 4).map((value) => "0x" + value.toString(16).toUpperCase()).join(", "));
  }
  return "export const " + name + ": readonly number[] = Object.freeze([\n" + rows.join(",\n") + "\n]);\n";
}
export function buildUnicodeGraphemeDataModule({ graphemeBreakText, emojiDataText, derivedCorePropertiesText }) {
  if (![graphemeBreakText, emojiDataText, derivedCorePropertiesText].every((value) => value.includes("18.0.0"))) throw new Error("Las fuentes deben ser Unicode 18.0.0.");
  const gcbIds = new Map(GCB_NAMES.map((name, index) => [name, index]));
  const incbIds = new Map(INCB_NAMES.map((name, index) => [name, index]));
  const gcb = readPropertyRows(graphemeBreakText, (fields) => gcbIds.has(fields[1]), 1);
  const incb = readPropertyRows(derivedCorePropertiesText, (fields) => fields[1] === "InCB" && incbIds.has(fields[2]), 2);
  const pictographic = readPropertyRows(emojiDataText, (fields) => fields[1] === "Extended_Pictographic", 1);
  const header = [
    "/**", " * Generated Unicode grapheme property tables.",
    " * Source data: Unicode 18.0.0 UCD:",
    " * - auxiliary/GraphemeBreakProperty.txt", " * - emoji/emoji-data.txt",
    " * - DerivedCoreProperties.txt (InCB)", " * Generator: scripts/generate-unicode-grapheme-data.mjs",
    " * Data only; no third-party implementation code is incorporated.", " */",
    'export const UNICODE_GRAPHEME_DATA_VERSION = "18.0.0" as const;', "",
    "export const GCB = Object.freeze({",
    "  Other: 0, CR: 1, LF: 2, Control: 3, Extend: 4, ZWJ: 5,",
    "  RegionalIndicator: 6, Prepend: 7, SpacingMark: 8,",
    "  L: 9, V: 10, T: 11, LV: 12, LVT: 13", "} as const);",
    "export const INCB = Object.freeze({",
    "  None: 0, Consonant: 1, Extend: 2, Linker: 3",
    "} as const);", "", ""
  ].join("\n");
  return header + formatArray("GRAPHEME_BREAK_RANGES", flatten(gcb, gcbIds), 3) + "\n" +
    formatArray("INDIC_CONJUNCT_BREAK_RANGES", flatten(incb, incbIds), 3) + "\n" +
    formatArray("EXTENDED_PICTOGRAPHIC_RANGES", flatten(pictographic, null), 2);
}
async function main() {
  const [graphemeBreakText, emojiDataText, derivedCorePropertiesText] = await Promise.all([
    readFile(resolve(UCD, "auxiliary/GraphemeBreakProperty.txt"), "utf8"),
    readFile(resolve(UCD, "emoji/emoji-data.txt"), "utf8"),
    readFile(resolve(UCD, "DerivedCoreProperties.txt"), "utf8")
  ]);
  const generated = buildUnicodeGraphemeDataModule({ graphemeBreakText, emojiDataText, derivedCorePropertiesText });
  await writeFile(OUTPUT, generated, "utf8");
  process.stdout.write(JSON.stringify({ output: OUTPUT, bytes: new TextEncoder().encode(generated).length, unicodeVersion: "18.0.0" }) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { process.stderr.write(String(error) + "\n"); process.exitCode = 1; });
}
