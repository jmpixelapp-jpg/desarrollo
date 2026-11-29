import { MAX_NARRATIVE_BOOK_FILE_BYTES, readNarrativeBookFileBytes, type NarrativeBookFileInput } from "./narrative-book-ingestion";
import { NarrativeZipContainer } from "./narrative-zip-container";

export const MAX_NARRATIVE_EPUB_SPINE_ITEMS = 2_000;
export const MAX_NARRATIVE_EPUB_BLOCKS = 250_000;
export const MAX_NARRATIVE_EPUB_PAGE_BREAKS = 100_000;
export const MAX_NARRATIVE_EPUB_TEXT_UNITS = 100_000_000;

export interface NarrativeEpubChapter {
  readonly spineIndex: number; readonly idref: string; readonly manifestId: string;
  readonly href: string; readonly archivePath: string; readonly mediaType: string;
  readonly title: string; readonly start: number; readonly end: number;
  readonly text: string; readonly paragraphCount: number;
}
export interface NarrativeEpubSourceReference {
  readonly start: number; readonly end: number; readonly archivePath: string;
  readonly spineIndex: number; readonly elementId?: string; readonly blockKind: string;
  readonly markupStart: number; readonly markupEnd: number;
}
export interface NarrativeEpubPageBreak {
  readonly archivePath: string; readonly spineIndex: number; readonly pageLabel?: string;
  readonly elementId?: string; readonly markupOffset: number;
  /** Offset UTF-16 del siguiente bloque en el texto lineal reconstruido. */
  readonly textOffset: number;
}
export interface NarrativeEpubTextSource {
  readonly fileName: string; readonly mediaType: "application/epub+zip";
  readonly byteLength: number; readonly sourceFormat: "epub";
  readonly title: string; readonly language: string; readonly identifier: string;
  readonly text: string; readonly chapters: readonly NarrativeEpubChapter[];
  readonly sourceReferences: readonly NarrativeEpubSourceReference[];
  readonly pageBreaks: readonly NarrativeEpubPageBreak[];
  readonly omittedNonlinearSpineItems: number;
}
interface ManifestItem { readonly id: string; readonly href: string; readonly archivePath: string; readonly mediaType: string; }
interface ExtractedBlock { readonly text: string; readonly kind: string; readonly elementId?: string; readonly sourceStart: number; readonly sourceEnd: number; }

const ENTITIES: Readonly<Record<string, string>> = {
  amp:"&", lt:"<", gt:">", quot:"\"", apos:"'", nbsp:"\u00a0", ndash:"\u2013",
  mdash:"\u2014", hellip:"\u2026", ldquo:"\u201c", rdquo:"\u201d",
  lsquo:"\u2018", rsquo:"\u2019", copy:"\u00a9", reg:"\u00ae", euro:"\u20ac",
  bull:"\u2022", middot:"\u00b7", laquo:"\u00ab", raquo:"\u00bb"
};

function decodeXml(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/giu, (full, key: string) => {
    if (key.startsWith("#x") || key.startsWith("#X") || key.startsWith("#")) {
      const hex = key[1]?.toLowerCase() === "x";
      const point = Number.parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isInteger(point) && point >= 0 && point <= 0x10ffff &&
        !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : "\ufffd";
    }
    return ENTITIES[key] ?? full;
  });
}

function attributes(source: string): Readonly<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const match of source.matchAll(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu)) {
    const key = match[1]?.toLowerCase();
    if (key) result[key] = decodeXml(match[2] ?? match[3] ?? "");
  }
  return result;
}

function tagAttributes(xml: string, name: string): string | undefined {
  return new RegExp("<(?:(?:[\\w.-]+):)?" + name + "\\b([^>]*)>", "iu").exec(xml)?.[1];
}
function elementText(xml: string, name: string): string {
  const expression = new RegExp(
    "<(?:(?:[\\w.-]+):)?" + name + "\\b[^>]*>([\\s\\S]*?)<\\/(?:(?:[\\w.-]+):)?" + name + "\\s*>", "iu"
  );
  const match = expression.exec(xml);
  return match ? decodeXml(match[1]!.replace(/<[^>]*>/gu, " ")).replace(/\s+/gu, " ").trim() : "";
}

