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

## Resultado histórico medido en 412 escritos (antes de DATA-107)

CI Area 2-3 [47074912358](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47074912358) y transversal [47074912363](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47074912363), ambos success. La prueba recorrió 282 documentos zh, 65 ja y 65 th; no hubo documentos parciales ni offsets fuente inconsistentes.

| Idioma | Tramos no resueltos | Grafemas no resueltos | Por 1.000 grafemas | Tramos completamente cubiertos por palabras ICU | Cubiertos por más de una palabra | Parcialmente cubiertos |
|---|---:|---:|---:|---:|---:|---:|
| zh | 5.017 | 26.005 | 718,35 | 4.251 (84,7 %) | 3.169 | 766 |
| ja | 2.340 | 6.574 | 610,97 | 2.054 (87,8 %) | 894 | 286 |
| th | 1.402 | 12.889 | 772,54 | 1.177 (84,0 %) | 859 | 225 |

Las métricas de la tabla anterior corresponden al lote histórico de 412 documentos, anterior a DATA-107. La nueva ejecución de CI sobre main confirmó 415 documentos CJK; los resultados actuales se muestran a continuación.

## Resultado actual medido en 415 escritos

CI [Área 2→3 47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440), success. Inventario: zh 283 (233 train / 50 holdout), ja 66 (58 / 8), th 66 (46 / 20). Split por documento, con hash estable.

| Idioma | Documentos | Tramos no resueltos | Grafemas no resueltos | Por 1.000 grafemas | Runs completamente cubiertos por ICU | Parciales | Sin cobertura ICU |
|---|---:|---:|---:|---:|---:|---:|---:|
| zh | 283 | 5.048 | 26.168 | 718,43 | 4.277 | 771 | 0 |
| ja | 66 | 2.404 | 6.746 | 611,72 | 2.113 | 291 | 0 |
| th | 66 | 1.436 | 13.210 | 772,47 | 1.206 | 230 | 0 |

Total: 8.888 tramos y 46.124 grafemas no resueltos. Los recuentos y tasas se han vuelto a calcular sobre 415, no extrapolados del lote anterior. Informe: `reports/data109-cjk-whole-word-mining-ci.json`.

Esto no valida segmentación morfológica: una secuencia puede quedar cubierta por varias palabras ICU y aun así requerir reglas lingüísticas especializadas. Las superficies no se promueven al léxico sin revisión.

El auditor no encontró tramos sin ninguna palabra ICU solapada (0 uncovered en los tres idiomas). Esto **no** significa que cada palabra ICU sea una unidad morfológica correcta: el resultado solo demuestra que el segmento puede cubrirse con tokens de palabra del segmentador ICU sin perder offsets. La cobertura completa de varios tokens es especialmente frecuente, por lo que el siguiente experimento conserva por separado los segmentos completos y no los interpreta como una sola palabra ni como gold.

Distribución de longitudes:
- zh: 631 tramos de 1 grafema; 940 de 2; 1.086 de 3–4; 1.443 de 5–8; 869 de 9–16; 48 de 17 o más.
- ja: 471 de 1; 795 de 2; 750 de 3–4; 304 de 5–8; 20 de 9–16; ninguno de 17 o más.
- th: 49 de 1; 132 de 2; 224 de 3–4; 384 de 5–8; 434 de 9–16; 179 de 17 o más.

Los informes y diagnósticos excluyen superficies fuente, IDs y hashes. Las cantidades anteriores son reproducibles en la suite del repositorio.


## Resultado actualizado después de DATA-110 — 418 documentos

CI Área 2→3 #47144044595 sobre HEAD `26010e346bc98c426c88bc6589f686440dc69043`, `success`. El inventario incluye 30 escritos nuevos de servicios comunitarios, uno por idioma base.

| Idioma | Documentos | Train | Holdout | Tramos no resueltos | Grafemas no resueltos | Por 1.000 grafemas |
|---|---:|---:|---:|---:|---:|---:|
| zh | 284 | 234 | 50 | 5.082 | 26.398 | 719,04 |
| ja | 67 | 58 | 9 | 2.482 | 6.978 | 613,72 |
| th | 67 | 47 | 20 | 1.479 | 13.648 | 773,13 |
| **Total** | **418** | **339** | **79** | **9.043** | **47.024** | — |

Los offsets de origen coinciden exactamente en los tramos comprobados (0 mismatches). ICU cubre todos los tramos con 0 uncovered; esto no certifica límites morfológicos ni calidad lingüística. El diagnóstico de residuo sigue siendo una señal del segmentador.

La minería por canal detectó 47 n-gramas elegibles (zh 3, ja 12, th 32) y 185 segmentos completos ICU (zh 148, ja 12, th 25), todos sujetos a train/holdout. Ninguno se incorpora automáticamente al léxico. Véase `reports/data110-cjk-residual-quality-ci.json`.


## Revalidación con DATA-110 y la cola de revisión — HEAD `400be9ab6705f8ec91c3585e29fdd2076ca20f35`

CI Área 2→3 #47148550607: **success**. La minería procesa 418 documentos CJK (zh 284, ja 67, th 67), genera la cola de revisión con 194 superficies únicas y 38 solapamientos entre canales; inserciones automáticas al léxico: 0. Prueba y suites del Área 2: 1.144/1.144; Área 3: 2.303/2.303; integración 2→3: 16/16. El auditor mantiene 9.043 tramos / 47.024 grafemas residuales, 0 offsets de origen incorrectos y 0 tramos sin cobertura ICU. Estos valores describen el comportamiento del segmentador, no una validación morfológica o nativa.
