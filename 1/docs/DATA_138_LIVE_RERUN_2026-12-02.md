# DATA-138 — reejecución controlada con protecciones DATA-141/142 y pipeline DATA-140

**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha:** 2026-12-02  
**Estado al publicar:** ejecución disparada; resultado pendiente

## Motivo de la reejecución

El primer intento de DATA-138 usó el commit `f9d2b8c1b13c6421b35a24305df5fe130ff98206`, anterior al límite de `Retry-After` agregado en DATA-141 y a la telemetría por página de DATA-142. El workflow asociado `#47024043423` continúa reportado como `in_progress`, pero los registros recuperables no avanzan más allá del inicio del proceso de ingesta. No se declara su causa exacta ni se cuentan datos de ese runner.

## Estado de ejecuciones

El intento `#47026061185` fue lanzado con el commit `3af0b1b34785ca9e32944df071904f9bf2b9c6e5`, anterior al presupuesto global DATA-143. Sigue reportado `in_progress` sin resultado final recuperable; no se cuentan registros ni modelo de ese runner. La concurrencia exclusiva para live corpus y el presupuesto compartido se incorporaron después. No se iniciará otra adquisición masiva mientras este intento siga activo para evitar duplicar consultas al proveedor.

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

El resultado solo cuenta como éxito si se completa 30/30 idiomas, la adquisición no tiene errores, la auditoría no presenta incidencias, el manifiesto/lector concuerdan, el entrenador usa todas las filas verificadas y el hash recalculado del modelo coincide. El perfil producido es estadístico y ortográfico, no un LLM ni modelo neuronal.

## Contabilidad

No se suman los registros del intento anterior al nuevo lote. No se suman registros del nuevo intento hasta que el workflow informe de un resultado completo y verificable. El nuevo ensayo no equivale a persistencia local en el equipo del propietario ni a revisión humana, datos gold o evaluación independiente.
