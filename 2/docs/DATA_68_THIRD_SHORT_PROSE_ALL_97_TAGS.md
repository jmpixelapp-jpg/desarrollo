# DATA-68 — tercera narración corta original en los 97 tags

**Área:** 2/ · adquisición y preparación de datos  
**Fecha:** 2026-12-02  
**Estado:** 97 textos creados; preparación automatizada y CI en curso.

## Entrega material

Sexto shard JSONL:

`data/original-written-corpus-30/written-corpus-30-data68.jsonl`

Se incorporaron 97 narraciones cortas originales, una por cada tag del catálogo: 30 códigos base y 67 variantes regionales. Los 97 textos son únicos y de un solo párrafo, escritos para el idioma/tag declarado. Cada registro tiene document ID y source ID nuevos y conserva la metadata de idioma base, tag, escritura, dirección y partición.

Los campos de procedencia declaran creación original asistida por IA, no autoría humana, ausencia de contenido de terceros y estado no-gold. No se tradujo una semilla común para llenar variantes.

## Totales previstos después de DATA-68

| Medida | DATA-67 | DATA-68 |
|---|---:|---:|
| Documentos totales | 970 | **1.067** |
| Idiomas base | 300 | **330** |
| Variantes regionales | 670 | **737** |
| Familia literaria | 679 | **776** |
| Familia dialogal | 291 | **291** |
| Narraciones cortas | 194 | **291** |
| Narraciones cortas por tag | 2 | **3** |
| Escritos por tag | 10 | **11** |

Distribución por tag: tres narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración extendida de tres párrafos.

## Cambios ejecutables

- `scripts/prepare-written-corpus-30.mjs` consume seis shards y exige 1.067 documentos, once por tag.
- La lista de géneros incluye `original-short-prose-3` y `original-variant-short-prose-3`.
- `shortProseStructure` calcula 291 narraciones, mínimo/máximo/promedio de tres por tag y 97 tags con tres muestras.
- `tests/written-corpus-30.test.mjs` verifica cobertura, textos/IDs únicos, un párrafo por narración, procedencia y adquisición integrada.
- El registro del corpus pasa a 1.067 documentos; el paquete Área 2 pasa a versión 0.33.0.

Comandos de validación:

`npm --prefix 2 run prepare:written-corpus-30`

`npm --prefix 2 test`

## Límites de interpretación

DATA-68 es contenido original asistido por IA. No es escritura humana ni gold y no se reclama revisión dialectal nativa. No eleva G-DATA-30/G-EXTRACT-30 y no habilita interpretación narrativa. El trabajo permanece dentro de `2/`.

**CI DATA-68:** Run [46841376213](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841376213), commit `349db526b31e2eb1e83e0693806742dc88d01345`: typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. El workflow general finalizó en failure por el build independiente de Carpeta 3; sus pruebas y la integración real 2→3 quedaron omitidas.
