# COMPRENSIÓN-30 — case-folding Unicode sensible al locale en el RNN secuencial

**Fecha:** 2026-12-12  
**Estado:** corrección de representación implementada; validación de software pendiente; mejora de comprensión no medida.  
**Motor:** `NarrativeNeuralSequenceEngine`.

## Problema observado

`tokenizeComplete` segmentaba palabras con `Intl.Segmenter(locale)`, pero convertía el texto a minúsculas con el locale neutro `und` antes de segmentar y generar embeddings Unicode hasheados.

En turco, el mapeo de mayúsculas I/İ es dependiente del idioma. La secuencia `IĞDIR İZMİR` se convertía con `und` en `iğdir i̇zmi̇r`, mientras que el case-folding turco produce `ığdır izmir`. Esos resultados representan tokens diferentes y alteran las señales que recibe la red para una variante turca.

## Hipótesis

Usar `toLocaleLowerCase(locale)` antes de segmentar y calcular embeddings preservará la identidad léxica de las variantes con reglas de casing especiales, especialmente turco, sin alterar los límites Unicode del segmentador. Para locales inválidos, el fallback neutral seguirá siendo determinista.

## Cambio implementado

- `src/narrative-neural-sequence-engine.ts`: case-folding locale-aware antes de `Intl.Segmenter` y de los hashes de token.
- `NARRATIVE_NEURAL_SEQUENCE_VERSION`: pasa de `0.5.0` a `0.5.1` porque cambia la normalización de entrada. `fromArtifact` rechaza versiones anteriores; los estados recurrentes de otra versión ya son incompatibles.
- `tests/narrative-neural-sequence-engine.test.mjs`: caso directo `IĞDIR İZMİR` con `tr-TR`, comparación frente al locale inglés y rechazo de checkpoints 0.5.0.
- Se conserva la prueba existente de fallback Unicode cuando `Intl.Segmenter` rechaza un locale inválido.

## Disciplina experimental

| Campo | Valor |
|---|---|
| Datos/corpus | Ninguno; no se leyó ni procesó corpus |
| Particiones | No aplica |
| Configuración de entrenamiento | No aplica |
| Semillas | No aplica; no hubo entrenamiento |
| Versión anterior | RNN 0.5.0 |
| Versión nueva | RNN 0.5.1 |
| Métrica funcional | Tokens normalizados: `iğdir i̇zmi̇r` frente a `ığdır izmir` |
| Métricas neuronales | No medidas |
| Gold humano / evaluación narrativa | No realizada |
| Checkpoint | No entrenado ni publicado |

## Límites y decisión

La prueba demuestra que la normalización turca produce los tokens lingüísticamente esperados y evita reutilizar checkpoints codificados bajo la normalización anterior. No demuestra que el RNN comprenda mejor narraciones turcas ni que mejore el rendimiento agregado.

**Decisión:** conservar como corrección de representación pendiente de CI. No entrenar con DATA-77: el registro del productor declara que sus textos son asistidos por IA, no gold y no elegibles para intake de producto. Próximo paso: cuando se admita un conjunto narrativo auténtico y una evaluación independiente por variante, reentrenar desde cero y comparar 0.5.0/0.5.1 bajo particiones y condiciones válidas. No cargar pesos 0.5.0 en el motor 0.5.1.
