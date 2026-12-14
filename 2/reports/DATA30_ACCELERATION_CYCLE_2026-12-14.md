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


## 8. Actualización de cierre parcial — 2026-12-14 (manifiesto de 46 páginas y entrenamiento externo completado)

Esta sección **sustituye el estado anterior de 45 páginas** y las referencias anteriores a la ejecución 49229922154 como todavía pendiente. Conserva como históricos los estados de las secciones 1–7.

### 8.1 Manifiesto Wikisource vigente

El manifiesto actual en `main` es `2026-12-14-multilingual-wikisource-46-pages-30-languages-35-works`:
- **46 páginas**, **30 idiomas base**, **35 obras**.
- **45 transcripciones CC BY-SA 4.0** y **1 CC BY-SA 3.0**.
- Incluye diez capítulos bengalíes de বড়দিদি y una página tamil de புதிய ஆத்திச்சூடி.
- La página tamil se fijó en `pageId 868 / revisionId 1965`. La biografía de Publications Division, Government of India, registra la muerte de Subramania Bharati en 1921; la revisión IA aplica el plazo brasileño del artículo 41 y registra dominio público de la obra subyacente desde el 1-1-1992. La página REST devuelve CC BY-SA 4.0 como licencia predeterminada de sitio, sin override Dublin Core por página. Se conserva esa distinción, se exige atribución/share-alike y se excluye cualquier adición editorial póstuma no revisada.
- La revisión de derechos es asistida por IA y no representa certificación humana ni dictamen legal. Los once textos promovidos **todavía no se contabilizan como descargados, preparados ni entrenados**.
- Run [49233432962](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233432962) resolvió los cuatro candidatos restantes mediante metadata-only con cero discrepancias de licencia. Tras promover tamil, quedan tres candidatos en la cola: árabe, español y hebreo. El run posterior [49234708255](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708255) también aprobó la validación metadata-only de la cola vigente; estas ejecuciones no descargan texto ni autorizan por sí solas entrenamiento.

### 8.2 Entrenamiento externo real completado

Run [49229922154](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49229922154) terminó correctamente todos los pasos: adquisición, preparación, feed neuronal, comprobación de consumo, evaluación held-out, publicación agregada y limpieza de artefactos privados. Usa el manifiesto anterior de Wikisource (**35 páginas**), por lo que no incluye los diez capítulos bengalíes ni la nueva página tamil.

| Fuente | Documentos admitidos | Muestras del LM de caracteres |
|---|---:|---:|
| Tatoeba CC0 | 86.970 | 497 |
| Wikisource | 35 páginas | 827 |
| IndicCorpV2 CC0 | 13.607 | 106 |
| **Total externo** | **100.612** | **1.430** |

El corpus completo del run reunió 102.134 documentos, incluidos los escritos originales de DATA-30. El conteo de documentos no equivale a muestras del optimizador.

**Consumo efectivo de los modelos BPE:** cada modelo recibió 48.000 muestras y la misma distribución. Por modelo, Tatoeba aportó 10.529, Wikisource 2.240 e IndicCorpV2 2.208; total externo **14.977/48.000 (31,20 %)**. El MLP obtuvo **3,5892 bits/byte** en 3.840 ejemplos reservados; el Transformer **3,2220 bits/byte** en los mismos 3.840. La ventaja de BPB del Transformer frente al MLP es aproximadamente 10,2 % en esta ejecución; no atribuye por sí sola una mejora causal a la nueva adquisición.

**Modelo autoregresivo de caracteres:** 48.000 muestras de entrenamiento, con 497 Tatoeba + 827 Wikisource + 106 IndicCorpV2 = **1.430/48.000 (2,98 %)** de origen externo. En 5.000 muestras held-out: CE 3,6702; perplexity 39,2593; siguiente carácter 20,00 %; **3,1832 bits/byte**. La evaluación agregada registró 30 grupos de idioma base y 97 grupos de variante. El modelo generó 30 comprobaciones (una por idioma base), y el recibo mantiene `productionEligible: false`.

**Bloqueo MOT en ese run:** la fuente opcional se omitió con `unsafe-archive-or-layout`; no se contabiliza MOT como adquirido ni entrenado. Las mejoras posteriores del clasificador y los gates por idioma se validarán en las nuevas ejecuciones.

### 8.3 Nueva adquisición con manifiesto ampliado

