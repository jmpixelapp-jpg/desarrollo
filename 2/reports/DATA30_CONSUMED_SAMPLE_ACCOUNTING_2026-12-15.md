# DATA-30 — contabilidad de muestras realmente consumidas por el optimizador

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente código, pruebas y documentación bajo `2/`.  
**Rama:** `data30-consumed-sample-accounting-20261215`  
**Estado:** contabilidad 30/97 y suite Folder 2 aprobadas en la primera ronda; refuerzo exacto del catálogo y prueba de reanudación de entrenamiento añadidos; CI de los últimos commits pendiente.

## Problema corregido

El motor subléxico ya limitaba y equilibraba las muestras antes de entregarlas al optimizador, pero el recibo solo publicaba el total de muestras y la disponibilidad por idioma. No permitía verificar qué locales exactos habían aportado muestras al entrenamiento efectivo. Esto dejaba una brecha entre la cobertura del corpus y la cobertura de consumo.

## Cambio implementado

`scripts/neural-subword-language-model.mjs` ahora calcula, a partir de la lista final seleccionada para optimización:

- `selectedSamplesByLanguage`: número de muestras consumidas por cada idioma base.
- `selectedSamplesByVariant`: número de muestras consumidas por cada par exacto `idioma|variante`.

Ambos mapas se incorporan a los metadatos de entrenamiento de las dos arquitecturas: modelo subléxico MLP y Transformer. Se cuentan después de los límites de muestra, equilibrio por idioma y selección final; no se infieren desde los documentos disponibles.

## Regresión añadida

`tests/train-data30-neural-motor.test.mjs` exige para ambas arquitecturas:

- 30 claves de idioma con muestras positivas.
- Las 97 claves exactas idioma-variante coinciden con el catálogo DATA-30, no solo con un total de 97 etiquetas.
- La suma de variantes de cada idioma coincide con el conteo declarado para ese idioma.
- La suma de los conteos por idioma y por variante coincide exactamente con `training.samples`.

La prueba falla si el corpus contiene las 97 variantes pero el optimizador deja alguna sin consumir, si aparece una etiqueta fuera del catálogo, o si los agregados por idioma y variante no concilian.

## Reanudación real del entrenamiento DATA-30

El ejecutor autónomo de `train-data30-neural-motor.mjs` ahora conecta el almacén privado de checkpoints al final de cada época para ambas arquitecturas (MLP y Transformer). Los checkpoints guardan parámetros, estado aleatorio, huella del corpus/configuración y próxima época; no incluyen los textos fuente. El almacenamiento usa el directorio privado de artefactos ya configurado y escritura atómica.

Para reanudar una ejecución con el mismo directorio privado, se puede habilitar `DATA30_NEURAL_RESUME=1` o pasar `trainingOptions.resume: true`. El motor valida huella, tokenizador, arquitectura, hiperparámetros y estado antes de restaurar; si cambió el corpus o la configuración incompatible, rechaza el checkpoint en vez de mezclar ejecuciones. El número de épocas puede aumentarse hasta el límite admitido por el motor.

La prueba de integración amplía una ejecución de una época a dos y exige que MLP y Transformer reanuden desde la época guardada, terminen la segunda época y publiquen esos datos en el recibo. Los checkpoints permanecen en el directorio privado y se eliminan al finalizar las pruebas. También intenta reanudar con una tasa de aprendizaje MLP modificada y exige el rechazo por incompatibilidad de la huella de entrenamiento; así se evita continuar silenciosamente un estado con hiperparámetros distintos.

## Interpretación

Estos cambios hacen auditable el consumo real por locale y permiten continuar un entrenamiento interrumpido en el mismo directorio privado; no aumentan por sí mismos el corpus ni demuestran una mejora de calidad. La cobertura solo se acredita cuando el informe de una ejecución concreta incluye los mapas y los conteos positivos. La presencia de muestras no demuestra suficiencia estadística, fluidez, comprensión ni preparación para producción.

## Validación pendiente