function elementContent(xml: string, name: string): string {
  const open = new RegExp("<(?:(?:[\\w.-]+):)?" + name + "\\b[^>]*>", "iu").exec(xml);
  if (!open) throw new Error("El paquete EPUB no contiene " + name + ".");
  const contentStart = open.index + open[0].length;
  const close = new RegExp("<\\/(?:(?:[\\w.-]+):)?" + name + "\\s*>", "iu");
  const closing = close.exec(xml.slice(contentStart));
  if (!closing) throw new Error("La sección " + name + " del paquete EPUB no está cerrada.");
  return xml.slice(contentStart, contentStart + closing.index);
}

function resolvePath(packagePath: string, href: string): string {
  const raw = href.split("#", 1)[0]!.split("?", 1)[0]!;
  if (!raw || /^[a-z][a-z0-9+.-]*:/iu.test(raw) || raw.startsWith("//") || raw.startsWith("/")) {
    throw new Error("El EPUB contiene una referencia externa o absoluta no admitida.");
  }
  let path: string;
  try { path = raw.split("/").map(part => decodeURIComponent(part)).join("/"); }
  catch { throw new Error("Ruta URI inválida dentro del EPUB."); }
  if (path.includes("\\") || path.includes("\u0000")) throw new Error("Ruta interna insegura en EPUB.");
  const parts = packagePath.split("/").slice(0, -1);
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!parts.length) throw new Error("Una referencia EPUB intenta salir del directorio raíz.");
      parts.pop();
    } else parts.push(part);
  }
  if (!parts.length) throw new Error("Referencia EPUB vacía.");
  return parts.join("/");
}

function extractBlocks(markup: string, archivePath: string, spineIndex: number, pageBreaks: Omit<NarrativeEpubPageBreak, "textOffset">[]): readonly ExtractedBlock[] {
  const result: ExtractedBlock[] = [];
  const blockTags = new Set(["p","h1","h2","h3","h4","h5","h6","li","blockquote","pre","figcaption","dt","dd","td","th","div","section","article","main","header","footer","aside","figure","table","tr"]);
  const hiddenTags = new Set(["head","script","style","nav","svg","noscript","template"]);
  const explicitLineBreak = "\uE000";
  const hidden: string[] = [];
  let buffer = ""; let start = 0; let end = 0; let kind = "text"; let id: string | undefined;
  const flush = () => {
    const text = buffer.replace(/[\t\r\n ]+/gu," ").replace(/[ \t]*\uE000[ \t]*/gu,"\n").replace(/\u00a0/gu," ").trim();
    if (text) {
      if (result.length >= MAX_NARRATIVE_EPUB_BLOCKS) throw new Error("El EPUB supera el máximo de bloques de texto.");
      result.push({text,kind,...(id?{elementId:id}:{}),sourceStart:start,sourceEnd:end});
    }
    buffer=""; kind="text"; id=undefined;
  };
  const tokens = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<[^>]+>|[^<]+/gu;
  for (const match of markup.matchAll(tokens)) {
    const token=match[0]; const at=match.index??0; const next=at+token.length;
    if (token.startsWith("<!--")) continue;
    if (token.startsWith("<![CDATA[")) {
      if (!hidden.length) { if(!buffer)start=at; buffer+=match[1]??""; end=next; }
      continue;
    }
    if (token.startsWith("<")) {
      const tag=/^<\s*(\/?)\s*([a-z][\w:.-]*)\b([\s\S]*?)>$/iu.exec(token);
      if (!tag) continue;
      const closing=tag[1]==="/"; const name=tag[2]!.toLowerCase().split(":").at(-1)!;
      const attr=attributes(tag[3]??"");
      if (closing) {
        if(hidden.at(-1)===name)hidden.pop();
        if(blockTags.has(name)&&!hidden.length)flush();
        continue;
      }
      if (/(?:^|\s)pagebreak(?:\s|$)/iu.test(attr["epub:type"]??"") || attr.role==="doc-pagebreak") {
        if (pageBreaks.length >= MAX_NARRATIVE_EPUB_PAGE_BREAKS) throw new Error("El EPUB supera el máximo de referencias de página.");
        const previousKind = kind;
        const previousId = id;
        flush();
        kind = previousKind;
        id = previousId;
        start = at;
        end = next;
        pageBreaks.push({archivePath,spineIndex,...(attr.title?{pageLabel:attr.title}:{}),...(attr.id?{elementId:attr.id}:{}),markupOffset:at});
      }
      if(hidden.length) { if(!/\/\s*>$/u.test(token)&&hiddenTags.has(name))hidden.push(name); continue; }
      if(hiddenTags.has(name)) { if(!/\/\s*>$/u.test(token))hidden.push(name); flush(); continue; }
      if(name==="img"&&attr.alt) {if(!buffer)start=at;buffer+=" "+attr.alt+" ";end=next;}
      if(blockTags.has(name)) {flush();kind=name;id=attr.id;start=at;end=next;if(/\/\s*>$/u.test(token))flush();continue;}
      if(name==="br") {if(!buffer)start=at;buffer+=explicitLineBreak;end=next;}
      continue;
    }
    if(hidden.length)continue;
    if(!buffer)start=at;
    buffer+=decodeXml(token);end=next;
  }
  flush();
  return result;
}

