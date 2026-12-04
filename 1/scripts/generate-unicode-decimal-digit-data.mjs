import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UCD_SOURCE = resolve(ROOT, "data/reference/ucd/18.0.0/UnicodeData.txt");
const OUTPUT = resolve(ROOT, "src/unicode-decimal-digit-data.ts");

function parsePoints(source) {
  if (typeof source !== "string" || source.length === 0) throw new Error("UnicodeData.txt vacío.");
  const points = [];
  let previous = -1;
  for (const [index, raw] of source.split(/\r?\n/u).entries()) {
    if (!raw) continue;
    const fields = raw.split(";");
    if (fields.length < 3) throw new Error("Fila UnicodeData truncada: " + (index + 1));
    const point = Number.parseInt(fields[0], 16);
    if (!Number.isInteger(point) || point < 0 || point > 0x10ffff || point <= previous) {
      throw new Error("Orden o code point inválido en UnicodeData: " + (index + 1));
    }
    previous = point;
    if (fields[2] === "Nd") points.push(point);
  }
  return points;
}

function compress(points) {
  const ranges = [];
  for (const point of points) {
    const last = ranges.at(-1);
    if (last && point === last[1] + 1) last[1] = point;
    else ranges.push([point, point]);
  }
  return ranges;
}

export function buildUnicodeDecimalDigitDataModule(source) {
  const points = parsePoints(source);
  const ranges = compress(points);
  if (points.length !== 770 || ranges.length !== 72) {
    throw new Error("Cobertura Nd inesperada para Unicode 18.0.0.");
  }
  const rows = ranges.map(([start, end]) =>
    "  Object.freeze([0x" + start.toString(16).toUpperCase() + ", 0x" +
    end.toString(16).toUpperCase() + "] as [number, number])"
  ).join(",\n");
  return [
    "/**",
    " * Generated Unicode decimal-digit ranges.",
    " * Source: Unicode 18.0.0 UCD UnicodeData.txt (vendored under data/reference/ucd/18.0.0).",
    " * Generator: scripts/generate-unicode-decimal-digit-data.mjs.",
    " * This compact property table is code data, not a text corpus.",
    " */",
    'export const UNICODE_DECIMAL_DIGIT_DATA_VERSION = "18.0.0" as const;',
    "",
    "export const UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",
    rows,
    "]);",
    ""
  ].join("\n");
}

async function main() {
  const source = await readFile(UCD_SOURCE, "utf8");
  const generated = buildUnicodeDecimalDigitDataModule(source);
  if (process.argv.includes("--check")) {
    const current = await readFile(OUTPUT, "utf8");
    if (current.replace(/\r\n/gu, "\n") !== generated) {
      throw new Error("unicode-decimal-digit-data.ts está desactualizado; ejecute el generador.");
    }
    process.stdout.write("Unicode decimal digits: reproducción exacta (Unicode 18.0.0; 770 puntos; 72 rangos).\n");
    return;
  }
  await writeFile(OUTPUT, generated, "utf8");
  process.stdout.write("Unicode decimal digits: tabla generada con 770 puntos en 72 rangos.\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error) + "\n");
    process.exitCode = 1;
  });
}
