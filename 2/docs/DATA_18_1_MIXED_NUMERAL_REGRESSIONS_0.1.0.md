# DATA-18.1 — Regresiones de numeración mixta y offsets parciales

**Fecha:** 2026-12-01  
**Área:** 2  
**Paquete:** 0.12.66  
**Estado:** IMPLEMENTADO; CI ÁREA 2 APROBADA; INTEGRACIONES APROBADAS  
**Dependencia:** DATA-18 — ocho sistemas de dígitos.

## 1. Objetivo

Añadir pruebas adversariales del extractor numérico propio para garantizar que:
- una misma secuencia puede preservar dígitos de sistemas diferentes sin convertirlos;
- el span numérico mantiene offsets UTF-16 correctos incluso después de un carácter suplementario (emoji);
- cuando se alcanza el límite de candidatos, el extractor informa el inicio exacto del tramo aún no procesado.

## 2. Prueba de sistemas mezclados

Entrada sintética original de QA: `📚 12/٣٤ y ５６`.

Resultados exigidos:
- `12/٣٤`: span [3,8), sistemas `ascii` + `arabic-indic`, `mixedDigitSystems: true`.
- `５６`: span [11,13), sistema `fullwidth`, `mixedDigitSystems: false`.

La prueba compara las superficies con slices literales del texto. El emoji ocupa dos unidades UTF-16; por ello, la prueba detecta desplazamientos de índices si se confundieran puntos de código y unidades UTF-16.

## 3. Prueba de presupuesto parcial

Entrada: `12 ٣٤ ５６`, límite `maxCandidates: 2`.

El extractor devuelve los dos primeros candidatos, estado `partial`, `processedTextUnits: 6` y `unprocessedRange: { start: 6, end: 8 }`. Se comprueba que el rango pendiente recupere literalmente `５６`. No se trunca ni se cuenta como procesado.

## 4. CI del paquete 0.12.66

- Build/typecheck: **success**.
- Suite Área 2: **893/893**.
- Auditor DATA-17/18: **success**.
- Integración Área 2 → Área 3: **15/15**.
- Integración cruzada 1 → 2 → 3: **21/21**.

Workflows:
- [Área 2 → 3 #46700112719](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700112719)
- [Integración cruzada #46700112656](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700112656)

Los workflows globales siguen en failure por pruebas ajenas:
- Área 1: 3 fallos, tests 320, 974 y 976.
- Área 3: 7 fallos, tests 564, 568, 571, 584, 593, 597 y 627.

No se modificaron las carpetas 1/ o 3/. La evidencia detallada queda en `2/reports/DATA-18-1-mixed-numeral-regressions-CI-2026-12-01.json`.

## 5. Alcance y puertas

Las dos pruebas son sintéticas y originales, solo validan software. No añaden corpus, muestras empíricas ni anotaciones gold. No se cambió el intake productivo.

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus humano recibido: **0 documentos**.
- Interpretación: **BLOQUEADA**.
