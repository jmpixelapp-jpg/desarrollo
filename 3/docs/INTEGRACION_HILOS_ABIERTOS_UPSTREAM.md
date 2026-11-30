# Integración de evaluaciones de hilos abiertos del motor anfitrión

**Versión:** 0.1.0  
**Área propietaria del consumidor:** Carpeta 3 (calidad literaria)  
**Productor:** `base de datos/Motor-Literario/typescript/src/narrative-open-thread-audit.ts`

## Objetivo y límite de propiedad

El motor anfitrión ya agrupa evidencias explícitas de preguntas, conflictos, objetivos, promesas, amenazas, compromisos, objetos y misterios. Su auditoría clasifica cada hilo como `possible-resolution`, `partial-resolution`, `contradictory-evidence`, `unresolved-candidate` o `insufficient-evidence`.

Carpeta 3 no vuelve a detectar ni agrupar esos hilos. El módulo `narrative-open-thread-finding-adapter.ts` es exclusivamente un puente de salida: convierte evaluaciones existentes en hallazgos editoriales compatibles con la taxonomía local.

La auditoría `narrative-subplot-audit.ts` de Carpeta 3 mantiene una responsabilidad distinta: analiza eventos tipados de trayectoria (`introduced`, `advanced`, `paused`, `resumed`, `resolved`, etc.) cuando se dispone de eventos cronológicos explícitos. No se sustituye ni se fusiona con el productor anfitrión.

## Contrato de entrada

El adaptador consume el DTO serializable `NarrativeOpenThreadAuditResult`:

- `assessments[]`: `threadId`, `kind`, `label`, `status`, cinco grupos de evidencia por rol, órdenes de capítulo, conclusión, limitaciones y `reviewStatus: candidate`.
- `status`: `complete` o `limit-reached`.
- `inspectedThreads`: número de hilos inspeccionados.

El tipo local `UpstreamOpenThreadAuditReport` refleja el resultado público sin importar código privado del productor. La evidencia upstream no incluye `projectId`; el adaptador solo añade ese dato después de validar el documento, revisión, offsets y extracto exacto frente al `DocumentSnapshot` solicitado.

## Mapeo editorial

| Estado upstream | Categoría | Severidad | Interpretación |
|---|---|---|---|
| `possible-resolution` | `plot-coherence` | info | Posible resolución para revisión; no confirma satisfacción |
| `partial-resolution` | `unresolved-arc` | info | Cierre parcial o alcance mixto |
| `contradictory-evidence` | `plot-coherence` | moderate | Evidencia contradictoria/reapertura que requiere revisión |
| `unresolved-candidate` | `unresolved-arc` | info | No se aportó resolución; no equivale a abandono |
| `insufficient-evidence` | `open-thread` | info | Evidencia insuficiente para evaluar el cierre |

Todos los hallazgos conservan `status: candidate` y `reviewState: unreviewed`. No se promueven automáticamente a observaciones de coherencia global.

## Validaciones y cobertura

- Identidad de hilo única por informe.
- Límite de 10.000 evaluaciones.
- Tipos, estados, revisión y metadatos de capítulo validados.
- Cada grupo de evidencia debe ser una lista y cada elemento debe coincidir exactamente con el snapshot actual.
- Se rechaza evidencia obsoleta, de otro documento/revisión o con extracto alterado.
- Evidencias repetidas en más de un rol se consolidan por rango y extracto, sin borrar los recuentos por rol del impacto.
- Evaluaciones inválidas se omiten y producen estado `partial`.
- `limit-reached` upstream produce estado `partial` y una omisión explícita.
- Se preservan las limitaciones declaradas por la fuente y se agregan límites propios del adaptador.

## Secuencia de integración

1. El productor anfitrión agrupa hilos y clasifica evidencias.
2. El llamador resuelve el snapshot exacto que corresponde a la evaluación.
3. `adaptNarrativeOpenThreadReportToEditorialFindings` valida y adapta el resultado.
4. El lote editorial recibe candidatos trazables, no diagnósticos confirmados.
5. El escritor revisa y acepta, descarta o marca deliberadamente abierto cada hallazgo.

## No incluido

- Descubrimiento automático de promesas, misterios o preguntas.
- Agrupación semántica de evidencias.
- Inferencia de abandono por ausencia de resolución.
- Confirmación de que una resolución es verdadera, suficiente o satisfactoria.
- Reescritura del manuscrito.
- Modificaciones al productor anfitrión.

## Pruebas

`3/tests/narrative-open-thread-finding-adapter.test.mjs` cubre estados, promesas, resolución parcial, contradicciones, evidencia multirol, snapshot/revisión, stale, límites, truncamiento, duplicados, inmutabilidad y no promoción automática.


## Validación CI del adaptador de hilos abiertos — snapshot de código `82c06f2133f54f2a6d01efd55bed335507f09f1f`

- Área 3 #46500572172: **success**; typecheck/build y **1.004/1.004 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46500572128: **success**; Área 2 546/546, Área 3 1.004/1.004 y 15/15 pruebas de integración.
- Integración global 1→2→3 #46500572220: **success**; Área 1 611/611, Área 2 546/546, Área 3 1.004/1.004 y E2E 21/21.
- La primera ejecución detectó tres errores TS7006/TS7053 en la validación del DTO. Se tiparon explícitamente las colecciones y el estado indexado; el snapshot corregido superó typecheck, build y las tres integraciones.


## Conexión al executor snapshot-first — 2026-11-30

Se expone la operación explícita `narrative-open-thread-findings`. Recibe el informe ya agrupado por el productor mediante `request.options.report` y lo transforma con `adaptNarrativeOpenThreadReportToEditorialFindings`.

- El handler resuelve exactamente un snapshot y valida cada evidencia contra documento, revisión, offsets y extracto.
- Los resultados se conservan como candidatos `candidate/unreviewed`; no confirma cierre, abandono u olvido.
- Un informe upstream `limit-reached` o evaluaciones omitidas por evidencia inválida producen estado `partial`, con advertencias/omisiones propagadas.
- Se añadieron cuatro pruebas de ejecución: candidato trazable, límite upstream, evidencia obsoleta y ausencia de informe.
- **Límite de integración:** el proveedor de contexto de Carpeta 2 actualmente no declara un campo de hilos abiertos en su payload público. Por eso el handler requiere el DTO explícito en `options.report`; no afirma que el productor se invoque automáticamente ni modifica Carpeta 2.


### Cancelación del executor

Antes de adaptar el informe, el handler consulta `handlerContext.throwIfCancelled()`. Una solicitud cancelada no empieza trabajo editorial adicional; se mantiene el control de cancelación y deadline del executor anfitrión.


## Evidencia de ejecución integrada — 2026-11-30

- Operación de Área 3 conectada al executor y catálogo público.
- Suite Área 3: 1.012/1.012 aprobadas; typecheck/build correctos.
- Integración 2→3: Área 2 555/555, Área 3 1.012/1.012 y pruebas de integración 15/15.
- Matriz global 1→2→3 en el snapshot previo al guard de cancelación: Área 1 631/631, Área 2 555/555, Área 3 1.012/1.012, E2E 21/21.
- La operación recibe `options.report` de forma explícita. El proveedor público actual de Área 2 aún no declara este informe; el acoplamiento automático no está completado.