export async function readNarrativeEpubFile(file: NarrativeBookFileInput): Promise<NarrativeEpubTextSource> {
  if (!file || typeof file!=="object" || typeof file.name!=="string" || !/\.epub$/iu.test(file.name.trim()) ||
      typeof file.arrayBuffer!=="function" || (file.type!==undefined&&typeof file.type!=="string") ||
      (file.size!==undefined&&(!Number.isSafeInteger(file.size)||file.size<0))) {
    throw new Error("Archivo EPUB inválido.");
  }
  const mime=(file.type??"").split(";",1)[0]!.trim().toLowerCase();
  if(mime&&mime!=="application/epub+zip"&&mime!=="application/octet-stream")throw new Error("MIME no corresponde a EPUB.");
  if(file.size!==undefined&&file.size>MAX_NARRATIVE_BOOK_FILE_BYTES)throw new Error("EPUB supera el límite comprimido.");
  const bytes=await readNarrativeBookFileBytes(file);
  const archive=NarrativeZipContainer.open(bytes);
  const entries=archive.list();
  if(!entries.length||entries[0]!.path!=="mimetype"||entries[0]!.compressionMethod!==0)throw new Error("EPUB debe comenzar con mimetype sin compresión.");
  if(await archive.readText("mimetype")!=="application/epub+zip")throw new Error("La marca mimetype no identifica un EPUB válido.");

  const container=await archive.readText("META-INF/container.xml");
  const rootfiles = [...container.matchAll(/<(?:[\w.-]+:)?rootfile\b([^>]*)\/?\s*>/giu)]
    .map(match => attributes(match[1]??""));
  const selectedRootfile = rootfiles.find(item => item["media-type"] === "application/oebps-package+xml" && item["full-path"]) ??
    rootfiles.find(item => item["full-path"]);
  if(!selectedRootfile)throw new Error("El EPUB no declara un rootfile OPF legible.");
  const rootPath=selectedRootfile["full-path"];
  if(!rootPath)throw new Error("rootfile no declara full-path.");
  // OPF full-path se resuelve desde la raíz del ZIP, no desde META-INF/.
  const packagePath=resolvePath("container.xml",rootPath);
  const opf=await archive.readText(packagePath);
  const manifestXml=elementContent(opf,"manifest");
  const spineXml=elementContent(opf,"spine");

  const manifest=new Map<string,ManifestItem>();
  for(const match of manifestXml.matchAll(/<(?:[\w.-]+:)?item\b([^>]*)\/?>/giu)) {
    const attr=attributes(match[1]??""); const id=attr.id; const href=attr.href; const media=attr["media-type"];
    if(!id||!href||!media)continue;
    if(manifest.has(id))throw new Error("Identificador repetido en manifest EPUB.");
    manifest.set(id,{id,href,archivePath:resolvePath(packagePath,href),mediaType:media});
  }
  const refs:{idref:string;linear:boolean}[]=[];
  for(const match of spineXml.matchAll(/<(?:[\w.-]+:)?itemref\b([^>]*)\/?>/giu)) {
    const attr=attributes(match[1]??""); if(attr.idref)refs.push({idref:attr.idref,linear:attr.linear!=="no"});
  }
  if(!refs.length||refs.length>MAX_NARRATIVE_EPUB_SPINE_ITEMS)throw new Error("Spine vacío o supera el límite de secciones.");

  const title=elementText(opf,"title")||file.name.replace(/\.epub$/iu,"");
  const language=elementText(opf,"language")||"und";
  const identifier=elementText(opf,"identifier");
  const chapters:NarrativeEpubChapter[]=[]; const sourceReferences:NarrativeEpubSourceReference[]=[];
  const pageBreaks:NarrativeEpubPageBreak[]=[]; const textParts:string[]=[];
  let documentOffset=0; let omittedNonlinearSpineItems=0;
  for(let spineIndex=0;spineIndex<refs.length;spineIndex++) {
    const reference=refs[spineIndex]!;
    if(!reference.linear){omittedNonlinearSpineItems++;continue;}
    const item=manifest.get(reference.idref);
    if(!item)throw new Error("Spine referencia un recurso ausente del manifest.");
    if(item.mediaType!=="application/xhtml+xml"&&item.mediaType!=="text/html")throw new Error("Spine contiene un recurso que no es XHTML/HTML.");
    const markup=await archive.readText(item.archivePath);
    const rawPageBreaks: Omit<NarrativeEpubPageBreak, "textOffset">[] = [];
    const blocks=extractBlocks(markup,item.archivePath,spineIndex,rawPageBreaks);
    if (pageBreaks.length + rawPageBreaks.length > MAX_NARRATIVE_EPUB_PAGE_BREAKS) {
      throw new Error("El EPUB supera el máximo global de referencias de página.");
    }
    if(!blocks.length)continue;
    if (sourceReferences.length + blocks.length > MAX_NARRATIVE_EPUB_BLOCKS) {
      throw new Error("El EPUB supera el máximo global de bloques de texto.");
    }
    const chapterText=blocks.map(block=>block.text).join("\n\n");
    const addedSeparator = textParts.length ? 2 : 0;
    if (documentOffset + addedSeparator + chapterText.length > MAX_NARRATIVE_EPUB_TEXT_UNITS) {
      throw new Error("El texto reconstruido del EPUB supera el límite de unidades UTF-16.");
    }
    if(textParts.length){textParts.push("\n\n");documentOffset+=2;}
    const chapterStart=documentOffset;
    textParts.push(chapterText);
    let chapterOffset=chapterStart;
    const blockOutputOffsets: number[] = [];
    for(let n=0;n<blocks.length;n++) {
      if(n)chapterOffset+=2;
      blockOutputOffsets.push(chapterOffset);
      const block=blocks[n]!;
      const end=chapterOffset+block.text.length;
      sourceReferences.push({start:chapterOffset,end,archivePath:item.archivePath,spineIndex,
        ...(block.elementId?{elementId:block.elementId}:{}),blockKind:block.kind,
        markupStart:block.sourceStart,markupEnd:block.sourceEnd});
      chapterOffset=end;
    }
    const chapterEnd = documentOffset + chapterText.length;
    for (const pageBreak of rawPageBreaks) {
      let textOffset = chapterEnd;
      for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
        if (blocks[blockIndex]!.sourceStart >= pageBreak.markupOffset) {
          textOffset = blockOutputOffsets[blockIndex] ?? chapterEnd;
          break;
        }
      }
      pageBreaks.push({ ...pageBreak, textOffset });
    }
    documentOffset+=chapterText.length;
    const heading=blocks.find(block=>/^h[1-6]$/u.test(block.kind))?.text??item.id;
    chapters.push({spineIndex,idref:reference.idref,manifestId:item.id,href:item.href,
      archivePath:item.archivePath,mediaType:item.mediaType,title:heading,start:chapterStart,
      end:documentOffset,text:chapterText,paragraphCount:blocks.length});
  }
  const text=textParts.join("");
  if(!text.trim())throw new Error("El EPUB no contiene texto legible en secciones lineales.");
  if(text.length>MAX_NARRATIVE_EPUB_TEXT_UNITS)throw new Error("Texto reconstruido EPUB supera el límite.");
  return {fileName:file.name,mediaType:"application/epub+zip",byteLength:bytes.byteLength,
    sourceFormat:"epub",title,language,identifier,text,chapters,sourceReferences,pageBreaks,omittedNonlinearSpineItems};
}
