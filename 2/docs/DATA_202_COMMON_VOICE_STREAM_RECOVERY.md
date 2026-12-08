# DATA-202 — recuperación de interrupciones durante la descarga Common Voice

**Área:** 2 — DATA-30 / adquisición externa autorizada  
**Rama:** `fix/area2-common-voice-transient-retries-20261208`  
**Estado:** cambio comprometido; CI pendiente.

## Problema

DATA-196 reintentaba fallos HTTP y de transporte al obtener la respuesta firmada, pero no recuperaba una conexión cortada después de empezar a escribir el archivo. Un stream interrumpido dejaba un `.part` que se eliminaba, pero el tag completo fallaba.

## Corrección

Se añadió `downloadResponseToFileWithRetries`. Reintenta como máximo tres intentos de stream cuando hay errores transitorios de transporte o el cuerpo termina antes del tamaño declarado. Cada intento elimina el `.part`, crea un archivo nuevo con `wx`, reinicia contador y SHA-256, y vuelve a solicitar la URL firmada. Los errores permanentes, exceso de tamaño y checksum incorrecto fallan sin reintento. La comprobación final de tamaño y SHA-256 sigue siendo obligatoria antes de renombrar y emitir el recibo.

El downloader inyecta la obtención de respuesta con un intento por llamada para evitar multiplicar reintentos anidados. Se mantienen staging privado, límite de siete paquetes/día, licencia CC0 y condiciones de MDC.

## Pruebas añadidas

- Un stream que se corta después de escribir bytes se recupera en el segundo intento; se verifica que el archivo final contiene el payload completo y su SHA-256.
- Un checksum incorrecto falla en un solo intento.

Las pruebas usan un archivo fixture sintético y no representan corpus descargado ni entrenamiento real.
