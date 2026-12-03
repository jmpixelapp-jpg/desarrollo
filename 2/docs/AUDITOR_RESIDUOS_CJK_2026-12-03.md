# Auditoría de residuos CJK — Área 2

**Fecha:** 3 de diciembre de 2026.  
**Idiomas:** chino (zh), japonés (ja) y tailandés (th).  
**Comando:** `npm run audit:cjk-residual-patterns`.

## Qué mide

El auditor recorre todos los JSONL bajo `data/original-written-*`, filtra los documentos zh/ja/th y vuelve a ejecutar `observeNarrativeTextUnits` sobre cada escrito. El informe agregado mide:

- documentos completos/parciales, puntos de código, grafemas y cantidad de tramos no resueltos;
- distribución de longitudes de los tramos, categorías Unicode y scripts presentes;
- marcas combinantes, cambios al normalizar a NFC y controles de formato invisibles;
- alineación de inicio/final de cada tramo con los límites de palabra observados por ICU;
- offsets UTF-16 exactos del texto original y recurrencia de formas entre documentos.

Las recurrencias se identifican internamente mediante SHA-256; el informe publica solo cantidades. No incorpora superficies, IDs ni hashes de los escritos.

## Uso

```bash
npm run audit:cjk-residual-patterns
npm run audit:cjk-residual-patterns -- --no-report
npm run audit:cjk-residual-patterns -- --output ./reports/cjk-residual-audit.json
```

El test de integración recorre los documentos CJK reales del repositorio y exige cero offsets inconsistentes y cero documentos parciales. Una prueba adicional comprueba prefijos astrales para verificar la indexación UTF-16.

## Límites

Este auditor no añade palabras al léxico, no reescribe textos, no marca documentos como gold y no declara validación nativa/dialectal. Los límites de palabra de ICU son señales para investigación, no segmentación morfológica certificada. La interpretación narrativa sigue separada de la adquisición.

