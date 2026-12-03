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
