# DATA-259 — ampliación del entrenamiento paralelo de Naciones Unidas

**Fecha:** 2026-12-07  
**Área:** DATA-30, carpeta 2  
**PR:** [#481](https://github.com/jmpixelapp-jpg/desarrollo/pull/481)  
**Workflow de validación y entrenamiento:** [#47799617310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47799617310)

## Cambio

El importador `2/scripts/import-un-parallel-translation.mjs` pasa de una muestra fija de 120 a una muestra determinista por reservoir sampling de 1.200 filas alineadas, diez veces mayor. El límite se configura con `DATA30_UN_MAX_ALIGNED_SENTENCES`, validado entre 120 y 10.000. El manifiesto deja constancia del tamaño realmente seleccionado, y el split train/dev/test se asigna por ID de oración alineada antes de generar las 30 direcciones entre los seis idiomas oficiales.

El workflow `.github/workflows/data30-acquire-un-corpus.yml` admite `workflow_dispatch.sample_size` y utiliza 1.200 como valor predeterminado. El test de importación verifica el límite predeterminado y la acotación.

## Volumen esperado, no resultado medido

Con 1.200 filas y 30 direcciones se esperan aproximadamente 32.400 ejemplos train, 1.800 dev y 1.800 test bajo el reparto hash 90/5/5. El reparto y el número real de ejemplos se deben tomar del manifiesto generado por la ejecución; estas cifras son una proyección, no un resultado ya observado.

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
