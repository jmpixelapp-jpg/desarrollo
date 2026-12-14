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
