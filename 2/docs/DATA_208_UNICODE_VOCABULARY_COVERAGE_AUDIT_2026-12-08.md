# DATA-208 — auditoría de cobertura Unicode/OOV del generador neuronal

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30 / generador autoregresivo  
**Estado:** implementación y pruebas añadidas; CI pendiente.

## Problema

El generador evaluaba cross-entropy, perplexity, next-character accuracy y unknown targets por idioma y variante, pero no cuantificaba directamente qué proporción de los puntos de código Unicode de evaluación estaba representada en el vocabulario entrenado. Un score agregado podía ocultar pérdida de cobertura en escrituras minoritarias.

El reporte también añadía `tatoeba-cc0` a `externalSources` aunque la ejecución no hubiera recibido un preparado Tatoeba. Eso podía producir una atribución de fuente incorrecta en ejecuciones parciales.

## Cambios

1. Añade `summarizeNeuralCharacterVocabularyCoverage(model, documents)`.
2. Calcula por idioma base y por pareja idioma/variante:
   - documentos de evaluación;
   - puntos de código totales y cubiertos;
   - puntos de código OOV;
   - cobertura ponderada por frecuencia;
   - inventario de puntos de código únicos, cubiertos y OOV;
   - cobertura de inventario único.
3. Integra los agregados en el reporte privado de entrenamiento como `vocabularyCoverageByLanguage` y `vocabularyCoverageByVariant`.
4. Corrige `externalSources` y `externalSourceCount` para enumerar solo fuentes realmente presentes en los documentos de entrenamiento.

## Privacidad y evaluación

Los agregados no contienen textos, puntos de código individuales, IDs de documentos, URLs ni hashes por documento. Se computan exclusivamente sobre el conjunto DATA-77 reservado para evaluación. Los corpus externos siguen siendo train-only.

## Pruebas

Se prueba la contabilidad de cubiertos + OOV, rangos de cobertura, separación por idioma y variante y rechazo de entradas vacías. No se cambia el corpus, el split, la arquitectura ni las métricas de rendimiento del modelo.

## Siguiente decisión basada en evidencia

Usar los nuevos porcentajes de OOV por idioma y variante para decidir el tamaño del vocabulario y la adquisición suplementaria. No aumentar el vocabulario a ciegas: primero medir qué escrituras y variantes pierden cobertura, y después comparar el costo de entrenamiento y la mejora de evaluación.
