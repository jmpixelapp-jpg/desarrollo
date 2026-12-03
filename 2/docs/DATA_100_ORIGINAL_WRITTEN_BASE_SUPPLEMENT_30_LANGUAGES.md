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
