# DATA-30 — descarga paralela acotada para MOT v1.11

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementado en rama aislada; validación CI pendiente.

## Cuello de botella

La adquisición MOT v1.11 incorpora nueve archivos públicos con pins de tamaño y SHA-256. En conjunto representan aproximadamente 2,8 GB comprimidos y cubren bengalí, chino, griego, persa, coreano, portugués, tailandés, urdu y vietnamita. Antes del cambio, descarga, inspección TAR, extracción y validación de cada archivo se ejecutaban en serie.

## Cambio

- Descarga dos archivos por tanda con un pool acotado; conserva el orden del manifiesto en los recibos.
- Después de descargar una pareja, lista, valida, extrae, audita artículos y elimina cada archivo secuencialmente.
- Nunca hay más de dos descargas simultáneas ni más de una extracción de archivo a la vez.
- Cada descarga sigue comprobando longitud declarada, bytes exactos, host final HTTPS permitido y SHA-256 inmutable.
- Los gates de tipo de contenido, idioma exacto, URL HTTPS, estructura segura del TAR, deduplicación y train-only permanecen sin cambios.
- Si una descarga falla, no se programan nuevas descargas; se espera a que terminen las ya iniciadas y la limpieza final elimina el staging privado.

## Pruebas añadidas

- Límite efectivo de dos descargas concurrentes y salida en orden del manifiesto.
- Fallo temprano: no empieza la siguiente descarga y se espera a la tarea activa.
- Rechazo de límites de concurrencia no permitidos y de mappers inválidos.

## Límites de la mejora

La modificación solapa red y validación en pares; no elimina el coste de listar/descomprimir nueve archivos ni promete un porcentaje de aceleración sin medir el workflow. El informe agregado registra `downloadConcurrency=2` y la estrategia usada para que futuras ejecuciones puedan compararse. No cambia la dosis de entrenamiento ni declara una mejora de calidad neuronal.
