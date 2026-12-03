## Política de propiedad del desarrollo

La integración entre áreas se realizará exclusivamente con componentes creados y mantenidos por el proyecto. Un contrato o adaptador propio no autoriza a delegar la función a un programa, SDK, biblioteca, API, servicio o modelo preentrenado de terceros. Cada área desarrolla su responsabilidad con algoritmos y pruebas propios; los DTO serializables son contratos internos del proyecto, no envoltorios para software ajeno. Aplicar `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` a toda propuesta de integración.

# Mapa de integración de entradas — Carpetas 1, 2 y 3

**Área propietaria:** Carpeta 3 — Análisis literario, continuidad y evaluación  
**Contrato compartido:** 1.0.0 (sin cambios)  
**Estado:** tres puentes especializados implementados; integración narrativa completa y pruebas E2E entre las tres carpetas pendientes.

## Principio de separación

- Carpeta 1 conserva la responsabilidad de leer, decodificar y segmentar el documento fuente.
- Carpeta 2 conserva la responsabilidad de identificar y anotar entidades, menciones y candidatos narrativos.
- Carpeta 3 consume instantáneas, estructura y anotaciones ya producidas para ejecutar únicamente la auditoría solicitada.
- Los paquetes no importan código fuente de otra carpeta. Los puentes aceptan DTO serializables y validan versión, identidad, revisión y evidencia.

## Puentes implementados en Carpeta 3

### 1. Entrada canónica documental y de libro (responsabilidad de Carpeta 2)

**No se duplica un adaptador canónico en Carpeta 3.** Carpeta 2 ya implementa `adaptCanonicalTextDocument` y `adaptCanonicalBook` para consumir los modelos canónicos v1.0.0 de Carpeta 1.

- Para un documento, Carpeta 2 entrega `CanonicalDocumentAdapterResult.snapshot`, estructuralmente compatible con el `DocumentSnapshot` local de Carpeta 3.
- Para un libro, Carpeta 2 entrega `CanonicalBookAdapterResult.documents[]` en el orden editorial declarado; cada elemento contiene `adapted.snapshot`, estructura e integridad documental.
- Carpeta 2 valida versión, identidad, revisión, mapa byte↔UTF-16, offsets y árbol estructural. El idioma se suministra explícitamente o permanece como `und`; no se adivina.
- Carpeta 3 acepta el snapshot compartido directamente. No vuelve a leer bytes, decodificar, segmentar, normalizar ni reconstruir el manuscrito.
- En libros, el anfitrión conserva la lista y el orden editorial, y pasa a cada auditor el snapshot del documento que corresponda. No concatena capítulos para fabricar offsets globales: toda evidencia sigue siendo local a su documento y revisión.

La implementación de Carpeta 3 no incluye un segundo adaptador del mismo modelo canónico. Esto mantiene una única responsabilidad de adaptación y evita duplicar validaciones entre áreas.

### 2. Menciones nominales de Carpeta 2

**Módulo:** `src/narrative-entity-mentions-adapter.ts`  
**Función:** `adaptNarrativeEntityMentions`  
**Entrada:** salida serializada completa de `discoverEntityMentions` de Carpeta 2, incluyendo hallazgos, estado, versión de extractor, advertencias y omisiones.  
**Salida:** resultado versionado que conserva la procedencia upstream e incluye el informe `NarrativeContextReport` de recurrencia.

Validaciones y límites:

- El proyecto declarado por el hallazgo debe coincidir con la instantánea.
- Documento, revisión, offsets y fragmento literal deben coincidir exactamente.
- Se enriquece la evidencia de Carpeta 2 con `projectId`, que no forma parte de su tipo local de evidencia.
- Solo se transfieren hallazgos `supported` con un único candidato.
- Un hallazgo `ambiguous` se excluye como unidad completa; no se replica una mención ambigua por cada homónimo.
- No vuelve a buscar nombres, crear entidades ni resolver identidades.

