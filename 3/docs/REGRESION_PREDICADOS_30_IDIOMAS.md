# Regresión del puente de formas verbales y marcos predicativos (30 códigos)

## Objetivo

Verificar que el puente `bridgeMultilingualVerbalCandidatesToFrames` conserva la evidencia de origen y alinea spans verbales superficiales con spans predicativos suministrados explícitamente en los 30 códigos base admitidos por COMPRENSIÓN-30.

## Cobertura añadida

Las pruebas `tests/multilingual-verb-frame-bridge-30-languages.test.mjs`, `tests/multilingual-dependency-relation-audit-30-languages.test.mjs`, `tests/multilingual-event-frame-concordance-30-languages.test.mjs` contienen ejemplos sintéticos por código: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

Comprueba:
- que el inventario superficial encuentre el lexema de prueba y el puente produzca una coincidencia exacta de span;
- que los offsets y extractos se correspondan con el snapshot original;
- que la procedencia siga marcada como `synthetic-test`;
- que las relaciones de dependencia explícitamente anotadas se validen por separado en los 30 códigos;
- que rol semántico, función sintáctica y voz permanezcan como dimensiones independientes;
- que participantes de evento y marco proposicional solo concuerden con el mismo propositionId y el mismo span exacto;
- que los spans distintos permanezcan sin emparejar y se contabilicen para revisión.

La prueba `tests/multilingual-proposition-operator-audit.test.mjs` también comprueba que una pista contenida en alcances proposicionales explícitos solapados se conserve asociada a ambos, sin fingir que el sistema ha resuelto cuál es el alcance correcto. Las combinaciones negación-modalidad siguen siendo coocurrencias, no relaciones semánticas.
- que ninguna coincidencia sintética se contabilice como anotación humana;
- que el estado del puente siga siendo `annotation-alignment-only-not-predicate-validation`.

## Cómo ejecutar

Desde `3/`:

```sh
npm test -- --test-name-pattern="30 language codes|30-code sample matrix"
```

La suite completa se ejecuta con:

```sh
npm test
```

## Interpretación correcta de resultados

Esta regresión es una prueba de integración del software con ejemplos escritos para los 30 códigos. **No es un corpus de referencia, no es validación por hablantes y no demuestra comprensión lingüística en ninguno de los 30 idiomas.**

El puente solo compara la posición de un candidato superficial con una anotación predicativa explícita. No descubre por sí mismo:
- si la forma candidata funciona como verbo en ese contexto;
- quién realiza la acción, quién la recibe o qué participantes están implícitos;
- relaciones sintácticas, flexión, lema, tiempo, aspecto, modo o voz;
- sentido contextual, referencia, causalidad, intención o verdad de la proposición.

Para elevar la cobertura a comprensión evaluada hacen falta textos de origen, anotaciones revisadas por hablantes competentes, criterios por fenómeno y métricas por idioma. Los casos sintéticos deben permanecer separados de ese conjunto de evaluación.

## Estado de ejecución

Las cuatro pruebas se han añadido al repositorio, pero no se declaran ejecutadas ni aprobadas hasta que una ejecución real de `npm test` en CI o en un entorno Node compatible confirme el resultado.

## Auditoría de pistas de negación y modalidad

Los detectores léxicos y el enlazador proposicional son componentes de búsqueda y trazabilidad, no intérpretes. Los inventarios iniciales tienen entradas para los 30 códigos base, pero no equivalen a cobertura gramatical completa.

La regresión del enlazador conserva explícitamente la ambigüedad de categoría cuando una misma forma y el mismo tramo superficial aparecen como más de una clase modal. Se añadieron casos para el español `puede` y el chino `可以`: ambas etiquetas permanecen sobre el mismo tramo exacto y ninguna se elige como lectura correcta. En escrituras sin separación regular, también se conserva la advertencia de que el candidato puede estar dentro de una palabra o construcción mayor.

