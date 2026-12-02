# DATA-74 — tercera carta original para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición original en 30 idiomas

## Objetivo

Ampliar la variedad de correspondencia mediante una tercera carta original e independiente para cada uno de los 97 tags del catálogo: 30 códigos base y 67 variantes regionales. Cada carta se compuso directamente para su idioma/tag; no se tradujo ni adaptó ninguna de las cartas anteriores.

## Entrega material

- Archivo: `data/original-written-corpus-30/written-corpus-30-data74.jsonl`.
- Registros nuevos: 97; 30 base y 67 regionales.
- Géneros: `original-letter-3` y `original-variant-letter-3`.
- Cada carta tiene dos párrafos, document ID único y source ID único.
- Los 97 textos son distintos entre sí y no duplican los 1.552 textos anteriores.
- Cada registro conserva `baseLanguage`, `variantTag`, `scriptTag`, `direction` y partición del catálogo.
- Preflight: 97/97 tags, 97/97 textos únicos, 97/97 IDs de documento y fuente únicos, dos párrafos en 97/97 y longitud mínima de 113 puntos de código.

## Composición del corpus tras DATA-74

| Medida | Total |
|---|---:|
| Idiomas base | 30 |
| Tags lingüísticos | 97 |
| Escritos totales | 1.649 |
| Escritos base | 510 |
| Escritos regionales | 1.139 |
| Escritos literarios | 1.358 |
| Escritos dialogales | 291 |
| Cartas | 291 |
| Cartas por tag | 3 |
| Párrafos por carta DATA-74 | 2 |

Cada tag dispone de tres narraciones cortas, tres descripciones, tres diálogos, tres cartas, una nota de campo, dos narraciones extensas y dos entradas de diario.

## Integración técnica

El preparador consume doce archivos JSONL y valida 1.649 documentos, IDs y textos únicos, diecisiete documentos por tag y los dos nuevos géneros. `letterStructure` informa 291 cartas, mínimo/máximo/promedio de tres por tag y cobertura 97/97. Cada texto atraviesa `acquireSourceText`; el informe conserva hashes y métricas, no el texto fuente ni sus superficies.

Comandos desde la raíz:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 test
```

## Procedencia y límites

Los 97 textos son contenido original del proyecto creado con asistencia de IA. No son autoría humana, no son gold y no están certificados por hablantes nativos. No se usa contenido, código, modelos, paquetes ni recursos de terceros. No se elevan G-DATA-30 ni G-EXTRACT-30, no se habilita intake productivo y no se inicia interpretación.

## Validación

CI DATA-74 pendiente sobre el commit que integra el shard, preparador, suite y documentación. No declarar 1.649 escritos procesados hasta confirmar build/typecheck independiente de Carpeta 2, suite completa y el resumen `DATA-30_ACQUISITION_SUMMARY` de la prueba integrada `written-corpus-30`. El paso `audit:assistant-corpus` comprueba un piloto separado de 291 muestras, no el corpus DATA-30 de 1.649 escritos. Si el workflow global falla por otra carpeta, separar explícitamente los resultados de Área 2.

