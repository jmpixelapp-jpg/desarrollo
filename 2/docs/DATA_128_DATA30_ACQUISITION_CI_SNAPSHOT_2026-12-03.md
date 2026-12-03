# DATA-128 — snapshot de adquisición DATA-30 desde CI (3 de diciembre de 2026)

**Origen:** PR #188, HEAD probado `15abbb246cee238dd5ffa20d1f1f98c7c3247f3a`, integrado en `main` como `53bbaa9bf866c452e5b399bf648b3b3151947fe8`.  
**Ejecución principal:** workflow Área 2→3 [#47200779548](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200779548), job `144591485356`, `success`.  
**Integración transversal:** [#47200779508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200779508), `success`.

## Resultado principal

| Métrica | Resultado CI |
|---|---:|
| Idiomas base | 30/30 |
| Tags objetivo | 97/97 |
| Documentos base | 600 |
| Documentos regionales | 1,340 |
| Documentos DATA-30 totales | 1,940 |
| Textos únicos | 1,940 |
| Documentos completos en el observador | 1,940 |
| Documentos parciales | 0 |
| Diferencias de escritura | 0 |
| Diferencias de dirección | 0 |
| Puntos de código / unidades UTF-16 | 539,444 |
| Grafemas detectados | 516,411 |
| Unidades de texto | 185,592 |
| Párrafos | 2,910 |
| Candidatos de oración | 8,073 |
| Grafemas no resueltos | 21,834 (42.28/1.000 grafemas) |

El caso de prueba ejecuta los 1.940 escritos de DATA-30 a través de `acquireSourceText` y no incluye texto fuente en su salida. El resumen se extrajo del stdout de ese test y se guardó como JSON agregado en `reports/data30-acquisition-ci-2026-12-03.json`.

## Desglose por idioma base

| Idioma | Documentos | Grafemas no resueltos | Por 1.000 grafemas | Mismatch de escritura | Mismatch de dirección |
|---|---:|---:|---:|---:|---:|
| `en` | 100 | 0 | 0.00 | 0 | 0 |
| `zh` | 180 | 13,138 | 704.19 | 0 | 0 |
| `es` | 100 | 0 | 0.00 | 0 | 0 |
| `fr` | 80 | 0 | 0.00 | 0 | 0 |
| `de` | 80 | 0 | 0.00 | 0 | 0 |
| `ru` | 60 | 0 | 0.00 | 0 | 0 |
| `ja` | 40 | 2,943 | 596.23 | 0 | 0 |
| `pt` | 60 | 0 | 0.00 | 0 | 0 |
| `it` | 60 | 0 | 0.00 | 0 | 0 |
| `ar` | 100 | 0 | 0.00 | 0 | 0 |
| `ko` | 60 | 0 | 0.00 | 0 | 0 |
| `nl` | 60 | 0 | 0.00 | 0 | 0 |
| `hi` | 40 | 0 | 0.00 | 0 | 0 |
| `bn` | 60 | 0 | 0.00 | 0 | 0 |
| `ur` | 60 | 0 | 0.00 | 0 | 0 |
| `tr` | 40 | 0 | 0.00 | 0 | 0 |
| `pl` | 40 | 0 | 0.00 | 0 | 0 |
| `sv` | 60 | 0 | 0.00 | 0 | 0 |
| `fa` | 60 | 0 | 0.00 | 0 | 0 |
| `id` | 40 | 0 | 0.00 | 0 | 0 |
| `vi` | 40 | 0 | 0.00 | 0 | 0 |
| `el` | 60 | 0 | 0.00 | 0 | 0 |
| `he` | 40 | 0 | 0.00 | 0 | 0 |
| `uk` | 40 | 0 | 0.00 | 0 | 0 |
| `ro` | 60 | 0 | 0.00 | 0 | 0 |
| `cs` | 40 | 0 | 0.00 | 0 | 0 |
| `th` | 40 | 5,753 | 763.71 | 0 | 0 |
| `da` | 40 | 0 | 0.00 | 0 | 0 |
| `no` | 120 | 0 | 0.00 | 0 | 0 |
| `ta` | 80 | 0 | 0.00 | 0 | 0 |

## Variantes con mayor tasa de grafemas no resueltos

| Tag | Grafemas | No resueltos | Por 1.000 grafemas |
|---|---:|---:|---:|
| `th-TH` | 3,653 | 2,803 | 767.31 |
| `th` | 3,880 | 2,950 | 760.31 |
| `zh-Hant-HK` | 2,019 | 1,478 | 732.05 |
| `zh-HK` | 2,045 | 1,473 | 720.29 |
| `zh-Hans-CN` | 2,089 | 1,488 | 712.30 |
| `zh-Hant` | 2,067 | 1,463 | 707.79 |
| `zh-TW` | 2,019 | 1,417 | 701.83 |
| `zh-Hans` | 2,123 | 1,480 | 697.13 |
| `zh-Hant-TW` | 2,059 | 1,434 | 696.45 |
| `zh` | 2,132 | 1,470 | 689.49 |

## Lectura técnica

- La adquisición registrada por esta regresión está completa para los 1.940 documentos, sin parciales ni diferencias de escritura/dirección.
- Los residuos siguen concentrados en chino (`zh`: 13.138), japonés (`ja`: 2.943) y tailandés (`th`: 5.753). Tailandés y chino presentan las tasas más altas en tags concretos; no se deben ocultar ni contabilizar como texto segmentado correctamente.
- El `0` de mismatch estructural no demuestra calidad nativa, corrección gramatical, comprensión semántica ni adecuación cultural.
- Los 1.940 documentos son corpus asistido por IA del proyecto; no son escritura humana certificada ni corpus gold.
- Esta verificación no cambia `G-DATA-30`, `G-EXTRACT-30` ni la elegibilidad de producto. COMPRENSIÓN-30 sigue bloqueada hasta cerrar DATA-30.

## Suites verificadas en el mismo workflow Área 2→3

| Suite | Aprobadas | Fallidas |
|---|---:|---:|
| Área 2 | 1.167 | 0 |
| Área 3 | 2.453 | 0 |
| Integración real 2→3 | 16 | 0 |

La auditoría `audit:assistant-corpus`, la compilación de paquetes de 30 idiomas, la comprobación de muestras base y la ingesta de recursos locales también terminaron `success`.

## Reproducción

```bash
npm --prefix 2 test
npm --prefix 2 run audit:owned-written-corpus:acquire
```

El primer comando reproduce la suite que emite el resumen DATA-30. El segundo recorre el inventario transversal de escritos originales (incluye suplementos y exige revisar los contadores); no confundir sus totales con los 1.940 documentos del conjunto DATA-30 principal.

JSON agregado y sin texto fuente: `reports/data30-acquisition-ci-2026-12-03.json`.

## DATA-129 — desglose completo por los 97 tags

El test de regresión `written-corpus-30.test.mjs` añade `variantBreakdown` al registro `DATA-30_ACQUISITION_SUMMARY`. A diferencia de `topVariantUnresolvedRates` (que sigue siendo deliberadamente un ranking de 10), `variantBreakdown` conserva los **97 tags** en orden del catálogo, con:

- idioma base, tag exacto y número de documentos;
- documentos completos/parciales;
- puntos de código, grafemas y unidades de texto;
- corridas y grafemas sin resolver, conteos por 1.000 grafemas y puntos de código no resueltos;
- candidatos de oración y discrepancias de escritura/dirección.

Las aserciones comprueban 97 tags únicos, 20 documentos completos por tag, cero parciales, orden idéntico al catálogo y reconciliación de documentos, puntos de código, grafemas y residuos con el total global. La salida sigue siendo agregada: no incluye texto fuente, superficies, IDs de documentos o fuentes.

Prueba reproducible: `node --test 2/tests/written-corpus-30.test.mjs`. La ejecución CI que contiene el nuevo resumen debe reemplazar el snapshot JSON DATA-128 únicamente después de que la prueba termine correctamente.

