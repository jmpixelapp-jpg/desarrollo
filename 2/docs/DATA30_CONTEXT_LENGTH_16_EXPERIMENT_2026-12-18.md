# DATA-30 — experimento de contexto ampliado a 16 tokens

**Fecha:** 18 de diciembre de 2026  
**Rama:** `codex/data30-long-doc-balanced-retrieval-20261218`  
**Ámbito:** `2/`  
**Hipótesis:** duplicar la ventana contextual del modelo subword de 8 a 16 tokens BPE puede mejorar la predicción de dependencias locales y continuidad de fragmentos, aunque aumente el coste y pueda reducir la densidad de muestras disponibles.

## Diseño del experimento

- Se conserva el corpus propio, los splits estratificados train/validation/test, el tokenizador y sus límites, las semillas, el número de épocas, las tasas de aprendizaje, el clipping del Transformer y la arquitectura 32/64.
- El entorno CI establece `DATA30_CONTEXT_LENGTH=8`; el candidato eleva el contexto efectivo a 16 mediante un límite inferior explícito en el entrenador.
- Se versionan los identificadores de checkpoint con `c16` para impedir la reanudación accidental de pesos entrenados con contexto 8.
- Se mantienen intactos los datos de validación y test. No se incorporan al entrenamiento.
- Se mantienen los artefactos privados fuera del repositorio y sin texto del corpus.

## Baseline y comparación

El commit anterior `93b187a83c357668da32bb53d35a6eb72244baa6` tiene la ejecución DATA-30 #73 (GitHub Actions run [50359971551](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50359971551)) pendiente al preparar este experimento. La configuración de workflow fija el contexto en 8 tokens.

La referencia histórica run 70 reportó para contexto 8, vocabulario 4.096 y arquitectura 32/64:

| Métrica test | MLP | Transformer |
|---|---:|---:|
| Bits por byte | 3,7579 | 3,7863 |
| Perplexity | 323,52 | 337,97 |
| Precisión siguiente token | 2,69% | 3,48% |

Estas cifras son antecedentes, no sustituyen el baseline inmediato #73. La comparación primaria debe usar el reporte del run #73 y el candidato c16, comprobando huellas de test, número de muestras, cobertura, configuración y pesos realmente actualizados.

## Criterios de aceptación

1. Entrenamiento termina con checkpoints finales y por época para ambos modelos, y tokenizador guardado.
2. Se comprueba que los checkpoints c16 no reanudan pesos c8.
3. Pérdidas, perplexity, bits/byte y precisión son finitos en train/validation/test.
4. Se informan los resultados por 30 idiomas y 97 variantes, además del fallback de bytes.
5. Se compara contra el baseline con la misma huella de documentos test; se informa cualquier cambio de ventanas o muestras efectivas.
6. No se acepta el experimento si empeora validation de forma material aunque mejore una métrica aislada de test.
7. La ampliación de contexto solo se considera avance predictivo; no demuestra comprensión narrativa.

## Estado

**Código preparado y commit pendiente de CI.** No se atribuyen todavía mejoras al contexto 16. El entrenamiento debe ejecutarse en GitHub Actions y el informe se actualizará con el identificador, métricas y artefactos reales cuando termine.
