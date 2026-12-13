# DATA-30 — recibo de entrenamiento neuronal Tatoeba CC0 + IndicCorpV2

**Fecha:** 2026-12-13  
**Workflow:** [49098818417 — DATA-30 fresh Tatoeba CC0 neural training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49098818417)  
**Commit entrenado:** `88982435408951daead3a8a060fa6a3151bee4cc`  
**Estado:** ejecución completa y correcta; modelos experimentales, no aptos para producción.

## 1. Adquisición y documentos admitidos

| Procedencia | Documentos admitidos | Idiomas base | Partición |
|---|---:|---:|---|
| Tatoeba CC0 | 86.970 | 20 | train-only |
| IndicCorpV2 CC0 | 13.607 | 4 | train-only |
| Material original DATA-30 | 1.522 | 30 | train |
| **Total** | **102.099** | — | — |

IndicCorpV2 por idioma: bengalí `bn` 3.332; hindi `hi` 3.730; tamil `ta` 3.606; urdu `ur` 2.939.

Tatoeba se obtuvo desde el export CC0 oficial fresco con versión de recuperación `2026-12-12`. Aportó registros de 20 idiomas: `ar, bn, cs, da, de, en, es, fr, he, hi, it, ja, nl, no, pl, pt, ru, sv, uk, zh`. No se infirieron variantes regionales desde etiquetas base.

Los documentos externos son inventario admitido; no equivalen a muestras del optimizador.

## 2. Consumo efectivo en el LM autoregresivo de caracteres

El candidato seleccionado consumió **94.175 muestras**:

| Familia | Muestras | Participación |
|---|---:|---:|
| Original DATA-30 | 92.973 | 98,72 % |
| Externa autorizada | 1.202 | 1,28 % |
| └ Tatoeba CC0 | 976 | 1,04 % |
| └ IndicCorpV2 | 226 | 0,24 % |

La selección no se basó en el tamaño de los archivos descargados: los contadores provienen del recibo del optimizador. IndicCorpV2 aportó 55 muestras al LM de caracteres en cada uno de `bn`, `hi`, `ta` y `ur`. Tatoeba aportó 976 muestras repartidas en 20 idiomas. Las otras dos arquitecturas subléxicas consumieron 2.400 muestras de IndicCorpV2 cada una.

## 3. Evaluación reservada del LM de caracteres

El test independiente conservó 5.000 objetivos y cubrió 30 idiomas y 97 variantes exactas:

| Métrica | Resultado |
|---|---:|
| Entropía cruzada | 3,495155 |
| Perplejidad | 32,955410 |
| Exactitud del siguiente carácter | 19,68 % |
| Bits por byte UTF-8 | 3,031408 |
| Objetivos desconocidos | 40 |
| Pares idioma/variante evaluados | 97/97 |

Macro por idioma: entropía cruzada 3,354586 y exactitud 19,97 %. Macro por variante: entropía cruzada 3,467245 y exactitud 19,73 %.

La generación técnica produjo texto para los 30 idiomas base. Esto verifica ejecución del modelo, no calidad lingüística ni comprensión.

## 4. Ablación emparejada de IndicCorpV2

Se comparó con el mismo presupuesto de 94.175 muestras, los mismos hiperparámetros y el mismo test reservado, retirando IndicCorpV2 del entrenamiento:

| Métrica | Con IndicCorp | Sin IndicCorp |
|---|---:|---:|
| Entropía cruzada | 3,495155 | 3,478908 |
| Perplejidad | 32,955410 | 32,424299 |
| Exactitud siguiente carácter | 19,68 % | 18,26 % |
| Bits por byte | 3,031408 | 3,017316 |

La fuente subió la exactitud global en 1,42 puntos, pero empeoró entropía cruzada en 0,016247 y bits/byte en 0,014092. En los cuatro idiomas objetivo solo tamil mejoró en entropía cruzada; bengalí, hindi y urdu retrocedieron. En las 97 variantes, 40 mejoraron y 57 empeoraron.

**Decisión:** no aumentar automáticamente el peso de IndicCorpV2. Mantenerlo train-only y estudiar selección de registros, dominio, longitud y distribución por idioma antes de otro experimento. La cantidad de documentos por sí sola no demuestra utilidad.

## 5. Candidatos BPE y puerta de robustez

El Transformer obtuvo mejores métricas agregadas de calibración que BPE-MLP, pero no superó la puerta por variante: 10/97 variantes tuvieron regresiones superiores al umbral y la regresión máxima fue 0,2637, por encima del máximo permitido de 0,25. El candidato seleccionado fue BPE-MLP. Ningún candidato se declara apto para producción.

## 6. Gaps que deben guiar la siguiente adquisición

Los mayores valores de entropía cruzada por idioma en el test fueron:

| Idioma | Entropía cruzada |
|---|---:|
| Chino mandarín (`zh`) | 7,2424 |
| Japonés (`ja`) | 5,3902 |
| Coreano (`ko`) | 4,8355 |
| Tailandés (`th`) | 4,0647 |
| Polaco (`pl`) | 3,7098 |
| Checo (`cs`) | 3,6662 |

Entre las variantes, las mayores pérdidas fueron `zh-HK` (7,9895), `zh-Hant-TW` (7,0199), `zh-Hant-HK` (7,0029), `zh-CN` (6,9356) y `zh-TW` (6,8918).

Prioridad de la siguiente tanda: adquirir material de texto autorizado y adecuado para dominio en chino simplificado/tradicional, japonés, coreano y tailandés. El corpus externo no debe atribuirse a una variante exacta si la fuente solo identifica el idioma base. Las nuevas muestras deben compararse con ablaciones emparejadas y mantener la evaluación reservada sin cambios.

## 7. Privacidad y estado final

- Tatoeba e IndicCorpV2 se mantuvieron train-only; no se usaron para calibración ni test.
- El informe del workflow confirma `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.
- Se publicó un artefacto de seis archivos derivados/checkpoints, de 3.945.428 bytes, con retención limitada de 30 días.
- El job eliminó los directorios privados de textos fuente y artefactos temporales después de la publicación.
- La ejecución finalizó `success`; no se afirma mejora global por incorporar estas fuentes.

**Conclusión:** DATA-30 verificó consumo real de 1.202 muestras externas en el LM de caracteres y 2.400 muestras IndicCorp por cada modelo BPE. La evaluación no justifica aumentar su peso: las pérdidas globales de caracteres empeoraron frente a la ablación sin IndicCorp y el Transformer BPE falló la puerta de robustez. El próximo ciclo debe priorizar calidad y adecuación de datos para CJK/tailandés, no solo volumen.
