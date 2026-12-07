# DATA-30 — Estado real del motor neuronal multitarea
Fecha: 2026-12-06
Rama inspeccionada: `work/data30-neural-engine-main-20261206`

## Respuesta operativa
**El motor neuronal de DATA-30 no está actualmente confirmado en entrenamiento.** En esta revisión no se encontró un workflow de GitHub Actions dedicado a ejecutar `train:multitask-neural` ni una ejecución activa que demuestre que el motor DATA-30 esté aprendiendo. El workflow activo documentado en Área 1 corresponde a RUNTIME-30 y no debe contarse como entrenamiento de DATA-30.

## Lo que sí existe
- `2/scripts/data30-multitask-neural-engine.mjs`: prototipo experimental `0.1.2-experimental`, implementación de referencia en JavaScript/CPU, con embeddings y encoder compartidos para nueve objetivos.
- `2/package.json`: comandos `train:multitask-neural`, `train:owned-multitask-proxies` y `audit:multitask-launch-readiness`.
- `2/scripts/prepare-owned-multitask-proxies.mjs`: prepara ejemplos de preentrenamiento débil desde 1.940 escritos propios, 97 tags. Los separa por documento en desarrollo/validación/prueba antes de derivar ejemplos.
- `2/scripts/audit-data30-nine-task-launch-readiness.mjs`: puerta estricta para un conjunto JSONL que cubra los nueve objetivos y los 97 tags, con procedencia pública/CC0 y supervisión específica verificada.

## Límite real de los datos proxy actuales
El preparador de proxies declara siete objetivos utilizables: reconocimiento de idioma, morfología (reconstrucción débil de forma), sintaxis (reordenamiento), contexto (predicción de oración adyacente), comprensión (cloze), generación (continuación) y variante regional (etiqueta de metadatos). **Semántica y traducción están explícitamente bloqueadas** por falta de anotaciones semánticas válidas y corpus paralelo. Los textos propios son asistidos por IA, no humanos y no gold; estos proxies no prueban competencia lingüística.

El comando `train:owned-multitask-proxies` permite entrenar ese subconjunto, con `--allow-task-subset`; no equivale a entrenar las nueve habilidades. La auditoría de lanzamiento completo exige nueve objetivos, cobertura de origen/destino 97/97 por tarea, evidencia de derechos, hashes y supervisión verificada. La auditoría solo valida preparación; no entrena.

## Próximos pasos obligatorios
1. Crear una ejecución reproducible y separada para DATA-30, sin confundirla con RUNTIME-30.
2. Ejecutar primero la preparación y auditoría de los proxies permitidos; reportar explícitamente los siete objetivos y las dos carencias.
3. Poner en marcha preentrenamiento experimental de los siete objetivos solo si las pruebas y controles de procedencia pasan, preservando los splits por documento y sin presentar el resultado como comprensión validada.
4. Adquirir y revisar fuentes con derechos compatibles y etiquetas/supervisión válidas para semántica y traducción; no inventar etiquetas ni convertir proxies en gold.
5. Incorporar evaluación independiente por idioma/tag y por fuente antes de afirmar que una habilidad está aprendida.
6. Añadir un workflow propio de DATA-30 que publique métricas agregadas y proteja/elimine los datos privados según la política del proyecto.

## Separación de motores
- DATA-30: adquisición, curación, trazabilidad y entrenamiento del motor neuronal de Área 2.
- RUNTIME-30: motor independiente de Área 1 y su entrenamiento autorizado específico.
- Las ejecuciones, métricas y checkpoints de uno no acreditan entrenamiento del otro.

**Conclusión:** DATA-30 tiene un prototipo multitarea y un camino de preentrenamiento parcial preparado; no hay evidencia de que su entrenamiento haya comenzado en esta ejecución. No declarar nueve habilidades entrenadas ni entrenamiento activo hasta que una ejecución DATA-30 real lo confirme.


## Actualización — ejecución de entrenamiento iniciada
Se añadió el workflow dedicado `.github/workflows/data30-shared-multitask-training.yml` y el push lo disparó correctamente:
- Run ID: `47637605480`
- URL: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47637605480
- Commit disparador: `28745a803324e02b9b30eed13a03c9093320b831`
- Objetivo: preparar el corpus propio con particiones por documento y entrenar conjuntamente los siete objetivos disponibles sobre parámetros neuronales compartidos.
- Estado observado al documentar: `in_progress`; el job comenzó, todavía no se ha confirmado que las pruebas, preparación ni entrenamiento hayan terminado.

