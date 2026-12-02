# DATA-69 — tercera descripción original en los 97 tags

**Área:** 2/ · adquisición y preparación de datos  
**Fecha:** 2026-12-02  
**Estado:** lote escrito y guardado; integración de Carpeta 2 validada por CI; workflow global bloqueado por build independiente de Carpeta 3.

## Entrega material

Séptimo shard:

`data/original-written-corpus-30/written-corpus-30-data69.jsonl`

Contiene 97 descripciones originales, una para cada tag: 30 idiomas base y 67 variantes regionales. Los 97 textos son únicos, de un solo párrafo y tienen IDs de documento y de fuente nuevos. Se redactaron directamente para el idioma/tag declarado, sin traducir una plantilla común.

Cada registro mantiene idioma base, variante, sistema de escritura, dirección y partición del catálogo. La procedencia indica creación original asistida por IA, no autoría humana, ausencia de contenido de terceros y estado no-gold.

## Totales después de DATA-69

| Medida | DATA-68 | DATA-69 |
|---|---:|---:|
| Documentos totales | 1.067 | **1.164** |
| Documentos base | 330 | **360** |
| Documentos regionales | 737 | **804** |
| Familia literaria | 776 | **873** |
| Familia dialogal | 291 | **291** |
| Descripciones | 194 | **291** |
| Descripciones por tag | 2 | **3** |
| Escritos por tag | 11 | **12** |

Composición por tag: tres narraciones cortas, tres descripciones, tres diálogos, dos cartas y una narración extendida de tres párrafos.

## Cambios de código y pruebas

- `scripts/prepare-written-corpus-30.mjs` lee siete shards y exige 1.164 documentos y doce por tag.
- Se admiten `original-description-3` y `original-variant-description-3`.
- `descriptionStructure` registra 291 descripciones, mínimo/máximo/promedio de tres por tag y 97 tags con tres muestras.
- `tests/written-corpus-30.test.mjs` lee DATA-69 y comprueba cobertura 97/97, unicidad de texto/ID, un párrafo y procedencia no humana/no gold.
- Registro de corpus actualizado a 1.164 documentos; paquete Área 2 pasa a versión 0.34.0.

Comandos:

`npm --prefix 2 run prepare:written-corpus-30`

`npm --prefix 2 test`

## Límites

Este lote es contenido original asistido por IA para adquisición y QA. No se presenta como escritura humana, corpus humano certificado ni gold; tampoco se reclama revisión dialectal. Los gates G-DATA-30/G-EXTRACT-30 no cambian y la fase de interpretación continúa bloqueada. Los cambios se limitan a `2/`.

**CI DATA-69:** CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. El fallo no corresponde a la validación independiente de Carpeta 2.
