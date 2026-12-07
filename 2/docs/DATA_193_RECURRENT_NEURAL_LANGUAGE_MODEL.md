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
