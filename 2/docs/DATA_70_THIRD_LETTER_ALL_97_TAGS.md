# DATA-70 — tercera carta original en los 97 tags

**Área:** 2/ · adquisición y preparación de datos  
**Fecha:** 2026-12-02  
**Estado:** 97 cartas nuevas añadidas; preparador y pruebas ampliados; CI pendiente.

## Entrega material

Octavo shard:

`data/original-written-corpus-30/written-corpus-30-data70.jsonl`

Contiene 97 cartas originales, una por cada tag del catálogo: 30 idiomas base y 67 variantes regionales. Cada texto es distinto, tiene un identificador de documento y fuente nuevos, e incluye un destinatario, contenido comunicativo y cierre. La redacción se realizó directamente para el idioma/tag declarado, sin traducir una única plantilla a los demás tags.

Se conservan los metadatos del catálogo (idioma base, variante, sistema de escritura, dirección y partición). La procedencia declara creación original asistida por IA, no autoría humana, sin contenido de terceros y estado no-gold.

## Totales después de DATA-70

| Medida | DATA-69 | DATA-70 |
|---|---:|---:|
| Documentos totales | 1.164 | **1.261** |
| Documentos base | 360 | **390** |
| Documentos regionales | 804 | **871** |
| Familia literaria | 873 | **970** |
| Familia dialogal | 291 | **291** |
| Cartas | 194 | **291** |
| Cartas por tag | 2 | **3** |
| Escritos por tag | 12 | **13** |

Composición por tag: tres narraciones cortas, tres descripciones, tres diálogos, tres cartas y una narración extendida de tres párrafos.

## Cambios ejecutables

- `scripts/prepare-written-corpus-30.mjs` lee ocho shards y exige 1.261 documentos, trece por tag.
- Se admiten `original-letter-3` y `original-variant-letter-3`.
- `letterStructure` registra 291 cartas, mínimo/máximo/promedio de tres por tag y 97 tags con tres muestras.
- `tests/written-corpus-30.test.mjs` lee DATA-70 y comprueba 97 tags, IDs y textos únicos, procedencia y adquisición integrada.
- Registro del corpus actualizado a 1.261 documentos; paquete Área 2 pasa a versión 0.35.0.

Comandos:

`npm --prefix 2 run prepare:written-corpus-30`

`npm --prefix 2 test`

## Límites

DATA-70 es contenido original asistido por IA para adquisición y QA, no escritura humana ni gold. No se reclama revisión dialectal nativa, no se eleva G-DATA-30/G-EXTRACT-30 ni se inicia interpretación narrativa. Los cambios permanecen dentro de `2/`.

**CI DATA-70:** pendiente.
