# Índice de intervalos para contexto pronominal de acontecimientos

## Problema

`connectNarrativePronounsToEvents` validaba los acontecimientos y, para cada referencia pronominal, filtraba otra vez la colección completa de eventos. En documentos con R referencias y E eventos, la búsqueda de contexto podía acercarse a O(R × E). También buscaba linealmente la oración de cada evento.

## Implementación

- Construye un mapa `sentenceIndex → oración` durante la validación; la comprobación de pertenencia pasa a coste esperado O(1).
- Ordena una copia de los intervalos de evento por inicio ascendente, fin descendente y posición original estable.
- Calcula el máximo fin acumulado y usa búsqueda binaria para localizar el último intervalo cuyo inicio no supera el inicio del pronombre.
- Retrocede solo mientras el máximo fin acumulado todavía pueda contener el final del pronombre; conserva todos los eventos contenedores y restaura su orden original.
- Indexa por evento los IDs de entidades enlazadas y los IDs ambiguos, evitando reconstruir listas de enlaces para cada referencia.
- Mantiene validación de snapshot exacto, offsets UTF-16, evidencia exacta, cardinalidad de candidatos y estado no confirmado.

## Complejidad

La preparación del índice cuesta O(E log E); cada consulta cuesta O(log E + K) para K intervalos contenedores visitados/devueltos, además del cruce con los IDs de entidad asociados a esos eventos. La memoria adicional es O(E + L), donde L es el número de enlaces evento-entidad.

El índice de intervalos no garantiza O(log E) en todos los casos: intervalos muy anidados pueden requerir visitar muchos candidatos contenedores, lo que es necesario para conservarlos todos sin descartar ambigüedad.

## Semántica preservada

- La co-localización en la evidencia de un acontecimiento/oración es contexto, no correferencia.
- No se selecciona automáticamente un antecedente, hablante o personaje.
- No se infieren agente, paciente, experimentante ni otros roles semánticos.
- Los enlaces ambiguos solo contaminan el contexto cuando pertenecen a una identidad candidata coincidente.
- Los candidatos no coincidentes se conservan y la resolución permanece `not-confirmed`.

## Regresión

`tests/narrative-pronoun-event-context.test.mjs` incluye un documento sintético de 1.200 oraciones independientes, cada una con un personaje, pronombre y evento. Verifica que cada referencia conserva exactamente su evento local y no cruza contexto entre oraciones.

## Alcance y límites

La prueba sintética valida integridad de offsets, aislamiento entre oraciones y comportamiento a escala de esta capa. No mide precisión lingüística humana ni demuestra resolución de correferencia en los 30 idiomas. La mejora acelera el contexto explícitamente anotado; no convierte candidatos léxicos en comprensión semántica confirmada.
