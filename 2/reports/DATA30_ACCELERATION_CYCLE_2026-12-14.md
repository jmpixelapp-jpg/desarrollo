# DATA-30 — ciclo de aceleración y verificación

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Commit actual al actualizar este informe:** `32647e8f9c3ad90e68e545b1937b1019f2d90118`  
**Estado:** las suites de carpeta 2 e integración han pasado; la nueva ejecución con fuentes externas está en curso/cola y todavía no tiene recibo final.

## 1. Cambios implementados

1. La admisión MOT v1.11, cuando consigue pasar la validación de los nueve paquetes, ahora exige documentos en los nueve idiomas objetivo tanto en el conjunto del tokenizador como en la selección de entrenamiento BPE. También exige muestras reales por idioma en ambos optimizadores BPE-MLP y BPE-Transformer. No basta con que el registro o los archivos estén presentes.
2. El recibo de entrenamiento BPE incorpora documentos seleccionados por idioma y muestras efectivamente consumidas por cada modelo.
3. El recibo del modelo autoregresivo de caracteres añade el número de muestras MOT por idioma, separado de los contadores BPE. Es diagnóstico: no afirma consumo cuando la fuente es omitida y no relaja el criterio de admisión.
4. El clasificador de fallos MOT distingue errores de integridad, rutas inseguras, tipos de miembro, límite de longitud, formato/listado TAR, extracción, directorio article, licencia, idioma y contenido. Se ampliaron pruebas con mensajes reales del propio validador; no se rebajaron los controles de extracción ni se publica el error privado original.

## 2. Pruebas de CI verificadas

- Run [49230683045 — integración Área 2–3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49230683045): correcto. La suite de adquisición/políticas pasó **1.528/1.528**; la suite completa de carpeta 2 pasó **3.066/3.066**; la integración de contratos 2→3 pasó **19/19**.
- Run [49230683100 — contratos compartidos](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49230683100): correcto. Compilación y suites de las tres áreas, más pruebas de integración, completadas sin fallos.
- Runs [49231835743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231835743) y [49231921707](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921707): ambos correctos tras ampliar los diagnósticos TAR. Cada uno pasó 1.528/1.528 pruebas de adquisición/políticas, 3.066/3.066 de la suite de carpeta 2 y 19/19 de integración 2→3.
- Una ejecución intermedia [49231476429](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231476429) falló antes de iniciar el entrenamiento por una expresión regular mal escapada en el clasificador TAR (`Invalid regular expression flags`). Se corrigió con la clase `[/]`; las dos ejecuciones posteriores anteriores pasaron las suites completas. El fallo permanece documentado y no se presenta como aprobado.

## 3. Evidencia de entrenamiento real disponible

La ejecución externa anterior [49113325515](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49113325515) terminó correctamente:

| Procedencia externa | Documentos admitidos | Muestras del LM de caracteres |
|---|---:|---:|
| Tatoeba CC0 | 86.970 | 497 |
| Wikisource | 35 páginas (280 ejemplos) | 827 |
| IndicCorpV2 CC0 | 13.607 | 106 |
| **Total** | **100.612 documentos** | **1.430 muestras** |

El total del corpus de entrenamiento (incluido el material original) fue de 102.134 documentos. Los recuentos de documentos no equivalen a muestras del optimizador.

Los dos modelos BPE del mismo run consumieron **48.000 muestras cada uno**, con distribución emparejada. **14.977 muestras por modelo (31,20 %) fueron externas**: Tatoeba 10.529, Wikisource 2.240 e IndicCorpV2 2.208. La selección BPE conservó equilibrio por los 30 idiomas y la evaluación reservada cubrió los 30 idiomas y 97 variantes. Este resultado demuestra ingestión y consumo, pero no atribuye por sí solo una mejora causal al corpus añadido.

La diferencia entre arquitecturas BPE en esa evaluación fue:
- BPE-MLP: 3,5892 bits/byte; 6,77 % de acierto del siguiente token.
- BPE-Transformer: 3,2220 bits/byte; 8,05 % de acierto del siguiente token.

