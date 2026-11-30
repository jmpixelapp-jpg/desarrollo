# Auditoría de relaciones entre personajes

**Versión:** 0.1.0  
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

Cada señal conserva ambos pasajes para que el editor pueda revisar la transición. El módulo no califica el cambio como incoherente ni exige que una relación permanezca estable.

## Validación y límites

Valida IDs, evita autorrelaciones, comprueba enumeraciones, orden, snapshot, offsets UTF-16, extractos exactos, duplicados y máximo de 10.000 eventos. Excluye eventos ambiguos y devuelve resultados ordenados e inmutables.

Las perspectivas no se fusionan: que Ana considere a Bruno un amigo no demuestra que Bruno la considere amiga. Una traición puede estar preparada o ser deliberada; una ruptura puede ser abrupta a propósito. La ausencia de evidencia no prueba que la relación no exista ni que haya sido abandonada. No se infieren parentescos, romances, intenciones, causalidad ni reciprocidad. El manuscrito no se modifica.

## Integración pendiente

Carpeta 2 todavía no exporta el productor tipado de eventos de relación con perspectiva y cronología requeridos por este contrato. El módulo es un consumidor preparado, no una integración extremo a extremo ni una capability activada.
