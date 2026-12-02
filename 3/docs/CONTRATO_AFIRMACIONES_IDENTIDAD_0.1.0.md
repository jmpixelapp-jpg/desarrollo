# Contrato de afirmaciones de identidad — COMPRENSIÓN-30

Versión: 0.1.0
Fecha: 2026-12-02

## Objetivo

Comparar afirmaciones explícitas ya extraídas y atribuidas por un componente upstream para señalar posibles contradicciones entre documentos. Este módulo no extrae afirmaciones, no resuelve identidades y no confirma contradicciones.

## Entrada

Cada afirmación contiene:

- `claimId`: identificador único de la afirmación.
- `entityId`: identidad upstream a la que el productor atribuye la afirmación.
- `attributeId`: identificador atómico y controlado del atributo (por ejemplo, `age`).
- `assertedValue`: valor explícito, no inferido por este módulo.
- `status`: `supported` o `ambiguous`.
- `evidence`: proyecto, documento, revisión, offsets UTF-16 y fragmento literal.

El llamador también entrega los snapshots completos para validar la evidencia exacta. Una evidencia de otro proyecto, documento, revisión, rango o fragmento se rechaza.

## Comparación

Solo se comparan afirmaciones con el mismo `entityId` y `attributeId`, procedentes de documentos distintos, y ambas marcadas `supported`.

- Valores iguales tras NFC, recorte de espacios exteriores y minúsculas: par igual.
- Valores diferentes: `conflict-candidate`, con estado `requires-human-review`.
- Cualquier afirmación ambigua: par excluido.
- Afirmaciones del mismo documento: no se comparan.

La comparación no convierte unidades, fechas, números, sinónimos ni paráfrasis. El productor debe garantizar que cada `attributeId` represente un atributo atómico y que sus valores estén en una representación comparable.

## Ejemplo conceptual

Documento A: «La ficha indica 30 años».
Documento B: «La ficha indica 31 años».

Si ambas afirmaciones están atribuidas al mismo `entityId`, al mismo `attributeId=age`, tienen estado `supported` y evidencia textual válida, el motor devuelve un candidato de conflicto. No decide si hubo error, cambio temporal, dos personas confundidas o dato incorrecto.

## Límites y salvaguardas

1. Un ID compartido es una atribución upstream, no prueba de identidad real.
2. Un conflicto candidato no equivale a contradicción confirmada.
3. No se infieren valores a partir de pronombres, nombres, proximidad ni conocimiento general.
4. La ausencia de una afirmación no equivale a una afirmación negativa.
5. Las afirmaciones ambiguas se conservan en el conteo de entrada, pero no se usan para generar candidatos.
6. No se infiere cronología por el orden de los documentos.
7. La evidencia exacta queda adjunta a cada lado del candidato para permitir auditoría humana.

## API

Exportación: `auditNarrativeIdentityClaims` desde `src/index.ts`.

Pruebas sintéticas: `tests/narrative-identity-claim-audit.test.mjs`.

Las pruebas verifican contratos, validación de evidencia, exclusión de ambigüedad y generación de candidatos. No constituyen evaluación lingüística humana ni validación de comprensión en ninguno de los 30 idiomas.


## Límite de carga computacional — actualización 2026-12-02

El comparador realiza una evaluación por pares dentro de cada grupo `(entityId, attributeId)`. Para evitar entradas que provoquen un coste cuadrático excesivo, calcula previamente los pares posibles entre documentos distintos y rechaza la solicitud si supera `MAX_IDENTITY_CLAIM_PAIRS = 250_000`. El cálculo excluye pares del mismo documento, pero incluye pares con afirmaciones ambiguas porque también requieren clasificación. La respuesta al exceso es `RangeError`; el llamador debe dividir el trabajo en lotes que conserven el contexto de comparación necesario. Este límite es una protección de ejecución, no un límite de cobertura lingüística ni una medida de comprensión.

La prueba correspondiente usa 708 afirmaciones sintéticas distribuidas en 708 documentos para superar el presupuesto sin depender de datos externos.


## Cobertura técnica de los 30 códigos de idioma — actualización 2026-12-02

Se añadió `tests/narrative-identity-claim-audit.multilingual.test.mjs`: recorre los 30 códigos de idioma admitidos por el motor y usa marcadores sintéticos originales en escrituras representativas para comprobar que el auditor conserva los fragmentos de evidencia exactos y genera el mismo tipo de candidato sin alterar los offsets. La prueba no evalúa gramática, léxico, correferencia ni interpretación semántica; tampoco constituye revisión humana. Por tanto, no modifica el estado de comprensión lingüística validada, que continúa en 0/30.
