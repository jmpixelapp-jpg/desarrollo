# Auditoría de perspectivas y revelaciones narrativas

**Versión:** 0.1.0  
**Estado:** consumidor de eventos de perspectiva explícitos; productor upstream e integración de extremo a extremo pendientes.

## Objetivo y límites de responsabilidad

Representar por separado lo que el texto declara oculto, insinuado, revelado o referido para cada perspectiva:

- lector;
- narrador;
- personaje individual.

El módulo complementa, no duplica, `character-knowledge-audit.ts` (progresión epistémica de cada personaje) ni `character-dialogue-audit.ts` (intercambios, destinatarios y enlaces pregunta-respuesta). Aquí se compara la exposición de información por perspectiva, incluida la del lector y la del narrador.

No extrae secretos del manuscrito, no resuelve identidades ni decide intención literaria. Consume anotaciones normalizadas que deberá producir una capa narrativa upstream.

## Contrato de entrada

Cada evento contiene:

- `eventId`: identificador único global del evento.
- `perspectiveId` y `perspectiveKind`: identidad y clase (`reader`, `narrator`, `character`).
- `informationId`: identidad estable del secreto o unidad informativa.
- `timelineId`: línea temporal narrativa.
- `chronologyOrder`: entero seguro no negativo aportado por la fuente, no deducido de la posición textual.
- `status`: `supported` o `ambiguous`.
- `eventKind`: `concealed`, `hinted`, `revealed` o `referenced`.
- `evidence`: extracto y offsets exactos de la revisión del documento.

La misma perspectiva no puede cambiar de clase dentro de un lote. Se validan IDs duplicados incluso si uno de los eventos está marcado como ambiguo, la evidencia exacta, los offsets UTF-16 y el límite de 10.000 eventos.

## Semántica de eventos

| Evento | Efecto |
|---|---|
| `concealed` | Declara explícitamente que la información permanece oculta para esa perspectiva. |
| `hinted` | Registra una pista; no equivale a revelar ni levanta la ocultación. |
| `revealed` | Declara que la información se revela a esa perspectiva. |
| `referenced` | Declara una referencia a la información desde esa perspectiva. |

Se genera `referenced-while-explicitly-concealed` solo si una referencia ocurre en un orden estrictamente posterior a una ocultación explícita y no comparte su orden con una revelación. Se conservan las evidencias de la referencia y de la ocultación que establece el estado.

## Cronología y empates

- Los eventos se agrupan por perspectiva, información y línea temporal.
- Un evento `hinted` no altera el estado de ocultación.
- Una revelación en el mismo orden que una referencia vuelve indeterminada su precedencia; no se genera señal para ese empate.
- Ocultación y revelación en el mismo orden dejan el estado posterior indeterminado; no se presupone cuál prevalece.
- Una referencia empatada con la primera ocultación tampoco prueba que ocurra después de ella.
- Las primeras revelaciones se informan por perspectiva. Si varias revelaciones comparten el orden cronológico inicial, se conservan todas; no se inventa un orden entre ellas.

## Qué no debe considerarse error

- Que el lector conozca algo antes que un personaje es una posible ironía dramática.
- Que un personaje conozca algo antes que el lector puede ser suspense o misterio.
- Que el narrador oculte información puede ser una decisión de focalización o una voz no fiable.
- Una pista no equivale a una revelación.
- La ausencia de un evento no demuestra desconocimiento ni ocultación.
- Una referencia durante una ocultación puede ser alusión, doble sentido, ironía o anotación imprecisa. El adaptador produce un hallazgo `candidate/unreviewed` de severidad informativa, nunca un error confirmado.

## Salida y adaptación editorial

`auditNarrativePerspectives` devuelve eventos indexados, perspectivas, identidades informativas, exclusiones por ambigüedad/empate, hallazgos y primeras revelaciones.

`adaptNarrativePerspectiveReportToEditorialFindings` convierte solo señales con ambas evidencias válidas en candidatos editoriales. No promueve candidatos a observaciones de coherencia global.

## Integración pendiente

Carpeta 2 debe producir un contrato tipado con perspectivas (lector, narrador y personajes), identidades de información, actos de ocultación/insinuación/revelación/referencia, línea temporal, orden y evidencia. Hasta entonces, esta auditoría es un consumidor preparado, no una capacidad de extracción automática ni una integración extremo a extremo.

La integración futura debe preservar la separación entre:

1. quién conoce la información como personaje;
2. qué se revela al lector;
3. qué sabe, oculta o declara el narrador;
4. qué se insinúa sin revelar;
5. cuándo ocurre cada evento en cada línea temporal.


## Validación CI del snapshot `27ab0efa872eb61b9d4ce43db9c9569b69ee7c7e`

- Área 3 #46496057523: **success**; TypeScript `--noEmit`, compilación y **979/979 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46496057292: **success**.
- Integración global 1→2→3 #46496057095: **success**.
- La contabilización de eventos cronológicos empatados se valida sin contar dos veces el mismo evento.


## Validación CI final del snapshot `c8e52f1532c737f5c6ff7cba795c1854295166cc`

- Área 3 #46496494964: **success**; typecheck, build y **980/980 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46496494760: **success**.
- Integración global 1→2→3 #46496494807: **success**.
- Se añadieron pruebas para que las transiciones empatadas se contabilicen una sola vez y para no inferir orden en empates entre referencia, ocultación y revelación.


## Inventario de integración upstream revisado

La inspección de los contratos actuales de Área 2 confirma que todavía no existe el productor de perspectivas requerido:

