# Adaptador de hallazgos: interacciones de personajes en conflictos

**Versión:** 0.2.0  
**Módulo:** `src/character-conflict-interaction-finding-adapter.ts`  
**API:** `adaptCharacterConflictInteractionReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Conecta el informe de `auditCharacterConflictInteractions` con la taxonomía editorial compartida. No extrae conflictos, personajes, participantes, interacciones ni relaciones. Consume exclusivamente anotaciones estructuradas ya producidas por la etapa narrativa upstream.

No vuelve a ejecutar el análisis fuente, no inventa evidencia y no modifica el manuscrito. Cada señal convertida se conserva como `candidate/unreviewed`; ninguna pasa automáticamente a `supported`.

## Correspondencias

| Señal de origen | Dominio/categoría | Severidad inicial |
|---|---|---|
| `conflict-participant-without-interaction-record` | plot / missing-information | info |
| `interaction-character-not-listed-as-participant` | continuity / character-continuity | moderate |
| `interaction-references-unknown-conflict-event` | plot / other | moderate |
| `interaction-chronology-after-conflict-resolution` | continuity / temporal-continuity | major |
| `conflict-event-has-no-character-interaction` | plot / other | info |
| `relationship-change-without-relationship-reference` | continuity / relationship-continuity | moderate |
| `interaction-without-explicit-effect` | plot / other | minor |

Las severidades son niveles iniciales de revisión, no confianza probabilística ni sentencia editorial.

## Procedencia y evidencia

Cada hallazgo conserva el conflicto, la línea temporal, los identificadores de eventos/interacciones y los personajes asociados. La fábrica `createEditorialFinding` verifica que toda evidencia pertenezca al proyecto, documento y revisión del snapshot, y que sus offsets UTF-16 y extractos coincidan exactamente.

Se omiten señales desconocidas o malformadas. La colección de señales se limita a 10.000; cada señal convertida admite de 1 a 100 evidencias y listas acotadas de identificadores.

## Criterios de interpretación

- Un participante sin intervención individual registrada no es necesariamente pasivo: puede actuar indirectamente, en grupo o fuera de la focalización examinada.
- Un evento sin interacción asociada puede ser colectivo, ambiental o carecer de detalle en las anotaciones.
- Una interacción posterior a una resolución puede indicar falsa resolución, nuevo ciclo del conflicto o anotación temporal imprecisa.
- Un cambio de relación sin ID es una carencia de procedencia, no prueba de que la relación sea incoherente.
- La ausencia de efecto explícito requiere completar/revisar la anotación, no atribuir un efecto por inferencia.

## Pruebas y estado

La suite `tests/character-conflict-interaction-finding-adapter.test.mjs` cubre las siete correspondencias, severidades/categorías, preservación de IDs/evidencia, entradas desconocidas y malformadas, límites, revisión de snapshot, exclusión de candidatos del análisis de coherencia global, determinismo e inmutabilidad.

La implementación y las pruebas están publicadas. El estado VALIDADA queda condicionado a typecheck, build y ejecución de la suite en CI sobre el mismo snapshot.


## Contrato fuente 0.2.0

La auditoría fuente garantiza unicidad global de `conflictEventId` e `interactionId`, incluidas las entradas ambiguas excluidas del análisis. El adaptador no reinterpreta ni repara colisiones de identidad.
