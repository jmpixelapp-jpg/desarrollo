# Planificador DAG narrativo y disponibilidad de artefactos — 0.12.3

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.3  
**Registro de módulos:** 0.2.0  
**Planificador:** 0.1.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** implementación en código; 23 pruebas nuevas definidas; ejecución pendiente.

## 1. Objetivo y límite

Se incorpora un planificador determinista y acotado para describir el orden de las etapas solicitadas, comprobar artefactos/dependencias declarados y preparar presupuestos efectivos.

**Es un planificador, no un ejecutor.** No llama extractores, no lee ni modifica manuscritos, no persiste resultados, no confirma afirmaciones y no declara que una etapa se haya completado.

API pública:
- `createNarrativeExecutionPlan(input)`
- `NarrativeExecutionPlanInput`
- `NarrativeAvailableArtifact`
- `NarrativeExecutionPlan`
- `NarrativeExecutionPlanStage`
- `NARRATIVE_ARTIFACT_SCOPES`
- Límites `DEFAULT_NARRATIVE_PLAN_STAGES`, `MAX_NARRATIVE_PLAN_STAGES`, `MAX_NARRATIVE_PLAN_MODULE_IDS`, `MAX_NARRATIVE_PLAN_ARTIFACTS` y `MAX_NARRATIVE_PLAN_DOCUMENTS`.

La entrada pública se exporta desde `src/index.ts`. El adaptador anuncia `narrative-execution-planner.dag-plan-only` y admite el nombre de operación `narrative-execution-plan` para validación de solicitudes.

## 2. Modelo de dependencias

Se separan tres relaciones:

1. **implementationDependencies:** imports/helpers reutilizados dentro de una llamada. No generan una etapa ni fuerzan a ejecutar el módulo importado. Por ejemplo, varios extractores invocan internamente `discoverEntityMentions`; no se debe programar otra etapa de menciones por ese solo hecho.
2. **executionPrerequisites:** dependencia explícita cuyo resultado debe existir antes de ejecutar el módulo. Es la única relación que expande automáticamente el cierre de módulos.
3. **artifactPrerequisites:** aristas derivadas cuando un módulo solicitado produce un artefacto requerido por otro módulo solicitado.

No se infiere una dependencia de ejecución a partir de un import de código.

## 3. Artefactos, proyecto y revisión

El registro 0.2.0 declara `requiredArtifacts` y `producedArtifacts` por módulo. Se publican 24 IDs con alcance `project` o `documents` en `NARRATIVE_ARTIFACT_SCOPES`.

Cada `availableArtifacts` incluye:
- `artifactId`: ID registrado.
- `projectId`: debe coincidir exactamente con el proyecto solicitado.
- `documentRevisions`: mapa documento → revisión; vacío solo para artefactos de alcance de proyecto.

La solicitud incluye `projectId`, `documentIds` y un mapa exacto `documentRevisions`; no puede faltar ni sobrar un documento en ese mapa.

Validaciones:
- Los artefactos de proyecto no pueden declarar revisiones documentales.
- Los artefactos documentales deben cubrir todos los `documentIds` solicitados.
- Cada revisión debe ser entero seguro no negativo y coincidir con `documentRevisions` de la solicitud.
- No se aceptan IDs desconocidos ni duplicados.

**Frontera de confianza:** el planificador valida los metadatos declarados por el caller, pero no inspecciona el payload ni certifica por sí mismo la procedencia real del artefacto. El futuro ejecutor/adaptador debe verificar que esos metadatos describen el contenido efectivamente entregado.

## 4. Resolución de proveedores de artefactos

Para un artefacto requerido que el caller no declaró disponible:

- Si exactamente un módulo seleccionado lo produce, se genera una arista automática desde ese productor al consumidor.
- Si más de un módulo seleccionado lo produce, el consumidor queda bloqueado por ambigüedad y se informa la lista de proveedores.
- El caller puede resolverla con `artifactBindings: { artifactId: moduleId }`; el proveedor debe estar seleccionado y producir ese artefacto.
- Si no hay proveedor seleccionado, el artefacto queda como faltante. El planificador **no incluye módulos productores por iniciativa propia**.