Este puente ejecuta la recurrencia de entidades con menciones ya identificadas por Carpeta 2, preserva el estado parcial y las omisiones del productor y no duplica extracción.

### 3. Referencias descriptivas con perfiles aprobados de Carpeta 2

**Módulo:** `src/narrative-descriptive-reference-adapter.ts`  
**Función:** `adaptNarrativeDescriptiveReferences`  
**Entrada:** salida serializada de `discoverReviewedDescriptiveReferences`, instantánea actual y las instantáneas históricas requeridas para comprobar la procedencia de los perfiles aprobados.  
**Salida:** referencias descriptivas candidatas o ambiguas, con perfil, etiqueta aprobada, revisión y evidencia histórica preservados.

- Comprueba la evidencia de la mención en la revisión actual y la evidencia del perfil en la instantánea histórica correspondiente.
- Rechaza evidencia de otro proyecto, documento/revisión inexistente, offsets fuera de rango o extractos alterados.
- Conserva candidatos ambiguos; no decide identidad ni convierte una descripción en una afirmación confirmada.
- Mantiene la revisión humana del perfil y la procedencia del extractor.

Este puente permite usar perfiles descriptivos previamente aprobados sin volver a descubrir descripciones ni aprobar perfiles dentro de Carpeta 3.

**Conversión a hallazgos editoriales implementada:** `src/narrative-descriptive-finding-adapter.ts` transforma solo referencias `ambiguous` en hallazgos `candidate/unreviewed`; un perfil único no se presenta como defecto. La taxonomía 1.1.0 añade `value.relatedEvidence` y `createEditorialFindingAcrossSnapshots`, que valida evidencia histórica contra sus propios documentos/revisiones y conserva el timestamp de aprobación sin relajar la fábrica original de un solo snapshot. Documentación: `docs/ADAPTADOR_HALLAZGOS_REFERENCIAS_DESCRIPTIVAS.md` y `docs/PROPUESTA_EVIDENCIA_MULTIDOCUMENTO_HALLAZGOS.md`.

### 4. Candidatos de antecedentes pronominales de Carpeta 2

**Módulo:** `src/narrative-pronoun-antecedent-adapter.ts`  
**Función:** `adaptNarrativePronounAntecedents`  
**Entrada:** salida serializada completa de `discoverPronounAntecedentCandidates` de Carpeta 2.  
**Salida:** referencias pronominales versionadas con evidencia del pronombre, candidatos nominales, distancias y estado de revisión.

- Valida proyecto, documento, revisión, evidencia literal, distancias UTF-16 y procedencia del extractor.
- Preserva estados `single-candidate`, `ambiguous` y `unresolved`; no selecciona un antecedente.
- Mantiene `resolutionStatus: not-confirmed` y `grammaticalCompatibility: not-assessed`.
- Las menciones candidatas deben preceder al pronombre; una referencia posterior o una distancia incorrecta se rechaza.
- El adaptador no confirma correferencia ni convierte proximidad en certeza gramatical o narrativa.

Este puente permite que futuras auditorías consuman candidatos pronominales sin volver a detectar pronombres ni nombres.

## Registro de capacidades de Carpeta 3

`literaryQualityAdapter.getCapabilities()` anuncia los IDs realmente conectados en el registro snapshot-first (11 de las 34 operaciones del catálogo `LITERARY_OPERATION_IDS`). `getSnapshotLiteraryHandlerCoverage()` expone dinámicamente las 23 operaciones pendientes y evita confundir el catálogo completo con los handlers ejecutables. `validateRequest()` valida identidad, documentos, opciones, presupuestos y rechaza IDs desconocidos.

`dispatchLiteraryOperation(request, handlers)` selecciona e invoca exclusivamente el handler correspondiente a `request.operation`; congela una copia de la solicitud y rechaza operaciones sin handler registrado. No ejecuta otros handlers ni inicia análisis por sí mismo. El anfitrión debe proporcionar el registro de handlers; el mapeo por defecto de las 27 firmas especializadas todavía está pendiente.

