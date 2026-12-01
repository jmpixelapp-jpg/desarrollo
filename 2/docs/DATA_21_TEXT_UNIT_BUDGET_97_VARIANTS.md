# DATA-21 — Límites de presupuesto y conservación de cola por las 97 variantes

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de señales textuales  
**Paquete:** 0.12.69  
**Estado:** IMPLEMENTADO; BUILD ÁREA 2, SUITE Y AUDITOR APROBADOS  
**Procedencia:** sondas de software originales, separadas del corpus empírico.

## 1. Objetivo

DATA-20 comprobó que el extractor de unidades textuales termina el procesamiento de 97 entradas QA. DATA-21 agrega una prueba complementaria: ejecutar de nuevo el extractor con `maxUnits: 1` en cada variante y exigir que informe correctamente la cola omitida.

No basta con devolver una etiqueta `partial`: el inicio de la cola debe coincidir exactamente con el final del único primer span emitido y el contenido restante debe conservarse literalmente.

## 2. Contrato verificado por variante

Para cada uno de los 97 tags, el auditor verifica:
1. `status: partial`.
2. Exactamente una unidad producida.
3. La primera unidad inicia en offset UTF-16 0.
4. `processedTextUnits` coincide con `firstUnit.end`.
5. `unprocessedRange.start === firstUnit.end`.
6. `unprocessedRange.end === text.length`.
7. El rango pendiente no está vacío.
8. El texto del rango pendiente coincide exactamente con la cola de origen.
9. Los spans emitidos forman una partición íntegra del prefijo procesado.

Así se distingue lo efectivamente procesado de lo omitido por presupuesto y se impide contabilizar una cola no leída.

## 3. Resultado CI del paquete 0.12.69

Workflow Área 2 → 3: [#46704554145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704554145).

- Build/typecheck Área 2: **success**.
- Suite Área 2: **893/893**.
- Auditor QA: **success**.
- Procesamiento completo: **97/97 complete**, 0 partial.
- Pruebas de presupuesto: **97/97 partial** esperados.
- Unidades UTF-16 no procesadas acumuladas en las sondas limitadas: **9.672**.
- Spans de prefijo comprobados: **97**.
- Candidatos completos: **1.709**.
- Tramos unresolved preservados: **11**.

El build de Área 3 falló en su código (TS2345/TS18048/TS2532 en `src/multilingual-corpus-readiness.ts`, líneas 176, 180 y 182), por lo que se saltaron las pruebas e integración de esa área en este workflow. No se modificó la carpeta 3/.

Reporte completo con una fila por variante: `2/reports/DATA-21-text-unit-budget-97-2026-12-01.json`.

## 4. Interpretación de los resultados

Los 97 estados `partial` de esta segunda pasada son deliberados: se está probando el comportamiento del extractor cuando se limita a una unidad. No son fallos de la pasada completa ni representan datos reales incompletos del corpus. La pasada sin límite continúa en `complete` para las 97 sondas.

Los 9.672 UTF-16 units representan longitud total pendiente de las sondas limitadas, no una omisión del corpus piloto. Cada cola queda identificada exactamente y no se procesa ni se cuenta como salida.

## 5. Límites y puertas

Las entradas son material QA original asistido por IA. No son escritura humana, corpus empírico, gold ni validación dialectal. Los candidatos ortográficos siguen siendo candidatos y los tramos no reconocidos permanecen unresolved.

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Efecto de DATA-21 sobre las puertas: `none`.
- Interpretación: **BLOQUEADA**.

## 6. Continuidad

1. Ejecutar los dos modos (completo y limitado) por cada variante en CI.
2. Añadir pruebas de presupuestos para puntos de código, grafemas, citas y candidatos numéricos, exigiendo siempre un rango pendiente literal y exacto.
3. Mantener separados los resultados técnicos de QA de los estados de adquisición humana.
4. No eliminar ni normalizar la cola pendiente para simular que se procesó.
5. No presentar unidades candidatas como palabras lingüísticas validadas.


## DATA-22 — el presupuesto se verifica también en grafemas, citas y números

DATA-22 añade 97 pruebas de corte en cada capa: grafemas, citas y números. Exige conservar el primer prefijo, señalar la cola exacta y nunca contarla como procesada. Resultado CI: grafemas 97/97 partial con 14.578 unidades UTF-16 pendientes; citas 97/97 partial con 9.215; números 97/97 partial con 194. La prueba de unidades DATA-21 sigue en 97/97 partial con 9.672.

Ficha: \`DATA_22_LAYER_BUDGETS_97_VARIANTS.md\`; reporte: \`../reports/DATA-22-layer-budgets-97-2026-12-01.json\`. Estos estados partial son intencionales para QA de presupuesto, no fallos de la pasada completa.
