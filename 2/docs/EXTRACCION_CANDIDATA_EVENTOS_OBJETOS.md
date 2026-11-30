# Detección candidata de menciones de eventos de objetos

**Versión:** 0.1.0  
**Módulo:** `src/narrative-object-event-mentions.ts`  
**Operación del proveedor:** `narrative-object-event-mentions`  
**Estado:** descubrimiento léxico de candidatos revisables; extracción semántica confirmada pendiente.

## Entrada

La operación recibe `options.objectCatalog` (objetos ya identificados para el proyecto) y `options.objectActionLexicon` (frases de acción explícitas y su tipo). El catálogo no se deriva del texto. La identidad de objeto debe proceder de la base de conocimiento ya resuelta; el léxico es configuración explícita del productor.

## Método

Se buscan coincidencias literales de una forma nominal catalogada y una frase de acción dentro de la misma oración. Se conserva la evidencia exacta que cubre ambas coincidencias y los offsets UTF-16 originales. El orden devuelto es `textOrder`, es decir, posición textual, no cronología narrativa.

Si la oración contiene más de un objeto distinto o más de una coincidencia de acción, la propuesta se marca `ambiguous`. En el caso simple se marca `review-required`, nunca `supported`.

## Límites deliberados

La coocurrencia no prueba que el verbo tenga ese objeto como argumento. El detector no resuelve sintaxis, agente, negación, modalidad, ironía, metáfora, cita, memoria, voz pasiva, elipsis ni correferencia. Tampoco infiere poseedores, ubicaciones, transferencia, pérdida, destrucción o causalidad. Por eso no convierte estas propuestas directamente en `NarrativeObjectEventCandidate` y no las envía al auditor de continuidad como hechos.

## Siguiente integración

Un revisor o un analizador sintáctico con evidencia deberá confirmar relación acción-objeto, cronología narrativa y, cuando aplique, poseedor/ubicación de origen y destino. Solo entonces se podrá construir el DTO validado de `narrative-object-events.ts` y alimentar el consumidor de Carpeta 3. La operación del proveedor publica el descubrimiento como `payload.objectEventMentionDiscovery`.

## Validación CI

El descubrimiento y su operación del proveedor superaron el build, las pruebas de Carpeta 2, las pruebas de Carpeta 3 y la integración real 2→3 en el commit `8d2b75387742f81dd8e1a088636f140d271c81e6`. La integración valida el puente y no transforma las propuestas léxicas en eventos confirmados.

## Confirmación explícita y promoción al contrato de eventos

Se añadió `reviewNarrativeObjectEventMentions`. Recibe decisiones explícitas por `candidateId`; solo las decisiones `confirmed` generan eventos `supported` en un lote validado. La confirmación exige `timelineId` y `chronologyOrder`; para `transferred` el validador exige poseedor origen/destino, y para `moved` exige ubicación origen/destino. Las decisiones `rejected` quedan registradas en el resultado y las no revisadas permanecen pendientes.

Esta función no decide por sí misma qué candidato es correcto: requiere una decisión externa explícita. Tampoco infiere cronología ni roles ausentes. El lote resultante puede alimentar el adaptador consumidor de Carpeta 3.
## Salvaguarda de promoción — 2026-11-30

La revisión vuelve a validar la evidencia de cada candidato contra el snapshot exacto, incluso si la decisión recibida es rechazarlo. Se rechazan IDs de candidato duplicados y datos de candidato inválidos. Un candidato marcado `ambiguous` no puede convertirse en evento `supported`: primero debe resolverse la ambigüedad en una etapa de desambiguación; la confirmación explícita no sustituye esa resolución. Esto evita promover arbitrariamente el primer tipo de acción encontrado cuando una oración contiene varias acciones.
## Conservación del estado parcial de descubrimiento

El resultado de revisión conserva `discoveryStatus`, `discoveryWarnings` y `discoveryOmissions`. Si el detector alcanzó su presupuesto y devolvió un descubrimiento parcial, la revisión no convierte silenciosamente ese subconjunto en un resultado completo. El consumidor debe mantener visibles las advertencias y las omisiones al utilizar el lote confirmado.
## Recorrido integrado verificado 2→3

