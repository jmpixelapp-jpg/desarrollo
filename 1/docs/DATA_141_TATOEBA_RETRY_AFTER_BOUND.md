# DATA-141 — límite seguro de Retry-After en Tatoeba

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** cambio y prueba de regresión publicados; CI pendiente de cierre  
**Fecha:** 2026-12-02

## Incidencia abordada

El importador respeta el encabezado HTTP `Retry-After` cuando Tatoeba responde `429` o un error transitorio. Antes, un valor excepcionalmente largo podía mantener una ejecución de CI/local esperando más tiempo del límite operativo de la tarea.

## Cambio

- Se establece un máximo explícito de espera de `120000 ms` (dos minutos) por respuesta.
- Si el origen exige una espera superior, se aborta esa consulta y se registra el código seguro `retry-after-too-long`.
- No se reintenta inmediatamente antes de la hora indicada por el proveedor.
- La adquisición queda en estado con error y el orquestador privado bloquea manifiesto/entrenamiento.
- Los errores siguen sin incluir transcripciones.

## Regresión

La prueba simula Tatoeba `HTTP 429` con `Retry-After: 3600` y comprueba que solo se realiza una petición, no se espera una hora y el resultado conserva un error explícito que el pipeline puede auditar.

## Evidencia CI

Commit de prueba `c1af7143c2d73256961f22f8f8760ecd9898199b`: workflow Área 1 [#47025207567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025207567) finalizó `success`, con type-check/build, suite **1.758/1.758 PASS**, auditoría de paquetes propios, verificación de muestras y preflight. Integración cruzada [#47025207552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025207552) también finalizó `success`.

## Impacto y límites

No cambia filtros de licencia, calidad, procedencia ni el contenido de los corpus. No modifica DATA-30/RUNTIME-30/COMPRENSIÓN-30. El ensayo DATA-138 ya iniciado utiliza el código checkout anterior y no incorpora este límite nuevo; la corrección se validará en ejecuciones posteriores.