- `dialogue-participant-assignments-adapter.ts` (contrato 1.0.0, adaptador 0.2.2) entrega asignaciones de hablante/destinatario, procedencia de participante, estado candidato y referencias pronominales no resueltas. No entrega perspectiva del lector, focalización del narrador, identidad de información secreta, cronología de revelación ni eventos de ocultación/insinuación/revelación.
- `literary-narrative-provider.ts` expone actualmente recurrencia de entidades y afirmaciones, menciones/revisión de eventos de objetos y relaciones de acción. Su envelope genérico no contiene todavía un productor de eventos epistémicos o de perspectiva.
- No es seguro transformar automáticamente `narrator-reported` en perspectiva del narrador: esa etiqueta describe la procedencia de una asignación conversacional, no el alcance de lo que el narrador sabe u oculta.

Por tanto, la conexión futura requiere un productor explícito de Área 2 o una capa de anotación narrativa con su contrato propio. Este módulo de Área 3 no modifica ni sustituye esos productores y no infiere campos faltantes.


## Puente de evidencias desde descubridores narrativos upstream — 0.1.0

Se añadió `narrative-perspective-source-adapter.ts` como frontera serializable para candidatos de dos productores existentes de Área 2:

- `narrative-information-exposure-discovery.ts`: propone pasajes donde una proposición se presenta explícitamente en la voz narrativa, pero declara `readerKnowledge: not-established` y `focalization: unresolved`.
- `narrative-information-concealment-discovery.ts`: propone afirmaciones textuales de ocultación/engaño; mantiene sin demostrar que el engaño o la intención sean verdaderos.

El adaptador no importa ni ejecuta esos módulos. Recibe un DTO de candidato con productor, identidad de proyecto/documento/revisión y evidencia del pasaje; luego acepta anotaciones explícitas que añaden perspectiva, identidad de información, línea temporal, orden cronológico, tipo de evento y evidencia contenida en el pasaje fuente.

### Contrato y validaciones

- Solo acepta productores `information-exposure` y `information-concealment`.
- Valida identidad del proyecto, documento y revisión; offsets y extracto exactos del snapshot.
- Rechaza IDs de candidato duplicados y eventos duplicados.
- Excluye anotaciones vinculadas a candidatos ambiguos o inexistentes.
- La evidencia de cada anotación debe quedar dentro del rango del candidato que la respalda.
- Conserva el estado `supported/ambiguous` para que la auditoría final excluya la anotación ambigua sin borrar su procedencia.
- No calcula `chronologyOrder` a partir de offsets; exige que el productor de anotaciones lo aporte explícitamente.

### Secuencia de uso

1. Área 2 produce candidatos de exposición u ocultación con evidencia.
2. Una capa de revisión/anotación los vincula con perspectiva, unidad informativa, línea temporal y cronología diegética explícitas.
3. `adaptNarrativePerspectiveSources` valida la relación de procedencia y emite eventos normalizados.
4. `auditNarrativePerspectives` evalúa ocultación, pistas, referencias y revelaciones.
5. El adaptador editorial transforma solo señales justificadas en candidatos `candidate/unreviewed`.

Este puente resuelve el contrato de transporte/procedencia, no la extracción completa ni la anotación automática de perspectivas. Los productores upstream siguen siendo propiedad de Área 2; no se modificaron.


### Proyección de las formas públicas de Área 2

El puente ahora incluye dos funciones de normalización, sin importar módulos externos:

- `adaptInformationExposureCandidate` recibe la forma pública de un candidato de exposición (`id`, proyecto, documento, revisión, `reviewStatus: candidate` y evidencia) y lo proyecta como productor `information-exposure`.
- `adaptInformationConcealmentCandidate` realiza la misma proyección para `information-concealment`.

Se conservan únicamente identidad y evidencia necesarias para la procedencia. No se trasladan como conclusiones `readerKnowledge: not-established`, `focalization: unresolved`, `deceptionEstablished: false` ni `intentEstablished: false`; esos campos upstream son límites explícitos y no deben invertirse en inferencias automáticas. El paso de anotación explícita sigue siendo obligatorio.

Las pruebas incluyen ahora DTOs con los campos observables de ambos productores y comprueban que no se fabrican conclusiones epistémicas.


## Validación CI del puente upstream — snapshot `a3dd9ddf3057d4ee3750851dac5cba578c29636f`

- Área 3 #46498243267: **success**; typecheck, build y **992/992 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46498243311: **success**; 546/546 pruebas de Área 2, 992/992 de Área 3 y 15/15 pruebas de integración.
- Integración global 1→2→3 #46498243324: **success**; Área 1 611/611, Área 2 546/546, Área 3 992/992 y E2E 21/21.


## Ejecución explícita mediante el executor — 2026-11-30

La auditoría se puede invocar como operación narrative-perspective-audit mediante createSnapshotLiteraryHandlerRegistry(). El handler recibe el snapshot resuelto por el anfitrión y las anotaciones explícitas request.options.events; no llama a productores ni extrae perspectivas del texto.

- Los eventos se validan contra proyecto, documento, revisión y extracto exacto con offsets UTF-16.
- Las anotaciones ambiguas y los órdenes empatados producen estado partial, con omisiones y advertencias diferenciadas.
- Las señales siguen siendo candidatas de revisión; no se modifica el manuscrito ni se confirma conocimiento o intención.
- Se añadieron cuatro pruebas de ejecución: evidencia relacionada, parcialidad por ambigüedad, cronología empatada y rechazo de anotaciones ausentes/evidencia obsoleta.
- La conexión con un productor upstream tipado sigue pendiente; no se simula una extracción de Carpeta 2.
