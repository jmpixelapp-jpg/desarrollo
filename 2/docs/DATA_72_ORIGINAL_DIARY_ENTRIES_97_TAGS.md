# DATA-72 — una entrada de diario original para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición original en 30 idiomas

## Objetivo

Ampliar la diversidad de formas documentales mediante una entrada de diario personal original para cada uno de los 97 tags del catálogo: 30 códigos base y 67 variantes regionales. Cada entrada fue redactada directamente para el idioma/tag declarado; no se tradujo otra entrada ni se reutilizó una plantilla común.

## Entrega material

- Archivo: `data/original-written-corpus-30/written-corpus-30-data72.jsonl`.
- Registros nuevos: 97; 30 base y 67 regionales.
- Géneros: `original-diary-entry` y `original-variant-diary-entry`.
- Cada entrada contiene dos párrafos, document ID único y source ID único.
- Los 97 textos son distintos entre sí y no duplican los 1.358 textos anteriores.
- Se preservan `baseLanguage`, `variantTag`, `scriptTag`, `direction` y partición; las 30 entradas base usan `development` y las 67 regionales `test`.

## Composición del corpus tras DATA-72

| Medida | Total |
|---|---:|
| Idiomas base | 30 |
| Tags lingüísticos | 97 |
| Escritos totales | 1.455 |
| Escritos base | 450 |
| Escritos regionales | 1.005 |
| Escritos literarios | 1.164 |
| Escritos dialogales | 291 |
| Entradas de diario | 97 |
| Entradas por tag | 1 |
| Párrafos por diario | 2 |

Cada tag dispone de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo, dos narraciones extensas y una entrada de diario.

## Integración técnica

El preparador consume diez archivos JSONL y valida 1.455 documentos, IDs y textos únicos, quince documentos por tag y los nuevos géneros. `diaryEntryStructure` informa 97 entradas, mínimo/máximo/promedio de una por tag y cobertura de 97 tags. Cada texto atraviesa `acquireSourceText`; el informe conserva hashes y métricas, no el texto fuente ni sus superficies.

Comandos desde la raíz:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 test
```

## Procedencia y límites

Los 97 textos son contenido original del proyecto creado con asistencia de IA. No son autoría humana, no son gold y no están certificados por hablantes nativos. No se usa contenido, código, modelos, paquetes ni recursos de terceros. No se eleva G-DATA-30 ni G-EXTRACT-30, no se habilita intake productivo y no se inicia interpretación.

## Validación

**CI DATA-72 confirmado:** workflow [46851597292](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851597292), código probado en HEAD `92be5d8c7abc8a1792295064c3d1cc3f670c6a1b`.

- Build/typecheck independiente de Carpeta 2: **success**.
- Suite completa de Carpeta 2: **1.032/1.032 pass, 0 fail**.
- Auditoría independiente del corpus QA de 30 idiomas / 97 tags: **success**.
- Adquisición integrada: **1.455/1.455 documentos completos**, 0 parciales; 373.020 unidades de texto; 1.455 textos únicos; 97 entradas de diario; 0 discrepancias de escritura y 0 de dirección.
- Integración real 2→3: **16/16 pass**.

La suite independiente de Carpeta 3 tuvo 14 fallos en 2.210 pruebas (2.196 pass). El build de Carpeta 3 sí pasó; el fallo restante pertenece a su propia suite, no al build, suite ni auditoría de Carpeta 2. No se modificó `3/`.
