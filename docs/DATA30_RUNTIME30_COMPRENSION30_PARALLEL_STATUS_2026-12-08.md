# DATA-30 + RUNTIME-30 + COMPRENSIÓN-30 — Seguimiento paralelo (2026-12-08)

## Objetivo operativo

Continuar en paralelo la adquisición/preparación de corpus autorizados (DATA-30), el entrenamiento y la inferencia propios (RUNTIME-30), y los adaptadores/evaluación narrativa (COMPRENSIÓN-30), manteniendo procedencia, licencias, privacidad y pruebas reproducibles.

## Estado observado en GitHub Actions

| Ejecución | Estado observado | Evidencia |
|---|---|---|
| Área 3 — calidad literaria | Éxito | Run 47962780729, commit `5cffdb02e4f637b6d7a098a20b833441ecf03078` |
| Integración Área 2 → Área 3 | Éxito | Run 47962780711 terminó correctamente |
| Integración transversal 1–2–3 | Éxito | Run #47963465224, commit `5e5dcb8`: job completado `success`; Área 1 2.445 + 9 pruebas, Área 2 1.315, Área 3 2.985 y 34 pruebas de integración transversal; 6.788 aprobadas, 0 fallos, 0 canceladas y 0 omitidas en los resúmenes de suite |
| Integración Área 2 → Área 3 | Éxito | Run #47963465169, commit `5e5dcb8`; suites de Área 2 y Área 3, auditorías y pruebas reales de integración completadas con `success`; `fail 0` en las suites consultadas |
| Entrenamiento multitarea COMPRENSIÓN-30 | Éxito técnico con weak labels; sin corpus externo | Run #47963465091: 2.985 pruebas aprobadas; 3.656 ejemplos train, 1.496 calibración, 10.368 evaluación, `externalExamples=0`; informe publicado |
| Adquisición y entrenamiento privado RUNTIME-30 | Éxito en rama de trabajo; main aún requiere verificación | Run 47959191464, rama `work/runtime30-add-portuguese-public-domain-work-2026-12-07`, commit `6d5890d` |

La ejecución de calidad del Área 3 ya ha pasado después de que main incorporara los metadatos `title` y `authorOrRightsholder` requeridos en el manifiesto de derechos (commit `f7245394...`). Una propuesta duplicada de esa misma corrección se cerró para evitar mantener dos cambios equivalentes.

## Registro de fuentes autorizadas revisado

La allowlist versionada `1/data/external-corpus/authorized-literature-sources-v1.json` contiene 141 entradas candidatas: 31 archivos de sentence-collector CC0 de Common Voice, 102 obras de la colección CC0 con comprobación individual de dominio público, 7 obras de Project Gutenberg y 1 escaneo público indonesio. Las 30 lenguas base tienen al menos dos entradas registradas. Este recuento describe fuentes autorizadas en el manifiesto, NO obras ya descargadas, texto validado, ejemplos admitidos ni entrenamiento completado.

El commit `95e5e9a8` endurece el workflow privado de COMPRENSIÓN-30: no permite informar éxito de entrenamiento externo si faltan ejemplos reales de train y test, evaluación externa y al menos dos obras distintas revisadas en derechos.

## Entrenamiento real verificado en rama de trabajo

El run #47959191464 terminó `success` y sus logs completos fueron recuperados. En esa ejecución se observaron 144 fuentes individualmente permitidas adquiridas y validadas en 30 idiomas base; 1.665.170 puntos de código muestreados; 1.247.148 ejemplos de entrenamiento neuronal; dos épocas; pérdida final 3,478640745 y NLL de holdout 3,593680952 con 415.766 ejemplos. El motor neuronal reportó `neuralModelTrained=true`. El motor especialista procesó 1.728 documentos en nueve capas: morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, modismos y ambigüedad. Se generaron perfiles/checkpoints locales temporales; los logs confirman que el texto original no se persistió ni subió.

**Límite crítico:** el almacenamiento privado no estaba configurado: `RUNTIME30_CHECKPOINT_STORE_URL`, `RUNTIME30_CHECKPOINT_STORE_TOKEN` y `RUNTIME30_CHECKPOINT_ENCRYPTION_KEY` estaban vacíos. El job lo declara expresamente y no reclama persistencia incremental. No hay artefactos publicados; el checkpoint de 45.853.489 bytes y los otros outputs quedaron en el directorio temporal del runner y se eliminaron al finalizar. Este entrenamiento real ocurrió en una rama de trabajo y no demuestra todavía que los resultados estén integrados en `main`.

