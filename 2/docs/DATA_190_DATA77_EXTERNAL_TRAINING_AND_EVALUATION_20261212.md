# DATA-190 — evaluación real del entrenamiento externo DATA-77 y comparación BPE (2026-12-12)

**Área:** DATA-30 / adquisición, preparación, trazabilidad, entrenamiento y evaluación  
**Commit evaluado:** `d09b64d766fe2217f956d67ca9aa85c65ad7c313`  
**Ejecución:** [DATA-30 autoregressive neural LM smoke #48964597435](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48964597435)  
**Estado:** smoke completado con éxito; modelos experimentales, no aptos para producción. Los datos, recibos detallados y pesos permanecieron en staging privado y se eliminaron al terminar el job.

## 1. Alcance de la ejecución

El smoke adquirió datos autorizados, aplicó los filtros train-only, entrenó y evaluó dos candidatos de modelo autoregresivo de caracteres, hizo una ablación de IndicCorp, entrenó dos modelos BPE sobre muestras comunes, comparó un Transformer causal BPE con un BPE-MLP y ejecutó comprobaciones de generación.

El éxito de CI significa que los pasos y gates configurados terminaron correctamente. No significa comprensión narrativa, calidad nativa, aceptación humana, exactitud de traducción ni preparación para producción.

## 2. Adquisición y documentos admitidos

| Procedencia | Documentos admitidos | Cobertura base | Licencia |
|---|---:|---:|---|
| Corpus original y suplementos originales del proyecto | 1.522 | 30 idiomas / 97 tags | Material del proyecto |
| Tatoeba `sentences_CC0.csv` | 86.970 | 20 idiomas base | CC0-1.0 |
| AI4Bharat IndicCorp v2 5K | 13.607 | bn, hi, ta, ur | CC0-1.0 |
| **Total** | **102.099** | — | — |

### Tatoeba

- Snapshot oficial: `2026-12-12T06:12:00.000Z`; versión `2026-12-12`.
- Bytes descargados e indexados: `41.878.100`.
- SHA-256: `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc`.
- Registros aceptados por el importador: 86.970; idiomas base: 20.
- Duplicados y solapamientos con calibración/test rechazados: 0 en esta ejecución.
- No hubo tags regionales explícitos: los registros se mapearon al idioma base. No se atribuye a Tatoeba cobertura de 97 variantes.

El conteo de documentos corresponde al staging preparado después de los gates del importador. No es el número de ejemplos que el optimizador consumió.

### IndicCorp v2 5K

- Documentos preparados y admitidos: 13.607.
- Distribución de documentos: bengalí (`bn`) 3.332; hindi (`hi`) 3.730; tamil (`ta`) 3.606; urdu (`ur`) 2.939.
- Duplicados y solapamientos con calibración/test rechazados: 0.
- Licencia registrada: `cc0-1.0`; split de admisión: train-only.

Estos cuatro idiomas ya están dentro del catálogo DATA-30. La incorporación de material por idioma base no prueba que el contenido represente todas sus variantes regionales.

## 3. Qué consumió realmente el optimizador de caracteres

El conjunto admitido contenía 102.099 documentos; el candidato de referencia `expanded-external-feed-v0.5` consumió **94.175 muestras**. El desglose por procedencia fue:

| Fuente | Muestras del optimizador | Porcentaje aproximado |
|---|---:|---:|
| Tatoeba CC0 | 976 | 1,04 % |
| IndicCorp v2 5K | 226 | 0,24 % |
| Datos del proyecto y suplementos originales | 92.973 | 98,72 % |
| **Total** | **94.175** | **100 %** |

Por tanto, los 86.970 registros Tatoeba y 13.607 documentos IndicCorp no se transformaron en 100.577 muestras del modelo. El muestreador, sus límites por locale/documento y el presupuesto total redujeron la contribución efectiva a 1.202 muestras.

La selección de hiperparámetros del candidato de referencia fue: vocabulario máximo 4.096; embedding 8; capa oculta 16; contexto 8; 2 épocas; tasa 0,035; máximo configurado 96.000 muestras; límite 96 muestras por documento; límite 1.024 por locale; semilla `30120826`.

## 4. Candidato alternativo equilibrado por familia

Se entrenó `family-balanced-external-feed-v0.9` con el mismo corpus de entrada, presupuesto y semilla. Elevó las muestras externas a 6.861 (5.375 Tatoeba y 1.486 IndicCorp), pero el resultado de calibración fue peor:

| Métrica de calibración | Exact-locale `v0.5` | Family-balanced `v0.9` |
|---|---:|---:|
| Entropía cruzada macro | **3,4261** | 3,4586 |
| Acierto macro de siguiente carácter | 18,9182 % | **19,4658 %** |
| Variantes con regresión frente a la referencia | 0/97 | 45/97 |
| Tasa de regresión por variante | 0 % | 46,39 % |
| Mayor regresión de entropía por variante | 0 | 0,3184 |
| Gate robusto | Aprobado | Rechazado |

El candidato por familias elevó el acierto macro, pero produjo demasiadas regresiones por variante y no superó el gate robusto. Se mantuvo como referencia `expanded-external-feed-v0.5`; no se incrementó el peso externo automáticamente.

Esta comparación mide dos estrategias de muestreo en el mismo pool de datos. No es una ablación causal de entrenamiento solo con datos propios frente a entrenamiento con fuentes externas.

## 5. Evaluación retenida del candidato de caracteres

La selección se hizo con calibración; el conjunto held-out se reservó para evaluación.

| Métrica | Resultado |
|---|---:|
| Objetivos retenidos | 5.000 |
| Entropía cruzada | 3,5631 |
| Perplexity | 35,2730 |
| Acierto del siguiente carácter | 18,58 % |
| Objetivos desconocidos | 40 |
| Bits por byte | 3,0904 |
| Grupos evaluados | 30 idiomas y 97 variantes |
| Comprobaciones de generación | 30/30 |

Los 30 controles confirmaron que se pudo generar al menos un carácter por idioma. Las longitudes generadas variaron de 3 a 48 caracteres; algunos idiomas produjeron secuencias muy cortas. Este control no evalúa fluidez, corrección gramatical, significado ni comprensión.

### Idiomas con peor resultado retenido

| Idioma | Entropía cruzada | Acierto siguiente carácter |
|---|---:|---:|
| Chino (`zh`) | 7,5922 | 2,34 % |
| Japonés (`ja`) | 6,2401 | 3,91 % |
| Coreano (`ko`) | 4,9058 | 21,88 % |
| Tailandés (`th`) | 4,3252 | 3,13 % |
| Polaco (`pl`) | 3,6999 | 15,63 % |
| Vietnamita (`vi`) | 3,5517 | 29,69 % |
| Rumano (`ro`) | 3,4820 | 12,50 % |
| Hindi (`hi`) | 3,4618 | 28,13 % |

El chino y el japonés son las debilidades más claras en esta evaluación. Tatoeba aportó solo un documento chino y dos japoneses; la adquisición de esa fuente no resuelve por sí sola la escasez de material útil en esos idiomas.

## 6. Ablación de IndicCorp

Se volvió a entrenar un control retirando los 13.607 documentos IndicCorp, con la misma configuración seleccionada y el mismo conjunto held-out. El held-out no se usó para seleccionar hiperparámetros.

| Métrica held-out | Con IndicCorp | Sin IndicCorp |
|---|---:|---:|
| Entropía cruzada | 3,5631 | **3,5354** |
| Perplexity | 35,2730 | **34,3087** |
| Acierto siguiente carácter | 18,58 % | **19,84 %** |
| Bits por byte | 3,0904 | **3,0663** |

En el agregado global, añadir IndicCorp empeoró esta medición retenida. Por idioma objetivo, la entropía cruzada mejoró en bengalí (`bn`), hindi (`hi`) y urdu (`ur`), pero empeoró en tamil (`ta`). De las 97 variantes, 46 mejoraron y 51 empeoraron al incluir IndicCorp.

Esto no demuestra que IndicCorp sea inútil. Sí demuestra que la admisión de documentos y la mejora de métricas son cosas distintas. Hace falta mejorar la calidad/selección de ejemplos y medir por idioma antes de aumentar su peso.

## 7. Tokenizador BPE y comparación BPE-MLP / Transformer

Se entrenó un tokenizador BPE multilingüe experimental con fallback de bytes:

- 3.099 documentos para el entrenamiento del tokenizador.
- 2.912 puntos de código distintos; 2.912 tokens de carácter.
- 256 tokens de fallback de bytes y 256 operaciones merge.
- 4.096 de vocabulario máximo.
- Cero fallos de round-trip en los controles ejecutados.

Después se entrenaron BPE-MLP y Transformer causal BPE con exactamente las mismas 43.200 muestras, los mismos documentos, la misma distribución de fuentes y los mismos datos de evaluación. Ambos incluyeron 601 muestras de Tatoeba y 119 de IndicCorp.

| Métrica BPE | BPE-MLP | Transformer causal |
|---|---:|---:|
| Entropía cruzada macro de calibración | 5,3567 | **4,7647** |
| Muestras held-out | 3.840 | 3.840 |
| Entropía cruzada held-out | 5,2598 | **4,6702** |
| Perplexity held-out | 192,44 | **106,72** |
| Acierto del siguiente token | 4,58 % | **6,56 %** |
| Regresiones de calibración por variante | — | 2/97 |
| Round-trip failures | 0 | 0 |

El selector eligió el Transformer causal BPE: superó el gate de regresiones por variante (2/97; 2,06 %) y redujo la entropía del test frente al BPE-MLP. Ambos modelos BPE siguen siendo experimentales. Las métricas de predicción de tokens BPE no deben compararse directamente con las métricas del modelo de caracteres: las unidades de predicción son distintas.

## 8. Fuente MOT no admitida

MOT v1.11 no se incorporó. El informe registra `motTrainingStatus=skipped-optional-source-gate` y `motTrainingFailureClass=unsafe-archive-or-layout`. No se cuentan documentos ni muestras de MOT como entrenamiento. La siguiente investigación debe aislar el miembro/ruta o problema de archivo que activó el gate; no se relajarán las comprobaciones de traversal, symlinks, hashes, tamaños, licencia o staging privado.

## 9. Límites y próximos trabajos técnicos

1. Diseñar y ejecutar un control de datos propios contra un candidato con externos bajo el mismo presupuesto, misma semilla y mismos criterios 30/97. La comparación family-balanced no sustituye esa ablación.
2. Medir por separado el efecto de Tatoeba; la ablación realizada aquí elimina IndicCorp, no Tatoeba.
3. Investigar la regresión de tamil y la baja entropía/acierto de chino, japonés, coreano y tailandés; mejorar la calidad del muestreo y la representación de esos sistemas de escritura antes de aumentar peso externo.
4. Diagnosticar el fallo de archivo MOT manteniendo todos los controles de integridad y seguridad.
5. Ejecutar el entrenamiento MASSIVE de forma real y documentar su F1; esta ejecución DATA-77 no sustituye esa validación.

**No se declara comprensión narrativa, competencia nativa, evaluación humana gold, calidad de traducción ni preparación para producción.** El informe de esta ejecución fija un punto de partida reproducible para las siguientes mejoras.