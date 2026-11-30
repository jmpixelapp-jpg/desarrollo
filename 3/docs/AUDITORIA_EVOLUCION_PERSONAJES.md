# Auditoría de desarrollo y evolución de personajes

**Versión:** 0.2.0  
**Estado:** consumidor de eventos de desarrollo explícitos; productor e integración upstream pendientes.

## Objetivo

Revisar cómo evolucionan rasgos de personalidad, valores, principios, comportamientos, miedos, conflictos internos, patrones emocionales y creencias. No vuelve a extraer acontecimientos ni diagnostica la psicología de los personajes.

## Contrato de entrada

Cada evento requiere identidad estable de personaje y aspecto, categoría, línea temporal, orden cronológico aportado por la fuente, estado de evidencia, tipo de cambio y evidencia exacta del snapshot.

Categorías: personality-trait, value, principle, behavior, fear, internal-conflict, emotional-pattern, belief, other, unknown.

Eventos: introduced, reinforced, challenged, changed, reversed, abandoned, embraced, resolved, unknown.

La misma identidad de aspecto se sigue solo dentro del mismo personaje y timeline. El orden de historia procede de chronologyOrder, no de la posición textual.

## Señales de revisión

Se señalan cambios, reversiones, abandono o adopción de un aspecto, desafíos, resoluciones, cambios de categoría y clasificaciones desconocidas. Cada transición conserva el evento y la evidencia anterior y actual.

El módulo no deduce cambios a partir de acciones aisladas, no infiere estados internos y no equipara automáticamente una contradicción con un fallo. Un personaje puede mentir, cambiar de opinión, actuar contra sus principios, madurar o recaer de forma deliberada.

## Validación y límites

Valida identificadores, enumeraciones, cronología, snapshot, offsets UTF-16, extractos exactos, duplicados y un máximo de 10.000 eventos. Excluye eventos ambiguos, ordena resultados de forma determinista y congela la salida. No modifica el manuscrito.

Las etiquetas de miedo, emoción y conflicto son descriptores narrativos, no diagnósticos clínicos. La ausencia de menciones no demuestra que un rasgo haya desaparecido ni que el arco esté incompleto. Los cambios no son errores confirmados.

## Integración pendiente

Carpeta 2 aún debe exportar un productor tipado que entregue aspectos de personaje estables, fases y cronología con evidencia. Este módulo solo consume ese contrato y no activa una nueva capability del adaptador.


## Integridad de identidad y cronología — versión 0.2.0

Todos los eventos, incluidos los ambiguos, deben tener un `eventId` único en el lote. La ambigüedad excluye el evento de la progresión, pero no exime la integridad del identificador. `chronologyOrder` debe ser un entero seguro no negativo.

Los eventos empatados en `chronologyOrder` no establecen una secuencia entre sí. La auditoría excluye las transiciones adyacentes que dependan de cualquiera de los eventos del grupo empatado, incluso la transición hacia el siguiente orden único, y contabiliza esos pares en `excludedUnorderedEventPairs`. No usa la posición textual ni el ID para inventar precedencia.


## Integridad de evidencia Unicode — 2026-11-30

La validación de evidencia también rechaza offsets que dividen pares sustitutos UTF-16. Una coincidencia literal de `slice()` no basta si el rango contiene solo media unidad de un carácter suplementario. Se añadieron pruebas de regresión para verificar el rechazo antes de cualquier comparación cronológica o generación de transiciones. El contrato funcional y la versión del auditor permanecen sin cambios.
