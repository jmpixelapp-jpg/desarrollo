# RNN narrativa — retropropagación truncada entre spans de una misma obra

**Área:** COMPRENSIÓN-30 (carpeta 3)  
**Motor:** `NarrativeNeuralSequenceEngine`  
**Versión:** 0.10.0  
**Arquitectura:** `locale-conditioned-learned-gated-stateful-work-stream-elman-rnn-cross-span-truncated-bptt-multitask-v7`  
**Estado:** implementación y prueba unitaria aprobadas; la mejora de comprensión narrativa real no está demostrada.

## 1. Problema que corrige

Antes de esta versión, el RNN procesaba spans/capítulos en orden y conservaba el estado oculto forward entre ellos. Sin embargo, la retropropagación se limitaba al último bloque de tokens del span supervisado. Por tanto, una etiqueta al final del capítulo B podía usar el estado que llegaba desde A, pero no podía modificar los pesos asociados con tokens de A.

Esta diferencia dejaba continuidad de estado en inferencia sin una ruta de gradiente equivalente durante el entrenamiento. La versión 0.10.0 introduce un horizonte BPTT sobre el flujo concatenado de cada obra.

## 2. Contrato de secuencia

- La identidad de continuidad se agrupa por obra/edición/idioma/variante y las obras completas se barajan como unidad entre épocas.
- El orden de capítulos y spans de una obra se conserva mediante `sequenceIndex` y, cuando corresponde, `sequenceOffset`.
- Los marcadores de idioma y variante se anteponen una sola vez al primer span de cada flujo, alineando el condicionamiento de entrenamiento con `advanceMemory`.
- Todos los tokens de cada span se procesan en el forward pass; no se descarta texto para satisfacer el límite BPTT.
- Las obras que no declaran continuidad siguen siendo secuencias independientes. No enseñan memoria entre capítulos.

## 3. Ventanas de gradiente

La configuración incorpora `bpttTokens`, independiente de `maxTokens`:

| Parámetro | Valor |
|---|---:|
| Rango permitido | 8–2.048 tokens |
| Valor por defecto | `min(512, 2 × maxTokens)` |
| `maxTokens` | tamaño de bloque de inferencia/compatibilidad de tokenización; no define el horizonte de gradiente |

El entrenador avanza por cada flujo de obra y abre ventanas consecutivas de hasta `bpttTokens`. Cada final de span con etiquetas supervisadas aporta una pérdida sobre el estado oculto de ese final. Si caben varios finales supervisados en la misma ventana, sus gradientes directos se acumulan y se retropropagan juntos por el mismo tramo recurrente. Se aplica una actualización de pesos al cerrar la ventana, normalizada por el número de ejemplos etiquetados incluidos.

Una ventana que no contiene ningún final de span supervisado se recorre forward, pero no produce actualización. Al cerrar cualquier ventana, el estado oculto final se conserva como condición forward para la siguiente y el gradiente se corta. Por tanto:

- una pérdida tardía puede alcanzar tokens de capítulos anteriores si siguen dentro de la ventana actual;
- no hay BPTT ilimitado ni retropropagación a través de límites entre ventanas;
- el estado que cruza un límite fue calculado por los pesos usados en la ventana anterior;
- no se afirma entrenamiento de obra completa sin truncamiento.

## 4. Métricas y presupuesto

El artefacto registra:

- `bpttTokens`: horizonte configurado;
- `truncatedBpttSegmentsPerEpoch`: ventanas que contienen al menos un final de span supervisado;
- `bpttWindowTokenStepsPerEpoch`: pasos de token atravesados hacia atrás en esas ventanas;
- `crossChunkBpttTokenStepsPerEpoch`: pasos de tokens pertenecientes a spans previos alcanzables desde pérdidas de spans posteriores dentro de la misma ventana;
- `trainingOperations`: estimación de coste recurrente forward más backward a través de todas las épocas.

La comprobación de presupuesto se hace antes del entrenamiento y rechaza el plan cuando excede `NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS` (1.500.000.000). El trainer también suma el coste declarado por todos los candidatos de selección/calibración antes de publicar un checkpoint.

Estos contadores permiten auditar coste y alcance del gradiente; no son métricas de calidad, exactitud ni comprensión.

## 5. Regresión de gradiente real

La prueba `changes earlier token gradients only when later chapters stay in-window` compara dos entrenamientos deterministas sobre la misma obra de tres spans:

1. Mantiene fijos los textos y los ejemplos del primer capítulo.
2. Mantiene los textos posteriores fijos y permuta las etiquetas de los capítulos posteriores, preservando ambas clases y el equilibrio por tarea.
3. Elige una característica hasheada exclusiva de una palabra del primer capítulo, ausente de los capítulos posteriores.
4. Con un horizonte que termina en el primer capítulo, los pesos de esa característica deben ser idénticos aunque cambien las etiquetas posteriores.
5. Con un horizonte que contiene los tres capítulos, cambiar las etiquetas posteriores debe cambiar los pesos de esa característica del primer capítulo.

La prueba también verifica el contador de pasos que cruzan spans. Los textos y etiquetas de esta prueba son fixtures de software marcados como sintéticos; no son corpus, no constituyen anotación gold ni se utilizan como evidencia lingüística.

## 6. Compatibilidad

El cambio incrementa el checkpoint a versión 0.10.0 y arquitectura v7. Un checkpoint anterior no contiene el contrato `bpttTokens` ni garantiza esta regla de gradiente y debe rechazarse mediante `fromArtifact`; requiere reentrenamiento explícito.

## 7. Evidencia y límites

En el HEAD documental `3989f827a9f4a2cda20b23e7c28ef452f8abafa2`, los tres workflows terminaron SUCCESS:

