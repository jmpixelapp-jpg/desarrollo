# DATA-30 — historial del bloqueo CI y resolución verificada

**Fecha de observación:** 2026-12-17  
**Ámbito de esta nota:** exclusivamente `2/`  
**Rama observada:** `main`  
**Commit observado:** `7a742436c9f43d89623365de8b9356476a62e70c` — `docs(data30): clarify missing-profile runs cannot be paired`

## Evidencia comprobada

En el commit indicado se ejecutaron dos workflows de integración:

| Workflow | Run | Resultado relevante |
|---|---:|---|
| Cross-area contract integration | [50086376920](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50086376920) | Build/type-check de Área 2: **success**. Suite unitaria de Área 2: **failure**. |
| Area 2-3 narrative integration | [50086376971](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50086376971) | Build/type-check de Área 2: **success**. Auditoría de corpus original: **success**. Suite unitaria de Área 2: **failure**. Integración real 2→3: **success**. |

En el primer workflow también terminaron correctamente la compilación y las suites de Áreas 1 y 3, la auditoría de las muestras base y las pruebas de integración transversal. En el segundo, la compilación y la suite de Área 3 y las pruebas de integración 2→3 terminaron correctamente.

## Interpretación estricta

- La compilación/type-check de `2/` pasa en ambos workflows observados.
- La suite unitaria completa de `2/` **no está verde** en el commit observado. Por tanto, DATA-30 no debe declararse validado ni cerrado.
- Las pruebas de integración 2→3 que aparecen como success no sustituyen la suite unitaria fallida de Área 2.
- La auditoría de corpus asistido por IA que aparece como success no demuestra autoría humana, evaluación gold, comprensión semántica ni aptitud de producción.
- Esta evidencia no permite identificar por sí sola qué test individual falló: los resúmenes de pasos solo exponen el resultado agregado. No se inventa una causa ni se atribuye el fallo al modelo neuronal.

## Siguiente acción técnica obligatoria

1. Obtener el log detallado del paso **Run Folder 2 unit suite** de los dos runs anteriores.
2. Aislar la primera excepción reproducible y su test exacto; distinguir regresión de producción, fixture obsoleto y fallo ambiental.
3. Corregir únicamente el componente responsable dentro de `2/`, añadiendo una regresión específica.
4. Ejecutar de nuevo build/type-check y la suite completa de `2/`; después repetir los dos workflows de integración.
5. Mantener separados los resultados de adquisición, preparación, admisión al feed, muestras realmente consumidas por MLP/Transformer y métricas held-out. No declarar mejora neuronal sin comparación pareada con el mismo split y perfil efectivo.

## Restricción de evidencia

Esta nota registra resultados publicados por GitHub Actions. No afirma que se haya ejecutado localmente el entrenamiento ni la suite desde esta sesión. Los informes privados de entrenamiento y checkpoints deben permanecer fuera del repositorio; no publicar texto de corpus, identificadores privados ni secretos.


## Actualización tras inspección de logs — 2026-12-17

Se descargaron los logs completos de ambos jobs fallidos. La causa primaria ya está identificada:

- Archivo de prueba: `2/tests/compare-data30-neural-runs.test.mjs`.
- Primer fallo: test 384, línea 98: `paired neural comparison requires the same effective native training-profile fingerprint`.
- Excepción: `baseline training-profile fingerprint does not match its effective configuration`.
- Los tests posteriores de comparación emparejada también fallaban porque la validación del fingerprint detenía la ejecución antes de comprobar sus condiciones específicas. No eran fallos independientes de los modelos.
- La causa técnica estaba en la reconstrucción del objeto canónico para recalcular el hash: al reconstruirlo se podía alterar el orden de propiedades respecto del objeto serializado por el productor, aunque los valores de configuración fueran los mismos.

### Corrección aplicada

Commit `365ab30fbc85582b0f385317e34049b68963df3f`:

- Se mantiene la validación estricta de esquema, campos, tipos y rangos.
- El SHA-256 se recalcula sobre el payload de configuración recibido, excluyendo únicamente `profileFingerprint`, preservando el orden serializado que utilizó el productor.
- No se rebajó la validación ni se aceptan fingerprints arbitrarios.

### Estado posterior

GitHub Actions creó dos ejecuciones para el commit de corrección:

- [Cross-area contract integration](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50093103190)
- [Area 2-3 narrative integration](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50093103279)

Al redactar esta actualización, ambas ejecuciones todavía estaban pendientes/en cola; por tanto, la corrección está publicada, pero aún no se declara validada por CI. El entrenamiento neuronal DATA-77 también tiene una ejecución independiente en curso y sus resultados no se atribuyen a DATA-30 hasta revisar el artefacto y el informe de entrenamiento.


## Resolución verificada en main — 2026-12-17

**Commit probado:** `f2c89b399c12f94de33e5dbe2d08cc4fe95fe28c` — `Verify native profile fingerprint against emitted payload`.

La corrección del fingerprint llegó a `main`. Se consultaron los resultados y los pasos individuales de estas ejecuciones:

| Workflow | Run | Resultado |
|---|---:|---|
| Area 2-3 narrative integration | [50096901764](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50096901764) | **success** |
| Cross-area contract integration | [50096896340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50096896340) | **success** |

En la ejecución 50096901764 quedaron en `success` los pasos de build/type-check independiente de Área 2, auditoría de unión de corpus externo, preparación y auditoría del intake privado, auditoría de calidad del corpus original, suite unitaria completa de Área 2, auditoría del corpus QA y suite/integración de Área 3. La ejecución 50096896340 confirmó también build/type-check y suite unitaria de Área 2, además de las verificaciones transversales.

**Conclusión:** el bloqueo de comparación pareada por fingerprint queda resuelto para el commit probado; la suite de Área 2 vuelve a estar verde en ambas integraciones. Las ejecuciones anteriores 50093103190 y 50093103279 terminaron `cancelled`, por lo que no se usan como prueba de éxito.

**Límites que permanecen:** este CI valida compilación, contratos, auditorías y pruebas automatizadas; no demuestra por sí mismo que se haya ejecutado una nueva época de entrenamiento, que los datos externos se hayan consumido efectivamente por el optimizador, ni que la calidad held-out haya mejorado en los 30 idiomas y 97 variantes. Esos resultados requieren artefactos de entrenamiento y comparaciones pareadas independientes.
