# Ejecutor secuencial del DAG y contrato de handlers — 0.12.4

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.4  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** implementación en código; 35 pruebas nuevas definidas; ejecución pendiente.

## 1. Propósito

Se añade `executeNarrativeExecutionPlan(input)`, un ejecutor secuencial que recibe un plan ya construido, artefactos iniciales y un mapa explícito de handlers. Ejecuta las etapas en el orden topológico validado, conserva los resultados por productor y solo permite que una etapa consumidora reciba las salidas de los productores indicados en `artifactProviders`.

El ejecutor **no busca ni importa handlers**, no elige extractores, no crea procesos en segundo plano y no persiste resultados. La invocación y la selección de funciones son responsabilidad del caller.

## 2. API pública

Exportada desde `src/index.ts`:

- `executeNarrativeExecutionPlan(input)`
- `ExecuteNarrativeExecutionPlanInput`
- `NarrativeExecutionArtifactInput` y `NarrativeExecutionArtifact`
- `NarrativeExecutionHandler`, `NarrativeExecutionHandlerContext` y `NarrativeExecutionHandlerResult`
- `NarrativeStageExecutionResult` y `NarrativeExecutionRun`
- `NARRATIVE_EXECUTION_RUNNER_VERSION`

Entrada principal:
- `executionId`: identidad no vacía de esta invocación.
- `plan`: salida validada de `createNarrativeExecutionPlan`, con versiones actuales de planner y registry y estado `not-executed`.
- `initialArtifacts`: payloads de los artefactos que aporta el caller.
- `availableExternalDependencies`: confirmación repetida en el momento de ejecutar; no basta con que estuviera marcada en la metadata del plan.
- `handlers`: objeto módulo → función. Solo acepta IDs presentes en el plan.
- `now`: reloj monotónico proporcionado por el caller.
- `isCancellationRequested`: callback opcional de cancelación.
- `allowPartialPlan`: debe ser `true` explícito para ejecutar el subconjunto programable de un plan parcial o bloqueado.
- `maxDurationMs` y `maxPayloadUtf16Units`: límites opcionales, siempre restringidos por los máximos del paquete.

Cada handler recibe un contexto inmutable con el proyecto, documentos, revisiones, etapa, payloads de entrada, dependencias externas reconfirmadas y los métodos `isCancellationRequested()` y `shouldStop()`.

## 3. Flujo de ejecución

1. Valida versión del planificador/registro, estructura, IDs, contratos de las etapas, presupuestos, enlaces artefacto→productor y orden topológico.
2. Crea una copia profunda inmutable del plan antes de invocar código externo; cambios posteriores en el objeto de entrada no alteran la ejecución.
3. Valida el proyecto, documentos y revisiones de cada artefacto inicial; rechaza IDs desconocidos/duplicados, propiedades adicionales y artefactos que el plan no consume.
4. Vuelve a exigir que las dependencias externas de cada etapa programable estén presentes en `availableExternalDependencies`.
5. Recorre las etapas una por una. Un handler ausente produce `unavailable`; un prerrequisito no completado bloquea a su consumidor.
6. Pasa al handler únicamente los artefactos iniciales o los entregados por el productor indicado en `artifactProviders`.
7. Valida todas las salidas antes de almacenarlas. Una salida completa debe contener todos los artefactos declarados por el módulo.
8. Solo después de validar todas las salidas completas, almacena ese lote bajo el ID del productor. Las etapas posteriores nunca reciben una salida parcial, inválida o descartada.
9. Devuelve un registro en memoria con estados, duración, IDs producidos/descartados, advertencias, omisiones y artefactos sanitizados.

El orden es estrictamente secuencial. No existe paralelismo implícito ni se infiere una llamada por cada import interno.

## 4. Sobre de artefacto

Todo artefacto de entrada/salida tiene exactamente:
- `artifactId`
- `projectId`
- `documentRevisions`
- `payload`

Reglas:
- `projectId` debe coincidir con el plan.
- Los artefactos `project` tienen `documentRevisions: {}`.
- Los artefactos `documents` deben identificar exactamente todos los documentos del plan y coincidir con cada revisión.
- Un handler solo puede producir IDs incluidos en `producedArtifacts` de su etapa.
- El caller no puede sustituir una entrada para la que el plan ya asignó un productor.
- Las entradas deben contener cada artefacto requerido sin proveedor; si el payload no se entrega, la etapa queda bloqueada.

