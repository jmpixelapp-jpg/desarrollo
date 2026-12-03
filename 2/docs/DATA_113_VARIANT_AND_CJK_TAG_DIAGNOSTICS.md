# DATA-113 — diagnóstico ortográfico por variante y residuos CJK por tag

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — adquisición, preparación y diagnóstico del corpus  
**Estado:** integrado en `main` mediante [PR #111](https://github.com/jmpixelapp-jpg/desarrollo/pull/111) (`b92484b9c6e6f4e5f48a9c8ff2c82fe047d592b5`).

## Entrega 1 — cobertura de reglas de variante por tag

`audit-owned-written-corpus.mjs` incorpora en `acquisition.byTag` la salida de `assessSourceLanguageVariant` por documento: cobertura de reglas específicas del proyecto frente a reglas del idioma base, estado de evaluación y marcadores simplificados/tradicionales observados, coincidentes, contrarios y mixtos.

### Resultado sobre el inventario real

- Inventario verificado: **2.989/2.989** escritos completos; 30 idiomas y 97 tags, sin parciales ni discrepancias de escritura/dirección.
- La vista `byTag` contiene **97 filas** y suma exactamente **2.989 documentos**.
- Cobertura de reglas: **248 documentos** con reglas ortográficas específicas del proyecto; **2.741** evaluados solo con reglas del idioma base; **0** sin cobertura declarada.
- Estados de evaluación: **243 consistent**, **5 unverifiable**, **969 not-applicable** (tags base), **1.772 not-profiled** (variantes sin reglas propias), **0 mismatch**, **0 mixed**, **0 unavailable**.
- Las reglas específicas del proyecto se aplicaron a ocho tags chinos: `zh-CN`, `zh-Hans`, `zh-Hans-CN`, `zh-Hant`, `zh-Hant-HK`, `zh-Hant-TW`, `zh-HK` y `zh-TW`. Sumaron 1.832 marcadores observados, todos coincidentes con la ortografía objetivo; 0 marcadores contrarios. Cinco documentos quedaron `unverifiable` porque no aportaban marcadores discriminantes; los otros 243 fueron `consistent`.
- Las 89 tags regionales restantes sin reglas propias siguen separadas como `not-profiled`; no se etiquetan falsamente como errores.

## Entrega 2 — residuos CJK por tag

`audit-cjk-residual-patterns.mjs` mantiene las métricas históricas por idioma base y agrega `byTag` para los 13 tags chinos, japoneses y tailandeses. Cada fila incluye documentos, residuos, densidad por mil grafemas, distribución Unicode, límites de palabra ICU, cobertura ICU, offsets y recurrencia de formas residuales.

| Tag | Documentos | Grafemas no resueltos | Por 1.000 grafemas |
|---|---:|---:|---:|
| `ja` | 35 | 3.974 | 615,17 |
| `ja-JP` | 31 | 2.772 | 606,83 |
| `th` | 35 | 7.904 | 773,46 |
| `th-TH` | 31 | 5.306 | 771,00 |
| `zh` | 35 | 3.975 | 717,38 |
| `zh-CN` | 31 | 2.653 | 686,24 |
| `zh-Hans` | 31 | 2.848 | 711,47 |
| `zh-Hans-CN` | 31 | 2.807 | 720,30 |
| `zh-Hant` | 31 | 2.796 | 724,92 |
| `zh-Hant-HK` | 31 | 2.812 | 736,13 |
| `zh-Hant-TW` | 31 | 2.763 | 721,79 |
| `zh-HK` | 31 | 2.807 | 737,13 |
| `zh-TW` | 31 | 2.707 | 711,62 |

Los 13 tags suman **415 documentos** y **46.124 grafemas no resueltos**: zh 26.168, ja 6.746 y th 13.210. Los residuos son señales del segmentador, no errores lingüísticos demostrados. La cobertura de tokens ICU tampoco equivale a segmentación morfológica correcta.

Las superficies residuales, IDs, source IDs, texto fuente y hashes siguen excluidos del informe. No se promueve léxico automáticamente.

## Validación CI

- Área 2 → Área 3 [workflow #47156935344](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156935344): `success`; Área 2 **1.142/1.142**, Área 3 **2.303/2.303**, integración **16/16**.
- Integración transversal [workflow #47156935560](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156935560): `success`; Área 1 **1.959/1.959**, Área 2 **1.142/1.142**, Área 3 **2.303/2.303**, integración **23/23**.
- La prueba de auditoría global comprobó la conciliación de 97 filas/2.989 documentos, y la de CJK comprobó 13 filas/415 documentos, offsets exactos y privacidad.
- Informe agregado reproducible y sin material fuente: `reports/data113-variant-and-cjk-by-tag-ci.json`.

## Ejecución

```bash
npm --prefix 2 run audit:owned-written-corpus:acquire
npm --prefix 2 run audit:cjk-residual-patterns
npm --prefix 2 test
```

## Límites y continuidad

DATA-113 no agrega textos ni altera DATA-30, los lexicones, datos externos ni puertas de aceptación. El conjunto simplificado/tradicional sigue siendo limitado y no certifica adecuación regional completa. El corpus asistido por IA no es escritura humana certificada ni gold. `G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30`; la interpretación de producto permanece bloqueada hasta completar las puertas y la revisión lingüística competente.