Los contadores de enlaces describen asociaciones entre candidatos y alcances proporcionados explícitamente. Una misma forma puede producir más de un enlace por ambigüedad de categoría o por alcances solapados; por tanto, no deben interpretarse como número de operadores semánticos independientes ni como número de proposiciones comprendidas.

No se ha añadido una resolución automática de homógrafos, alcance modal, alcance de negación ni segmentación morfológica. La validación de esas lecturas requiere anotaciones contextualizadas y revisión lingüística por idioma.

## Relaciones entre cláusulas: hipótesis paralelas y procedencia

La auditoría de relaciones entre cláusulas valida que cada extremo apunte a un marco proposicional existente y que la evidencia de relación abarque las dos proposiciones anotadas. Si se aporta un conector, verifica que el tramo pertenezca a esa evidencia y al snapshot exacto.

La etiqueta de relación sigue siendo una anotación explícita. Un conector verificado no demuestra por sí mismo causalidad, subordinación, temporalidad ni otra relación semántica. La nueva regresión conserva dos hipótesis distintas para el mismo par de proposiciones, sin seleccionar una como verdadera, y verifica que la procedencia humana se contabilice separada de la sintética.

Esto mejora la trazabilidad y la representación de desacuerdo/anotación alternativa; no incorpora un analizador automático de cláusulas ni acredita comprensión en los 30 idiomas. Los tests nuevos son estructurales y usan ejemplos sintéticos.

## Conservación de lecturas proposicionales en competencia

Se corrigió la agregación del estado global de una anotación en `narrative-proposition-scope-audit`. Antes, la presencia de una sola lectura marcada `supported` podía hacer que toda la proposición apareciera como `supported`, aunque también hubiera lecturas alternativas `candidate` o `ambiguous`.

Ahora, si existen estados de lectura en competencia, el resultado global se conserva como `ambiguous`; un conjunto exclusivamente `supported` mantiene ese estado, y un conjunto compuesto solo por lecturas rechazadas queda como `rejected-only`. Los contadores individuales siguen mostrando cada estado de entrada.

La etiqueta `supported` continúa siendo una clasificación aportada por la anotación, no una validación independiente del significado. Esta corrección evita que la agregación oculte alternativas, pero no resuelve cuál lectura es correcta.

## Identidad explícita en atribución de proposiciones

La auditoría de alcance proposicional ahora exige `attributionId` cuando una lectura se atribuye a un personaje o a una fuente externa. Sin ese identificador, la etiqueta podía indicar quién sostiene una proposición sin aportar ninguna referencia trazable a esa entidad o fuente.

La atribución al narrador y la atribución no especificada no requieren un ID externo. Esta validación solo comprueba que la anotación incluya una identidad referencial; no determina automáticamente quién habla, si la fuente es fiable, ni si la proposición es verdadera. Se añadieron pruebas para ambos casos y para las atribuciones que no requieren ID.

## Transmisión de conocimiento: última adquisición del emisor

Se corrigió `narrative-knowledge-transmission`: ya no basta con encontrar cualquier adquisición anterior marcada `supported`. La evaluación considera la observación previa más reciente del emisor para el mismo `knowledgeId` y `timelineId`. Si esa última observación es ambigua, la transmisión queda como `ambiguous-source-acquisition`, aunque exista una adquisición supported más antigua. Si varias adquisiciones más recientes empatan en el mismo orden documental y cronológico, se registra `source-acquisition-order-tied` y no se elige una por el orden de entrada.

Se añadieron pruebas para ambos escenarios y para el caso inverso: una adquisición supported posterior sí puede prevalecer sobre una observación ambigua más antigua. Esto sigue siendo comparación de anotaciones y orden declarados; no demuestra que el personaje conozca realmente el contenido ni interpreta el diálogo.

La métrica `orderTies` incluye ahora tanto los empates entre adquisición del emisor y transferencia como los empates entre las últimas adquisiciones previas del emisor. La categoría `ambiguous` también conserva estos últimos como resultados no resolubles; los contadores describen dimensiones distintas y pueden solaparse.

