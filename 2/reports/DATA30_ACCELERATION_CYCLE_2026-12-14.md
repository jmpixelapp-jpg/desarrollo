# DATA-30 — ciclo de aceleración y verificación

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Commit de código actual al redactar:** `98dace5c93f9b6177b81a84bd8e4312f82b0b3da`  
**Estado:** las suites de carpeta 2 e integración han pasado; la nueva ejecución con fuentes externas está en curso/cola y todavía no tiene recibo final.

## 1. Cambios implementados

1. La admisión MOT v1.11, cuando consigue pasar la validación de los nueve paquetes, ahora exige documentos en los nueve idiomas objetivo tanto en el conjunto del tokenizador como en la selección de entrenamiento BPE. También exige muestras reales por idioma en ambos optimizadores BPE-MLP y BPE-Transformer. No basta con que el registro o los archivos estén presentes.
2. El recibo de entrenamiento BPE incorpora documentos seleccionados por idioma y muestras efectivamente consumidas por cada modelo.
3. El recibo del modelo autoregresivo de caracteres añade el número de muestras MOT por idioma, separado de los contadores BPE. Es diagnóstico: no afirma consumo cuando la fuente es omitida y no relaja el criterio de admisión.
4. El clasificador de fallos MOT distingue errores de integridad, rutas inseguras, tipos de miembro, límite de longitud, formato/listado TAR, extracción, directorio article, licencia, idioma y contenido. Se ampliaron pruebas con mensajes reales del propio validador; no se rebajaron los controles de extracción ni se publica el error privado original.

## 2. Pruebas de CI verificadas

- Run [49230683045 — integración Área 2–3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49230683045): correcto. La suite de adquisición/políticas pasó **1.528/1.528**; la suite completa de carpeta 2 pasó **3.066/3.066**; la integración de contratos 2→3 pasó **19/19**.
- Run [49230683100 — contratos compartidos](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49230683100): correcto. Compilación y suites de las tres áreas, más pruebas de integración, completadas sin fallos.
- El test que había fallado en un intento anterior era una regresión del propio clasificador (se había omitido la categoría `site-language-gate-failed`). Se restauró esa clasificación y la siguiente ejecución completa pasó. La ejecución fallida permanece en el historial.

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

- [49229922154 — Tatoeba CC0 + Wikisource + IndicCorpV2](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49229922154): descarga y preparación terminaron correctamente; la fase de entrenamiento seguía en ejecución al redactar. No se cuenta como entrenamiento completo hasta que terminen la conciliación de fuentes, la evaluación held-out, la publicación del recibo y la limpieza de textos privados.
- [49231476413 — nueva ejecución externa](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231476413): en cola al redactar. Se activó por el cambio del recibo por idioma del LM de caracteres y usará la clasificación MOT ampliada y las nuevas compuertas BPE por idioma.
- MOT no se considera incorporado hasta que el auditor de archivo, los hashes, el control CC BY 4.0, la deduplicación, la separación train-only y los nueve idiomas pasen y los optimizadores informen muestras reales. Una ejecución histórica lo omitió por fallo de archivo/layout; este informe no lo cuenta como entrenado.
- Common Voice no se contabiliza: el flujo disponible aún depende de credenciales privadas y no se usó en estas ejecuciones.
- El corpus DATA-163 PD/CC0 de seis idiomas está autorizado solo para pruebas técnicas privadas, no para entrenamiento. Se mantiene excluido.

## 5. Estado y límites

- **Demostrado:** adquisición autorizada sin claves para Tatoeba CC0 y Wikisource; IndicCorpV2 en entrenamiento; consumo real de las tres fuentes por BPE; métricas reservadas y cobertura de evaluación 30/30 idiomas y 97/97 variantes; suites de CI aprobadas.
- **Pendiente:** resultado final de la ejecución externa actual, diagnóstico MOT específico en el último intento y evidencia de contribución equilibrada del corpus externo en los nueve idiomas dentro de los optimizadores BPE y del LM de caracteres.
- **No demostrado:** comprensión semántica/narrativa general, traducción, razonamiento, competencia humana, calidad gold o aptitud de producción. Los modelos siguen siendo experimentales; los textos fuente no se publican.

Los artefactos privados se limpian al finalizar los workflows; este informe conserva solo agregados y métricas.
