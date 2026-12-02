# DATA-75 — partes de incidencia originales para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición y preparación original en los 30 idiomas

## Entrega de datos

- Archivo: `data/original-written-corpus-30/written-corpus-30-data75.jsonl`.
- Registros nuevos: 97; 30 códigos base y 67 variantes regionales.
- Géneros: `original-incident-report` y `original-variant-incident-report`.
- Familia separada: `structured-report-corpus`.
- Cada parte contiene dos párrafos con hechos ficticios, referencias temporales y cuantitativas, observaciones y declaraciones registradas.
- Los 97 tags, textos, document IDs y source IDs son únicos; cada registro conserva idioma, tag, escritura, dirección, partición y procedencia.

## Cambio del preparador

El preparador carga el shard DATA-75, valida dieciocho documentos por tag y ejecuta cada escrito mediante `acquireSourceText`. El informe añade:

- `structuredReportCount`: total de partes.
- `structuredReportStructure`: mínimo, máximo, promedio y tags con exactamente un informe.

El total esperado pasa de 1.649 a **1.746 documentos**: 540 base y 1.206 regionales, dieciocho por cada uno de los 97 tags.

## Procedencia y límites

Los textos son borradores originales del proyecto asistidos por IA. No son autoría humana, no son gold, no están certificados por hablantes nativos y no prueban autenticidad dialectal. No se incorporó contenido, código, modelos, paquetes, corpus ni servicios de terceros. No cambian G-DATA-30, G-EXTRACT-30 ni la habilitación productiva.

## Pruebas a ejecutar

```sh
npm --prefix 2 run typecheck
npm --prefix 2 run build
npm --prefix 2 test
npm --prefix 2 run prepare:written-corpus-30
```

**CI DATA-75 confirmado:** run [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377), commit probado `df28d86bcfc18dc44157260ec7a59746e7463677`. Typecheck/build de Carpetas 2 y 3, suite de Carpeta 2, auditoría QA 30/97, suite de Carpeta 3 e integración real 2→3: success. La prueba de DATA-30 recorrió los 1.746 escritos mediante `acquireSourceText`: 1.746 completos, 0 parciales, 0 discrepancias de escritura y 0 discrepancias de dirección. Esto valida adquisición técnica sintética, no autoría humana ni certificación dialectal.