## Trayectorias epistemológicas: alternancia de estados

Se corrigió la clasificación de trayectorias en `narrative-epistemic-trajectories`. Antes, si las anotaciones pasaban de diferentes a iguales y luego volvían a diferir, la primera coincidencia podía hacer que toda la trayectoria se etiquetara como convergente. Ahora la etiqueta converge/diverge refleja el último checkpoint comparable, siempre que exista historia comparable suficiente; los campos de primera diferencia y primer acuerdo se conservan como hitos históricos.

Se añadieron regresiones para secuencias diferencia → acuerdo → diferencia y diferencia → acuerdo → acuerdo. Los estados siguen describiendo exclusivamente etiquetas anotadas (`eventKind` y `epistemicOrOriginKind`), no cambios psicológicos ni comprensión inferida.

## Continuidad de identidad: cadenas largas

La búsqueda del representante de cada componente de identidad ahora es iterativa y aplica compresión de caminos sin recursión. Esto evita que una secuencia larga de decisiones `same-entity` dependa de la profundidad de la pila de llamadas. Se añadió una regresión estructural con 12.000 personajes enlazados en cadena; comprueba que se consolide un único grupo sin alterar la naturaleza explícita y revisada de los enlaces. Esta prueba no valida que las decisiones de identidad sean lingüística o narrativamente correctas.

## Transmisión de conocimiento e identidades en conflicto

La auditoría de transmisión ya no considera válida la identidad del emisor cuando su grupo de continuidad está marcado como `identity-conflict`. En ese caso devuelve `source-identity-unresolved` y no busca adquisiciones previas dentro de ese grupo. Se añadió una regresión que verifica que una identidad contradictoria no se utilice como puente para atribuir conocimiento. Las decisiones `same-entity` y los conflictos siguen dependiendo de revisión explícita; el módulo no resuelve por sí mismo cuál identidad es correcta.

## Comparación de atributos: normalización sin locale supuesto

La auditoría de afirmaciones de identidad ya no convierte automáticamente los valores a minúsculas. El esquema de afirmación no contiene un locale fiable asociado a cada valor, por lo que un plegado de caja global puede producir equivalencias incorrectas en idiomas con reglas de mayúsculas/minúsculas particulares. La comparación conserva NFC y elimina espacios exteriores, pero es sensible a mayúsculas. Por ello, diferencias como `I` y `ı` permanecen como candidatos que requieren revisión humana, en vez de ser declaradas iguales por una regla lingüística no justificada. La normalización canónica Unicode sigue permitiendo comparar una secuencia descompuesta con su forma NFC equivalente. Esto es una política conservadora de igualdad literal; no resuelve sinónimos, transliteraciones, variantes ortográficas, números ni unidades.

## Revisión de identidad interdocumental: integridad de snapshots y Unicode

La entrada de revisión de identidad interdocumental valida ahora cada snapshot antes de indexarlo: proyecto, identificador documental canónico, revisión entera no negativa y texto. La evidencia también rechaza offsets que dividen un par sustituto UTF-16, además de exigir coincidencia exacta de proyecto, documento, revisión, rango y extracto. Se añadieron regresiones para snapshots malformados y un offset que corta un carácter suplementario. Estas comprobaciones garantizan integridad estructural de la evidencia, no que la decisión humana `same-entity` o `different-entities` sea lingüísticamente correcta.

## Continuidad de identidad: validación de evidencias al consumir revisiones

El constructor de continuidad no debe asumir que todo objeto con forma de informe proviene necesariamente del auditor de revisión. Ahora comprueba en cada enlace el identificador de decisión, los extremos, el revisor y la referencia de revisión; exige las dos evidencias y verifica que cada una declare el proyecto, documento y revisión del personaje correspondiente, además de un rango entero positivo cuya longitud coincida con el extracto en unidades UTF-16. Se añadieron regresiones para documento, revisión y rango incorrectos. Esta segunda validación protege el contrato entre módulos, pero no puede volver a comprobar el texto fuente porque el constructor de continuidad no recibe snapshots; la comprobación textual exacta sigue siendo responsabilidad del auditor interdocumental original.

