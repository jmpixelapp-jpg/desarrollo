import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildUnicodeGraphemeDataModule } from "../scripts/generate-unicode-grapheme-data.mjs";

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

test("las tablas Unicode 18.0.0 se regeneran de forma idéntica desde el UCD fijado", () => {
  const generated = buildUnicodeGraphemeDataModule({
    graphemeBreakText: read("../data/reference/ucd/18.0.0/auxiliary/GraphemeBreakProperty.txt"),
    emojiDataText: read("../data/reference/ucd/18.0.0/emoji/emoji-data.txt"),
    derivedCorePropertiesText: read("../data/reference/ucd/18.0.0/DerivedCoreProperties.txt")
  });
  const committed = read("../src/unicode-grapheme-data.ts");
  assert.equal(generated, committed);
  assert.match(generated, /UNICODE_GRAPHEME_DATA_VERSION = "18\.0\.0"/);
});
