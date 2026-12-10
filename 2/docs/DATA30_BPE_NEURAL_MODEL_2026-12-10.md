# DATA-30 — primer candidato neuronal que aprende tokens BPE

**Fecha:** 2026-12-10  
**Ámbito:** exclusivamente `2/`  
**Objetivo:** cerrar la brecha entre entrenar/evaluar el tokenizador y usar realmente sus IDs como entrada del optimizador neuronal.

## Implementación

Se incorporó `scripts/neural-subword-language-model.mjs`, un predictor autoregresivo neuronal independiente que opera sobre IDs del tokenizador BPE de DATA-30.

Arquitectura del candidato:
- Embeddings entrenables por ID BPE.
- Ventana causal de contexto configurable.
- Proyección densa con activación tanh.
- Softmax sobre el vocabulario subléxico.
- Optimización por gradiente descendente en línea.
- Generación autoregresiva y decodificación con el mismo tokenizador.
- Serialización privada del checkpoint.

Configuración inicial de experimento: vocabulario BPE de 2.048 entradas, embeddings de 8 dimensiones, capa oculta de 16, contexto de 4 tokens, una época, tasa de aprendizaje 0,025 y hasta 5.000 muestras. Es un modelo pequeño de prueba de integración, no un Transformer ni un modelo listo para producción.

## Integración en entrenamiento

`train-neural-character-language-model.mjs` ahora:
1. Sigue entrenando y evaluando los candidatos de caracteres sin alterarlos.
2. Entrena el tokenizador solo con particiones train.
3. Selecciona hasta 96 documentos por idioma, intercalando fuentes dentro de cada variante para que los documentos originales no oculten Tatoeba/Wikisource.
4. Entrena el candidato neuronal BPE con documentos `split=train` solamente.
5. Calcula pérdida, perplejidad, exactitud de siguiente token y tasa de objetivos desconocidos.
6. Calcula métricas de calibración y test separadas por idioma y variante.
7. Ejecuta generación en los 30 idiomas.
8. Guarda el checkpoint BPE solo en el directorio privado temporal y agrega métricas al informe sin publicar texto fuente.

El muestreador de documentos del tokenizador también se ajustó para intercalar `sourceId` dentro de cada variante. Así se evita que el primer corpus incorporado monopolice las 48/96 posiciones de un idioma.

## Prueba automatizada

Se añadió `tests/neural-subword-language-model.test.mjs`. La prueba crea un corpus de fixture en inglés, español, chino y coreano; entrena el tokenizador, actualiza pesos del modelo BPE, evalúa texto retenido por idioma y verifica generación.

El conjunto de pruebas de proyecto recoge automáticamente los archivos `.test.mjs` de `2/tests`.

## Límites de la evidencia

- El modelo BPE es un candidato separado; no sustituye al baseline de caracteres.
- No es todavía un Transformer con self-attention.
- No se ha demostrado mejora sobre el baseline. Las métricas de BPE deben compararse con el modelo de caracteres usando exactamente los mismos documentos de calibración/test, aclarando que sus unidades (tokens vs caracteres) difieren y no deben compararse como si fueran la misma tarea sin una normalización adicional.
- La selección de un modelo ganador debe basarse en calibración por idioma/variante y un protocolo de comparación definido; el test retenido no puede intervenir en la selección.
- Los datos Tatoeba/Wikisource siguen siendo train-only; los originales DATA-77 conservan particiones train/calibration/test.
- La evaluación de comprensión narrativa y causalidad es una tarea separada; este modelo solo mide predicción autoregresiva de tokens.

## Validación CI

- [x] Código del candidato BPE añadido.
- [x] Integración en el pipeline privado de entrenamiento.
- [x] Prueba unitaria dedicada añadida.
- [ ] Smoke DATA-30-only: entrenamiento, calibración/test y generación.
- [ ] Integración completa carpeta 2.
- [ ] Ejecución con corpus externos autorizados y confirmación de que Tatoeba/Wikisource aportan muestras al modelo BPE.
- [ ] Comparación de calibración por idioma/variante con el baseline y decisión documentada.