## Contrato de continuidad consumido por transmisión de conocimiento

El auditor de transmisión ya no acepta un informe de continuidad solo porque comparte el mismo `projectId`. Antes de usar bindings, valida que los grupos tengan IDs únicos y estados admitidos, que cada grupo tenga miembros y listas de decisiones, que los grupos `identity-conflict` declaren al menos una decisión contradictoria, que `reviewed-continuity` contenga varios personajes y que `unlinked` sea singleton. Además, exige que los grupos formen una partición exacta de todos los personajes del contexto de obra: sin miembros desconocidos, duplicados ni omitidos. Las regresiones cubren IDs de grupo duplicados y particiones incompletas. Esta validación no autentica el origen del informe ni recalcula las decisiones de identidad; protege el contrato estructural entre módulos para impedir que un informe parcial o inconsistente habilite una transmisión.

## Unicidad de identidades locales de personaje

La compilación de contexto de obra rechaza ahora IDs de personaje repetidos dentro de un mismo reporte y colisiones en el identificador compuesto `documentId@revision::characterId`. Como los IDs de origen pueden contener los propios separadores, dos pares distintos de documento/personaje podían producir la misma cadena y quedar confundidos por mapas posteriores. La regresión cubre tanto duplicados locales como una colisión construida entre dos documentos. La corrección no cambia ni normaliza los IDs de origen: falla explícitamente ante la colisión para preservar la trazabilidad.

## Coherencia de índices de impactos por personaje

El contexto de obra valida ahora no solo que los IDs de impacto existan dentro del reporte, sino también que cada referencia fuente corresponda al `sourceCharacterId` del impacto y cada referencia destino a su `targetCharacterId`. Además, los tres índices por personaje deben ser listas de IDs canónicos sin duplicados. Esto evita que un impacto real pero perteneciente a otro personaje se atribuya a la persona equivocada por un índice mal formado. Las pruebas cubren asignación de fuente incorrecta, destino correcto y referencias repetidas. La comprobación valida consistencia entre anotaciones; no demuestra que el impacto narrativo anotado sea semánticamente correcto.

## Correspondencia bidireccional entre eventos y personajes

La compilación del contexto de obra exige ahora que la coocurrencia esté declarada de forma recíproca: cada personaje debe incluir en su índice los eventos que lo enumeran y cada evento debe referenciar personajes presentes en el índice con el evento correspondiente. Se rechazan IDs de coocurrencia duplicados en un evento. La misma regla recíproca se aplica a los impactos: cada impacto debe aparecer en los índices de su personaje fuente y destino, y ambos personajes deben existir en el reporte documental. Las regresiones cubren referencias ausentes, divergentes y duplicadas. Esto detecta inconsistencias entre tablas de anotación, no verifica que la coocurrencia o el impacto sean interpretaciones lingüísticas correctas.

## Índices recíprocos de aristas e impactos en eventos

La compilación exige que los índices de cada nodo coincidan con las aristas compiladas: las relaciones temporales deben aparecer como salida del evento origen y entrada del destino; los vínculos causales, como salida de la causa y entrada del efecto; y cada impacto debe figurar en el índice de impactos de su evento. También rechaza referencias inexistentes, IDs no canónicos y duplicados en estos índices. Las pruebas cubren aristas temporales y causales sin su referencia inversa, entradas colgantes y la omisión de un impacto en el evento correspondiente. Esta capa verifica consistencia del grafo anotado, no la verdad de las relaciones temporales o causales.
## Alcance y continuidad de `parentImpactIds`

