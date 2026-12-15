# DATA-185 — reutilización de tokenización en entrenamiento y evaluación

**Fecha:** 15 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Alcance:** entrenador subléxico MLP/Transformer y evaluación held-out sobre train, validation y test.

## Cambio de implementación

El flujo de `scripts/train-data30-neural-motor.mjs` ahora crea una representación BPE validada por partición y la reutiliza:

- `train`: una codificación compartida por MLP y Transformer.
- `validation`: una codificación compartida por ambos modelos.
- `test`: una codificación compartida por ambos modelos y por los 30 grupos de idioma y los 97 grupos de variante.

El módulo `scripts/neural-subword-language-model.mjs` incorpora `encodeNeuralSubwordDocuments` para las particiones generales y mantiene `encodeNeuralSubwordTrainingDocuments` como helper restringido a train. Los evaluadores validan que el cache suministrado corresponda a los documentos, idioma, variante, partición y procedencia antes de consumirlo. Los evaluadores agrupados mapean los documentos a sus tokens ya codificados; no vuelven a tokenizar cada subconjunto.

## Por qué importa

Antes, cada llamada de evaluación de idioma/variante volvía a codificar sus textos. El test se recorría globalmente, por idioma y por variante; ahora los IDs de tokens del test se calculan una sola vez y se reutilizan en esos consumidores. La misma reutilización se aplica a MLP y Transformer en train y validation.

La modificación evita trabajo repetido sin cambiar la selección de muestras, los límites por documento/idioma, los pesos iniciales, el orden del optimizador, los checkpoints ni las particiones de datos. La generación smoke test continúa codificando cada prompt de inferencia mediante su ruta normal.

## Evidencia incluida en el informe

`report.json` contiene ahora `tokenizationReuse` con:

- documentos codificados por partición;
- total de tokens por partición;
- consumidores de entrenamiento y evaluación;
- cantidad de grupos evaluados por idioma y variante;
- confirmación de reutilización del test y de que el bloque no persiste texto fuente.

No se declara un porcentaje de aceleración porque la ejecución de CI debe medir el tiempo real en un runner comparable. La ganancia afirmable en este commit es la eliminación estructural de pasadas repetidas de tokenización.

## Pruebas

`tests/train-data30-neural-motor.test.mjs` verifica los conteos de documentos por partición, tokens no vacíos, reutilización entre dos arquitecturas, evaluación agrupada 30/97 y ausencia de texto fuente en el recibo de reutilización. Las pruebas generales de Área 2 y el typecheck del módulo se ejecutan mediante CI.

## Límites de interpretación

La reutilización mejora la eficiencia del preprocesamiento; por sí sola no aumenta el corpus ni demuestra mejora de perplexity, bits por byte, fluidez, razonamiento o comprensión. Las métricas held-out deben seguir comparándose en los mismos splits y con la misma configuración para atribuir una mejora al modelo, no al cache.
