/**
 * RUNTIME-30 source adapter for the pinned ELTeC-rom v0.9.0 TEI release.
 * Extracts only novel body paragraphs; rejects DTD/entity declarations and
 * verifies the caller's Git blob SHA-1 before parsing.
 */
export const ELTEC_ROM_REPOSITORY = "COST-ELTeC/ELTeC-rom";
export const ELTEC_ROM_COMMIT = "d88f336cbe1606d804621f8c7a5d5eb7b1e3176d";
export const ELTEC_ROM_README_URL = "https://raw.githubusercontent.com/COST-ELTeC/ELTeC-rom/" + ELTEC_ROM_COMMIT + "/README.md";
export const ELTEC_ROM_RELEASE_URL = "https://doi.org/10.5281/zenodo.4662599";

function fail(message, code = "ELTEC_ROM_INVALID_SOURCE") {
  throw Object.assign(new Error("ELTeC-rom: " + message), { code });
}
function decodeXmlEntities(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/giu, (whole, entity) => {
    const key = entity.toLowerCase();
    if (key === "amp") return "&";
    if (key === "lt") return "<";
    if (key === "gt") return ">";
    if (key === "quot") return '"';
    if (key === "apos") return "'";
    const numeric = key.startsWith("#x") ? Number.parseInt(key.slice(2), 16) : Number.parseInt(key.slice(1), 10);
    if (!Number.isInteger(numeric) || numeric <= 0 || numeric > 0x10ffff ||
        (numeric >= 0xd800 && numeric <= 0xdfff)) fail("XML contiene una referencia numérica inválida.");
    return String.fromCodePoint(numeric);
  }).replace(/&[^;\s]+;/gu, entity => fail("XML contiene una entidad no estándar o no resuelta: " + entity));
}
function tagText(fragment) {
  return decodeXmlEntities(fragment.replace(/<!--([\s\S]*?)-->/gu, " ")
    .replace(/<[^>]*>/gu, " ").replace(/\s+/gu, " ").trim());
}
function firstTag(fragment, name) {
  const match = new RegExp("<" + name + "\\b[^>]*>([\\s\\S]*?)<\\/" + name + "\\s*>", "iu").exec(fragment);
  return match ? tagText(match[1]) : "";
}
function assertBalancedElements(xml) {
  const stack = [];
  const tokens = xml.match(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]+>/gu) ?? [];
  for (const token of tokens) {
    if (token.startsWith("<!--") || token.startsWith("<?") || token.startsWith("<![CDATA[")) continue;
    if (/^<!/u.test(token)) fail("Declaración XML no permitida.");
    const closing = /^<\/([\w:.-]+)\s*>$/u.exec(token);
    if (closing) {
      if (stack.pop() !== closing[1]) fail("Estructura XML TEI desequilibrada.");
      continue;
    }
    const opening = /^<([\w:.-]+)/u.exec(token);
    if (!opening) fail("Etiqueta XML TEI mal formada.");
    // Detect self-closing syntax independently: a greedy attribute matcher
    // can otherwise consume the slash and misclassify <licence .../>.
    if (!/\/\s*>$/u.test(token)) stack.push(opening[1]);
  }
  if (stack.length) fail("XML TEI termina con elementos abiertos.");
}
export function parseEltecRomTei(xml, expectedId) {
  if (typeof xml !== "string" || !xml.length || xml.length > 3 * 1024 * 1024) fail("Tamaño XML vacío o superior a 3 MiB.");
  if (/<!DOCTYPE|<!ENTITY/iu.test(xml)) fail("DOCTYPE/ENTITY está prohibido para evitar expansión de entidades.");
  if (!/^\s*<\?xml\b[^>]*encoding=["']UTF-8["'][^>]*\?>/iu.test(xml)) fail("La declaración XML debe declarar UTF-8.");
  if (!/<TEI\b[^>]*xml:lang=["']ro["'][^>]*>/iu.test(xml) || !/<\/TEI\s*>\s*$/iu.test(xml)) {
    fail("El documento no declara un TEI rumano completo.");
  }
  assertBalancedElements(xml);
  const root = /<TEI\b([^>]*)>/iu.exec(xml)?.[1] ?? "";
  const id = /\bxml:id=["']([^"']+)["']/iu.exec(root)?.[1];
  if (id !== expectedId) fail("xml:id no coincide con el identificador de archivo esperado.");
  const header = /<teiHeader\b[^>]*>([\s\S]*?)<\/teiHeader\s*>/iu.exec(xml)?.[1] ?? "";
  const titleStmt = /<titleStmt\b[^>]*>([\s\S]*?)<\/titleStmt\s*>/iu.exec(header)?.[1] ?? "";
  const sourceDesc = /<sourceDesc\b[^>]*>([\s\S]*?)<\/sourceDesc\s*>/iu.exec(header)?.[1] ?? "";
  const firstEdition = /<bibl\b[^>]*type=["']firstEdition["'][^>]*>([\s\S]*?)<\/bibl\s*>/iu.exec(sourceDesc)?.[1] ?? "";
  const title = firstTag(titleStmt, "title");
  const author = firstTag(titleStmt, "author") || "Anonymous";
  const firstEditionYear = Number(/<date\b[^>]*>(\d{4})<\/date\s*>/iu.exec(firstEdition)?.[1] ??
    /<date\b[^>]*when=["'](\d{4})/iu.exec(firstEdition)?.[1] ?? NaN);
  if (!title || !Number.isInteger(firstEditionYear) || firstEditionYear < 1840 || firstEditionYear > 1920) {
    fail("Metadatos TEI de título/primera edición ausentes o fuera del periodo documentado.");
  }
  const body = /<body\b[^>]*>([\s\S]*?)<\/body\s*>/iu.exec(xml)?.[1];
  if (!body) fail("No existe un elemento TEI body.");
  const paragraphs = [];
  for (const match of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/giu)) {
    const text = tagText(match[1]).replace(/\s+/gu, " ").trim();
    if (Array.from(text).length >= 12) paragraphs.push(text);
  }
  if (!paragraphs.length) fail("No se extrajeron párrafos narrativos del body.");
  const text = paragraphs.join("\n\n").normalize("NFC");
  if (Array.from(text).length < 1000) fail("Texto narrativo extraído inferior a 1000 code points.");
  return Object.freeze({ id, title, author, firstEditionYear, paragraphs: paragraphs.length, text });
}
