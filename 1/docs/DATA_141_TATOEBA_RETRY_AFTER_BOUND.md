# DATA-141 — límite seguro de Retry-After en Tatoeba

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** límite por adquisición implementado; primera regresión CI aprobada; presupuesto compartido ampliado en DATA-143, CI pendiente  
**Fecha:** 2026-12-02

## Incidencia abordada

El importador respeta el encabezado HTTP `Retry-After` cuando Tatoeba responde `429` o un error transitorio. Antes, un valor excepcionalmente largo podía mantener una ejecución de CI/local esperando más tiempo del límite operativo de la tarea.

## Cambio

- El código actual aplica un presupuesto de espera compartido a toda la adquisición, no un máximo independiente por respuesta.
- El presupuesto predeterminado es `120000 ms` acumulados para todos los reintentos HTTP/timeout de la ejecución.
- Si una respuesta `Retry-After` excede el tiempo restante, la adquisición se bloquea con `retry-budget-exceeded`; no se reintenta antes de la hora indicada.
- Tras agotar el presupuesto, el circuito corta las consultas posteriores a Tatoeba para no multiplicar peticiones inútiles.
- El ensayo ampliado DATA-138 configura `requestTimeoutMs=15000` y `retryBudgetMs=60000`.
- La adquisición queda en estado con error y el orquestador privado bloquea manifiesto/entrenamiento.
- Los errores siguen sin incluir transcripciones.

## Regresión

Las pruebas simulan Tatoeba `HTTP 429` con `Retry-After: 3600` y un presupuesto total agotado por respuestas `503`, y comprueban que no se excede el tiempo permitido ni se envían consultas adicionales tras abrirse el circuito.

## Evidencia CI

Commit de prueba `c1af7143c2d73256961f22f8f8760ecd9898199b`: workflow Área 1 [#47025207567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025207567) finalizó `success`, con type-check/build, suite **1.758/1.758 PASS**, auditoría de paquetes propios, verificación de muestras y preflight. Integración cruzada [#47025207552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025207552) también finalizó `success`.

## Impacto y límites

No cambia filtros de licencia, calidad, procedencia ni el contenido de los corpus. No modifica DATA-30/RUNTIME-30/COMPRENSIÓN-30. El ensayo DATA-138 ya iniciado utiliza el código checkout anterior y no incorpora este límite nuevo; la corrección se validará en ejecuciones posteriores.


## DATA-143 — presupuesto acumulado y circuito abierto

Se corrigió el alcance del límite: DATA-141 limitaba el tiempo por cada respuesta, pero varios `429` sucesivos podían consumir muchos minutos. DATA-143 comparte el presupuesto entre todos los idiomas, licencias y páginas de una adquisición; los timeouts agotados también abren el circuito. El informe conserva presupuesto máximo, usado, restante y estado del circuito.
