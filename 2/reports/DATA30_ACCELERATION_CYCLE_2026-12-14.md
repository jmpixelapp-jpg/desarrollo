# DATA-30 — ciclo de aceleración y verificación

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Commit de código de la ampliación Wikisource:** `250404b6f34de59daee40cf775d518aadaa11104`  
**Último commit del informe/CI:** `4a4fbad15fbb2b6696246f3df1a2de99051fbb1f`  
**Estado:** las suites de carpeta 2 e integración han pasado; la nueva ejecución con fuentes externas está en curso/cola y todavía no tiene recibo final.

## 1. Cambios implementados

1. La admisión MOT v1.11, cuando consigue pasar la validación de los nueve paquetes, ahora exige documentos en los nueve idiomas objetivo tanto en el conjunto del tokenizador como en la selección de entrenamiento BPE. También exige muestras reales por idioma en ambos optimizadores BPE-MLP y BPE-Transformer. No basta con que el registro o los archivos estén presentes.
2. El recibo de entrenamiento BPE incorpora documentos seleccionados por idioma y muestras efectivamente consumidas por cada modelo.
3. El recibo del modelo autoregresivo de caracteres añade el número de muestras MOT por idioma, separado de los contadores BPE. Es diagnóstico: no afirma consumo cuando la fuente es omitida y no relaja el criterio de admisión.
4. El clasificador de fallos MOT distingue errores de integridad, rutas inseguras, tipos de miembro, límite de longitud, formato/listado TAR, extracción, directorio article, licencia, idioma y contenido. Se ampliaron pruebas con mensajes reales del propio validador; no se rebajaron los controles de extracción ni se publica el error privado original.
5. La colección externa de Wikisource se amplió de 35 a 45 páginas con diez capítulos de বড়দিদি (1922) en bengalí. Se resolvieron pageId/revisionId exactos; la obra se revisó como dominio público en Brasil por fallecimiento del autor en 1938 (plazo expirado el 31-12-2008). La API de MediaWiki devuelve CC BY-SA 4.0 como licencia predeterminada del sitio para estas páginas, sin declaración de licencia específica por página. El manifiesto conserva explícitamente esa distinción, mantiene atribución/share-alike y el workflow volverá a comprobar los pins/licencia antes de descargar. Estado del manifiesto: 45 páginas, 30 idiomas, 34 obras, 44 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0; datasetVersion `2026-12-14-multilingual-wikisource-45-pages-30-languages-34-works`.
6. La resolución metadata-only [49232886533](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49232886533) resolvió los 14 candidatos iniciales, con 0 discrepancias de licencia y sin descargar texto ni autorizar entrenamiento. Tras promover los diez capítulos bengalíes, [49233432962](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233432962) volvió a validar la cola restante de cuatro candidatos (árabe, español, tamil y hebreo), también sin descargar texto ni autorizar entrenamiento.

## 2. Pruebas de CI verificadas

- Run [49230683045 — integración Área 2–3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49230683045): correcto. La suite de adquisición/políticas pasó **1.528/1.528**; la suite completa de carpeta 2 pasó **3.066/3.066**; la integración de contratos 2→3 pasó **19/19**.
- Run [49230683100 — contratos compartidos](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49230683100): correcto. Compilación y suites de las tres áreas, más pruebas de integración, completadas sin fallos.
- Runs [49231835743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231835743) y [49231921707](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921707): ambos correctos tras ampliar los diagnósticos TAR. Cada uno pasó 1.528/1.528 pruebas de adquisición/políticas, 3.066/3.066 de la suite de carpeta 2 y 19/19 de integración 2→3.
- Run [49233755886](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233755886), sobre el commit de informe actual: aprobó la nueva versión del manifiesto de 45 páginas y todas las suites; adquisición/políticas **1.529/1.529**, suite de carpeta 2 **3.066/3.066**, integración **19/19**. También compiló Área 2 y ejecutó las pruebas de Área 3 sin fallos.
- Run [49233438343](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233438343), sobre el commit del manifiesto `250404b`: compilación y contratos compartidos completados correctamente.
- Run [49233411303](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233411303) falló en un commit intermedio que tomó el manifiesto de 45 páginas mientras todavía estaban en cola las actualizaciones de pruebas: tres aserciones esperaban 35 páginas y capítulos bengalíes aún pendientes. Se actualizaron las expectativas en los tests de carpeta 2; la ejecución posterior `49233755886` pasó sin fallos. Se conserva el antecedente y no se cuenta como CI verde.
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
La ejecución de smoke más reciente [49231921544](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921544) también terminó correctamente sobre DATA-77-only. El LM de caracteres consumió **81.441 muestras** (4.096 de IndicCorpV2 y el resto del corpus original); su held-out de 5.000 muestras fue: CE 3,4687; perplexity 32,0957; siguiente carácter 19,82 %; **3,0085 bits/byte**. BPE-MLP consumió 48.000 muestras (3.200 de IndicCorpV2) y obtuvo 3,4875 bits/byte sobre 3.840 held-out; BPE-Transformer consumió las mismas 48.000 (3.200 de IndicCorpV2) y obtuvo 3,1704 bits/byte sobre 3.840 held-out. La pérdida del LM de caracteres bajó de 3,9365 a 3,2842 entre sus dos épocas. Se comprobaron 30 generaciones (una por idioma base). La ejecución marca `productionEligible: false`. MOT no fue solicitado y Tatoeba/Wikisource no forman parte de este run; es una nueva línea de control, no evidencia de consumo de los diez capítulos bengalíes ni comparación causal con otros mixes.

