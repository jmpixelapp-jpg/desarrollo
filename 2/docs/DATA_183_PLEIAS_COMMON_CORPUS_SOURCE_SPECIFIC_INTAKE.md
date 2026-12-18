# DATA-183 — PleIAs Common Corpus: revisión de fuente y límites de adquisición

**Fecha:** 4 de diciembre de 2026. **Área:** 2 — DATA-30. **Estado:** filtro y pruebas locales implementados; inspección de layout de solo metadatos en CI. **No hay documentos PleIAs adquiridos todavía.**

## 1. Fuente y derechos

- Dataset: https://huggingface.co/datasets/PleIAs/common_corpus
- Revisión fijada: `307910e4c5d040d6f318e6edf2a2b97849155771`.
- Dataset card: declara 2,27 billones de tokens en el dataset completo y 967.018.390.906 tokens para OpenCulture; identifica seis colecciones distintas. Solo `Open Culture` interesa para la primera vía literaria/cultural. La muestra real confirma el valor exacto con espacio; `OpenCulture` sin espacio no es un alias aceptado. Esos datos descriptivos no reemplazan la revisión por documento.
- La fuente declara campos de licencia, URL/identificador original, título, creador, idioma y texto por registro. Eso permite construir un filtro por fila, no aceptar automáticamente todo el dataset.

## 2. Ruta de filas del Dataset Viewer: bloqueada

La primera prueba conectada de adquisición consultó la API oficial `/rows` y recibió HTTP 422: un row group exigía leer 808.219.040 bytes, por encima del límite de 300.000.000 bytes del servicio. Reducir el tamaño de página no evita que el visor tenga que escanear ese row group. Por seguridad, el workflow ya no intenta adquirir texto por `/rows`.

El filtro local de filas permanece como código experimental y pruebas unitarias: open_type=`Open Culture` (valor exacto con espacio) y subcolección conservada; Public Domain/CC0 por defecto; CC-BY-4.0 y ODC-By-1.0 únicamente con permiso de atribución explícito; NC/ND/SA/no reconocidas excluidas; identificador único; URL HTTPS; idioma/tag del catálogo; tamaño limitado; descarte preliminar de posibles emails/teléfonos; atribución conservada cuando aplica. Las pruebas unitarias usan fixtures y **no** son prueba de adquisición.

## 3. Inspección de layout Parquet

El workflow `Area 2 — PleIAs Common Corpus source layout inspection` verifica build y pruebas y luego consulta solo metadatos:

- Hub API: el SHA de la revisión del repositorio se comprueba antes y después.
- Dataset Viewer `/parquet`: metadatos de shards si el endpoint está disponible.
- Hub tree API: se inspecciona la revisión exacta con `recursive=true` y `expand=true`.
- La API tree pagina con encabezado HTTP `Link` y cursor; con `expand=true` el tamaño de página documentado es 50 elementos. El inspector sigue `rel=next`, impone un máximo de 256 páginas/16.000 entradas, detecta cursores repetidos y falla en vez de devolver totales parciales.
- El reporte agrega número total de ficheros Parquet, bytes conocidos y resumen por carpeta. Solo muestra los 12 ficheros más pequeños como candidatos; no descarga archivos Parquet ni textos.

**Corrección del primer reporte:** el resultado anterior de 35 ficheros y 15.177.721.188 bytes correspondía a una sola página (50 entradas del árbol), no al inventario completo. Está supersedido y no debe citarse como tamaño total. La paginación completa fue implementada después; el resultado actual solo se considera completo si `treePaginationComplete=true` y el número de páginas termina sin cursor siguiente.

## 4. Lectura del pie Parquet por rangos HTTP

Se implementó `scripts/inspect-pleias-pinned-parquet-shard.mjs` con `hyparquet` 1.34.1. No descarga el archivo completo: crea un AsyncBuffer remoto que solicita rangos HTTPS y exige HTTP 206, `Content-Range` exacto, tamaño total conocido y host de redirección permitido. La ruta del shard está fijada al commit del Hub, y antes de la lectura se compara en el árbol oficial el tamaño y LFS OID exactos.

Shard de prueba fijado: `common_corpus_8/subset_72_10.parquet`, 388.062.153 bytes, LFS OID `ca6e32a445a4004f246ce03a8d2cc4a64573ed4fb1da7512af822ee92b620055`. Presupuesto: 8 MiB por rango, 32 MiB total y 128 peticiones. El lector procesa únicamente metadatos Parquet (pie, esquema, grupos de filas y tamaños); no lee filas ni textos. Las pruebas verifican respuesta 206, integridad de Content-Range, redirecciones, presupuesto y rechazo de un LFS OID distinto.

Comandos adicionales:

```bash
npm --prefix 2 run inspect:pleias-shard-footer
npm --prefix 2 run inspect:pleias-shard-metadata
```

La inspección del pie tampoco es adquisición de textos ni validación de derechos por documento. Para iniciar un lector de filas se deberá verificar el SHA-256 completo del shard descargado o de la representación de bytes usada, demostrar el uso de memoria acotado y filtrar cada registro por colección/licencia antes de persistirlo.

