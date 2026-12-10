# DATA-30 — mitigación de HTTP 429 en adquisición Wikisource

Fecha: 2026-12-10  
Área: carpeta 2, adquisición de corpus externos autorizados.

## Problema observado

La ejecución de adquisición Wikisource del 10-12-2026 registró respuestas HTTP 429 repetidas. El transporte anterior reintentaba con espera lineal (`retryDelayMs * attempt`) y no respetaba la cabecera HTTP `Retry-After`. Aunque la ejecución terminó, ese comportamiento podía volver a consultar el origen antes del intervalo solicitado y alargar la adquisición.

## Corrección aplicada

En `scripts/prepare-wikisource-training-corpus.mjs`:

- Lee `Retry-After` tanto en segundos como en fecha HTTP.
- Respeta el intervalo indicado por el servidor, con un límite configurable.
- Si no hay cabecera, usa backoff exponencial con jitter para repartir reintentos.
- Aplica la misma política a respuestas 429/5xx y errores transitorios de red.
- Mantiene HTTPS, redirecciones limitadas al mismo origen, límite de intentos y diagnóstico del host.
- Inyecta funciones de espera y aleatoriedad para que los tests no dependan de temporizadores reales.

No se paralelizan peticiones ni se intenta eludir los límites del servicio.

## Pruebas añadidas

- Respuesta 429 con `Retry-After: 7`: verifica espera exacta de 7.000 ms antes del segundo intento.
- Respuestas 503 sin `Retry-After`: verifica backoff exponencial con jitter (1.500 ms y 3.000 ms con semilla determinista).

## Alcance y cautelas

Este cambio mejora la fiabilidad del transporte, no incrementa por sí solo el volumen del corpus ni cambia las decisiones de licencia. Cada obra sigue requiriendo evidencia y revisión por obra; las transcripciones y el checkpoint permanecen en staging privado. El entrenamiento Wikisource anterior cubrió 35 páginas/33 obras/30 idiomas base con 560 muestras y una época; no cubrió 97 variantes ni tuvo evaluación independiente.

## Validación pendiente

La validación ejecutable de esta revisión se realizará mediante CI de GitHub en la PR asociada. No se declara que los nuevos tests hayan pasado hasta que el workflow publique el resultado.