Ejemplo de solapamiento: `canonical-document-adapter`, `canonical-book-adapter` y `canonical-epub-import-adapter` pueden entregar el conjunto de snapshots documentales. Si se seleccionan varias rutas para la misma entrada, el consumidor debe elegir explícitamente cuál produce el artefacto que usará.

## 5. Orden, presupuesto y estados

- Cierre transitivo de `executionPrerequisites`.
- Orden topológico por dependencias de ejecución y artefactos.
- Desempate determinista según el orden estable del registro.
- Máximo 50 módulos solicitados, 50 etapas, 1.000 documentos y 500 artefactos/declaraciones externas.
- `maxStages`: 25 por defecto, 50 máximo. El plan informa los módulos omitidos por límite.
- `budgetOverrides`: solo claves declaradas en el máximo del módulo, enteros positivos y nunca por encima del máximo; los valores efectivos quedan visibles en cada etapa.

Estados:
- Etapa `schedulable`: sus artefactos y dependencias declarados están disponibles ahora o quedarían disponibles tras productores previos programables.
- Etapa `blocked`: faltan artefactos/dependencias, existe proveedor ambiguo o una etapa previa está bloqueada.
- Plan `schedulable`: todas las etapas incluidas son programables y no hay omisiones.
- Plan `partial`: existe alguna etapa programable y al menos una etapa bloqueada u omitida.
- Plan `blocked`: ninguna etapa incluida puede programarse.

Toda respuesta incluye `executionState: "not-executed"`. Una etapa programable no es un resultado ejecutado.

## 6. Pruebas nuevas

`tests/execution-planner.test.mjs` define 23 pruebas para:
1. Orden determinista e independencia del orden de solicitud.
2. No convertir imports internos en etapas.
3. Bloqueo por artefactos faltantes.
4. Proveedor de referencias pronominales externo y explícito.
5. Entrada EPUB canónica con contrato/productor disponible.
6. Tope `maxStages` y omisiones.
7. Reducciones de presupuesto acotadas.
8. IDs desconocidos y duplicados.
9. Identificadores y presupuestos globales fuera de rango.
10. Overrides para módulos no solicitados y límites desconocidos.
11. Aislamiento de proyecto y no mutación de entrada.
12. Diferencia entre plan programable y ejecución completada.
13. Orden del adaptador documental antes del extractor consumidor.
14. Bloqueo por múltiples proveedores posibles.
15. Selección explícita del proveedor.
16. Bindings inexistentes o innecesarios.
17. Campos opcionales nulos.
18. Artefacto de otro proyecto.
19. Artefacto que no cubre todos los documentos.
20. Alcance de proyecto frente a alcance documental.
21. Rechazo de artefacto de revisión anterior.
22. Mapa exacto de revisiones por documento.

La suite total queda en **353 declaraciones de prueba distribuidas en 13 archivos**. Son pruebas definidas, no pruebas aprobadas.

## 7. Limitaciones pendientes

- No ejecuta ni mide duración/coste real.
- No implementa concurrencia, cancelación, backpressure, caché ni invalidación por revisión.
- No certifica el contenido real ni su procedencia; solo valida los IDs, el proyecto y las revisiones declaradas.
- Los módulos productores deben seleccionarse expresamente; no se ejecutan automáticamente.
- El inventario de módulos no contiene hoy dependencias de ejecución explícitas independientes de artefactos; los enlaces actuales surgen de artefactos compartidos.
- No existe todavía un consumidor que tome este plan y ejecute las funciones de extracción.

## 8. Verificación

No se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`. El contenedor tiene Node 22.16.0, pero TypeScript global 5.8.3 mientras el paquete exige `^5.9.3`; además, no pudo resolver `github.com` para obtener el checkout/dependencia requerida. Se revisaron estáticamente imports, exports, IDs, dependencias, capacidades, scopes de artefactos, topes y nombres de prueba. Esto no equivale a compilación ni ejecución.

## 9. Archivos

- Nuevo `src/execution-planner.ts`.
- Nuevo `tests/execution-planner.test.mjs`.
- Modificados `src/extractor-registry.ts`, `src/adapter.ts`, `src/index.ts`, `package.json`, `tests/extractor-registry.test.mjs`, `tests/execution-planner.test.mjs`.
- Estado, plan, bitácora y backlog técnico actualizados en esta misma tanda.
