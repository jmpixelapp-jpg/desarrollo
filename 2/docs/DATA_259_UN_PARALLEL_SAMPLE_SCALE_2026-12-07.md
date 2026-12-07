# DATA-259 — ampliación del entrenamiento paralelo de Naciones Unidas

**Fecha:** 2026-12-07  
**Área:** DATA-30, carpeta 2  
**PR:** [#481](https://github.com/jmpixelapp-jpg/desarrollo/pull/481)  
**Workflow de validación y entrenamiento:** [#47799617310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47799617310)

## Cambio

El importador `2/scripts/import-un-parallel-translation.mjs` pasa de una muestra fija de 120 a una muestra determinista por reservoir sampling de 1.200 filas alineadas, diez veces mayor. El límite se configura con `DATA30_UN_MAX_ALIGNED_SENTENCES`, validado entre 120 y 10.000. El manifiesto deja constancia del tamaño realmente seleccionado, y el split train/dev/test se asigna por ID de oración alineada antes de generar las 30 direcciones entre los seis idiomas oficiales.

El workflow `.github/workflows/data30-acquire-un-corpus.yml` admite `workflow_dispatch.sample_size` y utiliza 1.200 como valor predeterminado. El test de importación verifica el límite predeterminado y la acotación.

## Resultado real verificado — workflow #47799617310

El workflow terminó con éxito y publicó el artefacto `data30-un-parallel-corpus-v1-47799617310` (ID `16050918067`). El ZIP tiene SHA-256 `357ba858a06ca447b822fb61133e28c5bf26ee44dc8fca144460bfe67b2f0f9d`.

El manifiesto confirma:
- 1.200 filas alineadas muestreadas de 11.365.709 observadas.
- 1.087 filas train, 54 dev y 59 test, separadas por ID alineado.
- 30 direcciones entre `ar`, `zh`, `en`, `fr`, `ru` y `es`.
- 32.610 ejemplos de entrenamiento, 1.620 de desarrollo y 1.770 de prueba.

El resultado de entrenamiento confirma:
- Motor `DATA30-SHARED-MULTITASK-NEURAL-ENGINE` versión `0.6.0-position-aware-pooled-encoder`.
- 1 época y 32.610 actualizaciones reales, únicamente en la tarea `translation`.
- Loss medio de entrenamiento: **2,353602**.
- Dev: loss **2,797896**, token accuracy **55,5394%**, exact match **0%**.
- Test: loss **2,765348**, token accuracy **56,3581%**, exact match **0%**.
- Datos no sintéticos, sin proxies derivados de máquina y sin pesos preentrenados.
- 6 idiomas base observados, 0 variantes regionales observadas.

Comparación orientativa con el piloto anterior de 120 filas: dev token accuracy era 52,9730% y test 57,3219%. La muestra ampliada sube dev unos 2,57 puntos porcentuales, pero baja test unos 0,96 puntos. El aumento de volumen multiplicó las actualizaciones, pero **no demuestra una mejora general de calidad**. Exact match continúa en cero.

El artefacto informa evaluación teacher-forced; no mide calidad de generación libre. La red es un prototipo CPU compacto con embedding 8 y vocabulario 256, no un modelo de producción.

## Controles mantenidos

- Solo United Nations Parallel Corpus v1.0, fuente oficial revisada como dominio público para el uso declarado.
- Mantener atribución a Ziemski, Junczys-Dowmunt y Pouliquen (LREC 2016), reconocimiento de Naciones Unidas y disclaimer oficial.
- Las particiones oficiales de evaluación/dev no se mezclan con entrenamiento.
- Los splits propios se agrupan por ID de oración alineada antes de expandir direcciones, para evitar que traducciones de una misma unidad crucen train/dev/test.
- Corpus y checkpoints permanecen en artefactos privados de ejecución; no se sube texto fuente ni corpus privado al repositorio.
- La fuente cubre seis idiomas base (ar, zh, en, fr, ru, es), no las 30 lenguas objetivo ni las 97 variantes.
- La tarea supervisada es traducción; no crea etiquetas de comprensión, semántica, morfología, sintaxis ni razonamiento.

## Estado

En el momento de registrar este cambio, el workflow #47799617310 está ejecutando la adquisición y extracción del corpus oficial. La prueba, importación de 1.200 filas y entrenamiento están pendientes. No se atribuye aún un resultado de entrenamiento ni una mejora de calidad. Se registrarán los conteos reales, loss y métricas dev/test cuando el artefacto `TRAINING-RESULT.json` esté disponible.

## Próximos pasos

1. Verificar que la ejecución completa los tests y que el manifiesto registra 1.200 filas alineadas.
2. Comparar con la corrida base de 120 filas, usando exactamente el mismo modelo, semilla, hiperparámetros y particionado cuando sea posible.
3. Revisar por dirección las métricas teacher-forced y, si el motor lo permite, generación libre; no equiparar precisión de token con traducción correcta.
4. Mantener el test sellado y ampliar el tamaño de muestra solo tras comprobar límites de memoria, tiempo y calidad.
5. Continuar adquiriendo fuentes independientes para los 24 idiomas base restantes y evidencia por variante.


## Experimento posterior de capacidad (pendiente)

Después de registrar el resultado de una época, se inició una segunda corrida con la misma muestra determinista de 1.200 filas y el mismo split/semilla, pero 4 épocas, embedding 16 y vocabulario 512 (antes: 1 época, embedding 8 y vocabulario 256). Workflow: [#47801295659](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47801295659). En la última inspección, la adquisición e importación habían terminado y el entrenamiento estaba en curso. No se anticipa ni se declara mejora hasta leer el nuevo artefacto y comparar dev/test.
