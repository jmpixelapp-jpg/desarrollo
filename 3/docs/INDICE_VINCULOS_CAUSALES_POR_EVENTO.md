# Índice de vínculos causales por acontecimiento

## Problema

El puente `bridgeNarrativeEventsAndConsequences` integraba el grafo de acontecimientos y los vínculos causales, pero filtraba la lista completa de aristas dos veces por cada evento para obtener las relaciones salientes y entrantes. Con E acontecimientos y C vínculos, esa fase podía costar O(E × C).

## Implementación

Después de validar los IDs, extremos y evidencia exacta de cada vínculo, el puente construye dos índices:

- `causeEventId → aristas salientes`
- `effectEventId → aristas entrantes`

Cada arista se inserta una vez en cada índice. La construcción final de cada nodo consulta ambos mapas. Los impactos de personajes ya se agrupan por evento y se mantienen en ese índice. El desempate de impactos y cadenas usa comparación ordinal estable, no reglas dependientes del locale.

## Complejidad

La indexación causal cuesta O(C); la construcción de nodos y consulta de listas cuesta O(E + C) en total, sin contar ordenaciones locales de impactos por acontecimiento. La memoria adicional es O(C). La validación previa de extremos y evidencia se conserva.

## Semántica preservada

- Solo vínculos explícitos y auditados se integran.
- `correlates-with` se contabiliza aparte; nunca se convierte en causa.
- Relaciones ambiguas permanecen ambiguas.
- Orden temporal y coaparición no generan causalidad.
- Los participantes conservan procedencia y roles no evaluados.
- El puente no interpreta el texto ni confirma la atribución de entidades upstream.

## Regresión

La prueba `narrative-event-consequence-bridge.test.mjs` crea un grafo sintético de 1.200 acontecimientos y 1.199 vínculos causales dirigidos. Comprueba que cada nodo conserva sus aristas entrantes y salientes correctas, incluidos extremos y nodo intermedio.

## Límite de evaluación

Esta prueba verifica integridad estructural y escalabilidad del puente. No mide la precisión humana de extracción causal ni demuestra comprensión narrativa global. La causalidad sigue dependiendo de anotaciones explícitas verificadas y revisión humana.
