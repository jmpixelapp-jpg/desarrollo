# DATA-22 — Presupuestos parciales de grafemas, citas y números por variante

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de superficie  
**Paquete:** 0.12.70  
**Estado:** IMPLEMENTADO; BUILD ÁREA 2, SUITE Y AUDITOR APROBADOS  
**Procedencia:** sondas de QA originales, separadas del corpus empírico.

## 1. Objetivo

DATA-21 probó que el extractor de unidades textuales conserva correctamente la cola cuando alcanza `maxUnits`. DATA-22 extiende la misma garantía de integridad a las otras capas propias de adquisición superficial:
- segmentación de grafemas;
- delimitación de citas;
- extracción de candidatos numéricos.

Se ejecuta una sonda de cada tipo para cada uno de los 97 tags BCP 47. Las sondas son breves y generadas para probar límites, no muestras empíricas de autores.

## 2. Contrato de presupuesto común

Para cada capa, la auditoría:
1. fija un presupuesto que se agota deliberadamente;
2. exige `status: partial`;
3. exige un `unprocessedRange` válido y no vacío;
4. exige `processedTextUnits === unprocessedRange.start`;
5. exige que el final del rango sea exactamente `text.length`;
6. comprueba que la cola devuelta coincide con el texto literal desde el offset pendiente;
7. comprueba que las salidas producidas pertenecen solo al prefijo procesado.

### Grafemas

Se limita `maxGraphemes: 1`. El primer cluster debe iniciar en 0 y terminar exactamente en `processedTextUnits`. La cola desde ese punto se conserva intacta.

### Citas

Se limita `maxQuoteMarks: 1`. La prueba debe dejar una cita abierta en el punto de corte con estado `open-at-budget`, y los delimitadores devueltos deben quedar dentro del prefijo ya procesado. El resto del texto queda como rango pendiente exacto.

### Números

Se utiliza el texto QA `12/٣٤ ５６` con `maxCandidates: 1`. El primer candidato debe preservar `12/٣٤`; la siguiente secuencia `５６` debe permanecer en el rango no procesado. No se convierten dígitos ni se interpreta el valor.

## 3. Resultado CI del paquete 0.12.70

Workflow Área 2 → 3: [#46705341634](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46705341634).

- Build/typecheck Área 2: **success**.
- Suite Área 2: **893/893**.
- Auditor: **success**.
- Sondas de presupuesto de grafemas: **97/97 partial** esperados.
- Sondas de presupuesto de citas: **97/97 partial** esperados.
- Sondas de presupuesto numérico: **97/97 partial** esperados.
- Unidades UTF-16 pendientes agregadas: grafemas **14.578**, citas **9.215**, números **194**.
- DATA-21 se mantiene: unidades textuales **97/97 partial** esperados y **9.672** unidades UTF-16 pendientes.
- Pasada completa de unidades: **97/97 complete**, 0 partial.

El build de Área 3 falló en su código (TS2345/TS18048/TS2532 en `src/multilingual-corpus-readiness.ts`, líneas 176, 180 y 182); se saltaron sus pruebas y la integración downstream. No se modificó Área 3.

## 4. Informe por variante

El JSON completo contiene 97 filas para cada capa e incluye:
- idioma base y tag;
- estado;
- `processedTextUnits`;
- comienzo, final y longitud del rango omitido;
- indicador de preservación exacta de la cola;
- cantidad de salidas del prefijo (clusters, candidatos de cita o números).

Archivo: `2/reports/DATA-22-layer-budgets-97-2026-12-01.json`.

## 5. Alcance y límites

Las etiquetas `partial` de estas sondas son intencionales; demuestran que el límite de recursos funciona. No son fallos de los recorridos completos ni indican adquisición incompleta del corpus. Los rangos pendientes no se cuentan como procesados ni se descartan.

La prueba valida contratos de presupuesto, offsets y preservación literal. No certifica conformidad Unicode total, exactitud semántica, calidad dialectal, naturalidad de diálogo ni segmentación lingüística gold.

## 6. Puertas P0

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Efecto de DATA-22: `gateEffect: none`.
- Interpretación: **BLOQUEADA**.

## 7. Continuidad

1. Mantener las 97 pruebas de cada capa en el auditor y CI.
2. Añadir presupuestos de puntos de código y unidades de texto que corten cerca de grafemas combinantes y pares surrogate, sin partir secuencias silenciosamente.
3. Añadir casos de nesting de citas y varios candidatos numéricos con separadores regionales, verificando siempre el primer offset omitido.
4. Conservar complete, partial, malformed y unresolved como estados distintos.
5. No promover sondas asistidas por IA a corpus humano/gold ni alterar las puertas oficiales.


## DATA-23 — cortes dentro de grafemas y pares surrogate

Se agregan 97 pruebas de frontera para grafemas (corte antes de una marca combinante), citas (corte UTF-16 dentro de un emoji surrogate pair) y números (primera secuencia procesada, siguiente secuencia preservada). Resultado CI: **97/97 variantes verificadas**. Ficha: DATA_23_UNICODE_BOUNDARY_PRESERVATION_97_VARIANTS.md; reporte: ../reports/DATA-23-unicode-boundaries-97-2026-12-01.json.
