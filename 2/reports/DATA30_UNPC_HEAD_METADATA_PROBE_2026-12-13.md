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

## Adquisición privada por chunks y pins SHA-256

Se incorporó `downloadUnpcArchiveChunks(report, { outputDirectory, fetchImpl })` y el modo explícito de CLI `--download --output-dir=<directorio-privado>`.

Controles implementados:

- Descarga secuencial de cada chunk oficial por HTTPS con redirecciones manuales y allowlist de hosts.
- Respuesta HTTP 200 completa obligatoria; se rechazan respuestas parciales y errores HTTP.
- Validación de identidad del archivo final tras redirecciones (idioma + número de chunk).
- Rechazo anticipado de Content-Length inválido o superior a 1 GiB.
- Lectura incremental del stream a disco, con límite real de bytes recibidos de 1 GiB aunque el servidor omita o falsee Content-Length.
- Comparación entre bytes recibidos y Content-Length cuando está presente.
- SHA-256 calculado incrementalmente sobre los bytes efectivamente recibidos.
- Staging con permisos restrictivos, archivos temporales `.part`, escritura exclusiva y publicación atómica del chunk completo. Los archivos ya existentes no se sobrescriben.
- Si falla un chunk, se elimina su archivo parcial; no se extrae TEI ni se admite texto al entrenamiento.

El recibo registra bytes, URL inicial/final, tamaño real, SHA-256 y ruta privada por chunk. Mantiene explícitamente `extractionPerformed=false` y `trainingAdmitted=false`. El modo de descarga es opt-in; el descubrimiento por defecto sigue siendo solo metadatos y `--probe` sigue siendo HEAD-only.

### Pruebas incorporadas

- Descarga simulada fragmentada y comparación del SHA-256 contra el hash independiente del fixture.
- Confirmación de bytes escritos y ausencia de archivos auxiliares.
- Rechazo de cuerpo truncado/inconsistente con Content-Length y limpieza del parcial.
- Rechazo de redirección a host externo.
- Rechazo de Content-Length mayor a 1 GiB antes de abrir el stream.
- La suite todavía debe ejecutarse en Node/CI; no se afirma que estas pruebas hayan pasado.

### Frontera que sigue pendiente

Los pins generados son hashes de integridad de bytes descargados, no pins de publicación verificados contra un manifiesto independiente firmado. Antes de admitir el corpus se necesita revisar términos/licencia de cada release, validar el formato y los checksums oficiales si existen, extraer tar.gz con límites de rutas, symlinks, expansión y número de archivos, validar TEI/XML y filtrar conjuntos de evaluación. El recibo actual no equivale a adquisición real ni a entrenamiento hasta que el modo se ejecute y se publique evidencia.

### Salvaguardas de escritura adicionales

La escritura por bloques ahora maneja escrituras parciales del sistema de archivos hasta completar cada bloque y falla si no hay progreso. Antes de descargar se reserva el nombre de destino mediante creación exclusiva; si ya existe un chunk, se rechaza sin sobrescribirlo. La reserva se elimina si falla la descarga y el archivo final solo aparece tras completar y sincronizar el temporal.

Se agregó una prueba que conserva intacto un archivo previamente fijado cuando se intenta descargar el mismo nombre. También se verifica que la descarga incompleta no deje restos. Estas pruebas están añadidas, no ejecutadas todavía.


### Presupuesto agregado de adquisición y rollback

La descarga ahora admite un presupuesto agregado configurable (`maxTotalBytes`), con valor predeterminado de 8 GiB para toda la tanda, además del límite individual de 1 GiB por chunk. Se valida el total declarado antes de abrir el cuerpo cuando Content-Length está disponible y se aplica el límite real mientras se reciben bytes cuando falta o no es fiable. Si cualquier chunk hace superar el presupuesto o falla, se eliminan también los chunks completos creados por esa misma invocación; no se deja una tanda parcial que parezca completa. El recibo exitoso incluye bytes agregados y presupuesto aplicado.

Se añadieron pruebas para el rechazo anticipado por tamaño declarado y para el límite real sin Content-Length, incluida la comprobación de rollback. Las pruebas aún requieren ejecución Node/CI; no se afirma que hayan pasado.


### Validación previa del manifiesto de descarga

Antes de realizar cualquier solicitud GET, el descargador verifica que el manifiesto no repita idiomas, que cada archivo tenga al menos un chunk, que la secuencia sea única y contigua desde cero, y que cada URL conserve el nombre canónico de idioma/chunk y el host HTTPS oficial. Esto evita que un manifiesto modificado provoque descargas duplicadas, omisiones o identidades ambiguas. Se incorporó una prueba que demuestra que manifiestos duplicados/discontinuos se rechazan antes de cualquier acceso de red.


### Aislamiento del directorio privado de staging

El descargador ahora inspecciona el directorio de destino antes de la primera solicitud de red. Rechaza enlaces simbólicos y directorios existentes con permisos de grupo/otros; el staging debe ser un directorio real con acceso restringido al propietario (0700). Se agregó una prueba que verifica ambos rechazos y confirma que no se inicia ninguna solicitud de red. Esto protege los archivos descargados y los pins locales frente a ubicaciones de staging compartidas accidentalmente.