No se declara todavía una mejora de calidad ni se acepta el candidato como modelo principal.


## Segundo candidato: Transformer causal pequeño

Se añadió al mismo módulo un segundo candidato separado: `trainNeuralSubwordTransformer`. Es un bloque decoder mínimo con:
- embeddings de tokens y posiciones;
- una cabeza de self-attention causal sobre la ventana de contexto;
- conexión residual;
- red feed-forward tanh con conexión residual;
- proyección softmax al vocabulario BPE;
- gradientes explícitos para embeddings, Q/K/V, atención, feed-forward y salida.

El Transformer usa IDs del mismo tokenizador BPE y no altera el baseline ni el primer candidato BPE-MLP. Se integra en el mismo pipeline con calibración, test retenido y generación por idioma/variante. Su checkpoint permanece en el directorio privado temporal.

La prueba de `neural-subword-language-model.test.mjs` incluye ahora entrenamiento, evaluación y generación del bloque causal de atención. El smoke workflow exige que ambos candidatos BPE reporten 30 idiomas, 97 variantes, métricas finitas y generación para 30 idiomas, manteniéndolos explícitamente como no aptos para producción.

**Validación del Transformer:** pendiente de CI en esta iteración. La arquitectura implementada es deliberadamente pequeña y sin normalización de capas; no debe describirse como un Transformer grande o moderno. Tampoco se declara mejora de calidad hasta comparar las métricas de calibración con el baseline y aumentar el volumen de entrenamiento externo.


## Primera ejecución DATA-77-only — candidatos BPE y Transformer

La ejecución [48462805556](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48462805556) completó con éxito el entrenamiento y la evaluación de los tres modelos. El smoke cubrió 30 idiomas y 97 variantes para ambos candidatos BPE y comprobó generación en los 30 idiomas. Los artefactos se borraron al finalizar.

| Candidato | Muestras train | Cross-entropy test | Perplejidad test | Exactitud siguiente unidad |
|---|---:|---:|---:|---:|
| Baseline caracteres | 10.023 | 4,4164 | 82,80 | 12,28 % |
| BPE-MLP | 2.364 | 7,3513 | 1.558,20 | 3,55 % |
| Transformer BPE | 1.466 | 7,5405 | 1.882,68 | 2,88 % |

Las pérdidas/perplejidades de caracteres y tokens son magnitudes sobre vocabularios distintos y **no deben compararse como si fueran la misma tarea**. Los valores de BPE sí muestran que los dos candidatos están muy cerca de una distribución poco entrenada, con escasa exactitud de siguiente token. Por ello no son aceptables como modelos ganadores.

Esta primera ejecución no incluyó corpus externos en el workflow DATA-77-only: los dos modelos BPE se entrenaron con los 457 documentos originales disponibles en esa ejecución. La ejecución de adquisición externa está separada y debe confirmar aportación efectiva de Tatoeba/Wikisource en `trainingSamplesBySource`.

## Siguiente experimento de optimización

Se elevó de una a tres épocas, manteniendo las mismas semillas y el mismo límite de muestras por candidato, para medir si la señal de entrenamiento mejora sin cambiar simultáneamente la arquitectura. El smoke exige una disminución de pérdida entre primera y última época. Si no ocurre, se ajustará la tasa de aprendizaje/regularización antes de ampliar el entrenamiento externo.


## Segunda ejecución DATA-77-only — tres épocas

La ejecución [48462997829](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48462997829) completó con éxito. Mantuvo las mismas muestras, semillas, tokenizador y contexto de cuatro tokens que la ejecución de una época; solo aumentó el número de épocas de uno a tres.

| Candidato | CE test (1 época) | CE test (3 épocas) | PPL test (1 época) | PPL test (3 épocas) |
|---|---:|---:|---:|---:|
| BPE-MLP | 7,3513 | 6,6505 | 1.558,20 | 773,16 |
| Transformer BPE | 7,5405 | 6,7310 | 1.882,68 | 837,95 |

La pérdida de entrenamiento descendió en los tres epochs:
- BPE-MLP: 7,5127 → 6,9853 → 6,5551.
- Transformer: 7,5820 → 7,2558 → 6,6063.