El mismo informe registra `variantTrainingStatus=not-trained-separately` e `independentGoldValidation=false`: las 97 variantes no han sido entrenadas/evaluadas independientemente y no hay validación gold independiente. Los 30 idiomas base sí estuvieron en el entrenamiento, pero esto no equivale a comprensión demostrada.

El run #47960493717 sigue apareciendo `in_progress` sin actualización posterior y sin logs recuperables (`BlobNotFound`); no se debe confundir con el run exitoso anterior ni declarar que haya finalizado.

La ejecución #47960712393 acabó en `failure` con la matriz macOS cancelada; los jobs Ubuntu y Windows y el preflight de TypeScript terminaron `success`. La causa del estado global requiere revisar el detalle del run, no atribuirla a un error de adquisición.

- La integración Área 2 → Área 3 más reciente (#47963465169) terminó correctamente: las suites unitarias de Área 2 y Área 3 y las pruebas reales Área 2 → Área 3 reportaron `success` y `fail 0`. Su éxito valida contratos y comportamiento probado, no acredita adquisición externa nueva.
- Las pruebas sintéticas y las auditorías de contratos no se contabilizan como corpus real ni como comprensión demostrada.

## Evidencia que todavía falta

- RUNTIME-30 #47960493717 terminó `completed / success` en `main` a las 01:39:03 UTC. Los logs se recuperaron y confirmaron 141/141 fuentes adquiridas/validadas y 141/141 validaciones de runtime, sin fallos. El checkpoint se generó temporalmente y se eliminó; no se configuró persistencia remota.
- El workflow transversal #47962780809 fue cancelado por GitHub después de que los logs registraran suites de Área 1 y Área 2 aprobadas y 34/34 pruebas reales de integración aprobadas. No se marca como éxito global. La ejecución #47963465224 terminó `completed / success` en el commit `5e5dcb8`. Los logs reportan Área 1 2.445 + 9 pruebas, Área 2 1.315, Área 3 2.985 y 34 pruebas de integración transversal: 6.788 aprobadas y cero fallos. Las suites validan contratos y código; las fixtures originales/sintéticas permanecen explícitamente diferenciadas de corpus humano externo.
- La integración Área 2 → Área 3 #47963465169 finalizó `success` el 2026-12-08 01:34:56 UTC.
- COMPRENSIÓN-30 #47963465091 terminó su entrenamiento multitarea con 3.656 ejemplos de train, 1.496 de calibración y 10.368 de evaluación; el informe declara `externalExamples=0`. Es un entrenamiento técnico con weak labels, no entrenamiento con corpus externo autorizado ni gold humano. El workflow aprobó 2.985 pruebas y publicó un informe agregado.
- El run #47959191464 es evidencia histórica de entrenamiento externo en una rama de trabajo (144 fuentes). La evidencia más reciente y directamente integrada en `main` es #47960493717 (141 fuentes, 30 idiomas base). Ninguno de los dos runs dejó checkpoints persistentes.
- No existe persistencia durable del checkpoint ni recuperación incremental verificada. En #47960493717 los tres secretos de almacén privado estaban vacíos; el job completó entrenamiento desde cero y eliminó el directorio temporal.
- La cobertura de 30 idiomas base en ese entrenamiento no demuestra entrenamiento independiente de las 97 variantes ni validación gold humana independiente.
- Las pruebas sintéticas, weak labels y auditorías de contratos no se contabilizan como corpus externo real ni como gold humano.

## Restricción de custodia

No editar ni fusionar archivos de `2/` mientras siga pendiente el handoff explícito de custodia DATA-30. Continuar únicamente con auditoría, pruebas de integración y trabajo independiente en las otras áreas, sin interferir con los colaboradores activos.

## Próximos pasos

1. Configurar los tres secretos del almacén privado cifrado y ejecutar pull → entrenamiento → push → pull de verificación, sin exponer claves ni checkpoints.
2. Integrar el entrenamiento real exitoso desde la rama de trabajo mediante PR revisada, sin sobrescribir cambios ajenos.
3. Diagnosticar el run #47960493717 estancado y conservar el éxito de integración transversal #47963465224 como evidencia de contratos/pruebas, no como entrenamiento externo.
4. Incorporar corpus externo autorizado y validación independiente gold a COMPRENSIÓN-30; completar métricas por idioma y particiones separadas para las 97 variantes.
5. Resolver la persistencia con los secretos de almacenamiento configurados por el propietario y verificar pull → entrenamiento → push → pull.
6. Mantener corpus reales, sintéticos, weak-label y gold humano separados; documentar cada resultado medido.


## Actualización de seguimiento — 2026-12-08 01:37 UTC

- #47963465169: `completed / success`; la suite de Área 2→3 terminó sin fallos y la auditoría de 30 idiomas/97 variantes pasó. Esto no equivale a 97 modelos entrenados independientemente.
- #47963465224: al último sondeo, seguía `in_progress`; el único job había completado compilaciones, auditorías y suites de Áreas 1 y 2, y había avanzado por la suite de Área 3 hasta la limpieza final. El estado de la ejecución no se declara exitoso hasta que GitHub publique `completed / success`.
- #47960493717: terminó `completed / success` en `main` a las 01:39:03 UTC; los logs ya son recuperables y confirman adquisición/validación completa de 141 fuentes y entrenamiento real en 30 idiomas. El checkpoint temporal fue borrado por limpieza al no existir secretos de persistencia.
- COMPRENSIÓN-30 #47963465091: el artefacto `comprension30-neural-training-report` (7.940 bytes) está disponible hasta 2026-12-22; el informe sigue declarando `externalExamples=0`, por lo que sus métricas pertenecen a weak labels y no a corpus externo.
- La rama histórica `work/runtime30-add-portuguese-public-domain-work-2026-12-07` tiene 44 commits exclusivos y está 56 commits detrás de `main`; no se fusiona automáticamente. Requiere una PR de integración revisada por su divergencia.
- Esta actualización solo modifica esta bitácora en la PR documental #509; no modifica `2/` ni datos privados.


### Cierre de integración transversal — 2026-12-08 01:37 UTC

- Run #47963465224: `completed / success`.
- Suites: Área 1 = 2.445 + 9; Área 2 = 1.315; Área 3 = 2.985; integración transversal = 34. Total agregado = 6.788 aprobadas, 0 fallos, 0 canceladas y 0 omitidas.
- La suite de integración confirma el paso de textos canónicos de RUNTIME-30 a los analizadores de contexto de COMPRENSIÓN-30 para los 30 idiomas base y preserva el estado de revisión/ambigüedad. No demuestra que se hayan entrenado las 97 variantes ni sustituye una validación gold humana.
- El pipeline privado RUNTIME-30 #47960493717 es una ejecución separada de entrenamiento real con corpus autorizados, completada en `main`; no debe confundirse con las pruebas de integración transversal.


## Actualización operativa — 2026-12-08 01:39 UTC

- Revalidado el inventario de `main`: 141 registros de fuentes, con 30 valores distintos de `languageBase`. Distribución: en 15, zh 9, es 8, pt 8, fr 7, de 7, ja 6, it 5, ko 5, ar 4, ru 4, nl 4, hi 4, bn 4, ur 4, pl 4, fa 4, vi 4, he 4, uk 4, th 4, ta 4, sv 3, cs 3, no 3, tr 2, id 2, el 2, ro 2, da 2. Esto acredita amplitud del inventario, no descarga ni entrenamiento de cada registro.
- Se mantiene la distinción entre inventario `main` (141) y la ejecución de entrenamiento real previa en rama de trabajo (144). No se fuerza equivalencia ni se atribuye a `main` el resultado de esa rama.
- Reconsultado #47960493717: continúa `in_progress`, sin cambio desde `2026-12-08T01:12:01Z`; el job 147121310263 sigue en el paso de adquisición/recuperación de checkpoints. La recuperación de logs vuelve a responder `BlobNotFound`; el run no publica artefactos. No se cancela mientras no haya un estado terminal.
- La rama `work/runtime30-add-portuguese-public-domain-work-2026-12-07` ahora aparece divergida: 44 commits por delante y 54 por detrás de `main`. Se bloquea la fusión directa; antes se requiere revisión por commit y selección de cambios sin pisar trabajo concurrente.
- El módulo `runtime30-private-checkpoint-store.mjs` cifra los bundles con AES-256-GCM y verifica que el destino GitHub sea privado, pero la ejecución sigue sin demostrar un ciclo durable pull → train → push → pull. La configuración de secretos no se puede inspeccionar mediante la integración disponible ni inferir a partir de logs vacíos. El propietario debe configurarlos en Settings → Secrets and variables → Actions; GitHub cifra los secretos antes de almacenarlos y exige permisos adecuados para su creación mediante API.
- Esta actualización es documental en la PR #509; no modifica carpetas `1/`, `2/` o `3/`, ni datos privados.


## Actualización crítica de entrenamiento real — 2026-12-08 01:39 UTC (verificación posterior)

- Run #47960493717 terminó `completed / success` en `main` (SHA `35617cd0b31a9e976d8aba3062a581cd6e1156ec`). Los logs contienen 141 eventos de adquisición/validación y 141 validaciones de consumo por runtime; cero fallos en ambos pasos.
- Se adquirieron las 141 fuentes exactas de la allowlist de `main`, con 30 idiomas base. Entrenamiento estadístico: 1.692 registros/documentos; red neuronal: 1.220.184 ejemplos, 2 épocas, pérdida final 3,4875174424, holdout de 406.778 ejemplos y NLL 3,6203947406; motor especialista: 1.692 documentos en nueve capas y 30 idiomas.
- El entrenamiento especialista es autosupervisado/distribucional. No se interpreta como etiquetas gold ni como comprensión demostrada.
- El informe final marca `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=true` e `independentGoldValidation=false`.
- El job confirma que las tres variables de almacenamiento privado estaban vacías; creó un bundle temporal de 45.695.069 bytes y lo borró durante limpieza. No hay checkpoint durable ni reanudación incremental. Próxima acción: configurar los tres secretos en GitHub y verificar un ciclo completo pull → train → push → pull; no introducir secretos en el repositorio ni en el chat.
- RUNTIME-30 no entrena por separado las 97 variantes: todos los documentos se asignaron a los 30 perfiles base. Las variantes requieren datos regionales y evaluaciones independientes.
- COMPRENSIÓN-30 #47963465091 continúa siendo entrenamiento con weak labels (`externalExamples=0`), aunque sus 2.985 pruebas pasaron. El workflow privado externo ya existe y exige un paquete DATA-30 revisado por derechos/privacidad, manifiesto de secuencias y runner privado; no se activa hasta el handoff de custodia de Área 2.
- La ejecución transversal #47963465224 terminó `success`: 6.788 pruebas aprobadas y cero fallos.
- No modificar `2/` hasta el handoff explícito de su responsable. Continuar en paralelo en Áreas 1 y 3 sin invadir su custodia.


### Corrección de estado — ejecución #47960493717

La nota anterior de estado `in_progress`/`BlobNotFound` quedó supersedida cuando el job terminó y GitHub publicó los logs. El estado final es `completed / success`; los logs recuperados confirman adquisición y validación de 141 fuentes, entrenamiento neuronal de 1.220.184 ejemplos y nueve capas especialistas sobre 1.692 documentos. La limitación vigente es la ausencia de persistencia remota, no la ausencia de entrenamiento.


## Verificación posterior a la documentación — 2026-12-08 01:41 UTC

- Tras registrar el resultado en `1/ESTADO_Y_PROGRESO.md`, el workflow [#47964549121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47964549121) terminó `completed / success`.
- La suite de Área 1 reportó 358 pruebas aprobadas y 0 fallos; las guardas de política/licencias reportaron 9 aprobadas y 0 fallos. No se abrió una nueva ejecución de entrenamiento, por lo que estas pruebas no alteran las métricas del run #47960493717.
- COMPRENSIÓN-30 conserva el workflow privado externo con gates de handoff DATA-30, privacidad, secuencias y runner privado. La ruta no se activa a partir del simple inventario de fuentes de RUNTIME-30 ni convierte sus checkpoints temporales en paquete narrativo.
- PR documental #509 permanece abierta y en borrador; el último commit de esta actualización es el que contiene esta bitácora.
