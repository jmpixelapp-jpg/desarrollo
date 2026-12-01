# Auditoría de relaciones entre personajes

**Versión:** 0.4.0  
**Estado:** consumidor de eventos relacionales explícitos; productor e integración upstream pendientes.

## Objetivo

Revisar la evolución de vínculos entre personajes sin volver a extraer relaciones ni atribuir estados emocionales por cuenta propia. La fuente narrativa debe proporcionar identidad estable del vínculo, perspectiva, contraparte, línea temporal, orden cronológico, tipo relacional, evento y evidencia.

## Contrato de entrada

- Tipos: family, friendship, romantic, alliance, rivalry, enmity, professional, acquaintance, other, unknown.
- Eventos: established, strengthened, weakened, betrayed, reconciled, severed, redefined, unknown.
- `observerCharacterId` expresa de quién es la perspectiva; `otherCharacterId` identifica a la contraparte.
- El orden cronológico lo aporta la fuente; no se deduce del orden textual.
- Solo se agrupan eventos con la misma identidad de relación, perspectiva, contraparte y línea temporal.

## Señales de revisión

- Cambio explícito de categoría relacional.
- Traición, reconciliación, ruptura o redefinición etiquetadas por la fuente.
- Evento o tipo de relación sin clasificar.
- Divergencia entre dos perspectivas recíprocas solo cuando comparten el mismo `relationshipId`, `timelineId` y `chronologyOrder`, y los personajes están explícitamente invertidos como observador/contraparte.

Cada señal conserva ambos pasajes para que el editor pueda revisar la transición. El módulo no califica el cambio como incoherente ni exige que una relación permanezca estable.

## Validación y límites

Valida IDs, evita autorrelaciones, comprueba enumeraciones, orden, snapshot, offsets UTF-16, extractos exactos, duplicados y máximo de 10.000 eventos. Excluye eventos ambiguos y devuelve resultados ordenados e inmutables.

Las perspectivas no se fusionan: que Ana considere a Bruno un amigo no demuestra que Bruno la considere amiga. Una traición puede estar preparada o ser deliberada; una ruptura puede ser abrupta a propósito. La ausencia de evidencia no prueba que la relación no exista ni que haya sido abandonada. No se infieren parentescos, romances, intenciones, causalidad ni reciprocidad. El manuscrito no se modifica.

## Integración pendiente

Carpeta 2 todavía no exporta el productor tipado de eventos de relación con perspectiva y cronología requeridos por este contrato. El módulo es un consumidor preparado, no una integración extremo a extremo ni una capability activada.


## Empates cronológicos — 2026-11-30

Los eventos con el mismo `chronologyOrder` no definen cuál ocurrió primero. La auditoría no usa la posición textual ni el ID para inventar ese orden. Además, si un grupo de cronología tiene más de un evento, se excluyen del cálculo las transiciones adyacentes que dependan de cualquiera de esos eventos, incluida la transición hacia el siguiente orden único. El contador `excludedUnorderedEventPairs` permite informar cuántos pares adyacentes se descartaron. Así se evita elegir arbitrariamente uno de varios eventos simultáneos como antecedente. Se añadió una prueba con dos eventos empatados entre un evento anterior y otro posterior.


## Identidad de eventos y orden ordinal — versión 0.3.0

Todos los eventos, incluidos los marcados como ambiguos, deben tener un `eventId` único en el lote. La ambigüedad excluye el evento de la progresión relacional, pero no exime la integridad del identificador de entrada. `chronologyOrder` debe ser un entero seguro no negativo; valores negativos, fraccionarios o no seguros se rechazan. Estas reglas evitan colisiones de identidad y mantienen el mismo contrato ordinal usado por las demás auditorías temporales.


## Integridad de evidencia Unicode — 2026-11-30

La validación de evidencia rechaza offsets que dividen pares sustitutos UTF-16. Los fragmentos relacionales deben delimitar caracteres completos, no mitades de unidades UTF-16. Se añadieron pruebas de regresión para verificar el rechazo antes de cualquier comparación cronológica o generación de transiciones. El contrato funcional y la versión del auditor permanecen sin cambios.


## Divergencia entre perspectivas recíprocas — versión 0.4.0

Se añade la señal `relationship-perspective-divergence`. Solo se genera si la fuente aporta dos eventos supported con el mismo ID estable de relación, línea temporal y orden cronológico, y los roles de observador/contraparte están invertidos. Si las categorías declaradas difieren, ambas evidencias se conservan para revisión editorial.

La divergencia no se interpreta como contradicción: dos personajes pueden valorar de manera distinta el mismo vínculo. No se emparejan registros por nombres, similitud textual, proximidad ni conjetura; tampoco se comparan IDs de relación diferentes o cronologías distintas. El adaptador editorial la presenta como candidato informativo y nunca como error confirmado.
