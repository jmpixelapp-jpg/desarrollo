# Mapa de consumidores runtime y contabilidad de ejecución — 0.12.16

**Área:** 2 — Inteligencia Narrativa  
**Versión del paquete:** 0.12.16  
**Registro:** 0.3.0 (13 módulos)  
**Planificador:** 0.2.0  
**Ejecutor:** 0.3.0  
**Contrato transversal:** 1.0.0, sin cambios  
**Estado:** IMPLEMENTADO Y VALIDADO por CI de build, suites unitarias e integración 2→3 y 1→2→3 para el código ffbb1a9117565314ce2cc1bd1d85ea88118716c9 y la documentación del snapshot 002f63437edf03d621935a04b5eed444d6d64f93.

## 1. Hallazgo y objetivo

El registro describía 13 módulos, pero no había una salida única que relacionara cada módulo con sus productores/consumidores de artefactos, el tipo de handler disponible, su estado en un plan concreto y la telemetría real de su etapa. Además, el runner podía devolver `failed` o `cancelled` sin que el informe distinguiera claramente entre una etapa que nunca invocó el handler y otra que sí lo invocó y después falló.

Este avance añade una auditoría determinista de consumidores runtime y hace explícita la invocación del handler. No ejecuta extractores ni modifica la planificación de dependencias.

## 2. Inventario verificado contra el código

El registro vigente tiene **13 descriptores**:

- **9 extractores narrativos:** recurrencia literal de afirmaciones, menciones de entidades, menciones descriptivas, referencias descriptivas revisadas, antecedentes pronominales, cláusulas relativas, sujeto compartido, elipsis verbal y sujeto implícito.
- **4 adaptadores de entrada:** documento canónico, libro canónico, importación EPUB y auditoría de extracción por dominio.

El mapa por defecto expone **12 handlers first-party**. El adaptador de auditoría de dominio no aparece en ese mapa: exige que el anfitrión inyecte la función auditora y confirme la dependencia externa `narrative-domain-extraction-audit.host-function`. Por ello se clasifica como `host-injected`, no como handler inexistente en términos absolutos. La presencia de esa dependencia declarada tampoco autentica al proveedor anfitrión.

La función histórica `getUnavailableBuiltInNarrativeHandlerModuleIds()` informa qué módulos no tienen handler dentro del mapa first-party; su resultado no debe interpretarse por sí solo como indisponibilidad del sistema cuando existe una ruta de inyección externa.

## 3. API nueva

Se exporta `createNarrativeRuntimeConsumerAudit({ plan?, run? })` desde `src/runtime-consumer-audit.ts`.

- Sin argumentos: genera el mapa estático completo del registro.
- Con `plan`: incorpora módulos solicitados/incluidos/omitidos, estados schedulable/blocked y bindings de artefactos elegidos por el DAG.
- Con `plan` y `run`: añade el resultado real de cada etapa y las mediciones producidas por el runner. La ejecución debe pertenecer al mismo plan, proyecto, registro y versión de runner.

La salida contiene una fila por descriptor y un flujo por artefacto conocido. Para cada artefacto enumera sus productores registrados, consumidores declarados, scope, posibles proveedores múltiples, productor seleccionado en el plan y consumidores cuyo input falta o procede del caller.

En cada módulo se mantienen separadas estas relaciones:

1. `implementationDependencies`: reutilización de código/imports. No crea por sí sola una etapa del DAG.
2. `executionPrerequisites`: dependencia explícita entre etapas.
3. `requiredArtifacts` y `producedArtifacts`: aristas de datos que conectan productores y consumidores.

## 4. Diferencia entre plan, disponibilidad e invocación

El informe conserva dimensiones separadas para no convertir una intención en una ejecución:

- `handlerProvision`: `first-party`, `host-injected` o `caller-supplied`; describe cómo se espera proporcionar el handler, no si ya corrió.
- `planStatus`: `not-planned`, `not-requested`, `omitted`, `blocked` o `schedulable`.
- `executionStatus`: estado emitido por el runner para esa etapa; solo aparece al suministrar un run.
- `runtime.handlerInvoked`: booleano explícito que indica si se llamó realmente al handler.

`handlerInvoked` permanece en false para bloqueos, ausencia de handler y cancelaciones anteriores a la llamada. Pasa a true cuando la llamada comienza, incluso si el handler lanza una excepción o si la salida se rechaza después por validación. Así, un estado failed no se confunde con un módulo que nunca se ejecutó.

## 5. Costes que sí se miden

El runner 0.3.0 devuelve mediciones por etapa que el nuevo informe agrega para el run suministrado:

| Métrica | Definición |
|---|---|
| `durationMs` | Tiempo transcurrido esperando al handler, medido con el reloj monotónico entregado por el caller |
| `inputArtifactCount` | Artefactos de entrada sanitizados entregados al handler |
| `inputPayloadUtf16Units` | Unidades UTF-16 de claves y cadenas en los payloads de entrada |
| `validatedOutputArtifactCount` | Artefactos de salida validados antes de aceptar el resultado de la etapa |
| `validatedOutputPayloadUtf16Units` | Unidades UTF-16 de claves y cadenas en los payloads de salida validados |
| `producedArtifactIds` / `discardedArtifactIds` | Identificadores aceptados o descartados por la etapa |