- Run [49233427859](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49233427859) usa el manifiesto de **45 páginas** (incluye los diez capítulos bengalíes, no la nueva página tamil). Tatoeba CC0 ya se descargó y preparó; al último sondeo, la etapa `Acquire pinned public Wikisource texts without API keys` seguía activa. Todavía no hay recibo final que pruebe adquisición de todos los textos, muestras consumidas o resultados held-out.
- Run [49234708249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708249) está en cola con el manifiesto de **46 páginas**, que añade la página tamil. Sus datos y métricas aún no se contabilizan.
- Run [49235011233](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49235011233) completó integración Área 2–3 sobre la rama que contiene el manifiesto de 46 páginas: adquisición/políticas **1.532/1.532**, suite completa de `2/` **3.066/3.066** e integración **19/19**, con compilación de Área 2 y pruebas de Área 3 correctas.
- La integración de contratos de las tres áreas [49235011196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49235011196) seguía ejecutándose en el área 1 al último sondeo; no se presenta como finalizada.



## 9. Compatibilidad del adaptador Wikisource y CI — 2026-12-14

Se corrigió dentro de `2/` la incompatibilidad con el parámetro de versión heredado del workflow:

- `2/scripts/build-wikisource-neural-training-package.mjs` ya no confunde el alias histórico de 35 páginas con la versión real de los registros preparados. La versión efectiva se deriva de los registros; todos deben compartir exactamente una versión válida y la procedencia del paquete conserva esa versión real.
- El alias aceptado es únicamente `2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works`. Cualquier otro desacuerdo de versión o mezcla de versiones se rechaza.
- Cuando no existe el path heredado, el adaptador busca la adquisición preparada únicamente en `2/.private-training-corpus/wikimedia-wikisource/`. Solo resuelve la ruta si encuentra exactamente una carpeta con `prepared-training.jsonl` y verifica que el nombre de esa carpeta coincida con la versión de los registros. Si hay cero o varias adquisiciones, falla cerrado.
- No se duplican los textos privados, no se alteran sus licencias y no se cambia la versión declarada para que coincida artificialmente con la etiqueta antigua.