Documentación: `docs/DESPACHO_EXPLICITO_OPERACIONES.md`.

## Entradas de Carpeta 2 que todavía no tienen puente especializado

Carpeta 2 ofrece hoy menciones nominales exactas, perfiles descriptivos aprobados, candidatos pronominales, cláusulas relativas, sujetos compartidos, elipsis verbal, sujetos implícitos y planificador/ejecutor DAG. No todos esos resultados tienen todavía un consumidor equivalente en Carpeta 3.

Los auditores de Carpeta 3 para motivaciones, acciones, conocimiento, memoria, relaciones, desarrollo, diálogo, causalidad, conflictos, cronología, preparación y repercusiones reciben contratos de eventos o vínculos explícitos. No se fabrican esos eventos a partir de menciones nominales o de candidatos sintácticos.

Para conectar esos módulos sin inventar semántica, Carpeta 2 debe producir DTOs versionados con:

- ID estable del evento, vínculo o estado y tipo de anotación.
- Identidad de personaje/entidad ya resuelta o explícitamente ambigua.
- Línea temporal y orden cronológico declarados, si existen.
- Estado epistemológico o relacional declarado por la fuente, sin inferirlo por ausencia.
- Evidencias exactas y procedencia de la revisión.
- Cobertura del documento o fragmento analizado.

Hasta que esos contratos existan y sean probados, los auditores correspondientes permanecen invocables mediante sus interfaces tipadas directas, pero la integración automática desde Carpeta 2 se considera pendiente.

## Próximos pasos

1. Crear fixtures serializados reales para los tres puentes, obtenidos de ejecuciones del paquete de Carpeta 2. Incluir perfiles aprobados y snapshots históricos en el caso descriptivo.
2. Definir con Carpeta 2 DTOs versionados para eventos, acciones, relaciones, conocimiento, diálogo y cronología; documentar propuestas sin modificar unilateralmente el contrato común.
3. Conectar los resultados ya disponibles a consumidores editoriales únicamente cuando exista una semántica de revisión explícita. Los candidatos pronominales y descriptivos no se convierten en identidades confirmadas.
4. Ejecutar pruebas de extremo a extremo: modelo canónico de Carpeta 1 → anotaciones de Carpeta 2 → auditoría solicitada en Carpeta 3 → hallazgos editoriales.
5. Diseñar el despacho tipado del anfitrión para invocar solo la operación solicitada; el catálogo actual de capacidades no es un ejecutor.
6. Mantener cada paso explícito, determinista, trazable y sin modificar el manuscrito.

## Verificación

Los tres puentes cuentan con pruebas unitarias y la suite de Carpeta 3 pasó typecheck, build y **588/588 pruebas** en GitHub Actions #46346003584. Esto valida el paquete local de Carpeta 3, no la integración cruzada con ejecuciones reales de Carpetas 1 y 2. Esa validación E2E sigue pendiente de los fixtures compartidos.


### 5. Hallazgos editoriales para referencias pronominales

**Módulo:** `src/narrative-pronoun-finding-adapter.ts`  
**Función:** `adaptPronounAntecedentReportToEditorialFindings`  
**Entrada:** resultado de `adaptNarrativePronounAntecedents`.  
**Salida:** hallazgos editoriales candidatos de claridad referencial.

- Solo los estados `ambiguous` y `unresolved` producen hallazgos.
- `single-candidate` no se presenta como defecto; se contabiliza y se omite del informe de problemas.
- Se conserva evidencia del pronombre y, cuando corresponde, de todos los candidatos.
- Se validan identidad, revisión, extractos, offsets y distancia del antecedente.
- Todos los hallazgos permanecen `candidate/unreviewed`; no se confirma correferencia ni se modifica el manuscrito.

### 6. Hallazgos editoriales para referencias descriptivas ambiguas

**Módulo:** `src/narrative-descriptive-finding-adapter.ts`  
**Función:** `adaptNarrativeDescriptiveReferencesToEditorialFindings`  
**Salida:** hallazgos editoriales `candidate/unreviewed` para referencias con varios perfiles aprobados posibles.

