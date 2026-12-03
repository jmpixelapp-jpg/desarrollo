# DATA-102 — diez escritos originales para variantes regionales CJK

**Fecha:** 3 de diciembre de 2026.  
**Ámbito:** ocho tags regionales chinos, japonés de Japón y tailandés de Tailandia.

Se incorporan diez escritos originales, uno por cada tag: `zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK`, `ja-JP` y `th-TH`. Cada uno tiene tres párrafos y al menos 300 puntos de código. Se redactó para su variante: los registros no son copias del idioma base ni traducciones de una semilla común.

## Archivos y ejecución

- Datos: `data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl`
- Registro: `data/original-written-cjk-regional-supplement-30/registry.json`
- Preparador: `scripts/prepare-cjk-regional-supplement.mjs`
- Pruebas: `tests/cjk-regional-supplement.test.mjs`
- Comando: `npm run prepare:cjk-regional-supplement`
- Informe: `reports/data102-cjk-regional-acquisition.json`

La preparación valida catálogo 30/97, cobertura exacta de tags, script/dirección, tres párrafos, procedencia, unicidad y deduplicación exacta frente a DATA-30 y DATA-92–DATA-101. Cada texto debe superar `acquireSourceText` sin parciales ni desajustes. El informe contiene métricas agregadas, por idioma y por variante, sin incluir escritos fuente.

## Procedencia y límites

Escritura original asistida por IA; no escritura humana certificada ni gold. La adquisición técnica no certifica naturalidad nativa, comprensión ni dialecto; una certificación regional requiere revisión por hablantes. No cambia gates ni inicia interpretación.


## Validación de adquisición y CI

CI confirmó DATA-102 **10/10 adquisiciones completas**, 0 parciales y 0 discrepancias de escritura/dirección, con deduplicación contra 2.755 documentos anteriores. Métricas agregadas: 4.892 puntos de código, 4.632 grafemas y 1.411 unidades. El workflow [Área 2→3 run 47042589219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042589219) concluyó en success: Área 2 1.100/1.100, Área 3 2.303/2.303, integración 16/16 y auditoría QA success.

El mismo ciclo ejecutó la minería CJK sobre 386 documentos; candidatos restantes después de filtros por escritura: zh 3, ja 9 y th 78. Siguen siendo propuestas para revisión manual, no vocabulario aprobado. Ver `reports/data101-data102-cjk-acquisition-ci.json`.