### Alcance de esta ejecución
Esta ejecución **no entrena todavía los nueve objetivos completos**. El manifiesto de preparación marca explícitamente `semantics` y `translation` como bloqueados: faltan anotaciones semánticas validadas y corpus paralelo de traducción. No se fabricarán etiquetas para forzar esas dos tareas. Los siete objetivos restantes usan señales proxy débiles y corpus propio asistido por IA, por lo que el resultado es preentrenamiento experimental, no evidencia de competencia lingüística.

El workflow ejecuta pruebas primero, entrena después, publica por 14 días el checkpoint y el informe agregado como artefacto de GitHub Actions y elimina los archivos privados locales al finalizar. No publica el texto del corpus en el repositorio.

### Próximos pasos
1. Vigilar el run y revisar logs/métricas cuando termine.
2. Si pasa, descargar/verificar el artefacto y registrar pérdidas por tarea, cobertura y limitaciones.
3. Obtener corpus paralelo autorizado y anotación semántica validada para activar los dos objetivos restantes en el mismo motor compartido.
4. Añadir la siguiente ejecución conjunta de nueve objetivos solo cuando la puerta de calidad verifique supervisión válida para ambos.


## Incidencia de la primera ejecución y corrección

- Ejecución inicial: `47637605480` (fallida antes del entrenamiento). Las 1.324 pruebas del proyecto finalizaron correctamente; la preparación del corpus falló al validar `A2-DATA30-nb-VAR-001` porque el preparador derivaba el idioma base tomando el primer segmento del tag. Esto es incorrecto para `nb` y `nn`, que el catálogo canónico agrupa bajo `no`.
- Corrección aplicada en `2/scripts/prepare-owned-multitask-proxies.mjs`, commit `12a12362cafd1aec4641c8fe6524a1b7f75797d9`: la validación ahora consulta el par exacto `languageTag/baseLanguage` del catálogo oficial de 30 idiomas y 97 variantes, sin inferir el idioma base a partir del tag.
- Nueva ejecución activada automáticamente por el cambio: run `47637903429`. Estado al documentar: en ejecución; dependencias instalándose, pruebas y entrenamiento pendientes. Por tanto, todavía no se declara que los pesos hayan sido actualizados.
- Si supera la preparación, esta ejecución entrenará conjuntamente los siete objetivos proxy disponibles sobre parámetros compartidos. Semántica y traducción siguen bloqueadas hasta incorporar anotaciones semánticas validadas y un corpus paralelo fiable. Los proxies de morfología, sintaxis, cloze y contexto no equivalen a competencias lingüísticas demostradas.


## Segunda incidencia y corrección

- Ejecución `47637903429`: las 1.324 pruebas pasaron; la preparación alcanzó la generación del manifiesto pero terminó con `ReferenceError: blockedObjectives is not defined`. No se inició la actualización de pesos ni se generó checkpoint.
- Causa: el preparador definía la lista como `blockedTasks`, pero al imprimir el resumen utilizaba el identificador `blockedObjectives` sin declararlo.
- Corrección aplicada en `2/scripts/prepare-owned-multitask-proxies.mjs`, commit `94bc69f691717e9c22924f0f863b9c71412726d8`: el resumen ahora asigna explícitamente `blockedObjectives: blockedTasks`.
- La corrección está guardada en la rama de trabajo. La nueva ejecución automática aún no aparece en el listado de ejecuciones al momento de esta actualización; verificar antes de afirmar que el entrenamiento empezó.


## Actualización — estado verificado de la tercera ejecución

- Run DATA-30: `47638027343`
- URL: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638027343
- Job: `146045642965` — `Prepare owned corpus and jointly train shared DATA-30 neural engine`.
- Verificación realizada el 2026-12-06: instalación de dependencias completada correctamente; las 1.324 pruebas y comprobaciones finalizaron con éxito.
- El paso combinado `Prepare provenance-checked private multitask examples and train shared model` sigue `in_progress`.
- La verificación del checkpoint, publicación del artefacto y limpieza aún están pendientes.
- **No se ha confirmado todavía en los logs que la preparación haya terminado ni que hayan comenzado las actualizaciones de pesos.** No declarar entrenamiento completado ni checkpoint generado hasta verificar esos pasos.
- Alcance: siete objetivos proxy en parámetros compartidos; `semantics` y `translation` continúan bloqueados por falta de supervisión validada. Esta ejecución no es aún entrenamiento completo de nueve objetivos.

## Revisión de fuentes para completar las nueve tareas

