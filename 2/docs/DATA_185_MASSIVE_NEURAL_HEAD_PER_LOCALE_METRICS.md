# DATA-185 — métricas de clasificación neuronal MASSIVE por locale

**Fecha de actualización:** 2026-12-13  
**Área:** DATA-30 / motor neuronal auxiliar  
**Estado:** adquisición y entrenamiento reales ejecutados; evaluación reservada completada. Modelo experimental, no apto para producción.

## Ejecución verificable

- Adquisición MASSIVE 1.1: [workflow 49101912133](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49101912133).
- Validación posterior del pipeline: [workflow 49102879136](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49102879136), `success`.
- Licencia: CC BY 4.0; conservar atribución de la fuente.
- SHA-256 del archivo fuente: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Ejemplos admitidos: **479.109**; 29 locales exactos y 28 idiomas base.
- Particiones conservadas: train 333.906; validation 58.957; test reservado 86.246.
- Modelo: `data30-massive-intent-mlp-4`; MLP de una capa oculta con embeddings de n-gramas de caracteres; 10 épocas, mejor época 10.
- SHA-256 del modelo: `eea29ac525b25d999a2b9abebe36b53da751075cebe789bf1380fe334976df4b`.

## Cabeza de clasificación de intención

| Métrica | Test reservado |
|---|---:|
| Exactitud | 43,4385 % |
| F1 macro | 0,393017 |
| Entropía cruzada | 2,187241 |
| Ejemplos | 86.246 |

Baseline mayoritario, sobre el mismo test: exactitud 7,0276 % y F1 macro 0,002226. El resultado demuestra aprendizaje supervisado útil para esta tarea auxiliar; no equivale a comprensión narrativa ni a capacidad general en los 30 idiomas.

Desglose por locale: 2.974 ejemplos de test por locale. La exactitud mínima fue 37,4916 % en `ar-SA` y la máxima 52,0847 % en `da-DK`. El F1 macro mínimo fue 0,312653 en `ta-IN` y el máximo 0,480022 en `da-DK`.

## Cabeza multi-etiqueta de presencia de tipos de slot

Se entrenó una segunda cabeza con **55 tipos de slot**, usando los mismos ejemplos supervisados. La evidencia de supervisión confirma ejemplos positivos en los 29 locales en train, validation y test.

| Métrica | Validation | Test reservado |
|---|---:|---:|
| Micro-F1 | 0,244104 | 0,241455 |
| Macro-F1 | 0,174980 | 0,172835 |
| Exact-set accuracy | 0,158539 | 0,165874 |

En test, la precisión micro fue 0,178134, el recall micro 0,374624 y la binary cross-entropy 0,375806. El test no se utilizó para optimización ni calibración.

**Límite semántico:** la cabeza predice qué tipos de slot aparecen en una utterance; no localiza límites de spans ni extrae valores. No se reutilizan etiquetas MASSIVE como etiquetas de personajes, eventos, causalidad, cronología o comprensión de narraciones.

## Cobertura y límites

- MASSIVE 1.1 cubre 29 locales y 28 idiomas base, no los 30 idiomas base objetivo.
- Faltan checo (`cs`) y ucraniano (`uk`); no inferir cobertura de 97 variantes.
- La cobertura exacta del entrenamiento auxiliar no convierte los 29 locales en validación lingüística completa.
- Es un baseline experimental de clasificación supervisada; no es el modelo narrativo autoregresivo ni demuestra comprensión literaria.
- No se declara aptitud de producción ni mejora de generación.

## Integridad, privacidad y validación

- Las particiones originales train/validation/test se conservaron.
- Los informes confirman `testSetUsedForOptimization=false`.
- Los textos de utterances, identificadores de trabajadores y juicios individuales no se publicaron ni conservaron en el repositorio.
- Los archivos privados de staging se eliminaron al finalizar el workflow.
- La validación de la adquisición/entrenador incluyó 31 pruebas focalizadas aprobadas (0 fallidas) en el job de MASSIVE.

## Siguiente prioridad técnica

1. Cerrar el gap de idiomas base ausentes (`cs`, `uk`) con fuentes públicas compatibles y evidencia de entrenamiento real.
2. Reforzar CJK y otras variantes con menor calidad medida; no asumir que la uniformidad de ejemplos de MASSIVE implica paridad de desempeño.
3. Para slot extraction, obtener una tarea con spans etiquetados y mantener evaluación independiente; no convertir la predicción de presencia en extracción de entidades.
4. Mantener los informes por locale y los baselines al comparar futuras arquitecturas.

**Conclusión:** la adquisición y las dos cabezas supervisadas están verificadas. La mejora medida corresponde a clasificación de intención frente al baseline mayoritario. Las métricas de slot muestran una tarea todavía débil y no se deben presentar como comprensión narrativa.


## Reejecución reproducible en PR #779 (2026-12-13)

Workflow [49105898395](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49105898395): **success**. La adquisición, el entrenamiento, la verificación del modelo/recibo, la publicación del artefacto agregado y la eliminación del staging privado terminaron correctamente.

- Archivo fuente: 40.251.390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Train/validation/test: 333.906 / 58.957 / 86.246 ejemplos; el test no se usó para optimización.
- Reejecución de intención: accuracy 0,434385; macro-F1 0,393017; cross-entropy 2,187241; baseline mayoritario accuracy 0,070276 y macro-F1 0,002226.
- Reejecución de presencia de tipos de slot (55 clases): test macro-F1 0,172835; micro-F1 0,241455; exact-set accuracy 0,165874; 86.246 ejemplos.
- Pesos de modelo experimentales: SHA-256 `eea29ac525b25d999a2b9abebe36b53da751075cebe789bf1380fe334976df4b`, 8.139.380 bytes.
- Artefacto agregado: [data30-massive-1.1-aggregate-report](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49105898395/artifacts/16672239240), digest `sha256:74ac511074f6bf780c87c01ed288918873d1639ec5cf39e3d6e5d145f1d042ea`.

La reejecución confirma reproducibilidad del pipeline y del baseline supervisado. No demuestra mejora respecto a un modelo MASSIVE anterior; la comparación válida sigue siendo contra el baseline mayoritario y no se extiende a comprensión narrativa, spans ni a los dos idiomas base ausentes de MASSIVE.