Es una mejora reproducible de optimización para ambos candidatos sobre la misma partición de test, pero la exactitud de siguiente token permaneció baja (3,55 % BPE-MLP; 2,88 % Transformer). No alcanza para desplazar el baseline de caracteres. Los candidatos siguen siendo experimentales.

### Diagnóstico por idioma

En el BPE-MLP de tres épocas, los mayores valores de cross-entropy se observaron en chino (8,329), japonés (8,261), tailandés (7,704), coreano (7,636), hindi (7,589) y bengalí (7,438). El Transformer mostró el mismo patrón de dificultad, con japonés (8,452), chino (8,406) y tailandés (7,930) entre los más difíciles.

Esto orienta el siguiente trabajo hacia más texto train-only autorizado y más muestras por idioma/variante para escrituras CJK y de baja cobertura. No se debe aumentar indiscriminadamente el vocabulario: la cobertura y el tamaño del conjunto de entrenamiento deben medirse por escritura, idioma y variante.

### Experimento siguiente: contexto progresivo

Se cambió el contexto de ambos candidatos de 4 a 8 tokens manteniendo tres épocas, semillas y límites de muestra. La siguiente ejecución comprobará si el contexto adicional mejora la generalización por idioma y variante. El baseline de caracteres queda intacto.


## Entrenamiento real con corpus externos autorizados

La ejecución [48462535638](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48462535638) completó correctamente el gate de derechos, adquisición, preparación privada, entrenamiento y limpieza de artefactos.

### Datos admitidos en esa ejecución

| Procedencia | Documentos/frases | Uso |
|---|---:|---|
| DATA-30 original train | 457 | Train |
| Tatoeba CC0-1.0 fijado 2026-12-08 | 86.954 | Train |
| Wikisource, obras PD/CC0 revisadas por obra | 1.436 documentos únicos / 2.465 ejemplos | Train |
| Total documentos de entrenamiento | 88.847 | Train-only externo + original |

Tatoeba aportó 20 idiomas base y Wikisource cubrió obras de los 30 idiomas base. El pipeline registró licencia, versión, hashes y procedencia; los textos y checkpoints privados se eliminaron al terminar. La ejecución del modelo de caracteres confirmó 10.023 muestras con esta distribución: 7.795 DATA-30 original, 659 Tatoeba y 1.569 Wikisource.

### El candidato BPE sí recibió corpus externos

El muestreo equilibrado por idioma, variante y fuente produjo 2.364 muestras BPE:
- 1.440 de DATA-30 original;
- 335 de Tatoeba CC0;
- 589 de Wikisource revisado.

Por tanto, las fuentes externas no quedaron solo descargadas: sus ejemplos participaron efectivamente en la actualización de pesos del candidato BPE.

| BPE-MLP | Cross-entropy test | Perplejidad test | Exactitud siguiente token |
|---|---:|---:|---:|
| DATA-77-only, 1 época | 7,3513 | 1.558,20 | 3,55 % |
| DATA-77 + Tatoeba + Wikisource, 1 época | 7,2576 | 1.418,91 | 4,18 % |

Con el mismo límite de 2.364 muestras, la incorporación de las fuentes externas redujo la cross-entropy un 1,27 %, la perplejidad un 8,94 % y elevó la exactitud de siguiente token 0,63 puntos porcentuales. Es una mejora experimental medible en el candidato BPE, pero pequeña: no basta para considerarlo ganador ni para sustituir el baseline.

La ejecución externa se realizó con la configuración de una época. La siguiente ejecución con tres épocas y contexto de ocho tokens debe volver a medir estos resultados y demostrar que Tatoeba/Wikisource siguen aportando muestras por fuente. No se deben mezclar estos resultados con la ejecución DATA-77-only de tres épocas.


## Tercera ejecución DATA-77-only — contexto de ocho tokens

La ejecución [48463227544](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48463227544) terminó con éxito con contexto de ocho tokens y tres épocas.

| Candidato | CE test, contexto 4 | CE test, contexto 8 | PPL test, contexto 4 | PPL test, contexto 8 |
|---|---:|---:|---:|---:|
| BPE-MLP | 6,6505 | 6,6512 | 773,16 | 773,69 |
| Transformer BPE | 6,7310 | 6,7259 | 837,95 | 833,72 |

