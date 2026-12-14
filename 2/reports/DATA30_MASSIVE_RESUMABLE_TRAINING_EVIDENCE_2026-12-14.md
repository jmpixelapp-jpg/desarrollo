# DATA-30 — evidencia de entrenamiento MASSIVE con checkpoints por época

**Fecha:** 2026-12-14  
**Ámbito de cambio:** exclusivamente `2/`  
**Workflow:** [DATA-30 — public MASSIVE 1.1 auxiliary acquisition, run 49269766028](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49269766028)  
**Commit ejecutado:** `8cb625e6be3a9f241d0e8aebbff330d3e8e04ea7`  
**Artefacto agregado:** `data30-massive-1.1-aggregate-report`  
**SHA-256 del ZIP:** `4a5fd01e3b9924f11a412de63bc6df2481d5f0e5915c8d413119a94a5aa38479`  
**Estado del workflow:** `completed / success`.

## Adquisición y particiones

| Indicador | Resultado |
|---|---:|
| Registros públicos adquiridos y validados | 479.109 |
| Bytes de datos preparados durante el workflow | 355.886.332 |
| Licencia | CC BY 4.0 |
| Hash SHA-256 del archivo de origen | `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577` |
| Locales exactos | 29 |
| Idiomas base | 28 |
| Ejemplos train usados por cada cabeza | 333.906 |
| Ejemplos validation | 58.957 |
| Ejemplos test reservado | 86.246 |

Los 479.109 registros son volumen adquirido, no volumen optimizado. Las dos cabezas utilizaron 333.906 ejemplos del split train; validation y test permanecieron separados. MASSIVE no cubre todos los idiomas ni las 97 variantes DATA-30.

## Resultado de las dos cabezas

**Clasificación de intención**

| Métrica | Resultado |
|---|---:|
| Exactitud test | 43,4385 % |
| Macro-F1 test | 0,393017 |
| Entropía cruzada test | 2,187241 |
| Ejemplos test | 86.246 |

**Presencia de tipos de slot**

| Métrica | Resultado |
|---|---:|
| Tipos de slot observados en train | 55 |
| Ejemplos train con al menos un slot | 225.011 |
| Etiquetas positivas de slot en train | 318.246 |
| Macro-F1 test | 0,172835 |
| Micro-F1 test | 0,241455 |
| Micro-precision test | 0,178134 |
| Micro-recall test | 0,374624 |
| Exact-set accuracy test | 0,165874 |
| Ejemplos test | 86.246 |

La cabeza slot-presence predice qué categorías aparecen en una expresión; no extrae los límites de sus fragmentos de texto.

## Verificación de checkpoints

El recibo agregado de ambas cabezas incluye `trainingCheckpoint.enabled=true`, `resumedFromEpoch=0`, `completedEpochs=10` y una huella SHA-256 independiente. En esta ejecución nueva no se recuperó una época previa: se guardaron checkpoints al completar cada una de las diez épocas.

La prueba automatizada incorporada en `tests/train-massive-intent-neural-head.test.mjs` cubre la interrupción realista: ejecuta una época, reanuda hasta dos, hace un control continuo de dos épocas y compara los pesos de ambas cabezas, el historial de validación y las pérdidas. También comprueba que cambiar el contenido preparado invalida el checkpoint.

## Reducción de asignaciones temporales del entrenamiento

En los commits posteriores se reutilizan los buffers de características por fila y los cuatro buffers del pase hacia delante (`x`, `h`, `pre`, probabilidades) en ambas cabezas; la cabeza de intención reutiliza además `deltaH` y `deltaX`. Los objetos de salida del pase hacia delante también se reutilizan. Con 333.906 ejemplos por cabeza y diez épocas, el conteo calculado es de 40.068.720 arrays tipados/feature arrays y 6.678.120 objetos de salida evitados en ambos bucles de entrenamiento (12 arrays por ejemplo en intención y 5 en slots, más un objeto por cabeza/ejemplo). Son conteos de asignaciones evitadas a partir de ejemplos × épocas, no una medición de tiempo ni una afirmación de aceleración porcentual.

### Comparación observada de tiempo de pared (no controlada)

- Ejecución previa `49269766028`: fase de entrenamiento de intención/slots de 10:54:46Z a 10:58:13Z (**207 s**).
- Ejecución posterior `49271603118`, con buffers de características y gradiente reutilizados: 11:06:19Z a 11:10:16Z (**237 s**).
- En ambas ejecuciones, las métricas de test fueron exactamente iguales: intención exactitud 0,4343853627994342 y macro-F1 0,3930172331122692; presencia de slots macro-F1 0,17283549662002842 y micro-F1 0,2414554726388359.

Esta comparación procede de dos runners distintos y con distinta carga concurrente, por lo que no demuestra que los buffers hayan ralentizado ni acelerado el entrenamiento. **No se ha demostrado una mejora de tiempo de pared.** El nuevo reuse de los buffers internos de `forward` se incorporó después de esas ejecuciones y requiere un nuevo recibo de CI; no se atribuye a los tiempos medidos arriba.

## Privacidad, derechos y límites

- Fuente: Amazon MASSIVE 1.1, CC BY 4.0; la atribución se conserva en el artefacto del modelo.
- `testSetUsedForOptimization=false`.
- `rawUtterancesStoredInModel=false`.
- `workerIdentifiersUsed=false`.
- El workflow publicó solo modelo y recibos agregados; eliminó el staging privado al finalizar.
- Estas cabezas son auxiliares de clasificación de intención y presencia de slots. No prueban comprensión narrativa, traducción, razonamiento, generación general ni calidad lingüística humana.
- Los resultados cubren 28 idiomas base y 29 locales, no 30 idiomas y 97 variantes.
- El entrenamiento y las métricas de este informe corresponden al commit ejecutado arriba. Los últimos commits de la rama añaden validación adicional de arquitectura al fingerprint; deben seguir pasando los workflows del PR antes de integración en `main`.

No se atribuye una mejora causal del rendimiento al checkpointing: su función es recuperación y reutilización del trabajo, no cambiar el objetivo ni la optimización del modelo.
