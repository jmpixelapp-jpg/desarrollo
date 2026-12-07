# DATA-227 — cabezas neuronales específicas por objetivo y validación

**Fecha:** 2026-12-07  
**Área:** DATA-30 (carpeta 2/)  
**Rama:** work/data30-neural-engine-main-20261206  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## Implementación incorporada

Se actualizó el motor de 0.1.2-experimental a 0.2.0-task-specific-heads-experimental.

- El codificador y las representaciones/embeddings siguen compartidos entre objetivos.
- Se asignó a cada uno de los nueve objetivos su propia matriz de proyección de salida y vector de sesgo.
- Durante el entrenamiento, cada ejemplo actualiza la cabeza correspondiente y las capas compartidas mediante retropropagación.
- Durante inferencia, se selecciona la cabeza de la tarea solicitada.
- Se conserva el plan round-robin para intercalar tareas activas y se mantienen métricas separadas por objetivo.
- Se añadieron pruebas de aislamiento estructural de las nueve matrices y de inferencia usando la cabeza seleccionada.

## Validación ejecutada

GitHub Actions run 47756338244 — SUCCESS.

- Suite completa del proyecto: 1.336 tests PASS, 0 FAIL.
- Syntax-check de los módulos de adquisición, construcción, auditoría y motor: SUCCESS.
- Prueba nueva de cabezas de salida independientes e inferencia con cabeza seleccionada: PASS.

La ejecución anterior sobre el commit de motor sin la actualización de pruebas falló por una aserción de versión obsoleta (el código ya era 0.2.0, la prueba todavía esperaba 0.1.2). Se actualizó la aserción y la validación del commit siguiente pasó completa; no se ocultó ni se contó como éxito la ejecución fallida anterior.

## Adquisición externa confirmada

- Tatoeba CC0 original sentences: run 47756338198 — SUCCESS.
- PleIAs per-document PD/CC0 Parquet: run 47756338255 — SUCCESS.
- PleIAs conserva el filtro por licencia exacta de cada documento, hash completo del shard, URL de origen, calidad y etiqueta lingüística exacta. No se incorpora material con licencia desconocida o incompatible.
- Tatoeba se limita al export CC0 de frases originales: no se interpreta como corpus paralelo, ni se usan traducciones, audio o identificadores de colaboradores.

## Adquisiciones todavía abiertas

A la última consulta:
- Wikidata exact-language-tags: una ejecución anterior seguía en curso y la nueva estaba pendiente.
- Midvash source-verified PD y corpus bíblico PD/CC0: ejecuciones activas.
- Escaneo metadata-only de otros shards PleIAs: activo.
- Entrenamiento mixto conjunto: pendiente, esperando artefactos de fuentes.

No se declaran resultados para esas ejecuciones hasta recibir su conclusión y artefactos.

## Límites técnicos explícitos

- Las nueve cabezas de salida son una separación arquitectónica real, pero las nueve tareas aún utilizan una formulación de predicción autoregresiva de tokens. Esto no equivale a nueve pérdidas expertas distintas ni demuestra comprensión semántica o razonamiento general.
- El codificador actual usa una representación compacta de promedio de embeddings y una capa densa; no es Transformer, no dispone de atención contextual y no es un modelo de producción.
- Los ejemplos machine-derived (continuación, cloze, sintaxis débil y contexto intra-frase) no son gold ni anotaciones humanas.
- Tatoeba reporta 20/30 idiomas base representados; no acredita los diez ausentes ni variantes regionales.
- El primer shard PleIAs previamente verificado aportó 18 documentos utilizables en alemán solamente; los escaneos de otros shards son metadata-only hasta una adquisición con derechos verificados.
- No hay evidencia aún de entrenamiento completo 9/9 con artefactos externos nuevos, de cobertura 30/30 por objetivo ni de cobertura 97/97 de variantes.

## Próximos pasos simultáneos

1. Seguir los workflows de corpus bíblico, Midvash, Wikidata y PleIAs; inspeccionar logs/artifacts y reparar errores sin relajar derechos.
2. Conseguir ejemplos reales para los diez idiomas ausentes de Tatoeba y ampliar fuentes de dominio público/CC0 con trazabilidad por documento.
3. Separar las funciones objetivo por tarea (clasificación de idioma, predicción morfológica, relaciones semánticas, orden sintáctico, etc.) y definir métricas específicas en lugar de tratar todos los objetivos como texto genérico.
4. Añadir gradient checking numérico, evaluación retenida y comparación contra baselines por tarea e idioma.
5. Lanzar entrenamiento conjunto únicamente cuando el builder, la auditoría de derechos/splits y la puerta de cobertura hayan pasado.
6. Mantener los artefactos de entrenamiento privados y publicar únicamente métricas, manifiestos agregados y evidencia no sensible.

