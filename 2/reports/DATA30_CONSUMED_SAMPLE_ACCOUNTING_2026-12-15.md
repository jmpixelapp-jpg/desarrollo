# DATA-30 — contabilidad de muestras realmente consumidas por el optimizador

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente código, pruebas y documentación bajo `2/`.  
**Rama de implementación:** `data30-consumed-sample-accounting-20261215`  
**Estado actualizado:** CI de Folder 2 e integración transversal aprobados para HEAD `0b27d03754c8656be9b20e53893264abbdce38db`; entrenamiento de integración y reanudación MLP/Transformer verificados en la suite. El checkpoint y el informe de entrenamiento permanecen privados.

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


## Evidencia de entrenamiento DATA-30 — HEAD 0b27d03

Workflow **Area 2-3 narrative integration**, run [49550573701](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49550573701), y workflow **Cross-area contract integration**, run [49550573731](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49550573731): ambos finalizaron con `success`. El job de Folder 2 registró **1.607/1.607 pruebas aprobadas**, 0 fallos.

La prueba de integración ejecutó el motor DATA-30 sobre los 1.940 escritos originales asistidos por IA del proyecto. Las métricas siguientes corresponden a la primera pasada de una época; la segunda pasada se ejecutó después al reanudar desde checkpoint, y CI confirmó la época completada pero no publicó aquí un segundo conjunto de métricas:

| Medición | Resultado |
|---|---:|
| Documentos de entrenamiento | 1.164 |
| Documentos de validación | 194 |
| Documentos de prueba independientes | 582 |
| Muestras consumidas por MLP | 1.440 |
| Muestras consumidas por Transformer | 1.200 |
| Idiomas evaluados en holdout | 30/30 |
| Variantes exactas evaluadas en holdout | 97/97 |
| Épocas completadas tras reanudación | 2 en MLP y Transformer (validación de checkpoint) |
| Bits por byte del Transformer en holdout | 6,4225316 |
| Perplejidad del Transformer en holdout | 623,2556 |

El registro de reanudación confirma que ambas arquitecturas restauraron el checkpoint de la época 1 y completaron la época 2. La prueba también verifica que una configuración incompatible no pueda reutilizar silenciosamente ese checkpoint.

### Interpretación y límites

- Esta es una ejecución de entrenamiento real dentro de la prueba de integración CI, sobre los datos originales propios del proyecto; no es solo un test de mocks.
- Los 1.940 documentos son escritura original asistida por IA, no corpus humano certificado ni gold.
- La evaluación held-out acredita que el pipeline calcula métricas para los 30 idiomas y 97 tags; **no acredita calidad lingüística suficiente**. La perplejidad observada en la primera pasada es alta. No se debe atribuir ese valor a la ejecución reanudada de dos épocas, ya que su segundo informe no se registró en el log resumido. Hace falta guardar y comparar explícitamente las métricas del informe reanudado frente al baseline de una época, con el mismo holdout.
- No se publica el texto, los pesos ni los checkpoints privados. El run de CI valida la ejecución reproducible, no constituye un artefacto de modelo listo para producción.
- El workflow COMPRENSIÓN-30 DATA-77 terminó en `failure` en un job separado; no forma parte de DATA-30 y no invalida el éxito de la suite de Folder 2.

### Próxima tanda técnica

1. Ejecutar una línea base de varias épocas con el mismo split y semillas fijas, conservando el checkpoint y las métricas por idioma/tag.
2. Comparar contra la ejecución de una época sin modificar el holdout; aceptar cambios solo si mejoran métricas agregadas y no degradan idiomas de baja cobertura.
3. Aumentar el corpus entrenable de forma prioritaria para los idiomas con menor disponibilidad real. Los candidatos checo/ucraniano y Wikisource id/ro/da siguen sujetos a sus puertas de derechos, edición, transcripción y procedencia; no se cuentan como adquiridos.
