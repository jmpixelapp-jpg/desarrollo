# DATA-30 — robustez del filtro de artículos MOT v1.11

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** corrección implementada; validación unitaria y adquisición completa pendientes de CI.

## Hallazgo verificado

La ejecución de entrenamiento registró que la fuente MOT opcional fue omitida en la etapa `article-validation` del asset `tha_voathai.tgz`. El control anterior contabilizaba cualquier JSON cuyo `content_type` no fuese `article` como documento inválido y hacía fallar todo el asset, aunque ese JSON no fuese un artículo que debiera entrar al corpus.

El log agregado no conservaba los contadores de la validación que falló; por eso no se puede atribuir todavía el fallo tailandés a un motivo concreto. Se añadió diagnóstico estructurado y agregado para la siguiente ejecución.

## Corrección

- Un JSON con tipo distinto de `article` se excluye de entrenamiento y se cuenta en `nonArticleJsonDocuments`.
- Un JSON malformado sigue siendo un fallo de integridad.
- Un registro identificado como artículo sigue fallando si el idioma exacto no coincide, falta su URL o la URL no es HTTPS válida.
- Solo artículos con metadatos admitidos y contenido suficiente llegan a selección train-only.
- Los contadores de JSON inválido, JSON no-artículo, artículos admitidos y URL HTTPS se concilian antes de admitir el asset.
- Los logs de fallo pueden mostrar únicamente contadores agregados y categorías cerradas; nunca publican texto, URLs, IDs ni autores.

## Evidencia pendiente

Las pruebas unitarias cubren la distinción entre exclusiones no-artículo y fallos de idioma/URL. Esta modificación no se considera una adquisición MOT completada hasta que CI audite los nueve archivos fijados por SHA-256 y demuestre que los nueve idiomas aportan muestras reales a los optimizadores.