El contexto más largo no produjo una mejora material: el BPE-MLP quedó prácticamente igual y el Transformer mejoró menos de una décima de punto de cross-entropy. Por coste/beneficio, se vuelve al contexto de cuatro tokens para la siguiente comparación externa. No se aumenta el contexto por intuición si la evaluación no lo respalda.

El smoke CI comprobó pérdida descendente durante las tres épocas, métricas retenidas, cobertura de 30 idiomas/97 variantes y generación en 30 idiomas para ambos candidatos.


## Corrección de regresión en pruebas de generación

La integración [48462877897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48462877897) detectó que, con algunos prompts/semillas sintéticas, los modelos BPE seleccionaban EOS antes de emitir el primer token. Esto era una terminación vacía válida según el muestreo, pero no servía para la prueba de generación solicitada.

Se corrigió la política de generación de ambos candidatos para impedir EOS antes de producir al menos un token nuevo. Se alinearon las pruebas con las semillas deterministas usadas por el smoke de 30 idiomas. También se añadió una prueba de regresión para confirmar que el muestreo del tokenizador intercala las fuentes original, Tatoeba CC0 y Wikisource dentro de cada variante.

La ejecución de integración que incluye esta corrección sigue en curso; no se declara todavía la suite completa aprobada.


## Selección automática entre arquitecturas BPE

Se igualaron los presupuestos de entrenamiento de BPE-MLP y Transformer: misma selección de documentos, tokenizador, contexto, número de épocas, máximo de muestras, límite por documento, límite por variante y semilla. Así, ambos candidatos reciben las mismas muestras y la comparación deja de favorecer a uno por volumen.

El pipeline calcula la puntuación de calibración como la media de cross-entropy macro entre 30 idiomas y 97 variantes. El Transformer solo puede ganar al BPE-MLP si además pasa un gate de regresión por variante (máximo 20 % de variantes con regresión >0,02; ninguna regresión individual >0,25; peor decil no más de 0,1 por encima del MLP). El test retenido nunca participa en la selección.

El pipeline guarda un checkpoint privado `data30-best-bpe-neural-model.json` del candidato BPE seleccionado y conserva los dos checkpoints experimentales para auditoría. Este selector solo elige entre los dos candidatos BPE; no los declara mejores que el modelo de caracteres ni aptos para producción.


## Segunda ejecución externa — tres épocas con Tatoeba y Wikisource

La ejecución [48462982442](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48462982442) terminó con éxito, incluyendo el gate de derechos, las particiones train-only, el entrenamiento externo y la eliminación de los artefactos privados.

La misma selección BPE-MLP de 2.364 muestras incorporó 1.440 ejemplos originales, 335 Tatoeba CC0 y 589 Wikisource revisados. La pérdida por época fue 7,4870 → 6,8963 → 6,4980.

| BPE-MLP externo | 1 época | 3 épocas |
|---|---:|---:|
| Cross-entropy test | 7,2576 | 6,5109 |
| Perplejidad test | 1.418,91 | 672,45 |
| Exactitud siguiente token | 4,18 % | 4,18 % |

La cross-entropy bajó un 10,29 % y la perplejidad un 52,6 % frente a la ejecución externa de una época, con la misma selección de muestras. La exactitud top-1 no cambió, así que el candidato sigue teniendo limitaciones de discriminación aunque la distribución probabilística mejore.

El Transformer de esa ejecución recibió 1.466 muestras (924 originales, 198 Tatoeba, 344 Wikisource); su CE test fue 6,5625 y PPL 708,04. Como no tuvo el mismo número de muestras que el BPE-MLP, esos valores **no se usan para declarar una arquitectura ganadora**.

Se implementó después una comparación justa con presupuestos idénticos y selección solo por calibración; su siguiente smoke DATA-77-only y su entrenamiento externo están en cola/ejecución. La selección automática de BPE no sustituye el baseline de caracteres.


## Comparación justa BPE-MLP vs Transformer — DATA-77-only

