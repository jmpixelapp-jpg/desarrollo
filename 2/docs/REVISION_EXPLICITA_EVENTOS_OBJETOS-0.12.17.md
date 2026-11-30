# Revisión explícita de eventos de objetos — 0.12.17

**Área:** 2 — Inteligencia narrativa  
**Operación pública:** narrative-object-event-review  
**Paquete:** 0.12.17 · **Contrato común:** 1.0.0  
**Estado:** implementación añadida; CI del commit exacto pendiente.

## Problema

El descubridor discoverNarrativeObjectEventMentions ya produce candidatos a partir de catálogos y un léxico de acciones configurados. La función reviewNarrativeObjectEventMentions ya aplica decisiones explícitas, valida evidencia y crea un lote. La brecha era que el proveedor público no conectaba ambas fases: una aplicación debía llamar directamente al revisor y asegurar por su cuenta que el descubrimiento correspondía al mismo snapshot, revisión y catálogos.

## Contrato de la operación

La solicitud usa OperationRequest con un único documento y estas opciones:

| Campo | Requisito | Uso |
|---|---|---|
| objectCatalog | Obligatorio | Identidades de objetos y alias explícitos del proyecto |
| objectActionLexicon | Obligatorio | Frases de acción y clase de evento configuradas |
| objectEventContextMarkers | Opcional | Marcadores locales de negación, modalidad, condición o reporte |
| objectEventReviewDecisions | Obligatorio; puede ser [] | Decisiones confirmed o rejected vinculadas a candidateId actuales |
| budgets.maxItems | Opcional | Límite superior de candidatos; mantiene el máximo publicado de 5.000 |

La secuencia habitual es:

1. Invocar narrative-object-event-mentions con el snapshot y los catálogos para recibir candidateId.
2. Solicitar confirmación/rechazo de candidatos a la persona responsable de revisar el manuscrito.
3. Invocar narrative-object-event-review con la misma instantánea, revisión, catálogos, léxico y decisiones.
4. El proveedor vuelve a ejecutar el descubridor y aplica las decisiones solo a los candidatos generados de nuevo.

El proveedor no recibe un objeto discovery aportado por el caller. Las decisiones obsoletas, alteradas o que no correspondan al snapshot/catálogos actuales no se enlazan a un candidato actual y se rechazan.

## Salida

El envelope contiene:

- payload.objectEventMentionDiscovery: candidatos actuales, evidencia literal, estado complete|partial, advertencias y omisiones.
- payload.objectEventReview: lote validado batch, recuentos de confirmados/rechazados/pendientes, IDs pendientes/rechazados y metadatos heredados del descubrimiento (discoveryStatus, discoveryWarnings, discoveryOmissions).

La lista de decisiones vacía es válida: crea un lote vacío y conserva todas las propuestas visibles como pendientes. No equivale a rechazo ni a aprobación.

## Puerta de promoción

Solo una decisión explícita confirmed sobre una propuesta con estado review-required puede generar un evento supported. La confirmación exige timelineId y chronologyOrder no negativo. Para eventos transferred o moved siguen siendo obligatorios los dos extremos correspondientes. La validez de la evidencia se vuelve a comprobar contra el snapshot.

Las propuestas ambiguas no pueden promocionarse. Esto incluye marcadores contextuales configurados (por ejemplo, negación); la operación no intenta resolver el alcance de negación ni convierte una heurística local en un análisis sintáctico.

Si la extracción alcanza maxItems, el resultado conserva partial, advertencias y omisiones; confirmar uno de los candidatos visibles no convierte el lote en exhaustivo ni borra la existencia de candidatos no procesados.

## Límites y decisiones

- La detección continúa siendo coocurrencia léxica de objeto y acción dentro de una oración; no prueba por sí sola la relación semántica.
- No se infieren cronología, agente, poseedor, ubicación, causalidad, canon ni intención.
- Los catálogos y el léxico son entradas explícitas; el proveedor no inventa entidades ni clases de acción.
- Los IDs de candidatos dependen del proyecto/documento/revisión, entidad, offsets y tipo de acción. Si cambia la fuente o la configuración, se debe volver a descubrir y revisar.
- Es una ruta pública directa del proveedor, no una etapa registrada en el DAG; el registro 0.3.0 queda sin cambios hasta definir artefactos y dependencias.
- No se afirma cobertura multilingüe integral, precisión/recobrado medidos ni rendimiento sobre libros reales.

## Pruebas de aceptación añadidas

- La revisión pública reconstruye candidatos y produce un evento soportado solo con decisión explícita y cronología.
- Lista vacía conserva los candidatos como pendientes.
- La revisión preserva estado/advertencias/omisiones cuando el descubrimiento queda truncado.
- Una propuesta ambigua por negación no se confirma.
- Se rechazan decisiones ausentes, campos no permitidos, cronología inválida e IDs desconocidos.
- El mapa runtime identifica la nueva operación como provider-only y el adaptador acepta su nombre de operación.

**Validación confirmada para el código del commit 9c19457cd72d641737185aff89c3737ce9aee644:** typecheck/build aprobados; Área 2 539/539, Área 3 956/956 y E2E 2→3 15/15 en [#46493323249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323249); Área 1 586/586, Área 2 539/539, Área 3 956/956 y E2E global 21/21 en [#46493323529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323529). Ambos runs success. No se ejecutó npm localmente.
