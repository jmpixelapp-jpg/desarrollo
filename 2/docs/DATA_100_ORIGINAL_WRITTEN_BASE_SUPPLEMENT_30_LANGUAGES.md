# DATA-100 — treinta relatos originales para los 30 idiomas base

**Fecha:** 3 de diciembre de 2026.  
**Ámbito:** adquisición y preparación de escritos originales en Área 2.  
**Entrega:** 30 documentos nuevos, uno para cada idioma base, en un suplemento separado del inventario DATA-30.

## Contenido incorporado

Se añaden treinta relatos breves de tres párrafos. Cada documento se compuso directamente en su idioma base, con escenario, personajes y desarrollo propios; no se tradujo un texto fuente único ni se copiaron escritos de terceros. Los registros incluyen identificadores únicos, idioma/tag, escritura, dirección, género, partición y procedencia explícita.

## Archivos

- Datos: `data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl`.
- Registro: `data/original-written-base-supplement-30/registry.json`.
- Preparador y validador: `scripts/prepare-original-base-supplement-30.mjs`.
- Pruebas: `tests/original-base-supplement-30.test.mjs`.
- Informe generado al ejecutar: `reports/data100-original-written-base-supplement-acquisition.json`.
- Comando: `npm run prepare:original-base-supplement-30`.

## Controles obligatorios

El preparador comprueba 30/30 idiomas, 30 IDs y source IDs únicos, 30 textos únicos, tres párrafos por documento, mínimo de 150 puntos de código, script/dirección, procedencia y deduplicación exacta frente a DATA-30 y DATA-92 a DATA-99. Después ejecuta `acquireSourceText` en cada escrito y rechaza cualquier adquisición parcial o discrepancia de perfil. El informe agrega métricas por idioma y no expone textos, superficies ni IDs.

## Procedencia y límites

Los escritos son originales del proyecto con asistencia de IA. No son escritura humana certificada, no son gold y no cuentan con revisión nativa independiente. La adquisición completa del extractor acredita que el texto atravesó el flujo técnico; no acredita comprensión semántica ni naturalidad nativa. No cambia G-DATA-30, G-EXTRACT-30, DATA-30, la elegibilidad de producto ni desbloquea la interpretación.

## Siguiente trabajo inmediato

1. Ejecutar las dos pruebas DATA-100 en CI y revisar los agregados reales por idioma.
2. Corregir cualquier discrepancia de escritura, dirección o adquisición; no degradar las comprobaciones para conseguir un verde artificial.
3. Ampliar a variantes regionales con redacción independiente, sin reutilizar el texto base como traducción.
4. Mantener la prioridad de obtención/preparación de escritos en los 30 idiomas hasta cerrar los criterios de aceptación de Área 2.


## Validación CI DATA-100 — 3 de diciembre de 2026

**Dos workflows independientes terminaron en success sobre el commit DATA-100 `8876e765e0bba464ebbfdf44ec5c1213708ff897`:**

- [Área 2→3, run 47039131259](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039131259): typecheck/build de Áreas 2 y 3 success; Área 2 **1.092/1.092 pass, 0 fail**; auditoría QA 30 idiomas/97 variantes success; Área 3 **2.303/2.303 pass, 0 fail**; integración real 2→3 **16/16 pass**.
- [Integración transversal 1→2→3, run 47039131296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039131296): typecheck/build, auditoría de los 30 paquetes propios, verificación de muestras base, ingesta local, suites de las tres áreas, auditoría QA y contratos de integración: todos los pasos success.
- Las pruebas específicas DATA-100 son las pruebas 610 y 611 de la suite: ambas `ok`. La segunda ejecuta el preparador y `acquireSourceText` en los 30 documentos: **30 completos, 0 parciales**, 30 IDs, 30 source IDs y 30 textos únicos, sin mismatch de script/dirección y sin duplicados frente a DATA-30 y DATA-92–99.

Esta evidencia confirma la adquisición técnica del lote. Los textos son originales asistidos por IA, no escritura humana certificada ni gold; la validación del extractor no certifica naturalidad dialectal ni comprensión semántica. DATA-100 permanece separado del inventario DATA-30 principal y no modifica sus gates.