- Área 3 #48983534898: TypeScript/build y **3.082/3.082 pruebas PASS, 0 FAIL**. Incluye el test que permuta las etiquetas de los capítulos posteriores y observa el cambio de un peso asociado a un token exclusivo del primer capítulo solo cuando el horizonte BPTT lo alcanza.
- Integración Área 2–3 #48983534906: SUCCESS; compilación, auditorías, suites de ambas áreas y prueba real productor→consumidor.
- Integración transversal Áreas 1–2–3 #48983534867: SUCCESS; compilación independiente, auditorías, suites de las tres áreas e integración real cruzada.

No se adquirió corpus, no se ejecutó entrenamiento de producto ni se publicó checkpoint/peso con esta modificación. La prueba demuestra una propiedad del algoritmo de gradiente, no que el motor recuerde correctamente personajes, hechos o causas en narraciones reales. La evaluación de calidad requiere datos narrativos de derechos verificados, particiones independientes por obra, etiquetas relacionales con soporte suficiente y resultados por tarea/idioma/variante.

## Estabilidad del optimizador para BPTT largo (v0.11.0)

**Problema:** al ampliar el horizonte BPTT, las pérdidas de varios finales de span pueden acumular gradientes grandes en el encoder recurrente y en distintas cabezas multitarea. El descenso SGD sin límite de norma permite que una sola ventana domine la actualización.

**Hipótesis:** recortar por norma L2 el vector global formado por todos los gradientes del encoder (pesos de entrada, recurrentes, sesgos y compuertas) y de las cabezas conserva la dirección relativa del aprendizaje y limita pasos extremos, especialmente en ventanas con varias pérdidas de capítulo.

**Implementación:** `gradientClipNorm` es configurable (0.01–100; default 5). Se calcula una sola norma sobre el gradiente completo antes de dividir por el número de etiquetas supervisadas y actualizar. Se registran `gradientNormMean`, `gradientNormMax` y `gradientClippedWindows`. Si la norma no es finita, se aborta la actualización. La arquitectura se versiona a 0.11.0.

**Evaluación requerida:** comparar, con la misma semilla, particiones y datos autorizados, clipping desactivado/prácticamente inactivo frente al umbral predeterminado y varios horizontes BPTT; medir pérdida de train, resultados independientes por las ocho tareas, estabilidad de pesos y resultados por locale. Los fixtures sintéticos solo verifican que el mecanismo se activa y que el artefacto conserva sus diagnósticos; no justifican afirmar una mejora de comprensión.

**Límite:** clipping estabiliza el tamaño del paso, pero no resuelve todavía la ausencia de retropropagación directa desde la pérdida bilineal de recuperación hacia los estados del encoder. Esa integración sigue siendo una línea de investigación separada.


## Identidad de obra SHA-256 (v0.12.0, histórico)

La identidad de obra usada por las ocho cabezas multitarea deja de usar el hash corto FNV-1a de 32 bits. El encoder secuencial ahora genera SHA-256 de 256 bits sobre un identificador de dominio y el `workId`. Los artefactos validan exactamente 64 dígitos hexadecimales y el checkpoint pasa a versión 0.12.0 / arquitectura v9 para impedir que registros legacy de 32 bits se carguen bajo el nuevo contrato. La protección de train/calibration/test comparte la primitiva SHA-256 con el subsistema de recuperación.


## Aislamiento multitarea por aliases canónicos (v0.13.0, histórico)

La procedencia `NarrativeNeuralProvenance` admite ahora `canonicalWorkId` revisado. Las ocho cabezas guardan y comparan tres identidades SHA-256 por obra: `workId`, `sourceId + workId` y `canonicalWorkId` cuando existe. Esto detecta traducciones/ediciones con IDs locales distintos cuando comparten canonicalWorkId, así como metadatos mixtos cuando se omite el canonical pero se conserva la identidad local. La calibración registra los tres aliases y test rechaza cualquiera que se solape con train o calibration.

El checkpoint secuencial pasa a **0.13.0 / arquitectura v10** porque el ledger de obras anterior no contenía todos esos aliases. Los artefactos 0.12.0 se rechazan bajo el nuevo contrato, aunque ya almacenasen SHA-256: no se puede recuperar retroactivamente un canonicalWorkId que no estaba declarado.


## Identidad de obra con namespace de fuente (v0.14.0)

La procedencia de las ocho tareas admite `canonicalWorkId` revisado. El ledger almacena SHA-256 de `sourceId + workId` y agrega SHA-256 de `canonicalWorkId` cuando existe. No almacena `workId` aislado: ese identificador puede ser local a un catálogo y coincidir legítimamente con el de una obra diferente en otra fuente. La canonicalización explícita permite detectar ediciones/catálogos distintos de la misma obra, y la identidad local permite detectar metadatos mixtos cuando se omite el canonical ID pero se conserva la fuente/obra.

El checkpoint secuencial actual pasa a **0.15.0 / arquitectura v12**. Se rechazan los checkpoints 0.12.0 y 0.13.0 porque sus ledgers tenían semánticas distintas: el primero carecía de canonical IDs y el segundo incluía workIds sin namespace.


## Auditoría del ledger de adjudicación (v0.15.0)

El estado del último reentrenamiento de cabezas persiste la política `two-independent-reviewers-v1`, recuentos separados de ejemplos adjudicados y fixtures y una huella SHA-256 del ledger de anotaciones. No almacena nombres/referencias de revisores ni IDs de adjudicación en el checkpoint. La huella permite correlación con el ledger privado, pero no se presenta como anonimización.

Los fixtures sintéticos no pueden mezclarse en el mismo lote con ejemplos de procedencia original; el estado del checkpoint valida que los recuentos humanos/sintéticos sean mutuamente excluyentes.