Ejecutar la prueba integrada ampliada del motor y revisar los workflows de CI disparados por el pull request. No se declara aprobado hasta obtener conclusión `success` y comprobar que ambos modelos publican la contabilidad 30/97. No se publican texto fuente ni checkpoints privados en el repositorio.

## Estado de CI observado — 2026-12-15

Para el commit `4a6e19c59335a73ed332d6a5ada25dd2e4e05afb` se observó:

- Run `49548121827` — **Area 2-3 narrative integration**: éxito. Compilación de `2/`, auditoría del corpus externo de 30 idiomas, suite unitaria completa de `2/`, suite de `3/` e integración real `2/ → 3/` finalizaron correctamente.
- Run `49548121826` — **Cross-area contract integration**: seguía en ejecución al actualizar este informe. La compilación de `2/` ya había pasado; la suite de `2/` estaba ejecutándose y las suites posteriores estaban pendientes.

Esta ejecución acredita las pruebas automatizadas de Folder 2 e integración narrativa para el commit indicado, pero no sustituye la validación específica de reanudación MLP/Transformer y de los 30 idiomas/97 variantes que exige la prueba nueva. El segundo workflow aún no tenía conclusión final. Por tanto, el estado del cambio de reanudación permanece **pendiente de validación integral**.

## Resultado posterior de integración cruzada — 2026-12-15

La ejecución posterior del workflow `Cross-area contract integration` (run `49548121826`) terminó finalmente con **success**. Sus pasos de compilación de Folder 2 y Folder 3, suite unitaria de Folder 2, suite unitaria de Folder 3 e integración cruzada terminaron todos correctamente. Esto confirma la validación de los contratos compartidos para el commit que originó ese run.

Para el HEAD actualizado de la rama, commit `9e9662b0a83b2111e933bb41f0aef242d11c90b7`, el workflow `Area 2-3 narrative integration` (run `49549656834`) también terminó con **success**. El workflow cruzado más reciente (run `49549657030`) ya había pasado las compilaciones de Folder 2/3 y la suite de Folder 2; la suite de Folder 3 seguía ejecutándose al último sondeo. No se atribuye a estos workflows la validación específica de reanudación: el job de entrenamiento COMPRENSIÓN-30 pertenece a otro flujo y falló.

**Conclusión DATA-30:** las suites de Folder 2 e integración narrativa están aprobadas para el HEAD indicado; la validación cruzada de ese mismo HEAD permanece en curso y la prueba de reanudación MLP/Transformer aún no tiene resultado final confirmado.

## Validación cruzada completada — 2026-12-15

El run `49549657030` — **Cross-area contract integration**, asociado al HEAD `9e9662b0a83b2111e933bb41f0aef242d11c90b7`, terminó con **success**. Confirmados:

- Type-check/build independiente de Folder 2 y Folder 3: success.
- Suite unitaria completa de Folder 2: success.
- Suite unitaria completa de Folder 3: success.
- Pruebas reales de integración cruzada: success.

En conjunto con el run `49549656834` — **Area 2-3 narrative integration** — también exitoso, queda confirmada la suite Folder 2 y la integración en ambos workflows. El test del motor DATA-30 forma parte de la suite completa de Folder 2; aun así, no se debe inferir entrenamiento productivo ni mejora de calidad: esta validación comprueba regresiones automatizadas y el comportamiento sintético/reproducible cubierto por las pruebas.

**Estado de validación de código del PR #858: aprobado por CI para el HEAD indicado.** El PR permanece abierto; no se ha integrado a `main`.


## Optimización de preparación del entrenamiento — 2026-12-15

El ejecutor DATA-30 ahora tokeniza una sola vez la partición de entrenamiento BPE y reutiliza el mismo cache validado de documentos codificados para MLP y Transformer. Antes, cada arquitectura repetía por separado la codificación de la misma partición. La optimización evita esa segunda pasada de tokenización sin alterar los textos, la selección de muestras, las semillas, los hiperparámetros, el orden de actualización, las particiones ni los cálculos de evaluación.

El recibo privado añade `trainingPreparation` con el número de documentos codificados, una pasada de tokenización para la entrada del optimizador y las dos arquitecturas consumidoras. La prueba de integración exige ese contrato junto con las comprobaciones ya existentes de consumo real 30/97 y reanudación de checkpoints.

