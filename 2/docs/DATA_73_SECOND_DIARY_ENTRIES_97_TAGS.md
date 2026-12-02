# DATA-73 — segunda entrada de diario original para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición original en 30 idiomas

## Objetivo

Ampliar el conjunto de diarios con una segunda entrada independiente para cada uno de los 97 tags del catálogo: 30 códigos base y 67 variantes regionales. Cada entrada se redactó directamente para el idioma/tag declarado; no traduce ni adapta la entrada DATA-72 ni otro texto común.

## Entrega material

- Archivo: `data/original-written-corpus-30/written-corpus-30-data73.jsonl`.
- Registros nuevos: 97; 30 base y 67 regionales.
- Géneros: `original-diary-entry-2` y `original-variant-diary-entry-2`.
- Cada entrada contiene dos párrafos, document ID único y source ID único.
- Los 97 textos son distintos entre sí y no duplican ningún texto de los 1.455 registros anteriores.
- Cada registro conserva `baseLanguage`, `variantTag`, `scriptTag`, `direction` y partición del catálogo.
- Preflight: 97/97 tags, 97/97 textos únicos, 97/97 IDs de documento y fuente únicos, dos párrafos en 97/97 y longitud mínima de 103 puntos de código.

## Composición del corpus tras DATA-73

| Medida | Total |
|---|---:|
| Idiomas base | 30 |
| Tags lingüísticos | 97 |
| Escritos totales | 1.552 |
| Escritos base | 480 |
| Escritos regionales | 1.072 |
| Escritos literarios | 1.261 |
| Escritos dialogales | 291 |
| Entradas de diario | 194 |
| Diarios por tag | 2 |
| Párrafos por diario | 2 |

Cada tag dispone de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo, dos narraciones extensas y dos entradas de diario.

## Integración técnica

El preparador consume once archivos JSONL y valida 1.552 documentos, IDs y textos únicos, dieciséis documentos por tag y los dos nuevos géneros. `diaryEntryStructure` informa 194 entradas, mínimo/máximo/promedio de dos por tag y cobertura 97/97. Cada texto atraviesa `acquireSourceText`; el informe conserva hashes y métricas, no el texto fuente ni sus superficies.

Comandos desde la raíz:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 test
```

## Procedencia y límites

Los 97 textos son contenido original del proyecto creado con asistencia de IA. No son autoría humana, no son gold y no están certificados por hablantes nativos. No se usa contenido, código, modelos, paquetes ni recursos de terceros. No se elevan G-DATA-30 ni G-EXTRACT-30, no se habilita intake productivo y no se inicia interpretación.

## Validación

**Primer CI DATA-73:** workflow [46854605128](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46854605128), código probado en HEAD `5d6ff0790e78fdcaebd4311ff3f4933021a4c6a1`.

- Build/typecheck independiente de Carpeta 2: **success**.
- Suite completa de Carpeta 2: **1.033/1.033 pass, 0 fail**.
- Preparación/adquisición integrada: **1.552/1.552 documentos completos**, 0 parciales; 402.187 unidades de texto; 1.552 textos únicos; 0 discrepancias de escritura y 0 de dirección.
- La suite afirma `diaryEntryStructure`: **194 entradas, dos por cada uno de los 97 tags**. El campo compacto `diaryEntries` impreso en ese primer log contó solo el primer lote (97); se corrigió el filtro del resumen en el commit `cd0cf6f0549f1ae1f32dab20b808192c64fc131e` para informar 194, y se espera el CI repetido de ese cambio.
- Suite independiente de Carpeta 3: **2.220/2.220 pass**; integración real 2→3: **16/16 pass**.

**Distinción de auditoría:** el workflow también ejecuta `audit:assistant-corpus`, que comprueba el piloto independiente de 291 muestras (tres por tag). No debe presentarse como auditoría de los 1.552 escritos DATA-30. La cobertura DATA-30 se prueba con el preparador y su suite integrada `written-corpus-30`.

**Corrección del log:** el commit `cd0cf6f0549f1ae1f32dab20b808192c64fc131e` modifica el contador impreso para incluir ambas tandas de diario (`194` total y `97` DATA-73). El CI de la corrección está pendiente; la aserción estructural 194/97 ya pasó en el primer CI.

