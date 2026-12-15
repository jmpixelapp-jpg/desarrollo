# DATA-30 — inspección acotada de Czech-PD

**Fecha:** 2026-12-15  
**Carpeta:** `2/`  
**Tipo de operación:** descarga técnica acotada y lectura exclusiva de metadatos. No incorpora textos al corpus ni al entrenamiento.

## Artefacto fijado

- Dataset: https://huggingface.co/datasets/PleIAs/Czech-PD
- Revisión inmutable: `2733b9834c9a26131b2a1a3003c2d5022e0c2ace`
- Archivo: `czech_pd_2.parquet`
- Tamaño publicado: 7,944,925 bytes
- SHA-256 publicado: `7b263f8031155ce33b02d4f01ec8e2c4705ef7c63d9065b09b9241d4162a2991`
- Xet OID publicado: `ad6b186fe4a69b59c4a60279dfdae3e524bd665b5ea59178da0eac7c4a3cc624`

La ficha del dataset afirma que la colección es de dominio público y que el conjunto curado se limitó a publicaciones anteriores a 1884. Es una declaración del publicador, no una verificación legal individual independiente de DATA-30. La colección también advierte que el texto procede de OCR y puede contener errores de reconocimiento y estructura.

## Implementación

- `2/scripts/inspect-pleias-czech-pd-shard.mjs`
- `2/tests/inspect-pleias-czech-pd-shard.test.mjs`
- Comando: `npm run inspect:czech-pd-metadata -- --sample-rows=100`

El inspector:
1. Exige que la revisión coincida exactamente con el commit inmutable fijado; rechaza `main`, tags y revisiones alternativas antes de iniciar la red. Descarga el shard Parquet completo de 7.94 MB a memoria. El archivo contiene la columna `text`, por lo que sus bytes sí se descargan durante la verificación integral; no debe describirse como descarga solo de metadatos.
2. Lee la respuesta mediante stream con límite duro de 9 MiB; cancela el stream al superar el límite, antes de acumular el resto del cuerpo en memoria. Verifica tamaño exacto y SHA-256 antes de parsear.
3. Valida host HTTPS y redirecciones permitidas.
4. Lee metadatos Parquet y un máximo de 2,000 filas, con 100 por defecto.
5. No selecciona ni decodifica la columna `text`; la descarga íntegra del archivo se hace para poder verificar su SHA-256. No persiste el archivo ni el texto en disco.
6. Solicita únicamente `identifier`, `creator`, `title`, `publication_date`, `language`, `language_code`, `word_count` y `character_count`; nunca solicita `text`.
7. Informa años, campos de procedencia ausentes, idioma/código y recuentos de palabras/caracteres; valores nulos o vacíos no se convierten en ceros ficticios.
8. No persiste el shard ni textos, no cambia el inventario de corpus y no autoriza entrenamiento.

## Puertas pendientes antes de admisión

- Ejecutar el inspector en el entorno del proyecto y conservar su informe de salida.
- Revisar identificadores y títulos muestreados contra los registros originales.
- Comprobar por obra la fecha, autoría y base de dominio público; poner en cuarentena metadatos incompletos.
- Diseñar extracción de texto separada con límites por documento, control de OCR, hash de texto y trazabilidad.
- Preparar particiones por obra antes de permitir uso de entrenamiento.
- Medir muestras realmente consumidas por el optimizador para checo, no solo archivos descargados.

## Regresión de CI y corrección

La primera ejecución de la suite Folder 2 detectó que `Number(null)` convertía campos `word_count` y `character_count` ausentes en cero, inflando el número de filas con recuentos conocidos. Se corrigió el sumario para tratar `null`, `undefined` y cadena vacía como dato ausente, no como cero. La prueba de regresión ahora comprueba explícitamente el número de recuentos conocidos y los totales. Corrección aplicada en el commit `517e80855524162fb3d8ec30854eff7cb89b30b9`; la suite posterior todavía debe confirmar el arreglo.

## Estado

**Implementación y pruebas añadidas; ejecución contra el origen y adquisición de texto todavía no acreditadas.** No se afirma aumento de cobertura entrenable, ni aprendizaje, ni mejora de calidad. El shard no está admitido para entrenamiento por este cambio.

## Refuerzo del límite de memoria — 2026-12-15

La lectura por stream ahora comprueba el tamaño del siguiente bloque antes de crear su copia en memoria. La regresión instrumenta `Buffer.from` y verifica que el bloque que excede 9 MiB provoca cancelación sin copiarse. Esto cubre el caso en que el servidor omite o falsea `Content-Length`.

## Validación CI confirmada — 2026-12-15

La ejecución GitHub Actions asociada al HEAD de esta rama `88dcc5a24b01b83f18254fc9c866665b7a2be8a2` finalizó correctamente:

- Run `49547731664` — **Area 2-3 narrative integration**: éxito.
- Compilación/type-check independiente de `2/`: éxito.
- Auditoría de unión de corpus externo para 30 idiomas base: éxito.
- Suite unitaria completa de `2/`: éxito.
- Auditoría del corpus original y de los borradores QA: éxito.
- Suite de `3/` e integración real `2/ → 3/`: éxito.
- Run `49547731423` — **Cross-area contract integration**: éxito; builds y suites de las áreas 1, 2 y 3, y pruebas de integración cruzada completadas.

Estos resultados validan compilación, contratos y regresiones automatizadas del cambio. No validan por sí solos la licencia de cada obra, la calidad del OCR, la adquisición de textos ni su admisión al entrenamiento. Los pasos de adquisición externa DATA-110 aparecen omitidos (skipped), por lo que no se contabilizan como adquisición realizada.

**Estado actualizado:** suite Folder 2 e integración completadas con éxito en CI para este HEAD. La inspección real del origen y la eventual incorporación de documentos siguen pendientes.

## Corrección de normalización de fechas — 2026-12-15

La inspección de código identificó que el resumen inicial solo interpretaba fechas de publicación que llegaban como año numérico (o cadena numérica). Se amplió el parser para aceptar años de cuatro dígitos y fechas ISO-like con año al inicio, sin intentar adivinar formatos ambiguos. Valores nulos, vacíos o no reconocidos siguen contándose como fecha ausente/inválida y no pasan el umbral de publicación. Se añadió una regresión que cubre valores numéricos, cadenas de año, fechas ISO y entradas ambiguas.

Esta normalización solo clasifica metadatos por año; **no es una decisión legal de dominio público** ni reemplaza la verificación de autor, jurisdicción y derechos por obra. La suite CI del nuevo commit aún debe confirmar esta regresión.

## Diagnóstico y corrección de regresión CI — 2026-12-15

La primera ejecución CI posterior al parser ISO detectó una regresión en la expresión regular: el patrón contenía una barra invertida duplicada, por lo que reconocía una secuencia literal `\\d` y no cuatro dígitos. Resultado de la suite Folder 2: 1.613 correctas y 1 fallida (prueba 697, `publication year parser`).

Se corrigió el patrón para reconocer cuatro dígitos al inicio de fechas ISO-like y se conservó el rechazo de valores nulos, vacíos o ambiguos. Commit correctivo: `05d8a9485487fe97c6ad743953b4ddb2651cbb68`. La nueva ejecución CI debe confirmar el arreglo; no se declara aprobado hasta recibir ese resultado.
