# DATA-30 — experimento de ponderación de fuentes CC0 con presupuesto fijo

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y pruebas añadidas; nueva CI y resultados del entrenamiento pendientes.  
**Objetivo:** aumentar la fracción de muestras reales de fuentes CC0 subrepresentadas en el gradiente sin aumentar los pasos del optimizador ni reducir las cuotas por idioma/variante.

## Problema medido

Las ejecuciones anteriores admitieron 13.607 documentos IndicCorpV2, pero el predictor autoregresivo consumió solo una pequeña fracción de las muestras disponibles. Tatoeba también entraba en la selección con un reparto limitado. El intercalado uniforme daba la misma oportunidad por fuente en cada locale, independientemente de la cantidad real de material autorizado disponible.

La conclusión operativa es que documentos admitidos y muestras de entrenamiento no son equivalentes. El recibo debe contar ambos por separado.

## Cambio experimental

Se añade un intercalado determinista de fuentes con pesos enteros entre 1 y 8. El peso solo cambia el orden de extracción dentro de cada combinación exacta idioma/variante y reubica el presupuesto ya existente. Nunca crea copias ni amplía el máximo de muestras.

Cuando la fuente está presente:
- IndicCorpV2 CC0 (`bn`, `hi`, `ta`, `ur`): peso 4.
- Tatoeba CC0 fresco: peso 4.
- El resto de fuentes conserva peso 1.

Los pesos no se aplican a Wikisource CC BY-SA; esa fuente conserva su atribución y su política actual. Tampoco se infieren variantes regionales a partir de los cuatro idiomas base de IndicCorpV2.

El mismo reparto se usa al seleccionar documentos para el tokenizador BPE y al formar las muestras del LM de caracteres, BPE-MLP y Transformer BPE. El recibo expone los pesos efectivos, documentos seleccionados y muestras reales por fuente.

## Comparación justa

El LM de caracteres compara:
1. `expanded-external-feed-v0.5`: presupuesto 96k con intercalado sin ponderar.
2. `expanded-external-feed-weighted-v0.6`: el mismo presupuesto, arquitectura, semilla, épocas, tasa de aprendizaje, límites por documento y locale, con solo la procedencia ponderada.

La ejecución aborta si ambos candidatos no tienen exactamente el mismo total de muestras, el mismo número por idioma base y el mismo número por locale. Solo puede variar `samplesBySource` y `samplesByLocaleAndSource`.

La calibración en 30 idiomas y 97 variantes elige el candidato y aplica la compuerta de regresión por variante existente. El test DATA-77 de 5.000 objetivos retenidos se evalúa después de la selección y nunca determina hiperparámetros.

## Pruebas añadidas

- La función de intercalado verifica orden, determinismo, límites de peso y ausencia de duplicados.
- El LM de caracteres demuestra que una cuota 4:1 cambia 20/80 la procedencia de las muestras, manteniendo el presupuesto en 100.
- La selección de documentos del tokenizador verifica una cuota 4:1 con un máximo fijo de 20 documentos.
- BPE-MLP y Transformer verifican la misma reubicación 20/80, con el mismo presupuesto de 100 y distribución locale idéntica.

## Criterio de decisión

No se declarará mejora por el aumento de la cuota CC0. La ponderación solo se conservará si el candidato supera la comparación de calibración y la compuerta robusta de las 97 variantes; las métricas retenidas se informarán por separado. Un deterioro del test o de los idiomas cubiertos será un resultado negativo que debe quedar documentado.

Todos los corpus externos siguen siendo auxiliares train-only: no amplían el inventario de escritos originales, no producen gold humano, no acreditan variantes regionales y no habilitan ningún checkpoint para producción.
