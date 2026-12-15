# DATA-30 — telemetría de reintentos de Wikisource

**Fecha:** 2026-12-15  
**Área:** exclusivamente `2/`  
**Estado:** implementación en rama de trabajo; pendiente de CI.

## Cambio práctico

- `fetchWikisourceResponse` acepta un callback opcional `onRetry`.
- Emite un evento estructurado al reintentar respuestas HTTP temporales (429/500/502/503/504) y errores transitorios de red.
- El descargador de páginas fijadas propaga esos eventos como `request-retry`, indicando etapa (metadatos o HTML), idioma base, número de página, intento, espera, host y estado/código técnico.
- Los errores del callback de telemetría se aíslan para que nunca cambien las decisiones de adquisición.
- La telemetría excluye títulos, URLs completas, cuerpos de respuesta, texto fuente y mensajes de error potencialmente sensibles.
- Se agregó una prueba que verifica un reintento de red y comprueba que el título privado y el mensaje del socket no aparecen en el evento.

## Por qué importa

La ejecución de adquisición `49490945931` quedó registrada durante un periodo prolongado en el paso de descarga de Wikisource y no publicó artefactos. Sus logs no estaban disponibles en la consulta anterior. Sin eventos por reintento era difícil distinguir espera de backoff, respuestas temporales y recuperación de red sin exponer contenido. Esta implementación hará observables esas condiciones en futuras ejecuciones; no diagnostica retroactivamente la ejecución bloqueada.

## Límites y validación

- No se reduce el respeto a `Retry-After`, el backoff, el límite de cinco intentos, los timeouts, la validación de revisión/licencia ni las restricciones de redirección.
- No se declara que la adquisición actual haya terminado ni que el optimizador haya consumido Wikisource.
- La prueba nueva y las suites de Área 2 deben aprobar en CI antes de integrar.
- No se modifica ningún archivo fuera de `2/`.

## Seguimiento operativo — 2026-12-15 08:02 UTC

La ejecución `49490945931` avanzó posteriormente: el job ya superó la adquisición de Tatoeba y el paso de adquisición de Wikisource y está ejecutando el paso de entrenamiento autoregresivo con Tatoeba, Wikisource e IndicCorpV2. Esto confirma avance del pipeline, pero todavía no demuestra consumo efectivo por fuente ni métricas de entrenamiento. La verificación explícita de consumo y métricas held-out está en el paso siguiente; en esta consulta aún no había artefactos publicados. La nueva telemetría de esta PR no está presente en el commit antiguo de esa ejecución, por lo que no debe atribuirse a ella el avance observado.
