import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UCD = resolve(ROOT, "data/reference/ucd/18.0.0");
const OUTPUT = resolve(ROOT, "src/unicode-script-profile-data.ts");
const CODE_BY_LONG_NAME = Object.freeze({
  Latin: "Latn", Cyrillic: "Cyrl", Greek: "Grek", Arabic: "Arab", Hebrew: "Hebr",
  Han: "Hani", Hiragana: "Hira", Katakana: "Kana", Hangul: "Hang",
  Devanagari: "Deva", Bengali: "Beng", Thai: "Thai", Tamil: "Taml"
});

function mergeRanges(ranges) {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged.at(-1);
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

function parseLetterRanges(source) {
  const rawRanges = [];
  let first = null;
  let previousCodePoint = -1;
  for (const [index, raw] of source.split(/\r?\n/u).entries()) {
    if (!raw) continue;
    const fields = raw.split(";");
    if (fields.length < 3) throw new Error("UnicodeData truncada en línea " + (index + 1));
    const codePoint = Number.parseInt(fields[0], 16);
    const name = fields[1];
    const category = fields[2];
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff ||
        codePoint <= previousCodePoint) {
      throw new Error("UnicodeData desordenada en línea " + (index + 1));
    }
    previousCodePoint = codePoint;
    if (name.endsWith(", First>")) {
      if (first) throw new Error("UnicodeData contiene First anidado.");
      first = { start: codePoint, category, base: name.slice(0, -8) };
    } else if (name.endsWith(", Last>")) {
      if (!first || name.slice(0, -7) !== first.base || category !== first.category ||
          codePoint < first.start) throw new Error("UnicodeData First/Last no coincide.");
      if (category.startsWith("L")) rawRanges.push([first.start, codePoint]);
      first = null;
    } else {
      if (first) throw new Error("UnicodeData First sin Last inmediato.");
      if (category.startsWith("L")) rawRanges.push([codePoint, codePoint]);
    }
  }
  if (first) throw new Error("UnicodeData termina con First sin Last.");
  return mergeRanges(rawRanges);
}

function parseSupportedScriptRanges(source) {
  if (!source.startsWith("# Scripts-18.0.0.txt")) {
    throw new Error("Scripts.txt debe corresponder a Unicode 18.0.0.");
  }
  const byScript = new Map();
  for (const [index, raw] of source.split(/\r?\n/u).entries()) {
    const body = raw.split("#", 1)[0].trim();
    if (!body) continue;
    const fields = body.split(";").map(value => value.trim());
    if (fields.length !== 2) throw new Error("Scripts.txt fila inválida: " + (index + 1));
    const code = CODE_BY_LONG_NAME[fields[1]];
    if (!code) continue;
    const [startText, endText = startText] = fields[0].split("..");
    const start = Number.parseInt(startText, 16);
    const end = Number.parseInt(endText, 16);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 ||
        end > 0x10ffff || start > end) {
      throw new Error("Scripts.txt rango inválido: " + (index + 1));
    }
    const rows = byScript.get(code) ?? [];
    rows.push([start, end]);
    byScript.set(code, rows);
  }
  if (byScript.size !== 13) throw new Error("Cobertura de escrituras Unicode inesperada.");
  const flattened = [];
  for (const [code, rows] of byScript) {
    rows.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] <= rows[i - 1][1]) {
        throw new Error("Scripts.txt contiene rangos solapados para " + code);
      }
    }
    for (const [start, end] of mergeRanges(rows)) flattened.push([start, end, code]);
  }
  flattened.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < flattened.length; i++) {
    if (flattened[i][0] <= flattened[i - 1][1]) {
      throw new Error("Scripts.txt contiene solapamientos entre escrituras.");
    }
  }
  return flattened;
}

export function buildUnicodeScriptProfileDataModule({ unicodeData, scripts }) {
  const letters = parseLetterRanges(unicodeData);
  const scriptRanges = parseSupportedScriptRanges(scripts);
  const letterCount = letters.reduce((sum, [start, end]) => sum + end - start + 1, 0);
  const scriptPointCount = scriptRanges.reduce((sum, [start, end]) => sum + end - start + 1, 0);
  if (letters.length !== 694 || letterCount !== 158172 ||
      scriptRanges.length !== 249 || scriptPointCount !== 120541) {
    throw new Error("Cobertura de letras/escrituras inesperada para Unicode 18.0.0.");
  }
  const scriptCodes = Object.values(CODE_BY_LONG_NAME);
  const letterRows = letters.map(([start, end]) =>
    "  Object.freeze([0x" + start.toString(16).toUpperCase() + ", 0x" +
    end.toString(16).toUpperCase() + "] as const)"
  ).join(",\n");
  const scriptRows = scriptRanges.map(([start, end, code]) =>
    '  Object.freeze([0x' + start.toString(16).toUpperCase() + ", 0x" +
    end.toString(16).toUpperCase() + ', "' + code + '"] as const)'
  ).join(",\n");
  return [
    "/**",
    " * Generated Unicode 18.0.0 letter and selected Script property ranges.",
    " * Sources: UnicodeData.txt and Scripts.txt under data/reference/ucd/18.0.0.",
    " * Generator: scripts/generate-unicode-script-profile-data.mjs.",
    " * Data tables only; the lookup implementation is project-owned.",
    " */",
    'export const UNICODE_SCRIPT_PROFILE_DATA_VERSION = "18.0.0" as const;',
    "",
    "export type UnicodeSupportedScriptCode = " + scriptCodes.map(code => '"' + code + '"').join(" | ") + ";",
    "",
    "export const UNICODE_LETTER_CODE_POINT_COUNT = 158172 as const;",
    "export const UNICODE_LETTER_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",
    letterRows,
    "]);",
    "",
    "export const UNICODE_SUPPORTED_SCRIPT_CODE_POINT_COUNT = 120541 as const;",
    "export const UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES: readonly (readonly [number, number, UnicodeSupportedScriptCode])[] = Object.freeze([",
    scriptRows,
    "]);",
    ""
  ].join("\n");
}

async function main() {
  const [unicodeData, scripts] = await Promise.all([
    readFile(resolve(UCD, "UnicodeData.txt"), "utf8"),
    readFile(resolve(UCD, "Scripts.txt"), "utf8")
  ]);
  const generated = buildUnicodeScriptProfileDataModule({ unicodeData, scripts });
  if (process.argv.includes("--check")) {
    const current = await readFile(OUTPUT, "utf8");
    if (current.replace(/\r\n/gu, "\n") !== generated) {
      throw new Error("unicode-script-profile-data.ts no coincide con Unicode 18.0.0.");
    }
    process.stdout.write("Unicode script profile data: reproducción exacta (158172 letras, 694 rangos; 249 rangos Script).\n");
    return;
  }
  await writeFile(OUTPUT, generated, "utf8");
  process.stdout.write("Unicode script profile data: " + Buffer.byteLength(generated, "utf8") +
    " bytes; 158172 letras y 249 rangos Script (Unicode 18.0.0).\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error) + "\n");
    process.exitCode = 1;
  });
}