La compilación del contexto de obra valida las referencias de impactos progenitores después de reunir los informes de todos los documentos, de modo que el orden de entrada de los informes no altera la resolución de referencias dentro del mismo documento. Cada progenitor debe existir, no puede ser el propio impacto ni repetirse, debe pertenecer al mismo documento y su personaje destino debe coincidir con el personaje fuente del impacto derivado. Las referencias inexistentes y las referencias entre documentos se rechazan: este contrato no dispone de decisiones verificadas de identidad entre capítulos y, por tanto, no convierte IDs locales iguales en continuidad narrativa. Estas comprobaciones aseguran la integridad del grafo anotado, no demuestran causalidad ni precedencia temporal.
## Unicidad de IDs en impactos ambiguos

La auditoría de propagación comprueba la unicidad de `impactId` antes de excluir impactos con estado `ambiguous`. Por tanto, un ID no puede identificar simultáneamente un impacto ambiguo y otro `supported`, ni repetirse entre dos registros ambiguos. La exclusión de registros ambiguos de las métricas y cadenas no elimina su participación en la integridad del espacio de identificadores.
## Conteo de anotaciones con participantes en el puente verbal

La métrica `annotationsWithParticipants` cuenta ahora IDs de anotación distintos, no enlaces candidato-anotación. Una anotación de predicado puede solaparse con más de un candidato verbal superficial; esos enlaces se conservan todos, pero no deben inflar el número de anotaciones. La regresión usa una anotación que abarca dos candidatos en «Ana puede ir.» y verifica que la métrica cuente una sola anotación.
## Resolución inequívoca de marcos por propositionId

La auditoría de relaciones de dependencia ahora rechaza un conjunto de marcos que repite `propositionId`. Las relaciones identifican el marco mediante `propositionId`, no mediante `annotationId`; por ello, si existen varias anotaciones para una misma proposición, seleccionar la última según el orden de entrada sería arbitrario. Se requiere una resolución explícita antes de validar esas relaciones.
## Métricas de participantes dentro del alcance de proposición

Las métricas `participantsLinked`, `unexpressedParticipantsLinked` y `unknownParticipantsLinked` identifican participantes mediante el par `(propositionId, participantId)`. Los IDs de participante son locales al marco: no se fusionan por coincidir entre proposiciones. Si el mismo participante de una proposición tiene varias relaciones sintácticas anotadas, se cuenta una vez en las métricas de participantes, aunque cada relación siga apareciendo en el informe.
## Alcance local de `participantId`

`participantId` identifica un participante dentro de su anotación de marco, no en todo el documento. Por ello, dos proposiciones pueden reutilizar legítimamente el mismo identificador local (por ejemplo, `agent`). La unicidad se valida dentro de cada `annotationId`; los informes y métricas de relaciones usan `(propositionId, participantId)` para distinguirlos. Esto evita rechazar marcos independientes por una colisión de nombres locales.
## Concordancia de participantes con IDs locales

La concordancia entre participantes de eventos y marcos predicativos también respeta el alcance local de `participantId`: la identidad usada para validar duplicados, impedir dobles emparejamientos y marcar participantes no emparejados es `(propositionId, participantId)`. Dos proposiciones pueden reutilizar el mismo ID local sin colisionar. Para conservar compatibilidad, `unmatchedFrameParticipantIds` mantiene los IDs locales (y puede contener repeticiones); `unmatchedFrameParticipantKeys` añade claves JSON inequívocas `[propositionId, participantId]`. El contador de participantes no emparejados usa estas claves compuestas.
## Reutilización de participantes entre acontecimientos

La concordancia evento-marco no impone una relación uno-a-uno global entre participante y acontecimiento. Un mismo participante expresado puede aparecer en varios eventos de una proposición; cada enlace se identifica por `(eventId, propositionId, participantId)`. Solo se evita contar dos veces el mismo participante para el mismo evento. Además, una asociación de evento marcada `ambiguous` se conserva como concordancia ambigua, pero no marca al participante del marco como emparejado confirmado: permanece en la lista de revisión de participantes no emparejados.