Se añadió una prueba de integración que ejecuta el proveedor real de Carpeta 2, serializa y vuelve a leer el descubrimiento, aplica decisiones explícitas de revisión, serializa el lote validado y lo entrega al adaptador real de Carpeta 3. El recorrido verifica que una secuencia `lost → used` produzca un hallazgo editorial `candidate/unreviewed` con dos evidencias exactas y sin modificar el manuscrito. La CI específica 2→3 aprobó build, suite de ambas áreas e integración real en el commit `1686c8dfed8df549cd5c47c02497968859461586` ([run #46484416679](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46484416679)).
## Marcadores explícitos de contexto — 2026-11-30

El descubridor acepta `contextMarkers` y el proveedor público los recibe mediante `options.objectEventContextMarkers`. Cada marcador declara una frase y una clase: `negation`, `modality`, `conditional` o `reported`. Si se encuentra antes de la acción, dentro de una ventana local y después del último separador fuerte de cláusula, el candidato se marca `ambiguous` y conserva `contextFlags`; por tanto no puede promoverse mediante la revisión actual.

Los marcadores son configurados por el consumidor según el idioma y corpus. No se inventa un inventario universal ni se declara resuelto el alcance sintáctico: el detector solo produce alertas locales conservadoras. Marcadores posteriores a la acción no afectan a ese candidato. Siguen sin resolverse la negación de largo alcance, subordinación compleja, citas, discurso indirecto, ironía, metáfora y atribución del agente.
## Validación de contexto y CI — 2026-11-30

El proveedor público valida y propaga `options.objectEventContextMarkers`. La integración Área 2→3 aprobó build, Carpeta 2 (518/518), Carpeta 3 (941/941) y pruebas E2E 2→3 (15/15) para el commit `fe650d330500bbe4fde621f2481a9c748d1a128d` ([run #46485738442](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46485738442)). La matriz global 1→2→3 también aprobó build, Carpeta 1 (571/571), Carpeta 2 (518/518), Carpeta 3 (941/941) e integración global (21/21) ([run #46485738542](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46485738542)).
## Conservación de múltiples acciones por oración — 2026-11-30

El descubridor ya no descarta silenciosamente las acciones posteriores cuando una oración contiene varias coincidencias verbales. Genera una propuesta por cada combinación entre cada identidad de objeto mencionada y cada acción detectada en esa oración. Si hay más de una acción o más de un objeto distinto, todas las propuestas de esa oración quedan `ambiguous`, incluyen evidencia acotada a su pareja textual y no pueden promoverse a eventos soportados mediante la revisión ordinaria. El identificador incorpora los offsets de la acción para distinguir propuestas del mismo objeto y tipo.

Esta estrategia prioriza conservar candidatos para revisión, no afirmar relaciones sintácticas. En cláusulas con varios objetos y acciones puede producir combinaciones cruzadas; por eso se mantienen ambiguas y sujetas al límite de candidatos. La asociación agente–acción–objeto requiere análisis sintáctico o revisión externa.
## CI de conservación de acciones múltiples — 2026-11-30

La integración Área 2→3 aprobó build, Carpeta 2 (518/518), Carpeta 3 (941/941) y E2E 2→3 (15/15) en el commit `864b84ff0aa1edcb0ab3318426c91dc180b728e2` ([run #46486504202](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46486504202)). La matriz global 1→2→3 también aprobó build, Carpeta 1 (571/571), Carpeta 2 (518/518), Carpeta 3 (941/941) e integración global (21/21) ([run #46486504160](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46486504160)).
## Evidencia local para menciones repetidas — 2026-11-30

Cuando una misma entidad-objeto aparece varias veces en una oración, cada acción se ancla a la mención nominal más cercana para delimitar su evidencia textual. La proximidad únicamente selecciona el fragmento de evidencia: no confirma la función sintáctica ni la relación semántica. Si hay varias menciones del mismo objeto o varias acciones, las propuestas permanecen `ambiguous` y requieren desambiguación externa. La prueba `marca ambigua la oración con más de una acción sobre el objeto` comprueba que «perdió la llave» y «encontró la llave» conservan evidencias locales independientes.