La ejecución [48463737417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48463737417) completó con éxito y confirmó que ambos modelos recibieron exactamente las mismas 1.466 muestras train y la misma distribución de fuentes. La calibración cubrió 30 idiomas y 97 variantes; el test retenido usó las mismas 4.204 muestras para ambos candidatos.

| Métrica | BPE-MLP | Transformer |
|---|---:|---:|
| Cross-entropy test | 6,8249 | 6,7013 |
| Perplejidad test | 920,52 | 813,50 |
| Exactitud siguiente token | 2,88 % | 2,88 % |
| Cross-entropy macro calibración | 6,8136 | 6,6683 |

Aunque el Transformer tuvo mejor media de calibración y test, su rendimiento fue menos robusto entre variantes: 22/97 variantes empeoraron más de 0,02 frente al MLP, la regresión máxima fue 0,503 y el peor decil excedió al MLP en 0,413. Por eso el gate rechazó el Transformer y seleccionó `bpe-mlp` como mejor candidato BPE de esta ejecución.

La selección se hizo solo con calibración; el test se muestra después como evaluación retenida. El checkpoint seleccionado se guarda en el directorio privado. **Esto no significa que BPE-MLP supere al baseline de caracteres ni que sea apto para producción.** La exactitud de siguiente token sigue siendo baja.

La siguiente validación repetirá la misma comparación con Tatoeba CC0 y Wikisource train-only. Se conservará el gate por variante para evitar que una mejora macro oculte regresiones en idiomas concretos.


## Trazabilidad de muestras por variante y fuente

Los dos candidatos registran ahora:
- `trainingSamplesBySource`;
- `trainingSamplesByLocale`;
- `trainingSamplesByLocaleAndSource`.

El selector automático compara no solo el total de muestras y el total por fuente, sino la distribución exacta de muestras por cada par idioma/variante × fuente. La ejecución smoke [48464044852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464044852) confirmó `sameSampleBudgetVerified=true`, 1.466 muestras comunes y 97 combinaciones de variante/fuente. Esto evita que una arquitectura parezca mejor por recibir más ejemplos de un idioma o corpus que la otra.

La prueba de unidad también comprueba que la suma de las muestras atribuidas por locale/fuente coincide exactamente con el total de muestras entrenadas.


## Validación de la iteración actual

En el commit de entrenamiento `0e05211c55a62749b8ea1b4929f5f2987c99b2ca`:
- [x] Smoke DATA-30-only [48464181057](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464181057): éxito; entrenamiento de ambos candidatos, pérdida descendente, calibración/test y generación en 30 idiomas.
- [x] Comparación BPE por calibración con muestras comunes y distribución idéntica por variante/fuente: éxito.
- [x] Suite completa de pruebas de carpeta 2 en integración [48464180880](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464180880): paso de carpeta 2 completado con éxito.
- [ ] Suite de carpeta 3 y pruebas de integración cruzada: aún en ejecución.
- [ ] Entrenamiento externo actualizado con Tatoeba/Wikisource y selector BPE: adquisición/entrenamiento en ejecución [48464181027](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464181027).

Los resultados externos anteriores siguen siendo válidos para la configuración de tres épocas/contexto cuatro, pero el último entrenamiento externo debe confirmar la selección con muestras idénticas y la trazabilidad por variante/fuente antes de aceptarlo como resultado final.


### Resultado final de integración de carpeta 2

La ejecución [48464180880](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464180880) terminó con `success`:
- build y typecheck de carpeta 2;
- auditoría de corpus externos;
- auditoría de integridad y duplicados;
- suite unitaria completa de carpeta 2;
- suite de carpeta 3;
- pruebas reales de integración entre carpeta 2 y carpeta 3.

La ejecución de smoke [48464181057](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464181057) también terminó con `success`, con el modelo BPE y el Transformer evaluados y el selector automático ejecutado. El entrenamiento externo más reciente [48464181027](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464181027) sigue en ejecución durante la adquisición de Wikisource; sus métricas no se anticipan ni se cuentan todavía como resultado.


## Ampliación de muestras y cobertura efectiva por variante

