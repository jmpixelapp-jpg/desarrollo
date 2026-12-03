## DATA-138 — barrido lineal y tolerancia a fallos del canal ICU (3 de diciembre de 2026)

### Cambios implementados

- Se reemplazó la consulta repetida de cada candidato contra toda la lista de tramos no resueltos por un cursor monotónico sobre ambas secuencias ordenadas. El cruce pasa de un peor caso O(segmentos × tramos) a O(segmentos + tramos).
- La construcción del segmentador, la lectura de locale y la iteración quedan aisladas del recorrido primario. Si ICU no inicia, lanza durante la iteración o entrega un span inválido, el observador conserva solo spans auxiliares ya validados y no invalida las unidades principales.
- Los estados públicos continúan siendo `not-applicable/complete/partial/unavailable`. Los fallos auxiliares quedan reflejados mediante advertencias y omisiones; no se exponen superficies adicionales ni detalles internos de excepción.
- No se cambian `units`, `wordCandidates`, `unresolvedRuns`, el texto fuente, sus offsets UTF-16, ni la política de no promover candidatos al léxico.

### Regresiones agregadas

- Constructor ICU que lanza: la adquisición primaria finaliza y el canal queda `unavailable`.
- Iterador ICU que falla después de un span: el span íntegro queda conservado, el canal pasa a `partial` y la adquisición primaria permanece `complete`.
- Spans inválidos o fuera de orden: se rechazan sin abortar ni alterar la adquisición primaria.
- Caso adversarial de 8.000 fragmentos CJK alternados con puntuación: verifica 8.000 tramos sin resolver, 8.000 spans ICU y 8.000 candidatos reconciliados, con reconstrucción literal exacta.

### Límites

El canal ICU sigue dependiendo de la versión del runtime y no es análisis morfológico, validación lingüística nativa ni fuente de palabras gold. El cambio mejora complejidad y tolerancia a fallos; no reduce por sí mismo los residuos del corpus ni cierra G-DATA-30/G-EXTRACT-30. COMPRENSIÓN-30 permanece bloqueada.

### Archivos

- `src/source-text-units.ts`
- `tests/source-text-units.test.mjs`
- Este registro técnico.
