# Reubicación de responsabilidades — Carpeta 2 → Carpeta 3

**Objetivo:** alinear la propiedad lógica con la arquitectura vigente sin romper el runtime actual.

## Se queda en Carpeta 2 (DATA-30)
- source-acquisition-batch
- source-corpus-jsonl-ingestion
- source-lexicon-jsonl-ingestion
- source-orthography-unicode-jsonl-ingestion
- source-text-units
- source-surface-observations
- source-structure-observations
- source-numeric-observations
- source-punctuation-observations
- source-quote-observations
- source-lexicon-draft-registry
- auditorías de integridad, procedencia, derechos, privacidad, duplicados y cobertura de adquisición.

## Su responsabilidad lógica corresponde a Carpeta 3 (COMPRENSIÓN-30)
- entity-mentions y descriptive-mentions
- pronoun-antecedents, implicit-subject-candidates, shared-subject-candidates y relative-clause-candidates
- narrative-object-event-mentions y narrative-object-events
- narrative-action-relation-candidates, narrative-action-relation-graph y sus revisiones/historiales
- literary-narrative-provider y handlers de extracción/comprensión narrativa
- adaptadores y contratos que exponen extracción de entidades, participantes y relaciones para análisis literario.

## Estado físico y plan seguro

Estos módulos siguen físicamente en 2/src en el momento de esta reorganización. No se movieron todavía porque forman parte de exports, tests, handlers, contratos y consumidores existentes. Moverlos sin un grafo completo de imports podría romper el build y la integración.

La migración se hará por lotes:
1. inventariar exports/imports y consumidores;
2. definir el contrato de entrada desde DATA-30 y el contrato de salida de COMPRENSIÓN-30;
3. trasladar un módulo y sus pruebas en un commit atómico;
4. actualizar imports, exports, package scripts y workflows;
5. ejecutar build, typecheck, tests de Carpeta 2/3 y CI cruzada;
6. borrar el duplicado antiguo solo después de comprobar que ningún consumidor lo usa;
7. actualizar este registro con commit y pruebas.

Hasta entonces, esos módulos son **código heredado de extracción narrativa pendiente de migración**, no una ampliación de la responsabilidad de Carpeta 2. No copiar ni duplicar código en Carpeta 3 como atajo.
