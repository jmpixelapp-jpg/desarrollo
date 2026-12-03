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
