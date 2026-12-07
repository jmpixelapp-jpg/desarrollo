# DATA-193 — RNN neuronal recurrente con BPTT y generación autoregresiva

**Fecha:** 2026-12-07  
**Estado:** implementación incorporada a rama; CI pendiente.

## Objetivo

Subir el motor por encima del baseline de bigramas, añadiendo una red neuronal recurrente propia que aprende dependencias de contexto de tokens y puede predecir/generar el siguiente token.

## Arquitectura implementada

- Embeddings de token entrenables.
- Capa recurrente tanh con pesos de entrada y recurrentes.
- Proyección softmax a vocabulario.
- Backpropagation Through Time (BPTT) por documento.
- Entropía cruzada, SGD por secuencia y clipping de gradiente.
- Evaluación en partición holdout independiente de train.
- Predicción de distribución del siguiente token y generación autoregresiva greedy con EOS.

## Integración prevista en DATA-189

Cada locale produce un tokenizer BPE a partir de train. Sus tokens se convierten a IDs; se añaden `<bos>` y `<eos>`; el RNN se entrena con las secuencias de train y evalúa con holdout. Los pesos se guardan solo en `2/.private-training-corpus/models/`. El pipeline Common Voice de DATA-189 ya convierte texto train-only con BPE y alimenta este RNN por tag exacto.

## Límites

Es un RNN pequeño de siguiente token, no un Transformer. Puede aprender regularidades secuenciales, pero no demuestra comprensión semántica, razonamiento, planificación, traducción ni generación narrativa de calidad. Los holdouts de Common Voice son del mismo proveedor y no sustituyen gold humano independiente.

## Próximos pasos

1. Ejecutar el pipeline sobre los paquetes Common Voice obtenidos mediante API oficial y medir loss/overfit por tag.
2. Añadir minibatches, optimizador Adam, checkpoints y reanudación.
3. Implementar atención causal y comparar contra el RNN en los mismos splits.
4. Añadir evaluación humana nativa y pruebas semánticas/narrativas independientes.


## Incidencia detectada y corregida en CI

- Primera ejecución de la suite: falló la prueba de predicción/generación porque la validación del prompt rechazaba el token interno `<bos>` que el propio RNN inserta al iniciar el estado.
- Corrección: ahora `runPrefix` permite `<bos>` únicamente en la posición inicial y sigue rechazando IDs reservados/invalidos dentro del prompt.
- La compilación de TypeScript había pasado; la corrección se envió en el commit `0be5a319a1e4ab40c2b9b3c9292fcadaa4431616`.
- Reejecución de CI: la suite de Área 2 pasó; la validación Área 2–3 y la integración real también pasaron en la ejecución posterior.


## Resultado CI verificado — 2026-12-07

- Run Área 2–3: `47928498135` — compilación Área 2, suite Área 2, auditoría de adquisición, suite Área 3 e integración real Área 2→3: **success**.
- Run transversal: `47928498086` — suite Área 2: **success**; suite Área 3: **success**; integración real transversal: **success**.
- El run transversal terminó con conclusión global **failure** por tres pruebas de Área 1, no por Área 2: `consumes private corpus pretraining as provisional distributional evidence only` (esperaba 9, obtuvo 0), `regional variants use an exact base-language profile` (metadato `base-language-fallback` ausente) y `resolves Norwegian Bokmål and Nynorsk aliases` (esperaba 2, obtuvo 0 para `nb`).
- Esas pruebas pertenecen a `1/tests/runtime30-language-specialist-engine.test.mjs`; no se modificó Área 1 para respetar el trabajo de otros colaboradores. La integración real sí terminó correctamente.