## 4. Adquisición y entrenamiento que aún no deben contabilizarse

- [49229922154 — Tatoeba CC0 + Wikisource + IndicCorpV2](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49229922154), sobre el commit `3e8da33`: descarga/preparación de las dos primeras fuentes terminaron correctamente; el entrenamiento seguía ejecutándose al último sondeo. No cuenta como nuevo modelo completado hasta terminar conciliación, held-out, artefactos y limpieza.
- [49231921522 — reintento externo antiguo](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921522), sobre el commit `32647e8`: quedó cancelado al ser reemplazado por ejecuciones más recientes; no se cuenta.
- [49231921544 — smoke DATA-77](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921544), sobre `32647e8`: seguía ejecutando entrenamiento de ambos candidatos al último sondeo; no hay recibo final nuevo.
- [49231921707 — integración Área 2–3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49231921707): terminó correctamente antes de la ampliación de Wikisource.
- [49229922154 — Tatoeba CC0 + Wikisource + IndicCorpV2](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49229922154), sobre el commit `3e8da33`: seguía ejecutándose en la etapa autoregresiva al último sondeo, sin logs finales; no se cuenta como nuevo modelo completado ni como uso de los diez capítulos nuevos (usa el manifiesto anterior de 35 páginas).
- [49233427859 — entrenamiento DATA-30 con Tatoeba + Wikisource](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233427859): en cola detrás del entrenamiento anterior. Hereda el manifiesto de 45 páginas; no se contabiliza adquisición ni entrenamiento hasta que la ejecución publique recibo.
- Los workflows de validación de la última ampliación están en cola: [49233438422](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233438422) (Área 2–3) y [49233438343](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233438343) (contratos compartidos).
- MOT no se considera incorporado hasta que el auditor de archivo, los hashes, el control CC BY 4.0, la deduplicación, la separación train-only y los nueve idiomas pasen y los optimizadores informen muestras reales. Los recibos ahora distinguen documentos admitidos, documentos de tokenizador/BPE, muestras de BPE-MLP/Transformer y muestras del LM de caracteres por idioma y tag exacto. Una ejecución histórica lo omitió por fallo de archivo/layout; este informe no lo cuenta como entrenado.
- PleIAs sigue bloqueado y excluido del entrenamiento: el shard auditado de 388.062.153 bytes tiene un único row group de 46.374 filas; el endpoint de filas informó una lectura requerida de 808.219.040 bytes frente a un límite de 300.000.000. El informe de metadatos [47458650614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458650614) no leyó la columna de texto ni creó documentos. En la muestra acotada no se encontraron filas PD/CC0 de Open Culture suficientes para habilitar ese shard. No se fuerza su descarga o extracción.
- La versión Wikisource de 45 páginas está admitida en el manifiesto, pero sus diez capítulos bengalíes adicionales aún no están descargados, preparados ni usados por un optimizador. El run `49233427859` debe demostrar adquisición y consumo real. El candidato tamil sigue pendiente y no forma parte de las 45 páginas.
- Common Voice no se contabiliza: el flujo disponible aún depende de credenciales privadas y no se usó en estas ejecuciones.
- El corpus DATA-163 PD/CC0 de seis idiomas está autorizado solo para pruebas técnicas privadas, no para entrenamiento. Se mantiene excluido.

## 5. Estado y límites

