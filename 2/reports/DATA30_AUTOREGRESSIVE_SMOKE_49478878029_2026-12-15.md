# DATA-30 — resultado de entrenamiento autoregresivo con IndicCorpV2

**Fecha:** 15 de diciembre de 2026  
**Workflow:** [49478878029 — DATA-30 autoregressive neural LM smoke training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49478878029)  
**Commit ejecutado:** `1057224b1604c5cbcd0b038dae178d67906bed06`  
**Ámbito:** entrenamiento de prueba DATA-77 + fuente externa CC0 IndicCorpV2; no es una promoción a producción.

## Resultado de ejecución

- GitHub Actions terminó **SUCCESS**: build de contratos, entrenamiento de candidatos, verificación del informe y generación en 30 idiomas.
- Entrenamiento disponible: **15.129 documentos** y **6.295.748 puntos de código Unicode** en el recibo de procedencia.
- El candidato seleccionado consumió **81.441 muestras** del optimizador, dentro del máximo configurado de 96.000.
- Cobertura del corpus de entrenamiento y de evaluación: **30 idiomas base y 97 variantes exactas**.
- Generación: **30/30 pruebas de humo** produjeron caracteres nuevos. Esto verifica ejecución, no calidad semántica.
- Los textos fuente y checkpoints privados se eliminaron del runner al finalizar. El recibo indica `rawTextPublished=false`, `humanGold=false` y `productionEligible=false`.

## Consumo real de la fuente externa

IndicCorpV2 fue la única fuente externa incorporada a esta ejecución autoregresiva. El importador había preparado 13.607 documentos CC0 de cuatro idiomas: bengalí, hindi, tamil y urdu. El optimizador del candidato seleccionado consumió **4.096 muestras** de esa fuente.

| Contador del candidato seleccionado | Valor |
|---|---:|
| Total de muestras del optimizador | 81.441 |
| Muestras de IndicCorpV2 CC0 | 4.096 |
| Proporción externa efectiva | **5,03 %** |
| Idiomas externos disponibles | 4 de 30 |
| Idiomas externos con muestras reales | 4 de 4 |

La cobertura externa es parcial y se reporta como tal. No significa que IndicCorpV2 aporte datos a los 30 idiomas ni que sus ejemplos representen variantes regionales adicionales.

## Selección y evaluación

La selección de hiperparámetros usa calibración, no el test retenido. El candidato con mayor capacidad y equilibrio de fuentes por disponibilidad (`family-balanced-external-feed-capacity-v0.9`) pasó el gate de robustez de variantes y obtuvo la menor pérdida de calibración entre los candidatos elegibles:

- Calibración macro: cross-entropy **3,3234**; exactitud del siguiente carácter **22,15 %**.
- Evaluación retenida: 5.000 muestras; cross-entropy **3,4687**; perplexity **32,0957**; exactitud del siguiente carácter **19,82 %**; **3,0085 bits/byte**.
- Promedio retenido por idioma: cross-entropy **3,2988**.
- Promedio retenido por variante: cross-entropy **3,4360**.

### Comparación dentro de la misma ejecución

El candidato v0.5 es el comparador externo de referencia. Ambos se evaluaron sobre el mismo test retenido de 5.000 muestras.

| Métrica | v0.5 | Capacidad v0.9 seleccionado |
|---|---:|---:|
| Perplexity | 35,9357 | **32,0957** |
| Bits/byte | 3,1065 | **3,0085** |
| Exactitud siguiente carácter | **19,84 %** | 19,82 % |
| Cross-entropy macro por idioma | 3,4655 | **3,2988** |
| Cross-entropy macro por variante | 3,5538 | **3,4360** |

En esta comparación, v0.9 reduce perplexity aproximadamente **10,7 %** y bits/byte **3,2 %**, mientras que su exactitud del siguiente carácter queda 0,02 puntos porcentuales por debajo. No todas las métricas mejoran.

El candidato de 96.000 muestras v1.6 no fue elegido: aun con mayor volumen, no pasó el gate de robustez de las 97 variantes. Otro candidato (capacidad v0.7) obtuvo métricas de test algo mejores que v0.9 en esta ejecución, pero la selección no usa test; v0.9 fue elegido por validación y robustez. No se debe cambiar la selección después de mirar el test retenido.

## Límites y próximos pasos técnicos

1. La fuente externa cubre solo cuatro idiomas base; hacen falta nuevas fuentes públicas/licenciadas para elevar la cobertura externa de los 30.
2. El 5,03 % de muestras externas efectivamente consumidas mejora frente a la corrida histórica auditada, pero aún queda mucho material preparado fuera del optimizador.
3. Los datos IndicCorpV2 no acreditan variantes regionales ni escritos literarios originales del proyecto.
4. El smoke test acredita entrenamiento, calibración y generación de caracteres; no demuestra comprensión, razonamiento ni calidad lingüística humana.
5. El nuevo recibo incorporará explícitamente el candidato seleccionado y el porcentaje de muestras externas reales, con pruebas de conciliación del total por fuente.

**Conclusión:** hubo aprendizaje neuronal efectivo y evaluación retenida en 30 idiomas/97 variantes. Es un avance experimental verificable, no la finalización de DATA-30.