Se detectó que el presupuesto BPE anterior dejaba muestras sin aprovechar: 96 documentos máximos por idioma, 8 posiciones por documento y 40 muestras por variante producían solo 1.466 muestras en la comparación anterior. Se elevó el presupuesto de forma idéntica para ambos candidatos:
- máximo de 160 documentos por idioma base;
- máximo de 12 posiciones por documento;
- máximo de 64 muestras por variante;
- máximo global de 5.000 muestras;
- tres épocas, contexto de cuatro tokens y la misma semilla para BPE-MLP y Transformer.

La selección de documentos sigue alternando variantes y fuentes dentro de cada idioma. No se relaja la separación train/calibration/test: el tokenizador y ambos modelos se ajustan solo con train; la selección de arquitectura usa calibration; test queda retenido.

Además, el pipeline ahora exige explícitamente muestras de entrenamiento no nulas en **las 97 variantes** para ambos candidatos, y compara la distribución exacta por variante y fuente antes de aceptar la comparación. La ejecución smoke de esta ampliación está en curso; no se publican cifras de mejora hasta que termine.


### Resultado del nuevo presupuesto — smoke DATA-77-only

La ejecución [48464688310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464688310) terminó con éxito con el presupuesto ampliado. Ambos candidatos entrenaron 2.364 muestras idénticas y cubrieron 97 variantes.

| Métrica retenida | BPE-MLP | Transformer |
|---|---:|---:|
| Cross-entropy | 6,6656 | 6,6685 |
| Perplejidad | 784,97 | 787,18 |
| Exactitud siguiente token | 2,88 % | 0,81 % |
| Cross-entropy macro de calibración | 6,6378 | 6,6423 |

La pérdida media de entrenamiento BPE-MLP descendió 7,5127 → 6,9853 → 6,5551. El selector mantuvo BPE-MLP: el Transformer tuvo regresión superior al umbral en 45 de 97 variantes (46,4 %) y una regresión máxima de 0,445. No se selecciona por la puntuación de test; la elección sigue basada en calibración.

Comparada con la anterior ejecución DATA-77-only de 1.466 muestras (CE test 6,8249), la CE del BPE-MLP bajó aproximadamente 2,33 % al usar 2.364 muestras. La exactitud top-1 apenas cambió (2,88 % frente a 2,88 %), por lo que el avance está en la pérdida probabilística, no en una mejora demostrada de exactitud.

**Este smoke no incorporó Tatoeba ni Wikisource** (0 muestras externas); solo verifica la nueva configuración sobre los originales DATA-77. La validación de entrenamiento externo corre por separado en [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005). No se atribuye a los corpus externos el resultado de este smoke.


## Entrenamiento externo ampliado — ejecución completa 48464778005

La ejecución [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005) terminó con **success**. Se completaron adquisición, verificación de licencias, preparación privada, entrenamiento generativo, entrenamiento RNN integrado, evaluación, publicación de reportes agregados y eliminación del staging/checkpoints privados.

### Datos realmente usados

| Fuente | Documentos/frases | Uso |
|---|---:|---|
| DATA-30 original | 457 | Train |
| Tatoeba CC0-1.0 | 86.954 | Train |
| Wikisource revisado por obra | 1.436 | Train |
| **Total** | **88.847** | **Train-only externo + original** |

Los datos cubrieron 30 idiomas base. Los documentos originales aportaron las 97 etiquetas de variante; Tatoeba aportó 20 idiomas base y Wikisource 30. La procedencia externa efectiva fue 2.465 ejemplos Wikisource para el paquete débil narrativo y, en el modelo generativo, 659 muestras Tatoeba y 1.569 Wikisource para caracteres.

### Modelo generativo de caracteres

- 10.023 muestras de entrenamiento: 7.795 originales, 659 Tatoeba y 1.569 Wikisource.
- Evaluación retenida: 5.000 muestras.
- Cross-entropy: 4,1957; perplejidad: 66,40; exactitud siguiente carácter: 18,84 %.
- Media macro por idioma: exactitud 17,53 %; media macro por variante: 19,20 %.
- Generación comprobada mecánicamente en los 30 idiomas; esto prueba que produce secuencias, no que sean fluidas o correctas.

