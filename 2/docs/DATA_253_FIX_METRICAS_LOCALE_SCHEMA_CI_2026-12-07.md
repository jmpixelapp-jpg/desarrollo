# DATA-253 — corrección de contrato de métricas por idioma exacto y seguimiento de CI

Fecha: 2026-12-07  
Rama: `feat/data30-free-generation-evaluation-20261207`  
PR: [#460](https://github.com/jmpixelapp-jpg/desarrollo/pull/460)

## Hallazgo reproducible

Las ejecuciones de integración del commit `67a5d5f86fa1929c1eaeda74788f5cfd9ab55ae3` fallaron en la prueba `evaluates all active objectives on held-out data without updating model parameters`, en `2/tests/data30-multitask-neural-engine.test.mjs:134`.

La excepción no estaba en el evaluador ni en la selección del tag. El contrato implementado de `metricsBySourceLanguageTag` agrupa los resultados por idioma en `{ sourceExamples, tasks }`; por ello las métricas se consultan como `metricsBySourceLanguageTag[tag].tasks[task]`. La prueba esperaba incorrectamente `.syntax` y `.generation` directamente en el objeto de idioma.

## Corrección aplicada

Commit `4e7250065b0ffb230e45e1c97801d6ccb9b2ab3d`:
- Corrige las aserciones de español e inglés para acceder a `.tasks.syntax` y `.tasks.generation`.
- Conserva las aserciones existentes de `es-MX` y `en-GB`, que ya respetaban el contrato anidado.
- No cambia corpus, licencias, ejemplos, pesos ni comportamiento de entrenamiento.

La implementación del evaluador conserva agregados globales por tarea y métricas por tag BCP-47 exacto; no infiere cobertura de variantes no presentes en los datos.

## Estado observado de CI antes de esta corrección

- Integración Áreas 1–2–3, run [47783600677](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47783600677): **failure** por la aserción de esquema anterior. Los builds/typechecks independientes de carpetas 1, 2 y 3, auditorías de paquetes y pruebas de integración entre áreas finalizaron success; la suite unitaria de carpeta 2 registró la única prueba fallida indicada.
- Integración Área 2–3, run [47783600870](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47783600870): **failure** por la misma prueba de carpeta 2; los tests específicos de Área 3 finalizaron 19/19.
- Piloto de adquisición/entrenamiento ELTeC-rom + MOT + Tamil, run [47783600754](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47783600754): estaba en estado pending en la consulta; no se contabiliza como completado ni se adjudica cobertura adicional.

## Próximos pasos verificables

1. Esperar y revisar CI del commit correctivo `4e7250065b0ffb230e45e1c97801d6ccb9b2ab3d`.
2. Si vuelve a fallar, usar el log y la línea exacta para corregir el contrato; no debilitar ni eliminar la prueba.
3. Obtener manifiestos y artefactos del piloto de adquisición sólo cuando finalice; auditar procedencia, licencia, idioma, tag, particiones y métricas held-out/free-running.
4. Actualizar cobertura de los 30 idiomas base y 97 variantes sólo con tags realmente observados en corpus elegible.
5. Mantener separados resultados teacher-forced, generación autónoma exact-match y evaluación semántica humana. Una tasa de tokens correcta no demuestra comprensión.

## Límites

Esta corrección es una reparación de pruebas del formato de métricas. No mejora por sí misma la capacidad neuronal, no entrena el modelo y no cambia el estado de los gates DATA-30/EXTRACT-30 ni la aceptación de COMPRENSIÓN-30.


## Verificación posterior a la corrección

La nueva ejecución sobre el commit documentado terminó correctamente:
- Integración transversal Áreas 1–2–3: [run 47786990050](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47786990050), **success**.
- Integración narrativa Área 2–3: [run 47786990088](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47786990088), **success**.

Con esto queda verificada la corrección de la aserción dentro de ambas integraciones. El workflow separado de adquisición/entrenamiento [run 47786990091](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47786990091) seguía en estado **pending**, sin jobs publicados al momento del sondeo; no se atribuye todavía ninguna adquisición, cobertura o entrenamiento nuevo a ese piloto.