**Estado honesto:** cabezas específicas implementadas; 1.336 pruebas aprobadas; dos adquisiciones externas nuevas confirmadas; entrenamiento conjunto y cobertura multilingüe completa aún no demostrados.


## Actualización de escaneo PleIAs — 2026-12-07

[Run 47756338237](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47756338237) terminó SUCCESS. El escaneo fue metadata-only: 40 shards candidatos examinados, 40 con metadatos de filas elegibles PD/CC0, cero errores, sin leer ni descargar la columna de texto y sin crear corpus de entrenamiento.

- Los 40 candidatos examinados cubren ocho idiomas base entre sus filas elegibles: ar, de, en, es, fr, it, ja y sv.
- El primer candidato incluye 128 filas PD/CC0 y 111 documentos largos elegibles en la muestra; el muestreo del shard es parcial (46.374 filas de 77.230), por lo que estos números son indicios de metadatos y no recuentos de documentos finalmente aceptados.
- No se detectaron tags regionales exactos en la muestra de ese primer candidato.
- El escaneo no autoriza importar automáticamente los 40 shards. Cada shard que se seleccione deberá pasar descarga completa, SHA-256/LFS OID, revisión fijada, filtro por licencia individual, URL de fuente HTTPS, título/autor, idioma exacto, calidad, deduplicación y split por documento antes de publicar ejemplos privados.
- Este resultado amplía la lista de candidatos, no el corpus entrenable ni la cobertura validada.

La validación estricta del motor sigue en SUCCESS: 1.336 PASS, 0 FAIL. Los workflows de Wikidata exact-tags, Midvash y Biblia PD/CC0 todavía deben terminar y entregar artefactos antes de ejecutar la etapa mixta.


## Seguimiento operativo de adquisiciones — 2026-12-07 (consulta posterior)

Se consultaron directamente los estados de GitHub Actions y los pasos de cada job; esta actualización distingue las etapas realmente terminadas de las que siguen ejecutándose.

| Flujo | Estado observado | Último paso / situación |
|---|---|---|
| Wikidata CC0 exact BCP-47 — [47755703246](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755703246) | in_progress | Tests previos completados; adquisición de etiquetas exactas y variantes en ejecución; validación, artefacto y limpieza pendientes. |
| Biblia PD source-verified — [47755634001](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755634001) | in_progress | Checkout selectivo de las 18 ediciones aprobadas completado; importación source-verified en ejecución; verificación de derechos, publicación de ejemplos y limpieza pendientes. |
| Midvash PD/CC0 — [47755576279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755576279) | in_progress | Checkout selectivo de siete ediciones aprobado completado; importación/sintaxis en ejecución; verificación de derechos, manifiesto, ejemplos y limpieza pendientes. |
| Preentrenamiento mixto de nueve objetivos — [47756338180](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47756338180) | pending | No ha comenzado; espera artefactos de adquisición. No se contabiliza como entrenamiento realizado. |
| Tatoeba CC0 original — [47756338198](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47756338198) | SUCCESS | Adquisición terminada según workflow; 86.963 frases originales y 20/30 idiomas base según logs documentados arriba. |
| PleIAs por documento PD/CC0 — [47756338255](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47756338255) | SUCCESS | Adquisición terminada; un shard procesado, 18 documentos PD utilizables en alemán en ese resultado concreto. |

Los tres jobs activos habían superado setup, checkout y configuración de Node; en Wikidata también había terminado el paso de tests. No se ha visto todavía el resultado final de los pasos de adquisición ni sus artefactos, por lo que no se afirma que esos tres corpus estén listos. El preentrenamiento mixto continúa bloqueado por la ausencia de artefactos publicados de esos flujos.

### Continuación técnica

- Mantener la importación de cada fuente aislada hasta que sus pasos de validación y publicación finalicen.
- Al completar cada flujo, comprobar artefactos, manifiestos, licencia por documento, hash, idioma/tag exacto, deduplicación y separación train/dev/test antes de conectarlo al entrenador.
- En paralelo, continuar el trabajo del motor con objetivos y evaluaciones específicas por tarea; la arquitectura de nueve cabezas no debe presentarse como nueve pérdidas expertas hasta que estén implementadas y probadas.
- No relajar la puerta de cobertura: la cobertura parcial de frases o un shard no acredita 30 idiomas ni 97 variantes.
