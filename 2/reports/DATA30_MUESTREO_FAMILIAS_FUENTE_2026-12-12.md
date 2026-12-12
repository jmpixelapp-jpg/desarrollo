# DATA-30 — Experimento de muestreo equilibrado por familia de fuente

**Fecha:** 2026-12-12  
**Área:** exclusivamente `2/`  
**Estado:** implementado; resultado de entrenamiento comparativo pendiente de CI.

## Motivo cuantificado

El entrenamiento externo registrado en el commit `575379f` consumió 94.175 muestras del modelo autoregresivo. La contabilidad del optimizador atribuyó 214 a AI4Bharat IndicCorp, 931 a Tatoeba CC0 y 1.669 a Wikimedia/Wikisource: **2.814 muestras externas (2,99%)**. Las otras 91.361 muestras procedieron de documentos originales de DATA-30.

El límite no era únicamente la disponibilidad de material: dentro de cada variante, el muestreador alternaba por identificador de fuente. Como el proyecto tenía numerosos shards/suplementos originales y pocos identificadores externos, las fuentes originales, en conjunto, ocupaban la mayor parte del presupuesto local. Un corpus externo con decenas de miles de documentos podía, por tanto, estar correctamente adquirido y admitido, pero aportar relativamente pocos contextos al optimizador.

## Cambio implementado

Se añadió la estrategia experimental `round-robin-by-exact-locale-and-source-family-v4` al modelo neuronal autoregresivo:

1. Conserva el presupuesto existente por idioma/variante y no mezcla etiquetas regionales.
2. Alterna las familias `project-original` y `licensed-external` dentro de cada variante donde ambas estén presentes.
3. Dentro de cada familia, sigue alternando los identificadores de fuente. Los contadores continúan conservando cada `sourceId`; no se fusiona la procedencia.
4. Solo clasifica como original del proyecto los identificadores `AREA2-*`. Las otras fuentes llegan al grupo externo después de pasar sus propios controles de licencia, integridad, idioma y train-only.
5. El candidato `family-balanced-external-feed-v0.9` conserva el mismo tamaño de vocabulario, dimensiones, semilla, tasa de aprendizaje, épocas y límites de muestras que el comparador `expanded-external-feed-v0.5`. El cambio aislado es la jerarquía de muestreo.

El equilibrio es local y condicionado a la disponibilidad: no promete una proporción global 50/50 cuando una familia no tiene documentos para una variante o cuando una fuente se agota.

## Controles contra falsas mejoras

- La prueba unitaria compara el muestreador previo y el nuevo sobre los mismos documentos y el mismo límite de 20 muestras. En el fixture deliberado con tres fuentes originales y una externa, y un presupuesto válido de 100 muestras, el anterior reparte 75/25; el nuevo debe repartir 50/50.
- El recibo de entrenamiento expone muestras por fuente, familia, locale y locale/fuente.
- El candidato debe consumir muestras de ambas familias y de todas las fuentes externas admitidas.
- Para cada variante que tenga disponibles ambas familias, se exige que ambas lleguen efectivamente al optimizador.
- La elección de candidato sigue usando únicamente calibración. El test independiente permanece fuera de la selección y se utiliza después para medir generalización.
- Se conservan los límites de robustez existentes sobre regresiones de variantes, peor decil y exactitud macro. Un mayor peso externo, por sí solo, no basta para elegir el candidato.
- Las fuentes siguen entrando en train únicamente después de sus validaciones particulares. La partición de evaluación, las licencias y la procedencia no se cambian.

## Validación y resultado

El commit `376515a` añadió el candidato y la prueba. La revisión del diff detectó que el primer guardado no incluía la implementación del muestreador; ese commit no se considera una validación correcta. El commit `5513307` incorporó el intercalado y los contadores que faltaban. Este informe y el control adicional por variante se incorporan en el siguiente ciclo de CI.

**No se declara todavía una mejora del modelo ni se promueve el nuevo candidato a producción.** Para aceptar el experimento deben completarse la suite de Folder 2 y el entrenamiento externo real, y compararse las métricas de calibración y test de los candidatos. Si el candidato no supera los controles de robustez o no mejora los resultados independientes, la selección automática mantendrá el método que sí los supere.