### Comparación BPE con corpus externos

Ambos candidatos recibieron exactamente las mismas 2.364 muestras, en las 97 variantes y con idéntica distribución por fuente:
- 1.440 originales;
- 335 Tatoeba CC0;
- 589 Wikisource.

| Métrica de test retenido | BPE-MLP | Transformer |
|---|---:|---:|
| Cross-entropy | 6,5191 | 6,4692 |
| Perplejidad | 677,96 | 644,96 |
| Exactitud siguiente token | 3,57 % | 1,28 % |
| Cross-entropy macro de calibración | 6,5401 | 6,4951 |

El Transformer tuvo mejor cross-entropy media, pero **32 de 97 variantes** (32,99 %) empeoraron más de 0,02 frente al MLP; la regresión máxima fue 0,589. El gate robusto lo rechazó y seleccionó BPE-MLP. Ninguno de los dos modelos BPE se declara apto para producción ni superior al baseline de caracteres.

### Hallazgos de cobertura y siguiente corrección

La distribución de los 88.847 documentos externos/originales sigue muy desequilibrada antes del muestreo: inglés 41.539 documentos, ruso 23.151, francés 14.293 y bengalí 7.182; varios idiomas tienen entre 17 y 200. El muestreo BPE sí equilibra las 97 variantes para la comparación, pero el conjunto de origen necesita más obras de calidad en persa, tamil, coreano, chino, japonés, tailandés, hindi y hebreo.

### Resultado del RNN narrativo de etiquetas débiles

El mismo workflow entrenó el RNN propio con 6.151 ejemplos de entrenamiento (6.121 originales y 30 ventanas débiles adicionales), 1.496 de calibración y 10.368 de evaluación DATA-77. Se incorporaron 2.465 ejemplos externos Wikisource únicamente en train, distribuidos entre ocho tareas. La cobertura declarada de los datos combinados fue 30/30 idiomas y 97/97 variantes.

La evaluación **no es gold humano** y expone fallos que deben corregirse antes de cualquier afirmación de comprensión:
- recall positivo: character 10,53 %, memory 0 %, event 14,18 %, dialogue 53,01 %, reference 56,52 %, temporal 35,21 %, causal 8,57 %, coherence 0 %;
- memory y coherence no predijeron ningún positivo;
- causal y character siguen con recall muy bajo;
- dialogue y temporal presentan muchas predicciones positivas y precisión positiva baja.

La exactitud global por tarea es engañosa por el desbalance de clases. El próximo ciclo debe revisar pesos de clase por tarea, calibrar umbrales únicamente con calibration, aumentar ejemplos positivos independientes y medir precisión/recall/F1 por clase y variante. No se debe bajar el umbral para mejorar recall sin controlar falsos positivos. El RNN se mantiene experimental y productionEligible=false.

**Integridad y privacidad:** el workflow completo terminó correctamente, mantuvo fuentes externas en train, publicó solo métricas agregadas y eliminó textos, manifiestos y checkpoints privados.


## Iteración de mejora del tokenizador — 10 de diciembre de 2026

Se detectó un límite de aprovechamiento anterior: el tokenizador BPE se entrenaba con un máximo de 48 documentos por idioma, aunque el selector generativo ya admitía hasta 160 documentos por idioma. Esto reducía a menos de un tercio el material que podía contribuir al alfabeto compartido y a las fusiones subléxicas, especialmente perjudicial para escrituras con menor frecuencia y variedad de caracteres.

Se elevó el presupuesto del tokenizador a **160 documentos por idioma**, igual al límite por idioma usado por los candidatos BPE. La selección sigue siendo determinista, balanceada por idioma base, con recorrido round-robin de variantes exactas e intercalado por fuente. No se cambia la separación train/calibration/test ni se permite que el idioma con más documentos domine el vocabulario.

- Cambio de código: `2/scripts/train-neural-character-language-model.mjs`.
- Commit: `9b97148823b202988b8039b507c516737fec84ca`.
- Estado: cambio enviado a `main`; las cifras de mejora quedan pendientes de smoke y evaluación externa posteriores.
- Criterio de aceptación: comparar tasa de byte fallback, tokens por carácter, CE de calibración/test y métricas macro por idioma/variante. Si no mejora sin regresiones, revertir el aumento.