- Un perfil único no se presenta como defecto.
- La mención actual se conserva en `finding.evidence`; cada fuente histórica queda en `finding.value.relatedEvidence`.
- Cada evidencia relacionada mantiene documento, revisión, offsets, extracto, `reviewId` y `sourceTimestamp` de aprobación.
- Se utiliza `createEditorialFindingAcrossSnapshots` de la taxonomía 1.1.0; la fábrica original de un solo snapshot permanece estricta.
- La identidad no se resuelve automáticamente y el hallazgo requiere revisión humana.

## CI de integración entre áreas — primer intento bloqueado

**Workflow:** `.github/workflows/areas-1-2-3-integration.yml`  
**Prueba E2E creada:** `tests/integration/areas-1-2-3.entity-mentions.integration.test.mjs`.

El workflow instala, valida y construye los paquetes 1, 2 y 3, ejecuta sus suites y después ejecuta la prueba real de menciones Carpeta 1 → Carpeta 2 → Carpeta 3. La prueba usa el lector y segmentador de Carpeta 1, el modelo canónico y descubridor de menciones de Carpeta 2, y el adaptador/recurrencia de Carpeta 3. Incluye un caso de entidad recurrente y otro de homónimos ambiguos.

**Historial del bloqueo y estado actual:**

- El primer intento #46346059172 encontró sintaxis inválida en `1/src/canonical-book-model.ts` (TS1127/TS1160). El área propietaria corrigió ese defecto posteriormente; el build de Carpeta 1 ya supera ese punto.
- Las primeras ejecuciones #46346541605/#46346541622 encontraron errores de typecheck en `built-in-handlers.ts` y `execution-runner.ts` de Carpeta 2. El área propietaria corrigió esos bloqueos: en la ejecución #46347154088, typecheck y build de las áreas 2 y 3 finalizaron correctamente.
- La misma ejecución #46347154088 completó el test E2E 2→3 con **8/8 pruebas aprobadas**: menciones/recurrencia, homónimos ambiguos, candidatos pronominales y referencias descriptivas con evidencia histórica.
- El workflow 2→3 sigue con resultado global failure porque la suite unitaria de Carpeta 2 reportó **380/418 aprobadas y 38 fallidas**. La suite de Carpeta 3 aprobó **598/598**. El paso E2E se ejecutó pese al fallo de la suite de Carpeta 2 y terminó correctamente.
- Estos fallos unitarios pertenecen a Carpeta 2 y no se modifican desde Carpeta 3.
- El CI independiente de Carpeta 3 permanece aprobado: #46346477808, **598/598 pruebas**, typecheck y build correctos.
- La ejecución completa más reciente #46348698675 superó typecheck y build de las tres áreas y ejecutó el E2E integrado: **14/14 pruebas aprobadas**.
- Suites unitarias: Carpeta 1 **384/386** (2 fallidas), Carpeta 2 **421/421** (0 fallidas) y Carpeta 3 **624/624** (0 fallidas).
- El workflow 2→3 #46348698671 está completamente verde: typecheck/build, ambas suites y **8/8 E2E** aprobadas.
- El workflow completo 1→2→3 queda en failure únicamente por dos pruebas unitarias de Carpeta 1. Sus responsables deben resolverlas; no se modifica código de Carpeta 1 desde Carpeta 3.

La integración funcional completa está aprobada con **14/14 E2E**; Carpeta 2 y Carpeta 3 están verdes. El único bloqueo de calidad global son dos pruebas unitarias de Carpeta 1.

### Verificación intermedia Carpeta 2 → Carpeta 3

**Workflow:** `.github/workflows/area-2-3-integration.yml`  
**Prueba:** `tests/integration/areas-2-3.entity-mentions.integration.test.mjs`.

