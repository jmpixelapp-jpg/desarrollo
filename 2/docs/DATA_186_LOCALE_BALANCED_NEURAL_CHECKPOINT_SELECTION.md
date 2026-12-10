# DATA-186 — selección de checkpoints con validación equilibrada por locale

**Fecha:** 2026-12-09  
**Área:** DATA-30 / entrenamiento neuronal auxiliar  
**Estado:** implementación y pruebas unitarias añadidas en rama; entrenamiento real y CI de esta revisión pendientes.

## Problema

El entrenador MASSIVE ya calculaba macro-F1 por locale y aplicaba pesos de muestreo por locale durante el entrenamiento, pero seleccionaba el checkpoint mediante macro-F1 global. Esa métrica agregada puede seguir favoreciendo los locales con más ejemplos, aunque los locales pequeños reciban mayor peso durante las actualizaciones.

## Cambio

- Se añade `summarizeLocaleBalancedF1`: calcula la media aritmética del macro-F1 de cada locale representado, sin ponderar por cantidad de ejemplos.
- Los locales sin ejemplos en una partición se excluyen del promedio y se cuentan explícitamente como `missingLocales`; no se les asigna una puntuación artificial de cero.
- La selección del checkpoint de validación usa, en este orden, `macroLocaleF1`, macro-F1 global y cross-entropy como desempates.
- La calibración del exponente de corrección posterior utiliza el mismo criterio primario equilibrado.
- El informe privado registra `checkpointSelectionMetric`, `bestValidationMacroLocaleF1`, `macroLocaleF1` y el número de locales evaluados en el historial/calibración.
- El conjunto test permanece separado y no participa en selección ni calibración.

## Pruebas

Se añaden regresiones que comprueban que dos locales con F1 0,90 y 0,30 reciben el mismo peso incluso si uno tiene 1.000 ejemplos y el otro 10; el resultado debe ser 0,60, no un promedio dominado por el locale grande. También se validan entradas vacías, conteos negativos y métricas fuera de [0,1].

Prueba focal:
`node --test tests/massive-intent-neural-head.test.mjs`

Suite de Área 2:
`npm --prefix 2 test`

## Interpretación y límites

Este cambio corrige el criterio de selección del clasificador auxiliar MASSIVE; no implica por sí mismo que la exactitud, F1 ni la comprensión hayan mejorado. No se declara un resultado de entrenamiento hasta ejecutar el pipeline con el paquete privado adquirido, verificar su hash y publicar el informe agregado. MASSIVE cubre 29 locales exactos y 28 idiomas base, no los 30 idiomas/97 variantes del objetivo.

No se altera el MLP de referencia ni se declara superioridad frente a un Transformer. El benchmark comparativo debe conservar la misma partición por obra, tokenizer, presupuesto de pasos/tiempo, semilla y evaluación por locale; el test se consulta una sola vez tras seleccionar la configuración.

## Próximos experimentos priorizados

1. Ejecutar baseline anterior y versión locale-balanced con los mismos datos, semilla y presupuesto; comparar macro-F1 por locale, peor locale, cross-entropy y dispersión entre locales.
2. Auditar cobertura de train/validation/test por locale y clases antes del entrenamiento; no ocultar locales ausentes.
3. Incorporar tokenización subléxica UTF-8/byte fallback como experimento independiente frente a n-gramas de caracteres, con vocabulario y hashes versionados.
4. Probar un Transformer pequeño como candidato A/B sin retirar el baseline, usando particiones por documento/obra y el mismo presupuesto.
5. Extender la supervisión narrativa de memoria y causalidad: los positivos disponibles en el último informe del RNN (16 y 5, respectivamente) son insuficientes para conclusiones estables. No reciclar anotaciones débiles como gold ni aumentar artificialmente sus conteos.

## Trazabilidad

La rama de trabajo es `codex/data30-locale-balanced-training`. Los cambios quedan dentro de `2/`; no se modifica ni fusiona ninguna otra carpeta. La aceptación queda pendiente de ejecución real y CI.
