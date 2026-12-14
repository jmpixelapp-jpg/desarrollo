# DATA-30 — recibo de validación, rendimiento y adquisición Wikipedia

**Fecha del corte:** 2026-12-14 03:17 UTC  
**Rama:** `data30/wikipedia-cc-by-sa-train-only-20261213`  
**PR:** [#800 — Wikipedia CC BY-SA sin claves](https://github.com/jmpixelapp-jpg/desarrollo/pull/800)  
**Commit del corte:** `8d0e99181a5fa7120b0fd25978bb6cbed30af5df`  
**Ámbito:** exclusivamente `2/` (DATA-30).  
**Estado:** pruebas de Folder 2 y su integración 2→3 aprobadas; corrección de MediaWiki incorporada y validada en pruebas; el nuevo entrenamiento con la corrección sigue pendiente de ejecución real.

## 1. Cambios funcionales que quedan en esta revisión

- El feed de Wikipedia utiliza dos consultas separadas por wiki: primero `siteinfo.rightsinfo` para comprobar la licencia declarada y después la consulta de páginas aleatorias con sus introducciones y datos de revisión. La petición de páginas ya no mezcla `meta=siteinfo` con `generator`, que había provocado el error MediaWiki `invalidparammix`.
- La adquisición automática del entrenador utiliza el presupuesto de hasta **30 documentos por idioma base**. Cada consulta anónima de páginas conserva un máximo de **10 páginas**; el informe distingue consultas de licencia (`siteInfoRequestCount`) de consultas de páginas.
- No se acepta texto de una wiki hasta que su licencia de sitio sea CC BY-SA 3.0 o CC BY-SA 4.0. Cada página mantiene idioma de origen, pageId, revisionId, timestamp, SHA-1 de la revisión, SHA-256 del texto, URL de revisión e historial para atribución. Se conservan las etiquetas base exactas; esta fuente no fabrica etiquetas regionales.
- El staging de texto se mantiene privado y train-only. No se publica texto bruto ni se contabilizan registros externos como corpus original propio, evaluación gold o producto.
- El BPE-MLP reutiliza los buffers de activación, logits, probabilidades y gradientes entre muestras; el Transformer y la selección de muestras no se alteran. El estado temporal no forma parte del modelo serializado. Los documentos que traen `sampleLimit` conservan su límite en el muestreador BPE (Wikipedia: 8 ejemplos máximos por documento).

## 2. Validación de código completada

Workflow [Area 2-3 narrative integration — run 49203833510](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49203833510), sobre el commit `8d0e991`:

| Comprobación | Resultado |
|---|---:|
| Type-check y build de Folder 2 | Correcto |
| Auditoría de unión de corpus | Correcta |
| Type-check y build de Folder 3 | Correcto |
| Suite de Folder 2 | **1.527/1.527**, 0 fallos |
| Suite de Folder 3 | **3.066/3.066**, 0 fallos |
| Integración real Folder 2 → Folder 3 | **19/19**, 0 fallos |
| Resultado del workflow | `success` |

Estas pruebas validan contratos, filtros de licencia, reintentos, particiones, pins, integridad y el comportamiento del código. La adquisición Wikipedia simulada en las pruebas no se cuenta como texto real descargado ni como entrenamiento.

## 3. Hallazgo real de entrenamiento: Wikipedia no entró en el primer run

El smoke [run 49201648062](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49201648062), completado sobre una revisión anterior a la separación de consultas, registró:

- `wikipediaAutoAcquisition.status = unavailable-not-ingested`;
- motivo: `MediaWiki API: invalidparammix`;
- documentos Wikipedia aceptados: **0**;
- documentos Wikipedia preparados/entrenados: **0**;
- muestras Wikipedia consumidas por carácter, BPE-MLP y Transformer: **0**.

Por ello, ese run no constituye prueba de entrenamiento con Wikipedia. Fue un entrenamiento DATA-77 + IndicCorpV2 y una repetición de la línea de base: 5.000 objetivos held-out, entropía cruzada 3,46872, perplexity 32,09567, exactitud de siguiente carácter 19,82 %, 3,00848 bits/byte y 40 objetivos desconocidos. Generó técnicamente en 30 idiomas, pero sigue marcado como experimental y no apto para producción. No se declara mejora atribuible a Wikipedia.

## 4. Rendimiento BPE-MLP: comparación A/B ya medida

La comparación [run 49120034766](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49120034766) enfrentó el código base fijado con la reutilización de buffers, usando una fixture **sintética** de 16 documentos en inglés, español, chino y coreano, un calentamiento y siete mediciones por brazo.

| Medida | Baseline | Optimizado |
|---|---:|---:|
| Tiempo mediano | 114,612 ms | 103,964 ms |
| Muestras/segundo | 26.803,55 | 29.548,72 |
| Entropía cruzada held-out | 5,14631 | 5,14631 |
| Perplexity held-out | 171,7971 | 171,7971 |

La mejora observada en esa microprueba fue **9,29 % menos tiempo**, con huella de pesos, número de muestras y métricas held-out idénticos. Es evidencia de una optimización del código en una fixture pequeña, no de una mejora de aprendizaje ni de una aceleración garantizada con el corpus real.

## 5. Fuente auxiliar MASSIVE 1.1 — consumo real, distinto de narrativa

El workflow [run 49202483758](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49202483758) completó correctamente una adquisición/entrenamiento auxiliar con licencia CC BY 4.0:

- 479.109 registros de origen;
- 29 locales y 28 idiomas base;
- **333.906 ejemplos realmente consumidos** por el optimizador de la cabeza auxiliar de intención;
- test accuracy 0,434385 y test macro-F1 0,393017.

Esto demuestra consumo real en una cabeza auxiliar de intención, no cobertura 30/97, aprendizaje del modelo narrativo ni mejora en el LM autoregresivo. El artefacto agregado se publicó y el staging de texto privado fue eliminado.

## 6. Siguiente puerta para aceptar el feed Wikipedia

El workflow de entrenamiento fresco [run 49202472332](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49202472332) seguía activo en la etapa de entrenamiento de Tatoeba, Wikisource e IndicCorpV2 al tomar este corte. El nuevo run [49203827739](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49203827739) y el smoke [49203833550](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49203833550), ambos sobre la corrección `8d0e991`, estaban en cola por la concurrencia de ejecuciones anteriores.

Wikipedia solo se contará como entrenamiento después de que un recibo de la nueva revisión demuestre conjuntamente:

1. 30 consultas `siteinfo` y licencia compatible registrada por cada wiki;
2. documentos admitidos por cada uno de los 30 idiomas base, con pins, atribución y SHA-256 válidos;
3. deduplicación respecto de train, calibración y test;
4. muestras `wikimedia-wikipedia` mayores que cero en el LM de caracteres, BPE-MLP y BPE-Transformer;
5. evaluación held-out en los 30 idiomas y 97 variantes, con resultados por idioma/variante y sin regresiones no aceptadas.

Hasta contar con esos recibos, la cobertura real de Wikipedia en el entrenamiento sigue siendo **no demostrada**. No se atribuye ninguna mejora de pérdida, bits/byte, perplexity ni calidad lingüística a esta adquisición.

## 7. Reutilización de buffers en los tres optimizadores — 2026-12-14

**Commit:** `24647d18f3f2afc275eae73cd88005e498cc1158`  
**Ámbito:** solo código y pruebas de `2/`.

Se trasladó la estrategia de buffers reutilizables a los tres candidatos del modelo de lenguaje:

- **LM autoregresivo de caracteres:** un workspace por entrenamiento y otro por evaluación; se reutilizan características, estado oculto, logits, probabilidades y gradientes entre muestras. Los acumuladores se ponen a cero antes de cada paso.
- **BPE-MLP:** reutiliza activaciones, logits, probabilidades y gradientes durante entrenamiento y scoring. Conserva la prueba de determinismo que ya había pasado en la revisión anterior.
- **BPE-Transformer:** reutiliza las activaciones de atención/feed-forward y los gradientes de retropropagación; se usa el mismo workspace dentro de entrenamiento, evaluación y generación. Los arrays que acumulan sumas se limpian por muestra; los arrays asignados completamente se sobrescriben.

Ningún workspace temporal se añade al objeto modelo ni al checkpoint. No se cambiaron las muestras, las semillas, el reparto por fuente/idioma, la función de pérdida, el orden de cálculo ni la regla de actualización del optimizador.

### Validación CI de esta revisión

Workflow [Area 2-3 narrative integration — run 49205086986](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49205086986):

- Build/type-check de Folder 2 y Folder 3: correctos.
- Auditoría de unión de corpus y auditorías de integridad: correctas.
- Suite Folder 2: **1.529 pruebas aprobadas, 0 fallos**.
- Las tres pruebas específicas de buffers (caracteres, BPE-MLP y Transformer) pasaron; la del Transformer entrenó una fixture en cuatro idiomas con 256 muestras y comprobó repetibilidad exacta y ausencia de campos temporales en el checkpoint.
- El job había completado Folder 2 y avanzaba por la suite de Folder 3 y la integración Folder 2 → Folder 3 al registrar este corte.

**Límite de la medición:** para las nuevas reutilizaciones de caracteres y Transformer todavía no hay una comparación A/B de tiempo en corpus real ni una cifra de aceleración validada. La reducción de asignaciones por muestra es una mejora estructural de memoria/GC; no se convierte en una afirmación de velocidad hasta medirla. El único porcentaje de velocidad previamente medido sigue siendo el 9,29 % del microbenchmark sintético BPE-MLP de la sección 4.

### Puerta pendiente de aprendizaje real

El smoke autoregresivo de la revisión `24647d1` [run 49205087040](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49205087040) estaba en cola por la concurrencia de entrenamientos anteriores. El entrenamiento fresco Tatoeba/Wikisource/IndicCorpV2 y la adquisición Wikipedia requieren recibos propios en una revisión actual; no se contabilizan como consumidos por el optimizador hasta observar los contadores por fuente en el checkpoint y sus métricas held-out. La corrección del conector Wikipedia está en el código, pero su consumo de artículos en el entrenamiento de esta revisión sigue pendiente de demostración.

## 8. Entrenamiento fresco con Tatoeba CC0, Wikisource e IndicCorpV2

**Workflow:** [DATA-30 fresh Tatoeba CC0 neural training — run 49202472332](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49202472332)  
**Commit ejecutado:** `e16177b5bf3b3e8de54dafac742b718ae4e8fabb` (anterior a la corrección del endpoint Wikipedia).  
**Resultado del workflow:** `success`; adquirió los corpus, entrenó los candidatos, evaluó el test reservado y eliminó el staging privado.

El recibo de ese entrenamiento registra **102.134 documentos train**, 6.295.748 puntos de código Unicode, los **30 idiomas base** y los **97 tags regionales**. La unión de fuentes incluía documentos de Tatoeba CC0, Wikisource y AI4Bharat IndicCorpV2. Los registros externos se mantuvieron train-only y fueron excluidos de calibración/test.

### Consumo observado por candidato

| Candidato | Muestras train | Tatoeba CC0 | Wikisource | IndicCorpV2 | Familias externas |
|---|---:|---:|---:|---:|---:|
| `expanded-sample-budget-v0.3` (referencia seleccionada) | 48.000 | 497 | 827 | 106 | **1.430 (2,98 %)** |
| `expanded-external-feed-v0.5` | 94.175 | 931 | 1.675 | 214 | **2.820 (3,00 %)** |
| `family-balanced-external-feed-capacity-v0.9` | 86.239 | 7.870 | 3.360 | 2.792 | **14.022 (16,26 %)** |

El candidato v0.5 bajó la entropía cruzada macro de calibración a **3,44844** frente a 3,62372 de la referencia, pero 28/97 variantes excedieron el umbral de regresión. El candidato de familia equilibrada v0.9 bajó la entropía macro a **3,34499** y elevó el consumo externo a 14.022 muestras, pero **25/97 variantes** empeoraron más de 0,02; su peor regresión individual fue 0,38303. Ambos incumplieron la puerta de robustez.

Por esa razón el selector mantuvo `expanded-sample-budget-v0.3`, cuyo recibo de test reservado fue: 5.000 muestras, cross-entropy **3,67019**, perplexity **39,25932**, next-character accuracy **20,00 %**, 51 objetivos desconocidos y **3,18322 bits/byte**. No se declara mejora del modelo seleccionado en este run; sí queda probado que las tres fuentes externas se adquirieron y que varios candidatos las consumieron realmente.

### Hallazgo y cambio siguiente

La mayor cantidad de corpus no equivale automáticamente a mejor cobertura regional. Tatoeba concentra muchas muestras en unas pocas lenguas (por ejemplo inglés, francés y ruso), mientras que algunas fuentes externas solo aportan registros en la etiqueta base. El muestreo exact-locale anterior daba poco peso al feed externo; el balance familiar v0.9 elevó la dosis, pero produjo regresiones en un conjunto de variantes, en particular en inglés y alemán.

Para probar un punto intermedio se añadió el candidato experimental **`family-weighted-external-feed-v1.4`** en el commit `7be7f8206f272a13c19df64634969a5d00afc33b`. Su nueva estrategia v7 pondera una muestra externa por cada tres muestras originales del proyecto dentro de cada presupuesto de idioma, conserva todos los IDs/licencias de fuente y no cambia las cuotas globales de 30 lenguas. La prueba unitaria exige exactamente la relación 25/75 en una fixture determinista.

Este candidato todavía no tiene resultado de calibración ni test en corpus real. Solo se considerará avance de aprendizaje cuando el smoke lo ejecute y publique muestras por fuente más los resultados por 30 lenguas/97 variantes. La puerta de robustez existente permanece intacta.

## 9. Estado de la adquisición Wikipedia tras la corrección

El run 49202472332 anterior utilizó la consulta MediaWiki defectuosa y su recibo declaró `invalidparammix`: **0 documentos y 0 muestras Wikipedia**. El arreglo de separar `siteinfo.rightsinfo` de la consulta de páginas está implementado y cubierto por pruebas, pero no forma parte del código ejecutado por ese run. El smoke actual debe mostrar consultas siteinfo, 30 idiomas representados y muestras mayores que cero en cada optimizador antes de que Wikipedia se contabilice como entrenada.

## 10. Muestreo ponderado v7: corrección y validación de código

**Commit de implementación:** `7be7f8206f272a13c19df64634969a5d00afc33b`  
**Commit correctivo:** `50f7b27986e24e0319614c4247f30cd02614c4e0`  
**Workflow de integración 2→3:** [run 49206976039](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49206976039), `success`.

La primera revisión de v7 introdujo dos defectos de ensamblado del código: faltó añadir el identificador a la lista permitida de estrategias y quedó una cadena duplicada en el objeto de diagnósticos. El run de esa revisión falló al cargar el módulo (cuatro archivos de pruebas no pudieron importarlo). El commit correctivo añadió el identificador al whitelist y retiró la cadena duplicada.

En el commit correctivo la integración 2→3 terminó con:

| Comprobación | Resultado |
|---|---:|
| Build/type-check de Folder 2 y Folder 3 | Correcto |
| Auditoría de unión de corpus e integridad | Correcta |
| Suite Folder 2 | **1.530/1.530**, 0 fallos |
| Suite Folder 3 | **3.066/3.066**, 0 fallos |
| Integración Folder 2 → Folder 3 | **19/19**, 0 fallos |
| Workflow | `success` |

La prueba v7 exige en una fixture controlada 25 ejemplos de fuentes externas y 75 ejemplos originales del proyecto sobre 100 muestras, conserva la cobertura del idioma y verifica el peso de fuentes `licensed-external: 1`, `project-original: 3`. También pasaron las pruebas de determinismo/serialización de buffers del LM de caracteres y del Transformer.

**Límite:** este resultado valida implementación, muestreo sintético de prueba y contratos; no demuestra aún que el candidato v1.4 haya sido entrenado con corpus reales ni que mejore el test reservado. El smoke de DATA-30 sobre el commit `50f7b279` estaba pendiente por concurrencia de un entrenamiento autoregresivo anterior. La selección de v1.4 seguirá supeditada al filtro de calibración sobre las 97 variantes y a una evaluación held-out independiente.