- **Demostrado:** adquisición autorizada sin claves para Tatoeba CC0 y Wikisource; IndicCorpV2 en entrenamiento; consumo real de las tres fuentes por BPE; métricas reservadas y cobertura de evaluación 30/30 idiomas y 97/97 variantes; suites de CI aprobadas.
- **Pendiente:** resultado final del entrenamiento externo con 45 páginas; descarga, preparación y consumo real de los diez capítulos bengalíes nuevos; diagnóstico MOT en el nuevo intento; y evidencia de contribución equilibrada del corpus externo en los nueve idiomas dentro de los optimizadores BPE y del LM de caracteres.
- **No demostrado:** comprensión semántica/narrativa general, traducción, razonamiento, competencia humana, calidad gold o aptitud de producción. Los modelos siguen siendo experimentales; los textos fuente no se publican.

Los artefactos privados se limpian al finalizar los workflows; este informe conserva solo agregados y métricas.


## 6. Experimento de muestreo externo v1.4 (commit `c35d5c1eadb577d18aed0f9a77e284676c9e80a5`)

Se añadió en `2/scripts/neural-character-language-model.mjs` la estrategia experimental `round-robin-by-base-language-family-weighted-1-to-9-v7`. Mantiene el límite de 96.000 muestras globales y 3.200 por idioma del candidato v1.1, pero cambia únicamente la cadencia entre familias: una muestra `licensed-external` por nueve `project-original` cuando ambas tienen disponibilidad suficiente. Usa cursores independientes por familia y rellena el presupuesto con muestras originales si se agota la fuente externa. El candidato del entrenador se llama `family-balanced-external-weighted-dose-v1.4`; no está promovido ni se considera ganador.

La suite de carpeta 2 del run [49234232095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234232095), que ya incluía ese commit, pasó **3.066/3.066** pruebas. Los dos nuevos casos v7 quedaron aprobados como pruebas 817 y 818: reparto 10/90 con disponibilidad suficiente y relleno 2/98 cuando solo quedan dos muestras externas. El mismo run completó build de las carpetas 2 y 3 e integración 2→3 (**19/19**). Esto valida el muestreador y sus invariantes, no una mejora de perplexity/bits-per-byte.

## 7. Estado de la ejecución externa posterior

El manifiesto actualmente integrado en `main` es `2026-12-14-multilingual-wikisource-46-pages-30-languages-35-works`: **46 páginas en 30 idiomas**; sus capas de transcripción registran 45 licencias CC BY-SA 4.0 y una CC BY-SA 3.0. La ampliación de fuentes no se cuenta como entrenamiento hasta que la preparación y los informes del optimizador acrediten muestras consumidas.

- [49234232157 — smoke autoregresivo](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234232157) usa DATA-77 sin el paquete externo nuevo. Su entrenamiento de control no prueba el resultado del candidato v1.4 ni el uso de los capítulos bengalíes.
- [49233427859 — entrenamiento externo DATA-30](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233427859) había descargado/preparado Tatoeba CC0, pero seguía en el paso de adquisición Wikisource en la última inspección. No hay recibo final de entrenamiento atribuible a ese run.
- [49234708249 — reintento externo en el manifiesto más reciente](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708249) quedó en cola al último sondeo; incluye en su commit la estrategia v1.4 y el manifiesto de 46 páginas. Todavía no se cuentan sus datos ni sus métricas.
- [49234232055 — workflow heredado de adquisición/entrenamiento](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234232055) falló antes de entrenar. Fijaba Tatoeba en la versión `2026-12-08` y exigía un archivo de 41.873.598 bytes con SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`; el export oficial observado tenía 41.873.449 bytes y SHA-256 `85a64e75fca7faf28a28d45d8846c029650d3b5d6950b27808626d3aa832e1ba`. Después, el mismo workflow invocó la adquisición de Wikisource con versión y límite fijos de 35 páginas, incompatibles con el manifiesto vigente de 46. El workflow terminó con fallo y omitió todos los pasos de entrenamiento; su paso de limpieza sí se ejecutó. No se contabiliza como adquisición ni entrenamiento satisfactorios.


El run [49234708231](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708231), ya sobre el manifiesto de **46 páginas**, volvió a pasar adquisición/políticas **1.532/1.532**, suite de carpeta 2 **3.066/3.066** e integración **19/19**; confirmó también los dos casos unitarios v7. Es validación de manifiesto/código, no recibo de entrenamiento externo.

**Conclusión provisional:** v1.4 está implementado y sus pruebas pasan. No existe aún evidencia posterior que permita afirmar que se entrenó con el paquete externo de 46 páginas ni que haya mejorado la evaluación independiente de 30 idiomas/97 variantes. Los resultados anteriores descritos en las secciones 3 y 4 siguen siendo la última evidencia final comparable disponible.
