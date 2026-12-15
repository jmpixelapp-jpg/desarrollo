# DATA-30 — evidencia de entrenamiento multifuente y evaluación 30/97

**Fecha de ejecución:** 2026-12-15  
**Workflow:** [DATA-30 fresh Tatoeba CC0 neural training — run 49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300)  
**Commit ejecutado:** `b43080f7776cf8fcc4e463c0d57ec4c1cabf3b80`  
**Job:** `Acquire fresh CC0 text and consume it in neural training` — completed/success.  
**Artefacto:** `data30-tatoeba-cc0-neural-2026-12-12`  
**SHA-256 ZIP:** `0cf402452e38e49abf7e4316643dc1bbf0d4173660cfcbed5651d290533dd1dc`  
**Retención del artefacto:** 30 días desde su publicación.

## Resultado del entrenamiento real

El workflow adquirió fuentes públicas, preparó texto train-only y ejecutó los modelos autoregresivos/subléxicos. El gate final verificó que las tres familias externas aportaran datos al optimizador y que la evaluación held-out contuviera exactamente 30 idiomas y 97 variantes.

| Indicador | Resultado |
|---|---:|
| Documentos en el feed agregado de entrenamiento | 102.146 |
| Documentos Tatoeba CC0 preparados | 86.970 |
| Idiomas representados por Tatoeba | 20 |
| Muestras Tatoeba consumidas por el optimizador | 12.162 |
| Documentos IndicCorpV2 preparados/aceptados | 13.607 |
| Documentos IndicCorpV2 en bengalí | 3.332 |
| Documentos IndicCorpV2 en hindi | 3.730 |
| Documentos IndicCorpV2 en tamil | 3.606 |
| Documentos IndicCorpV2 en urdu | 2.939 |
| Documentos Wikisource preparados | 47 |
| Ejemplos neuronales derivados de Wikisource | 376 |
| Idiomas base de Wikisource | 30 |
| Idiomas base en evaluación held-out | 30 |
| Pares idioma/variante en evaluación held-out | 97 |

**Distinción de contabilidad:** los documentos preparados no equivalen al número de muestras consumidas por el optimizador. El workflow reportó explícitamente 12.162 muestras de Tatoeba; Wikisource reportó 376 ejemplos neuronales. No se infiere el número de muestras de IndicCorpV2 a partir de sus documentos.

## Métricas del modelo experimental

- Modelo autoregresivo: versión `0.3.0`.
- Estado: `trained-and-evaluated-experimental-autoregressive-model`.
- Held-out bits per byte: **3,0053625491**.
- Held-out perplexity: **31,9804883511**.
- Macro por 30 idiomas: cross-entropy **3,3320937353**, perplexity **59,4323691356**, exactitud de siguiente carácter **18,28125 %**.
- Macro por 97 variantes: cross-entropy **3,4322765995**, perplexity **95,5084184772**, exactitud de siguiente carácter **18,63724 %**.
- La auditoría registró generación técnica no vacía en los 30 idiomas base. Esto acredita que el endpoint produjo caracteres; no certifica fluidez, corrección ni comprensión.

Como referencia histórica, un informe anterior registró 3,00848 bits/byte. La diferencia numérica frente a 3,00536 es pequeña y favorable, pero no se presenta como mejora causal: esta ejecución incorporó una mezcla de fuentes distinta y no constituye por sí sola una comparación controlada de una sola variable.

## Procedencia, separación y privacidad

- Tatoeba: fuente CC0; solo el split train se incorporó al feed de optimización.
- Wikisource: páginas fijadas por IDs/revisiones, convertidas a paquete privado train-only; el log confirmó 47 documentos y 376 ejemplos.
- IndicCorpV2: fuente train-only; aportó documentos en bn, hi, ta y ur.
- Los datos externos se excluyeron de calibración y test; se excluyó solapamiento exacto con esos conjuntos.
- El workflow verificó `rawTextPublished=false`, `humanGold=false` y `productionEligible=false`.
- El staging de texto y artefactos temporales privados se eliminó al finalizar.
- El artefacto contiene modelos y reportes agregados, no el corpus bruto.

## Limitaciones concretas

1. Tatoeba cubrió 20 idiomas en esta adquisición, no 30.
2. Wikisource aporta 376 ejemplos al optimizador: es una incorporación real, pero todavía pequeña frente a la necesidad de corpus literario diverso.
3. IndicCorpV2 refuerza cuatro idiomas, pero no cubre por sí solo las variantes regionales del proyecto.
4. La evaluación 30/97 informa el comportamiento del modelo en una tarea de predicción de siguiente carácter; no demuestra comprensión narrativa, traducción, razonamiento general ni calidad humana.
5. La auditoría de generación comprueba existencia/longitud de salida, no su calidad lingüística.
6. No se debe interpretar la cobertura de evaluación 30/97 como cobertura equivalente de entrenamiento 30/97.

## Próxima tanda de trabajo

- Aumentar documentos train-only de fuentes verificadas para los idiomas con menor cantidad de muestras y para los idiomas ausentes en Tatoeba.
- Ampliar el inventario Wikisource con nuevas obras independientes, no solo capítulos, respetando pins exactos y revisión de derechos.
- Ampliar el conjunto de fuentes multilingües con licencias por documento verificables y sin claves privadas.
- Medir por idioma y variante la cantidad real de ejemplos consumidos, no solo documentos preparados.
- Comparar el modelo con la misma partición held-out, tokenizador, semilla y configuración; publicar por separado resultados por fuente y por arquitectura.
- Mantener checkpoints reanudables y evitar publicar corpus o texto fuente privado.

**Conclusión:** hay entrenamiento neuronal multifuente real y evaluación held-out completa de 30 idiomas/97 variantes en esta ejecución. La cobertura de entrenamiento sigue desigual y no equivale a dominio de los 30 idiomas y 97 variantes. DATA-30 permanece abierto.