### Control explícito del presupuesto desde CLI

El modo privado acepta ahora `--max-total-bytes=N` para ajustar el presupuesto agregado en bytes. El valor se valida como entero positivo seguro antes de iniciar la descarga. También se rechaza el uso accidental de `--output-dir` o `--max-total-bytes` fuera del modo `--download`; el descubrimiento por defecto y `--probe` siguen sin escribir archivos.


### Aislamiento del staging y validación de argumentos CLI

El staging de descarga se comprueba antes de realizar solicitudes de red: debe ser un directorio real, no un enlace simbólico, y no puede permitir acceso de grupo/otros. El presupuesto agregado se puede configurar mediante `--max-total-bytes=N`; se valida como entero positivo seguro. Los argumentos de descarga se rechazan si se usan fuera de `--download`, y el CLI valida todos los flags antes de consultar la página oficial. Se añadieron pruebas para directorios compartidos/enlaces simbólicos y para argumentos mal ubicados o inválidos; siguen pendientes de ejecución automatizada.


### Rechazo de flags desconocidos y duplicados

El CLI ahora usa una lista permitida de argumentos, rechaza opciones desconocidas y detecta flags o parámetros repetidos antes de consultar la fuente oficial. Así, errores tipográficos como `--dowload` no pueden degradarse silenciosamente a un descubrimiento normal ni inducir a creer que se ejecutó una descarga. Se agregaron pruebas de preflight para ambos casos; su ejecución sigue pendiente.


### Validación de staging vacío y modos incompatibles

Se agregó una comprobación previa para impedir que `--output-dir=` vacío llegue a la fase de red. También se cubrió el uso simultáneo de `--probe` y `--download`; ambos modos se rechazan antes de descubrir URLs. Las pruebas se incorporaron, pero siguen pendientes de ejecución en Node/CI.


### Recibo persistente de hashes de adquisición

La descarga privada ahora reserva un recibo JSON exclusivo en el staging antes de iniciar solicitudes de red. Al completar todos los chunks, escribe y sincroniza el recibo con SHA-256, bytes reales, URLs, presupuesto agregado y estados explícitos de extracción/entrenamiento (ambos false). Si cualquier operación falla, elimina el recibo incompleto y los chunks de esa invocación. Un recibo previo nunca se sobrescribe y su presencia detiene la ejecución antes de la red. Esto deja un manifiesto local auditable para una futura fase de verificación/extracción, sin admitir automáticamente los datos al entrenamiento. Se añadieron pruebas para persistencia y protección contra sobrescritura; siguen pendientes de ejecución.


### Verificación offline del recibo y los chunks

Se incorporó `verifyUnpcDownloadReceipt`. La verificación no consulta la red: valida el directorio y el recibo como archivos privados, el esquema y estados del recibo, identidades únicas de idioma/chunk, nombres canónicos, rutas confinadas al staging, tamaño individual y agregado, y recalcula SHA-256 leyendo cada archivo por bloques de 1 MiB. Un cambio de bytes, tamaño, ruta o tipo de archivo detiene la verificación. El resultado mantiene extracción y admisión al entrenamiento en false. Se agregaron pruebas de verificación válida, archivo alterado y ruta manipulada; pendientes de ejecución.


### CLI offline para verificación reproducible

Se añadió el modo `--verify --input-dir=<directorio-privado>`. Este camino valida el recibo y recalcula hashes sin llamar a la página de Naciones Unidas ni depender de API keys. El parser rechaza el modo sin directorio, los argumentos fuera de su modo y las combinaciones incompatibles antes de cualquier solicitud de red. Pruebas incorporadas; ejecución pendiente.


### Correcciones tras la primera ejecución de CI

La primera ejecución real encontró tres defectos de implementación/pruebas: el recibo se declaraba dentro del bloque `try` y no quedaba disponible en el retorno; una prueba comparaba un `Buffer` con un `Uint8Array`; y un test CLI esperaba el mensaje anterior de validación. Se corrigieron los tres puntos. La siguiente ejecución de CI determinará si queda algún fallo adicional.


### Resultado de CI confirmado — 2026-12-13

La ejecución de GitHub Actions `49129063124` terminó correctamente en el commit `04e432b12255942c85adcfd9dcf5fee206a74f9b`. Ejecutó las 28 pruebas de `discover-un-parallel-corpus.test.mjs`: 28 aprobadas, 0 fallidas. El mismo workflow consultó los enlaces oficiales UNPC y confirmó seis idiomas (ar, en, es, fr, ru, zh), seis archivos de idioma y once chunks; la ejecución fue estrictamente metadata-only (`downloadPerformed=false`, `trainingAdmitted=false`). El informe de metadatos quedó publicado como artefacto de Actions con retención de siete días.

En paralelo, la ejecución de entrenamiento `49129063190` completó correctamente la instalación, la política de fuentes, las pruebas de importación, la consulta de metadatos UNPC y la descarga/preparación de un nuevo export CC0 de Tatoeba. Al momento de actualizar este informe, el paso de entrenamiento autoregresivo con Tatoeba e IndicCorpV2 seguía en curso; todavía no se atribuyen métricas ni mejoras a esa ejecución.