**Alcance de la afirmación:** el código y la prueba verifican reutilización del cache; todavía no hay un benchmark de duración/CPU que cuantifique la aceleración. No se afirma un porcentaje de mejora de rendimiento hasta medirlo en ejecuciones comparables.

## Instrumentación de rendimiento por fase — 2026-12-15

El ejecutor registra ahora tiempos monotónicos (`process.hrtime.bigint`) para entrenamiento del tokenizador, codificación BPE compartida, entrenamiento MLP, entrenamiento Transformer, evaluación y duración total de la ejecución. Las mediciones se guardan en el recibo privado `runtimeMeasurements`, en milisegundos, y una regresión exige que todos los campos sean finitos y no negativos.

Esto permite identificar en ejecuciones reales qué etapa consume más tiempo y comparar futuras revisiones bajo condiciones documentadas. Los valores son mediciones de una sola ejecución: no constituyen por sí solos un benchmark antes/después, no están normalizados por hardware y no justifican todavía un porcentaje de aceleración. Los tiempos no alteran el entrenamiento, las semillas, el conjunto de datos ni la evaluación.

**PR:** #864, apilado sobre #858. En la primera ejecución de CI, compilación de Folder 2, auditoría de corpus externo, auditoría de integridad/calidad del corpus original, suite unitaria de Folder 2 y auditoría del corpus QA original 30/97 finalizaron con `success`. Las suites de Folder 3 e integración final seguían ejecutándose al registrar esta actualización.


## Diagnóstico de volumen textual por partición — 2026-12-15

El recibo resume ahora, por separado para train, validation y test, el total de bytes UTF-8 y puntos de código Unicode, la longitud media/mínima/máxima por documento, y los totales de documentos, bytes y puntos de código por cada uno de los 30 idiomas y 97 variantes. Las pruebas concilian cada suma con el total de su partición y exigen las 30/97 claves exactas. Esto hace visibles desequilibrios de volumen que el simple conteo de documentos no detecta; no sustituye evaluación lingüística ni certificación de calidad humana.

## Validación de integridad del cache BPE compartido — 2026-12-15

La función que recibe el cache de entrenamiento compartido ahora verifica, antes de entregarlo a MLP o Transformer, que el número y orden de documentos coincidan y que cada registro conserve texto, idioma, variante, partición, origen, ID documental y procedencia del documento fuente. También comprueba que cada ID de token sea un entero dentro del vocabulario BPE y que cada longitud UTF-8 asociada sea un entero no negativo.

Se añadieron regresiones negativas para IDs fuera de vocabulario, longitudes negativas/no enteras, documentos o procedencias cruzadas, metadatos de tokens truncados y caches con documentos ausentes. La validación no vuelve a tokenizar el texto: protege la estructura y los límites del cache manteniendo la reutilización de una sola codificación.

**Límite:** estas comprobaciones detectan corrupción estructural y asociación incorrecta; no constituyen una prueba criptográfica de que un cache arbitrario preserve la semántica exacta de cada token. El cache se genera dentro de la ejecución y no se carga desde un artefacto externo.

## Huellas de integridad reproducibles del cache BPE — 2026-12-15

Cada documento codificado para entrenamiento incluye ahora una huella SHA-256 de su contenido estructural: huella del tokenizador (formato, versión, vocabulario y merges), texto, idioma, variante, partición, origen, identificadores documental y de procedencia, IDs de tokens y longitudes UTF-8. MLP y Transformer siguen compartiendo el mismo cache; la verificación recalcula únicamente las huellas y no vuelve a tokenizar.

Las pruebas incluyen alteraciones de IDs dentro y fuera del vocabulario, longitudes UTF-8 negativas o no enteras, metadatos truncados, documentos/procedencias cruzados y modificación del vocabulario del tokenizador. Esto detecta corrupción accidental o modificaciones no acompañadas de una huella válida; SHA-256 no convierte el cache en un almacén autenticado frente a un atacante que pueda reescribir tanto el contenido como su huella. El cache continúa siendo efímero y generado dentro de la ejecución.
