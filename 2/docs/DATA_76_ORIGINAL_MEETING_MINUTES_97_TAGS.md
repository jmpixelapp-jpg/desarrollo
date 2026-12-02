# DATA-76 — actas de reunión originales para los 97 tags

**Fecha:** 2026-12-02  
**Área:** Carpeta 2  
**Rama:** `main`  
**Prioridad:** P0 — adquisición y preparación original en los 30 idiomas

## Entrega

- Archivo: `data/original-written-corpus-30/written-corpus-30-data76.jsonl`.
- Registros: 97; 30 códigos base y 67 variantes regionales.
- Géneros: `original-meeting-minutes` y `original-variant-meeting-minutes`.
- Familia separada: `meeting-minutes-corpus`.
- Cada acta contiene dos párrafos sobre agenda, acuerdos, responsables, plazos y seguimiento.
- 97/97 tags, textos únicos, document IDs únicos y source IDs únicos.

## Integración

El preparador carga el shard DATA-76, valida diecinueve documentos por tag y ejecuta cada acta mediante `acquireSourceText`. El informe incorpora `meetingMinutesCount` y `meetingMinutesStructure` para contar y validar una acta por cada tag.

El corpus pasa de 1.746 a **1.843 escritos**: 570 base y 1.273 regionales, diecinueve por cada uno de los 97 tags.

## Procedencia y límites

Los textos son borradores originales del proyecto asistidos por IA. No son autoría humana, no son gold, no están certificados por hablantes nativos y no prueban autenticidad dialectal. No se incorporó contenido, código, modelos, paquetes, corpus ni servicios de terceros. Las puertas humanas y dialectales permanecen sin cambios.

## CI DATA-76

- Area 2-3 narrative integration: [run 46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) — success.
- Cross-area contract integration: [run 46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417) — success.
- Commit probado: `a44018bb70423f8eaaba7318dedbc494f0d46ffb`.
- Typecheck/build de Áreas 2 y 3: success.
- Suite de Área 2, auditoría QA 30/97, suite de Área 3 e integración real 2→3: success.
- Adquisición DATA-30: 1.843/1.843 completos, 0 parciales, 0 discrepancias de escritura y 0 de dirección.

Comandos locales:

```sh
npm --prefix 2 run typecheck
npm --prefix 2 run build
npm --prefix 2 test
npm --prefix 2 run prepare:written-corpus-30
```
