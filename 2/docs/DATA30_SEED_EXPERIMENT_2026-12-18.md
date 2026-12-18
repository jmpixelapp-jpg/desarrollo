# DATA-30 — experimento controlado de semillas neuronales (2026-12-18)

## Alcance

- Repositorio: `jmpixelapp-jpg/desarrollo`.
- Rama: `codex/data30-long-doc-balanced-retrieval-20261218`.
- Ámbito modificado: entrenador, pruebas del entrenador y workflow de entrenamiento dentro del proyecto `2/` (el workflow permanece en `.github/workflows/`).
- Objetivo: comprobar si una inicialización y orden de actualización alternativos cambian el resultado del motor manteniendo fijos corpus, tokenizer, arquitectura, hiperparámetros y test.

## Cambios de código

- Commit `5645da432b09439c86c209dc2366d2c28e9d6fac`: añade `resolveData30TrainingSeed`, con validación de entero seguro en el rango PRNG permitido.
- La semilla histórica por defecto se conserva: `30121501`. Por ello, las ejecuciones sin variable de entorno siguen siendo reproducibles con el baseline anterior.
- La semilla raíz controla MLP (`seed`), Transformer (`seed + 1`) y generación smoke (`seed + 2`).
- Los IDs de checkpoints de época ahora incluyen la semilla. Así no se reanuda accidentalmente un checkpoint de otra inicialización. Se conservan los alias de checkpoint históricos que consume el workflow.
- El informe registra `trainingSeed`, `mlpSeed` y `transformerSeed`.
- Commit `f4ae53bd155a41ac73ff66f6abc18f12d7c7b436`: añade prueba de validación del parámetro.
- Commit `9fb31923cd59be74d85e30511ae3b14420e4aecc`: configura el experimento de CI con `DATA30_TRAINING_SEED=20261218`.
- Commit `a94b1a663a10159cd45573c02153b650ec6b6d8f`: adapta las aserciones para comprobar la semilla registrada y el aislamiento de checkpoints por semilla.
- Commit `acc50835465e69e8cec336ca4684c28e47d2f11c`: hace que la prueba del valor por defecto no dependa de la variable de entorno configurada por CI.

## Hipótesis experimental

El baseline repetía pesos idénticos entre runs porque usaba semillas fijas. Una semilla distinta cambia la inicialización y el orden de presentación de muestras por época. La hipótesis es que puede encontrarse una trayectoria de optimización con mejor generalización; no se presupone que el cambio mejore el resultado.

## Ejecuciones observadas

- [Run 50379630687 — push del cambio de entrenador](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50379630687): en ejecución en la última consulta; corresponde al fallback histórico `30121501`, útil como control de que el nuevo mecanismo conserva el comportamiento previo.
- [Run 50379659145 — experimento de semilla 20261218](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50379659145): en cola en la última consulta; usa la configuración de semilla del workflow.
- [Run 50379933000 — verificación del PR](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50379933000): cancelado al llegar un commit más reciente al PR.
- [Run 50380154352 — verificación del PR](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50380154352): cancelado al entrar el siguiente commit de prueba.
- [Run 50380191038 — verificación del PR](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50380191038): en cola en la última consulta; incluye el ajuste de prueba de valor por defecto.

En el momento de registrar esta nota, ninguna de estas ejecuciones había publicado métricas finales del nuevo experimento. No se declara entrenamiento terminado ni mejora de capacidad en esta nota.

## Criterio de aceptación

Comparar contra el run 115 usando la misma huella del test `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`. Revisar BPC, perplexity, precisión de siguiente token y resultados por los 30 idiomas y 97 variantes. Aceptar el checkpoint alternativo solo si mejora validation y no causa regresiones graves en test o grupos débiles. La prueba smoke de generación no es una evaluación narrativa.

## Próximo paso

Esperar la finalización de los jobs activos, inspeccionar logs y artefactos, comparar hashes de pesos y métricas con run 115, y conservar el mejor checkpoint. Si la nueva semilla no mejora, no sustituir el baseline; probar otra hipótesis técnica en una tanda independiente.