- Universal Dependencies ofrece treebanks anotados para morfología y sintaxis, pero sus licencias varían por treebank; se debe inspeccionar `README` y `LICENSE.txt` de cada uno y excluir los que no permitan el uso previsto. La licencia del conjunto no es uniforme: https://universaldependencies.org/contributing/licensing.html
- UD indica que cada treebank debe incluir metadatos y licencia propios, además de los archivos de datos: https://universaldependencies.org/contributing/repository_files.html
- La existencia de datos anotados no resuelve por sí sola la cobertura de los 30 idiomas y 97 variantes del proyecto; registrar las lagunas y no extrapolar etiquetas.
- Para semántica y traducción se requiere integrar fuentes con anotaciones semánticas o pares paralelos explícitos, verificando licencia, procedencia, alineación, idioma/variante y calidad antes de admitirlas al entrenamiento.

## Próxima acción operativa

1. No lanzar otra ejecución duplicada mientras el run `47638027343` siga activo.
2. Volver a consultar el job y sus logs al cambiar de estado; verificar manifiesto, métricas por tarea, checkpoint y artefacto.
3. Corregir cualquier fallo antes de iniciar otra ejecución.
4. Ampliar el corpus con supervisión real para semántica y traducción y activar los nueve objetivos en un único plan de parámetros compartidos solo cuando pase la auditoría de datos.
5. Añadir evaluación independiente por idioma, variante, documento y tarea antes de afirmar que una habilidad fue aprendida.


## Nueva revisión — 2026-12-06 (sondeo posterior)

- Se volvió a consultar el run `47638027343` / job `146045642965`: permanece `in_progress`.
- Las 1.324 pruebas siguen verificadas como exitosas; el paso combinado de preparación y entrenamiento sigue activo. Los pasos de checkpoint y publicación están pendientes.
- El endpoint de logs devolvió `BlobNotFound` y el listado de artefactos está vacío en este momento. Por ello no hay evidencia suficiente para afirmar que se hayan actualizado pesos.
- No se disparó otro run: hacerlo mientras el actual está activo duplicaría trabajo y no resolvería las dos tareas bloqueadas.
- Se amplió el plan de activación con fuentes primarias candidatas: UN Parallel Corpus (seis idiomas oficiales, documentos públicos y alineación de oraciones), recursos JRC-Acquis/DGT-Acquis/DCEP (verificación legal obligatoria) y el catálogo Global WordNet de corpus anotados (licencias y accesos diferentes por recurso). También se precisó UD 2.19 y su licencia por treebank.
- La revisión de fuentes no equivale a descarga ni ingestión. Aún no se han incorporado estos corpus ni se ha superado la auditoría de nueve tareas.
- Commit de ampliación del plan: `028034b035195255f6f211a582ddb124243439db`.
- Próximo paso: dejar finalizar el run actual; después auditar el resultado y comenzar la adquisición/ingestión trazable de fuentes que pasen los controles de licencia, alineación y cobertura. Solo entonces lanzar el entrenamiento único de las nueve tareas.


## Revisión repetida del entrenamiento y fuentes — 2026-12-06

- Run `47638027343` permanece `in_progress`; job `146045642965`.
- Pruebas: 1.324 completadas con éxito.
- Paso combinado de preparación/entrenamiento: sigue activo.
- Verificación de checkpoint y publicación: pendientes; lista de artefactos vacía en el sondeo.
- No se puede confirmar todavía que haya empezado la actualización de pesos. No iniciar un run duplicado mientras el actual permanezca activo.
- Se verificaron directamente las páginas oficiales del UN Parallel Corpus: documentos de dominio público traducidos manualmente, alineación por oración y seis idiomas oficiales; se exige atribución a Naciones Unidas. Se registraron la página de descarga, bitextos, enlaces de alineación y sets de evaluación separados.
- Se verificó el catálogo Global WordNet: los recursos semánticos tienen licencias y condiciones de acceso diferentes; se debe admitir cada recurso por separado.
- Se verificó la guía de licencias UD: licencia mixta por treebank y revisión obligatoria de `LICENSE.txt`, `README.md` y derechos del texto fuente.
- Estas verificaciones no descargaron ni incorporaron corpus y no cambiaron los pesos. El UN Corpus solo aporta seis idiomas y no resuelve la cobertura de 30 lenguas/97 variantes.
- Plan de ejecución ampliado en commit `b05776bac2f30087652f22d168afc3b99037e5b9`.
- Próxima acción: esperar el resultado de la ejecución actual; luego auditar el checkpoint y continuar con adquisición privada, hashes, licencias, splits y cobertura. Lanzar nueve tareas juntas únicamente cuando la auditoría de supervisión real pase.


