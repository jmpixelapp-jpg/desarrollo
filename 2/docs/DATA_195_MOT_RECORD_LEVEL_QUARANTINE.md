# DATA-195 — cuarentena por registro para MOT v1.11

**Fecha:** 17 de diciembre de 2026  
**Área:** 2 — DATA-30 / adquisición externa licenciada  
**Fuente:** MOT v1.11, CC BY 4.0 para la colección; uso train-only y solo conforme a los términos y atribución registrados.

## Problema

La ejecución nativa #49953463261 terminó correctamente con Tatoeba CC0, IndicCorpV2 CC0 y Wikisource, pero omitió MOT de forma opcional. El diagnóstico agregado localizó el fallo en la validación de artículos del asset tailandés. La versión anterior detenía el asset completo si encontraba un solo JSON malformado, idioma incorrecto o URL no HTTPS, incluso cuando otros artículos del mismo paquete sí podían satisfacer todos los controles.

## Cambio

El auditor ahora contabiliza como cuarentena cada registro malformado o que no supera los controles de tipo, idioma exacto o URL HTTPS. Esos registros no se pasan al callback de admisión ni al entrenador. La ejecución conserva la verificación SHA-256 de los nueve archivos, el tamaño fijado, las rutas y tipos de miembros tar, UTF-8 estricto, límites de extracción, validación de metadatos y deduplicación.

La fuente solo se admite para entrenamiento cuando puede formar el muestreo train-only que ya exige al menos 32 artículos válidos por cada uno de sus nueve idiomas. No se relajan los requisitos de cada registro admitido: debe ser un artículo, declarar el código de idioma esperado, incluir una URL HTTPS sin credenciales, tener contenido utilizable y conservar licencia, release, atribución, hash y procedencia. Los datos continúan siendo externos, privados y auxiliares; no son originales DATA-30, gold, evaluación, variantes regionales ni material de producto/runtime.

## Contabilidad

Los informes agregados mantienen por asset los documentos examinados, los artículos válidos, los registros en cuarentena, los JSON no-article, los fallos de idioma/URL, las URL HTTPS y la integridad del archivo. No publican textos, URLs fuente, IDs de documento ni hashes individuales. El entrenador consume solo los documentos seleccionados como train y nunca los registros en cuarentena.

## Prueba y estado

La prueba de regresión combina un artículo válido con registros de idioma incorrecto, JSON malformado y URL HTTP. Verifica que solo el artículo válido llega al callback y que los tres descartes quedan contados. La aceptación requiere CI verde y una nueva ejecución nativa que confirme consumo MOT positivo en MLP y Transformer, suficiencia de al menos 32 documentos por idioma y comparación held-out con el mismo fingerprint. Hasta que esa ejecución exista, MOT no se cuenta como reactivado ni como dato entrenado.

**No se modifica la política de derechos, el catálogo 30/97, las particiones reservadas ni los gates de calidad.**