Commit de código: [c33bedf](https://github.com/jmpixelapp-jpg/desarrollo/commit/c33bedf72755c1712574f6f33d75bfe618cf47fb).

Validación de GitHub Actions [49236306618](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49236306618): build de carpeta 2 y carpeta 3 aprobado; suite de adquisición/políticas **1.536/1.536**; suite de carpeta 2 **3.066/3.066**; integración 2→3 **19/19**. Los cuatro nuevos tests del adaptador pasaron (pruebas 145–148).

La ejecución DATA-30 nueva [49236306850](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49236306850) quedó en cola al último sondeo detrás de la adquisición anterior [49234708249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708249), que aún estaba descargando/paginando Wikisource. Por tanto, esta corrección está implementada y validada por tests, pero todavía no se atribuye a ella adquisición ni entrenamiento completados. Se comprobará el recibo posterior por `datasetVersion`, documentos admitidos, muestras del optimizador por fuente, evaluación held-out y limpieza privada.

**Estado verificable:** hay ya una ejecución externa terminada que prueba consumo real de Tatoeba, Wikisource e IndicCorpV2 por BPE; la porción externa del LM de caracteres continúa baja (2,98 %). El manifiesto ampliado a 46 páginas está aprobado por metadata y pruebas, pero los once textos nuevos siguen pendientes de adquisición y consumo neuronal. No se declara mejora causal de calidad por la expansión hasta comparar el siguiente modelo con la misma partición held-out y el mismo protocolo.


## 10. Metadata Wikisource adicional — hebreo promovido, árabe retenido

Esta sección actualiza el estado anterior de 46 páginas. La metadata-only run [49234708255](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708255) y el artefacto `16727330155` resolvieron tres candidatos (árabe, español y hebreo), con cero discrepancias de licencia. No descargaron texto ni autorizaron entrenamiento.

El manifiesto pasa a `2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works`: **47 páginas, 30 idiomas y 36 obras**, con 46 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0. Se promovió para adquisición controlada la obra hebrea `אל הציפור (ביאליק)`, con `pageId 3736 / revisionId 2708764`. La ficha exacta de Project Ben-Yehuda la marca como dominio público y ofrece el poema completo; su política permite cualquier reutilización de las obras marcadas PD. La NLI registra a Bialik (1873–1934); bajo el art. 41 de la ley brasileña 9.610/1998, la obra subyacente es de dominio público desde el 1-1-2005. La licencia de la transcripción de Wikisource es CC BY-SA 4.0 como predeterminada de sitio, sin override de página. Se conservan atribución/share-alike. La página está marcada como no revisada y se identifica como texto copiado de Project Ben-Yehuda; la adquisición posterior debe validar su contenido y umbral mínimo, excluir material editorial independiente y generar el hash.

El candidato árabe `البخلاء` (`pageId 2986 / revisionId 506357`) permanece retenido por posible aparato editorial moderno. Don Quijote (`pageId 195387 / revisionId 1580257`) se conserva en `excludedCandidates` por duplicar un texto ya presente. La cola activa queda con una sola candidatura árabe.

La página hebrea recién promovida todavía no se contabiliza como descargada, preparada ni entrenada. La revisión de derechos fue asistida por IA y no es certificación humana independiente ni dictamen jurídico.


## 11. Sustitución del registro tamil demasiado corto — 2026-12-14

La ejecución [49234708249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708249) consiguió descargar y preparar el snapshot fresco de Tatoeba CC0 del 12-12 (**86.970 documentos, 20 idiomas**), pero no llegó al entrenamiento porque Wikisource respondió repetidamente HTTP 429 y, al continuar la preparación, la página 46 del manifiesto (புதிய ஆத்திச்சூடி, pageId 868 / revisionId 1965) no alcanzó el umbral de 120 puntos de código útiles. Esa página queda registrada en `qualityHolds` como bloqueo de calidad, no como rechazo de licencia.

Se sustituyó ese único slot tamil por el poema `பட்டினி உபதேசம்` de Subramania Bharati:
- Página exacta: pageId **538361**, revisionId **1641350**, idioma `ta`; la vista pública de información indica longitud **462 puntos de código** y última revisión 30-07-2024. La página atribuye el poema a Bharati y muestra el texto del poema. [Página exacta de Wikisource](https://ta.wikisource.org/wiki/மகாகவி_பாரதியார்/பட்டினி_உபதேசம்), [información del pin](https://ta.wikisource.org/w/index.php?action=info&title=மகாகவி_பாரதியார்/பட்டினி_உபதேசம்), [historial](https://ta.wikisource.org/w/index.php?action=history&title=மகாகவி_பாரதியார்/பட்டினி_உபதேசம்).
- El Press Information Bureau del Gobierno de India documenta a Bharati como nacido el 11-12-1882 y fallecido el 11-09-1921. Según el art. 41 de la Ley brasileña 9.610/1998, el plazo patrimonial expiró el 31-12-1991 y la obra subyacente entró en dominio público brasileño el 01-01-1992. [Biografía oficial](https://www.pib.gov.in/newsite/printrelease.aspx?lang=2&reg=3&relid=148927), [ley brasileña](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).
- La transcripción Wikisource conserva por separado su licencia de sitio CC BY-SA 4.0, con atribución y compartir-igual. Solo se admite el poema atribuido a Bharati; se excluyen introducciones, notas o material editorial independiente de la antología. La revisión es asistida por IA, no certificación humana ni jurídica.

Se conservan **47 páginas, 30 idiomas y 36 obras**; el recuento de licencias sigue en 46 CC BY-SA 4.0 y una CC BY-SA 3.0. El nuevo texto aún no se cuenta como adquirido ni entrenado: el workflow tendrá que validar el pin/licencia actuales, UTF-8, contenido mínimo, ausencia de duplicados/solapamiento con held-out y consumo del optimizador. Tampoco se declara resuelto el 429; la instrumentación de progreso añadida en [3abcd206](https://github.com/jmpixelapp-jpg/desarrollo/commit/3abcd20655a35e2d1cce9e094c4bfe01ea13f355) mostrará el idioma y la etapa sin exponer título, URL o texto fuente en el siguiente intento.


## 12. Adquisición reanudable y recuperación por página — 2026-12-14

Se implementó en `2/scripts/run-wikisource-pinned-public-seed.mjs` un checkpoint privado por cada revisión HTML exacta de Wikisource. La metadata de cada página se vuelve a consultar y validar en cada intento; solo se reutiliza el HTML cuando coinciden versión, idioma, pageId, revisionId, licencia, longitud y SHA-256. Un checkpoint parcial o manipulado provoca una descarga nueva. El HTML y su recibo se guardan con permisos privados y escritura temporal/renombrado; el staging sigue excluido del repositorio.

Se añadieron pruebas para:
- reanudar después de una interrupción transitoria sin volver a bajar una revisión verificada;
- detectar una alteración del HTML frente al SHA-256 del recibo y descargarlo de nuevo;
- conservar la salida agregada sin texto fuente.

**Causa raíz confirmada del run 49238890439:** el workflow heredado intentó reconstruir Tatoeba `2026-12-08` con un archivo que no coincidía con el pin histórico (41.873.598 bytes esperados frente a 41.873.449 observados, SHA-256 distinto) y limitó Wikisource a 35 páginas frente a las 47 del manifiesto actual. No se relajó el pin, no se reclasificó una descarga fresca como histórica y no se redujeron las páginas del manifiesto.

El informe detallado queda en `2/reports/DATA30_RESUMABLE_WIKISOURCE_ACQUISITION_2026-12-14.md`.

**Estado de esta tanda:** código y pruebas añadidos en la rama `data30-urgent-wikisource-resume-2026-12-14`; falta la ejecución CI de esta revisión. Este cambio solo hace recuperable la adquisición: no añade por sí mismo documentos al corpus, no acredita consumo por el optimizador ni mejora de métricas. Se contabilizarán nuevas páginas y entrenamiento únicamente con recibos de preparación, muestras por fuente/idioma y evaluación held-out verificables.


## 13. Límites operativos confirmados de la reanudación — 2026-12-14

El checkpoint SHA-256 está validado por pruebas para reanudar una segunda invocación **en el mismo workspace privado**. No proporciona persistencia entre runners nuevos de GitHub Actions: la workflow actual no guarda el directorio de checkpoints en un cache/artefacto, y no se publican los textos fuente para fingir esa persistencia.

También se confirmó que `.github/workflows/area2-external-corpus-intake.yml`, que está fuera de `2/`, encadena las tres fuentes dentro de un mismo job y exige consumo real de Tatoeba, Wikisource e IndicCorpV2 en el verificador final. Un fallo terminal de Wikisource puede, por tanto, impedir el entrenamiento aunque Tatoeba ya esté descargado. No se modificó ese archivo externo, de acuerdo con el límite de trabajo de esta tanda. La independencia de fuentes no está cerrada.

En el run [49241061400](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49241061400), tras corregir el import de `realpath`, la instalación y las pruebas de política/importación terminaron correctamente y la descarga/preparación fresca de Tatoeba CC0 terminó correctamente. En el último estado consultado, la adquisición de las 47 revisiones Wikisource seguía en ejecución; el entrenamiento y la evaluación todavía no habían comenzado. No se contabiliza aún ninguna muestra nueva del optimizador.

## 14. Coordinador neuronal con adquisición independiente por fuente — 2026-12-14

Se añadió `scripts/run-independent-neural-training.mjs` y el comando `npm run train:independent-neural-sources -- --dataset-version YYYY-MM-DD`.

El coordinador intenta Tatoeba CC0 y Wikisource en paralelo. Cada adquisición valida su propio recibo y su paquete; si una falla, registra el tipo/código seguro de error y omite solo esa fuente. El entrenador sigue con la otra fuente admitida y con el baseline original DATA-30. IndicCorpV2 se intenta mediante un modo opcional explícito; cuando falla su puerta de licencia/integridad, el recibo registra la omisión y el entrenamiento puede continuar sin esa fuente. Fuera de este coordinador, el modo habitual de IndicCorpV2 sigue estricto.

El recibo final exige:
- documentos y muestras reales en el optimizador para cada fuente preparada que se declara admitida;
- calibration y held-out con los 30 idiomas y 97 variantes, métricas finitas y generación comprobada en los 30 idiomas;
- IndicCorpV2, cuando se admite, con consumo real de character LM, BPE-MLP y Transformer en bn/hi/ta/ur;
- `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

Se añadieron siete pruebas de orquestación para los fallos independientes de Tatoeba/Wikisource, el fallback al baseline cuando ambas fuentes fallan, integridad/licencia y cobertura 30/97. La suite de carpeta 2 en CI para el commit `47b4d79bfcf5e63f04263c559b5723fece9cae9c` ya completó la compilación de 2/, auditoría de unión externa, compilación de 3/, intake y auditoría de duplicados; al último corte todavía ejecutaba la suite completa de pruebas de carpeta 2. La smoke de entrenamiento autoregresivo DATA-77 también seguía en ejecución; no se cuenta aún como entrenamiento con fuentes externas.

**Estado honesto:** el coordinador y el comando están implementados, pero no se afirma todavía una ejecución real del nuevo comando ni muestras nuevas consumidas por el optimizador. El siguiente recibo del comando debe confirmar las adquisiciones, `trainingSamplesBySource` y las métricas held-out antes de sumar cualquier dato al progreso de entrenamiento.

## 15. Entrenamiento multifuente completado y corrección prioritaria CJK — 2026-12-14

### Evidencia de adquisición y consumo real

El run [49241061400](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49241061400), job 151487427279, terminó con conclusión **success**. Ejecutó la adquisición pública de Tatoeba, las revisiones Wikisource y el entrenamiento/evaluación autoregresivos; no fue solo una prueba de descarga.

El informe agregado del job registra:

- **102.146 documentos** preparados para el flujo de entrenamiento y **14.066.995 puntos de código**; 22 identificadores de fuente en el conjunto unido.
- **Tatoeba CC0-1.0:** 86.970 documentos, 5.943.409 puntos de código, retrieval label 2026-12-12, SHA-256 del export `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc`. Alcanzó 20 de los 30 idiomas.
- **Wikisource:** 47 páginas/revisiones aprobadas para preparación, 30 idiomas y 36 obras en el manifiesto, 1.827.838 puntos de código. El paquete declaró 376 ejemplos neuronales; el informe de cobertura contabilizó las 47 páginas.
- **IndicCorpV2:** 13.607 documentos en bn/hi/ta/ur; commit `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`, tree SHA `ba983aa616ed26c2e59691043ad01b3cdb429e2f`, CC0-1.0 e integridad por commit/árbol/archivo/registro.

El optimizador BPE-Transformer consumió **10.364 muestras de Tatoeba, 2.570 de Wikisource y 2.043 de IndicCorpV2** (14.977 muestras externas en total), además de 33.023 muestras originales del proyecto: 48.000 muestras en conjunto. El candidato autoregresivo de caracteres de 48.000 muestras consumió 497/827/106 muestras de esas tres fuentes, respectivamente. La adquisición se separó de calibration y test; los corpus externos fueron train-only.

### Métricas y límites reales

El BPE-Transformer experimental obtuvo en su evaluación agregada held-out 3.840 muestras, cross-entropy **4,5591**, perplexity **95,50**, next-token accuracy **8,46 %** y **3,2224 bits/byte**. En calibración cubrió 30 idiomas y 97 variantes; el Transformer fue elegido frente al BPE-MLP por la regla de calibración y el gate de regresiones (6 de 97 variantes con regresión >0,02; máximo 0,1966). No fue seleccionado para producción.

Persisten debilidades grandes: held-out chino `zh` CE **7,4146** / PPL **1.660,1**; japonés `ja` CE **6,0494** / PPL **423,8**; coreano `ko` CE **5,5672** / PPL **261,7**. Las variantes chinas ocupan los peores resultados. En caracteres, el candidato de dosis externa de 94.175 muestras mejoró el promedio de calibration, pero quedó fuera por 20/97 variantes con regresión superior al margen (20,62 %, por encima del límite del 20 %); se conservó el candidato robusto de 48.000. La selección no debe esconder esos retrocesos.

**No se declara comprensión validada:** `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`. La generación no vacía en los 30 idiomas y la evaluación de 30/97 demuestran cobertura de ejecución, no comprensión humana ni calidad suficiente para producto.

### Corrección del siguiente cuello de botella: cobertura de caracteres CJK

A partir de la evidencia held-out anterior se modificó el tokenizador BPE de DATA-30 en este mismo PR:

- vocabulario máximo de **4.096 a 6.144 tokens** y reserva de merges de **256 a 384**;
- reparto de caracteres directos: Han 28 %, Kana 7 %, Hangul 18 %, otros sistemas 22 %, latín 15 % y comunes/heredados 10 %;
- el límite total de muestras BPE (48.000), el reparto equitativo por idioma y los gates calibration 30/97 permanecen sin reducción;
- nuevo identificador de política `per-language-normalized-bpe-pairs-with-cjk-priority-script-budget-v4` y prueba A/B del fallback UTF-8 frente al reparto anterior.

Esta nueva versión aún no tiene métricas de entrenamiento reales. El run multifuente 49241061400 utilizó el commit anterior `e490cef2123dda12a7d504fc8e568c2bcb5c2392`; por tanto, sus métricas sirven como diagnóstico y baseline, no como validación de los cambios de vocabulario que se acaban de añadir al branch actual.

### Separación del coordinador nuevo

La ejecución 49241061400 fue el workflow heredado de adquisición conjunta. El nuevo `run-independent-neural-training.mjs` y su comando `npm run train:independent-neural-sources` siguen con siete pruebas de orquestación, pero **no** se afirma que ese nuevo coordinador ya haya ejecutado una adquisición real. Tampoco se cambió ningún archivo de `.github/workflows/`; el alcance de código sigue dentro de `2/`.

## 16. Corrección de redistribución CJK y validación integral — 2026-12-14

La primera prueba de la política CJK detectó un defecto que los porcentajes solos no corregían: cuando un grupo tenía menos caracteres únicos que su cuota, el relleno global por frecuencia podía anular la reserva por sistema de escritura. Se sustituyó por redistribución ponderada: primero se completa Han/Kana/Hangul según sus shares, y solo cuando esas listas se agotan se usa la capacidad restante de los demás sistemas. Los shares vigentes son Han 28 %, Kana 7 %, Hangul 18 %, otros sistemas 22 %, latín 15 % y comunes/heredados 10 %. Las cuotas vacantes no vuelven a reasignarse por una ordenación global que favorezca un único idioma.

La prueba A/B usa el mismo presupuesto de caracteres directos, los mismos textos sintéticos y los shares previos frente a los nuevos; exige más IDs directos Han y Hangul, menos fallback UTF-8 y round-trip Unicode exacto. Es una prueba del asignador/tokenizador, no de calidad lingüística del modelo.

La ejecución [49252788315](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49252788315), commit `f855599a5dd9b2e8e05b8c52d586c5fc034cdbf5`, terminó con éxito:
- typecheck/build independiente de carpetas 2 y 3;
- auditoría de unión de corpus con los 30 idiomas;
- auditorías de integridad/duplicados del intake original;
- suite completa de carpeta 2: **3.066/3.066**, cero fallos;
- suite completa complementaria: **1.550/1.550**, cero fallos;
- integración real 2→3: **19/19**, cero fallos.

La nueva rama continuó luego con commits solo de documentación; el código probado en `f855599` es el mismo asignador/tokenizador y prueba que siguen en HEAD `8de7951dc8b4013ed9aa6ed0032f47c82f8a2109`.

**Pendiente:** el smoke de entrenamiento de DATA-30 sobre HEAD actualizado está encolado en [49253127894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49253127894). El workflow de adquisición y entrenamiento multifuente [49251311570](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49251311570) sigue en el paso de adquisición Wikisource y se ejecuta sobre el commit anterior `3b93704`, que aún no contiene la redistribución ponderada final. No se cuentan sus futuras métricas como validación del asignador actual. La ejecución real del coordinador independiente sigue pendiente; no se han relajado gates ni afirmado producción/gold.

## 17. Recuperación de la fuente MOT v1.11 sin API keys — 2026-12-14

La revisión de registros de la ejecución multifuente previa encontró que MOT v1.11 se descargó y verificó por SHA, pero su admisión opcional se detuvo en la fase `article-validation` de `tha_voathai.tgz`. El recibo de seguridad no expuso datos del artículo ni la causa individual, y por tanto no se inventa un diagnóstico más preciso. En el auditor, la causa operativa era el requisito de cero registros JSON no admitidos en todo el asset.

Se corrigió el filtro: cada archivo JSON que no sea article, tenga JSON inválido, no coincida con el idioma del sitio o carezca de URL HTTPS válida se contabiliza y se excluye individualmente. Los artículos que sí se admiten siguen pasando exactamente las mismas comprobaciones; no se relaja el hash del archivo, el tipo article, la URL HTTPS, la licencia CC-BY-4.0/atribución, el split train-only ni el mínimo de 32 artículos únicos por idioma para bn/zh/el/fa/ko/pt/th/ur/vi. El informe agregado ahora conserva conteos de rechazo por motivo.

También se conectó el modo `optional` al coordinador independiente: MOT se solicita por defecto, y si su descarga o gate falla no bloquea las otras fuentes. Si se admite, el coordinador exige muestras reales del optimizador y registra SHA-256/consumo; si no, informa la clase/etapa de fallo sin texto ni URL de origen. La ejecución puede excluirlo con `--skip-mot-v1-11`. La descarga requiere espacio de varios GB y no requiere claves.

**Estado:** el código y las pruebas de unidad están añadidos; el próximo run de adquisición debe confirmar si MOT completa el escaneo, cuántos artículos pasan y cuántas muestras llegan a BPE-MLP/Transformer. Todavía no se contabiliza MOT como corpus admitido ni como mejora del modelo.