## Nuevo sondeo — 2026-12-06 10:27 UTC

- Se consultó directamente el recurso de GitHub Actions para el run `47638027343`: `status=in_progress`, `conclusion=null`, `run_attempt=1`, iniciado a las `10:21:42Z`, sobre el commit de código `94bc69f691717e9c22924f0f863b9c71412726d8`.
- Job `146045642965`: sigue activo. Instalación y 1.324 pruebas ya completadas; paso combinado de preparación/entrenamiento sigue activo; checkpoint y publicación pendientes.
- Artefactos publicados: ninguno.
- Descarga de logs del job vuelve a responder `BlobNotFound`; no hay evidencia accesible para separar preparación de actualizaciones de pesos.
- No se ha enviado entrenamiento de nueve tareas. La ejecución existente se titula y configura explícitamente para siete objetivos disponibles.
- Revisión de la fuente primaria UN Parallel Corpus: seis idiomas oficiales (ar, zh, en, fr, ru, es), textos oficiales de dominio público traducidos manualmente y alineaciones por oración; exige atribuir a Naciones Unidas. La página de descarga ofrece archivos TEI, bitextos por pares, un subcorpus 6-way y conjuntos de evaluación separados. Fuentes oficiales: https://www.un.org/dgacm/en/content/uncorpus y https://www.un.org/dgacm/en/content/uncorpus/download
- El UN Corpus es candidato válido para supervisión de traducción en esos seis idiomas, pero no cubre las 30 lenguas ni las 97 variantes. No se descargó ni incorporó en este sondeo.
- Siguiente paso: resolver la ejecución activa y después implementar ingestión privada del corpus UN con hashes, IDs de documento/frase, dirección lingüística, alineación, atribución y splits oficiales; continuar adquisición para cubrir brechas restantes. Mantener la puerta estricta de nueve tareas hasta tener supervisión válida por tarea y cobertura real.


## Cambio operativo — puerta estricta de nueve tareas

Commit: `1ea1cd18e6f679e3dbf38dafa080701eede19b95`.

Se sustituyó el workflow anterior, que entrenaba automáticamente siete objetivos proxy, por un workflow de entrenamiento completo con puerta cerrada:

- Nombre: `DATA-30 shared neural engine — gated nine-task training`.
- Primero instala dependencias y ejecuta todas las pruebas.
- Exige un dataset privado en `2/.private-training-corpus/neural-engine/nine-task/train.jsonl`.
- Ejecuta el auditor de nueve tareas antes de entrenar.
- Si la auditoría pasa, invoca el motor sin `--allow-task-subset`, exige cobertura de tags y entrena las nueve tareas en el mismo modelo compartido.
- Comprueba que el checkpoint exista y que el modo registrado sea `shared-parameter-multitask`; publica evidencia/checkpoint como artefacto privado por 14 días y elimina los datos locales al terminar.
- Si falta el dataset o falla una puerta, el workflow se detiene antes de actualizar pesos. No sustituye silenciosamente las tareas faltantes con los siete proxies.

### Qué se corrigió y qué no está resuelto todavía

**Corregido:** la automatización ya no presenta el entrenamiento de siete proxies como la ruta principal ni permite que una ejecución parcial se confunda con el entrenamiento de las nueve tareas.

**Bloqueo real restante:** el JSONL privado de nueve tareas aún no existe en la ruta requerida. Por eso este cambio no descarga corpus, no inventa supervisión y no afirma que el motor haya aprendido. La siguiente labor necesaria es implementar y ejecutar ingestores reproducibles de fuentes admitidas (por ejemplo, UN Parallel Corpus para sus seis idiomas, UD por treebank autorizado y recursos semánticos individuales con licencia verificada), y construir ejemplos con anotaciones reales. Estas fuentes no garantizan por sí solas 30 idiomas/97 variantes.

### Límites de la auditoría actual que deben cerrarse antes de considerar validación científica

- El auditor actual comprueba estructura/procedencia declarada y cobertura de tags, pero no verifica criptográficamente la fuente original ni puede probar por sí solo que una anotación marcada `verified` haya sido revisada por una persona competente.
- El archivo de entrada de entrenamiento es `train`-only; todavía falta un contrato reproducible para cargar y evaluar conjuntos independientes `validation` y `test`, con separación por documento/fuente y métricas por tarea, idioma y variante.
- El motor actual usa una arquitectura compacta de predicción de tokens para todas las tareas. Que las nueve etiquetas entren en el plan compartido no demuestra que las cabezas/objetivos sean adecuados para cada tarea. Antes de declarar habilidades desarrolladas, hay que añadir objetivos y decodificadores específicos para clasificación de idioma/variante, análisis morfológico, análisis sintáctico, relaciones semánticas, contexto, QA con evidencia, generación y traducción, y evaluarlos con métricas adecuadas.
- El workflow verifica que las nueve tareas estén activas en el checkpoint/log, pero eso acredita ejecución técnica, no competencia lingüística.

