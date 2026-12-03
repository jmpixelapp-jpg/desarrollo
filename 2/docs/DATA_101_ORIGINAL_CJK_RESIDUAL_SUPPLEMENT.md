# DATA-101 — nueve escritos originales para reducir la brecha CJK

**Fecha:** 3 de diciembre de 2026.  
**Idiomas:** chino (`zh`), japonés (`ja`) y tailandés (`th`).

Se incorporan nueve narraciones originales, tres por idioma, cada una de tres párrafos y al menos 300 puntos de código. Los textos se redactaron directamente en su idioma, con escenarios y progresión propios; no proceden de una semilla traducida.

## Archivos y ejecución

- Datos: `data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl`
- Registro: `data/original-written-cjk-residual-supplement-30/registry.json`
- Preparador: `scripts/prepare-cjk-residual-supplement.mjs`
- Pruebas: `tests/cjk-residual-supplement.test.mjs`
- Comando: `npm run prepare:cjk-residual-supplement`
- Informe: `reports/data101-original-cjk-residual-acquisition.json`

El preparador valida nueve documentos, tres por idioma, unicidad, tres párrafos, procedencia, script/dirección, deduplicación exacta contra DATA-30 y DATA-92–DATA-100, y ejecuta `acquireSourceText` en cada escrito. Los parciales o desajustes provocan fallo; no se reducen los controles.

Los escritos son originales del proyecto asistidos por IA, no humanos certificados ni gold. La adquisición completa solo acredita paso técnico por el extractor. No cambia gates ni inicia interpretación.

**Siguiente:** analizar residuos de `zh`, `ja` y `th` con candidatos recurrentes separados por documento en train/holdout. El minero no modifica el léxico automáticamente.


## Resultado de adquisición CI

El lote DATA-101 y su ampliación regional DATA-102 se validaron en [Área 2→3 run 47042589219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042589219): success. DATA-101: **9/9 completos**, 0 parciales, 6.299 puntos de código, 5.548 grafemas y 1.742 unidades. DATA-102: **10/10 completos**, 0 parciales, 4.892 puntos de código, 4.632 grafemas y 1.411 unidades. Ambos lotes: 0 discrepancias de escritura/dirección.

El minero recorrió 386 escritos CJK, con partición documental SHA-256 train/holdout. Candidatos elegibles tras filtros: `zh` 3, `ja` 9, `th` 78. Las propuestas tailandesas todavía contienen fragmentos; todas las sugerencias requieren revisión manual y **ninguna se añadió automáticamente** al léxico. Informe completo: `reports/data101-data102-cjk-acquisition-ci.json`.
