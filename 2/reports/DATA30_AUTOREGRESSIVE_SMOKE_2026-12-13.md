# DATA-30 — recibo del entrenamiento autoregresivo experimental DATA-77

**Fecha:** 2026-12-13  
**Ámbito:** `2/`  
**Run:** [GitHub Actions 49079838756](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49079838756)  
**Estado:** completado correctamente; modelo experimental, no apto para producción.

## Resultado verificable

- Modelo: `0.3.0`, arquitectura `unicode-configurable-context-character-embedding-tanh-softmax-autoregressive-v3`.
- Documentos de entrenamiento: **15.129**.
- Documentos de calibración: **191**.
- Evaluación reservada: **5.000 muestras**, 8.317 bytes UTF-8 de objetivos.
- Entropía cruzada held-out: **3,468721**.
- Perplexity held-out: **32,0957**.
- Exactitud de siguiente carácter held-out: **19,82 %**.
- Bits por byte: **3,00848**.
- Objetivos fuera del vocabulario: **40**.
- Pruebas de generación: **30/30 idiomas**, todas generaron al menos un carácter.
- Cobertura de evaluación: **30 idiomas y 97 variantes**.
- Estado declarado por el propio recibo: `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`.

La calibración seleccionó entre dos candidatos: `expanded-external-feed-v0.5` obtuvo entropía cruzada macro **3,49834** y exactitud **18,79 %**; `expanded-sample-budget-v0.3` obtuvo **3,70462** y **17,18 %**. El conjunto de hiperparámetros elegido alcanzó en calibración entropía cruzada macro **3,32341** y exactitud **22,15 %**. La evaluación final se hizo en el conjunto reservado, no usado para seleccionar hiperparámetros.

## Consumo real y cobertura del tokenizador

El recibo del tokenizador informa **2.098 documentos** usados para construir el vocabulario BPE:

| Familia de procedencia | Documentos seleccionados |
|---|---:|
| Corpus externo con licencia aprobada | 576 |
| Corpus original del proyecto | 1.522 |
| **Total** | **2.098** |

La selección externa se distribuyó en cuatro idiomas que tenían datos externos disponibles: bengalí (**144**), hindi (**154**), tamil (**134**) y urdu (**144**). En esos cuatro idiomas se mantuvo también muestra original. Para los otros 26 idiomas, el recibo disponible solo muestra familia original en la selección BPE. Esto confirma que el muestreo equilibrado ya consume datos externos, pero también identifica una brecha de adquisición importante: **la diversidad externa del tokenizador todavía no alcanza los 30 idiomas**.

El modelo declara como fuente externa train-only `ai4bharat-indiccorp-v2-5k`; el split DATA-77 mantiene train, calibración y test separados, y excluye solapamientos exactos de texto entre la fuente externa de entrenamiento y calibración/test. Este run no es evidencia de consumo de Tatoeba: ese experimento tiene un run separado aún pendiente.

## Señales de calidad que requieren trabajo

Los resultados por idioma muestran desigualdad sustancial. Entre los resultados más débiles de exactitud de siguiente carácter held-out están:

- Chino mandarín: **2,34 %**, con 8 objetivos desconocidos.
- Tailandés: **9,38 %**.
- Turco: **12,50 %**.
- Bengalí: **14,06 %**.
- Japonés: **13,28 %**, con 4 objetivos desconocidos.
- Rumano: **15,63 %**.
- Polaco: **17,19 %**.

El promedio macro de siguiente carácter fue **20,73 % por idioma** y **20,65 % por variante**. Estas cifras son una línea de diagnóstico experimental; no miden comprensión semántica, traducción ni competencia lingüística general.

## Próximas acciones técnicas

1. Ampliar adquisición externa autorizada para los 26 idiomas que no tuvieron familia externa en la muestra BPE, empezando por chino, japonés y tailandés según los errores observados.
2. Terminar el entrenamiento ampliado Tatoeba CC0 + IndicCorpV2 y verificar en el recibo qué documentos y locales se consumieron de verdad.
3. Comparar con el mismo split y las mismas métricas antes/después; no atribuir mejoras sin control reproducible.
4. Reducir objetivos desconocidos en CJK y medir bits/byte y exactitud por variante.
5. Mantener el estado experimental hasta disponer de evaluación independiente más fuerte; los smoke tests de generación no equivalen a comprensión.

## Privacidad y derechos

El workflow eliminó los artefactos temporales privados al terminar. El log expone agregados y métricas, no el texto fuente. La fuente IndicCorpV2 se usó únicamente en entrenamiento, no como calibración ni test. No se publican textos, IDs de documentos ni hashes de los documentos de entrenamiento.
