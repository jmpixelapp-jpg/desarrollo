# DATA-30 — auditoría de evidencia BPE en evaluación reservada

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación propuesta en rama; pendiente de CI.

## Problema corregido

El auditor agregado `audit-neural-run-evidence.mjs` verificaba el modelo autoregresivo de caracteres, pero no conciliaba los dos modelos BPE que el entrenador ya produce. Por tanto, el informe de auditoría podía pasar sin comprobar que MLP y Transformer:

- hubieran consumido el mismo presupuesto y distribución de muestras;
- conservaran 30 idiomas y 97 locales en el entrenamiento;
- tuvieran evaluación reservada por cada idioma y variante;
- fueran comparados sobre el mismo número de objetivos por variante;
- mantuvieran sus estados experimentales y no aptos para producción.

## Cambio

El auditor ahora valida los recibos BPE-MLP y BPE-Transformer dentro del informe autoregresivo. Concilia los totales de muestras por idioma, locale, fuente y locale/fuente; exige el mismo tokenizador y distribución de entrenamiento; valida métricas globales y por locale; y calcula diferencias emparejadas de entropía, bits/byte y regresiones por variante.

La auditoría emite advertencias explícitas cuando la profundidad held-out por variante es insuficiente, el Transformer empeora bits/byte o supera el umbral de regresiones. No promueve automáticamente ninguna arquitectura.

## Pruebas añadidas

- Evaluación BPE completa en 30 idiomas y 97 variantes.
- Rechazo de una variante sin evaluación reservada.
- Rechazo de distribuciones de entrenamiento distintas.
- Rechazo de cantidades de objetivos diferentes en la comparación por variante.
- Advertencias ante empeoramiento global o regresiones regionales.

## Interpretación

Este cambio fortalece la evaluación; no añade corpus, no ejecuta entrenamiento y no demuestra una mejora del modelo. Los resultados BPE deben seguir siendo experimentales, con particiones reservadas y procedencia separada. La CI debe confirmar la suite antes de considerar integrado el cambio.
