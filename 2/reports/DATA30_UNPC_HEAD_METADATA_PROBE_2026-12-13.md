# DATA-30 — Sondeo HEAD de metadatos UNPC (2026-12-13)

## Implementación

Se añadió `probeUnpcArchiveMetadata(report, { fetchImpl })` a `2/scripts/discover-un-parallel-corpus.mjs` y el modo explícito `--probe`.

El sondeo:
- Usa exclusivamente solicitudes HTTP `HEAD` para los chunks exactos obtenidos desde la página oficial.
- Vuelve a validar idioma, nombre de archivo, esquema HTTPS, host oficial y ausencia de credenciales/query/hash en la URL.
- Sigue un máximo de tres redirecciones y vuelve a exigir HTTPS y host oficial en cada salto.
- Registra código HTTP, URL final, tamaño declarado, ETag y Last-Modified cuando están disponibles.
- Marca como no admitidos los chunks cuyo tamaño declarado supera 1 GiB.
- Trata respuestas sin tamaño como pendientes de comprobación; no interpreta ausencia de Content-Length como archivo vacío.
- No lee cuerpo, no descarga bytes, no calcula SHA-256, no extrae TEI y no admite documentos al entrenamiento.

El recibo expone explícitamente `downloadPerformed=false`, `archiveBytesRead=false`, `sha256Pinned=false` y `trainingAdmitted=false`.

## Pruebas añadidas

- Verifica que cada URL se consulta con método HEAD y redirección manual.
- Verifica que el sondeo no llama a `text()` ni lee el cuerpo.
- Verifica captura de Content-Length, ETag y Last-Modified.
- Verifica bloqueo de redirecciones hacia hosts externos.
- Verifica rechazo de tamaños declarados por encima del límite.

## Límites

No se ha ejecutado la suite Node ni existe todavía una ejecución CI asociada a estos commits. El código y los tests están publicados, pero no se presenta como validación ejecutada. El modo `--probe` no se ha ejecutado contra los servidores oficiales en esta tanda. No hay descarga, hash ni consumo de entrenamiento.

## Siguiente fase

Después de ejecutar CI y el sondeo oficial, implementar descarga privada por chunk con límites de bytes reales, cancelación al superar el máximo, SHA-256 calculado sobre bytes recibidos, comparación con manifiesto inmutable y extracción TEI segura. No admitir el corpus hasta completar esas verificaciones.

## Endurecimiento adicional del sondeo

Se cerraron dos casos límite antes de permitir que un sondeo se considere disponible:

- Solo HTTP 200 se clasifica como respuesta completa utilizable. HTTP 206 (Partial Content) queda como `partial-content-untrusted`, aunque incluya Content-Length.
- La URL final debe conservar exactamente el nombre de archivo esperado para idioma y chunk, además de permanecer en HTTPS y host oficial, sin credenciales, query ni fragmento. Un redirect oficial hacia otro recurso ya no puede hacerse pasar por el archivo original.

Se añadieron pruebas para ambos casos. La suite sigue pendiente de ejecución; estas pruebas describen cobertura incorporada, no resultados ejecutados.