El resumen suma estas métricas solo con los datos disponibles en el run. No inventa estimaciones cuando falta una medición.

## 6. Pruebas y límites

Se cubren: cardinalidad del registro (13), correspondencia de handlers (12 first-party y 1 host-injected), determinismo e inmutabilidad del informe, flujos con varios productores, bindings de entrada por caller, etapa bloqueada, mediciones de una ejecución, etapa sin handler, identidad plan/run y consistencia entre invocación y coste.

Límites explícitos:

- `durationMs` no separa CPU de I/O ni mide tiempo interno por suboperación.
- Los tamaños UTF-16 no son bytes, memoria residente ni tokens.
- No se miden CPU, RAM, GPU, consumo energético ni coste monetario.
- El informe no persiste ni agrega telemetría entre sesiones; describe solo el run recibido.
- No acredita la autenticidad del handler o productor host-injected.
- La cobertura de artefactos/spans no demuestra exhaustividad semántica de un extractor.
- El registro de idioma sigue reflejando el alcance declarado por cada módulo; no amplía soporte real ni lo extrapola a 30 idiomas.

No se cambió `CONTRATO_INTEGRACION.md`, no se importó código de las áreas 1 o 3 y el trabajo permanece dentro de `2/**`.

## 7. Validación

La prueba local/CI del mismo commit debe confirmar typecheck, build y la suite completa del paquete. Las ejecuciones de integración 2→3 y 1→2→3 deben comprobar además que el nuevo campo de telemetría es compatible con los consumidores existentes. Se anotará aquí el SHA probado y los enlaces de CI al finalizar.


## 8. Resultado final de CI — 2026-11-30

- Workflow Área 2→3 [run #1033](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46471613739): typecheck/build correctos; Área 2 505/505, Área 3 899/899, integración específica 14/14.
- Workflow global 1→2→3 [run #1256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46471613758): typecheck/build de las tres áreas correctos; Área 1 543/543, Área 2 505/505, Área 3 899/899, integración global 20/20.
- Ambos workflows finalizaron en success sobre el PR #73 contra main. Commit verificado: 222d17551d65cc2ddfbf0c12e22239d1ad753b98. El diff del PR contiene solo rutas 2/**.

### Incidencia transitoria observada

Una ejecución intermedia (#1026) registró un fallo en el test 85 de Área 3, en 3/tests/character-development-audit.test.mjs:187 (la función evidence no encontró el fragmento esperado). El código y los tests de 3 no cambiaron dentro de este PR; la siguiente ejecución (#1033) pasó 899/899. Se deja constancia de la discrepancia sin intervenir en 3/** ni ocultar el primer resultado.


## 9. Estado de CI en la base más reciente de main — 2026-11-30

- Área 2→3, run #1038 [CI](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46472023771): build/typecheck correctos; Área 2 505/505; integración 14/14; la suite de Área 3 falló 1/903 en 3/tests/character-memory-audit.test.mjs:212.
- Global 1→2→3, run #1256 [CI](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46472023741): build/typecheck correctos; Área 1 543/543; Área 2 505/505; Área 3 902/903 (un fallo en el mismo test); integración global 20/20.
- La ejecución anterior sobre el snapshot de main 62e413, run #1033, pasó Área 3 899/899. La ejecución actual integra main 06b156a0e593a1329839e6d58dc3418b055e5958 con 903 pruebas. El fallo actual está fuera de los 15 archivos modificados por este PR y no se tocó 3/**.

El plan de Área 2 queda validado en su alcance: el paquete compila, sus 505 pruebas pasan y la integración 2→3 termina 14/14. El PR se mantiene abierto hasta resolver la prueba ajena de Área 3 o confirmar un nuevo snapshot base estable.


## 10. Cierre final de CI — 2026-11-30

- Área 2→3, run #1052 [CI](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46472643425): typecheck/build correctos; Área 2 505/505, Área 3 904/904, integración 14/14.
- Global 1→2→3, run #1275 [CI](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46472643462): typecheck/build correctos; Área 1 543/543, Área 2 505/505, Área 3 904/904, integración global 20/20.
- Ambos workflows finalizaron en success. Snapshot de código/documentación verificado: a26127d4ccd5150c88630d556739c204d87f42e2. El diff del PR contiene exclusivamente 15 archivos bajo 2/**.

La ejecución intermedia #1038/#1256 había mostrado un fallo en un test de memoria de Área 3 en una base main anterior. En el siguiente snapshot de main, sin cambios a 3/** por parte de este PR, las suites volvieron a pasar (904/904). Se conserva la incidencia en el historial para trazabilidad; no queda como bloqueo actual.


## 11. Confirmación de última CI — 2026-11-30

- Área 2→3 run #1062 [CI](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46473010691): build/typecheck correctos; Área 2 505/505; Área 3 905/905; integración 14/14.
- Global 1→2→3 run #1285 [CI](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46473010645): build/typecheck correctos; Área 1 543/543; Área 2 505/505; Área 3 905/905; integración global 20/20.
- Los dos workflows finalizaron en success sobre el snapshot 7d06f8bba1f331f5b2ccc0e4ca2ec73ffb520e84.

Las fallas de Área 3 registradas en matrices intermedias no se reprodujeron en esta última ejecución. No se modificó 3/**; todos los checks de la matriz más reciente pasaron.
