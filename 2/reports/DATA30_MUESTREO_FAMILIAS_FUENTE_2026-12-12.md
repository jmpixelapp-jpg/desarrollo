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



## Validación del ciclo 2026-12-12

**Corrección de procedencia integrada:** `getNeuralCharacterSourceFamily("unspecified")` devuelve ahora `unclassified`. Un registro sin `sourceId` no se promociona como corpus propio ni como externo con licencia. Los identificadores `AREA2-*` mantienen la clasificación de original del proyecto, las fuentes externas siguen sujetas a la lista permitida y cualquier ID externo desconocido continúa provocando error. Se añadió una prueba específica. Commits: [8f8d228](https://github.com/jmpixelapp-jpg/desarrollo/commit/8f8d228e7303524dfe8b1c4f666026a77d6825c7) y [d0915e1](https://github.com/jmpixelapp-jpg/desarrollo/commit/d0915e1eebc31de03ba26942c4ccc37e6185ca0c).

**Suite de Folder 2:** la integración de Área 2 terminó correctamente en [run #48971210574](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48971210574). Pasaron typecheck/build, auditoría de unión de corpus, auditoría de calidad y solapamiento, y `npm test --prefix 2`: **1.489 pruebas aprobadas, 0 fallidas**. La auditoría confirma presencia de los 30 idiomas base, pero conserva `variantCoverage97Proven = false`: la presencia de un idioma no demuestra cobertura de cada variante.

**Referencia autoregresiva DATA-77:** el smoke de [run #48970812401](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48970812401) entrenó y evaluó el modelo experimental v0.3.0 con 1.522 documentos de entrenamiento y 191 de calibración. En un test retenido de 5.000 objetivos obtuvo cross-entropy 3,577159, perplejidad 35,771776, exactitud del siguiente carácter 17,08 % y 3,102531 bits por byte UTF-8. La calibración y evaluación cubrieron 30 idiomas y 97 variantes; se verificó generación en los 30 idiomas. Es una referencia de corpus DATA-77, **no** una prueba de mejora atribuible a datos externos, y el recibo mantiene `productionEligible = false`.

**Compuerta del entrenamiento externo:** [run #48970822176](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48970822176) no llegó a entrenar. La reconstrucción del snapshot Tatoeba aprobado esperaba 41.873.598 bytes y SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`; el export actual produjo 41.873.449 bytes y SHA-256 `85a64e75fca7faf28a28d45d8846c029650d3b5d6950b27808626d3aa832e1ba`. La adquisición de Wikisource pasó, pero las etapas de paquete y entrenamiento quedaron omitidas al fallar el pin Tatoeba. Se conserva el rechazo: no se relaja integridad ni se declara entrenado lo que no alcanzó el optimizador.

**Cobertura externa observada:** la auditoría de unión informa presencia de 20 idiomas base en Tatoeba, con ejemplos efectivos de entrenamiento concentrados en cinco (`bn`, `en`, `fr`, `ru`, `uk`); 15 quedan clasificados como bajo volumen y 10 no están representados por esa fuente. El corpus MASSIVE mantiene entrenamiento auxiliar real en 28 idiomas base/29 locales, pero no acredita 30 idiomas ni 97 variantes y no es el generador autoregresivo.

**Conclusión del experimento v4:** pruebas y construcción aprobadas, pero aún no hay recibo de entrenamiento externo con el muestreo por familia. Por tanto, no se declara mejora del generador ni se promueve `round-robin-by-exact-locale-and-source-family-v4`. La evidencia anterior de consumo real Tatoeba/Wikisource y su comparación favorable permanece en [DATA30_BPE_TRAINING_IMPACT_2026-12-11.md](DATA30_BPE_TRAINING_IMPACT_2026-12-11.md); no debe confundirse con una validación de este nuevo muestreador.
