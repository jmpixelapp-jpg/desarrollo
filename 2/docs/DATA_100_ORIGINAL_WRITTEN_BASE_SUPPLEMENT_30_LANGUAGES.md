> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** las menciones a «revisión nativa/humana» en esta ficha describen una limitación o estado histórico, no una puerta vigente. La evaluación lingüística corresponde al asistente de IA según DATA-189 y debe quedar registrada por idioma/variante. Si esta ficha no aporta esa evidencia, no se debe inferir que la evaluación ya se ejecutó: permanece pendiente. La asistencia de IA en la autoría no convierte el material en escritura humana; la procedencia y clase de datos se conservan. Los controles de derechos, privacidad y procedencia son independientes.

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


## Informe medido por idioma

Se versiona el resultado completo de la ejecución como `reports/data100-original-base-acquisition-ci.json`.

| Indicador | Resultado |
|---|---:|
| Escritos adquiridos completos | 30/30 |
| Escritos parciales | 0 |
| Discrepancias de escritura | 0 |
| Discrepancias de dirección | 0 |
| Puntos de código | 33.453 |
| Grafemas | 31.981 |
| Unidades de texto | 11.280 |
| Grafemas no resueltos | 1.137 |

**Residuo prioritario:** chino `zh` 289/375 grafemas (770,67/1.000), japonés `ja` 303/484 (626,03/1.000) y tailandés `th` 545/682 (799,12/1.000). Estos tres idiomas necesitan nuevos escritos de entrenamiento interno y refinamiento conservador de segmentación con holdout. No se deben forzar cortes ni incorporar candidatos solo para reducir el contador.

En otros idiomas, que el contador de grafemas no resueltos sea cero refleja principalmente el comportamiento actual de segmentación por espacios; **no significa cobertura léxica, comprensión o calidad nativa certificada**. El informe conserva esta advertencia y no altera gates.

### CI posterior al diagnóstico

La corrección del parámetro de contexto de Node se probó en [Área 2→3 run 47039701727](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039701727): success, Área 2 1.092/1.092, Área 3 2.303/2.303, auditoría QA success e integración 16/16.
