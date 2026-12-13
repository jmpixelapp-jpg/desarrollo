# DATA-30 — evaluación del entrenamiento ampliado Tatoeba CC0 + IndicCorpV2

**Fecha:** 2026-12-13  
**Run:** [GitHub Actions 49079838776](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49079838776)  
**Commit del código entrenado:** `21a682344362f35f7f7bfa6d6f423b4358fce2ec`  
**Estado:** workflow completo y correcto; candidato experimental, no apto para producción.

## Adquisición y uso efectivo

| Métrica | Resultado |
|---|---:|
| Documentos de entrenamiento disponibles | 102.099 |
| Documentos Tatoeba CC0 preparados y admitidos | 86.970 |
| Idiomas base representados por Tatoeba | 20 de 30 |
| Documentos IndicCorpV2 admitidos | 13.607 |
| Idiomas IndicCorpV2 | bengalí, hindi, tamil y urdu |
| Muestras del optimizador autoregresivo de Tatoeba | 976 |
| Muestras del optimizador autoregresivo de IndicCorpV2 | 226 |
| Total de muestras del candidato seleccionado | 94.175 |
| Evaluación reservada | 5.000 muestras |
| Cobertura de evaluación | 30 idiomas / 97 variantes |

Tatoeba cubre `ar, bn, cs, da, de, en, es, fr, he, hi, it, ja, nl, no, pl, pt, ru, sv, uk, zh`. No cubre los otros diez idiomas. La importación y entrenamiento fueron validados por el workflow; las frases originales, identificadores y hashes no se publicaron. La preparación privada y los artefactos temporales se eliminaron al terminar.

## Selección de modelo y muestreo

Se compararon candidatos con el mismo test reservado. El candidato seleccionado fue `expanded-external-feed-capacity-v0.7`:

- 94.175 muestras: 1.202 externas autorizadas y 92.973 originales.
- Entropía cruzada macro de calibración: **3,36131**.
- Exactitud macro de siguiente carácter en calibración: **21,38 %**.
- 9 de 97 variantes superaron el umbral de regresión; máxima regresión: **0,102**.
- Pasó la puerta de robustez definida por el proyecto.

También se probó un muestreo por familias que elevó las muestras externas a **11.622** (3.128 IndicCorpV2 y 8.494 Tatoeba), frente a 72.889 originales. Sin embargo, el candidato `family-balanced-external-feed-v1.1` no pasó la puerta de robustez: 18/97 variantes regresaron más de 0,02 de entropía y la regresión máxima fue **0,267**, por encima del máximo permitido de 0,25. Las variantes de capacidad y tasa de aprendizaje de esa distribución tampoco pasaron. Por tanto, el sistema no seleccionó automáticamente un muestreo más agresivo solo por incorporar más datos externos.

Este resultado corrige una interpretación importante: no es simplemente un fallo de muestreo. La distribución más equilibrada consumió más corpus externo, pero el modelo y/o esos ejemplos no generalizaron suficientemente bien en algunas variantes. Se conserva la puerta de robustez y no se fuerza ese candidato.

## Resultado final en el test reservado

- Entropía cruzada: **3,49516**.
- Perplexity: **32,95541**.
- Exactitud de siguiente carácter: **19,68 %**.
- Bits por byte: **3,03141**.
- Objetivos desconocidos: **40**.
- Cobertura: **5.000 muestras**, 30 idiomas y 97 variantes.
- Generación técnica: **30/30 idiomas**.

La línea base DATA-77 sin fuentes externas de la tanda anterior registró 3,00848 bits/byte y 32,0957 de perplexity. La comparación es orientativa: los candidatos y el tamaño de entrenamiento cambiaron, por lo que no se declara una mejora global de generalización. El resultado ampliado es ligeramente peor en esas dos métricas finales.

## Ablación de IndicCorpV2

Con hiperparámetros seleccionados y el mismo test reservado, el control sin IndicCorpV2 mantuvo 94.175 muestras del optimizador, porque el presupuesto global de muestreo se llenó con otras fuentes. En el control con IndicCorpV2, la entropía cruzada global fue **3,49516**; sin IndicCorpV2 fue **3,47891**. La ablación no demuestra una mejora global por añadir esa fuente.

En los cuatro idiomas objetivo, solo tamil mejoró en entropía cruzada. Bengalí, hindi y urdu empeoraron en esta comparación. Es una señal para revisar selección de textos, balance por idioma y adecuación de dominio antes de aumentar el peso de IndicCorpV2.

## Cobertura del tokenizador BPE

El tokenizador seleccionó **3.099 documentos**, con **1.577 externos** y **1.522 originales**. En 22 idiomas mantuvo ambas familias en la selección. Los idiomas sin muestra externa seleccionada fueron griego, persa, indonesio, coreano, rumano, tailandés, turco y vietnamita. La disponibilidad externa del inventario y la selección efectiva no son equivalentes; esta lista se refiere únicamente al recibo de este run.

## Decisiones y próximos experimentos

