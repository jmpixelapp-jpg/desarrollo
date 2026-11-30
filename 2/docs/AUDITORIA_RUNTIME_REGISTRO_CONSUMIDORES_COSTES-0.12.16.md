# Auditoría runtime del registro, consumidores y costes — 0.12.16

**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.16  
**API:** `buildNarrativeRuntimeAudit({ runs })`  
**Auditoría:** 0.1.0; contrato de informe 1.0.0  
**Registro:** 0.3.0  
**Contrato de integración:** 1.0.0, sin cambios

## 1. Objetivo

Convertir el registro descriptivo en un mapa consultable de flujos: qué módulos producen cada artefacto, qué módulos lo consumen, qué productor debe escoger el caller cuando existen alternativas y qué dependencias externas necesita cada módulo. Completar la auditoría de recursos usando exclusivamente mediciones reales ya emitidas por el runner.

## 2. Qué construye

- Inventario de los módulos registrados, versión, operación y rol.
- Modo del handler: incorporado de primera parte o inyectado por el caller. Es una propiedad del ensamblaje del paquete, no una afirmación de que el caller ya haya proporcionado el handler en una ejecución concreta.
- Mapa inverso productor → artefactos → consumidores, derivado de `requiredArtifacts` y `producedArtifacts`.
- Dependencias de implementación, prerequisitos de ejecución y dependencias externas en campos separados.
- Artefactos de entrada sin productor interno, outputs sin consumidores registrados y artefactos con varios productores alternativos.
- Agregación por módulo de duración, estados, cantidad de artefactos y unidades UTF-16 de payload de ejecuciones observadas.

## 3. Interpretación de proveedores

| Modo | Significado |
|---|---|
| `caller-or-external-input` | El registro no declara productor interno; el caller debe suministrar el artefacto o conectarlo desde fuera. |
| `single-registered-producer` | Existe un único productor registrado. |
| `select-one-registered-producer` | Hay productores alternativos; el caller/plan debe seleccionar uno. No significa que deban ejecutarse todos ni que haya un fallo. |

Los consumers se calculan desde las declaraciones `requiredArtifacts`, no desde imports de TypeScript. Los imports auxiliares siguen siendo `implementationDependencies`; no se convierten en etapas DAG. Las dependencias externas se enumeran aparte.

## 4. Medición de costes

El parámetro opcional `runs` admite hasta 1.000 informes de ejecución, con un máximo de 50 etapas por informe. Cada informe debe declarar `registryVersion` igual a la versión del registro auditado; se rechazan las muestras de otra versión para evitar mezclar mediciones incompatibles. Solo se agregan los campos numéricos de las etapas:

- observaciones y recuentos por estado (`completed`, `partial`, `blocked`, `unavailable`, `failed`, `cancelled`);
- duración total/media/máxima en milisegundos, según el reloj monotónico suministrado al runner;
- total de artefactos de entrada y unidades UTF-16 de sus payloads;
- total de artefactos de salida validados y unidades UTF-16 de sus payloads.

Los módulos sin observaciones tienen `observationCount: 0`: sus ceros no son mediciones de rendimiento. Para comparar módulos se deben reunir suficientes ejecuciones representativas, separadas por tamaño de libro/segmento, operación, configuración y tipo de handler. No se calcula CPU, memoria residente, GPU, tokens de modelo ni coste económico porque el runner actual no mide esas magnitudes.

La función no ejecuta handlers, no inicia trabajos, no usa reloj ni red, no almacena muestras y no copia texto, excerpts, IDs de proyecto/documento/ejecución ni mensajes de error. Agrega solo números de las etapas proporcionadas por el caller. El caller controla la ventana de observación y la retención de los informes fuente.

## 5. Validación y límites

- Entrada, informes, etapas y arrays deben ser objetos de datos simples y arrays densas.
- Se rechazan getters, arrays dispersas, propiedades adicionales en arrays, estados desconocidos, módulos desconocidos, módulos duplicados dentro de una ejecución y contadores/duraciones inválidos.
- Los contadores agregados deben permanecer en el rango entero seguro; las duraciones agregadas deben ser finitas.
- El reporte no autentica que los informes provengan criptográficamente del runner. El caller debe aportar ejecuciones de confianza. La inspección de objetos JavaScript activos no es un sandbox frente a Proxy con traps; se recomienda suministrar datos simples derivados de JSON.
- Los resultados son métricas observadas, no predicciones ni benchmarks sintéticos.

## 6. Pruebas

La suite específica cubre mapa estático y orden determinista, modos de handler, consumidores/proveedores, entradas externas, agregación de muestras con estados distintos, privacidad de campos no numéricos, idempotencia, módulos/estados desconocidos, valores fuera de rango, duplicados, arrays dispersas, getters y límites de lote.

## 7. Próximo paso

Conectar el informe con una fuente de ejecuciones reales del host y recolectar benchmarks reproducibles por perfil de libro/operación. No habilitar extractores heurísticos nuevos ni marcar idiomas como validados sin corpus gold y métricas de precisión/recobrado.


## 8. Verificación CI del paquete 0.12.16

Commit de código/pruebas: `4119821c81e80a2508d2d3d8c75d77d7065699e1`.

- CI específica [Área 2→3 #46478568912](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478568912): typecheck/build aprobados; Área 2 507/507; Área 3 937/937; integración 14/14; workflow success.
- CI global [1→2→3 #46478569065](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478569065): bloqueada por fallos TS2339 en `1/src/language-evidence-sentence-segmentation.ts` relativos a propiedades de `LanguageEvidenceResult`/`LanguageEvidenceFailure`. Se detuvo antes de ejecutar las suites. No se tocó `1/**` ni se atribuye el fallo a Área 2.


## 9. Resultado de la matriz global 1→2→3

Snapshot documentado `8e51192150a13ff1c4620f57efdfa62525a05a6c`: el workflow global [#46478971457](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478971457) ejecutó typecheck/build de las tres áreas con éxito. Las suites fueron Área 1 **570/571**, Área 2 **507/507**, Área 3 **937/937**; la E2E global pasó **20/20**. El único fallo está en `1/tests/language-evidence-sentence-segmentation.test.mjs:211`, prueba de locale `und`, que esperaba una advertencia que no apareció. El problema pertenece a Área 1 y se deja intacto.