El payload se copia y congela de forma recursiva. Se rechazan prototipos no permitidos, símbolos, propiedades adicionales, getters/setters, propiedades no enumerables, arrays dispersos, ciclos, funciones, `undefined`, números no finitos y profundidad/cantidad fuera de límite. La copia evita que un handler modifique los objetos originales del caller o los comparta como estado mutable.

**El ejecutor valida el sobre y la correspondencia declarada de proyecto/revisión; no puede demostrar por sí solo que el contenido del payload proviene realmente del documento.** Esa procedencia semántica debe ser comprobada por el handler/adaptador que construye el artefacto.

## 5. Estados y propagación

Estados de etapa:
- `completed`: el handler devolvió `complete` y todas las salidas declaradas se validaron y almacenaron.
- `partial`: el handler declaró `partial`, explicó advertencias/omisiones y sus salidas se descartaron por completo.
- `blocked`: falta un payload, falla un prerrequisito o una etapa previa no completó.
- `unavailable`: no se suministró handler explícito.
- `failed`: el handler lanzó, devolvió una respuesta inválida o produjo un artefacto no permitido.
- `cancelled`: la cancelación o el deadline impidió continuar; las salidas devueltas en esa etapa se descartan.

Estados del run:
- `complete`: todas las etapas incluidas terminaron completas y no hay módulos omitidos.
- `partial`: hubo resultados completos pero también salidas parciales, etapas bloqueadas/no disponibles/fallidas con progreso previo, o módulos omitidos por el límite del plan.
- `blocked`: no se completó ninguna etapa y la ejecución quedó bloqueada.
- `unavailable`: no hubo handler disponible y no se completó ninguna etapa.
- `failed`: ocurrió un fallo sin resultados completos previos.
- `cancelled`: una cancelación o deadline detuvo la ejecución.

Un módulo downstream solo se ejecuta cuando todos sus prerrequisitos de ejecución/artefactos terminaron en `completed`. Las salidas `partial`, `failed`, `cancelled`, `unavailable` y `blocked` no se propagan.

## 6. Cancelación y duración

El caller proporciona un reloj monotónico y un callback de cancelación; el paquete no crea timers ni depende de APIs del navegador.

- El ejecutor consulta cancelación entre etapas y al volver de cada handler.
- La cancelación queda latched: una señal observada no se deshace aunque el callback después vuelva a devolver `false`.
- `context.shouldStop()` permite al handler consultar cooperativamente la cancelación y el deadline global durante una tarea prolongada.
- Se detecta un handler que retorna después del deadline y se descartan sus salidas.

**Límite duro:** JavaScript no permite interrumpir de forma segura una función arbitraria que no coopera. Si el handler ignora `shouldStop()` o nunca retorna, el ejecutor no puede forzarlo a terminar; el deadline se detecta cuando el handler vuelve. El host debe diseñar handlers por lotes, cooperativos y sin efectos irreversibles antes de retornar.

## 7. Límites de recursos

- 120.000 ms de duración global máxima.
- 5.000.000 unidades UTF-16 de payload por defecto; 25.000.000 máximo.
- 250.000 nodos JSON por run.
- Profundidad JSON máxima: 40.
- 500 artefactos por lote de entrada/salida.
- 500 diagnósticos por handler.
- 2.000 diagnósticos agregados y 1.000.000 unidades UTF-16 agregadas.
- 2.000 unidades UTF-16 por mensaje de diagnóstico.
- 50 etapas por plan (el límite proviene del planificador).

Los límites cubren la copia/validación de payloads y las colecciones declaradas. No constituyen una sandbox para ejecutar código de handlers: el host debe registrar solo funciones confiables y autorizadas.

## 8. Integración del adapter

El adapter 0.12.4 anuncia `narrative-execution-runner.explicit-handler-dispatch` y admite `narrative-execution-run` como nombre de operación en la validación del sobre común. La función tipada `executeNarrativeExecutionPlan` recibe además plan, handlers, artefactos y reloj; validar un `OperationRequest` no ejecuta por sí solo el run.

## 9. Pruebas nuevas

`tests/execution-runner.test.mjs` define **35 pruebas** para ejecución completa, snapshot inmutable del plan, versiones/estructura manipuladas, opt-in parcial, handlers ausentes, orden y productor exacto, propagación de salidas parciales, errores, IDs de salida, proyecto/revisión, artefactos iniciales, payloads JSON malformados, getters y arrays dispersos, congelado de payload, presupuestos, deadline, `shouldStop`, cancelación/latch, reloj no monotónico, diagnósticos y dependencias externas reconfirmadas.

