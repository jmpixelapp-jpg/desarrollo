# DATA-226 — correcciones de adquisición PD/CC0 y Wikidata exact-tags

**Fecha:** 2026-12-07  
**Área:** DATA-30, exclusivamente `2/` y workflows propios de DATA-30  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** [#395](https://github.com/jmpixelapp-jpg/desarrollo/pull/395)

## Alcance de la intervención

Se revisaron los logs reales de GitHub Actions, el código de los importadores y los manifiestos fijados. No se descargó ni se incorporó texto bruto a la rama; los corpus continúan en staging privado de Actions y los workflows eliminan los directorios temporales.

## Correcciones aplicadas

1. **Comparación de ediciones del corpus bíblico PD/CC0.** El importador produjo las siete ediciones esperadas, pero el workflow comparaba el array en orden estricto. Se cambió la comprobación a igualdad de conjuntos ordenados, conservando la lista permitida exacta.  
   Commit: `bc8fb60ffdcd09315361391f20c91e4880eba955`.

2. **Metadatos Midvash.** Se compararon las 18 entradas del manifiesto con sus metadatos del commit upstream fijado `9586bd8228a747962df1ee8692730422fb7eb2ec`. Se encontraron once diferencias de nombre literal. Los nombres del manifiesto se alinearon con los nombres exactos del upstream; no se modificaron las declaraciones de licencia ni la allowlist.  
   Commit: `73deb326f886b3efba7fd55aabaf53bf0880ae8d`.

3. **Consultas Wikidata exact-language-tags.** La función recibía el objeto completo `target` donde esperaba el string `target.languageTag`. El SPARQL terminaba consultando el literal `[object Object]`, dejando 0 registros para todos los tags. Se corrigió la llamada, se exportó la función para probarla sin ejecutar el importador, se añadió validación BCP-47 del argumento y se corrigieron los límites de reintentos (el contador llegaba a 2, no a 3).  
   Commits: `11149a9fdbf0ae33fe241ba8cc021d9b25d399fe` y `3dc8c1f877667b05285997da458e58379ee268bb`.  
   Prueba añadida: `tests/acquire-wikidata-exact-language-tags.test.mjs`, commit `f0bce91aeab62f687ca0e8d72685386ae6733760`.

## Evidencia observada antes de corregir

- Workflow de corpus bíblico PD/CC0: la adquisición emitió `PD_BIBLE_CORPUS_PER_EDITION_PD_CC0_ACQUIRED`, pero el paso de verificación falló solo por el orden del array.
- Workflow Midvash: el importador se detuvo en `ar/svd`; la inspección de los metadatos confirmó que licencia, `sourceVerified`, idioma y slug sí coincidían. La discrepancia estaba en el nombre de la edición.
- Workflow Wikidata: el manifiesto registró 0 registros y errores `se agotaron los reintentos para [object Object]` para los tags. La llamada al helper confirma el error de tipo.

## Ejecuciones posteriores

Los commits de corrección dispararon nuevas ejecuciones de adquisición y validación. Al momento de esta documentación, la verificación estricta del commit `73deb326f886b3efba7fd55aabaf53bf0880ae8d` ya terminó SUCCESS; las ejecuciones disparadas por los commits posteriores están pendientes/en curso y deben consultarse antes de marcar las correcciones como validadas en CI.

No se declara todavía que Wikidata haya adquirido etiquetas válidas, que las 18 ediciones Midvash hayan pasado su pipeline completo, ni que el entrenamiento conjunto se haya ejecutado.

## Límites que siguen vigentes

- La puerta del entrenamiento sigue exigiendo procedencia y derechos por registro, integridad de splits y cobertura completa requerida. No se rebaja para conseguir un estado verde.
- El corpus ONU solo aporta los seis idiomas oficiales que cubre su release; no acredita por sí solo 30 idiomas ni 97 variantes.
- Los datos bíblicos son suplementarios y de dominio temático; no sustituyen prosa narrativa general.
- Los objetivos derivados automáticamente (por ejemplo, cloze, continuación y segmentación) siguen etiquetados como `machine-derived`; no se presentan como anotaciones humanas gold.
- La inspección anterior detectó que el motor experimental compartía una pérdida autoregresiva general entre tareas. Nueve identificadores de tarea no prueban nueve capacidades distintas; la implementación de cabezas/pérdidas específicas y la evaluación gold siguen pendientes.
- No se ha demostrado todavía entrenamiento neuronal integral 9/9, cobertura 30/30 × 97/97, comprensión semántica ni razonamiento general.

## Próximos pasos

1. Consultar y conservar los resultados de los workflows nuevos de corpus bíblico, Midvash, Wikidata, Tatoeba y validación estricta.
2. Corregir cualquier error de ejecución restante sin relajar las reglas de derechos ni la cobertura.
3. Auditar el conjunto mixto generado y obtener un informe explícito de cobertura por tarea, idioma y variante.
4. Seguir adquiriendo corpus PD/CC0 elegibles para los idiomas y tags ausentes; no inferir variantes.
5. Implementar y probar pérdidas/cabezas específicas por tarea, incluyendo gradient checking y evaluación retenida.
6. Solo después de superar los gates, ejecutar el entrenamiento conjunto en runner privado y conservar checkpoint, hashes y métricas por tarea/tag.

**Estado honesto al cierre:** tres correcciones de código/configuración incorporadas; validación CI posterior parcial; entrenamiento integral y cobertura completa aún no demostrados.


## Actualización CI — 2026-12-07

- Validación estricta del commit `3dc8c1f877667b05285997da458e58379ee268bb`: [run 47755753579](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755753579) **SUCCESS**.
- Suite completa del proyecto DATA-30: **1.335 tests PASS, 0 FAIL**. Incluye las dos pruebas nuevas del importador Wikidata: consulta con tag BCP-47 string y rechazo de objeto antes de acceder a red.
- En la última consulta, los workflows de adquisición de Midvash, corpus bíblico PD/CC0, Wikidata exact-language-tags y escaneo metadata-only PleIAs seguían en ejecución; Tatoeba CC0 había terminado SUCCESS. No se atribuye éxito a los procesos todavía activos.
- El entrenamiento mixto conjunto permanece pendiente/en cola y no se informa como iniciado ni completado.
