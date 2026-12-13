# DATA-30 — recibo verificable de entrenamiento Tatoeba + IndicCorpV2 + MOT

**Fecha del workflow:** 2026-12-13  
**Workflow:** [49112600610](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49112600610) — `success`  
**Rama:** `data30/tatoeba-freshness-guard-20261213`  
**Alcance:** solo evidencia de `2/`; datos externos train-only.

## Consumo real, no solo adquisición

El artefacto del workflow contiene el informe agregado `comprension30-neural-char-lm-report.json` y los artefactos de modelo/tokenizador. Se verificaron los contadores del informe directamente.

| Fuente | Documentos preparados/admitidos | Idiomas | Muestras del optimizador del LM de caracteres |
|---|---:|---:|---:|
| Tatoeba CC0-1.0 | 86.970 | 20 | 970 |
| IndicCorpV2 CC0-1.0 | 13.607 | 4 (bn, hi, ta, ur) | 220 |
| MOT CC BY 4.0 | 4.607 | 9 | 509 |
| **Total externo** | **105.184** | **combinación de fuentes** | **1.699** |

El entrenamiento total del LM de caracteres utilizó 106.706 documentos y 94.175 muestras: 92.476 muestras de fuentes originales del proyecto y 1.699 de las tres fuentes externas (1,80 % de las muestras del optimizador). La cobertura declarada del conjunto de entrenamiento fue 30 idiomas y 97 etiquetas exactas; no significa que cada fuente cubra por sí sola esas 97 variantes.

MOT superó finalmente los gates y tuvo consumo efectivo en los tres optimizadores:
- LM de caracteres: 509 muestras en 9 idiomas.
- BPE-MLP: 5.851 muestras en 9 idiomas.
- Transformer BPE: 5.851 muestras en 9 idiomas.

IndicCorpV2 aportó 220 muestras al LM de caracteres y 1.867 a cada modelo subléxico. Para el tokenizador se seleccionaron 4.039 documentos en total, de los que 2.517 pertenecían a la familia externa.

## Evaluación independiente del LM de caracteres

Test reservado: 5.000 objetivos, con métricas por 30 idiomas y 97 variantes.

| Métrica | Resultado |
|---|---:|
| Cross-entropy | 3,505170 |
| Perplejidad | 33,287116 |
| Exactitud de siguiente carácter | 19,14 % |
| Bits por byte | 3,040094 |
| Objetivos desconocidos | 64 |

La ablación emparejada de IndicCorp mantuvo los mismos hiperparámetros, presupuesto total de 94.175 muestras y test reservado:
- Con IndicCorp: CE 3,505170; BPB 3,040094; exactitud 19,14 %.
- Sin IndicCorp: CE 3,471821; BPB 3,011169; exactitud 18,78 %.
- Diferencia: la exactitud subió 0,36 puntos, pero CE y BPB empeoraron. El macro de CE de los cuatro idiomas objetivo mejoró ligeramente; Hindi y Urdu mejoraron, mientras Bengali y Tamil retrocedieron.
- En las 97 variantes, 39 mejoraron y 58 retrocedieron.

**Conclusión:** IndicCorp no demuestra una mejora global del LM de caracteres en este ciclo. No se aumenta su peso automáticamente; se conserva el resultado negativo para orientar el siguiente experimento de muestreo y equilibrio.

## Resultado separado de BPE

La selección por calibración comparó BPE-MLP y Transformer con el mismo presupuesto común de 48.000 muestras y cobertura de calibración suficiente en las 97 variantes. El Transformer fue seleccionado como candidato experimental:
- Macro cross-entropy de calibración por variante: 4,770070.
- Macro bits/byte por variante: 3,416046.
- Exactitud macro de siguiente token por variante: 7,16 %.
- Regresiones en calibración frente al baseline: 3/97 (3,09 %); regresión máxima 5,84 %.
- El BPE-MLP obtuvo macro cross-entropy 5,301517 por variante.

Este resultado permite seleccionar Transformer para el siguiente test, pero **no** equivale a una evaluación held-out de BPE ni a elegibilidad de producción. El informe marca `selectedForProduction=false`.

## Integridad y límites

- Licencias registradas: Tatoeba CC0-1.0; IndicCorpV2 CC0-1.0; MOT CC BY 4.0.
- Las fuentes externas se mantienen train-only; no se incorporan a calibración/test.
- No se publican textos fuente ni identificadores privados.
- `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`.
- El estado de Wikisource en esta ejecución fue `not-requested`; sus documentos y muestras consumidas fueron cero.
- Los contadores de documentos no se presentan como muestras entrenadas: los dos valores se informan por separado.

## Siguiente experimento guiado por evidencia

1. Mantener congelada la evaluación reservada y no incrementar el peso global de IndicCorp.
2. Ajustar el muestreo externo por idioma y familia de fuente, midiendo especialmente bn y ta, donde la ablación detectó regresión.
3. Ejecutar el test held-out del candidato Transformer BPE seleccionado por calibración, sin usar el test para seleccionar hiperparámetros.
4. Avanzar con la admisión UN Parallel Corpus solo después de fijar bytes/SHA-256 y probar el adaptador TEI; el descubrimiento de enlaces por sí solo no cuenta como adquisición ni entrenamiento.