La suite completa define **390 declaraciones en 14 archivos**. Los nombres de pruebas son únicos según la comprobación estática. Son declaraciones escritas; no se afirma que hayan pasado.

## 10. Límites pendientes

- No hay handlers nativos registrados para cada extractor; el host debe suministrar funciones explícitas.
- No hay persistencia, reanudación tras reinicio, historial durable ni recuperación de proceso.
- No hay cache, invalidación, concurrencia ni backpressure.
- No se mide coste de CPU/memoria por extractor; solo se registran tiempos aportados por el reloj.
- No se verifica semántica, evidencia o procedencia del payload más allá de su sobre/proyecto/revisión.
- El deadline es cooperativo: no puede matar un handler no cooperativo.
- La ejecución sigue pendiente de typecheck/build y pruebas runtime con TypeScript 5.9.x.

## 11. Verificación

No se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`. El paquete requiere TypeScript `^5.9.3`; el global disponible es 5.8.3. El entorno no pudo resolver `github.com` para obtener un checkout reproducible y dependencias. Se revisaron estáticamente exports, capacidades, IDs de módulos/artefactos, referencias de productor, topología, límites y recuentos. Esta revisión no equivale a compilar ni ejecutar.

## 12. Versiones y archivos

- Paquete/adaptador: `0.12.4`.
- Registro: `0.2.0`.
- Planificador: `0.2.0`.
- Ejecutor: `0.1.0`.
- Contrato común: `1.0.0`, sin cambios.
- Nuevo: `src/execution-runner.ts`, `tests/execution-runner.test.mjs`.
- Modificados: `src/index.ts`, `src/adapter.ts`, `package.json`, `tests/extractor-registry.test.mjs`.
- Estado, plan, backlog y bitácora actualizados en la misma tanda.


## 13. Handlers nativos incorporados en 0.12.5

La siguiente entrega agregó siete handlers de primera parte en `src/built-in-handlers.ts` y 11 pruebas de integración en `tests/built-in-handlers.test.mjs`. La lista incluye el adaptador canónico documental, menciones de entidades, menciones descriptivas, cláusulas relativas, sujeto compartido, elipsis verbal y sujeto implícito.

API: `getBuiltInNarrativeHandlerModuleIds()`, `getBuiltInNarrativeHandlers(ids)` y `getUnavailableBuiltInNarrativeHandlerModuleIds()`. Los handlers no se ejecutan automáticamente: el caller selecciona IDs, crea el plan, aporta artefactos y los entrega al ejecutor secuencial.

Quedan fuera por dependencias no resueltas los perfiles descriptivos revisados, el proveedor de pronombres, el adaptador de libro y el adaptador EPUB. Consultar `docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.5.md` para los contratos de payload y los casos de integración.

La suite completa pasa a 401 declaraciones en 15 archivos, pero ninguna fue ejecutada. El typecheck/build en TypeScript 5.9.x también sigue pendiente.


## 14. Integración de libro, EPUB y referencias pronominales en 0.12.6

El conjunto nativo de handlers evolucionó de siete a diez módulos (versión 0.2.0):
- `canonical-book-adapter` consume modelo de libro y modelos documentales por referencia; genera snapshots en orden editorial y estructura del libro.
- `canonical-epub-import-adapter` consume el envelope `{ status, result }` de `buildCanonicalEpubImport` de Área 1 y llama a `adaptCanonicalEpubImport`; conserva snapshots del spine, referencias XHTML, page breaks y separadores globales.
- `pronoun-antecedents` consume referencias explícitas unresolved del proveedor `explicit-pronoun-reference-provider`; valida su evidencia y devuelve candidatos no confirmados, no detección desde texto crudo.

El único módulo que sigue sin handler nativo es `reviewed-descriptive-references`, por necesitar perfiles aprobados por humanos y snapshots históricos verificables.

La suite completa pasa a 410 declaraciones en 15 archivos; `tests/built-in-handlers.test.mjs` contiene 20 casos. Ninguna se ejecutó y typecheck/build siguen pendientes. La integración en código no sustituye una prueba runtime entre el productor de Área 1 y el adaptador de Área 2.

Consultar `docs/INTEROPERABILIDAD_LIBRO_EPUB_Y_PRONOMBRES-0.12.6.md` para entradas, salidas, dependencias y límites de cada handler.
