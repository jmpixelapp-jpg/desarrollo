import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UCD_SOURCE = resolve(ROOT, "data/reference/ucd/18.0.0/CaseFolding.txt");
const OUTPUT = resolve(ROOT, "src/unicode-case-fold-data.ts");

function parseRows(source) {
  if (!source.includes("CaseFolding-18.0.0.txt")) {
    throw new Error("La fuente debe ser CaseFolding Unicode 18.0.0.");
  }
  const rows = [];
  const seen = new Set();
  for (const raw of source.split(/\r?\n/u)) {
    const line = raw.split("#", 1)[0].trim();
    if (!line) continue;
    const [codePointText, statusText, mappingText] = line.split(";").map(value => value.trim());
    const codePoint = Number.parseInt(codePointText, 16);
    const mapping = mappingText.split(/\s+/u).map(value => Number.parseInt(value, 16));
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff ||
        !["C", "F", "S", "T"].includes(statusText) || mapping.length === 0 ||
        mapping.some(value => !Number.isInteger(value) || value < 0 || value > 0x10ffff)) {
      throw new Error("Fila CaseFolding inválida: " + raw);
    }
    const key = codePoint + ":" + statusText;
    if (seen.has(key)) throw new Error("Fila CaseFolding duplicada: " + key);
    seen.add(key);
    rows.push({ codePoint, status: statusText, mapping: String.fromCodePoint(...mapping) });
  }
  return rows;
}

function renderEntries(name, entries) {
  const rows = [...entries.entries()].sort((a, b) => a[0] - b[0]);
  return "export const " + name + ": readonly (readonly [number, string])[] = Object.freeze<readonly (readonly [number, string])[]>([\n" +
    rows.map(([codePoint, mapping]) =>
      "  [0x" + codePoint.toString(16).toUpperCase() + ", " + JSON.stringify(mapping) + "] as [number, string]"
    ).join(",\n") + "\n]);\n";
}

export function buildUnicodeCaseFoldDataModule(source) {
  const rows = parseRows(source);
  const defaultMappings = new Map();
  const turkicOverrides = new Map();
  for (const row of rows) {
    if (row.status === "T") {
      turkicOverrides.set(row.codePoint, row.mapping);
      continue;
    }
    if (row.status !== "C" && row.status !== "F") continue;
    const previous = defaultMappings.get(row.codePoint);
    if (previous?.status === "F" && row.status === "C") continue;
    if (previous?.status === row.status) throw new Error("Mapping C/F duplicado: " + row.codePoint);
    defaultMappings.set(row.codePoint, { status: row.status, mapping: row.mapping });
  }
  const full = new Map([...defaultMappings].map(([codePoint, item]) => [codePoint, item.mapping]));
  const header = [
    "/**",
    " * Generated full Unicode case-fold mappings.",
    " * Source: Unicode 18.0.0 UCD CaseFolding.txt (already vendored in data/reference/ucd/18.0.0).",
    " * Generator: scripts/generate-unicode-case-fold-data.mjs.",
    " * Contains mapping data only; the runtime implementation is project-owned.",
    " */",
    'export const UNICODE_CASE_FOLD_DATA_VERSION = "18.0.0" as const;',
    "",
    ""
  ].join("\n");
  return header + renderEntries("DEFAULT_CASE_FOLD_ENTRIES", full) + "\n" +
    renderEntries("TURKIC_CASE_FOLD_OVERRIDES", turkicOverrides);
}

async function main() {
  const [source, check] = await Promise.all([
    readFile(UCD_SOURCE, "utf8"),
    Promise.resolve(process.argv.includes("--check"))
  ]);
  const generated = buildUnicodeCaseFoldDataModule(source);
  if (check) {
    const existing = await readFile(OUTPUT, "utf8");
    if (existing !== generated) throw new Error("unicode-case-fold-data.ts está desactualizado; ejecute el generador.");
    process.stdout.write("Unicode case-fold data: generado de forma reproducible (Unicode 18.0.0).\n");
    return;
  }
  await writeFile(OUTPUT, generated, "utf8");
  process.stdout.write("Unicode case-fold data: " + Buffer.byteLength(generated, "utf8") + " bytes; Unicode 18.0.0.\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error) + "\n");
    process.exitCode = 1;
  });
}