## 4. Muestra real de metadatos sin columna de texto

La ejecución CI [47458650614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458650614) leyó 500 filas iniciales del shard mediante `hyparquet`, solicitando exclusivamente `collection`, `open_type`, `license` y `language`. No pidió la columna `text`. La lectura transfirió 1.199.678 bytes en cuatro solicitudes HTTP Range 206; no descargó el shard completo ni documentos.

La muestra observada tenía seis valores de `open_type`: Open Culture 109, Open Government 92, Open Science 23, Open Source 133, Open Web 111 y Semantic data 32. Los 109 Open Culture pertenecían a subcolecciones distintas. Este resultado prueba que el muestreador lee columnas de clasificación reales; aún no demuestra que sus licencias concretas sean válidas para extracción, pues el siguiente filtro debe cruzar `open_type`, `license`, `collection`, `language` y atribución por la misma fila.

El primer filtro usaba erróneamente `OpenCulture`; se corrigió a la grafía exacta observada `Open Culture`. El siguiente muestreo confirmatorio medirá licencias PD/CC0 dentro de Open Culture y descartará filas no válidas.

## 5. Escaneo completo de metadatos de un shard

El inspector admite `--all-metadata-rows`, que solicita las 46.374 filas del shard fijado. La proyección contiene `identifier`, `collection`, `open_type`, `license`, `date`, `title`, `creator`, `language`, `language_type`, `word_count` y `token_count`; nunca incluye `text`. El presupuesto total del AsyncBuffer sigue limitado a 32 MiB transferidos y 8 MiB por rango. Si el recorrido no alcanza todas las filas o supera los límites, falla sin informar cobertura completa.

Comando: `npm --prefix 2 run inspect:pleias-shard-metadata`. El informe distingue una muestra contigua de 500 filas de un escaneo completo de 46.374 filas, y produce distribución de Open Culture por subcolección/licencia/idioma, además de cobertura de identificadores, títulos y creadores. No revela identificadores individuales ni URLs en el informe.

## 6. Estado de adquisición y privacidad

- No se ha descargado ningún shard Parquet ni documento PleIAs mediante esta ruta.
- No existe todavía `prepared-training.jsonl` real para PleIAs.
- No se ha medido cobertura de idiomas/tag 30/97 con registros adquiridos.
- No cambia la cobertura DATA-30 propia, ni G-DATA-30/G-EXTRACT-30, ni COMPRENSIÓN-30.
- Los materiales futuros seguirán fuera del inventario de escritos propios, del intake de originales humanos, de gold y del runtime del producto.

## 7. Comandos

```bash
npm --prefix 2 run verify:pleias-common-corpus
npm --prefix 2 run inspect:pleias-layout
```

El comando `acquire:pleias-common-corpus` permanece experimental y no debe ejecutarse para este snapshot hasta resolver el bloqueo del visor y disponer de un lector de shards verificable.

## 8. Criterios para el siguiente avance

1. Obtener el inventario completo y verificado por paginación, con tamaños/ETags o LFS hashes y resumen por directorio.
2. Comprobar si existen particiones de OpenCulture separables antes de descargar un shard mixto; un nombre `subset_*` por sí solo no prueba colección ni licencia.
3. Si hay un shard manejable, descargar solo ese archivo a staging privado, verificar hash exacto, leer Parquet por batches acotados y filtrar `open type`/`license` antes de persistir texto y conservar `collection` como subcolección. No tratar el SHA del Hub como hash del contenido del shard.
4. Comprobar consumo máximo de memoria, cobertura y calidad lingüística. El informe público/CI debe seguir excluyendo texto, IDs, URLs individuales y hashes por documento.
5. Si no hay un recorrido pequeño y seguro, dejar PleIAs en estado bloqueado y priorizar otra fuente con mejor endpoint de acceso.

El workflow actual inspecciona el árbol completo y el pie de un shard mediante rangos HTTP acotados: no descarga el shard completo ni documentos, y no constituye adquisición real. DATA-183 no reactiva el importador común heredado, Common Voice ni Tatoeba.

## 9. Corrección de telemetría de estadísticas Parquet — 18-12-2026

La revisión del inspector detectó que `chunksWithStatistics` contaba cualquier objeto `meta.statistics` como estadística disponible. Un objeto vacío (`{}`), que puede representar ausencia efectiva de min/max u otros valores, se contabilizaba incorrectamente como si tuviera estadísticas útiles.

Se corrigió `inspect-pleias-pinned-parquet-shard.mjs` para contar únicamente objetos de estadísticas no vacíos, con compatibilidad para `statistics` y `statistics_data`. La prueba de regresión ahora contrasta una columna con `min_value` real frente a otra con objeto vacío.

Esta corrección afecta exclusivamente a la exactitud del informe de metadatos; no descarga datos, no altera los filtros de licencia, no cambia el corpus DATA-30 ni implica adquisición o entrenamiento. La validación automatizada de este nuevo commit está pendiente.
