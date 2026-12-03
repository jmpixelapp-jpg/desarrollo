# DATA-138 — reejecución controlada con protecciones DATA-141/142 y pipeline DATA-140

**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha:** 2026-12-02  
**Estado actual:** dos intentos temporales cerrados; DATA-146 validado por CI; reejecución masiva pendiente

## Motivo de la reejecución

El primer intento de DATA-138 usó el commit `f9d2b8c1b13c6421b35a24305df5fe130ff98206`, anterior al límite de `Retry-After` agregado en DATA-141 y a la telemetría por página de DATA-142. El workflow asociado `#47024043423` continúa reportado como `in_progress`, pero los registros recuperables no avanzan más allá del inicio del proceso de ingesta. No se declara su causa exacta ni se cuentan datos de ese runner.

## Estado de ejecuciones

El primer intento `#47024043423` terminó `cancelled` al introducir la protección de concurrencia. El segundo, `#47026061185`, terminó `failure`: adquirió temporalmente 115.414 registros, 30/30 idiomas, cero errores de API, pero el lector streaming rechazó un registro árabe (`invalidFields: [text]`) en la línea 3.319 porque el texto tenía espacios periféricos que el importador previo permitía y el lector no. El corpus y el perfil estaban en `RUNNER_TEMP`; no se guardaron en Git/artifacts ni en el equipo del propietario y no se completó entrenamiento. Se incorporó DATA-146 para descartar esos registros en la adquisición y bloquearlos en auditoría.

## Configuración de la siguiente ejecución

La próxima activación del marcador usará el código actual: 15 s de timeout por petición, 60 s de espera/reintentos acumulados y circuito abierto al agotarse el presupuesto.

Este commit activa el paso DATA-138 con el marcador `[live-private-external-training-data-4000]` y utiliza el código actual de `main`:

- adquisición de hasta 4.000 registros por idioma;
- 1.000 registros por página;
- espera máxima de `Retry-After` de dos minutos, sin reintento inmediato por encima de ese límite;
- telemetría después de cada página y al completar cada idioma, solo con contadores;
- auditoría, manifiesto y lector streaming verificado;
- entrenamiento DATA-140 del perfil estadístico Unicode por idioma;
- verificación independiente del SHA-256 del archivo de modelo;
- corpus y modelo solo en `RUNNER_TEMP`, sin artifacts ni contenido versionado.

## Puertas de aceptación

El resultado solo cuenta como éxito si se completa 30/30 idiomas, la adquisición no tiene errores de API, la auditoría no presenta incidencias, el manifiesto/lector concuerdan, el entrenador usa todas las filas verificadas y el hash recalculado del modelo coincide. Los descartes de calidad como `surrounding-whitespace` se muestran en contadores y no se persisten como texto. El perfil producido es estadístico y ortográfico, no un LLM ni modelo neuronal.

## Contabilidad

No se suman los registros del intento anterior al nuevo lote. No se suman registros del nuevo intento hasta que el workflow informe de un resultado completo y verificable. El nuevo ensayo no equivale a persistencia local en el equipo del propietario ni a revisión humana, datos gold o evaluación independiente.


## Corrección de whitespace — DATA-146

El importador ahora descarta registros cuyo `text.trim()` cambia el texto original, con motivo `surrounding-whitespace`; no reescribe el contenido. El auditor Tatoeba aplica la misma condición. CI Área 1 #47029495409: success, 1.767/1.767; el ensayo grande se repetirá cuando esta revisión esté en `main` y todos los jobs de Área 1 finalicen.
