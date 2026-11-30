# Auditoría de acciones, motivaciones y consecuencias

**Versión:** 0.2.0  
**Estado:** consumidor de relaciones explícitas implementado; productor narrativo e integración upstream pendientes.

## Propósito

Organizar acciones atribuidas a personajes y revisar las relaciones que la fuente narrativa ya ha establecido entre esas acciones, sus motivaciones y sus consecuencias. No vuelve a extraer acciones, personajes ni causalidad.

## Contrato

Cada referencia incluye `characterId`, `actionId`, evidencia exacta y estado supported/ambiguous. Puede enlazar `motivationId` con una relación supports, advances, conflicts, abandons, unrelated o unknown. Puede enlazar `consequenceId` con una etiqueta causes, contributes-to, enables, prevents o unknown.

Los identificadores y las etiquetas son responsabilidad de la fuente. Una consecuencia enlazada exige una etiqueta de relación explícita.

## Señales de revisión

- `action-conflicts-with-motivation`: la fuente ya etiquetó la acción como conflictiva respecto a una motivación.
- `action-abandons-motivation`: la fuente etiquetó abandono.
- `motivation-link-unclassified`: hay una motivación enlazada pero la relación no está clasificada.
- `consequence-link-unclassified`: hay consecuencia enlazada sin relación causal clasificada.

Las señales conservan evidencia literal y no son diagnósticos de error. Una acción aparentemente contradictoria puede ser sacrificio, coacción, engaño, cambio de prioridades o evolución deliberada. Las etiquetas causales no prueban causalidad.

## Validación

Valida IDs, enumeraciones, snapshot, offsets UTF-16, extractos exactos, duplicados y límite de 10.000 referencias. Excluye referencias ambiguas y devuelve resultados deterministas e inmutables.

## Integración pendiente

La API pública actual de Carpeta 2 no expone un contrato tipado de acciones enlazadas a motivaciones y consecuencias. Este módulo define un consumidor futuro, no una integración de extremo a extremo ni una capability anunciada.


## Unicidad de identidad — versión 0.2.0

La combinación `characterId/actionId` debe ser única en todo el lote, incluidas las referencias marcadas como ambiguas. La ambigüedad excluye la referencia de la cola de revisión, pero no permite que una segunda entrada reutilice la misma identidad de acción. La regla protege la trazabilidad del contrato y evita que el estado ambiguo oculte colisiones.