En ese mismo run, el LM de caracteres consumió solo 1.430 muestras externas de 48.000 (2,98 %), mientras BPE aprovechó un 31,20 %. Por tanto, la incorporación externa está demostrada con mayor fuerza en BPE que en el modelo de caracteres; los cambios de esta tanda añaden desglose y compuertas para mejorar la trazabilidad.

Como control separado, [49229922133](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49229922133) terminó con éxito entrenando DATA-77 sin Tatoeba ni Wikisource nuevos (IndicCorpV2 sí estaba habilitado). Los dos candidatos BPE usaron 48.000 muestras y 1.600 por idioma base; el Transformer obtuvo 3,1704 bits/byte y el MLP 3,4875. Esta ejecución no es una comparación antes/después controlada con el run 49113325515: la mezcla de entrenamiento difiere, así que no se declara mejora causada por añadir o quitar fuentes.

## 4. Adquisición y entrenamiento que aún no deben contabilizarse

- [49229922154 — Tatoeba CC0 + Wikisource + IndicCorpV2](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49229922154), sobre el commit `3e8da33`: descarga/preparación de las dos primeras fuentes terminaron correctamente; el entrenamiento seguía ejecutándose al último sondeo. No cuenta como nuevo modelo completado hasta terminar conciliación, held-out, artefactos y limpieza.
- [49231921522 — reintento externo actualizado](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921522), sobre el commit `32647e8`: quedó en cola detrás del entrenamiento externo anterior. Usa el clasificador MOT ya corregido y el recibo de muestras MOT por idioma y locale del LM de caracteres.
- [49231921544 — smoke DATA-77](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921544), también sobre `32647e8`: estaba ejecutando entrenamiento de ambos candidatos al último sondeo. El smoke intermedio `49231476429` que falló era el problema de sintaxis descrito arriba, no una degradación de las métricas del modelo.
- [49231921707 — integración Área 2–3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921707): terminado correctamente en el commit actual.
- MOT no se considera incorporado hasta que el auditor de archivo, los hashes, el control CC BY 4.0, la deduplicación, la separación train-only y los nueve idiomas pasen y los optimizadores informen muestras reales. Los recibos ahora distinguen documentos admitidos, documentos de tokenizador/BPE, muestras de BPE-MLP/Transformer y muestras del LM de caracteres por idioma y tag exacto. Una ejecución histórica lo omitió por fallo de archivo/layout; este informe no lo cuenta como entrenado.
- PleIAs sigue bloqueado y excluido del entrenamiento: el shard auditado de 388.062.153 bytes tiene un único row group de 46.374 filas; el endpoint de filas informó una lectura requerida de 808.219.040 bytes frente a un límite de 300.000.000. El informe de metadatos [47458650614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458650614) no leyó la columna de texto ni creó documentos. En la muestra acotada no se encontraron filas PD/CC0 de Open Culture suficientes para habilitar ese shard. No se fuerza su descarga o extracción.
- Common Voice no se contabiliza: el flujo disponible aún depende de credenciales privadas y no se usó en estas ejecuciones.
- El corpus DATA-163 PD/CC0 de seis idiomas está autorizado solo para pruebas técnicas privadas, no para entrenamiento. Se mantiene excluido.

## 5. Estado y límites

- **Demostrado:** adquisición autorizada sin claves para Tatoeba CC0 y Wikisource; IndicCorpV2 en entrenamiento; consumo real de las tres fuentes por BPE; métricas reservadas y cobertura de evaluación 30/30 idiomas y 97/97 variantes; suites de CI aprobadas.
- **Pendiente:** resultado final de la ejecución externa actual, diagnóstico MOT específico en el último intento y evidencia de contribución equilibrada del corpus externo en los nueve idiomas dentro de los optimizadores BPE y del LM de caracteres.
- **No demostrado:** comprensión semántica/narrativa general, traducción, razonamiento, competencia humana, calidad gold o aptitud de producción. Los modelos siguen siendo experimentales; los textos fuente no se publican.

Los artefactos privados se limpian al finalizar los workflows; este informe conserva solo agregados y métricas.