Esta puerta ejecuta los paquetes 2 y 3, sus suites y pruebas de contrato real para recurrencia de entidades, homónimos ambiguos, antecedentes pronominales y perfiles descriptivos históricos. En #46348698671, typecheck/build de ambas áreas, suite de Carpeta 2 (**421/421**), suite de Carpeta 3 (**624/624**) y E2E (**8/8**) aprobaron. El workflow 2→3 está completamente verde. Los nuevos commits en `2/**` o `3/**` vuelven a ejecutar la puerta.


## Actualización de validación — 2026-11-30

La validación anterior que registraba suites fallidas de las áreas 1 y 2 quedó superada por el snapshot posterior:

- [CI completo #46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256): typecheck/build 1/2/3 correctos; Área 1 386/386, Área 2 421/421, Área 3 628/628, E2E 1→2→3 14/14.
- [CI directo 2→3 #46349113267](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113267): typecheck/build, suites de Área 2/3 y E2E 8/8 aprobados.
- Se aplicaron correcciones puntuales de compatibilidad y pruebas en las áreas 1 y 2 para desbloquear la integración (tipos, presupuestos, offsets, fixtures y validación de opciones); no se trasladaron responsabilidades de ingesta, interpretación o análisis entre carpetas.
- El flujo descriptivo valida evidencia actual e histórica; el pronominal conserva candidatos/ambigüedades; ninguno confirma identidad automáticamente.


## Revalidación posterior — 2026-11-30

El commit de endurecimiento del registro del dispatcher se volvió a validar en:

- [CI completo #46349473483](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473483): typecheck/build 1/2/3; Área 1 390/390, Área 2 421/421, Área 3 639/639; E2E 14/14.
- [CI directo 2→3 #46349473375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473375): typecheck/build, suites 2/3 y E2E 8/8.
- **Estado:** ambos workflows verdes. Los candidatos pronominales y descriptivos continúan sin convertirse en identidades confirmadas.


## Actualización del executor — 2026-11-30

- El executor explícito ya está exportado y probado: [CI completo #46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099), Área 1 391/391, Área 2 421/421, Área 3 650/650 y E2E 14/14.
- La integración directa 2→3 se validó en [#46350028106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028106), E2E 8/8.
- El ejecutor no crea tareas por sí solo: solo recibe trabajo después de una llamada explícita del anfitrión. La cola procesa solicitudes explícitas pendientes; no selecciona operaciones.
- Sigue pendiente que el anfitrión conecte el registro de 27 handlers reales y la resolución de `documentIds` a snapshots versionados.


## Último snapshot con executor y cancelación activa — 2026-11-30

- [CI 1→2→3 #46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): typecheck/build; Área 1 391/391, Área 2 421/421, Área 3 651/651; E2E 14/14.
- [CI 2→3 #46350191704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191704): typecheck/build y suites 2/3 aprobados; E2E 8/8.
- El executor conserva el cupo si un handler no cooperativo sigue pendiente tras timeout; la cancelación cooperativa libera el cupo al terminar el handler.


## Validación vigente tras integración editorial de acciones — 2026-11-30

- [CI completo #46350594161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594161): typecheck/build 1/2/3 aprobados; Área 1 398/398, Área 2 434/434, Área 3 669/669 y E2E 1→2→3 14/14.
- [CI 2→3 #46350594173](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594173): suites 2/3 y E2E 8/8 aprobados.
- El adaptador editorial de acciones de personajes conserva acción, motivación, consecuencia y evidencia como hallazgos no confirmados; no infiere intención o causalidad.
- El snapshot anterior con dos fallos de Área 2 quedó superado por estas ejecuciones verdes.


## Fixtures serializados de productores de Carpeta 2 — 2026-11-30

**Estado:** implementados en la prueba E2E compartida; CI del nuevo snapshot pendiente.

El archivo `tests/integration/areas-2-3.entity-mentions.integration.test.mjs` ahora convierte las salidas reales de los tres productores de Carpeta 2 a JSON mediante `JSON.stringify` y `JSON.parse` antes de entregarlas a los adaptadores de Carpeta 3:

1. `discoverEntityMentions` → `adaptNarrativeEntityMentions`: recurrencia y homónimos ambiguos.
2. `discoverPronounAntecedentCandidates` → `adaptNarrativePronounAntecedents`: candidatos pronominales sin confirmar.
3. `discoverReviewedDescriptiveReferences` → `adaptNarrativeDescriptiveReferences`: perfiles aprobados y evidencia histórica multi-documento.

La prueba descriptiva conserva dos snapshots históricos de perfiles y verifica que las evidencias de revisión sigan ligadas a sus documentos/revisiones originales. Se añadió un caso negativo que altera el extracto de una fixture serializada y comprueba que Carpeta 3 rechaza la evidencia antes de analizar recurrencias.

La fixture se genera en tiempo de prueba desde la salida real del productor de Carpeta 2; no se mantiene una copia manual que pueda quedar desactualizada. Se verifica que el DTO sobreviva una segunda ronda JSON de forma estable. La serialización elimina cualquier dependencia de prototipos, métodos o estado privado entre paquetes.

**Límite de esta prueba:** los productores de Carpeta 2 se ejecutan realmente desde `2/dist`, pero los snapshots de texto de los casos siguen siendo fixtures de prueba construidos localmente; no se declara todavía una prueba E2E de ingesta real desde archivos de Carpeta 1 para estos tres casos.


## Especificación de DTOs narrativos aún no disponibles

La inspección de los productores actuales de Carpeta 2 confirmó que las menciones nominales, candidatos pronominales y perfiles descriptivos revisados no equivalen a afirmaciones, eventos temporales o estados de motivación. El detalle de campos necesarios y reglas de integración está en [CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md](CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md).

Hasta que Carpeta 2 publique productores versionados con IDs estables, estados y evidencias por revisión, las auditorías de afirmaciones, relaciones, cronología y motivación no se registran en el executor. Esta especificación no cambia el contrato compartido ni implementa cambios en Carpeta 2.


## Operación ejecutable basada en menciones nominales

**ID:** `narrative-entity-recurrence`  
**Estado:** conectada al registro parcial del executor.

El host entrega la salida serializada de `discoverEntityMentions` en `LiteraryNarrativeInput.payload.entityMentionDiscovery`. El handler verifica que el DTO declara el mismo proyecto/documento, usa el snapshot exacto resuelto y delega al adaptador `adaptNarrativeEntityMentions`. La evidencia se comprueba contra la revisión y el texto; las menciones ambiguas se excluyen como conjunto, sin elegir identidades. Si el productor declara estado parcial, la ejecución también queda parcial y conserva omisiones.

Esta operación cuenta recurrencia de menciones de entidades ya identificadas. No es recurrencia de afirmaciones, relaciones, eventos ni cronología. No se reutiliza ningún ID semánticamente distinto. El registro parcial incluye tres handlers; el resto permanece cerrado hasta disponer de contratos de entrada compatibles.


## Flujo pronominal hasta hallazgo editorial (composición validada)

**Productor:** `discoverPronounAntecedentCandidates` de Carpeta 2.  
**DTO:** `adaptNarrativePronounAntecedents` de Carpeta 3.  
**Conversión editorial:** `adaptPronounAntecedentReportToEditorialFindings`.

La prueba E2E cruza JSON roundtrip entre cada frontera. Los candidatos ambiguos o no resueltos se convierten en hallazgos `candidate/unreviewed`; un antecedente único no se etiqueta como problema. La correferencia no se confirma y el hallazgo incluye evidencia del pronombre y de los antecedentes nominales candidatos, con identidad y offsets verificados contra el snapshot exacto. El manuscrito no se modifica.

**Estado de ejecución:** composición de adaptadores probada como integración de datos, pero todavía no registrada como handler de operación. Se necesita definir cómo el executor agrega y devuelve hallazgos editoriales sin confundir una conversión de hallazgos con una auditoría nueva.


## Flujo de referencias descriptivas hasta hallazgo editorial (composición validada)

**Productor:** `discoverReviewedDescriptiveReferences` de Carpeta 2.  
**DTO:** `adaptNarrativeDescriptiveReferences` de Carpeta 3.  
**Conversión editorial:** `adaptNarrativeDescriptiveReferencesToEditorialFindings`.

La prueba E2E cruza JSON roundtrip entre productor, adaptador DTO y conversor. Se utiliza una etiqueta descriptiva aprobada que aparece en dos perfiles de personajes distintos. El conversor crea un hallazgo `candidate/unreviewed` de ambigüedad, no confirma ninguna identidad y mantiene la evidencia de la mención actual en el documento objetivo, además de las evidencias de origen de cada perfil en `relatedEvidence` con relación `approved-profile-source`. Las tres evidencias se validan contra sus respectivos snapshots exactos, y el texto de origen no se modifica.

**Estado:** composición de adaptadores cubierta por prueba; no es todavía un handler del executor. Se requiere un contrato de agregación y devolución de hallazgos editoriales para exponer estos pipelines como operaciones sin duplicar auditorías.


## Composición de hallazgos editoriales

Carpeta 3 incluye ahora `aggregateEditorialFindingBatches` como capa de composición posterior a los adaptadores. Entradas identificadas por `sourceId` pueden proceder, por ejemplo, de `adaptPronounAntecedentReportToEditorialFindings` y `adaptNarrativeDescriptiveReferencesToEditorialFindings`. Cada adaptador conserva `status: complete | partial`, warnings y omissions. El lote devuelve hallazgos inmutables, inventario de fuentes, diagnósticos vinculados a cada fuente y estado global parcial si al menos una entrada lo es.

La agregación no deduplica por similitud, no cambia `candidate/unreviewed`, no resuelve entidades ni revalida offsets contra snapshots (esa validación corresponde a los adaptadores que reciben snapshots). Rechaza IDs de fuente o hallazgo repetidos y entradas no conformes. No es un handler del executor ni una nueva auditoría.


### Fuentes de auditoría de personajes y limitaciones

La composición interna de Carpeta 3 puede recibir salidas de `adaptCharacterActionReportToEditorialFindings` y `adaptCharacterKnowledgeReportToEditorialFindings`. El lote preserva sus limitaciones en `sources[].limitations`, sin confundirlas con warnings u omissions. Estas pruebas validan el contrato entre auditores y agregador de Carpeta 3; no implican un productor de Carpeta 2 para las anotaciones de acciones o conocimiento.


### Adaptadores de continuidad de personajes (composición interna de Carpeta 3)

El lote editorial puede componer resultados de cinco adaptadores: acciones, conocimiento, desarrollo de personajes, interacciones de conflicto y propagación de consecuencias. Cada resultado aporta `status`, hallazgos, conteos de elementos no convertidos y limitaciones de la auditoría de origen. La prueba de composición valida evidencia y procedencia en Carpeta 3. No implica que exista un productor de Carpeta 2 para todos estos dominios ni crea una conexión ficticia entre carpetas.


### Cobertura ampliada de adaptadores de personajes

El contrato de salida `complete/partial` y la propagación de limitaciones de origen cubren once adaptadores de personaje: acciones, conocimiento, desarrollo, conflictos/interacciones, consecuencias, diálogo, objetivos/decisiones, memoria, motivación, agencia narrativa y relaciones. Esto uniforma el consumo posterior por el lote editorial, pero no supone que todos tengan un productor de Carpeta 2 conectado ni registra handlers ficticios.

### Workflow interno de progresión de relaciones (sin productor upstream conectado)

Carpeta 3 ahora permite invocar `character-relationship-findings` dentro de `editorial-analysis-workflow` con `options.events` tipados. El handler reutiliza `auditCharacterRelationshipProgression` y `adaptCharacterRelationshipReportToEditorialFindings`, valida evidencias contra el snapshot exacto y mantiene perspectivas separadas. Esto es una composición interna de Área 3, no prueba que Área 2 ya entregue este DTO desde su DAG. El anfitrión debe suministrar los eventos y su cobertura de forma explícita hasta que se acuerde y pruebe un contrato serializado upstream.


### Coherencia narrativa global — DTO anfitrión versionado

El handler `narrative-global-coherence-audit` consume `options.globalCoherence`, un sobre serializable `1.0.0` validado por `adaptNarrativeGlobalCoherenceTransport`. El DTO declara `producerArea: "literary-host"`, `producerId`, proyecto, documento, revisión, observaciones (máximo 10.000) y enlaces (máximo 20.000). La identidad debe coincidir con el snapshot único resuelto. El auditor reutilizado valida las evidencias y solo marca contradicción cuando recibe un vínculo `contradicts` explícito entre observaciones `supported`.

El anfitrión es responsable de componer el DTO a partir de observaciones revisadas y relaciones anotadas explícitamente. `candidate/unreviewed` no se promueve; ambiguos y descartados no se convierten en hechos. No se ha verificado que Área 2 publique este DTO ni se declara transporte automático desde ella. El contrato anfitrión→Área 3 ya está implementado; la producción automática upstream continúa pendiente.


## 7. Puerta de entrada multilingüe — 30 idiomas (Fase A)

El contrato local de Área 3 aceptaba inicialmente solo `es`, `pt`, `en` y `und`, aunque el catálogo de Área 1 enumera 30 códigos base. Esto rechazaba snapshots de los otros idiomas en `resolveLiteraryDocumentSnapshots` antes de ejecutar una auditoría.

En el commit de ampliación del consumidor, `EngineLanguage` y el resolver local de Área 3 aceptan los 30 códigos base más `und`, sin fallback. La prueba `tests/multilingual-document-snapshot.test.mjs` comprueba preservación de texto por código y un caso mixto Unicode/RTL.

**Límite:** esta prueba valida solo el límite consumidor. No acredita la lectura/decodificación ni segmentación de los archivos fuente en Área 1. La ficha `docs/VALIDACION_CONSUMO_SNAPSHOT_30_IDIOMAS.md` separa los resultados y enumera las capacidades de ingesta que siguen pendientes según la matriz de Área 1.

**Divergencia contractual pendiente:** `CONTRATO_INTEGRACION.md` y los contratos locales de Áreas 1 y 2 siguen declarando el enum de cuatro idiomas. Área 3 no modifica esas áreas ni el contrato común. Se requiere una actualización coordinada de contrato para admitir los 30 códigos y, por separado, preservar tags BCP 47/variantes sin reducirlos al idioma base.

## 8. Prueba E2E de ingesta real TXT para 30 idiomas

Se añadió `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs`: recorre 30 muestras UTF-8 desde `readTextDocument` de Área 1, valida segmentación/modelo canónico, reconstrucción exacta, cobertura, offset byte↔UTF-16 y entrega el texto al resolver de snapshots de Área 3.

La prueba no invoca Área 2 porque su adaptador conserva todavía el enum de cuatro idiomas; esta exclusión queda documentada como bloqueo de contrato, no como validación completa 1→2→3. El workflow global compila Área 2 antes de ejecutar las pruebas y actualmente se detiene en `2/src/narrative-graph-envelope.ts:717` por una incompatibilidad de tipos readonly; por tanto, la nueva prueba E2E está añadida y pendiente de ejecución.

## 9. Corrección de prueba de adquisición 1→3

La prueba anterior `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs` importaba directamente `../../../1/dist/index.js`, incompatible con la regla de no importar código/artefactos privados de otras áreas durante el desarrollo paralelo. Se eliminó. Se añadió una prueba en `tests/multilingual-document-snapshot.test.mjs` que serializa y rehidrata un DTO upstream de fixture y verifica fidelidad textual/UTF-16. Esa prueba solo valida el contrato de consumo; no acredita la ejecución del lector ni del modelo canónico de Área 1. Para una E2E 1→3 legítima, Área 1 debe proporcionar fixtures serializados y trazables según el contrato común, o acordarse un mecanismo de orquestación pública entre paquetes.