**Estado después del cambio:** ruta de lanzamiento de nueve tareas configurada y protegida; dataset real de nueve tareas, ingestión, evaluación independiente y validación de calidad siguen pendientes. No se ha declarado ningún entrenamiento nuevo como completado.


### Ejecución creada por la nueva puerta

- Run nuevo: `47638939755` — [ver ejecución en GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638939755).
- Evento: push del workflow actualizado; commit del workflow `1ea1cd18e6f679e3dbf38dafa080701eede19b95`.
- Estado observado: `pending`. Está encolado porque el run previo `47638027343` todavía figura `in_progress`; la concurrencia está configurada para no cancelar el anterior.
- Este run nuevo solo podrá llegar al entrenamiento si el dataset privado de nueve tareas existe y supera la auditoría. Si falta, terminará como bloqueado antes de modificar pesos.
- La documentación de este estado quedó actualizada en el commit `432f0d939f9fd774ffcce4af20273f532dd5e70d`.


## Actualización posterior — lote externo y estado del workflow conjunto (2026-12-06, hora São Paulo)

La sección histórica que informa que no había adquisición ni entrenamiento corresponde a los runs anteriores consignados arriba. En una tanda posterior, documentada en [DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md](DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md), quedaron confirmadas estas adquisiciones:
- Tatoeba CC0: 86.963 frases originales, 20/30 idiomas base.
- Wikidata Lexemes CC0: 10.568 train / 345 dev / 666 test, 30/30 idiomas base para morfología.
- Wikidata estructurado CC0: 870 relaciones, 29/30 idiomas; noruego con fallo temporal HTTP 502.
- UN Parallel Corpus: 2.000 alineaciones muestreadas y 60.000 ejemplos de entrenamiento en 30 direcciones entre seis idiomas oficiales, preservando evaluación oficial separada.

La importación de tags BCP-47 exactos, PD Text Corpus y Midvash estaba en curso. El run experimental de preentrenamiento conjunto [47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295) seguía esperando siete artefactos same-branch. No se confirmó construcción del dataset mixto, actualización de pesos ni checkpoint. Los resultados no demuestran aún 30/30 cobertura de tareas ni 97/97 variantes.

Se confirma además que la limitación arquitectónica descrita en DATA-223 sigue vigente: la pérdida del motor v0.1 continúa siendo genérica; no hay evidencia de nueve objetivos especializados ni evaluación independiente de comprensión/razonamiento.


## Revalidación tras nueva arquitectura experimental v0.2

La corrida estricta [47724975791](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47724975791) terminó en `success`: 1.344 pruebas aprobadas, 0 fallidas, incluyendo v0.2 y la regresión de rutas de publicación. Esta suite prueba código y entrenamiento unitario con fixtures sintéticos explícitamente segregados; no demuestra aprendizaje del corpus ni produce un checkpoint real de DATA-30. El entrenamiento mixto de datos seguía bloqueado por el artefacto PD Text Corpus ausente, y no se confirmó actualización de pesos.

## Estado de adquisiciones y entrenamiento actualizado — 2026-12-07 UTC

Se publicó el corpus de literatura clásica CC0/PD: 92 libros, 2.436.333 palabras, 35 tags exactos y 27 idiomas base; artefacto 16018479183, run 47725952580. Es una adquisición de texto en staging y **no se conectó al entrenador**, no tiene splits ni checkpoint. Los idiomas base ausentes en esta fuente son da/id/ro.

También terminó la adquisición PD Text Corpus: run 47724838958, artefacto 16019531918, siete ediciones y ejemplos por ocho etiquetas de tarea; la utilidad de esas etiquetas y el aislamiento de los splits por fuente/obra siguen pendientes de auditoría. No se integra todavía al entrenamiento.

La validación estricta de código [47725952508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47725952508) terminó `success` con **1.349 pruebas aprobadas y 0 fallidas**. Este resultado es de software y fixtures unitarios; no equivale a un entrenamiento de corpus real. El motor v0.2 sigue siendo experimental y no está conectado al preentrenamiento mixto.
