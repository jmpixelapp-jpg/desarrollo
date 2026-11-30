# Adaptador de hallazgos de relaciones entre personajes

**Módulo:** `character-relationship-finding-adapter.ts`  
**Versión:** 0.1.0  
**Estado:** implementado; integración con productores upstream pendiente.

## Responsabilidad

Convierte las transiciones de `auditCharacterRelationshipProgression` al contrato editorial común `EngineFinding<EditorialFindingValue>`. No vuelve a extraer personajes ni relaciones y no modifica el manuscrito.

## Señales convertidas

- `relationship-kind-changed`: cambia la clase de relación anotada.
- `relationship-betrayal`: traición etiquetada por la fuente.
- `relationship-reconciliation`: reconciliación etiquetada por la fuente.
- `relationship-severed`: ruptura explícita.
- `relationship-redefined`: redefinición explícita.
- `relationship-unclassified`: evento o clase sin clasificar.

## Evidencia y seguridad editorial

Cada hallazgo conserva las evidencias anterior y actual, los IDs de relación, personajes y acontecimientos. `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y extractos exactos.

Todas las conversiones quedan en `candidate/unreviewed`. Ninguna transición se declara error ni se infiere reciprocidad entre perspectivas. La preparación, motivación y pertinencia narrativa requieren revisión humana.

## Límites

- No conecta todavía el productor de anotaciones upstream.
- No prueba que una traición, reconciliación o ruptura carezca de preparación.
- No fusiona perspectivas ni líneas temporales.
- No modifica el texto ni promueve hallazgos automáticamente.

## Pruebas

Diez pruebas cubren mapeos, evidencia doble, procedencia, revisión humana, entradas inválidas, determinismo e inmutabilidad. La ejecución real debe registrarse por separado; la existencia de pruebas no equivale a su aprobación.
