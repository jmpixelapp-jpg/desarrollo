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

CI DATA-73 pendiente sobre el commit que integra el shard, preparador, suite y documentación. No declarar 1.552 escritos procesados hasta confirmar build/typecheck independiente de Carpeta 2, suite completa y el resumen `DATA-30_ACQUISITION_SUMMARY` de la prueba integrada `written-corpus-30`. El workflow también ejecuta `audit:assistant-corpus`, pero ese comando audita un piloto separado de 291 registros; no es una auditoría de los 1.552 escritos de este corpus. Si el workflow global falla por otra carpeta, separar explícitamente los resultados de Área 2.

