# DATA-192 — baseline real de la RNN multitarea COMPRENSIÓN-30

**Fecha:** 2026-12-08  
**Motor:** `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`  
**Versión:** 0.5.0  
**Informe agregado:** `reports/comprension30-rnn-multitask-baseline-2026-12-08.json`

## Ejecución real

- Workflow: [48057049091](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48057049091)
- Artefacto de métricas: `16165927832`
- Pruebas automatizadas: 3,022 completadas correctamente antes del entrenamiento.
- Datos: 1,940 documentos DATA-77; 3,954 ejemplos de entrenamiento; 1,496 de calibración; 10,368 de evaluación.
- Fuente externa: 298 anotaciones LitBank, una obra/capítulo inglés, únicamente train; no se utilizó como test externo.
- Arquitectura: RNN Elman con BPTT, tokenSize 24, hiddenSize 16, máximo 96 tokens, una época.
- Ocho cabezas: character, memory, event, dialogue, reference, temporal, causal y coherence.

## Métricas obtenidas

| Métrica | Resultado |
|---|---:|
| Accuracy de entrenamiento (weak labels) | 61.13% |
| Accuracy de calibración (weak labels) | 56.68% |
| Accuracy de evaluación (weak labels) | 80.72% |
| Macro-F1 promedio entre tareas | 46.82% |
| Balanced accuracy promedio entre tareas | 50.04% |

El accuracy de evaluación, aislado, sobrestima la capacidad: los clasificadores se apoyan mucho en la clase mayoritaria `signal-absent`. Por eso el macro-F1 y la balanced accuracy son los indicadores más útiles para diagnosticar el estado actual.

| Cabeza | Accuracy | Macro-F1 | Balanced accuracy |
|---|---:|---:|---:|
| Character | 82.10% | 48.28% | 49.63% |
| Memory | 95.06% | 48.73% | 50.00% |
| Event | 78.94% | 50.40% | 50.62% |
| Dialogue | 61.27% | 46.67% | 50.04% |
| Reference | 62.50% | 39.60% | 50.07% |
| Temporal | 83.56% | 45.52% | 50.00% |
| Causal | 93.21% | 48.24% | 50.00% |
| Coherence | 89.12% | 47.12% | 50.00% |

## Cobertura lingüística y su interpretación

El informe registra ejemplos en 30/30 idiomas base y 97/97 etiquetas de variante en train, calibración y evaluación. Esto es cobertura de datos/particiones, no prueba de competencia humana ni de dominio equivalente entre variantes.

- Accuracy media por idioma: 83.24%; mínimo inglés 60.67% (600 ejemplos), máximo polaco 94.64% (168 ejemplos).
- Accuracy media por variante: 78.82%; mínimo `en` 29.17% (24 ejemplos), máximo `id-ID` 95.83% (144 ejemplos).
- La variante con solo 24 ejemplos no permite una conclusión estable; se requiere más volumen y evaluación independiente por variante.

## Diagnóstico prioritario de datos

Los positivos weak-label son extremadamente escasos en dos tareas críticas:

| Tarea | Positivos | Ejemplos de entrenamiento |
|---|---:|---:|
| Memory | 16 | 457 |
| Causal | 5 | 457 |
| Coherence | 34 | 457 |
| Temporal | 75 | 457 |

Esto explica por qué memory y causal no aprenden una separación fiable aunque su accuracy de evaluación parezca alta. La prioridad es aumentar ejemplos positivos verificables y equilibrados en los 30 idiomas, conservar su procedencia `weak/derived/AI-reviewed` y volver a entrenar sin alterar el test.

## Privacidad, derechos y estado

- Las etiquetas DATA-77 son supervisión léxica/estructural derivada; no son anotaciones humanas gold.
- El test permanece separado por obra/documento y se evalúa una sola vez tras seleccionar el modelo.
- Los ejemplos LitBank mantienen su atribución CC BY 4.0 y se usan solo en train.
- El checkpoint se genera en staging privado temporal del runner. El workflow publica únicamente el informe agregado; no publica el modelo ni textos fuente.
- `goldEvaluation=false` y `productionEligible=false`. El modelo no se declara listo para producto.

## Próximo paso

Ampliar la supervisión positiva de memory y causal, especialmente en idiomas/variantes con pocos ejemplos; incorporar las obras Wikisource solo después de revisión de derechos por página; luego repetir entrenamiento y exigir macro-F1/balanced accuracy por tarea y variante, no solo accuracy global.


## Alcance de este recibo

Este documento describe específicamente el run 48057049091 con LitBank como única fuente externa (298 ejemplos train-only). Es un baseline complementario, no una declaración del último estado del motor ni un reemplazo de otros recibos RNN que aparecen en la bitácora. No comparar sus métricas directamente con entrenamientos que incorporan paquetes narrativos externos distintos sin conciliar primero datos, particiones y configuración.
