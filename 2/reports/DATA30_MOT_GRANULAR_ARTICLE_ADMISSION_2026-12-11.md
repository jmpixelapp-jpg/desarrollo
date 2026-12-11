# DATA-30 — admisión granular de artículos MOT

**Fecha:** 2026-12-11

## Incidencia observada

El entrenamiento de MOT v1.11 ya superaba el fallo SHA-256, pero el siguiente run se detenía porque el auditor trataba cualquier fila no-artículo, JSON inválido, idioma distinto, URL inválida o texto corto como fallo global del asset. Eso impedía aprovechar artículos válidos en el mismo archivo.

## Corrección aplicada

- La función `classifyMotArticleDocument` clasifica cada fila de forma independiente.
- Los registros ajenos a `content_type=article` se contabilizan como no-artículos y se ignoran.
- JSON inválido, idioma no exacto, URL ausente/no HTTPS y texto corto se excluyen y quedan contabilizados por separado.
- Solo artículos con idioma exacto, URL HTTPS sin credenciales y texto suficiente pasan al muestreo train-only.
- Se mantienen los nueve pins SHA-256 y el mínimo de 32 documentos admisibles por idioma; no se relajan derechos, procedencia o integridad.

## Estado de evidencia

Se añade cobertura unitaria para cada motivo de rechazo y para el camino aceptado. La adquisición completa y el entrenamiento posterior siguen pendientes de CI. No se declara mejora de capacidad hasta comparar loss/perplexity en el mismo test retenido.
