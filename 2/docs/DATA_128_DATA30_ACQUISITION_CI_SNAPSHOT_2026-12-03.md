# DATA-128 — snapshot de adquisición DATA-30 desde CI (3 de diciembre de 2026)

**Corpus/summary base:** PR #188, commit integrado `53bbaa9bf866c452e5b399bf648b3b3151947fe8`.  
**Extensión 97 tags:** PR #191, HEAD probado `3a9a73aa3fd37c84a30e7e437e7d4a469d4ef4a7`, commit integrado `9bcd77eba2e78d8146799ddce639e5029ef5a186`.  
**Ejecución Área 2→3:** [#47202122986](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47202122986), job `144596310566`, `success`.  
**Integración transversal:** [#47202122995](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47202122995), job `144596307168`, `success`.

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
| Área 3 | 2.455 | 0 |
| Integración real 2→3 | 16 | 0 |
| Integración transversal | 23 | 0 |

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

Prueba reproducible: `node --test 2/tests/written-corpus-30.test.mjs`. **Verificación completada:** PR #191 integrada. CI Área 2→3 #47202122986 y transversal #47202122995 terminaron en `success`. Las 97 filas se copiaron desde el log del test real al JSON agregado persistente.

### DATA-129 — tabla real de los 97 tags

Cada tag contiene 20 documentos completos. Las columnas de residuos son señales del segmentador de unidades de texto; no deben interpretarse automáticamente como errores ortográficos o gramaticales.

| Tag | Base | Docs | Grafemas | Corridas no resueltas | Grafemas no resueltos | Por 1.000 grafemas |
|---|---|---:|---:|---:|---:|---:|
| `en` | en | 20 | 7,170 | 0 | 0 | 0.00 |
| `en-US` | en | 20 | 7,236 | 0 | 0 | 0.00 |
| `en-GB` | en | 20 | 7,167 | 0 | 0 | 0.00 |
| `en-CA` | en | 20 | 7,044 | 0 | 0 | 0.00 |
| `en-AU` | en | 20 | 7,073 | 0 | 0 | 0.00 |
| `zh` | zh | 20 | 2,132 | 310 | 1,470 | 689.49 |
| `zh-Hans` | zh | 20 | 2,123 | 303 | 1,480 | 697.13 |
| `zh-Hant` | zh | 20 | 2,067 | 291 | 1,463 | 707.79 |
| `zh-Hans-CN` | zh | 20 | 2,089 | 280 | 1,488 | 712.30 |
| `zh-Hant-TW` | zh | 20 | 2,059 | 300 | 1,434 | 696.45 |
| `zh-Hant-HK` | zh | 20 | 2,019 | 284 | 1,478 | 732.05 |
| `zh-CN` | zh | 20 | 2,104 | 296 | 1,435 | 682.03 |
| `zh-TW` | zh | 20 | 2,019 | 297 | 1,417 | 701.83 |
| `zh-HK` | zh | 20 | 2,045 | 278 | 1,473 | 720.29 |
| `es` | es | 20 | 7,184 | 0 | 0 | 0.00 |
| `es-ES` | es | 20 | 7,073 | 0 | 0 | 0.00 |
| `es-MX` | es | 20 | 6,852 | 0 | 0 | 0.00 |
| `es-AR` | es | 20 | 6,740 | 0 | 0 | 0.00 |
| `es-419` | es | 20 | 7,065 | 0 | 0 | 0.00 |
| `fr` | fr | 20 | 7,172 | 0 | 0 | 0.00 |
| `fr-FR` | fr | 20 | 6,956 | 0 | 0 | 0.00 |
| `fr-CA` | fr | 20 | 6,988 | 0 | 0 | 0.00 |
| `fr-BE` | fr | 20 | 6,853 | 0 | 0 | 0.00 |
| `de` | de | 20 | 6,974 | 0 | 0 | 0.00 |
| `de-DE` | de | 20 | 6,922 | 0 | 0 | 0.00 |
| `de-AT` | de | 20 | 6,889 | 0 | 0 | 0.00 |
| `de-CH` | de | 20 | 6,799 | 0 | 0 | 0.00 |
| `ru` | ru | 20 | 6,299 | 0 | 0 | 0.00 |
| `ru-RU` | ru | 20 | 5,980 | 0 | 0 | 0.00 |
| `ru-UA` | ru | 20 | 5,986 | 0 | 0 | 0.00 |
| `ja` | ja | 20 | 2,484 | 531 | 1,499 | 603.46 |
| `ja-JP` | ja | 20 | 2,452 | 514 | 1,444 | 588.91 |
| `pt` | pt | 20 | 6,866 | 0 | 0 | 0.00 |
| `pt-BR` | pt | 20 | 6,794 | 0 | 0 | 0.00 |
| `pt-PT` | pt | 20 | 6,624 | 0 | 0 | 0.00 |
| `it` | it | 20 | 6,988 | 0 | 0 | 0.00 |
| `it-IT` | it | 20 | 6,805 | 0 | 0 | 0.00 |
| `it-CH` | it | 20 | 6,840 | 0 | 0 | 0.00 |
| `ar` | ar | 20 | 5,220 | 0 | 0 | 0.00 |
| `ar-EG` | ar | 20 | 5,202 | 0 | 0 | 0.00 |
| `ar-SA` | ar | 20 | 5,013 | 0 | 0 | 0.00 |
| `ar-MA` | ar | 20 | 5,122 | 0 | 0 | 0.00 |
| `ar-AE` | ar | 20 | 5,105 | 0 | 0 | 0.00 |
| `ko` | ko | 20 | 3,158 | 0 | 0 | 0.00 |
| `ko-KR` | ko | 20 | 3,002 | 0 | 0 | 0.00 |
| `ko-KP` | ko | 20 | 3,014 | 0 | 0 | 0.00 |
| `nl` | nl | 20 | 6,617 | 0 | 0 | 0.00 |
| `nl-NL` | nl | 20 | 6,484 | 0 | 0 | 0.00 |
| `nl-BE` | nl | 20 | 6,629 | 0 | 0 | 0.00 |
| `hi` | hi | 20 | 3,796 | 0 | 0 | 0.00 |
| `hi-IN` | hi | 20 | 3,789 | 0 | 0 | 0.00 |
| `bn` | bn | 20 | 3,592 | 0 | 0 | 0.00 |
| `bn-BD` | bn | 20 | 3,389 | 0 | 0 | 0.00 |
| `bn-IN` | bn | 20 | 3,441 | 0 | 0 | 0.00 |
| `ur` | ur | 20 | 5,500 | 0 | 0 | 0.00 |
| `ur-PK` | ur | 20 | 5,394 | 0 | 0 | 0.00 |
| `ur-IN` | ur | 20 | 5,378 | 0 | 0 | 0.00 |
| `tr` | tr | 20 | 6,199 | 0 | 0 | 0.00 |
| `tr-TR` | tr | 20 | 5,940 | 0 | 0 | 0.00 |
| `pl` | pl | 20 | 6,109 | 0 | 0 | 0.00 |
| `pl-PL` | pl | 20 | 5,875 | 0 | 0 | 0.00 |
| `sv` | sv | 20 | 5,999 | 0 | 0 | 0.00 |
| `sv-SE` | sv | 20 | 5,884 | 0 | 0 | 0.00 |
| `sv-FI` | sv | 20 | 5,952 | 0 | 0 | 0.00 |
| `fa` | fa | 20 | 5,419 | 0 | 0 | 0.00 |
| `fa-IR` | fa | 20 | 5,146 | 0 | 0 | 0.00 |
| `fa-AF` | fa | 20 | 5,092 | 0 | 0 | 0.00 |
| `id` | id | 20 | 6,576 | 0 | 0 | 0.00 |
| `id-ID` | id | 20 | 6,308 | 0 | 0 | 0.00 |
| `vi` | vi | 20 | 5,742 | 0 | 0 | 0.00 |
| `vi-VN` | vi | 20 | 5,601 | 0 | 0 | 0.00 |
| `el` | el | 20 | 6,144 | 0 | 0 | 0.00 |
| `el-GR` | el | 20 | 6,007 | 0 | 0 | 0.00 |
| `el-CY` | el | 20 | 6,138 | 0 | 0 | 0.00 |
| `he` | he | 20 | 4,674 | 0 | 0 | 0.00 |
| `he-IL` | he | 20 | 4,634 | 0 | 0 | 0.00 |
| `uk` | uk | 20 | 5,701 | 0 | 0 | 0.00 |
| `uk-UA` | uk | 20 | 5,644 | 0 | 0 | 0.00 |
| `ro` | ro | 20 | 6,154 | 0 | 0 | 0.00 |
| `ro-RO` | ro | 20 | 6,136 | 0 | 0 | 0.00 |
| `ro-MD` | ro | 20 | 6,067 | 0 | 0 | 0.00 |
| `cs` | cs | 20 | 5,629 | 0 | 0 | 0.00 |
| `cs-CZ` | cs | 20 | 5,443 | 0 | 0 | 0.00 |
| `th` | th | 20 | 3,880 | 340 | 2,950 | 760.31 |
| `th-TH` | th | 20 | 3,653 | 324 | 2,803 | 767.31 |
| `da` | da | 20 | 6,048 | 0 | 0 | 0.00 |
| `da-DK` | da | 20 | 5,901 | 0 | 0 | 0.00 |
| `no` | no | 20 | 5,944 | 0 | 0 | 0.00 |
| `no-NO` | no | 20 | 5,859 | 0 | 0 | 0.00 |
| `nb` | no | 20 | 5,883 | 0 | 0 | 0.00 |
| `nb-NO` | no | 20 | 5,871 | 0 | 0 | 0.00 |
| `nn` | no | 20 | 5,703 | 0 | 0 | 0.00 |
| `nn-NO` | no | 20 | 5,683 | 0 | 0 | 0.00 |
| `ta` | ta | 20 | 3,598 | 0 | 0 | 0.00 |
| `ta-IN` | ta | 20 | 3,447 | 0 | 0 | 0.00 |
| `ta-LK` | ta | 20 | 3,472 | 0 | 0 | 0.00 |
| `ta-SG` | ta | 20 | 3,479 | 0 | 0 | 0.00 |

El JSON conserva además puntos de código, unidades de texto, puntos de código no resueltos, candidatos de oración y discrepancias de escritura/dirección por tag. La suma de las 97 filas concilia con 1.940 documentos, 539.444 puntos de código, 516.411 grafemas, 4.348 corridas no resueltas y 21.834 grafemas no resueltos. Se observan residuos en 13 tags: nueve chinos, dos japoneses y dos tailandeses; los otros 84 presentan cero residuos detectados por este segmentador.