### Fuente externa adicional evaluada: Multilingual Open Text (MOT)

MOT ofrece archivos comprimidos por sitio, con documentos JSON que contienen párrafos; el repositorio declara 43 idiomas, fuente original de dominio público y colección CC BY 4.0. Esto lo convierte en candidato útil para reforzar idiomas con poca cobertura, incluidos bengalí, persa, coreano, mandarín, tailandés, turco, urdu y vietnamita. La licencia de la colección exige conservar atribución y metadatos de fuente; no se importará como CC0 ni se etiquetarán automáticamente sus registros con variantes regionales. La primera integración debe admitir únicamente tags base explícitos y guardar sitio, URL, obra/documento, autoría cuando exista, versión del release, licencia CC BY 4.0 y hash por documento. Solo después de validar el parser, derechos y atribución se permitirá entrenamiento privado.

Referencias:
- Repositorio y formato de MOT: https://github.com/bltlab/mot
- Descripción y licencia CC BY 4.0 de la colección: https://aclanthology.org/2022.lrec-1.224/

MOT queda como **fuente candidata pendiente de adaptador y auditoría**, no como corpus ya descargado ni entrenado. Common Voice v27 sigue siendo CC0 para texto, pero la descarga oficial está canalizada por Mozilla Data Collective; la evidencia de catálogo no es evidencia de adquisición y no se afirmará que se importó mientras no exista recibo verificable sin secretos.

### Integración y validación

El commit anterior `bdb281177548f455ff3969a7bab4cf9051394cec` tenía dos integraciones en curso. La nueva iteración requiere volver a pasar la suite de carpeta 2 y las integraciones de contrato; los resultados de esos workflows se registrarán únicamente cuando GitHub confirme su conclusión.


## Resultado de smoke con presupuesto ampliado — 10 de diciembre de 2026

Ejecución verificable: [DATA-30 autoregressive neural LM smoke training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48465667278), commit de código `9b97148823b202988b8039b507c516737fec84ca`, conclusión `success`.

Este smoke valida el pipeline con el corpus original del proyecto; **no es el entrenamiento externo completo**. El reporte registró 457 documentos originales y cero ejemplos externos (Tatoeba/Wikisource), por lo que no debe usarse para afirmar adquisición externa nueva.

### Datos y tokenizador

- 30 idiomas y 97 tags representados en el conjunto original.
- 457 documentos usados por el tokenizador; 1.628 puntos de código distintos.
- 1.533 tokens directos de caracteres y 256 tokens de fallback por bytes.
- 256 operaciones BPE.
- Distribución de tokens de caracteres: Han 686, kana 65, hangul 187, otras escrituras 411, latino 151 y comunes/heredados 33.
- El BPE generativo recibió 2.364 muestras: 52 para cada tag base y 12 para cada tag regional, con reparto idéntico para ambos candidatos.

### Resultados de evaluación

- Modelo autoregresivo por caracteres: test CE 4.4164, perplexity 82.80 y exactitud de siguiente carácter 12.28%.
- BPE-MLP: test CE 6.6656, perplexity 784.97 y exactitud de siguiente token 2.88%; CE macro de calibración por variante 6.6494.
- Transformer: CE macro de calibración por variante 6.6528 y exactitud macro por variante 0.68%; regresó en 45 de 97 variantes (46.39%), con regresión máxima 0.4448. La compuerta de robustez lo rechazó.
- BPE-MLP quedó seleccionado solo como candidato experimental comparativo; `selectedForProduction=false`.

**Conclusión:** ampliar el presupuesto del tokenizador no convierte por sí mismo este smoke en una mejora demostrada. El modelo de caracteres sigue siendo mejor en esta comparación. La prioridad es elevar la cantidad de texto externo real que llega a entrenamiento, sin convertir muestras regionales escasas en supuesta cobertura regional robusta, y aumentar calidad/variedad de ejemplos antes de volver a ajustar arquitectura.