1. Mantener la puerta de robustez por variante: no adoptar v1.1/v1.2 ni capacidad v0.9 mientras fallen.
2. Investigar por qué IndicCorpV2 perjudicó tres de sus cuatro idiomas en la ablación; revisar calidad, dominio, distribución de longitud y mezcla de scripts.
3. Preparar datos externos de mejor ajuste para los idiomas sin fuentes externas seleccionadas, con prioridad CJK, tailandés, coreano, vietnamita y persa.
4. Ejecutar ablaciones por fuente y por idioma manteniendo exactamente el mismo presupuesto y split.
5. Comparar en test solo después de seleccionar en calibración; no ajustar hiperparámetros usando el test.
6. Mantener `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

## Integridad, licencias y privacidad

Tatoeba se admitió solo con CC0-1.0. IndicCorpV2 se admitió con su versión y commit fijados, integridad de archivos comprobada y partición train-only. Ninguna fuente externa se añadió al inventario de corpus original DATA-30. La evaluación reservada se mantuvo separada y los recibos agregados no contienen textos fuente, IDs individuales ni hashes de documentos.


## Ejecución posterior — dosis externa v1.3 y modelos BPE (run 49081385491)

La ejecución [49081385491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49081385491), commit `fa378ff3e7093dfb3a163cdf84f8f3f53215f342`, terminó en `completed / success`. Se verificaron adquisición fresca CC0, consumo por el optimizador, evaluación reservada, publicación de artefactos agregados y eliminación del staging privado.

### Consumo confirmado por modelo

| Ruta | Documentos disponibles | Muestras externas consumidas | Muestras originales | Total de muestras |
|---|---:|---:|---:|---:|
| Tokenizador BPE | 3.099 seleccionados | 1.577 | 1.522 | 3.099 documentos |
| LM autoregresivo de caracteres seleccionado | 102.099 | 1.202 | 92.973 | 94.175 |
| BPE MLP | 5.642 | 13.746 | 34.254 | 48.000 |
| BPE Transformer | 5.642 | 13.746 | 34.254 | 48.000 |

En los modelos BPE, las muestras externas se desglosan en **11.346 Tatoeba CC0** y **2.400 IndicCorpV2**. En el LM de caracteres seleccionado se consumieron **976 Tatoeba** y **226 IndicCorpV2**. Esto distingue documentos disponibles de ejemplos que realmente llegaron a cada optimizador.

### Resultado del candidato de dosis v1.3

El candidato `family-balanced-external-feed-dose-v1.3` consumió 48.000 muestras (9.606 externas y 38.394 originales), pero fue rechazado por la puerta de robustez: **39/97 variantes** con regresión superior a 0,02, regresión máxima **0,81893** y caída de exactitud macro de calibración de **0,01333**. El modelo seleccionado permaneció en `expanded-external-feed-capacity-v0.7`; no se promovió v1.3 ni se declara mejora causada por su dosis externa.

### Evaluación de los modelos BPE

| Modelo | Muestras de evaluación | Entropía cruzada | Perplexity | Exactitud siguiente token | Bits/byte |
|---|---:|---:|---:|---:|---:|
| BPE MLP | 3.840 | 5,13912 | 170,56550 | 5,55 % | 3,51487 |
| BPE Transformer | 3.840 | 4,71955 | 112,11784 | 5,29 % | 3,22791 |

Ambos modelos son experimentales y no elegibles para producción. Sus evaluaciones son de 3.840 muestras (8.100 bytes objetivo), por lo que no deben compararse como si fueran el mismo protocolo de 5.000 muestras del LM de caracteres. Los bits/byte son diagnósticos del mismo conjunto de prueba, pero los tokenizadores y unidades de predicción difieren.

### Confirmación de la ablation IndicCorpV2

La ablación del LM de caracteres mantuvo los mismos hiperparámetros y el mismo test reservado de 5.000 muestras. Con IndicCorpV2: entropía cruzada **3,49516**, bits/byte **3,03141**, exactitud **19,68 %**. Sin IndicCorpV2: entropía cruzada **3,47891**, bits/byte **3,01732**, exactitud **18,26 %**. La fuente mejoró exactitud agregada, pero empeoró entropía y bits/byte; además, solo tamil mejoró en entropía entre los cuatro idiomas objetivo. No hay evidencia de mejora global atribuible a IndicCorpV2.

### Decisión operativa

1. Conservar el candidato v0.7 como selección experimental actual; no aumentar el peso externo por volumen.
2. Mantener separados los resultados de caracteres y BPE y no proclamar una victoria del Transformer por su menor entropía sin un protocolo de comparación pareado.
3. Priorizar nuevas fuentes externas sin secretos para los idiomas todavía sin cobertura licenciada y exacta, especialmente los de escritura CJK y los idiomas de baja cobertura.
4. El siguiente experimento de impacto debe aislar Tatoeba y otras fuentes una por una con el mismo split, semilla, hiperparámetros y presupuesto, además de publicar resultados por idioma/variante.
5. Se mantienen `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

El artefacto de entrenamiento se publicó en GitHub Actions como `data30-tatoeba-cc0-neural-2026-12-12`; contiene checkpoints y métricas agregadas, no el texto fuente privado.
