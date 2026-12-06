## DATA-139 — barrido lineal del minero y del auditor CJK (3 de diciembre de 2026)

### Código

- `buildCjkResidualWholeWordCandidates` deja de recorrer toda la lista de `unresolvedRuns` para cada segmento ICU. Valida que los tramos de entrada sean ordenados, no vacíos, no solapados y literales; después utiliza un cursor monotónico para reconciliar segmentos ordenados. Coste de cruce: O(S + R), con S segmentos y R tramos.
- `audit-cjk-residual-patterns.mjs` construye una sola vez los conjuntos de límites y los spans ICU indexados por documento. Cada consulta de solapamiento busca por binaria el primer segmento cuyo final supera el inicio del tramo y recorre solo los segmentos que lo cruzan. Evita recrear tres conjuntos y filtrar toda la lista para cada tramo.
- Las métricas de idioma y tag se actualizan en una sola evaluación por tramo, con resultados equivalentes: alineación inicial/final/exacta, segmentos contenidos, cobertura contigua, cobertura parcial y tramos sin cobertura.
- Se valida orden/no-solapamiento de los segmentos antes del índice para que la búsqueda binaria no dé resultados silenciosamente incorrectos.

### Pruebas

- Minero: 8.000 spans ICU contra 8.000 tramos CJK, offsets y superficies exactos.
- Minero: rechazo explícito de tramos residuales desordenados o solapados.
- Auditor: 4.000 tramos y 4.000 segmentos ICU, con conciliación de métricas por idioma y tag, reconstrucción UTF-16 y privacidad del informe cubiertas por las pruebas existentes.

### Límites

No se modifican escritos, léxicos, textos fuente, fuentes externas ni reglas de promoción. ICU permanece como canal técnico auxiliar, no gold ni revisión nativa. Este cambio reduce coste de auditoría/minería; no cambia el número de documentos ni de residuos y no cierra G-DATA-30/G-EXTRACT-30. La interpretación dependiente sigue sujeta a esos gates; el desarrollo independiente de COMPRENSIÓN-30 continúa en paralelo.
