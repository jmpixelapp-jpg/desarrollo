## 2026-12-18 — DATA-30: reserva de rasgos entre capítulos

- Se amplió la selección estratificada: además de alternar las cuatro regiones de cada documento, reserva primero al menos un rasgo por documento de contexto cuando el límite de rasgos lo permite.
- Los grupos de selección ahora son documento × región narrativa; los rasgos publican `documentIndexes` y `positionBuckets` para auditar cobertura por capítulo y posición.
- Se añadió una regresión con dos capítulos largos, presupuestos limitados y ocho rasgos; exige representación de ambos documentos.
- Actualizados el generador, su test, DATA_209 y esta bitácora. Cambios exclusivamente en `2/`.
- Validación honesta: el test está añadido, pero no ejecutado; suite, build, benchmark, CI y entrenamiento no están confirmados. No se declara memoria narrativa ni comprensión de acontecimientos: la bolsa de rasgos sigue perdiendo el orden fino y las relaciones semánticas.
 
## 2026-12-18 — DATA-30: selección de rasgos equilibrada por posición narrativa

- Se detectó que, aunque el muestreo conserva ventanas de principio a fin, el corte global de los 512 rasgos por frecuencia podía favorecer patrones repetidos y excluir rasgos raros de apertura o desenlace.
- `buildFeatureBag` ahora agrupa conteos por cuatro regiones posicionales, reserva rasgos mediante selección round-robin entre regiones y completa la capacidad restante por frecuencia global.
- Cada rasgo expone `positionBuckets` para auditar de qué regiones procede; `id` y `weight` permanecen compatibles con la capa de embeddings existente.
- Se añadió regresión con documento de cuatro regiones, presupuesto 256 y ocho rasgos; exige cobertura de las cuatro regiones. Actualizados generador, tests, DATA_209 y bitácora. Cambios exclusivamente en `2/`.
- Validación: no se ejecutó la suite del repositorio, build, benchmark ni entrenamiento. La prueba nueva está añadida pero aún no ejecutada. No se atribuye mejora de comprensión ni de calidad de generación; el cambio solo protege diversidad posicional de rasgos.
 
## 2026-12-18 — DATA-30: cobertura de principio a fin con presupuestos pequeños de contexto

- Se detectó que `sampleWindows` calculaba el número de ventanas como `floor(maximum / 256)`. Para presupuestos de 256–511 puntos de código asignados a un documento, esto producía una sola ventana central y podía excluir el inicio y el desenlace.
- Se cambió la selección a hasta cuatro ventanas distribuidas por todo el documento. El presupuesto se reparte entre las ventanas sin solapamiento y se aprovecha por completo, incluso con presupuestos pequeños.
- Se expuso `sampleNarrativeContextWindows` como función determinista de inspección y se añadieron pruebas con presupuestos 4, 64, 255, 256 y 511: cobertura de ambos extremos, ausencia de solapamiento y uso exacto del presupuesto.
- Cambios solo en `2/`: generador, tests, DATA_209 y bitácora.
- Límite: mejora la cobertura posicional del contexto, no demuestra comprensión de relaciones entre fragmentos. No se ejecutó la suite del repositorio, entrenamiento ni evaluación en historias no vistas. Los artefactos anteriores requieren reentrenamiento para medir el efecto.
- Smoke test aislado ejecutado con Node v22.16.0: presupuestos 4, 64, 255, 256 y 511 consumieron exactamente sus puntos de código; las ventanas cubrieron ambos extremos del documento, no se solaparon y respetaron el máximo. Este smoke test valida la lógica de ventanas, no la suite del proyecto ni el encoder compilado.

## 2026-12-18 — DATA-30: índice de anclas narrativas por capítulo y revisión

- El recuperador agrupaba las anclas recorriendo y filtrando la lista completa una vez por documento. Se sustituyó ese patrón por un índice construido en una pasada y consultado mediante clave compuesta `documentId + revision`.
- La revisión se conserva en la clave para evitar mezclar señales de distintas versiones del mismo documento. El cálculo de solapamiento de offsets y el ranking de candidatos permanecen sin cambios.
- Se añadió una regresión con anclas de entidad y antecedente pronominal en dos capítulos distintos; verifica que el tipo y los contadores de anclas soportadas/no confirmadas permanezcan en el capítulo correcto.
- Actualizada la documentación DATA_209. Cambios solo en `2/`.
- Alcance: optimización algorítmica del índice de anclas; no hay benchmark de corpus real, ejecución de la suite, entrenamiento nuevo ni evidencia de mejora de Recall/MRR. No demuestra comprensión semántica. La validación CI del HEAD resultante queda pendiente.

## 2026-12-17 — DATA-30: caché BPE trazable, adquisición CC0 y codificación incremental

- El runner nativo comparte una única codificación de la partición de entrenamiento entre MLP y Transformer, y una codificación del test propio entre evaluaciones globales y agrupadas. La reducción de ocho recorridos estructurales a dos se documenta como ahorro de trabajo repetido, no como porcentaje de aceleración medido.
- El codificador BPE aplica las fusiones mediante una cola de prioridad por rango y posición. Cada combinación actualiza solo las vecindades afectadas; la prueba compara IDs exactos con el algoritmo secuencial de referencia, incluidos más de 100 merges y pares solapados.
- La caché y la huella del checkpoint quedan ligadas a la identidad de cada documento: ID de documento y registro de origen, fuente, versión, licencia, hash, procedencia y límite de muestras. También se validan el rango de los IDs BPE y la suma de longitudes UTF-8.
- El wrapper `train:wikisource-native` intenta adquirir automáticamente el export oficial Tatoeba CC0 de la fecha UTC actual cuando no existe un snapshot preparado. El texto se guarda fuera del repositorio con permisos `0700`; el export general CC-BY no se usa como sustituto. Si falla, se registra una advertencia y se recurre a otras fuentes autorizadas disponibles.
- Los recibos diferencian documentos preparados de documentos admitidos. IndicCorpV2 exige además que los subtotales por idioma concilien con el total preparado; la evidencia del optimizador sigue siendo independiente y demuestra consumo, no solo adquisición.
- Validación del commit de código `8fb97535fac28b61d1f8af401a56ddda1b111509`: Área 2–3 [run 50036669063](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50036669063) SUCCESS; integración transversal [run 50036669023](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50036669023) SUCCESS. En el transversal, la suite de Área 2 registró 1.678 pruebas aprobadas y 0 fallos; también pasaron las suites restantes y las integraciones.
- No se ejecutó un entrenamiento BPE nuevo con corpus públicos descargados en esta tanda. La adquisición automática está integrada y probada por contrato, pero la descarga y el recibo de consumo real siguen pendientes. Tampoco se afirma comprensión semántica, calidad humana ni elegibilidad de producción.
- Próximo paso verificable: ejecutar el runner con acceso de red, conservar los checkpoints privados, registrar documentos y muestras realmente consumidos por cada optimizador y comparar bits por byte/perplejidad sobre el mismo fingerprint de holdout propio.

## 2026-12-16 — DATA-30: continuación incremental real de MLP y Transformer BPE

- Se identificó una limitación del flujo persistente: después de guardar un checkpoint con tres épocas, una nueva invocación volvía a fijar el objetivo en tres y no podía ejecutar más optimización. La validación estricta evitaba contar trabajo ficticio, pero faltaba un mecanismo para continuar de forma incremental.
- Se incorporó `DATA30_INDICCORP_BPE_EPOCHS`, entero entre 1 y 100, como objetivo acumulado de épocas. El entrenador aplica el mismo objetivo al MLP BPE y al Transformer BPE; la huella de entrenamiento excluye deliberadamente el número de épocas, por lo que un checkpoint compatible puede continuar con un objetivo superior.
- El ejecutor aislado transmite el valor al proceso de entrenamiento y verifica que ambos modelos alcancen exactamente ese objetivo y hayan ejecutado al menos una época en la invocación actual.
- La prueba de reanudación se amplió: entrena tres épocas, restaura el checkpoint y continúa hasta seis; compara los pesos y el historial de pérdidas con una ejecución ininterrumpida de seis épocas para ambas arquitecturas.
- Para usarlo: conservar los artefactos con `DATA30_INDICCORP_ARTIFACT_DIR`; primera ejecución con el objetivo predeterminado de 3; siguiente ejecución con `DATA30_INDICCORP_BPE_EPOCHS=6`. El valor es acumulado, no “épocas adicionales”. No se debe repetir el objetivo 3 cuando el checkpoint ya alcanzó 3.
- No se ejecutó entrenamiento real en este entorno. El cambio habilita y prueba en código la continuación reproducible; el consumo de IndicCorpV2 y el avance de métricas deben confirmarse en la ejecución del usuario/CI con el corpus preparado.

## 2026-12-16 — DATA-30: exigir épocas realmente ejecutadas en cada invocación

- La auditoría de reanudación encontró que un checkpoint BPE con `nextEpoch=3` podía restaurarse con objetivo de tres épocas, no ejecutar ningún paso adicional y aun así superar el recibo que solo comprobaba `completedEpochs=3`.
- El ejecutor IndicCorpV2 ahora exige `resumedFromEpoch < completedEpochs` para ambos optimizadores BPE. Si un checkpoint ya completó las tres épocas, la invocación no se presenta como un nuevo entrenamiento completado; debe iniciarse una ejecución limpia o definirse explícitamente una política de continuación con más épocas.
- El recibo publica `epochsTrainedThisRun = completedEpochs - resumedFromEpoch` por separado para MLP y Transformer. Esto permite distinguir el historial total restaurado del trabajo efectuado en la ejecución actual.
- Se amplió la prueba contractual para exigir el límite estricto y los dos contadores de épocas de esta ejecución.
- No se ejecutó entrenamiento en esta modificación. Es una corrección del criterio de evidencia: evita contar como trabajo nuevo una restauración que no realizó pasos de optimización.

## 2026-12-16 — DATA-30: precisión del recibo de persistencia de checkpoints IndicCorpV2

- Auditoría del ejecutor detectó que `resumableCheckpointsEnabled: true` podía interpretarse como persistencia entre ejecuciones incluso cuando no se configuraba `DATA30_INDICCORP_ARTIFACT_DIR` y el directorio temporal se eliminaba al finalizar.
- Se sustituyó por dos hechos distintos: `checkpointsWrittenDuringRun: true` y `checkpointsRetainedForResume: Boolean(retainedDirectory)`. El recibo ya distingue escritura durante la ejecución de conservación efectiva para reanudar posteriormente.
- Se corrigió también el comentario inicial del ejecutor, que todavía describía únicamente el flujo temporal aunque ya existía la opción de almacenamiento persistente.
- La prueba contractual ahora exige ambos campos y prohíbe volver a emitir el indicador ambiguo.
- No se ejecutó entrenamiento nuevo. Esta mejora corrige la semántica de evidencia y evita contabilizar checkpoints temporales como capacidad de reanudación persistente.

## 2026-12-16 — DATA-30: recibo de reanudación y distribución IndicCorpV2 por idioma

- Se endureció el ejecutor aislado de IndicCorpV2: el recibo solo acepta los modelos BPE MLP y Transformer cuando ambos declaran checkpointing activo, tres épocas completadas, una época de reanudación válida y una huella SHA-256 del entrenamiento.
- El recibo agregado conserva `completedEpochs`, `resumedFromEpoch` y `checkpointFingerprint` para cada arquitectura. Esto permite distinguir una ejecución desde cero de una continuación desde un checkpoint, sin exponer parámetros ni textos.
- Se incorporó al recibo la distribución `samplesByLanguageAndSource` de cada arquitectura. Se comprueba que Bengali, Hindi, Tamil y Urdu recibieron muestras de IndicCorpV2 en ambos modelos, además de verificar las cuotas agregadas por idioma y fuente.
- Estas comprobaciones se aplican al recibo del ejecutor y no convierten los resultados en prueba de comprensión lingüística; solo prueban consumo y continuidad de entrenamiento.
- Se ampliaron las pruebas contractuales para impedir que se quite silenciosamente la validación o se omitan los mapas de consumo por idioma/fuente.
- Pendiente: ejecutar el comando de entrenamiento con IndicCorpV2 en un entorno con Node y corpus preparado; el acceso GitHub utilizado para esta tanda no ejecuta el entrenamiento ni conserva checkpoints locales. CI de la nueva revisión aún pendiente.

## 2026-12-16 — DATA-30: conservar artefactos privados y checkpoints reanudables de IndicCorpV2

- El ejecutor aislado `train:indiccorp-v2` ahora admite `DATA30_INDICCORP_ARTIFACT_DIR` para guardar los modelos y reportes fuera del repositorio en una ubicación privada elegida por el operador.
- Los checkpoints reanudables se escriben en el subdirectorio `checkpoints/` mediante `DATA30_NEURAL_CHECKPOINT_DIR`; antes se dependía de la ruta predeterminada dentro del workspace y el directorio de artefactos temporal se eliminaba al terminar.
- Sin la variable nueva, se conserva el comportamiento anterior: directorio temporal con permisos privados y eliminación automática. Con ella, el directorio y los checkpoints permanecen para una ejecución posterior.
- La ruta persistente pasa por la validación de almacenamiento privado del entrenador (directorio real, fuera del repositorio y permisos restrictivos); el ejecutor rechaza que la ruta final sea un enlace simbólico.
- El recibo agregado indica `artifactsRetained` y `resumableCheckpointsEnabled`; no publica textos, IDs de documentos ni la ruta local.
- Prueba estática/contractual añadida para la configuración persistente, la ruta de checkpoints y la limpieza condicional. CI de este commit pendiente; no se afirma entrenamiento IndicCorpV2 real en esta tanda.

**Uso en PowerShell (ruta local privada):**
```powershell
$env:DATA30_INDICCORP_ARTIFACT_DIR = "$env:LOCALAPPDATA\DATA30\indiccorp-v2"
npm --prefix 2 run train:indiccorp-v2
```

## 2026-12-04 — CI aprobada: DATA-30 → COMPRENSIÓN-30 y correcciones de límites

- Workflow Área 2→3 #47460481106 terminó success. Build independiente de carpetas 2 y 3, suite completa de Área 2, suite completa de Área 3 e integración real 2→3 aprobadas.
- La suite de Área 2 incluye la regresión de presupuestos simultáneos en antecedentes pronominales y el contrato actualizado `sourceDataFrameIndex` del informe Parquet simulado.
- Los pasos de adquisición externa permanecieron skipped; el test Parquet usó lectores/fetch simulados y metadatos, no descargó el shard ni leyó texto de obras.
- La ejecución transversal #47460481019 seguía en curso al registrar esta entrada; no se contabiliza como aprobada.
- Próximo paso: propagar el estado parcial completo a los consumidores editoriales y continuar pruebas de continuidad narrativa en Área 3.

## 2026-12-04 — DATA-30: reparar aserción del informe de metadatos Parquet

- La integración detectó una aserción que seguía leyendo `metadataSample.physicalRowIndex`, aunque el informe vigente expone `metadataSample.sourceDataFrameIndex`.
- Se corrigió el fixture de prueba para usar el nombre contractual vigente; no se amplió el alcance de lectura: la prueba sigue usando un lector simulado y solo valida metadatos, nunca contenido textual del shard.
- Commit: `54ba1a13de10d9d0a27c7009200ab3cc00a9ab34`. CI pendiente de repetición.

## 2026-12-04 — DATA-30: precisión de regresión de presupuestos simultáneos

- La primera ejecución detectó que el test buscaba el literal `maxMentions`, mientras que el mensaje público documentado comunica «alcanzó su límite». Se ajustó la aserción al contrato observable sin cambiar el comportamiento.
- La implementación conserva ambas causas; la regresión ahora verifica la redacción real del aviso.
- Commit de ajuste de test: `575f46eccbdd3783b96d77da3aecad7900abd26a`. CI pendiente de repetición.
  
## 2026-12-04 — DATA-30: no ocultar causas simultáneas de truncamiento pronominal

- `src/pronoun-antecedents.ts` conservaba el estado `partial` si el extractor de menciones nominales agotaba su presupuesto, pero cuando también se agotaba `maxAssessments` solo exponía una de las dos causas en `warnings` y `omissions`.
- Ahora agrega ambas causas y sus omisiones; el consumidor puede distinguir referencias pronominales no evaluadas de menciones nominales potencialmente omitidas.
- Regresión con 10.001 menciones nominales y dos referencias pronominales, con ambos presupuestos agotados en la misma ejecución.
- Commits: código `8de3769c12c6ef8b14a56c9694a51d5d93678bf3`; prueba `f4d82013ece9fcebd07ac721f15b364e1127f772`.
- CI pendiente.
- Próximo paso: propagar la procedencia y el alcance de los resultados parciales en adaptadores consumidores; no tratar resultados incompletos como ausencia de antecedente.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

## 2026-12-04 — armonización documental: desarrollo simultáneo de las tres áreas

- Decisión operativa: RUNTIME-30, DATA-30 y COMPRENSIÓN-30 se desarrollan simultáneamente. Los gates separados miden aceptación y disponibilidad de entradas; no bloquean el inicio ni la continuidad del trabajo independiente de otra carpeta.
- Se retiraron o marcaron como históricos los mandatos secuenciales que exigían cerrar RUNTIME-30 antes de DATA-30 o cerrar RUNTIME-30/DATA-30 antes de comenzar COMPRENSIÓN-30.
- Se alinearon arquitectura maestra, README raíz, AGENTS, prioridades de las tres carpetas, instrucciones IA, planes, estados, índices y documentos históricos de bloqueo.
- Política vinculante: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md). Arquitectura: [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).
- Dependencias: identificar contrato/DTO/snapshot concreto que falte, documentar su efecto acotado, desarrollar con contratos/fixtures propios claramente etiquetados, probar errores/límites y conectar cuando llegue la entrada real.
- No se rebajaron criterios de aceptación ni se convirtió fixture sintético en corpus humano/gold. La integración y aceptación con entradas reales siguen dependiendo de sus evidencias respectivas.
- Próximos pasos: (1) continuar implementación/pruebas en las tres carpetas en el mismo ciclo; (2) registrar dependencias exactas y responsables; (3) integrar progresivamente productores y consumidores; (4) auditar nuevos documentos operativos antes de añadir reglas que puedan contradecir la política transversal.



## 2026-12-03 — DATA-107, OBS-MIX-01 y DATA-109 (integración y CI final)

**DATA-107 integrado:** 30 notas propias asistidas por IA, una por idioma base. CI: 30/30 completas, 0 parciales, 0 discrepancias; 19.834 puntos de código, 18.906 grafemas, 6.661 unidades y 656 grafemas no resueltos. No humano/no gold.

**OBS-MIX-01 integrado:** observador 0.7.2 añade `mixedScriptUnits`, localización por unidad, excerpt y offsets UTF-16. CI [47124684230](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47124684230) y [47124684181](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47124684181), success; integración 2→3 16/16.

**DATA-109 integrado:** auditor global y CJK v5. CI sobre `434175ff5f34f6bd43c40068c9cb45251dacbd9e`: Área 2→3 [47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) y transversal [47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472), ambos success. Auditor: 2.989/2.989 completos, 0 parciales, 0 discrepancias; 973.074 puntos de código, 930.195 grafemas, 329.996 unidades, 46.124 grafemas no resueltos. Minero: 415 CJK; candidatos elegibles n-grama 43 e ICU whole-word 179 por canales independientes; holdout documental y cero inserción automática.

**Privacidad y puertas:** métricas agregadas sin texto, IDs ni hashes; Tatoeba/Common Voice solo entrenamiento auxiliar privado. Suplementos sintéticos/no humano/no gold. G-DATA-30/G-EXTRACT-30 siguen 0/30; interpretación de producto bloqueada. La prueba transversal de consumidor sintético es solo una comprobación técnica.

---
# Bitácora de desarrollo — Carpeta 2

## 2026-12-03 — OBS-MIX-01: detección local de mezcla de escrituras

**Objetivo:** ampliar la adquisición de señales de escritura para no limitar el diagnóstico de mezcla al documento completo.

**Archivos:** `src/source-surface-observations.ts`, `tests/source-surface-observations.test.mjs`, `docs/OBS_MIXED_SCRIPT_UNIT_OBSERVATIONS_0.1.0.md`, estado, plan, matriz y backlog.

**Implementación:** la versión 0.7.2 exporta `SourceMixedScriptUnitObservation` y `mixedScriptUnits`. Cruza las observaciones escalares con las unidades ortográficas existentes en orden, emite solo unidades con dos o más escrituras de letra conocidas, conserva offsets UTF-16 y fragmento literal, informa recuentos y transiciones. Excluye marcas heredadas, números, símbolos, espacios y puntuación.

**Regresiones:** una unidad Latin+Han con marca combinante tras un emoji y puntuación valida offsets exactos; una frase árabe seguida de palabra latina separada por espacio confirma que la mezcla global no se convierte en mezcla local ficticia.

**Limitaciones:** los rangos de escritura siguen siendo tablas internas parciales; una mezcla no implica error. El uso ortográfico habitual de varios scripts en japonés también puede aparecer. No se añadió corpus, no se afirma validación humana/gold y no se modifican RUNTIME-30/G-DATA-30/G-EXTRACT-30. CI pendiente en esta entrada.

**Rama:** `area2/data108-mixed-script-unit-observations`.


## 2026-12-03 — DATA-111: generador reproducible de cola CJK

- Se añade `scripts/build-cjk-residual-review-queue.mjs` para consumir el reporte completo de `mine-cjk-residual-candidates`.
- Une por superficie las propuestas del canal n-grama y del canal ICU whole-word, conserva evidencias separadas train/holdout y señala coincidencias entre canales.
- La salida omite `sourceFiles`, rutas, IDs, hashes y pasajes. No inserta automáticamente en el léxico, no aprueba candidatos y mantiene la interpretación bloqueada.
- CLI soporta `--input`, `--output`, `--no-write` y `--help`; escritura temporal seguida de rename.
- Añade pruebas para solapamientos, evidencia, privacidad, política, datos inválidos y ejecución CLI.
- Comando agregado: `npm run mine:cjk-residual-candidates:with-review-queue`. CI pendiente en esta entrada.
- Ficha: `docs/CJK_RESIDUAL_REVIEW_QUEUE.md`.

Este registro es acumulativo. No borrar entradas anteriores. Una entrada nueva se añade por cada tanda significativa y cada conjunto de cambios.
## 2026-12-02 — DATA-92: suplemento de 97 diarios originales en 30 idiomas y 97 tags

- **Contenido:** 97 diarios de dos párrafos, compuestos directamente para 30 tags base y 67 regionales. Tema: registro de intercambio comunitario de semillas y preservación explícita de datos que requieren confirmación.
- **Separación:** nuevo dataset `AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT`; no modifica los 1.940 escritos DATA-30 ni sus agregados.
- **Archivos:** `data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl`, `registry.json`, `scripts/prepare-original-diary-supplement-30.mjs`, `tests/original-diary-supplement-30.test.mjs` y comando de paquete.
- **Controles:** 97 tags únicos, 97 IDs y textos únicos, comparación exacta contra los 1.940 textos base, dos párrafos por texto, procedencia AI-original/no-gold, `acquireSourceText` por documento, estado completo y ausencia de superficies/IDs en el informe.
- **Validación:** CI [47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) y [47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873), ambos success. Suite Área 2 1.075/1.075, Área 3 2.243/2.243, integración 16/16. Los 97 documentos se procesaron completos, 0 parciales; 30/30 idiomas, 97/97 tags; 25.832 puntos de código, 24.649 grafemas, 8.809 unidades, 1.012 grafemas desconocidos (41,06/1.000), 193 tramos y 0 discrepancias de escritura/dirección. Informe sin texto fuente, superficies ni IDs.
- **DAG real DATA-92:** test de 97 textos pasado en siete lotes de hasta 16 por el handler `source-surface-acquisition`; [CI 47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y [workflow conjunto 47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381), ambos success. Área 2 1.078/1.078, Área 3 2.243/2.243, integración 16/16. Se verificaron 30 idiomas, 97 tags, perfiles, grafemas, estructura, unidades, citas, números y puntuación completos; spans exactos en todas las capas, reconstrucción íntegra y cero mismatch. Se mantuvo el límite de 250.000 nodos JSON. Esto acredita cobertura de muestra del DAG; no altera gates de aceptación global.
- **Siguiente:** corregir cualquier fallo, obtener el resumen agregado del preparador y documentar la medición, manteniendo separado el suplemento.

---
## 2026-12-02 — DATA-91: ampliación japonesa y CI integral

- **Fuente:** 40 escritos japoneses propios (`ja`, `ja-JP`); split FNV-1a por `documentId`: 29 train / 11 holdout.
- **Candidatos:** `確認`, `古い`, `小さな`, `いる`, `する`, `地図`, `場所`, `午前`. Se excluyeron fragmentos morfológicos incompletos.
- **Cambios:** `src/source-text-units.ts` 0.6.8; pruebas unitarias exactas de spans, preservación de `未知語` y recorrido del handler DAG.
- **CI:** [Área 2→3 47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [cross-area 47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), ambos success. Área 2 1.073/1.073; Área 3 2.243/2.243; integración 16/16.
- **Métricas:** 1.940/1.940 documentos completos, 0 parciales. `ja` 3.193→2.943 desconocidos (−250; 646,88→596,23/1.000), tramos 1.056→1.045. Global 22.084→21.834 desconocidos, tramos 4.359→4.348.
- **Límites:** textos asistidos por IA, no gold ni revisión humana; tags comparten léxico provisional. No se eleva ningún gate ni se inicia interpretación.
- **Siguiente:** revisar residuo japonés, chino y tailandés por tag y densidad, y seguir ampliando unidades completas con pruebas DAG.

---
## 2026-12-02 — DATA-89: ampliación del léxico provisional chino y CI

- **Fuente:** 180 escritos chinos propios asistidos por IA en nueve tags; 148 selección y 32 holdout interno con split FNV-1a por `documentId`.
- **Selección:** 35 candidatos Han completos, al menos 10 documentos/10 apariciones en train y dos documentos en holdout.
- **Cambios:** `src/source-text-units.ts` 0.6.6; 35 términos nuevos en `PROVISIONAL_WORDS.zh`; pruebas unitarias de 35 coincidencias, offsets/superficie, un tramo no reconocido y ejecución DAG.
- **CI:** [Área 2→3 47002401925](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401925) y [cross-area 47002401890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401890), success. Área 2 1.067/1.067; Área 3 2.243/2.243; integración 16/16.
- **Métricas:** DATA-30 1.940/1.940 completos, 0 parciales. `zh` grafemas desconocidos 15.252→13.486 (−1.766; 817,49→722,84/1.000), tramos 2.288→2.591. Global desconocidos 24.198→22.432; tramos 4.008→4.311.
- **Límites:** términos provisionales derivados del propio corpus; no gold, no revisión humana. Simplificado/tradicional coexisten en el léxico base `zh`, sin afirmar especialización por locale. Ningún gate cambia.
- **Siguiente:** inspeccionar los 13.486 grafemas chinos residuales y priorizar el lote siguiente por tag y densidad, manteniendo pruebas de spans y DAG.

---

## 2026-12-02 — DATA-88: candidatos léxicos tailandeses derivados del corpus propio

- **Objetivo:** reducir de forma conservadora las unidades tailandesas no reconocidas usando evidencia repetida del corpus DATA-30 y comprobar su paso por la ejecución DAG.
- **Problema detectado:** el último agregado integral medía 6.177/7.533 grafemas tailandeses no reconocidos (819,99 por 1.000) y 622 tramos sin resolver.
- **Fuente analizada:** los 1.940 registros del corpus principal y shards DATA-64…DATA-77; 40 documentos con idioma base `th` (20 tag `th`, 20 tag `th-TH`).
- **Decisión técnica:** split determinista FNV-1a 32 bits sobre `documentId`, módulo 5: 32 documentos de selección y 8 holdout interno. Selección de candidatos con recurrencia en al menos tres documentos de entrenamiento, cuatro apariciones en entrenamiento y presencia en al menos un documento holdout.
- **Candidatos añadidos:** `ตรวจ` (18 train / 3 holdout), `เวลา` (11 / 2), `บันทึก` (9 / 3), `เอกสาร` (5 / 2) y `ข้อมูล` (5 / 1). Las cinco entradas permanecen etiquetadas como léxico provisional propio; no son gold ni validación por hablantes.
- **Archivos modificados:** `src/source-text-units.ts` (versión 0.6.5), `tests/source-text-units.test.mjs`, `tests/source-surface-acquisition-handler.test.mjs`; documentación DATA-88, instrucciones, README, índice/matriz y estado.
- **Pruebas añadidas:** reconocimiento exacto con spans UTF-16, reconstrucción literal, conservación de `ดาวใหม่` como tramo no resuelto y ejecución por `source-surface-acquisition` dentro del DAG.
- **Resultados reales:** CI de HEAD `cb19b96b41fe49937a6f382affee68817b8e520f` confirmada: [Área 2→3 run 47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y [cross-area run 47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success; Área 2 1.064/1.064, Área 3 2.243/2.243 e integración 16/16. DATA-30 1.940/1.940 completos, 0 parciales. Tailandés: 7.533 grafemas, 5.753 desconocidos (763,71/1.000), 664 tramos; baseline DATA-87 6.177/7.533 y 622 tramos. Mejora: −424 grafemas desconocidos (−6,9 %) y +42 tramos. Global: 24.198 desconocidos y 4.008 tramos. Las tres pruebas DATA-88 aparecen `ok` en la suite, incluidas la prueba del DAG y ambas pruebas de unidades de texto.
- **Límites y riesgos:** corpus asistido por IA, 40 documentos tailandeses y holdout interno del mismo corpus; los candidatos no prueban límites lingüísticos, naturalidad, morfología ni cobertura regional. No modificar DATA-30, no elevar G-DATA-30/G-EXTRACT-30 y no comenzar interpretación.
- **Siguiente paso:** ejecutar build/typecheck/suite y el preparador integrado; comparar `unresolvedGraphemeCount` y `unresolvedRuns` con el baseline DATA-87 del mismo corpus.

---

## Registro inicial — 2026-11-29

- **Objetivo:** establecer el espacio de trabajo autónomo de la IA asignada a la carpeta 2.
- **Estado:** instrucciones, contrato de integración, plan y estado inicial creados.
- **Código funcional:** todavía no acreditado en esta carpeta.
- **Pruebas:** no ejecutadas; esta tanda crea documentación operativa.
- **Restricción:** todas las futuras modificaciones de esta IA deben permanecer dentro de 2/.
- **Siguiente paso:** auditar el dominio correspondiente del motor principal en modo lectura y comenzar implementación real dentro de esta carpeta.

---

## 2026-11-29 — Paquete autónomo inicial y vinculación de menciones

- **Objetivo:** iniciar la implementación real de Inteligencia Narrativa dentro de 2/, sin importar ni modificar módulos de otras áreas.
- **Problema detectado:** la carpeta 2 carecía de código, configuración de TypeScript, pruebas y adaptador; el motor principal sí contiene extractores narrativos, pero fuera del límite de escritura autorizado.
- **Decisión técnica:** crear un paquete TypeScript/ESM independiente alineado con el contrato 1.0.0. La primera operación vincula nombres y alias explícitos del catálogo a texto literal; no duplica el extractor de nombres no catalogados ni decide identidad en caso de homónimos.
- **Archivos creados:** package.json, tsconfig.json, src/contracts.ts, src/evidence.ts, src/entity-mentions.ts, src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, docs/AUDITORIA_INICIAL.md y docs/ARQUITECTURA_Y_API.md.
- **Archivos actualizados:** PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** tipos de contrato; validación de instantáneas y solicitudes JSON acotadas; creación y comprobación de evidencia UTF-16 exacta; normalización Unicode por grafema con mapa de offsets originales; coincidencia nominal literal; ambigüedad explícita; límites de recursos; estado partial con omisiones visibles; adaptador público limitado a la operación disponible.
- **Pruebas añadidas:** Unicode descompuesto con emoji previo; offsets UTF-16; homónimos; límites de palabra; preferencia por nombres compuestos; aislamiento por proyecto; IDs duplicados; truncamiento; integridad de evidencia; revisión obsoleta; contrato del adaptador.
- **Comandos ejecutados:** ninguno en 2/. Se intentó verificar conectividad Git para preparar un checkout local, pero el entorno de terminal no pudo resolver github.com.
- **Resultados reales:** los archivos de prueba quedan preparados para Node 22+; no hay resultado de ejecución ni typecheck. La workflow existente del motor principal no incluye 2/ en sus filtros de rutas.
- **Límites, riesgos y tareas pendientes:** no detecta entidades nuevas, no interpreta roles, pronombres ni acciones, no fusiona fichas; requiere Intl.Segmenter; debe ejecutarse typecheck/build/tests; la búsqueda usa un patrón con límite de tamaño y no ofrece presupuesto de tiempo.
- **Compatibilidad del contrato:** tipos comunes alineados con 1.0.0; no se cambia el contrato compartido ni se importan otras carpetas.
- **Commit de implementación:** 66544e2d18be2b26885d2a9269e7a40d226f2523. La publicación se realizó como un commit atómico con los módulos y su documentación.

---

## 2026-11-29 — Detección conservadora de descripciones en aposición

- **Objetivo:** añadir una segunda capacidad narrativa al paquete autónomo: proponer descripciones nominales explícitas vinculadas a una mención catalogada.
- **Problema detectado:** el paquete solo vinculaba nombres/alias; las descripciones en aposición podían quedar sin recuperar. El motor principal contiene extractores de etiquetas descriptivas, cláusulas relativas y referencias descriptivas basadas en perfiles; se inspeccionaron sus contratos y pruebas para acotar el nuevo comportamiento.
- **Decisión técnica:** reutilizar el detector nominal autónomo como fuente de anclas; aceptar solo frases con determinante y delimitación inmediata por coma o raya. No confirmar atributos ni guardar alias. Los anclajes homónimos generan resultados ambiguos.
- **Archivos creados:** src/descriptive-mentions.ts, tests/descriptive-mentions.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, docs/AUDITORIA_INICIAL.md, docs/ARQUITECTURA_Y_API.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** extractor de aposiciones ES/PT/EN con gramática conservadora; evidencia exacta separada para ancla y descripción; estado candidate/ambiguous; límite configurable con advertencias y omisiones; operación pública descriptive-mention-candidates.
- **Pruebas añadidas:** aposición española; homónimo ambiguo; artículos/conectores en portugués e inglés; ancla por alias; ausencia de ancla y falta de delimitadores; offsets UTF-16 con emoji; truncamiento; límites/proyecto; determinismo e inmutabilidad; adaptador.
- **Comandos ejecutados:** en un harness temporal aislado: tsc --noEmit; tsc; Node 22 con ocho escenarios de humo.
- **Resultados reales:** el módulo TypeScript compiló contra contratos y dependencias estructurales simuladas; se sustituyó el slicing de sufijos repetidos por una expresión regular sticky posicionada mediante lastIndex; los ocho escenarios de humo pasaron. No se ejecutó npm test ni el typecheck del paquete real; el resultado del harness no acredita la integración completa.
- **Límites, riesgos y tareas pendientes:** la gramática solo identifica aposiciones nominales delimitadas; no detecta cláusulas relativas ni descripciones libres. La etiqueta siempre requiere revisión humana. Pendiente ejecutar el paquete completo con sus dependencias reales y ampliar pruebas de regresión.
- **Compatibilidad del contrato:** no cambia contrato 1.0.0; se amplían exportaciones y capacidades del adaptador propio.
- **Commit de implementación:** 2d8dfb30349c4898b5e29a9153647f3965a541a1.

---

## Plantilla obligatoria para cada avance

### AAAA-MM-DD — Título breve
- **Objetivo:**
- **Problema detectado:**
- **Decisión técnica:**
- **Archivos creados/modificados (solo esta carpeta):**
- **Implementación realizada:**
- **Pruebas añadidas:**
- **Comandos ejecutados:**
- **Resultados reales:**
- **Límites, riesgos y tareas pendientes:**
- **Compatibilidad del contrato:**
- **Commit:**


## 2026-11-29 — Vinculación de descripciones aprobadas entre documentos

- **Objetivo:** recuperar menciones descriptivas en capítulos actuales usando perfiles de personaje aprobados previamente, con procedencia verificable.
- **Problema detectado:** la extracción de aposiciones generaba propuestas, pero el paquete no podía reutilizar descripciones ya revisadas para encontrar referencias posteriores a esos personajes.
- **Decisión técnica:** exigir revisión explícitamente aprobada, identificador de revisión y fecha; comprobar el fragmento exacto contra la instantánea de origen con igual documento y revisión; usar instantáneas históricas entregadas por el anfitrión; normalizar Unicode y secuencias de espacios sin perder offsets UTF-16; devolver todos los candidatos cuando una etiqueta se comparte.
- **Archivos creados:** src/reviewed-descriptive-references.ts, tests/reviewed-descriptive-references.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, package.json, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** vinculación de perfiles revisados; validación de proyecto, tipo de entidad y revisión; verificación literal de evidencia histórica; normalización NFC/minúsculas y colapso de espacios con mapa reversible; coincidencias delimitadas; estado candidate/ambiguous; límites de perfiles, fuentes, etiquetas, patrón y resultados; estado parcial con advertencias y omisiones.
- **Pruebas añadidas:** enlace entre capítulos; etiqueta compartida por dos personajes; rechazo de etiquetas no aprobadas; rechazo de evidencia alterada, obsoleta o de revisión ausente; offsets UTF-16 con emoji y salto de línea; límites de palabra; menciones repetidas; truncamiento; aislamiento de proyecto; perfiles duplicados; entidad no-personaje; etiquetas duplicadas normalizadas; determinismo e inmutabilidad; evidencia del mismo snapshot; rechazo de etiquetas sin letras/números; fuentes repetidas; adaptador.
- **Comandos ejecutados:** `npm test` en un harness temporal que compiló el módulo con `tsc -p tsconfig.json` y ejecutó `node --test`.
- **Resultados reales:** compilación TypeScript correcta en el harness; 15 pruebas aprobadas, 0 fallidas. El harness utilizó contratos y utilidades de evidencia compatibles simulados; no es el paquete completo, por lo que npm test de 2/ sigue pendiente.
- **Límites, riesgos y tareas pendientes:** solo vincula etiquetas aprobadas literalmente después de normalización; no detecta paráfrasis, flexión morfológica ni pronombres. Requiere que el anfitrión entregue instantáneas de origen para comprobar la procedencia. Una mención actual continúa siendo candidata; no confirma identidad.
- **Compatibilidad del contrato:** mantiene contrato 1.0.0; amplía la API propia, las capacidades del adaptador y la versión del paquete a 0.2.0.
- **Commit de implementación:** a63c43ef5c6216a310d8c026ff9b7cae314c633d.


## 2026-11-29 — Candidatos de antecedentes pronominales

- **Objetivo:** aportar candidatos de antecedente para pronombres ya identificados, sin confirmar correferencia automáticamente.
- **Problema detectado:** el paquete podía vincular nombres y descripciones, pero no evaluaba menciones nominales anteriores frente a referencias pronominales explícitas.
- **Decisión técnica:** recibir referencias pronominales con rol, pronombre, estado unresolved y evidencia validada; no volver a detectar el pronombre dentro de este módulo. Buscar menciones nominales explícitas del catálogo en el mismo párrafo y dentro de una ventana UTF-16 limitada. Retener la mención anterior más cercana de cada personaje y no estimar género/número ni compatibilidad sintáctica.
- **Archivos creados:** src/pronoun-antecedents.ts, tests/pronoun-antecedents.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, package.json, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** validación de pronombres por idioma, evidencia de revisión/documento, rechazo de duplicados, separación por párrafos LF/CRLF, ventana de lookback, un antecedente más cercano por personaje, orden determinista, estados candidate/ambiguous/insufficient-evidence y omisiones exactas al alcanzar el máximo.
- **Pruebas añadidas:** antecedente único no confirmado; varios antecedentes ambiguos; límite de párrafo LF/CRLF; exclusión de lugares/objetos; offsets UTF-16 con emoji; evidencia alterada, de otra revisión y stale; vocabulario por idioma; duplicados; límite de distancia; antecedente más cercano; pronombres repetidos; truncamiento; límites de presupuesto; determinismo/inmutabilidad; no-op sin referencias y contrato del adaptador.
- **Comandos ejecutados:** `tsc -p tsconfig.json` y `node --test tests/pronoun-antecedents.test.mjs` en un harness local temporal con contratos, validador de evidencias y buscador nominal simulados.
- **Resultados reales:** compilación TypeScript estricta correcta; 21 pruebas aprobadas, 0 fallidas. El buscador nominal/evidencia del harness eran dobles estructurales: no se ejecutó npm test ni typecheck del paquete real.
- **Límites, riesgos y tareas pendientes:** el módulo requiere referencias pronominales previas; no incluye detector de pronombres. La proximidad no prueba correferencia. No se evalúan rasgos gramaticales, sujetos omitidos, clíticos contextuales ni pronombres relativos.
- **Compatibilidad del contrato:** contrato 1.0.0 sin cambios; paquete y adaptador avanzan a 0.3.0.
- **Commit de implementación:** 6b0e3f5392f9fd136d00947a7e30d314507f519b.


## 2026-11-29 — Variantes morfológicas descriptivas con aprobación explícita

- **Objetivo:** reconocer formas flexionadas de etiquetas descriptivas sin generar morfología automáticamente ni perder la relación con la forma base.
- **Problema detectado:** el perfil aceptaba varias etiquetas independientes, pero no expresaba cuál era una forma base, cuáles eran variantes morfológicas ni qué revisión/evidencia correspondía a cada flexión.
- **Decisión técnica:** ampliar de forma compatible el contrato del perfil con `variants` opcionales anidadas en cada etiqueta base. Cada variante debe tener texto literal, evidencia propia, revisión aprobada propia e identificador de revisión único dentro del perfil. Se exige declarar una o varias dimensiones morfológicas: género, número, grado, persona, tiempo u otra. No se construyen formas a partir de reglas gramaticales.
- **Archivos modificados:** src/reviewed-descriptive-references.ts, tests/reviewed-descriptive-references.test.mjs, package.json, src/adapter.ts, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** tipos ApprovedDescriptiveVariant y DescriptiveInflectionDimension; procedencia variantOfReviewId; forma base/variante en los hallazgos; verificación literal de la evidencia de cada flexión; rechazo de variantes sin aprobación, con reviewId duplicado, dimensiones desconocidas/duplicadas o evidencia alterada; límites de 20 variantes por forma base, 100 formas aprobadas por perfil y 20.000 formas agregadas.
- **Pruebas añadidas:** forma base y plural aprobados con revisión/evidencia separadas; no generación automática de flexiones; rechazo de variante pendiente; rechazo de evidencia alterada; rechazo de dimensiones vacías/desconocidas/duplicadas; rechazo de reviewId y formas normalizadas duplicadas; ambigüedad entre dos perfiles que aprobaron la misma flexión; límites de variantes por forma base y de formas agregadas por perfil.
- **Comandos ejecutados:** `tsc -p tsconfig.json` y `node --test tests/*.test.mjs` en un harness local temporal. Runtime: Node 22.16.0 y TypeScript 5.8.3 global. El harness reutiliza contratos, validador de evidencia y catálogo simulados; no ejecuta las dependencias reales del paquete.
- **Resultados reales:** compilación del módulo en el harness correcta; 23 pruebas aprobadas, 0 fallidas. La suite completa de 2/ y la versión TypeScript declarada en package.json (5.9.x) siguen pendientes de ejecutar en un checkout real.
- **Límites, riesgos y tareas pendientes:** la variante requiere curación humana y evidencia histórica; las dimensiones son metadatos declarativos, no un analizador morfológico. No cubre automáticamente derivación léxica, sinónimos, paráfrasis ni conjugaciones que no hayan sido aprobadas.
- **Compatibilidad del contrato:** campo opcional `variants`; la forma antigua de `labels` sigue siendo válida. Contrato compartido 1.0.0 sin cambios. Versión del paquete y adaptador 0.4.0; versión del extractor descriptivo 0.2.0.
- **Commit de implementación:** 9c0f002ab0a7fbe215eff67a6da9d4444be2fd1f.


## 2026-11-29 — Detección de incisos relativos explícitos

- **Objetivo:** localizar cláusulas relativas parentéticas vinculadas a personajes catalogados, conservando por separado ancla, conector y texto del inciso.
- **Problema detectado:** el paquete detectaba aposiciones descriptivas y reutilizaba etiquetas aprobadas, pero no preservaba la estructura de incisos como «Ana, que conocía la ciudad, abrió la puerta».
- **Decisión técnica:** utilizar menciones nominales ya verificadas como anclas; exigir un conector relativo reconocido por idioma, un delimitador de apertura/cierre y una forma verbal finita detectable mediante vocabulario y patrones léxicos. Aceptar coma, raya em, raya en y paréntesis. Las menciones homónimas conservan todos los candidatos.
- **Archivos creados:** src/relative-clause-candidates.ts, tests/relative-clause-candidates.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, package.json, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** detección de incisos relativos para conectores iniciales ES/PT/EN; delimitadores por coma, rayas y paréntesis; detección de formas verbales finitas con límites Unicode; evidencia UTF-16 exacta e independiente para ancla, conector y cláusula; ambigüedad de anclas homónimas; reconocimiento de alias; límites de candidatos, longitud de inciso y menciones de ancla; estado partial con advertencias si se truncan anclas o hallazgos.
- **Pruebas añadidas:** relativa española con que; conectores quien/cuyo/donde; portugués e inglés; comas/rayas/paréntesis; rechazo de aposición no relativa y cláusula sin forma verbal finita; cierre obligatorio antes de puntuación; límites de párrafo; offsets UTF-16 tras emoji; anclas homónimas y alias; ancla ausente; longitud máxima; presupuestos y truncamiento; catálogo/proyecto inválido; determinismo/inmutabilidad; contrato del adaptador.
- **Comandos ejecutados:** `npm run build` y `node --test tests/*.test.mjs` dentro del harness local temporal `/tmp/narrative-profile-check`, con Node 22.16.0 y TypeScript global 5.8.3. El harness incluye contratos, evidencia y búsqueda nominal simulados, no el paquete real.
- **Resultados reales:** TypeScript estricto compiló correctamente; 43/43 pruebas Node aprobadas, 0 fallidas (23 de variantes morfológicas y 20 de cláusulas relativas). El harness no sustituye `npm run typecheck`, `npm run build` y `npm test` sobre la carpeta real con TypeScript 5.9.x y dependencias del propio paquete.
- **Límites, riesgos y tareas pendientes:** heurística léxica y estructural, no analizador sintáctico. Requiere una mención nominal del catálogo seguida inmediatamente de un inciso delimitado. No cubre cláusulas restrictivas sin delimitadores, coordinaciones internas complejas ni sujeto/antecedente elíptico. El contenido no se convierte en hecho, atributo ni relación confirmada.
- **Compatibilidad del contrato:** contrato 1.0.0 sin cambios; capacidad relative-clause-candidates.explicit-incises y operación relative-clause-candidates. Versión del paquete y adaptador 0.5.0.
- **Commit de implementación:** 64ac93fbe8c0e432f8d94b31aa5e27360ffda316.


## 2026-11-29 — Adopción del objetivo de 30 idiomas y contexto para traducción
- **Objetivo:** preparar la inteligencia narrativa para comprender libros en 30 idiomas y aportar contexto fiable a traducción y escritura.
- **Decisión:** la responsabilidad de 2 es conocimiento narrativo multilingüe con evidencia, variantes, ambigüedad y procedencia; no generar traducciones ni confirmar identidades automáticamente.
- **Documentación:** se añadió docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md y se actualizaron instrucciones, plan y estado.
- **Implementación funcional:** esta tanda establece alcance y trabajo pendiente; no añade aún extractores para nuevos idiomas.
- **Pruebas:** no se añadieron ni ejecutaron pruebas de código en esta tanda documental.
- **Contrato:** se mantiene 1.0.0; se documenta que los códigos de idioma y los metadatos multilingües requieren una propuesta de evolución coordinada.
- **Límite:** patrones iniciales en ES/PT/EN no significan cobertura completa; no declarar los 30 idiomas listos.


## 2026-11-29 — Reorganización del desarrollo integral
- Se asigna a 2 la inteligencia narrativa, coordinación de extractores narrativos, grafo, evidencias y auditoría de cobertura.
- Se formalizan DAG, caché versionada, invalidación, presupuesto global, estados parciales y trazabilidad; 30 idiomas/870 pares son requisito transversal.
- Contrato común 1.0.0 no cambia; propuesta multilingüe pendiente de acuerdo. Sin imports entre carpetas.
- Cambio documental; no implementa todavía orquestador ni cobertura lingüística completa. No se ejecutan pruebas de código.


## 2026-11-29 — Ampliación de cláusulas relativas parentéticas y restrictivas

- **Objetivo:** ampliar el extractor relativo después de la primera versión de incisos parentéticos, sin convertir propuestas textuales en canon narrativo.
- **Punto de partida:** versión 0.1.0 limitada a relativas delimitadas; conectores iniciales ES/PT/EN y heurística léxica de verbo finito. No cubría relativas restrictivas sin delimitador.
- **Decisiones técnicas:** añadir `clauseType` (`parenthetical`/`restrictive`); permitir `openingDelimiter: null` para restrictivas; conservar el contrato común 1.0.0 y los estados `candidate`/`ambiguous`; abstenerse cuando el idioma sea `und` en vez de unir reglas lingüísticas; reconocer conectores preposicionales de varias palabras ordenados de mayor a menor longitud.
- **Detección restrictiva:** exige ancla nominal catalogada seguida de un conector reconocido, al menos dos formas verbales finitas heurísticas y un límite de puntuación/salto de línea. El segundo predicado reconocible se usa solo como estimación del comienzo de la oración principal. Se agrupan algunas cadenas auxiliares/participio inglesas y se rechazan determinados coordinadores y marcadores de subordinación.
- **Archivos modificados:** `src/relative-clause-candidates.ts`, `src/adapter.ts`, `package.json`, `tests/relative-clause-candidates.test.mjs`, `docs/ARQUITECTURA_Y_API.md`, `docs/AUDITORIA_INICIAL.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y este registro.
- **Pruebas añadidas:** conectores preposicionales ES/PT/EN; relativas restrictivas ES/PT/EN; auxiliares + participio inglés; rechazo ante coordinación y marcador subordinante; abstención para idioma desconocido; prevención de coincidencias a través de saltos de línea. Se amplió el test del adaptador para la capacidad nueva.
- **Validación local:** no se ejecutaron `tsc`, `node --test` ni el harness de esta tanda sobre el código 0.2.0 durante la sesión de publicación. Solo se comprobó la disponibilidad de Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3. La conexión Git no pudo resolver `github.com`, por lo que no se pudo obtener un checkout local. La anotación previa de 24/24 no debe interpretarse como resultado verificado de este commit y queda expresamente retirada.
- **No ejecutado:** no fue posible disponer de checkout local ni instalar la versión declarada TypeScript 5.9.x; por tanto no se ejecutaron `npm install`, `npm run typecheck`, `npm run build` ni `npm test` reales en `2/`. El workflow GitHub existente no se dispara ante cambios de la carpeta 2.
- **Límites/riesgos:** la frontera restrictiva puede estimarse mal cuando hay formas no verbales coincidentes con patrones, perífrasis, coordinación no detectada, subordinación, sujetos compartidos o elipsis. Los inventarios no representan cobertura completa ES/PT/EN ni soporte de otros idiomas. No se extraen atributos, acciones, relaciones ni hechos confirmados.
- **Versión:** paquete/adaptador 0.6.0; extractor relativo 0.2.0; contrato común 1.0.0 sin cambios.
- **Siguiente paso:** estudiar sujetos compartidos y elipsis verbal como candidatos con evidencia por segmento; ampliar los fixtures relativos por variante y medir precisión/recobrado antes de declarar completa la fase 4.


## 2026-11-29 — Corrección de registro de validación y regex auxiliar

- **Motivo:** al revisar el cierre del avance 0.2.0 se detectó que el registro no permitía respaldar la afirmación de 24/24 pruebas con una ejecución reproducible del código publicado. Se corrigió el estado/bitácora para retirar esa afirmación y no presentar una validación no comprobada.
- **Corrección de código:** se ajustó el patrón de espacio horizontal entre un auxiliar inglés y un participio en `isAuxiliaryContinuation`; antes, el escape del patrón podía buscar los caracteres literales `\s` en vez de espacios. La prueba de regresión existente `does not split an English auxiliary and participle as separate predicates` cubre esta ruta, pero aún no se ha ejecutado en el paquete real.
- **Entorno disponible:** Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3. `git ls-remote` contra GitHub falló por resolución DNS; no fue posible instalar TypeScript 5.9.x ni reproducir la suite completa.
- **Resultado de validación:** código corregido y documentación ajustada; typecheck/build/tests siguen PENDIENTES. No se declara validada la capacidad ni la fase.
- **Próximo paso:** ejecutar `npm install`, `npm run typecheck` y `npm test` desde el directorio `2/` en un entorno con acceso al repositorio y dependencias; corregir fallos concretos antes de ampliar sintaxis.


## 2026-11-29 — Candidatos de sujeto compartido en coordinación directa

- **Objetivo:** implementar el siguiente subentregable de NAR-005: proponer sujeto compartido cuando una persona del catálogo inicia una oración con varios predicados coordinados.
- **Diseño conservador:** el ancla nominal debe ser el primer elemento léxico; el primer verbo finito reconocido debe seguir al ancla separado solo por espacios horizontales; cada verbo coordinado posterior debe aparecer inmediatamente después de una conjunción de un inventario cerrado ES/PT/EN, con solo espacios horizontales entre conjunción y verbo. Se permite texto de objeto/argumento entre el predicado previo y la conjunción. Se conserva más de un predicado cuando la coordinación se repite directamente.
- **Decisiones de evidencia:** se almacenan por separado el nombre/alias, cada predicado y cada conjunción. Los offsets son UTF-16 exactos. No se usa evidencia vacía para representar un sujeto omitido; la etiqueta `omitted-at-predicate-onset` describe la posición textual examinada, no una afirmación sintáctica probada.
- **Ambigüedad e identidad:** se admiten únicamente entidades de tipo character/person/personaje. Las menciones homónimas mantienen todos los IDs y producen ambiguous; no se fusiona ni se elige una identidad.
- **Abstención y límites:** language=und devuelve partial con advertencia/omisión; los enunciados largos sobre el límite, los presupuestos excedidos y el truncamiento se informan. No se detectan sujetos compartidos con adverbios, pronombres o constituyentes interpuestos tras la conjunción, elipsis verbal independiente ni coordinación sintáctica compleja.
- **Archivos creados:** `src/shared-subject-candidates.ts`, `tests/shared-subject-candidates.test.mjs`.
- **Archivos modificados:** `src/adapter.ts`, `src/index.ts`, `package.json`, `tests/entity-mentions.test.mjs`, `docs/ARQUITECTURA_Y_API.md`, `docs/AUDITORIA_INICIAL.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y este registro.
- **Pruebas añadidas:** 22 casos: ES/PT/EN; objetos antes de la conjunción; cadenas de tres predicados; alias; homónimos; exclusión de lugares; sujeto explícito o pronombre después de conjunción; inicio de oración; límites de oración/línea; ausencia de conjunción; idioma und; offsets UTF-16 tras emoji; oraciones largas; truncamiento de candidatos y menciones de ancla; budgets inválidos; determinismo/inmutabilidad; aislamiento de proyecto y operación/capacidad del adaptador.
- **Corrección de regresión detectada:** se actualizó la expectativa de `getCapabilities()` en `entity-mentions.test.mjs`, que todavía no incluía la capacidad relativa `parenthetical-and-restrictive` ya anunciada en 0.6.0; ahora incluye también la nueva capacidad de sujeto compartido.
- **Validación:** el módulo exacto se compiló con `tsc -p tsconfig.json` en un harness aislado estricto; `node --test tests/shared-subject-candidates.test.mjs` terminó con 22/22 pruebas aprobadas, 0 fallidas (Node 22.16.0, TypeScript global 5.8.3). El harness empleó contratos tipados y dobles simplificados de evidencia, descubrimiento nominal y adaptador. No equivale a validar el paquete real. La suite real, TypeScript 5.9.x y la integración siguen pendientes por falta de checkout (fallo DNS al resolver github.com).
- **Versión:** paquete/adaptador 0.7.0; extractor de sujeto compartido 0.1.0; contrato común 1.0.0 sin cambios.
- **Siguiente paso:** validar el paquete completo; después abordar elipsis verbal independiente y ampliar las conjunciones/predicados con fixtures revisados y métricas por idioma/variante.


### 2026-11-29 — Corrección y repetición de pruebas del sujeto compartido

- **Defecto detectado:** la primera batería aislada ejecutó 21 casos con 16 aprobados y 5 fallidos. Los fallos eran evidencias de conjunción que utilizaban offsets relativos al fragmento entre predicados en vez de offsets relativos a la oración.
- **Cambio:** los offsets relativos se convierten a coordenadas de oración sumando el final del predicado anterior antes de crear TextEvidence.
- **Verificación posterior:** recompilación estricta con `tsc -p tsconfig.json` en el harness y ejecución ampliada de 22 pruebas: 22 aprobadas, 0 fallidas.
- **Cobertura añadida:** propagación del estado partial y de advertencias/omisiones cuando el buscador nominal alcanza `maxAnchorMentions`.
- **Alcance:** el harness utiliza dobles simplificados del contrato, de evidencia, del vinculador nominal y del adaptador. No acredita la ejecución de `npm test` ni la integración del paquete 2 real.


## 2026-11-29 — Primera detección de gapping verbal preposicional (NAR-005)

- **ID estable:** 2-NAR-005-VERBAL-GAPPING-01.
- **Objetivo acotado:** proponer candidatos donde el primer miembro contiene sujeto personal catalogado + verbo finito reconocido + complemento preposicional, y el segundo miembro contiene una conjunción + otro sujeto personal catalogado + complemento con preposición paralela. No se intenta resolver cualquier elipsis verbal.
- **Ejemplos objetivo:** «Ana fue al mercado y Bruno a la tienda»; «Ana foi ao mercado e Bruno à loja»; «Ana went to the market and Bruno to the store».
- **Normalización:** claves de preposición comparan contracciones (ES: al/a, del/de; PT: ao/à/aos/às/a, do/da/dos/das/de, no/na/nos/nas/em). Los fragmentos probatorios mantienen los tokens literales exactos.
- **Evidencias:** primer sujeto, predicado antecedente explícito, preposición/complemento del primer miembro, conjunción, segundo sujeto y preposición/complemento paralelo. El material omitido no tiene fragmento literal: omittedPredicateEvidence=null; el módulo nunca inserta ni reconstruye el predicado (not-reconstructed).
- **Ambigüedad:** homónimos en cualquiera de los dos sujetos producen estado ambiguous y conservan todos los IDs. Se ignoran entidades que no sean de tipo character/person/personaje.
- **Reglas conservadoras:** el primer sujeto debe iniciar la oración; el verbo reconocido sigue inmediatamente; la segunda persona debe aparecer tras una conjunción y una preposición paralela; no debe haber verbo reconocido después del segundo sujeto. Se exige contenido léxico en ambos complementos. Si hay varios antecedentes preposicionales posibles con la misma clave, se abstiene.
- **Idiomas experimentales:** español, portugués e inglés. No implica cobertura completa de estos idiomas ni soporte de los otros 27.
- **Pruebas definidas:** 27 casos positivos y negativos, equivalencias de contracciones, alias, homónimos, tipos no personales, predicados explícitos/omitidos, preposiciones desiguales o ambiguas, idioma und, offsets UTF-16, límites, presupuestos, aislamiento de proyecto, determinismo y adaptador.
- **Validación:** pruebas añadidas, no ejecutadas. No se afirma typecheck/build/test aprobados. El entorno no dispone de checkout y git ls-remote falla al resolver DNS de github.com; el workflow existente no se dispara por cambios bajo 2/.
- **Archivos creados:** src/verbal-ellipsis-candidates.ts, tests/verbal-ellipsis-candidates.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, package.json, tests/entity-mentions.test.mjs, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md, docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y este registro.
- **Versión:** paquete/adaptador 0.8.0; módulo 0.1.0; contrato compartido 1.0.0 sin cambios.
- **Siguiente paso:** validar el paquete completo en un checkout real, revisar falsos positivos y negativos con fixtures anotados y medir precisión/recobrado antes de ampliar la cobertura.


### 2026-11-29 — Salvaguardas contra falsos positivos en gapping (0.1.1)

- **Revisión estática:** se identificaron casos donde una mención personal dentro de un complemento podía confundirse con segundo sujeto o donde una tercera persona coordinada podía quedar absorbida en el complemento final. También podían aparecer varios verbos en el primer miembro y asignarse solo el primero como antecedente.
- **Cambio:** se precalculan las anclas personales de cada oración; solo se acepta una pareja personal en esa oración. Se rechaza cualquier mención personal catalogada interpuesta entre el primer y segundo sujeto o posterior al segundo sujeto. También se rechaza si se reconoce más de un verbo entre el predicado antecedente y la conjunción.
- **Regresiones añadidas:** nombre de personaje en el complemento inicial; tercera persona posterior; segundo verbo explícito dentro del primer miembro.
- **Pruebas definidas:** 30 en total. No se ejecutaron.
- **Versiones:** extractor 0.1.1; paquete/adaptador 0.8.1; contrato 1.0.0 sin cambios.
- **Validación:** inspección estática de las rutas de detección y evidencia. Sin checkout ejecutable, no se ejecutaron typecheck, build ni Node tests. No se afirma que la suite pase.


## 2026-11-29 — Sujeto gramatical implícito de primera persona (NAR-005)

- **ID estable:** 2-NAR-005-IMPLICIT-SUBJECT-FIRST-PERSON-01.
- **Objetivo:** detectar señales morfológicas de sujeto gramatical no expresado sin atribuir el referente a un personaje.
- **Patrón:** forma finita enumerada de primera persona singular/plural como primera palabra léxica de oración; perfiles iniciales español y portugués.
- **Salida:** persona gramatical first, número singular/plural, speaker/speaker-group, evidencia literal del verbo y slot de sujeto. referentEntityIds queda vacío y referentResolution=unresolved en todos los casos.
- **Normalización:** la palabra se normaliza NFC/minúsculas para buscar; la evidencia conserva exactamente los caracteres originales y sus offsets UTF-16, incluidos acentos descompuestos.
- **Seguridad contra ambigüedad:** se excluyeron «di» (imperativo de decir), «ri» (imperativo de rir) y «vi» (posible número romano VI en títulos/epígrafes) por homografía o ambigüedad.
- **Abstenciones:** inglés, idioma und, formas no listadas, sujetos explícitos y predicados precedidos por adverbios. No cubre sujetos de segunda/tercera persona ni subordinadas.
- **Pruebas definidas:** 26 casos positivos/negativos, singular/plural ES/PT, mayúsculas, diacríticos, offsets UTF-16, citas, sujetos explícitos, adverbio inicial, homógrafos excluidos, idiomas no soportados, límites, determinismo e integración del adaptador. No ejecutadas.
- **Archivos creados:** src/implicit-subject-candidates.ts, tests/implicit-subject-candidates.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, package.json, tests/entity-mentions.test.mjs, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md, docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y este registro.
- **Validación:** inspección del diseño y rutas de código; no hay checkout ejecutable. No se afirma typecheck, build ni tests aprobados.
- **Versiones:** paquete/adaptador 0.9.0, módulo 0.1.2, contrato común 1.0.0 sin cambios.
- **Siguiente paso:** ejecutar validación integral de paquete en checkout real y evaluar formas con corpus anotado antes de ampliar el perfil.


## 2026-11-29 — Adaptador de modelo canónico estructural (NAR-002)

- **ID estable:** 2-NAR-002-CANONICAL-DOCUMENT-ADAPTER-01.
- **Objetivo:** consumir el modelo canónico TXT/Markdown v1.0.0 sin importar código del paquete 1 y convertirlo en DocumentSnapshot local con preservación estructural y trazable.
- **Implementación:** adaptCanonicalTextDocument valida la versión de esquema/contrato, identidad, revisión, source, codificación, BOM, mapa de offsets, nodos, estructura preorden, readingOrder, rangos, extractos, atributos, árbol padre/hijo, métricas de cobertura, incidencias y procedencia.
- **Preservación:** conserva texto literal, metadatos de fuente, checkpoints byte↔UTF-16, estructura, IDs deterministas de origen y orden de lectura. La salida se clona/congela; la entrada no se altera.
- **Idioma:** no forma parte del modelo canónico v1.0.0. El adaptador exige que el consumidor lo proporcione o asigna und con advertencia; no adivina por texto o filename. Contrato común v1.0.0 limita etiquetas locales a es/pt/en/und.
- **Abstenciones:** solo TXT/Markdown; rechazo >2M unidades UTF-16, nodes >50k por defecto/100k máximo, issues >10k, checkpoints >262146; versiones o estructuras inválidas. No trunca ni descarta silenciosamente.
- **Pruebas definidas:** 42 casos positivos/negativos: adaptación básica, encabezados/listas/separadores anidados, idioma no inferido, estado partial, brechas, contadores, offset map, surrogates, extractos, líneas de origen, recorrido preorden, readingOrder con huecos, atributos, idioma inválido, límites, freeze, determinismo, no mutación e aislamiento. No ejecutadas.
- **Archivos creados:** src/canonical-document-adapter.ts, tests/canonical-document-adapter.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, package.json, docs/ARQUITECTURA_Y_API.md, docs/AUDITORIA_INICIAL.md, docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y este registro.
- **Validación:** inspección estática del wire schema v1.0.0 y rutas del adaptador. No se dispone de checkout ejecutable; no se afirma typecheck/build/tests aprobados. Pendiente suite del paquete y fixture cruzado con el builder real de Carpeta 1.
- **Versiones:** paquete/adaptador 0.10.0; adaptador de entrada 0.1.0; contrato común 1.0.0 sin cambios.
- **Siguiente paso:** validar el paquete real y ejecutar fixture cruzado con el constructor canónico de Carpeta 1 en un mismo snapshot.


### Nota de continuidad — modelo canónico de libro disponible en main

Carpeta 1 ha publicado `CanonicalBookModel` v1.0.0 además del modelo documental. El adaptador 0.1.0 de esta área aún no compone el libro: adapta un documento individual. La siguiente tarea estructural es `2-NAR-002-CANONICAL-BOOK-ADAPTER-01`, que debe validar cada referencia documental y preservar contenedores/procedencias y orden editorial sin inferir estructura ausente.


## 2026-11-29 — Adaptador de libro canónico multi-documento (NAR-002)

- **ID estable:** `2-NAR-002-CANONICAL-BOOK-ADAPTER-01`.
- **Objetivo:** consumir `CanonicalBookModel` v1.0.0 de Carpeta 1 y recuperar el conjunto de snapshots documentales en orden editorial, sin importar código de otras áreas ni inferir estructura.
- **Implementación:** `adaptCanonicalBook` en `src/canonical-book-adapter.ts`; tipos wire locales, con adaptación interna delegada a `adaptCanonicalTextDocument`.
- **Integración:** `canonical-book.v1.0.0` se anuncia como contrato de entrada independiente; no aparece como operación narrativa ni se modifica `CONTRATO_INTEGRACION.md`.
- **Validación de libro:** root ID versionado; IDs únicos/versionados; tipos permitidos; jerarquía volumen/parte/capítulo; enlaces padre/hijos; preorden completo; orden de hermanos explícito, ascendente y sin duplicados; readingOrder exacto.
- **Validación documental:** un modelo por cada documentRef y sin extras/duplicados; compara projectId, documentId, revision, rootId, schemaVersion, status, sourceFormat, byteLength y textLengthUtf16; rechaza proyectos mezclados y modelos ausentes.
- **Procedencia:** valida tipo, documentId, locator y evidencia literal opcional sobre el texto y revisión adaptados; respeta límites de pares sustitutos UTF-16.
- **Estados/idioma:** propaga parcialidad, advertencias y omisiones por documento; idioma explícito o und, sin adivinación.
- **Presupuestos:** valores predeterminados 1.000 documentos, 10.000 contenedores, 50.001 nodos y 25.000.000 unidades UTF-16 agregadas; máximos configurables 10.000, 250.000, 260.001 y 100.000.000 respectivamente. Rechazo explícito sin truncamiento.
- **Pruebas definidas:** 42 casos positivos/negativos para orden, input shuffled, evidencia, estado parcial, refs faltantes/extra/duplicadas, revisiones, raíz, bytes/UTF-16, proyectos, contadores, procedencia, UTF-16, jerarquía, preorden, presupuestos, idioma, arrays con huecos/accesores, mutabilidad y determinismo. No ejecutadas.
- **Archivos creados:** `src/canonical-book-adapter.ts`, `tests/canonical-book-adapter.test.mjs`.
- **Archivos modificados:** `src/adapter.ts`, `src/index.ts`, `package.json`, `tests/canonical-document-adapter.test.mjs`, arquitectura, auditoría, backlog, estado, plan y esta bitácora.
- **Validación estática:** se eliminó una declaración duplicada del presupuesto de contenedores y se corrigió un fixture de ID documental detectados durante revisión manual. No se dispone de checkout ejecutable; no se ejecutaron typecheck/build/tests ni fixture cruzado con `buildCanonicalBookModel`; no se afirma que la suite pase.
- **Versiones:** paquete/adaptador 0.11.0; adaptador de libro 0.1.0; contrato común 1.0.0 sin cambios.
- **Siguiente paso:** validar la suite real y ejecutar un fixture compartido entre el builder de Carpeta 1 y este adaptador.


## 2026-11-29 — Adaptador de resultado EPUB canónico (NAR-002)

- **ID estable:** 2-NAR-002-CANONICAL-EPUB-IMPORT-ADAPTER-01.
- **Objetivo:** consumir el bundle serializable producido por buildCanonicalEpubImport sin acoplar paquetes, leer binarios o reanalizar XHTML.
- **API:** adaptCanonicalEpubImport({ importResult, languagesByDocument?, budgets? }) en src/canonical-epub-import-adapter.ts.
- **Contrato anunciado:** canonical-epub-import.v1.0.0, separado de operaciones narrativas.
- **Entrada preservada:** libro/documentos, metadata EPUB, referencias spine, referencias XHTML por documento, page breaks y separadores globales.
- **Validación:** correspondencia exacta book/documents/spine, IDs, root, revisión, bytes UTF-8/longitudes, rangos globales, título y evidencia, excerpts, markup UTF-16 por recurso, page breaks, separadores, idiomas, warnings y budgets.
- **Offsets:** referencias XHTML/page breaks son locales al documento y offsets de marcado se reinician por cada spineIndex; separadores usan ámbito combinado EPUB y no se convierten a evidencia de documento.
- **Estados:** se corrigió adaptCanonicalBook para admitir estado global partial con documentos complete cuando el importador ha omitido recursos no lineales. La causa global no detallada se conserva como warning/omisión.
- **Idioma:** usa etiqueta EPUB exacta solo si es es/pt/en/und; tags como en-US se conservan en source metadata, pero no se adivinan ni convierten. Overrides de consumidor por documentId.
- **Presupuestos:** máximos del esquema actual: 2.000 docs, 250.000 referencias, 100.000 page breaks y 2.000 separadores; texto agregado UTF-16 25M por defecto y 100M máximo.
- **Pruebas definidas:** 26 casos con fixture wire local basado en la forma y convenciones de los tests públicos de Carpeta 1. No se ejecutan buildCanonicalEpubImport ni las pruebas reales de Carpeta 1; no es una prueba cruzada runtime.
- **Archivos creados:** src/canonical-epub-import-adapter.ts, tests/canonical-epub-import-adapter.test.mjs.
- **Archivos modificados:** src/canonical-book-adapter.ts, tests/canonical-book-adapter.test.mjs, src/adapter.ts, src/index.ts, package.json, tests/canonical-document-adapter.test.mjs, docs de arquitectura/auditoría/backlog/estado/plan y bitácora.
- **Validación:** revisión estática de los contratos wire publicados; títulos matched-in-text contrastados contra la primera línea completa exacta; offsets markup/pagebreak por spineIndex; separadores globales cotejados contra brechas del spine. No hay checkout ejecutable. No se ejecutaron typecheck/build/tests y no se declara pase.
- **Versiones:** paquete/adaptador 0.12.0; adaptador EPUB 0.1.0; adaptador libro 0.1.0; contrato común 1.0.0 sin cambios.
- **Siguiente paso:** ejecutar build/tests y prueba cruzada runtime con el importador EPUB real de Carpeta 1.


## 2026-11-29 — Portado del análisis ampliado de sujetos implícitos a main (NAR-005)

- **Objetivo:** conservar la evolución del detector de sujetos implícitos e incorporarla sobre el paquete vigente 0.12.0 sin fusionar una rama divergente ni sobrescribir los avances recientes de la carpeta.
- **Estado previo verificado:** `main` contenía el paquete/adaptador 0.12.0, el extractor de sujetos implícitos 0.1.2 y 26 declaraciones de prueba. El adaptador ya anunciaba `canonical-epub-import.v1.0.0`.
- **Riesgo detectado:** la rama `work/implicit-subject-morphology-v1` estaba 68 commits por delante y 146 por detrás de `main`. No se fusionó ni se hizo rebase automático.
- **Decisión:** trasladar solo los dos archivos propios del extractor y las capacidades relacionadas del adaptador, preservando los contratos actuales de documento/libro/EPUB y los demás módulos de `2/`.
- **Implementación:** primera persona singular/plural ES/PT en onset, después de coordinantes y subordinantes; exclusión de formas homógrafas; offsets UTF-16 exactos; marcadores Unicode NFC/NFD; segmento subordinado con método de límite declarado; relación morfológica principal-subordinada que nunca afirma identidad/correferencia; patrones compilados una vez por documento y resultados deterministas.
- **Versiones:** paquete/adaptador 0.12.1; extractor 0.1.6; contrato común 1.0.0 sin cambios.
- **Pruebas definidas:** se portaron 63 declaraciones de prueba. No se ejecutaron.
- **Verificación realizada:** lectura remota de los archivos de `main` y de la rama de trabajo; comprobación de versiones, exportación pública, capacidades, nombres de pruebas, ausencia de duplicados y documentación. No equivale a typecheck/build/tests.
- **Validación pendiente:** ejecutar `npm install`, `npm run typecheck`, `npm run build` y `npm test` en un checkout Node 22.13+ con TypeScript 5.9.x. La terminal disponible no pudo resolver GitHub y el conector no ofrece ejecución Node remota para este paquete.
- **Límites:** inventarios cerrados ES/PT; el tramo subordinado se delimita por primera coma o final de oración; no hay árbol sintáctico, calibración de precisión/recobrado ni resolución de correferencia. No se atribuye identidad del narrador/personaje.
- **Documentación añadida/actualizada:** `docs/IMPLICIT-SUBJECT-RELATIONS-0.12.1.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` y esta bitácora.
- **Commits:** código extractor `d6e01606dccc586a22e8f9eed7196a258cc7ae36`; suite de 63 pruebas `f58d699089802a3218848af3b51c54ca6a301e28`; regresión del adaptador/contrato EPUB `8abd36f20ad3b9a3e55a3e43f3182c23ed3fe137`; adapter `a405a3146a6ff59ce32f50512403a1cca3f4458d`; documentación de estado/plan/backlog y bitácora incorporada en commits secuenciales de la misma tanda. La prueba del adaptador verifica la versión 0.12.1 y conserva `canonical-epub-import.v1.0.0`.

## 2026-11-29 — Registro versionado y auditoría estática de extractores (NAR-001/NAR-002)

- **Objetivo:** inspeccionar módulos existentes antes de diseñar la orquestación; exponer metadata versionada de capacidades, contratos, dependencias y presupuestos.
- **Hallazgo central:** pronoun-antecedents recibe ExplicitPronounReference[] y no detecta pronombres en texto crudo. Requiere un proveedor upstream explícito. Los extractores descriptivos, pronominales, relativos, de sujeto compartido y de gapping reutilizan entity-mentions; el sujeto implícito no depende del catálogo.
- **Cadena de entrada:** canonical-document-adapter → canonical-book-adapter → canonical-epub-import-adapter; son adaptadores de modelos serializables, no lectores de archivos.
- **Implementación:** nuevo src/extractor-registry.ts con 11 módulos, 8 extractores y 3 adaptadores; IDs estables; versiones importadas de cada módulo; capacidades; contratos; idioma/perfil; entradas/salidas; dependencias internas/externas; presupuestos por defecto/máximos; archivo y declaraciones de prueba. La estructura se congela; se ofrecen getNarrativeModuleRegistry() y getNarrativeModuleById().
- **Integración pública:** src/index.ts exporta el registro; el adaptador anuncia narrative-extractor-registry.versioned-metadata; paquete/adaptador 0.12.2. Contrato común 1.0.0 sin cambios.
- **Pruebas añadidas:** 9 casos para IDs, inmutabilidad, lookup, dependencias internas, dependencia externa de pronombres, cobertura lingüística, consistencia con capacidades/contratos, presupuestos y cadena de adaptadores canónicos. Se ajustó una prueba previa para esperar la versión 0.12.2.
- **Total de suite definida:** 329 declaraciones en 12 archivos. Ninguna prueba se ejecutó en esta tanda; no se afirma typecheck, build ni tests aprobados.
- **Documentación:** docs/REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2.md, estado, plan, backlog técnico y esta bitácora.
- **Validación pendiente:** el contenedor no resuelve github.com; no se puede crear checkout ni descargar TypeScript 5.9.x. El TypeScript global es 5.8.3, inferior al rango declarado por el paquete. Ejecutar npm ci, npm run typecheck, npm run build y npm test en Node 22.13+ y TypeScript 5.9.x, todos sobre un mismo commit.
- **Límites del registro:** es metadata estática; no planifica ni ejecuta DAG, no mide coste, no administra caché/invalidation, cancelación o concurrencia. NAR-001 y NAR-002 permanecen parciales hasta completar consumers/costes/runtime.
- **Commits relevantes:** registro 023b66ca4b267150d35fc59557f816e0931ff1ab; tests de registry 5135e0d7454c1bfd172e667717141ae728c5571d y ajuste 9fa7208ea03ea17190f7530067e09a76d28b8daa; adaptador 6ced44b92b4618bc11632be8e42b9652d8335509; paquete 4bfb0846296581d20ebc63981419c4b14428ad07; export público 5555d91d9e5bac8c86e3b458772e5d93a5308c53; prueba de versión/capacidad ca77e534f3a78af83a15a2d02ffa84a32d985e91; auditoría b228188b5cf76d1bf7b55c2f01e4310343e22f06; estado 804a20abd66e177e18f56928028887dba17a23da; backlog fbd9f5e625f5df5dd32588ced61aaf238be5e851.

### Comprobación estática complementaria del registro 0.12.2

- **Imports y exports:** se inspeccionaron todos los símbolos importados por extractor-registry.ts contra los exports de los módulos fuente; no se encontraron nombres sin export ni rutas de módulo ausentes.
- **Grafo declarado:** 11 IDs únicos y todas las dependencias internas apuntan a un ID registrado.
- **Presupuestos:** 33 comparaciones estáticas entre defaultBudgets y maximumBudgets; todas las constantes se resolvieron y cada máximo fue mayor o igual al valor por defecto.
- **Capacidades:** las 12 capacidades de extracción del registro coinciden con las del adaptador. La capacidad de metadata narrative-extractor-registry.versioned-metadata es adicional y se prueba aparte.
- **Suite:** 320 declaraciones previas + 9 pruebas del registro = 329 declaraciones definidas en 12 archivos; sin ejecución.
- **Corrección de tipado preventivo:** se aisló el congelado de languageSupport en freezeLanguageSupport para preservar explícitamente la unión discriminada y congelar también los arrays de códigos.
- **Commits adicionales de esta revisión:** congelado de metadata `b03030d4004747ed86a4884b022237e3ee772bac`; prueba de congelado de languageSupport `4e4473b70313b54007ce1bb906052e7ecac66b95`.

## 2026-11-29 — Planificador DAG por artefactos y revisión documental (0.12.3)

- **Objetivo:** pasar del registro estático de módulos a un planificador reproducible que determine orden, prerrequisitos, artefactos faltantes, proveedores ambiguos y presupuestos antes de cualquier ejecución.
- **Arquitectura:** nuevo `src/execution-planner.ts`; separa `implementationDependencies` (imports/helpers, sin etapa propia), `executionPrerequisites` (prerrequisitos declarados) y `artifactPrerequisites` (aristas derivadas de artefactos producidos/requeridos). No se infieren dependencias de ejecución a partir de imports.
- **Selección explícita:** solo se consideran productores que el caller incluyó en `requestedModuleIds`. Un único productor seleccionado permite crear una arista; varios productores bloquean hasta `artifactBindings`; un productor no se añade automáticamente.
- **Aislamiento y procedencia declarada:** los artefactos disponibles requieren `artifactId`, `projectId` y `documentRevisions`. El proyecto debe coincidir, el mapa de revisiones de la solicitud debe ser exacto respecto a `documentIds`, los artefactos documentales deben cubrir exactamente esos documentos y las revisiones deben coincidir. Se publica `NARRATIVE_ARTIFACT_SCOPES` para 24 artefactos con alcance project/documents.
- **Límite de confianza:** solo se comprueba metadata declarada por el caller; el planificador no inspecciona payloads ni certifica procedencia real. El futuro ejecutor debe verificar contenido real, revisión y procedencia.
- **Orden/presupuesto:** orden topológico determinista; máximo 50 módulos/etapas, 1.000 documentos y 500 artefactos; `maxStages` 25 por defecto; overrides de budgets solo con claves declaradas y dentro de máximos. El plan informa stages schedulable/blocked, plan schedulable/partial/blocked, omissions y `executionState: not-executed`.
- **Integración pública:** `src/index.ts` exporta planner; adapter anuncia `narrative-execution-planner.dag-plan-only` y acepta `narrative-execution-plan` para validar la solicitud. Paquete/adaptador 0.12.3; registry 0.2.0; planner 0.1.0; contrato común 1.0.0 sin cambios.
- **Pruebas nuevas:** 23 declaraciones en `tests/execution-planner.test.mjs` para orden, imports vs DAG, faltantes, dependencias externas, EPUB, presupuestos, límites, aislamiento, proveedores ambiguos/seleccionados, alcance de proyecto/documento y revisión exacta.
- **Total definido en la suite:** 353 declaraciones en 13 archivos; nombres del planificador sin duplicados. Ninguna prueba se ejecutó. Typecheck/build tampoco ejecutados.
- **Revisión estática:** 11 módulos/IDs, 24 artefactos con scope; todos los artefactos requeridos/producidos tienen scope; módulos y capabilities siguen enlazados al registro y al adapter. No se afirma compilación.
- **Validación pendiente:** el paquete requiere TypeScript `^5.9.3`; el global disponible es 5.8.3. Node disponible es 22.16.0. El contenedor no resuelve `github.com`, por lo que no se pudo hacer checkout/instalar TS 5.9.3 y ejecutar `npm ci`, `npm run typecheck`, `npm run build` o `npm test`.
- **Siguiente paso:** ejecutar las 353 pruebas/typecheck/build en un checkout Node 22.13+ / TypeScript 5.9.x. Después diseñar un ejecutor separado con validación real de payload/procedencia, estados de ejecución, coste medido, cancelación, caché e invalidación; el planner actual no ejecuta extractores.
- **Commits relevantes:** registry schema/artifact fields `80dec4464859f6cf0b0e5c96db3117c9c98ca6c9`; planner `0044fa3af0a4e4b6fa3d481cbd80b56c99addb5e`; artifact-edge graph `d230fa6036a78eeb9e1a1696117621a3ba22006c`; planner API/adapter/package/export `5b9f6656f241e8839f714aaf377ec7830ba9c40b`, `9b1d97fd1fb93465bad4a5e3afd3bc7551779bde`, `f42357e0fd68365950ea307d7e834f41be434067`, `10be1c14f1c332597b8826b69351218d2d8e9bd2`; project/document scope `74257abe4ca54fba4b75774cc6e1c99442e7fe4b`; revision validation `0cc16335eb02245a285f6aa777627231d5f53fd6`; exact-set rejection `ab9f061ec192284a1a98986e8698ef6b6fa48905`; final planner regression test `12c000f77c8677d54942057c5d9b51a1feafd294`; doc `6ac52c569bc4028411236542525b22c2fd521d4c`; progress `39495f11b3ec576255ad96a15d906b121eff6d21`; plan `037a6fa7189cdfdbb968e4cd44de8206c51df5c7`; backlog `de9b666d7c20f25027b904913ef05a253b587b3c`; actualizaciones de recuento doc/status/plan/backlog en commits secuenciales posteriores.
- **Concurrencia:** antes de cerrar se verificó el último commit observado en el repositorio; el commit más reciente inspeccionado modificó únicamente `3/tests/narrative-causality-finding-adapter.test.mjs`, fuera de `2/`, y no fue modificado.

## 2026-11-29 — Ejecutor secuencial del DAG y handlers explícitos (0.12.4)

- **Objetivo:** llevar el planificador de una descripción validada a una ejecución secuencial controlada, sin descubrir/importar extractores automáticamente y manteniendo los límites de proyecto/revisión.
- **Implementación:** nuevo `src/execution-runner.ts`; export `executeNarrativeExecutionPlan(input)`. El caller suministra plan, artefactos iniciales, dependencias externas reconfirmadas, mapa `moduleId → handler`, reloj monotónico, callback de cancelación y presupuestos.
- **Validación del plan:** comprueba planner 0.2.0 y registry 0.2.0, contratos/IDs de módulo, presupuestos, `artifactProviders`, `artifactPrerequisites`, orden topológico, estado de etapas, proveedores ambiguos y dependencias previas. Crea una copia profunda congelada del plan antes de invocar handlers para evitar TOCTOU.
- **Ejecución:** secuencial, un handler por etapa; no hay imports dinámicos ni dispatch implícito. El handler recibe solo los artefactos requeridos, el productor seleccionado, revisiones de documento, dependencias externas confirmadas y métodos de polling.
- **Artefactos:** envoltorio estricto `artifactId/projectId/documentRevisions/payload`; comprueba scope project/documents, conjunto exacto de documentos y revisiones. Payload JSON se copia/congela; rechaza getters, setters, símbolos, prototipos, propiedades extra, arrays sparse, ciclos, funciones, undefined, valores numéricos no finitos, profundidad/nodos/unidades fuera de presupuesto.
- **Atomicidad por etapa:** `complete` requiere todos los outputs declarados. El lote solo se almacena tras validar todos sus elementos. Cualquier respuesta `partial` requiere al menos una advertencia u omisión y descarta todas sus salidas; fallos, cancelaciones y salidas inválidas también se descartan. Las etapas downstream exigen que todos sus prerrequisitos estén `completed`.
- **Estados:** etapas completed/partial/blocked/unavailable/failed/cancelled; run complete/partial/blocked/unavailable/failed/cancelled. Los módulos omitidos por el límite del plan preservan el estado final partial y aparecen en omisiones.
- **Cancelación/tiempo:** deadline global usa reloj monotónico del caller. `shouldStop()` permite polling cooperativo de cancelación y deadline; la cancelación observada queda latched. No crea timers ni interrumpe un handler que ignora el polling o nunca retorna; el deadline se detecta al volver.
- **Límites:** 120.000 ms globales; payload UTF-16 5 M por defecto/25 M máximo; 250.000 nodos JSON; profundidad 40; 500 artefactos por lote; 2.000 diagnósticos agregados/1 M unidades. No hay persistencia/reanudación, cache/invalidation, concurrencia, backpressure ni medición de coste CPU/memoria por módulo.
- **Integración pública:** `src/index.ts` exporta el runner; adapter 0.12.4 anuncia `narrative-execution-runner.explicit-handler-dispatch` y admite `narrative-execution-run` como nombre del sobre de operación. Esto no significa que el adapter seleccione handlers: la función tipada exige el mapa explícito.
- **Versiones:** paquete/adaptador 0.12.4; registry 0.2.0; planner 0.2.0; runner 0.1.0; contrato común 1.0.0 sin cambios.
- **Pruebas definidas:** 35 del runner + 25 planner + 10 registry + 320 de módulos/adaptadores = **390 declaraciones en 14 archivos**. Los nombres son únicos en la revisión estática. Ninguna prueba se ejecutó.
- **Validación pendiente:** no se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`. Node disponible: 22.16.0; TypeScript global: 5.8.3, pero package requiere `^5.9.3`. El entorno no resuelve `github.com`; no se obtuvo un checkout/dependencia reproducible. La revisión de exports, IDs, conteos y referencias no sustituye typecheck/build/runtime.
- **Siguiente:** validar 0.12.4 con TypeScript 5.9.x y toda la suite; después construir handlers explícitos con fixtures/evidencias reales para el adaptador documental y extractores, y prueba cruzada del productor EPUB de Área 1 con el adaptador del Área 2 en el mismo snapshot. Mantener el handler contract separado de la selección/autorización del host.
- **Commits principales:** runner `90b22df19ab9c8d9bc15e8e9b2289e3a5c8f2b2f`; blindaje de inputs/contrato `cfd4251cdb8b56dada6f5df95847ee5e0e084bf4`; snapshot y validación de DAG `f5bde933e36338d82ba0fc8612fb19cd54cb6e81`; reconfirmación de dependencias externas `f9d339a7f6304c480daf10eccaf98446b795656b`; validación de arrays `059c72021a44b92934fa5e7492b0e18f44d27d1b`; polling de deadline/cancelación `d534ad8f79e7f7c6e0a75674c4ddb3dae172a7f5`; estado de etapas/plan `1077e3788edcd0c65af87a5bc2d913c435b48a41`; salida y pruebas del runner `d93a1a34cacf8557f829430388ef4d9d1bad659e`, `765bad44a65990b2474fa45418c0121f0daf8daa`, `9dc324c7847a184b5036a0444b5301c310088cec`, `993cea5b67fc01e02dda9e891cce44d168b14ae2`, `8a9d39063a19ee2afa04a02392739ee56dd6f243`, `dc9b7c8baab5675a39cfb59ed314c67d8473a54d`; adapter/index/package `c0d66311203ca9560520a214d958ab480f7eb5d5`, `23cb7657ee70f6ce80a9b021a65d540a65f8c650`, `7baf550077ed8460046f894c90c4965249c59fb6`; doc `298da05e3996441a19f25c0d07d5e18479eda5c7`; estado `0e252934b739f34c039de9fcae9ccbd092adcd9f`; plan `e45f2da7ee391f53510496da3814e3adaec07ab5`; backlog `e65ad5d96c605a38552726f3c096c3e75313c381`.


## 2026-11-29 — Handlers nativos de primera parte (0.12.5)

- **Objetivo:** conectar módulos ya implementados al ejecutor secuencial con contratos reales, sin crear extractores ficticios ni inferir dependencias externas.
- **Firmas auditadas:** `adaptCanonicalTextDocument`, `discoverEntityMentions`, `discoverDescriptiveMentionCandidates`, `discoverRelativeClauseCandidates`, `discoverSharedSubjectCandidates`, `discoverVerbalEllipsisCandidates` y `discoverImplicitSubjectCandidates`.
- **Implementación:** nuevo `src/built-in-handlers.ts`, versión 0.1.0; exports `getBuiltInNarrativeHandlerModuleIds()`, `getBuiltInNarrativeHandlers(ids)` y `getUnavailableBuiltInNarrativeHandlerModuleIds()`.
- **Handlers disponibles (7):** adaptador canónico documental, menciones de entidades, menciones descriptivas, cláusulas relativas, sujeto compartido, elipsis verbal y sujeto implícito.
- **Adaptación canónica:** recibe modelos por documentId; verifica identidad, proyecto y revisión antes de llamar a `adaptCanonicalTextDocument`. No deduce idioma ni título. Produce snapshots y estructura solo si todos los documentos se adaptan completamente.
- **Extractores:** recorren snapshots en orden documental, verifican catálogo del mismo proyecto y presupuestos; agrupan findings por documentId conservando evidencia y offsets UTF-16. Sujeto implícito devuelve dos artefactos distintos.
- **Catálogo:** exige proyecto uniforme, IDs únicos y alias únicos, y respeta límites publicados. No crea ni aprende entidades del texto.
- **Atomicidad:** si cualquier documento queda parcial, el wrapper devuelve parcial sin artefactos; el runner no propaga salidas parciales a consumers.
- **Exclusiones (4):** perfiles descriptivos revisados, proveedor de referencias pronominales, adaptador de libro y adaptador EPUB. La API rechaza explícitamente IDs sin handler nativo.
- **Integración:** export desde `src/index.ts`; adapter 0.12.5 anuncia `narrative-execution-runner.first-party-handlers` y acepta `narrative-built-in-handlers`. La validación del sobre no ejecuta handlers.
- **Pruebas:** 11 nuevas en `tests/built-in-handlers.test.mjs`; incluyen canonical→snapshot→entity-mentions, seis extractores con el mismo snapshot, identidad/revisión, proyecto/IDs, idioma no soportado, evidencia UTF-16 e inmutabilidad.
- **Suite total:** 401 declaraciones en 15 archivos; no se ejecutaron tests, typecheck ni build.
- **Versiones:** paquete/adaptador 0.12.5; registry/planner 0.2.0; runner 0.1.0; built-in handlers 0.1.0; contrato común 1.0.0 sin cambios.
- **Limitaciones:** sin handlers de libro, EPUB, perfiles revisados o detector pronominal; sin persistencia/reanudación, caché, concurrencia, invalidación o interrupción forzada. El host aporta modelos y catálogo.
- **Validación pendiente:** TypeScript global 5.8.3 frente al requisito `^5.9.3`; entorno sin resolución de `github.com`. No se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`.
- **Commits principales:** source `98b13f7f6000eda0b76cd8d9594016284622a1dc`; integration tests `80d52150659a9df0dda662f529c99dea5b6731f1`; source refinement `c9ed7174826cefb5dff539a81d096887e7ed57ae`; adapter `dfb8e8801af4e0575474295f2fe8eb7a36906f50`; index `39a21e4d366a633f48b6fd8e3fde438532124d38`; package `a573b64928a607084f7dadd83ba9f205a1d4a7f8`; doc `15aee39c0c9e371e98623d1db9fe213e3fa9c7de`; state `e15c035df8ef4434c62f03ab25585f952425beb5`; plan `31adb2cd9952041cdaa1f14dd24b766e9e8cb812`; backlog final `eab2627bd0d13dd996926be8a983c451ac2f97d0`; runner doc follow-up `b33d3d7a9ec2a4ba280a6fa786bd143492a33f6d`.


## 2026-11-29 — Handlers nativos 0.12.6: integración de antecedentes pronominales

- **Objetivo:** conectar el extractor de antecedentes pronominales al ejecutor nativo, sin inventar un detector de pronombres que aún no existe.
- **Auditoría previa:** el código contiene handlers para adaptadores canónico documental, libro y EPUB. La documentación 0.12.5 no reflejaba estos dos últimos; el inventario se corrige sobre el código vigente.
- **Implementación:** `NarrativeExplicitPronounReferencesPayload` y lector de `narrative.explicit-pronoun-references`, con referencias serializables separadas por documentId.
- **Validación:** cobertura exacta del snapshot, IDs únicos, rol speaker/addressee, estado unresolved, revisión vigente, offsets enteros UTF-16 y coincidencia literal de excerpt.
- **Ejecución:** `createPronounAntecedentsHandler` consume snapshot, catálogo del mismo proyecto y referencias del proveedor externo. Respeta lookback/references/assessments y exige `explicit-pronoun-reference-provider`; sin dependencia el plan queda blocked.
- **Semántica:** usa `discoverPronounAntecedentCandidates`. No detecta pronombres en texto crudo, no evalúa concordancia y no confirma correferencia. Los resultados permanecen como candidatos con resolución no confirmada.
- **Atomicidad:** presupuestos excedidos o resultado partial suprimen el artefacto completo; no se publica un subconjunto como completo.
- **Inventario:** diez handlers disponibles: documental, libro, EPUB, menciones de entidades, descripciones, antecedentes pronominales, cláusulas relativas, sujeto compartido, gapping y sujeto implícito. Solo `reviewed-descriptive-references` sigue sin handler nativo.
- **Versiones:** paquete/adaptador 0.12.6; built-in handler set 0.2.0; registry/planner 0.2.0; runner 0.1.0; contrato común 1.0.0.
- **Pruebas definidas:** 20 en `tests/built-in-handlers.test.mjs`; 410 declaraciones en 15 archivos bajo `tests/` (conteo estático del árbol final). No se ejecutaron.
- **Verificación:** npm ci, typecheck, build y npm test pendientes. Node 22.16.0/npm 10.9.2 disponibles; TypeScript global 5.8.3 frente a ^5.9.3; no hay resolución DNS de github.com ni checkout reproducible.
- **CI:** el workflow actual no incluye `2/**` en filtros push/pull_request y su working-directory es Área 1. No se modificó fuera de la carpeta autorizada.
- **Documentación:** `docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.6.md`, estado, plan y backlog sincronizados.
- **Commits de esta secuencia:** handler de pronombres `32512353c83967b0c807ca3aa3135927424bc608`; corrección de disponibilidad `5320d564d74621981cfd1c32997c1f604e893e6e`; pruebas de integración `35c6fbecc1f761b18077698f70814678aa9f090e`; alineación de versión en test de sujeto implícito `3f5501a8d7685641c0d09c60bfd9cea87f7beb34`; guía 0.12.6 `0e56a92de314f462e68e93ff145f96fcae10f4ed`.


## 2026-11-29 — Integración de asignaciones de participantes y antecedentes pronominales 0.12.7

- **Auditoría de origen:** lectura del módulo heredado `narrative-dialogue-participant-resolution.ts`, que exporta `resolveNarrativeDialogueParticipants`. Sus asignaciones proporcionan `participantSource`, `reviewStatus` y `unresolvedPronounReferences` con rol speaker/addressee y evidencia UTF-16. No se importó ni copió código fuente fuera de `2/`.
- **Decisión semántica:** descartar referencias sintéticas por forma del pronombre o proximidad. Solo referencias emitidas por asignaciones `participantSource: narrator-reported` se transfieren al extractor; `direct-dialogue` y `unresolved` no se usan para inferir el rol.
- **Contrato local:** `NarrativeDialogueParticipantAssignmentsPayload`, wire 1.0.0; productor `narrative-dialogue-participant-resolution`; artefacto `narrative.dialogue-participant-assignments`. Contiene documentos/revisiones, complete/limit-reached, processedInterventions y assignments.
- **Validación de entrada:** productor y versión exactos, cobertura documental, revisión de snapshot, processedInterventions igual al número de asignaciones, IDs únicos, proyecto/documento/revisión, reviewStatus candidate, participantSource permitido, rol speaker/addressee, estado unresolved, excerpt UTF-16 exacto y spans no duplicados.
- **DAG:** registry pronoun requiere el nuevo artefacto/dependencia; planner lo declara scope documents; adapter 0.12.7 anuncia capability. El handler consume el mapa, aplica lookback/references/assessments y devuelve partial sin artefactos si el productor o el extractor se trunca.
- **Handlers:** el código actual de main contiene once handlers nativos; se incorporó también el handler de perfiles descriptivos revisados con revisión humana y snapshots históricos. `getUnavailableBuiltInNarrativeHandlerModuleIds()` devuelve lista vacía.
- **Versiones:** paquete/adaptador 0.12.7; conjunto nativo 0.3.0; registry/planner 0.2.0; runner 0.1.0; wire de asignaciones 1.0.0; contrato común 1.0.0.
- **Pruebas definidas:** 29 en `tests/built-in-handlers.test.mjs`; 419 declaraciones en 15 archivos (conteo estático). Incluyen origen narrator-reported, dependencia ausente, revisión obsoleta, fuente direct-dialogue rechazada, upstream limit-reached, spans duplicados, versión/revisión del envelope y límite agregado de 5.001 referencias entre dos asignaciones.
- **Procedencia no autenticada:** el runner reconfirma el nombre de la dependencia, pero los artefactos iniciales se registran como `producedBy: caller`; no autentica el proceso productor. Se documenta como limitación, no como integración verificada.
- **Verificación:** no se ejecutaron npm ci, typecheck, build ni npm test. El entorno no obtiene checkout por DNS de github.com; TypeScript global 5.8.3 frente al requisito ^5.9.3. Las 419 pruebas son declaraciones, no resultados pasados.
- **CI:** el workflow visible no incluye `2/**` en filtros y trabaja desde Área 1; no se modificó fuera de `2/`.
- **Archivos funcionales:** `src/built-in-handlers.ts`, `src/extractor-registry.ts`, `src/execution-planner.ts`, `src/adapter.ts`, `package.json`, `tests/built-in-handlers.test.mjs`, `tests/execution-planner.test.mjs`, `tests/extractor-registry.test.mjs`, `tests/implicit-subject-candidates.test.mjs`.
- **Hardening adicional:** el lector de asignaciones acumula las referencias de todas las asignaciones de un documento y rechaza el sobre cuando la suma supera `MAX_PRONOUN_REFERENCES`. Se evita que el límite por asignación permita crecimiento agregado no acotado. Se añadió regresión con 5.001 spans distribuidos en dos asignaciones.
- **Commits principales:** bridge handler `268c0f969202f2a4ec53718d5cb7cc911655e829`; registry `90abe64bb3eabadb134daa51ef01eedd2a236bf5`; planner `2ac5d09245d2ba4ecf182bf7528f518c53206762`; adapter `fedfe95e9584bccf08766773178d5d9d4f6a7ea2`; package `21876614430ed93eabd7a3327f9330cb5efe540a`; tests de registry/planner/version `06e19c38e9615c1c89f6e4e7ddbf5a249c386cff`, `de1e2845b159d9a2df8ee526677540edf51fa948`, `51b2a7e9402f483cef4150105a34f1029b651304`; pruebas de asignaciones `63158dbb981479cf67e8f7e1db1359734162167b`, `bd3c2188596b718dd22d1f544d9853c65d503062`. Hardening del límite agregado `61f55427c78ae32168bf6e4cab03127dae62be28`; regresión de 5.001 referencias `6d8be5917622efb518e6537bd7a12a765f55e4f3`.


## 2026-11-29 — Handler de perfiles descriptivos revisados y cierre del inventario nativo (0.12.7)

- **Objetivo:** completar el último módulo del registro que carecía de handler nativo sin debilitar la exigencia de aprobación humana ni la procedencia de las etiquetas.
- **Implementación:** `createReviewedDescriptiveReferencesHandler` en `src/built-in-handlers.ts`; llama a `discoverReviewedDescriptiveReferences` para cada snapshot objetivo y produce `narrative.reviewed-descriptive-reference-candidates`.
- **Entradas:** `narrative.document-snapshot-set`, `narrative.entity-catalog`, `review.reviewed-descriptive-profiles` y `narrative.source-snapshots`. La dependencia `human-review-records-and-source-snapshots` debe declararse en el plan y reconfirmarse en el runner.
- **Aprobación:** cada etiqueta base requiere `review.status: approved`, reviewId no reutilizado por forma, reviewedAt entero seguro, sourceEvidence exacta y snapshot histórico que coincide por proyecto/documento/revisión. Variantes morfológicas requieren dimensiones, reviewId y evidencia propios; no se generan flexiones automáticamente.
- **Aislamiento:** los snapshots históricos deben ser del mismo proyecto, no duplicados y no pueden repetir el mismo par documentId/revision de un snapshot objetivo. Cada finding se agrupa por documento y conserva evidencia histórica y evidencia nueva.
- **Presupuestos:** profiles, labelsPerProfile, totalLabels, variantsPerLabel, sourceSnapshots, sourceTextUnits, labelUnits, patternUnits y matches. El cálculo del patrón incluye formas escapadas y separadores de alternancia; se usa presupuesto efectivo de la etapa.
- **Semántica:** la aprobación del perfil de origen no aprueba la referencia nueva. Los resultados se mantienen candidate; etiquetas compartidas conservan ambiguous. Si un documento del lote queda partial, no se emite artefacto para el lote completo.
- **Inventario:** conjunto nativo 0.3.0; once handlers disponibles y `getUnavailableBuiltInNarrativeHandlerModuleIds()` vacío. Los proveedores externos pueden seguir pendientes aunque el handler esté registrado.
- **Pruebas:** 4 escenarios nuevos para perfil aprobado histórico, ambigüedad compartida, dependencia humana ausente y rechazo de aprobación pendiente/evidencia fuente ausente. El archivo contiene 29 declaraciones; el árbol `tests/` contiene 419 declaraciones en 15 archivos. Se diferenciaron tres títulos repetidos y el inventario de nombres es único en la revisión actual. No se ejecutaron.
- **Versiones:** paquete/adaptador 0.12.7; handlers 0.3.0; registry/planner 0.2.0; runner 0.1.0; contrato común 1.0.0.
- **Límite de confianza:** el handler comprueba los metadatos, aprobación declarada y evidencia contra snapshots suministrados, pero no autentica criptográficamente a quien aprobó la etiqueta ni al proceso que transportó el artefacto. El host debe asegurar identidad, permisos y firma/procedencia del registro de revisión.
- **Validación pendiente:** npm ci, typecheck, build y suite sobre TypeScript 5.9.x. Node 22.16.0/npm 10.9.2; TypeScript global 5.8.3; no hay resolución DNS de github.com ni checkout reproducible.
- **Commits propios relevantes:** handler profile `107f1668cbf172e588c3bc87a439e28fea9618d5`; pruebas de perfiles `c6dceef9a0c5d1545ecb7c65a1ac99bd71280ef8`; corrección del inventario nativo `109479a2001c74b448d93e88abaaba076d76f96d`; presupuesto de patrón escapado `dd8c0d47c8fd5ac15441657938b70cb40632a447`; ficha `4b087ff9f2fad18ec55c75ba25660c7a46f44465`; estado `3c0006b9d24cd24822343ddf74c51eadb09ec3a0`; backlog `047a16494b2552ac84a0a9c322c9824c837f5508`; guía de perfiles `12304a26080ff5b966b5f3b068dcebcffcc8eaca`.


## 2026-11-30 — Validación CI aprobada de Área 2 y consumo en Área 3

- **Commit validado:** `f5d12af7deb6496942974ff73440e561cf688de4`. La comparación con el HEAD actual auditado confirma que los cambios posteriores no modificaron código ni pruebas de Área 2; fueron cambios documentales de Área 1.
- **Workflow:** [Area 2-3 narrative integration #46348730494](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46348730494), job `141617073866`, conclusión success.
- **Instalación:** `npm install --prefix 2` y `npm install --prefix 3` completados.
- **Compilación:** `npm run typecheck` y `npm run build` en Áreas 2 y 3 completados correctamente con Node 22.
- **Suite Área 2:** **421/421 aprobadas**, 0 fallidas.
- **Suite Área 3:** **624/624 aprobadas**, 0 fallidas.
- **Integración real Área 2→Área 3:** **8/8 aprobadas**, 0 fallidas.
- **Inventario actual:** 421 pruebas en 15 archivos; `tests/built-in-handlers.test.mjs` contiene 31 pruebas. El conjunto nativo mantiene once handlers (0.3.0).
- **Workflow global:** [Cross-area contract integration #46348698675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46348698675) completó typecheck/build de Áreas 1/2/3, suites de Áreas 2 y 3 e integración cruzada. Su resultado global fue failure porque la suite de Área 1 falló; no fallaron las etapas de Área 2, Área 3 ni la integración cruzada.
- **Cobertura CI:** `.github/workflows/area-2-3-integration.yml` filtra `2/**` y `3/**`; `.github/workflows/areas-1-2-3-integration.yml` filtra `1/**`, `2/**` y `3/**`.
- **Límite funcional pendiente:** la integración 2→3 valida el consumo de resultados de Área 2, pero falta una prueba end-to-end que invoque `resolveNarrativeDialogueParticipants`, proyecte su salida al envelope wire 1.0.0 y la entregue al handler de Área 2 y al consumidor de Área 3 sobre el mismo snapshot/revisión. También falta ejecutar libro/EPUB con productores reales de Área 1.
- **Confianza:** el runner sigue registrando artefactos iniciales como `producedBy: caller`; el identificador de dependencia no autentica criptográficamente la identidad del productor.


## 2026-11-30 — Cierre de compatibilidad TypeScript y validación 1→2→3

- Se cerraron errores de tipos en el plan/runner: tipo recursivo JSON mediante interfaz de objeto, proveedores de artefactos estrechados como strings antes de consultar el registro, revisión de estados de etapa desde la colección ya validada y callback de cancelación con firma explícita.
- `NarrativeExecutionPlan` declara ahora `documentRevisions`, ya emitido por el planificador.
- Se ajustó la lectura de etiquetas aprobadas para usar el valor validado retornado por `requireString`; se mantuvieron límites de patrón y se corrigieron diagnósticos de presupuesto agregado.
- Se reparó un fixture de libro que omitía `parentId` en nodos hijos directos. No se relajó la validación del contrato canónico para acomodar el fixture.
- **CI Área 2→3:** [#46349113267](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113267), typecheck/build aprobados, Área 2 **421/421**, Área 3 **628/628**, E2E 2→3 **8/8**.
- **CI completo:** [#46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256), typecheck/build de 1/2/3 aprobados; Área 2 **421/421**; integración 1→2→3 **14/14**.


## 2026-11-30 — Revalidación tras sincronizar documentación 0.12.7

- **HEAD de Área 2 validado:** `3a14436425d3d53a7d61c85f855b96c2f8057af1`.
- **Workflow:** [Area 2-3 narrative integration #46349155608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349155608), job `141618397577`, conclusión success.
- **Typecheck/build:** correctos en Áreas 2 y 3.
- **Pruebas:** Área 2 421/421; Área 3 628/628; integración real 2→3 8/8; ningún fallo.
- **Inventario:** el árbol de Área 2 contiene 421 pruebas en 15 archivos; `built-in-handlers.test.mjs` contiene 31. El conjunto 0.3.0 mantiene once handlers con correspondencia de IDs y funciones.
- **Documentación:** estado, plan, especificación, guía de handlers e interoperabilidad pronominal sincronizados con esta ejecución. Los cambios posteriores no modificaron código ni tests del área.
- **Pendiente de integración:** la ruta 2→3 pasa, pero todavía falta invocar el productor real `resolveNarrativeDialogueParticipants` y proyectar su resultado al envelope wire 1.0.0 en una sola ejecución compartiendo snapshot/revisión. Sigue pendiente también la prueba real de los productores libro/EPUB de Área 1 con sus adaptadores de Área 2.
- **CI global:** la ejecución anterior `46348698675` completó typecheck/build en las tres áreas y la integración cruzada; el job quedó en failure exclusivamente por la suite de Área 1. Las etapas de Área 2, Área 3 e integración cruzada concluyeron success.


## 2026-11-30 — Validación global 1–2–3 aprobada en el HEAD documental actual

- **HEAD verificado:** `ffc105e535510b8a91ac13149ed404a64f0acd3a`.
- **Workflow Área 2–3:** [#46349341303](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349341303), job `141618992304`, success. Typecheck/build de Áreas 2/3; Área 2 421/421; Área 3 637/637; integración 2→3 8/8.
- **Workflow global:** [#46349341224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349341224), job `141618992225`, success. Typecheck/build de Áreas 1/2/3; Área 1 386/386; Área 2 421/421; Área 3 637/637; integración cruzada 1→2→3 14/14.
- **Conclusión:** ambos workflows terminaron en success en el HEAD que incluye las actualizaciones documentales de Área 2. No queda un fallo CI abierto de las áreas 1, 2 o 3 en esta ejecución.
- **Pendiente funcional:** la integración pronominal consume una proyección serializable de asignaciones; aún falta invocar dentro de una misma prueba el productor real `resolveNarrativeDialogueParticipants` → proyección host → handler de Área 2 → adaptador Área 3, con snapshot/revisión idénticos. El runner no autentica criptográficamente la identidad del productor (`producedBy: caller`). La ruta libro/EPUB desde productores reales de Área 1 hasta los adaptadores de Área 2 requiere también un fixture end-to-end dedicado.


## 2026-11-30 — Revalidación posterior de Área 2

- **Área 2→3:** [GitHub Actions #46349473375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473375), typecheck/build aprobados, Área 2 421/421, Área 3 639/639 y E2E 8/8.
- **1→2→3:** [GitHub Actions #46349473483](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473483), typecheck/build aprobados, Área 1 390/390, Área 2 421/421, Área 3 639/639 y E2E 14/14.
- El cambio de Área 3 que motivó esta revalidación fue una guarda explícita para descriptor ausente en el registro de handlers; no alteró el contrato del runner de Área 2.


### 2026-11-30 — Revalidación vigente tras añadir el ejecutor explícito de Área 3

- [CI 2→3 #46350028106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028106): typecheck/build, Área 2 421/421, Área 3 650/650 y E2E 8/8.
- [CI completo #46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099): Área 1 391/391, Área 2 421/421, Área 3 650/650 y E2E 14/14.


### Último snapshot completo — 2026-11-30

- [CI 2→3 #46350191704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191704): Área 2 421/421, Área 3 651/651, E2E 8/8.
- [CI 1→2→3 #46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): Área 1 391/391, Área 2 421/421, Área 3 651/651, E2E 14/14; typecheck/build aprobados.


## 2026-11-29 — Invocación host del productor de participantes y artefacto wire (0.12.9)

- **Punto de partida:** main ya incluía el adaptador público de resultados `adaptNarrativeDialogueParticipantResolution` (versión 0.1.0), exportado desde `index.ts`, y los handlers nativos lo consumían mediante el contrato tipado. No se duplicó esa implementación.
- **Ampliación:** el adaptador ahora ofrece `invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact`, genérico sobre el input del productor. El anfitrión puede pasar directamente `resolveNarrativeDialogueParticipants` como callback sin que Área 2 importe código fuera de su carpeta.
- **Preflight transaccional:** se validan todos los documentos del lote antes de invocar callbacks: snapshot canónico, proyecto común, documentId único, input plano y coincidencia estricta projectId/documentId/revision/text. Un documento inválido evita que se ejecute cualquier callback.
- **Proyección:** después de invocar un resolvedor por documento, se aplica el adaptador público existente. Se crea `NarrativeExecutionArtifactInput` para `narrative.dialogue-participant-assignments`, con mapa de revisiones y envelope 1.0.0. La salida conserva estado partial/limit-reached, evidencia y roles sin confirmar correferencia.
- **Versiones:** adaptador de asignaciones 0.2.0; paquete/adaptador público 0.12.9; contrato wire 1.0.0 y contrato común 1.0.0 sin cambios.
- **Pruebas añadidas:** 10 casos nuevos en `tests/dialogue-participant-assignments-adapter.test.mjs`: callback/invocación única, consumo del artefacto por el runner y handler pronominal nativo, truncamiento parcial, preflight de inputs, aislamiento multi-documento/proyecto, direct-dialogue, evidencia stale/alterada y duplicados de asignación/intervención/span.
- **Documentación:** estado, plan y ficha técnica 0.12.9 actualizados. Se conserva explícitamente que el productor real y el adaptador de Área 3 no se ejecutan desde los tests de Área 2.
- **Límite de procedencia:** el host debe inyectar y autenticar la función correcta. `producedBy: caller` y el productor declarado en el envelope no autentican criptográficamente el proceso.
- **Validación:** typecheck/build/test/CI de este commit quedan por ejecutar y revisar. No se trasladan los resultados 421/421 o E2E de commits anteriores a esta revisión.


### Snapshot más reciente — 2026-11-30

- [CI 2→3 #46350594173](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594173): Área 2 434/434, Área 3 669/669, E2E 8/8.
- [CI completo #46350594161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594161): Área 1 398/398, Área 2 434/434, Área 3 669/669, E2E 14/14; typecheck/build aprobados.
- El registro previo 419/421 corresponde a un snapshot anterior; el fixture de proyectos mixtos y los contratos de capacidades ya pasan en la validación más reciente.


- **Preservación de regresión:** los 13 escenarios del adaptador previos a la invocación host se mantienen en `tests/dialogue-participant-assignments-contract.test.mjs`; los 10 escenarios nuevos de callback/runner están en `tests/dialogue-participant-assignments-adapter.test.mjs`. No se eliminó cobertura contractual anterior.


## 2026-11-30 — Proyector público del productor de participantes (0.12.8)

- **Objetivo:** quitar la proyección manual del host y reducir errores al trasladar el resultado de `resolveNarrativeDialogueParticipants` al DAG de Área 2.
- **Implementación:** nuevo `src/dialogue-participant-assignments-adapter.ts`; API `adaptNarrativeDialogueParticipantResolution({ documents: [{ snapshot, result }] })`; wire contract `1.0.0`; versión del adaptador `0.1.0`.
- **Integración:** `src/built-in-handlers.ts` consume el tipo/constante desde el nuevo módulo; `src/index.ts` lo exporta; `src/adapter.ts` anuncia `narrative-dialogue-participant-resolution.versioned-envelope-adapter`.
- **Validación:** snapshots vigentes y de un mismo proyecto, documento/revisión de assignments, IDs únicos, contadores, estado/status, origen narrator-reported para refs, roles, spans UTF-16 exactos, stale/altered evidence, duplicados y arrays/getters no permitidos.
- **Semántica:** conserva `limit-reached`; solo proyecta refs de asignaciones `narrator-reported`; no detecta pronombres ni correferencia. Las colecciones nominales de candidates se validan como objetos acotados pero se descartan porque el extractor pronominal no las consume.
- **Límites agregados:** 1.000 documentos; 5.000 assignments por documento/50.000 por lote; 5.000 refs por documento/50.000 por lote; 10.000 candidates por lista y assignment. Los contadores no se reinician entre elementos.
- **Pruebas en la revisión inicial 0.12.8:** 13 escenarios contractuales; para preservar esa cobertura al añadir invocación host, se conservaron en `tests/dialogue-participant-assignments-contract.test.mjs` y se actualizaron a la versión 0.2.0 del adaptador. Las 10 pruebas nuevas de invocación están en `tests/dialogue-participant-assignments-adapter.test.mjs`.
- **Versiones:** paquete/adaptador 0.12.8; proyector 0.1.0; handler set 0.3.0; registry/planner 0.2.0; runner 0.1.0; common contract 1.0.0.
- **Validación histórica:** CI 0.12.8 estaba pendiente en ese momento; fue sustituida por la validación 0.12.9 registrada en la entrada posterior. La suite 0.12.7 no acredita por sí sola el código nuevo.
- **Documentación:** docs/ADAPTADOR_ASIGNACIONES_PARTICIPANTES-0.12.8.md; docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.8.md; docs/INTEROPERABILIDAD_DIALOGO_Y_ANTECEDENTES_PRONOMINALES-0.12.8.md.
- **Pendiente funcional:** el host debe invocar el productor real y pasar su salida al proyector; después probar el flujo completo productor→proyector→handler Área 2→adaptador Área 3 con un mismo snapshot. La autenticación del productor no la proporciona el runner actual.


## 2026-11-30 — Validación runtime del puente de invocación host 0.12.9

- **Commit de código validado:** `a19e2d1653ab564db274968fd0fdfa899be22ebd`.
- **CI Área 2→3:** [run #46351286471](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351286471), job `141625175223`, success. Typecheck/build de Áreas 2 y 3; Área 2 **444/444**; Área 3 **696/696**; integración 2→3 **8/8**.
- **CI global 1→2→3:** [run #46351286474](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351286474), job `141625175379`, success. Typecheck/build de Áreas 1, 2 y 3; Área 1 **405/405**; Área 2 **444/444**; Área 3 **696/696**; integración cruzada 1→2→3 **14/14**.
- **Cobertura conservada:** 13 pruebas de contrato wire en `tests/dialogue-participant-assignments-contract.test.mjs`; diez nuevas pruebas de invocación y consumo nativo en `tests/dialogue-participant-assignments-adapter.test.mjs`. Suite de Área 2: 444 pruebas, cero fallos.
- **Alcance de la verificación:** build/typecheck y rutas de consumo Área 2→3/global pasaron. Los tests de callback usan un productor fixture; no ejecutan el módulo real `resolveNarrativeDialogueParticipants`. No confundir integración de artefactos 2→3 con E2E del productor anfitrión. La limitación `producedBy: caller` y la autenticación del origen permanecen abiertas.


## 2026-11-30 — Alineación estricta con la firma real del productor anfitrión (0.12.10)

- **Auditoría de fuente (solo lectura):** `base de datos/Motor-Literario/typescript/src/narrative-dialogue-participant-resolution.ts`. La API `resolveNarrativeDialogueParticipants(input)` es síncrona; consume projectId, documentId, revision, text, interventions, dialogueSegments, entities, baseOffset? y maxAssignments?; devuelve assignments, status complete/limit-reached y processedInterventions.
- **Hallazgo:** el productor admite `baseOffset` para resolver segmentos, pero el puente valida evidencia sobre el texto completo del `DocumentSnapshot`. Permitir un offset no nulo con texto igual al snapshot sería una combinación contradictoria y acabaría fallando evidencia después de ejecutar el productor.
- **Implementación:** adaptador 0.2.1 rechaza `baseOffset` distinto de cero/ausente, valida que interventions/dialogueSegments/entities sean listas densas con máximos respectivos 5.000/5.000/10.000 y valida `maxAssignments` 1–5.000 antes de ejecutar el callback. Se conservan el texto y las revisiones exactas.
- **Sincronía:** se rechazan Promise/thenables devueltos desde JavaScript. El productor auditado es síncrono; evitar que una Promise llegue al proyector como si fuera un resultado serializable.
- **Contrato de tipos:** nuevo `src/dialogue-participant-producer-host-contract.ts`, solo types, sin importación de otras carpetas ni exportación por el índice público. Compila una forma de host con el contexto mínimo y el resultado esperado por la API genérica.
- **Pruebas nuevas:** dos pruebas en `tests/dialogue-participant-assignments-adapter.test.mjs`: preflight de baseOffset y todos los budgets, y rechazo de productor asíncrono. La suite completa de Área 2 pasó 446/446.
- **Versiones:** paquete/adaptador público 0.12.10; adaptador de asignaciones 0.2.1; wire 1.0.0; contrato común 1.0.0 sin cambios.
- **Documentación:** contrato auditado, requisitos de texto completo y cambio externo sugerido en `docs/PROPUESTA_INTEGRACION_HOST_PRODUCTOR_REAL-0.12.10.md`; se actualizan estado y plan.
- **Límite:** no se importó ni ejecutó el productor real. La prueba de tipos es una comprobación estructural local, no una compilación contra el paquete anfitrión. El E2E productor real→Área 2→Área 3 sigue perteneciendo al pipeline anfitrión.
- **CI Área 2→3:** [run #46351971146](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351971146), job `141627343560`, success; typecheck/build; Área 2 446/446; Área 3 716/716; integración 2→3 8/8.
- **CI global 1→2→3:** [run #46351971178](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351971178), job `141627343972`, success; typecheck/build de las tres áreas; Área 1 407/407; Área 2 446/446; Área 3 716/716; integración cruzada 14/14.
- **Conclusión:** typecheck, build, suites e integraciones pasan en el snapshot `ded6041a519a54c04fe2ceae26162be4bc716544`. Esto no sustituye el E2E pendiente que invoque el productor real; la prueba local usa fixtures.


## 2026-11-30 — Contabilidad de recursos por etapa del runner (0.12.11)

- **Objetivo:** observar el consumo por etapa y comparar handlers sin confundir payload con memoria física.
- **Implementación:** runner 0.2.0; campos `inputArtifactCount`, `inputPayloadUtf16Units`, `validatedOutputArtifactCount` y `validatedOutputPayloadUtf16Units` en cada resultado de etapa.
- **Semántica:** un artefacto se cuenta por cada consumidor; la salida se mide tras validación y también se reporta cuando la etapa partial descarta las salidas. `durationMs` sigue midiendo la espera del handler con reloj monotónico del caller; no incluye validación posterior.
- **Medición privada:** los tamaños se capturan durante la clonación JSON y se guardan en un WeakMap de ejecución, sin mutar payloads ni serializar metadata auxiliar.
- **Pruebas:** aserciones para etapa completa, salida parcial descartada y dos etapas consecutivas del DAG. CI ejecutada en commit `90c0d8291ad4cedd10e5ba25acd32e18ca8480b4`: typecheck/build Áreas 2 y 3 correctos, Área 2 447/447, Área 3 778/778, E2E 2→3 8/8 (workflow [46354066814](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354066814)).
- **Documentación:** estado, plan y `docs/CONTABILIDAD_RECURSOS_POR_ETAPA-0.12.11.md`.
- **Límites:** no calcula bytes, RAM, CPU, persistencia, reanudación, caché ni invalidación. La integración con productor anfitrión real sigue fuera de la propiedad de Área 2.
- **Commit integrado y validado:** `b1d801841bc63b748c5b5c857cc4e265663994ae` (PR #65; main).


### Incidencia de la integración global

El primer intento global previo al merge (#46354066877) no pasó en compilación por seis errores `TS2339` (`Property 'aborted' does not exist on type '{}'`) en `src/text-document-stream-reader.ts`, fuera de `2/**`; no se modificó esa ruta desde Área 2. **Resolución verificada:** el commit final integrado `b1d801841bc63b748c5b5c857cc4e265663994ae` pasó la CI global 1→2→3 [#46354297095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354297095): typecheck/build de las tres áreas, Área 1 429/429, Área 2 447/447, Área 3 778/778 e integración cruzada 14/14.


## 2026-11-30 — Alineación de tramos UTF-16 del productor anfitrión (0.12.12)

- **Objetivo:** eliminar una restricción innecesaria: el productor real ya admite baseOffset, pero el adaptador solo permitía el texto completo.
- **Implementación:** adaptador de asignaciones 0.2.2 y paquete/adaptador público 0.12.12; nueva capacidad `narrative-dialogue-participant-resolution.absolute-utf16-span-input`.
- **Preflight:** acepta texto completo con offset omitido/0 o un tramo que coincide exactamente con el slice de snapshot declarado. Comprueba enteros seguros, rango, límite de 2.000.000 unidades UTF-16 y que ni el inicio ni el final dividan un par sustituto.
- **Offsets:** el productor recibe baseOffset y trabaja localmente; la salida conserva sus offsets absolutos. El proyector no ajusta ni normaliza los offsets y valida evidencia sobre snapshot.text.
- **Semántica:** complete significa que se procesaron las intervenciones proporcionadas, no que el detector anterior cubrió exhaustivamente el documento. No se infiere ausencia.
- **Pruebas añadidas:** tramo Unicode correcto con emoji antes de la evidencia; finding final con el offset absoluto correcto; rechazo previo de offsets ausentes/discordantes, rangos inválidos y límites de surrogate.
- **Documentación:** propuesta de host, nota de invocación, estado, plan, inventario, backlog y ficha específica.
- **Archivos:** todos los cambios quedan dentro de 2/**.
- **Validación:** pendiente de typecheck/build/suite/CI de este snapshot.


### Validación CI final — 0.12.12 (código probado en commit `20bb53a22ced5cb10aa6cf8493ace191c8c91b4b`)

- **CI específica Área 2→3:** [#46355939566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939566), success; typecheck/build 2 y 3; Área 2 **449/449**; Área 3 **809/809**; integración 2→3 **9/9**.
- **CI global 1→2→3:** [#46355939500](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939500), success; typecheck/build de las tres áreas; Área 1 **450/450**; Área 2 **449/449**; Área 3 **809/809**; integración cruzada **15/15**.
- **Conclusión:** typecheck, build, todas las suites e integraciones están aprobados. La importación y ejecución del símbolo real del productor todavía pertenece al host; los tests de Área 2 usan callback fixture.


## 2026-11-30 — Adaptador de auditoría de cobertura narrativa por dominio (0.12.13)

- **Objetivo:** conectar en Área 2 la auditoría por dominio existente en el anfitrión, validar su entrada/salida y crear un artefacto serializable revision-scoped.
- **Problema detectado:** el motor anfitrión ya calcula cobertura para acciones, eventos, conocimiento, recepción/ocultamiento de información, estados, relaciones, lugares y objetos; Área 2 no tenía un puente que validara procedencia textual, contadores ni truncamiento antes de compartir el resultado.
- **Decisión técnica:** inyectar una función síncrona del host, sin importar código externo ni copiar la segmentación. Validar nueve dominios, evidencia literal UTF-16 y aritmética de cobertura. Un gap permanece como cola de revisión, nunca como prueba de ausencia de un hecho.
- **Archivos creados:** `src/domain-extraction-audit-adapter.ts`, `tests/domain-extraction-audit-adapter.test.mjs`, `docs/AUDITORIA_COBERTURA_POR_DOMINIO-0.12.13.md`.
- **Archivos modificados:** `package.json`, `src/adapter.ts`, `src/index.ts`, `tests/extractor-registry.test.mjs`, `tests/implicit-subject-candidates.test.mjs`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md` y `BITACORA_DE_DESARROLLO.md`.
- **Implementación:** preflight del lote; aislamiento por proyecto; validación de snapshot/revisión; texto completo o tramo literal UTF-16 con baseOffset; rechazo de spans que dividen pares sustitutos; validación de evidencia stale/alterada/ajena; arrays densos, dominios admitidos y presupuestos; rechazo de callbacks asíncronos; validación de los nueve dominios y de contadores/ratios/gaps/IDs/evidencias; envelope `narrative.domain-extraction-audit` wire 1.0.0.
- **Pruebas:** invocación, nueve dominios, gaps no semánticos, partial por truncamiento, Unicode/offsets absolutos, varios documentos, preflight total, duplicados, evidencia stale/alterada, fragmentos inválidos, dominios desconocidos, arrays dispersos, budgets, salidas malformadas, aritmética de cobertura y rechazo de callbacks async.
- **Comandos ejecutados:** typecheck/build/test por workflows de GitHub Actions, una vez publicada esta rama. No se afirma ejecución local en este entorno.
- **Resultados CI:** run 2→3 #46357645913 success: Área 2 463/463, Área 3 818/818 e integración 10/10; typecheck/build correctos. Run global #46357646023: Área 2 463/463, Área 3 818/818 e integración cruzada 17/17, typecheck/build correctos; falla exclusivamente una prueba de Área 1 (465/466) cuya regex `/Map|Set|undefined/` coincide con el campo `offsetMapModule`. La ruta de Área 1 es externa a `2/**` y no fue modificada.
- **Límites:** las pruebas utilizan fixtures, no ejecutan el símbolo `auditNarrativeExtractionByDomain` real. El host debe autenticar el callback, suministrar evidencias y conectar el artefacto con el pipeline consumidor. La cobertura es de evidencia de extractores actuales, no completitud semántica.
- **Compatibilidad:** contrato común 1.0.0 sin cambios; adaptador wire nuevo 1.0.0.
- **Versión:** paquete/adaptador público 0.12.13; adaptador de auditoría 0.1.0.
- **Commit de código validado:** `38c2d39c7f20abc604f34a2b39fe2fe958948829`. Las actualizaciones posteriores de esta entrada son documentales.


## 2026-11-30 — Fusión de auditoría de cobertura por dominio (0.12.13)

- **PR integrado:** [#68](https://github.com/jmpixelapp-jpg/desarrollo/pull/68), squash merge.
- **Commit final en main:** `48a00d6bae0ccb86370a2cac14eeb14fd78c05da`.
- **Rutas:** 12 archivos, todos bajo `2/**`; no se modificó código ni workflows de otras áreas.
- **CI específica:** [#46357800967](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357800967), success; Área 2/Área 3/integración 2→3 verdes. El código fue validado en el commit `38c2d39c7f20abc604f34a2b39fe2fe958948829`: 463/463, 818/818 y 10/10.
- **CI global:** [#46357800984](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357800984), failure por el test existente de Área 1 que busca `Map|Set|undefined` y coincide con `offsetMapModule`. Área 2 463/463, Área 3 818/818 e integración cruzada 17/17 pasaron; no se modificó Área 1.
- **Estado funcional:** la función anfitriona real y la autenticación del callback quedan pendientes. La salida de cobertura depende del inventario de evidencia que el host entregue y no equivale a completitud semántica.


## 2026-11-30 — Registro DAG y handler host-inyectado para auditoría por dominio (0.12.14)

- **Objetivo:** retirar la llamada manual como único modo de ejecución de la auditoría por dominio y hacerla planificable/ejecutable mediante el DAG de Área 2.
- **Hallazgo:** 0.12.13 producía un artefacto válido, pero la función no estaba declarada en el registry ni en `NARRATIVE_ARTIFACT_SCOPES`; el planner no podía planificar sus entradas/salida y el runner no tenía una etapa para ella.
- **Decisión:** registrar `domain-extraction-audit` como `input-adapter`; mantener el callback fuera de los handlers autónomos y exponer `createNarrativeDomainExtractionAuditHandler` para inyección explícita. No introducir imports del host.
- **Nuevo contrato de entrada:** `narrative.domain-extraction-audit-evidence` con `contractVersion: 1.0.0` y registros por documento/revisión para los nueve dominios.
- **Dependencia externa:** `narrative-domain-extraction-audit.host-function`, exigida tanto al planificar como al ejecutar.
- **Salida:** `narrative.domain-extraction-audit`, con projectId y mapa exacto de revisiones.
- **Budgets:** documentos, texto UTF-16 agregado, evidencias y gaps; son visibles y overrideables desde el planner, dentro de los máximos del adaptador.
- **Estados:** el handler publica después de validar todos los snapshots/evidencias. El estado del stage describe generación íntegra del informe; los estados por documento preservan parcialidad cuando los gaps se truncan. Los gaps siguen sin representar ausencia semántica.
- **Archivos creados:** `tests/domain-extraction-audit-handler.test.mjs`, `docs/PLANIFICACION_Y_HANDLER_AUDITORIA_DOMINIO-0.12.14.md`.
- **Archivos modificados:** `package.json`, `src/domain-extraction-audit-adapter.ts`, `src/extractor-registry.ts`, `src/execution-planner.ts`, `src/adapter.ts`, `tests/extractor-registry.test.mjs`, `tests/built-in-handlers.test.mjs`, `tests/implicit-subject-candidates.test.mjs`, `tests/domain-extraction-audit-adapter.test.mjs`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md` y `BITACORA_DE_DESARROLLO.md`.
- **Pruebas añadidas:** registro del módulo; planificación schedulable/blocked; ejecución del runner con callback fixture; salida multi-documento; partial por gaps omitidos; evidencia stale; revisión mismatch; budgets de texto/evidencia; factory sin callback; reconfirmación de dependencia.
- **Validación:** pendiente de CI sobre el SHA exacto; no se declara test/typecheck/build aprobado aún.
- **Límites:** no se importa ni ejecuta el símbolo real del host. El runner y el handler sí se ejercitan en runtime de test, pero la función es fixture. El host debe autenticar el callback y el productor de evidencias.
- **Versiones:** paquete/adaptador público 0.12.14; adaptador de auditoría 0.2.0; registry 0.3.0; contrato de evidencia de entrada 1.0.0; contrato común 1.0.0 sin cambios.


### Correcciones tras primera CI — PR #69 (0.12.14)

- Se actualizó el test preexistente de contratos de entrada del adaptador canónico para incluir el contrato versionado de evidencias de auditoría que ahora anuncia el adaptador público.
- La prueba del runner compara el mapa de revisiones tras proyectarlo a objeto ordinario porque el runner sanitiza los registros con prototipo nulo; el contenido y revisiones son idénticos.
- Se clarificó el warning como `gaps omitidos por presupuesto`.
- La prueba de dependencia externa ahora espera el rechazo explícito del runner cuando el caller no reconfirma la dependencia, en lugar de esperar un status blocked que el contrato del runner no promete.
- Resultado de primera CI: Área 2 469/473; fallaron estos cuatro asserts. Área 3 828/828 e integración 2→3 12/12. Typecheck/build pasaron.
- Resultado tras estas correcciones: pendiente de nueva CI; no se declara aprobado todavía.


## 2026-11-30 — CI y fusión del handler DAG de auditoría por dominio (0.12.14)

- **PR:** [#69](https://github.com/jmpixelapp-jpg/desarrollo/pull/69), squash merge.
- **Commit de código probado:** `536a9bc09edab15f8f2e416abcd42435055b5e77`.
- **Commit de merge en main:** `77cfa34205aa240ab5eda620e5fc97671d4a04b0`.
- **CI específica 2→3:** [#46360441498](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441498), success; Área 2 473/473, Área 3 841/841, integración 12/12; typecheck/build correctos.
- **CI global 1→2→3:** [#46360441491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441491), success; Área 1 466/466, Área 2 473/473, Área 3 841/841, integración cruzada 18/18; typecheck/build de todas las áreas correctos.
- **Alcance:** commit del PR con 17 archivos, exclusivamente en `2/**`.
- **Conclusión:** el registro DAG y el handler host-inyectado de auditoría pasan suites, typecheck/build e integración cruzada en la revisión validada.
- **Pendiente real:** los tests pasan un callback fixture; todavía no se invoca el símbolo `auditNarrativeExtractionByDomain` real ni se genera/atestigua desde el host el payload de evidencias de nueve dominios. Se conserva como próxima dependencia externa, no como capacidad ya completada.


### 2026-11-30 — Productor conservador para recurrencia de afirmaciones

Se conectó un productor real en Carpeta 2 que emite el DTO `assertionDiscovery` consumido por el handler `narrative-assertion-recurrence` de Carpeta 3. Su alcance deliberadamente limitado es la repetición textual exacta de oraciones (normalización NFC, minúsculas y espacios), no la equivalencia semántica. Los resultados incluyen estado, referencias, advertencias, omisiones y evidencia con offsets UTF-16 y revisión exacta. Se integró al registro de handlers, al DAG del planificador, al catálogo de capacidades y al scope de artefactos. Las pruebas verifican coincidencia literal, no equivalencia de paráfrasis y ejecución del handler.

Validación en commit `b83e2d7b3aac421faf5db29d873b811f9713c86e`: Carpeta 2 477/477, Carpeta 3 868/868, E2E 2→3 12/12 aprobadas. Matriz 1→2→3 pendiente.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### 2026-11-30 — E2E productor-consumidor de recurrencia

Se añadió una prueba en la integración 2→3 que ejecuta el productor de recurrencia de Carpeta 2, serializa su DTO y lo entrega al executor literario de Carpeta 3. La prueba valida que las dos ocurrencias se agrupan y que sus offsets/excerpts siguen coincidiendo con el snapshot exacto. Esto verifica el contrato en el límite de intercambio entre áreas, además de las pruebas unitarias ya existentes. CI de este commit pendiente.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### 2026-11-30 — Proveedor narrativo para el executor literario

Se creó `provideNarrativeAssertionRecurrence`, un puente de Carpeta 2 listo para conectarse como `narrativeProvider` de Carpeta 3. Deja de ser necesario reconstruir manualmente el sobre y el DTO en el anfitrión: el proveedor valida la operación explícita y el snapshot, invoca el productor existente y empaqueta la salida en un envelope `narrative-knowledge` versionado. El presupuesto `maxItems` controla las referencias y la parcialidad se conserva. Se añadieron pruebas unitarias y se sustituyó la E2E manual por el proveedor real. CI pendiente.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.


### 2026-11-30 — Proveedor común para dos operaciones narrativas

La capa de integración de Carpeta 2 ahora dispone de `provideNarrativeKnowledge`, que selecciona el productor por el ID explícito de operación. La ruta de entidades consume un catálogo externo explícito y validado, y ejecuta `discoverEntityMentions`; la ruta de afirmaciones ejecuta `discoverVerbatimAssertionRecurrence`. Los dos DTO mantienen sus nombres y esquemas propios dentro de un envelope compartido. La E2E de entidades ya no termina en el adaptador: atraviesa el proveedor, el JSON roundtrip y el executor/handler de Carpeta 3. Se preserva la función antigua como wrapper. CI pendiente.


### CI final confirmado para el proveedor narrativo unificado — 2026-11-30

Commit validado `dfaa5a6cc70a4edb0a32c55f102729f371bc90f9`:
- Compilación y typecheck de las áreas 1, 2 y 3: aprobados.
- Carpeta 1: 513/513 pruebas aprobadas.
- Carpeta 2: 485/485 pruebas aprobadas.
- Carpeta 3: 868/868 pruebas aprobadas.
- Integración real global 1→2→3: 20/20 pruebas aprobadas.
- Workflow específico Carpeta 2→3: 485/485, 868/868 y 14/14 E2E aprobadas.
- Workflow Área 3: 868/868 pruebas aprobadas.

No quedan fallos en estas ejecuciones para el commit indicado. El proveedor común `provideNarrativeKnowledge` tiene pruebas para ambas operaciones, y las dos rutas están verificadas a través del executor de Carpeta 3. La función `provideNarrativeAssertionRecurrence` conserva compatibilidad y también valida la solicitud antes de decidir si aplica.

 
## 2026-11-30 — Validación estricta y acotada de solicitudes JSON (0.12.15)

- **Objetivo:** impedir que `OperationRequest` acepte estructuras que no pueden representarse fielmente como datos JSON, evitando omisiones silenciosas y ejecución de getters durante la validación.
- **Hallazgo:** el validador anterior utilizaba `Array.prototype.every` (omitía huecos de arrays) y `Object.entries` (leía propiedades mediante acceso normal, ejecutando getters). Tampoco imponía un límite agregado de nodos/cadenas ni rechazaba propiedades extra en arrays.
- **Decisión:** endurecer el preflight común en `src/evidence.ts` y validar la solicitud completa antes de acceder a campos específicos. No se introduce un parser alternativo ni se cambia el contrato compartido.
- **Reglas nuevas:** arrays ordinarias densas sin propiedades propias añadidas; objetos con prototipo ordinario o nulo y únicamente propiedades de datos enumerables; sin Symbol, accessors, ciclos, funciones, valores no finitos o prototipos host.
- **Límites agregados:** profundidad 16; 10.000 elementos por array; 100.000 nodos totales; 2.000.000 unidades UTF-16 en valores de cadena y claves; clave de objeto hasta 256 unidades.
- **Compatibilidad:** se conservan objetos con `Object.prototype` o `null`, arrays densas y referencias compartidas no cíclicas. `OperationRequest` sigue usando contrato común 1.0.0.
- **Archivos modificados:** `2/src/evidence.ts`, `2/package.json`, `2/PLAN_DE_TRABAJO.md`, `2/ESTADO_Y_PROGRESO.md`, `2/BITACORA_DE_DESARROLLO.md`.
- **Archivos creados:** `2/tests/evidence.test.mjs`, `2/docs/VALIDACION_ESTRICTA_OPTIONS_JSON-0.12.15.md`.
- **Pruebas añadidas:** JSON válido con prototipo nulo; array dispersa; propiedad extra en array; getter anidado y getter de nivel superior sin ejecución; Symbol; propiedad no enumerable; prototipo Date; ciclo y referencia compartida; límite de longitud/profundidad; NaN y función.
- **Validación:** no se ejecutó Node, typecheck ni build localmente en esta sesión. La suite automatizada queda preparada; CI sobre el commit 0.12.15 es necesaria antes de declarar el cambio validado.
- **Límite:** la inspección no constituye aislamiento de proxies con traps ni de código JavaScript hostil. Las entradas públicas deben ser estructuras de datos simples, no objetos activos.
- **Commit de código y documentación:** generado como commit atómico dentro de `2/**`; SHA se anotará al confirmar el objeto Git y su CI.


### CI final — validación estricta JSON 0.12.15 (2026-11-30)

La prueba agregada de límite de nodos/cadenas se integró en el commit `6e57a84a594841ca55df55c221bcbce97b7c5fd7`. GitHub Actions confirmó:

- **Área 2→3**, ejecución [#46464600396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600396): typecheck/build correctos; Carpeta 2 **495/495**; Carpeta 3 **879/879**; integración **14/14**.
- **Matriz 1→2→3**, ejecución [#46464600355](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600355): typecheck/build de las tres áreas correctos; Carpeta 1 **533/533**; Carpeta 2 **495/495**; Carpeta 3 **879/879**; integración cruzada **20/20**.
- Ambas ejecuciones finalizaron con `success`.

El SHA indicado es el commit de código y pruebas ejecutado por CI; los cambios documentales posteriores no alteran esa fuente validada.


### Integración en main — PR #72 (2026-11-30)

- **PR:** [#72 — validación estricta de OperationRequest](https://github.com/jmpixelapp-jpg/desarrollo/pull/72), integrado mediante squash.
- **Commit de código y pruebas validado:** `6e57a84a594841ca55df55c221bcbce97b7c5fd7`.
- **Commit de integración en main:** `fa7fe7e372ee9ffde6b15d2367ec571a7ad5d38c`.
- **Alcance final:** 7 archivos, todos bajo `2/**`; contrato de integración 1.0.0 sin cambios.
- **CI final del PR:** Área 2→3 [#46464964176](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464964176) y global 1→2→3 [#46464964252](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464964252), ambos success.
- **Resultados:** typecheck/build aprobados; Área 1 533/533; Área 2 495/495; Área 3 879/879; E2E 2→3 14/14; E2E global 20/20.
- **Comprobación posterior:** `main` señala al commit de integración y `2/package.json` publica la versión 0.12.15.


## 2026-11-30 — Mapa de consumidores runtime y agregación de mediciones del runner (0.12.16)

- **Objetivo:** auditar el wiring real NAR-001/NAR-002 y aprovechar la contabilidad existente del runner sin inventar benchmarks.
- **Hallazgo:** el registro 0.3.0 contiene 13 módulos; getBuiltInNarrativeHandlerModuleIds devuelve 12. domain-extraction-audit requiere función host mediante createNarrativeDomainExtractionAuditHandler. narrative-entity-recurrence y narrative-assertion-recurrence usan productores registrados. narrative-object-event-mentions y narrative-action-relations son operaciones directas del proveedor no registradas en el DAG; la segunda compone el productor de objetos con sujeto compartido y el módulo agente–acción–objeto. dialogue-participant-resolution tampoco está en el DAG y entrega el artefacto de entrada de pronoun-antecedents.
- **Diseño:** mapa derivado del registro, IDs reales de handlers y enlaces de artefactos required/produced. No se confunden implementationDependencies con aristas de ejecución. Se listan también APIs públicas no registradas y validadores que no son extractores.
- **Implementación:** getNarrativeRuntimeConsumerMap publica rutas, artefactos sin productor registrado, consumidores, dependencias externas, rutas del proveedor, APIs públicas no registradas y adaptadores host fuera del DAG.
- **Medición:** summarizeNarrativeExecutionCosts agrupa resultados del runner por módulo: invocaciones, duración total/media/máxima, artefactos, payload UTF-16 y estados. Límites: 10.000 runs y 100.000 etapas; valida medidas antes de agregarlas. No crea costes para módulos ausentes.
- **Pruebas:** mapa 13/12/1, módulo host-injected, provider routes, API agente–acción–objeto, validación de contrato de eventos, adaptador de diálogo, relaciones por artefacto, congelación profunda, fixture de agregación y casos inválidos.
- **Archivos creados:** src/runtime-consumer-audit.ts, tests/runtime-consumer-audit.test.mjs y docs/MAPA_CONSUMIDORES_RUNTIME_Y_COSTES-0.1.0.md.
- **Archivos modificados:** src/index.ts, src/adapter.ts, package.json, tests/extractor-registry.test.mjs, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md. Solo rutas 2/**.
- **Decisiones:** mantener narrative-object-event-mentions y narrative-action-relations fuera del DAG hasta registrar contratos y dependencias de entrada/revisión. Mantener domain-extraction-audit host-injected. No modificar contrato común ni copias del inventario maestro.
- **Validación:** pendiente de CI del SHA exacto; no se declaran typecheck/build/tests aprobados. Los números de pruebas son fixtures, no benchmarks reales.
- **Límites:** el agregador no persiste historia ni calcula percentiles; para rendimiento empírico se requieren libros representativos y perfiles/versiones controlados.


## 2026-11-30 — Ajuste final del fixture de truncamiento relacional

- **Hallazgo:** la modificación concurrente anterior separó «Ana perdió la llave» y «Ana tomó la llave» en dos oraciones. El extractor shared-subject-candidates no comparte agentes entre oraciones: solo crea un finding cuando reconoce al menos dos predicados coordinados dentro de una misma oración.
- **Cambio:** se sustituyó el fixture por «Ana perdió la llave y tomó la llave». El perfil ES reconoce ambos predicados y la función de composición puede alinearlos con sus dos menciones de objeto; el test sigue verificando truncamiento en maxCandidates=1.
- **Archivo de prueba:** tests/narrative-action-relation-candidates.test.mjs.
- **Documentación:** se actualizan ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y BITACORA_DE_DESARROLLO.md.
- **Validación:** CI del commit resultante pendiente; no se marca el caso ni la suite como aprobados hasta observar los workflows.


## 2026-11-30 — Validación CI final de mapa runtime y corrección del fixture relacional

- **Commit validado:** 52287d8f01bd72c546ffc686b85db8071145d1fc.
- **Cambios de prueba de este commit:** el caso maxCandidates usa ahora una sola oración con dos predicados coordinados reconocidos por el perfil ES. El lote completo produce dos candidatos y el límite a uno se refleja como parcial con warning/omission. Se preserva la regla de no inferir sujetos entre oraciones.
- **CI específica 2→3:** [run #46490331518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331518), success. Typecheck/build; Área 2 534/534; Área 3 941/941; integración E2E 15/15.
- **CI global 1→2→3:** [run #46490331209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331209), success. Typecheck/build de las tres áreas; Área 1 583/583; Área 2 534/534; Área 3 941/941; integración global 21/21.
- **Alcance:** los commits de Área 2 tocaron solamente 2/**. La matriz global pasó sin cambios en las otras carpetas.
- **Estado:** el mapa de consumers runtime y el agregador de medidas del runner quedan validados por código y pruebas. La medición de costes con libros reales sigue pendiente; los tests usan datos fixture y no aportan benchmarks.


## 2026-11-30 — Operación pública de revisión explícita de eventos de objetos (0.12.17)

- **Objetivo:** conectar la extracción conservadora de menciones acción–objeto con la decisión humana, desde la entrada pública del proveedor, manteniendo trazabilidad y evitando que el caller pueda presentar un discovery arbitrario como evidencia nueva.
- **Hallazgo:** discoverNarrativeObjectEventMentions y reviewNarrativeObjectEventMentions ya existían, pero el segundo se invocaba directamente y no había una operación pública única que reconstruyera las propuestas sobre el snapshot exacto antes de aplicar las decisiones.
- **Diseño:** operación narrative-object-event-review; reutiliza el mismo lector de catálogos, léxico y marcadores que narrative-object-event-mentions; reconstruye candidatos y recibe objectEventReviewDecisions. La revisión valida candidatos/evidencias recién generados y entrega el lote junto con metadatos de descubrimiento.
- **Salvaguardas:** lista de decisiones densa/acotada; solo claves permitidas; identificadores y enums validados; cronología no negativa; IDs que no correspondan a candidatos actuales se rechazan; lista vacía deja todos los candidatos pendientes; candidatos ambiguos no pueden confirmarse; transferencia y movimiento siguen requiriendo ambos extremos; el truncamiento conserva estado, warnings y omissions.
- **Archivos de código modificados:** 2/src/literary-narrative-provider.ts, 2/src/adapter.ts, 2/src/runtime-consumer-audit.ts, 2/package.json.
- **Pruebas modificadas/añadidas:** 2/tests/literary-narrative-provider.test.mjs, 2/tests/runtime-consumer-audit.test.mjs, 2/tests/extractor-registry.test.mjs, 2/tests/implicit-subject-candidates.test.mjs, 2/tests/domain-extraction-audit-adapter.test.mjs. Se cubren aprobación explícita, pendientes, truncamiento, negación ambigua, datos/IDs inválidos, ruta runtime y versionado 0.12.17.
- **Documentación:** nuevo 2/docs/REVISION_EXPLICITA_EVENTOS_OBJETOS-0.12.17.md; actualizado MAPA_CONSUMIDORES_RUNTIME_Y_COSTES-0.1.0.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y esta bitácora.
- **Decisión de arquitectura:** la operación permanece provider-only y fuera del DAG hasta que se definan artefactos de entrada/salida y prerequisitos versionados. El registro 0.3.0 y el contrato compartido 1.0.0 no cambian.
- **Validación:** npm no se ejecutó localmente; GitHub Actions validó typecheck/build, Área 2 539/539, Área 3 956/956, E2E 2→3 15/15 y matriz global Área 1 586/586, Área 2 539/539, Área 3 956/956, E2E 21/21 en los runs #46493323249 y #46493323529 (success).
- **Límites:** el descubridor sigue usando coocurrencia léxica, no un parser de dependencias; catálogos y lexicon deben proporcionarse explícitamente; sin corpus anotado no hay métrica de precisión/recobrado; no se afirma cobertura de 30 idiomas ni costes de libros reales.
- **Commits:** implementación e1e038629e0d37685e08bd984657699ad8c402c3; corrección de expectativa 9c19457cd72d641737185aff89c3737ce9aee644. El segundo SHA es el probado por CI.


### 2026-11-30 — Corrección de expectativa estática de capacidades tras la primera CI 0.12.17

- **Run revisado:** Área 2→3 [#46492986248](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46492986248).
- **Resultados del primer SHA:** typecheck/build correctos; Área 2 538/539; Área 3 956/956; integración 2→3 15/15. El único test fallido fue entity-mentions.test.mjs, que comparaba la lista literal de capacidades anterior.
- **Corrección:** se añadió narrative-object-event-review.explicit-decision-gated a la expectativa del adaptador. No se modifica lógica del proveedor ni la semántica de revisión.
- **Pendiente:** CI del SHA que contiene esta sincronización; hasta verla exitosa no se declara validación completa.


### 2026-11-30 — Validación CI final de la revisión pública de eventos (0.12.17)

- **SHA validado:** 9c19457cd72d641737185aff89c3737ce9aee644.
- **Corrección previa:** el primer intento 0.12.17 pasó typecheck/build y E2E 2→3 (15/15), pero falló una expectativa estática de capabilities; se alineó entity-mentions.test.mjs.
- **Área 2→3:** [run #46493323249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323249), success. Typecheck/build correctos; Área 2 539/539; Área 3 956/956; E2E 15/15.
- **Matriz global 1→2→3:** [run #46493323529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323529), success. Typecheck/build de las tres áreas; Área 1 586/586; Área 2 539/539; Área 3 956/956; E2E global 21/21.
- **Resultado:** validación completa del código y pruebas del SHA indicado. Las cifras de pruebas no son benchmarks de rendimiento de libros reales.


## 2026-11-30 — Integración DAG de menciones objeto–acción (0.12.18)

- **Objetivo:** convertir el descubrimiento conservador de objetos/acciones existente en una etapa ejecutable planificada, sin fusionarlo con revisión humana ni promover candidatos a eventos soportados.
- **Diseño:** módulo `object-event-mentions`; opera con snapshot y tres artefactos project-scoped versionados 1.0.0 (catálogo de objetos, léxico de acciones y marcadores contextuales). Produce `narrative.object-event-mention-discoveries`, scope documents, con documentId/revision y discovery por documento.
- **Reutilización:** el handler invoca `discoverNarrativeObjectEventMentions`; no replica ni modifica el algoritmo léxico de matching. Las validaciones de catálogo/lexicon/marcadores se realizan antes de invocar al productor.
- **Presupuesto/atomicidad:** el límite candidates es acumulado entre documentos. Si el productor informa partial o quedan documentos sin procesar por agotamiento, el handler devuelve partial con advertencias/omisiones y no publica el artefacto.
- **Salvaguarda semántica:** ninguna salida de este módulo es `supported`; solo `review-required`/ `ambiguous`. No atribuye agente, posesión, cronología, causalidad ni autoría.
- **Archivos de código modificados:** `src/narrative-object-event-mentions.ts`, `src/extractor-registry.ts`, `src/built-in-handlers.ts`, `src/execution-planner.ts`, `src/literary-narrative-provider.ts`, `src/adapter.ts`, `src/runtime-consumer-audit.ts`, `package.json`.
- **Pruebas:** `tests/extractor-registry.test.mjs`, `tests/execution-planner.test.mjs`, `tests/built-in-handlers.test.mjs`, `tests/runtime-consumer-audit.test.mjs`, `tests/entity-mentions.test.mjs` y expectativas históricas de versión. Casos de artefacto completo, evidencia UTF-16 exacta, presupuesto truncado, catálogos de otro proyecto y versión inválida.
- **Documentación:** nueva ficha `docs/DAG_EVENTOS_OBJETOS-0.12.18.md`; actualización del mapa runtime, especificación técnica, estado, plan y bitácora.
- **Decisión de arquitectura:** la revisión humana `narrative-object-event-review` sigue provider-only hasta definir un artefacto serializable de decisiones y la política de revisión del runner. `narrative-action-relations` sigue fuera del DAG hasta acordar entradas y salidas explícitas. El registro conserva esquema 0.3.0 y el contrato compartido 1.0.0.
- **Validación:** typecheck/build y suites aprobados en el commit de corrección cc7018cfb42b48c1d11c37a054d12386d660fe96. CI 2→3 [#46497628552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497628552): Área 2 546/546, Área 3 980/980 y E2E 15/15. CI global [#46497627867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497627867): Área 1 596/596, Área 2 546/546, Área 3 980/980 y E2E 21/21. Ambos runs success.
- **Límites:** no hay análisis sintáctico ni prueba de exhaustividad semántica; catálogos y léxico deben ser suministrados; no se declara cobertura multilingüe integral ni benchmark con libros reales.


- **Versionado final de esta tanda:** paquete/adaptador 0.12.18; conjunto de handlers 0.4.0; registro 0.3.0; contrato compartido 1.0.0.
- **Cobertura de truncamiento:** además del truncamiento interno de un documento, se incluye un test de presupuesto acumulado de varios documentos que confirma que el documento posterior queda nombrado en omissions y el artefacto no se publica.


### 2026-11-30 — Sincronización de expectativa de contratos tras CI inicial 0.12.18

- **SHA inicial:** cb3a127fcaf0cf090650a63b7aa009cbc6c23739.
- **Resultado 2→3:** typecheck/build correctos; Área 2 545/546; Área 3 980/980; E2E 15/15.
- **Fallo único:** canonical-document-adapter.test.mjs comparaba literalmente getInputContracts con cuatro IDs históricos y no incluía los tres nuevos artefactos project-scoped del extractor object-event-mentions.
- **Corrección:** se añade a la expectativa de test los contratos narrative-object-catalog.v1.0.0, narrative-object-action-lexicon.v1.0.0 y narrative-object-context-markers.v1.0.0. No se modifica lógica de producción.
- **Pendiente:** CI completa del SHA de corrección.



## 2026-11-30 — Revisión explícita de eventos objeto–acción integrada al DAG (0.12.19)

- **Objetivo:** llevar la decisión humana de candidatos objeto–acción al runner sin permitir que un caller convierta un discovery arbitrario en evidencia confirmada.
- **Diseño:** nuevo módulo `object-event-review`, prerequisito obligatorio `object-event-mentions`. El planificador crea la arista de dependencia; el runner proporciona el artefacto de discovery real producido por la primera etapa dentro de la misma ejecución.
- **Entrada:** `narrative.object-event-review-decisions`, scope documents, contract 1.0.0. Contiene reviewId, reviewerId, reviewedAt ISO con zona y decisiones por documentId/revision. El handler exige exactamente la cobertura documental del plan.
- **Salida:** `narrative.object-event-reviews`, scope documents, contract 1.0.0. Conserva metadata de revisión, decisiones y resumen/lote de eventos por documento.
- **Política:** confirmed solo para candidatos review-required no ambiguos con timelineId y chronologyOrder; transferred/moved requieren ambos extremos distintos. Rejected y pending quedan fuera del lote supported; decisions=[] es válida. IDs desconocidos/duplicados y revisiones obsoletas fallan.
- **Atomicidad/recursos:** límite acumulado 5.000 decisiones; el presupuesto excedido o discovery partial devuelve partial y no publica el artefacto de revisión.
- **Frontera de confianza:** el runner valida que las decisiones provienen del caller y el discovery de object-event-mentions; no autentica reviewerId ni demuestra presencia de interfaz humana. reviewerId/reviewedAt son caller-attested, y el host debe autenticar/autorizar al revisor.
- **Archivos de código:** `src/narrative-object-event-mentions.ts`, `src/extractor-registry.ts`, `src/built-in-handlers.ts`, `src/execution-planner.ts`, `src/adapter.ts`, `src/runtime-consumer-audit.ts`, `package.json`.
- **Pruebas:** `tests/built-in-handlers.test.mjs` (7 escenarios nuevos), `tests/execution-planner.test.mjs`, `tests/extractor-registry.test.mjs`, `tests/runtime-consumer-audit.test.mjs`, `tests/entity-mentions.test.mjs`, `tests/canonical-document-adapter.test.mjs`, `tests/domain-extraction-audit-adapter.test.mjs`, `tests/implicit-subject-candidates.test.mjs`.
- **Documentación:** nueva `docs/DAG_REVISION_EVENTOS_OBJETOS-0.12.19.md`; actualización del mapa runtime, backlog técnico, inventario maestro, arquitectura, DAG 0.12.18, plan, estado y esta bitácora.
- **Versionado:** paquete/adaptador 0.12.19; handlers 0.5.0; registro 0.3.0 y contrato común 1.0.0.
- **Validación:** pendiente de CI del SHA exacto; no se afirma build/tests aprobados todavía.
- **Límites:** no existe autenticación del revisor dentro de Área 2; la extracción sigue siendo coocurrencia léxica; 30 idiomas, precisión/recobrado y benchmarks de libros reales siguen pendientes.


### 2026-11-30 — Corrección de aserciones del runner tras CI inicial de revisión DAG 0.12.19

- **SHA probado:** 819ee5a385d1788324a32dc8ccfff3a1c8fa38c5.
- **Build/typecheck:** correctos en matrices 2→3 y global.
- **Resultados:** Área 2 550/555; Área 3 1004/1004; Área 1 global 611/611; E2E 2→3 15/15; E2E global 21/21.
- **Fallos:** cinco aserciones nuevas en tests/built-in-handlers.test.mjs. Una deepEqual comparaba el prototipo de los objetos de decisiones después de la sanitización del runner; cuatro tests exigían run.status=failed aunque el runner modela una etapa posterior fallida como run partial cuando el descubrimiento previo ya completó. La etapa object-event-review sí debe quedar failed y sin artefacto.
- **Corrección:** normalizar decisiones con spread en la aserción, y comprobar run partial + stage failed. No se modifica producción, el contrato ni la política de promoción.
- **Pendiente:** CI de ambos workflows en el commit de corrección.


## 2026-11-30 — Validación final CI de revisión explícita en DAG (0.12.19)

- **Commit de implementación:** 819ee5a385d1788324a32dc8ccfff3a1c8fa38c5.
- **Commit de corrección de pruebas:** 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4.
- **Alcance de la corrección:** solo tests/built-in-handlers.test.mjs y registros del resultado inicial; la lógica de producción no cambió.
- **Área 2→3:** [#46501149709](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149709), success. Typecheck/build; Área 2 555/555; Área 3 1004/1004; E2E 15/15.
- **Matriz global 1→2→3:** [#46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828), success. Typecheck/build de las tres áreas; Área 1 631/631; Área 2 555/555; Área 3 1004/1004; E2E global 21/21.
- **Resultado:** todas las suites y las dos matrices del SHA corregido terminaron success. Los fallos iniciales se debían a aserciones de tests; la etapa revisora conserva su estado failed mientras el run global es partial cuando otra etapa anterior se completó.
- **Límites:** los recuentos son pruebas automáticas, no métricas de precisión/recobrado sobre corpus literarios; reviewerId sigue siendo caller-attested, no identidad autenticada.


## 2026-11-30 — Integración DAG de relaciones agente–acción–objeto (0.12.20)

- **Objetivo:** convertir el productor existente de relaciones candidatas en una etapa planificada, sin ampliar la inferencia sintáctica más allá de lo que demuestran las evidencias actuales.
- **Auditoría:** `discoverNarrativeActionRelationCandidates` ya exigía que el predicado del sujeto compartido coincidiera exactamente con el tramo de acción y estuviera dentro de la evidencia objeto–acción. Se reutiliza; no se duplica el algoritmo.
- **Contrato complementario:** el artefacto previo `narrative.shared-subject-candidates` solo almacenaba findings. Para preservar estado/advertencias/omisiones sin romper su forma, se añade `narrative.shared-subject-discoveries`, contrato 1.0.0, por documento/revisión.
- **DAG:** nuevo módulo `action-relation-candidates`; prerequisitos `object-event-mentions` y `shared-subject-candidates`; consume sus artefactos producidos durante la misma ejecución. El handler rechaza origen/proyecto/revisión incorrectos.
- **Salida:** `narrative.action-relation-candidates`, scope documents y contrato 1.0.0. Cada finding conserva `objectEventCandidateId` y `sharedSubjectFindingId`. Los estados nunca superan candidate/ambiguous.
- **Recursos:** 1.000 candidatos por defecto, máximo 5.000 acumulados. Si upstream está parcial o el presupuesto se agota, se suprime el artefacto completo.
- **Pruebas:** cinco escenarios de handler (composición satisfactoria, no-atribución por cercanía, ambigüedad propagada, truncamiento individual, presupuesto acumulado multidocumento), además de planificador, registro, runtime y expectativas del adaptador.
- **Versionado:** paquete 0.12.20; extractor de relación 0.2.0; handlers 0.6.0; registro 0.3.0; contrato común 1.0.0.
- **Archivos de código:** `src/shared-subject-candidates.ts`, `src/narrative-action-relation-candidates.ts`, `src/extractor-registry.ts`, `src/execution-planner.ts`, `src/built-in-handlers.ts`, `src/adapter.ts`, `src/runtime-consumer-audit.ts`, `package.json`.
- **Pruebas:** `tests/built-in-handlers.test.mjs`, `tests/execution-planner.test.mjs`, `tests/extractor-registry.test.mjs`, `tests/runtime-consumer-audit.test.mjs`, `tests/entity-mentions.test.mjs`, `tests/domain-extraction-audit-adapter.test.mjs`, `tests/implicit-subject-candidates.test.mjs`.
- **Documentación:** nueva `docs/DAG_RELACIONES_AGENTE_ACCION_OBJETO-0.12.20.md`; actualización del mapa runtime, backlog, arquitectura, inventario, plan, estado y bitácora.
- **Validación:** pendiente de CI del SHA final. No se declara cobertura exhaustiva, relación sintáctica confirmada, precisión/recobrado ni validación de 30 idiomas.


### 2026-11-30 — Corrección de typecheck inicial del DAG de relaciones 0.12.20

- **SHA inicial:** d8023a1c741fd22b9007edd220bf5a31ca3f6f4b.
- **Fallo:** TypeScript reportó dos inserciones accidentales de captura de discovery en handlers no relacionados, donde no existía el array `discoveries` ni el campo `processedAnchors`; reportó además un parámetro `id` implícito any tras el narrowing de Array.isArray.
- **Corrección:** retirar esas inserciones de entity-mentions y reviewed-descriptive-references; conservarlas solo en el handler shared-subject; tipar `id: unknown` y validar el string.
- **Impacto funcional:** no cambia el algoritmo de extracción ni los estados de las relaciones; solo corrige ubicación del artefacto de diagnóstico y tipado.
- **Runs fallidos:** [2→3 #46505013706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505013706) y [global #46505013796](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505013796), ambos detenidos en typecheck.
- **Pendiente:** repetir ambos workflows sobre el commit de corrección.


## 2026-11-30 — Validación CI final de relaciones agente–acción–objeto (0.12.20)

- **Commit de implementación:** d8023a1c741fd22b9007edd220bf5a31ca3f6f4b.
- **Corrección de typecheck:** 887e37e5df93aafda4d3d55b7f95f5b7a202eb76. Se retiraron dos inserciones accidentales del bloque de descubrimiento compartido desde handlers ajenos y se tipó el ID validado como unknown antes de narrowing. No cambia la semántica del productor.
- **Área 2→3:** [#46505356011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505356011), success. Typecheck/build; Área 2 562/562; Área 3 1016/1016; E2E 15/15.
- **Matriz global 1→2→3:** [#46505355867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505355867), success. Typecheck/build de las tres áreas; Área 1 659/659; Área 2 562/562; Área 3 1016/1016; E2E global 21/21.
- **Resultado:** ambas matrices finalizaron success en el SHA de corrección. La etapa de relaciones queda validada por build, suites y E2E de integración.
- **Límites:** las cifras son pruebas automáticas y no métricas de precisión/recobrado de corpus. Las relaciones permanecen candidatas/ambiguas y el inventario de sujetos sigue limitado a es/pt/en; no se cierra NAR-007/NAR-008 ni cobertura de 30 idiomas.

## 2026-11-30 — Revisión humana explícita del DAG agente–acción–objeto (0.12.21)

- **Objetivo:** permitir que una persona acepte, rechace o deje pendiente una relación agente–acción–objeto ya descubierta, sin convertir el descubrimiento léxico en una afirmación sintáctica o canónica.
- **Archivos de implementación:** `src/narrative-action-relation-review.ts`; `src/built-in-handlers.ts`; `src/extractor-registry.ts`; `src/execution-planner.ts`; `src/adapter.ts`; `src/index.ts`; `package.json`.
- **Archivos de prueba:** `tests/narrative-action-relation-review.test.mjs`; `tests/action-relation-review-handler.test.mjs`; actualización de expectativas en pruebas de adapter/capacidades, handlers, registro, runtime, auditoría de dominio y sujetos implícitos.
- **Documentación:** inventario maestro, especificación/backlog, plan, estado, mapa runtime y `docs/DAG_REVISION_RELACIONES_AGENTE_ACCION_OBJETO-0.12.21.md`.
- **Contrato de entrada:** `narrative.action-relation-review-decisions`, versión 1.0.0, ámbito documents, una fila por documento/revisión, `reviewId`, `reviewerId`, `reviewedAt`, y decisiones `accept`/`reject`.
- **Contrato de salida:** `narrative.action-relation-reviews`, versión 1.0.0, con candidato original preservado y estados `accepted`/`rejected`/`pending`, más recuentos por documento.
- **Decisión de seguridad:** solo se acepta una propuesta no ambigua con exactamente un ID de agente. Los hallazgos ambiguos se pueden rechazar o dejar pendientes; nunca aceptar.
- **Integridad:** el handler valida que el artefacto de candidatos lo haya producido `action-relation-candidates` durante la misma ejecución; valida cobertura/revisión, metadatos, IDs únicos, límites y presupuestos. No publica artefacto de revisión si upstream queda parcial.
- **Estado de validación:** pruebas añadidas, aún no ejecutadas localmente. La validación automatizada deberá registrarse después de observar CI del commit; no se atribuyen resultados anticipadamente.
- **Límites explícitos:** `reviewerId`/`reviewedAt` son caller-attested y no autenticados. La aceptación solo registra aprobación humana de la propuesta; no asigna roles agente/paciente, relaciones causales, verdad factual ni canon. La extracción upstream continúa con inventario cerrado es/pt/en y sin métricas de corpus anotado.

## 2026-11-30 — Validación final y correcciones de revisión humana agente–acción–objeto (0.12.21)

- **Commit funcional:** [5bbe8fd](https://github.com/jmpixelapp-jpg/desarrollo/commit/5bbe8fd9f187b5a8f94b3ca954c62ed69282f3fe). Añade el módulo `action-relation-review`, contratos 1.0.0, handler/DAG, registro, adapter, planificador, pruebas y documentación.
- **Corrección de compilación:** [fb87809](https://github.com/jmpixelapp-jpg/desarrollo/commit/fb8780915f8872816fc2ce7a98382b84f734667b). CI identificó que faltaba importar `NarrativeActionRelationDiscoveryResult`; la omisión produjo también errores de inferencia en dos callbacks. Se añadió el tipo y typecheck/build pasó.
- **Primera corrección de fixtures:** [a750ed7](https://github.com/jmpixelapp-jpg/desarrollo/commit/a750ed746c2e938f98cfc3be62adeb4abed4a643). El texto negativo de ejemplo no producía un candidato de relación; se cambió el caso ambiguo a dos entidades homónimas. El emoji se movió al comienzo de una oración previa para que el sujeto siga siendo detectable después del carácter suplementario.
- **Ajuste de expectativa del planificador:** [6b1f1a0](https://github.com/jmpixelapp-jpg/desarrollo/commit/6b1f1a0789ce5c46cb2326ed31ccad150b833a07). El plan general debe ser `partial` si hay etapas upstream schedulable y la etapa revisora está `blocked` por falta del artefacto de decisiones; el test comprueba el estado global y el de la etapa.
- **Área 2→3:** [#46509840151](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509840151), success. Typecheck/build; Área 2 574/574; Área 3 1022/1022; E2E 15/15; fail 0, skipped 0.
- **Matriz global 1→2→3:** [#46509840114](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509840114), success. Typecheck/build; Área 1 662/662; Área 2 574/574; Área 3 1022/1022; integración global 21/21; fail 0, skipped 0.
- **SHA validado:** `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- **Seguimiento de cambios concurrentes fuera de Área 2:** los commits [a82de2f](https://github.com/jmpixelapp-jpg/desarrollo/commit/a82de2f626ff65fc04a43cee9186960474a724ed), [dae54c9](https://github.com/jmpixelapp-jpg/desarrollo/commit/dae54c94e6b5c3247aa03ef19cdcd8485c8c23e1) y [079e6dd](https://github.com/jmpixelapp-jpg/desarrollo/commit/079e6ddfd45666d0b3c43be097da52daa3e7d102) tocaron exclusivamente `3/`. Los workflows posteriores de 2→3, Área 3 y matriz global fallaron en la suite de Área 3; el seguimiento más reciente apunta a `editorial-analysis-workflow connects reviewed descriptive references with historical snapshots` y `editorial-analysis-workflow rejects descriptive evidence without its historical source snapshot`. No se modificó ningún archivo de `3/` durante este trabajo; las validaciones verdes arriba corresponden al SHA exacto de 0.12.21.
- **Límites pendientes:** no se implementa autenticación de reviewerId; no hay parser sintáctico ni métricas de corpus; no se cierran NAR-007/NAR-008 ni la matriz de 30 idiomas. Las cifras son pruebas automáticas, no precisión/recobrado lingüístico.

## Rerun de CI tras el cierre documental — 0.12.21

El commit documental `18b624023977c87b06f197aa0b97bdae36b834b4` volvió a ejecutar ambas matrices sin cambiar código de producción:

- Área 2→3 [#46510694375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694375): **success**; typecheck/build aprobado; Área 2 **574/574**, Área 3 **1027/1027**, integración **15/15**, fail 0 y skipped 0.
- Matriz global 1→2→3 [#46510694371](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694371): **success**; typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1027/1027**, integración global **21/21**, fail 0 y skipped 0.
- SHA sometido a estas ejecuciones: `18b624023977c87b06f197aa0b97bdae36b834b4`. Es un commit documental sobre el mismo código validado en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- Los fallos transitorios registrados en las ejecuciones intermedias de Área 3 (#465099… y #465101…) no se reprodujeron en esta repetición. El código y las pruebas de `3/` no fueron modificados por el commit documental; no se atribuye aquella variabilidad al módulo de revisión de Área 2.

## 2026-11-30 — Proyección documental de relaciones revisadas hacia un grafo (0.12.22)

- **ID estable:** `2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01`.
- **Objetivo:** dar el primer paso implementable de NAR-021 proyectando solo relaciones agente–acción–objeto que recibieron aceptación humana explícita.
- **Código nuevo:** `src/narrative-action-relation-graph.ts`.
- **Integración:** `src/built-in-handlers.ts`, `src/extractor-registry.ts`, `src/execution-planner.ts`, `src/adapter.ts`, `src/index.ts` y `package.json`.
- **Pruebas nuevas:** `tests/narrative-action-relation-graph.test.mjs` y `tests/action-relation-graph-handler.test.mjs`; actualización de pruebas de handler set, registro, planificador, mapa runtime y capacidades del adaptador.
- **DAG:** `action-relation-review` → `action-relation-graph-projection`; la nueva etapa exige el artefacto `narrative.action-relation-reviews` producido en el mismo run y valida proyecto, documento y revisión.
- **Contrato:** salida `narrative.action-relation-graph-projections` 1.0.0, scope `documents`. Nodos opacos `person-reference` y `object-reference`; aristas `reviewed-action-object-association`.
- **Promoción controlada:** solo decisiones `accepted` con outcome `accept`, finding no ambiguo, exactamente un ID de persona y spans exactos. Rejected/pending se contabilizan y excluyen.
- **Evidencia:** el span de objeto procede del candidato objeto–acción y conserva la coocurrencia verbal completa (por ejemplo, verbo + mención de objeto); no se presenta como span nominal aislado.
- **Integridad:** lector del handler comprueba claves, decisiones densas, IDs únicos, documento/revisión y metadata; el proyector vuelve a validar los items, contadores y evidencia.
- **Recursos:** 1.000 aristas por defecto, máximo 5.000; si el presupuesto se supera, la etapa devuelve partial y no publica artefacto.
- **Versionado:** paquete 0.12.22; handler set 0.8.0; registry 0.3.0; contrato común 1.0.0 sin cambios.
- **Límites:** vista por documento, no persistente y sin merge intercapítulo. No implementa el grafo completo, estados temporales, causalidad, conocimiento, contradicciones, consultas ni invalidación. Las aristas no confirman roles agente/paciente, causalidad ni canon. reviewerId sigue caller-attested.
- **Validación:** código y pruebas añadidos al árbol; typecheck/build/CI pendientes de ejecución sobre el commit publicado.

## 2026-11-30 — Correcciones y validación CI de la proyección de grafo 0.12.22

- **Commit funcional:** [2eceb88](https://github.com/jmpixelapp-jpg/desarrollo/commit/2eceb88b35d9fe24658aa93695da8bd30c2b38ab).
- **Ajuste de fixtures/contratos:** [628d74d](https://github.com/jmpixelapp-jpg/desarrollo/commit/628d74de1f7eb9518f3d946a9b1ee51e9a81c3ea). Se separaron las acciones/objetos en dos cláusulas coordinadas porque el extractor marca como ambiguo un mismo periodo con varias acciones y varios objetos; se actualizaron versiones del adapter/handler y el contrato de salida de revisión en la lista pública.
- **Diagnóstico temporal:** [f7c62f7](https://github.com/jmpixelapp-jpg/desarrollo/commit/f7c62f7ec7715816ff5af4da20a08ff95d2f26f2) añadió el detalle de estados/errores de etapa a las aserciones del handler.
- **Corrección del timestamp:** [52f1c62](https://github.com/jmpixelapp-jpg/desarrollo/commit/52f1c6269ec0e69b2ae6f20148f2a096f734e1de) corrige el patrón ISO 8601 doblemente escapado en el reader de revisiones; acepta timestamps UTC/offset válidos y mantiene la comprobación de zona horaria.
- **Área 2→3:** [#46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857), success. Build/typecheck; Área 2 587/587; Área 3 1030/1030; integración 15/15; fail 0; skipped 0.
- **Matriz global 1→2→3:** [#46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), success. Build/typecheck; Área 1 687/687; Área 2 587/587; Área 3 1030/1030; integración 21/21; fail 0; skipped 0.
- **SHA validado:** `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.
- **Límites:** la etapa es una proyección documental de una sola familia de relaciones. No cierra NAR-021, no persiste, no combina capítulos, no añade cobertura lingüística y no asigna roles sintácticos/causales/canónicos.

### Validación CI final de la proyección NAR-021 — 0.12.22

SHA validado: `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.

- **Typecheck/build:** aprobados en las matrices Área 2→3 y global 1→2→3.
- **Área 2→3:** [run #46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857), success. Área 2 **587/587**, Área 3 **1030/1030**, integración **15/15**, fail 0, skipped 0.
- **Matriz global:** [run #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), success. Área 1 **687/687**, Área 2 **587/587**, Área 3 **1030/1030**, integración global **21/21**, fail 0, skipped 0.
- **Incidencias corregidas:** fixture inicial mezclaba dos verbos/objetos en la misma oración y el extractor los marcaba como ambiguos; se separaron en dos cláusulas coordinadas independientes. Se actualizaron las expectativas de versión/contratos a 0.12.22. El reader del grafo rechazaba la fecha porque su patrón ISO 8601 estaba doblemente escapado; se corrigió para reconocer dígitos y conservar la exigencia de zona horaria.
- **Estado:** validado por CI; no se ejecutó npm localmente.

**Alcance no cerrado:** NAR-021 sigue parcial. Esta entrega no persiste ni consolida el grafo, no modela todas las familias de eventos/relaciones/estados/tiempo/conocimiento y no deduce roles sintácticos, causalidad ni canon.

## Revalidación de la rama actual tras cambios concurrentes de Área 3 — 2026-11-30

El HEAD `128797e0559907a44a572b81e861542f77ec76bb` incluye únicamente documentación de `3/` sobre el código de Área 2 ya validado. Se repitieron ambas matrices contra ese HEAD:

- Área 2→3 [#46515092876](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46515092876): **success**; typecheck/build; Área 2 **587/587**, Área 3 **1033/1033**, integración **15/15**, fail 0, skipped 0.
- Matriz global 1→2→3 [#46515092581](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46515092581): **success**; typecheck/build; Área 1 **687/687**, Área 2 **587/587**, Área 3 **1033/1033**, integración **21/21**, fail 0, skipped 0.
- No se modificó ningún archivo de `2/` en el commit concurrente de Área 3. Esta revalidación confirma el contrato de integración del paquete 0.12.22 sobre el HEAD de la rama.

## 2026-11-30 — Agregación multi-documento del grafo de relaciones revisadas (0.12.23)

- **ID estable:** 2-NAR-021-ACTION-RELATION-GRAPH-AGGREGATION-01.
- **Objetivo:** convertir las proyecciones documentales validadas en una vista de grafo para el conjunto exacto de documentos/revisiones seleccionados, sin perder la evidencia ni el origen de cada arista.
- **Diseño:** nodos deduplicados por tupla (projectId, kind, referenceId); persona y objeto son tipos diferentes. Las aristas no se deduplican entre documentos y retienen documentId, revision, reviewId, reviewerId, fecha, candidatos upstream y spans de persona/acción/evento-objeto.
- **Integridad:** la función revalida el proyecto, cobertura de snapshots/revisiones, duplicados, IDs deterministas, enlaces de arista a nodos, evidencia UTF-16 literal, contadores y metadatos. La etapa runner-only consume únicamente narrative.action-relation-graph-projections producido por action-relation-graph-projection en el mismo run.
- **Presupuesto:** 1.000 aristas / 2.000 nodos / 1.000 documentos por defecto; máximos 5.000 / 10.000 / 1.000. La superación se informa como partial y no publica artefacto agregado incompleto.
- **Contrato:** salida narrative.action-relation-graphs 1.0.0, scope documents y mapa documentRevisions exacto.
- **Archivos de código:** src/narrative-action-relation-graph.ts, src/built-in-handlers.ts, src/extractor-registry.ts, src/execution-planner.ts, src/adapter.ts, package.json.
- **Pruebas nuevas:** tests/narrative-action-relation-graph-aggregation.test.mjs (8 casos); tests/action-relation-graph-aggregation-handler.test.mjs (6 casos). Además se actualizan pruebas de handler set, registry, planner, runtime, adapter y versiones.
- **Documentación:** inventario maestro, backlog técnico, plan, estado, mapa runtime, arquitectura y ficha técnica específica.
- **Decisión descartada:** no declarar el agregado como scope project sin revisiones documentales, porque eso permitiría reutilizarlo sin reflejar invalidación por cambios en un capítulo. Se mantiene scope documents.
- **Validación CI:** pendiente sobre el commit final. No se afirma ejecución local de npm ni resultados de suites hasta leer GitHub Actions.
- **Límites:** no hay persistencia, historial de revisiones, consultas, actualización incremental, alias, resolución semántica de identidad ni otras familias narrativas. No se deducen roles sintácticos, causalidad o canon.

## 2026-11-30 — Validación final y correcciones CI de agregación 0.12.23

**Commit de código/contratos:** `2352aca9b75301e726446695672c39a3bc1b745d`.  
**Commit correctivo:** `8a9e8a5ad3e448d3015c21e80e8c76ca61be7a7f`.  
**Commit final de fixtures:** `42668c3c9b5b9120171d492e0467151bdaf86283`.

### Incidencias detectadas y resolución

1. El primer CI encontró que la evidencia de evento-objeto incluye `projectId`. La agregación ahora conserva y valida ese campo contra el snapshot del proyecto.
2. Se alinearon la versión del paquete (0.12.23), el handler set (0.9.0), el registro (0.4.0), las capabilities, los handlers disponibles y los contratos de entrada.
3. Un segundo ciclo aisló tres expectativas restantes: prototipo nulo del mapa de revisiones, proyección cruzada confundida con documento duplicado y fixture incompleta. Se ajustaron las pruebas sin relajar las comprobaciones del contrato.
4. El tercer ciclo sobre el commit final completó todas las matrices.

### Resultados observados en GitHub Actions

- **Área 2→3:** [run #46523658075](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658075): typecheck/build correctos; Área 2 604/604; Área 3 1036/1036; integración 15/15; cero fallos y cero omitidas.
- **Matriz global:** [run #46523658072](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658072): typecheck/build de áreas 1–3 correctos; Área 1 745/745; Área 2 604/604; Área 3 1036/1036; E2E 21/21; cero fallos y cero omitidas.

Los logs pertenecen al mismo SHA `42668c3c9b5b9120171d492e0467151bdaf86283`. No se declara ejecución local de npm.

### Alcance que continúa abierto

La agregación está validada como vista para un conjunto exacto de documentos/revisiones. NAR-021 no está cerrado: permanecen pendientes persistencia, historial de revisiones, actualización incremental, otras familias de nodos/aristas y consultas reproducibles. No se infiere identidad semántica, roles sintácticos, causalidad ni canon.


## 2026-11-30 — NAR-021: historial append-only y deltas por revisión (0.12.24)

### Objetivo
Extender la agregación multi-documento de 0.12.23 para conservar snapshots de grafo serializables por proyecto y describir cambios entre revisiones sin introducir persistencia específica ni inferencias narrativas nuevas.

### Archivos nuevos
- `2/src/narrative-action-relation-graph-history.ts`: contrato 1.0.0, estado vacío, validación estructural, append inmutable/idempotente, deltas y budgets acumulados.
- `2/tests/narrative-action-relation-graph-history.test.mjs`: 12 pruebas de secuencia, deltas, idempotencia, regresión, manipulación, estructura, evidencia y budgets.
- `2/tests/action-relation-graph-history-handler.test.mjs`: 3 pruebas de recorrido planificador/DAG/runner y bloqueo sin estado del caller.
- `2/docs/NAR-021-GRAFO-HISTORIAL-APPEND-0.12.24.md`: contrato, decisiones, operación y límites.

### Archivos modificados
- `2/src/extractor-registry.ts`: módulo runner-only, prerequisito de agregación, artefactos y budgets; registro 0.5.0.
- `2/src/built-in-handlers.ts`: handler nativo, valida procedencia same-run y estado caller-supplied; handler set 0.10.0.
- `2/src/execution-planner.ts`: scopes project para estado y resultado históricos.
- `2/src/index.ts`: exportación pública.
- `2/src/adapter.ts` y `2/package.json`: versión 0.12.24, capacidad y operación pública.
- Pruebas de registro, planificación, mapa runtime y versiones existentes.
- Estado, plan, inventario y backlog técnico: avance y límites documentados.

### Decisiones
1. Se eligió una transición pura append-only en lugar de un repositorio de almacenamiento concreto para mantener TypeScript/JavaScript puro y no acoplar Área 2 a IndexedDB/SQLite/FS o al anfitrión.
2. El host debe suministrar el estado anterior y persistir el nuevo mediante compare-and-swap con `lastSequence`; esto reduce el riesgo de sobrescrituras perdidas ante sesiones concurrentes.
3. Cada entrada conserva el grafo completo y deltas por documento; no se eliminan snapshots automáticamente. Los límites causan salida parcial y no publican un historial truncado.
4. Revisiones de texto menores que la última registrada se rechazan. Una misma revisión con decisiones/metadatos distintos se registra como `review-updated`, separada de `revision-advanced`.
5. La repetición estructural exacta de un grafo ya registrado es idempotente.
6. No se añadieron familias narrativas ni resolución de identidad: requieren contratos y evidencias independientes.

### Pruebas y validación
- Se añadieron 15 pruebas automatizadas nuevas (12 unitarias + 3 de handler/planificador).
- Typecheck/build y suites completas se ejecutaron y aprobaron en GitHub Actions sobre el SHA `4c585869f8a5d69ea94a9dd7241076426586a05a`: Área 2→3: Área 2 621/621, Área 3 1046/1046, integración 15/15; matriz global: Área 1 830/830, Área 2 621/621, Área 3 1046/1046, integración transversal 21/21. En todos los casos fail 0, skipped 0.
- No se ejecutó npm localmente desde este entorno.
- No se ejecutó ni se modificó código fuera de `2/`.

### Limitaciones y siguiente paso
La etapa conserva estado serializable, no realiza persistencia física. La evidencia previa se valida estructuralmente, pero requiere snapshot textual histórico para cotejo exacto. Continúan pendientes atestación/autorización del host, persistencia atómica, recuperación, compaction segura y cobertura de otras familias.

**Commits:** implementación `6bca4610bbe0025180822cba16a9a207c7d24649`; corrección TypeScript `8dc9aaddddf0d193f2f1c0a94bb2e8534d06cae9`; corrección de expectativas y pruebas `4c585869f8a5d69ea94a9dd7241076426586a05a`.  
**Próximo paso:** adaptador de almacenamiento transaccional del host y pruebas de recuperación/concurrencia, sin tocar archivos fuera de Área 2.


### Evidencia CI final NAR-021 — 0.12.24

Las dos matrices finalizaron en estado `success` sobre el SHA `4c585869f8a5d69ea94a9dd7241076426586a05a`:

- **Área 2→3:** [run #46528961208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46528961208): typecheck/build aprobados; Área 2 **621/621**, Área 3 **1046/1046**, integración **15/15**; fail 0, skipped 0.
- **Matriz global 1→2→3:** [run #46528961079](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46528961079): typecheck/build de las tres áreas aprobados; Área 1 **830/830**, Área 2 **621/621**, Área 3 **1046/1046**, E2E transversal **21/21**; fail 0, skipped 0.

### Incidencias de la validación y resolución

1. El primer typecheck detectó un alias recursivo `JsonValue` que TypeScript no aceptaba; se sustituyó por interfaces recursivas de objeto/array y un alias de primitivos.
2. La suite reveló que el planificador representa un módulo solicitado con una dependencia faltante como plan `partial` y bloquea solo la etapa; se ajustó esa expectativa sin permitir ejecutar un plan bloqueado.
3. Se actualizaron expectativas heredadas del número de handlers, las capacidades, contratos y versiones del paquete/registro. Las capacidades nuevas se añadieron a las pruebas exactas del adaptador.

La validación se ejecutó en GitHub Actions; no se afirma ejecución local de npm. La persistencia de almacenamiento todavía es responsabilidad del host, no de este paquete.


## 2026-11-30 — NAR-021: puerto transaccional host-injected para historial (0.12.25)

### Objetivo
Cerrar la siguiente brecha entre el historial serializable de 0.12.24 y la recuperación/concurrencia: definir un puerto de almacenamiento para proyectos y coordinar escrituras mediante compare-and-swap sin acoplar Área 2 a un backend concreto.

### Archivos nuevos
- `2/src/narrative-action-relation-graph-history-store.ts`: puerto host-injected 1.0.0, carga/revalidación, append con CAS, idempotencia, conflictos/reintentos acotados y errores de protocolo.
- `2/tests/narrative-action-relation-graph-history-store.test.mjs`: 14 pruebas de recuperación, rehidratación, commits, idempotencia, concurrencia, pérdida de ACK, corrupción, tokens y límites.
- `2/docs/NAR-021-HISTORIAL-PERSISTENCIA-PUERTO-0.12.25.md`: API, protocolo CAS, garantías del host, recuperación y límites.

### Archivos modificados
- `2/src/narrative-action-relation-graph-history.ts`: exporta revalidación/rehidratación de un estado serializado.
- `2/src/index.ts`: exportación pública del puerto.
- `2/src/adapter.ts`: versión 0.12.25 y capacidad declarada del puerto transaccional host.
- `2/package.json`: versión 0.12.25.
- Pruebas exactas del adaptador/registro y estado, plan, bitácora, inventario y backlog técnico.
- `2/docs/NAR-021-GRAFO-HISTORIAL-APPEND-0.12.24.md`: referencia actualizada al nuevo puerto.

### Decisiones técnicas
1. **No implementar IndexedDB/SQLite/FS aquí:** el contrato de integración exige paquete independiente y TypeScript/JavaScript puro. El anfitrión ya posee el almacén de proyectos, permisos, cifrado y política de retención.
2. **Token opaco del backend en vez de comparar solo lastSequence:** protege contra sobrescritura perdida incluso si el estado se migra/restaura y mantiene la misma secuencia. El token cambia en cada commit exitoso.
3. **CAS atómico completo:** el host compara token y sustituye todo el estado en una transacción; no se hace read-then-write no atómico.
4. **Retry por conflicto, no por error opaco:** ante CAS conflict, se recarga y recalcula el append. Si el almacenamiento lanza error después de poder haber confirmado, el caller debe recargar/replay; repetir el mismo grafo es idempotente.
5. **Prevalidación antes de I/O:** grafo, proyecto y presupuestos se validan antes de leer al host para evitar efectos laterales ante entradas inválidas.
6. **Backend explícitamente pendiente:** el puerto y su coordinador están implementados; la durabilidad real solo la certifica el backend anfitrión.

### Pruebas
- 14 escenarios añadidos en el nuevo archivo.
- Concurrencia de mismo grafo: una secuencia única; el segundo escritor converge como already-present.
- Concurrencia de dos vistas distintas: tras conflicto, el segundo escritor relee y añade una segunda secuencia; no se pierde actualización.
- Pérdida de ACK después de commit: el estado se recupera por load y replay idempotente.
- Pruebas con almacén in-memory CAS: son pruebas del protocolo/coordinador, no evidencia de backend de producción.

### Validación y alcance
- Typecheck/build y suites finales aprobados: Área 2→3 run #46535853723, A2 635/635, A3 1054/1054, integración 15/15; matriz global run #46536089437, A1 842/842, A2 635/635, A3 1054/1054 y E2E 21/21. Ambos workflows success, fail 0, skipped 0.
- No se implementó backend físico, autenticación/autorización, cifrado, cuotas, backup, retención ni compaction.
- No se modificaron archivos fuera de `2/`.

**Próximo paso:** conectar este contrato al almacén real del anfitrión mediante un adaptador fuera del paquete Área 2, previa coordinación con quien mantiene ese código. Después ejecutar pruebas de cierre abrupto, pérdida de confirmación, corrupción y restauración física.


### Registro de resultados completos

La matriz específica Área 2→3 quedó en **success** y acredita typecheck/build, Área 2 635/635, Área 3 1054/1054 e integración real 15/15 (run #46535853723). La matriz global completó typecheck/build y las suites de Área 1 842/842, Área 2 635/635, Área 3 1054/1054 y E2E 21/21 (run #46536089437); ambos workflows finalizaron success, sin fallos ni omitidas.

El commit de Área 2 con la prueba CAS corregida es 8ddea535627f36cf2240a54d4f1d485890b99b54. La matriz específica utilizó el descendiente dca424b25c5c3953be86ca8fb0e622acfb45591d; la matriz global utilizó a256a3e864218b87b1ddfc848c5ecff25dda5a8f. La comparación de ambos SHA muestra que los cambios posteriores fueron solo en 1/ y 3/; no cambiaron los archivos de Área 2. No se ejecutó npm localmente.

### Incidencias intermedias y resolución

1. El primer ciclo de Área 2 detectó que el test de token repetido partía de un registro inexistente (versionToken null), por lo que no ejercitaba un token repetido. Se corrigió para partir de un registro existente con token version-1 y simular un CAS que devuelve el mismo token.
2. Un ciclo paralelo detectó una expectativa de orden en Área 3; el responsable de esa carpeta la corrigió.
3. El primer ciclo global detectó dos tests de metadatos IANA en Área 1; el responsable de esa carpeta corrigió las expectativas/fixture y el rerun global aprobó 842/842. Área 2 no modificó archivos de 1/ ni 3/.


## 2026-11-30 — NAR-021: suite reutilizable de conformidad del puerto host

### Objetivo
Convertir las obligaciones del puerto de almacenamiento en comprobaciones negras ejecutables por el adaptador anfitrión, sin modificar ni importar el backend real fuera de Área 2.

### Archivos nuevos
- `2/tests/helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs`: runner reusable que ejecuta ocho invariantes del contrato 1.0.0.
- `2/tests/narrative-action-relation-graph-history-storage-port-conformance.test.mjs`: tres pruebas del propio runner; valida un fake correcto y detecta un CAS que ignora tokens y una factory que entrega backing stores independientes.
- `2/docs/NAR-021-HOST-STORE-CONFORMANCE-0.12.25.md`: uso por el anfitrión, comprobaciones, criterio de aceptación y límites.

### Diseño
1. Se recibe una factory `createClient()`; cada llamada debe devolver un cliente independiente conectado al mismo almacén.
2. Se usan dos projectId aislados con prefijo único por ejecución, evitando datos de producción.
3. Ocho comprobaciones cubren forma exacta de las respuestas, alta CAS, lectura íntegra, visibilidad entre clientes, aislamiento, rotación, stale-write, carrera CAS y projectId cruzado.
4. El helper no importa librerías ni código de otras áreas, no forma parte de `src/index.ts` y no cambia API runtime/contrato 1.0.0.
5. La suite falla con un mensaje que identifica el invariante; el host puede invocarla desde sus propias pruebas de integración.

### Decisión
No se añadió un backend temporal al runtime ni una implementación IndexedDB/SQLite. Tampoco se cambió la versión pública del adaptador: el cambio es exclusivamente de infraestructura de prueba. La conexión productiva y su autenticación permanecen fuera de la propiedad de Área 2.

### Pruebas
- Fake correcto: debe aprobar las ocho comprobaciones.
- Fake que ignora expectedVersionToken: debe fallar en la comprobación de stale-write.
- Factory que crea un almacén nuevo por cliente: debe fallar en la lectura desde cliente independiente.
- **CI Área 2→3:** [run #46538026641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026641), success; typecheck/build; Área 2 638/638, Área 3 1058/1058, integración real 15/15; fail 0, skipped 0.
- **CI global 1→2→3:** [run #46538026615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026615), success; typecheck/build; Área 1 850/850, Área 2 638/638, Área 3 1058/1058, E2E 21/21; fail 0, skipped 0.

### Límites pendientes
No valida durabilidad después de cierre de proceso, fsync, replicación, autorización, cifrado, backup/restore ni cuotas. El host debe ejecutar la suite contra su backend real y añadir recuperación tras reinicio/caída. No se modificó ningún archivo fuera de `2/`.


### Incidencia del primer CI del kit de conformidad y corrección

El primer CI de `3f0ede36fb8f46e49411621182c9a920e60959a3` aprobó typecheck/build, pero la suite de Área 2 quedó en **636/638**. Los dos fallos estaban en los tests meta del runner, no en la suite de almacenamiento 0.12.25:
1. El fake que ignoraba el token obsoleto sí fue rechazado, pero el runner comprobó primero la forma de la respuesta `committed` y el test esperaba el diagnóstico de estado `conflict`.
2. La factory que devolvía almacenes independientes sí fue detectada en la lectura del cliente nuevo, pero la expectativa apuntaba al mensaje de una comprobación posterior.

**Corrección:** el helper ahora valida primero el `status` esperado y después el conjunto exacto de claves; la prueba de factory independiente espera el diagnóstico real de lectura. Se conserva la validación estricta de objetos planos, tokens y campos exactos. CI final del SHA corregido `1fdd65f824523ae70b893c09d49e5a0803614578` aprobada: Área 2→3 638/638 + 1058/1058 + 15/15 y global 850/850 + 638/638 + 1058/1058 + 21/21; ambos success, fail 0, skipped 0. No se cambiaron las reglas del contrato CAS ni código de producción.


## 2026-11-30 — NAR-021: proyección y agregación de eventos de objetos revisados (0.12.26)

### Objetivo
Ampliar el grafo narrativo con una segunda familia de eventos sin alterar el contrato histórico de asociaciones agente–acción–objeto. Se reutiliza el resultado de revisión humana existente y se incorpora una cadena DAG nueva para proyectar y agregar eventos de objetos.

### Archivos nuevos
- `2/src/narrative-object-event-graph.ts`: esquemas de nodo/arista, proyección de eventos revisados, validación estructural, agregado multi-documento, aislamiento y budgets.
- `2/tests/narrative-object-event-graph.test.mjs`: 10 escenarios positivos, negativos, de evidencias, revisiones, enlaces, forma hostil y límites.
- `2/tests/object-event-graph-handler.test.mjs`: 5 escenarios de planificación/ejecución real de los handlers, exclusión de rechazos/pendientes, presupuesto y metadatos.

### Archivos modificados
- `2/src/built-in-handlers.ts`: handlers nuevos posteriores a `object-event-review`, mismos snapshots y revisiones; set 0.11.0.
- `2/src/extractor-registry.ts`: descriptores de proyección/agregación; registry 0.6.0.
- `2/src/execution-planner.ts`: scope documents para ambos artefactos del grafo de eventos.
- `2/src/adapter.ts`: versión 0.12.26, capacidades y operaciones admitidas.
- `2/src/index.ts`: exportación pública del módulo de eventos.
- `2/package.json`: versión 0.12.26.
- Tests de handlers, registry y planner; inventario, estado, plan, backlog, arquitectura y documentos NAR-021.

### Decisiones técnicas
1. Se mantiene una familia de eventos separada: el historial CAS existente admite solo asociaciones agente–acción–objeto; meter eventos heterogéneos en ese contrato sin migración habría mezclado semánticas y roto consumidores.
2. Un evento solo entra al grafo cuando el artefacto de revisión se produjo por `object-event-review` en el mismo run y el candidato fue confirmado; un caller no puede presentar directamente un lote como grafo revisado.
3. Los IDs de nodos se forman con proyecto, documento/revisión y eventId para eventos, y con proyecto + tipo + referenceId para referencias; no se fusionan tipos de referencia ni alias.
4. El grafo conserva la cronología declarada `timelineId`/`chronologyOrder`, pero no compara secuencias entre documentos ni infiere intervalos o causalidad.
5. Evidencia se vuelve a validar contra el snapshot literal exacto y offsets UTF-16; respuestas con getters, setters, Symbols y propiedades no enumerables se rechazan.
6. Rechazados/pendientes solo conservan contadores; ambiguos no se promueven y el estado pendiente se mantiene. El grafo no afirma que las propuestas ausentes no existan.
7. No se añadió persistencia física ni se amplió la API CAS existente. Un futuro envelope transversal debe separar las versiones de cada familia y su origen/revisión humana.

### Pruebas
- 10 pruebas unitarias del módulo: proyección confirmada, deduplicación, ambigüedad/foreign/partial/stale, contadores, UTF-16/revisión, agregado multi-documento, incoherencias, tipos/roles, forma hostil y budgets.
- 5 pruebas DAG/handlers: orden de dependencias, ejecución completa, rechazo/pendiente, escritura de presupuesto atómica y descriptores registrados.
- 2 pruebas del registro: prerequisites, artefactos, capacidades y budgets.
- 1 prueba del planner: la agregación incluye el descubrimiento, revisión, proyección y agregación en orden; sin decisiones de revisión queda bloqueada.
- **CI Área 2→3:** [run #46541567563](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567563), SHA `3e67918b95845c32374717546cdd6686ca056cf8`; typecheck/build; Área 2 656/656, Área 3 1069/1069, integración 15/15; success, fail 0, skipped 0.
- **CI global:** [run #46541567686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567686), mismo SHA; typecheck/build; Área 1 856/856, Área 2 656/656, Área 3 1069/1069, E2E 21/21; success, fail 0, skipped 0.
- Los fallos intermedios quedaron corregidos antes de ambos workflows finales: estrechamiento estricto de evidencia, mapa de revisiones y expectativas de handler/registry/package versions y estados partial/blocked del planificador.

### Límites pendientes
No se modifica carpeta 1/ ni 3/. Sin backend real, persistencia, auth o permisos. La cronología sigue siendo local al timeline; cobertura de vocabulario/gramática de eventos depende del léxico configurado y no representa exhaustividad multilingüe. NAR-021 continúa parcial.


### Incidencia del primer typecheck de la familia de eventos y corrección

En el primer CI del commit `21754f1ae001030fbc31b375c3e8b6353724787f`, la compilación detectó tres errores en `narrative-object-event-graph.ts`:
1. TypeScript mantuvo `event.evidence` como `unknown` después de la validación estructural; se asignó explícitamente el registro plano validado antes de comprobar el proyecto y los offsets.
2. El mismo estrechamiento faltaba para `raw.evidence` al validar una proyección ya serializada.
3. `noUncheckedIndexedAccess` consideró potencialmente indefinido el acceso al mapa de revisiones del agregado; ahora se valida el mapa como objeto plano, se valida cada entero de revisión y se construye un `Record<string, number>` antes de comparar snapshots/proyecciones.

El fallo impidió ejecutar las suites en ambos workflows; no se atribuyen resultados de tests al SHA inicial. El fix y su rerun CI quedan registrados en los commits siguientes.


### Incidencias de la primera suite de Área 2 tras el fix de tipos y correcciones

En el CI de `a6c1f9f96ffe051bedfd690c2a374b0542668e99`, typecheck/build pasó. La suite de Área 2 ejecutó **656 tests: 642 aprobados, 14 fallidos, 0 omitidos**; Área 3 e integración 2→3 pasaron. Los 14 fallos fueron expectativas heredadas, no fallos de la proyección de eventos:

- Cuatro tests de handlers de relaciones/historial todavía esperaban handler-set 0.10.0; el conjunto se elevó a 0.11.0 por los dos handlers nuevos.
- Tests de contrato/capacidades del adaptador no enumeraban los dos contratos de entrada ni las cuatro capacidades nuevas de la familia de eventos.
- Tests de runner/registry/runtime-consumer aún esperaban registry 0.5.0; se actualizan a 0.6.0.
- Tres tests de adapter (registry, sujeto implícito y auditoría de dominio) seguían esperando paquete 0.12.25; se actualizan a 0.12.26.
- El test del planner esperaba `blocked` en el estado global aunque una etapa previa podía ejecutarse; el contrato vigente es plan `partial` con revisión bloqueada.
- El test del agregado comparaba con `deepStrictEqual` un `Record` inmutable con prototipo nulo frente a un literal normal; se compara la vista de datos, sin cambiar la representación segura.

Las correcciones están preparadas y su CI aún debe ejecutarse. No se declara aprobada esta tanda hasta que la suite completa pase sobre un nuevo SHA.


### Corrección final de estados del planner — grafo de eventos

El rerun del commit `90414e8` dejó la suite de Área 2 en **654/656**. Los dos fallos restantes fueron expectativas de estado del plan, no errores del handler ni del grafo:
- La solicitud aislada de `object-event-mentions` con lexicon ausente no tiene etapa ejecutable y el estado global correcto es `blocked`.
- La solicitud de agregación del grafo tiene una etapa anterior ejecutable (`object-event-mentions`) y la revisión sin decisiones queda bloqueada; por tanto el plan global correcto es `partial`, con la etapa `object-event-review` bloqueada.

Se corrigen ambas expectativas de prueba conservando los artefactos faltantes exactos. CI del SHA siguiente pendiente.


## 2026-11-30 — Sobre transversal versionado para NAR-021 (0.12.27)

### Objetivo
Crear un contrato serializable común que transporte sin mezclar los dos agregados revisados existentes: asociaciones agente–acción–objeto y eventos de objetos.

### Archivos nuevos
- `2/src/narrative-graph-envelope.ts`: contrato 1.0.0, composición por familia, validación estructural de grafos, presupuesto JSON y copia inmutable.
- `2/tests/narrative-graph-envelope.test.mjs`: 10 pruebas positivas, negativas, de aislamiento y entrada adversarial.
- `2/docs/NAR-021-SOBRE-TRANSVERSAL-GRAFO-0.12.27.md`: esquema, API, invariantes, frontera de confianza y límites.

### Archivos modificados
- `2/src/index.ts`: export de la API pública.
- `2/src/adapter.ts`: versión 0.12.27 y capability `narrative-graph.versioned-cross-family-envelope.programmatic`; no se añade operación ni handler.
- `2/package.json`: versión 0.12.27.
- Estado, plan, inventario, backlog técnico y arquitectura actualizados.

### Decisiones técnicas
1. El sobre contiene entradas discriminadas y ordenadas; cada familia mantiene su contrato/agregado independiente y sus IDs/nodos/aristas originales.
2. El estado `complete` solo representa la presencia de todas las familias revisadas actualmente soportadas. No cierra NAR-021.
3. La cobertura documental y de revisiones se valida contra el mapa exacto de la solicitud. Los contadores por documento y los endpoints tipados se vuelven a comprobar.
4. La evidencia se verifica estructuralmente con offsets UTF-16 y longitud de fragmento. La igualdad literal con texto exige snapshot y ya se valida en los agregadores de origen; el sobre no tiene el texto para repetir esa comprobación.
5. Se rechazan objetos con propiedades adicionales, accessors, Symbols, arrays dispersos, ciclos y valores JSON fuera de presupuesto; el resultado es una copia profundamente congelada.
6. No se conecta a la cadena DAG ni al puerto CAS existente para no afirmar integración o persistencia que todavía no existe.

### Pruebas y validación
- 10 escenarios definidos: dos familias y no fusión; sobre parcial; ida/vuelta JSON; copia inmutable; proyecto/revisiones divergentes; referencias/evidencias/contadores inválidos; rol object obligatorio; familias duplicadas/desordenadas/status falso; getters/Symbol/sparse/cyclic; límites UTF-16; sobre vacío.
- **Typecheck/build/tests:** pendientes; no se atribuye ejecución local.
- **CI 2→3 y matriz global:** pendiente para el SHA final.

### Límites y siguiente paso
El contrato no autentica revisores ni añade persistencia, CAS, recuperación, retención, sincronización, nuevas familias narrativas, inferencia semántica ni cobertura de los 30 idiomas/870 pares. Siguiente paso después de validar: diseñar una familia de estados o conocimiento con evidencia y revisión propias; la conexión a backend durable corresponde al host.


### Corrección posterior a la primera CI — 0.12.27

La ejecución inicial de Área 2→3 y la global 1→2→3 se detuvo en el paso de typecheck antes de ejecutar suites. Ambas identificaron los mismos tres errores del módulo nuevo: array readonly incompatible con el tipo JSON mutable (TS2322, línea 713) y dos IDs de artefacto ensanchados a `string` en las entradas discriminadas (TS2322, líneas 771 y 779).

Corrección aplicada: la copia defensiva de arrays ahora construye explícitamente `JsonValue[]`; el mapa de IDs de artefactos conserva los literales mediante `as const`. No se cambia la semántica del contrato. La validación debe repetirse sobre el siguiente SHA; no se cuentan las suites como ejecutadas en la primera corrida.


## 2026-11-30 — Prioridad P0 del usuario: obtener datos en los 30 idiomas antes de interpretarlos

**ID estable:** 2-MULTI-30-DATA-FIRST-01.  
**Decisión rectora:** primero terminar la obtención de datos narrativos en los 30 idiomas; solo después pasar a interpretar correctamente esos datos en los mismos 30 idiomas. Esta secuencia prevalece sobre tareas secundarias de grafo e interpretación.

### Catálogo canónico
1. Inglés (en); 2. Chino mandarín (zh); 3. Español (es); 4. Francés (fr); 5. Alemán (de); 6. Ruso (ru); 7. Japonés (ja); 8. Portugués (pt); 9. Italiano (it); 10. Árabe (ar); 11. Coreano (ko); 12. Neerlandés/holandés (nl); 13. Hindi (hi); 14. Bengalí (bn); 15. Urdu (ur); 16. Turco (tr); 17. Polaco (pl); 18. Sueco (sv); 19. Persa/farsi (fa); 20. Indonesio (id); 21. Vietnamita (vi); 22. Griego (el); 23. Hebreo (he); 24. Ucraniano (uk); 25. Rumano (ro); 26. Checo (cs); 27. Tailandés (th); 28. Danés (da); 29. Noruego (no); 30. Tamil (ta).

### Distinción de responsabilidades y puertas
- Área 1 debe proporcionar recursos lingüísticos/corpus reales, autorizados, versionados y verificables: puerta G-DATA-30.
- Área 2 debe obtener del texto de los libros las señales observables definidas en DATA-01…DATA-12, con forma literal, spans UTF-16 absolutos, documento/revisión, variante, procedencia, cobertura y omisiones: puerta G-EXTRACT-30.
- La fase de interpretación de Área 2 permanece bloqueada hasta que ambas puertas estén abiertas en 30/30.

### Qué significa obtener data en Área 2
Se deben obtener datos de cobertura/estructura, idioma/variante/script/dirección, unidades y segmentación, léxico, morfología, estructuras gramaticales candidatas, menciones, límites de diálogo/cita, señales de acciones/eventos, señales temporales/espaciales, marcadores discursivos, evidencias y procedencia. No se resuelven todavía identidades, coreferencias, roles semánticos, causalidad, intenciones, conocimiento, canon o contradicciones consolidadas.

### Criterio de aceptación
Cada idioma requiere recursos compatibles, texto fuente/corpus legal, fixtures anotados, métricas por señal/variante, pruebas positivas/negativas/ambiguas/Unicode/mixtas, spans verificados contra el snapshot y CI reproducible. 29/30 mantiene cerrada la puerta. No valen metadata-only, códigos aceptados, Intl.Segmenter aislado ni fixtures sintéticos como garantía.

### Documentación incorporada/actualizada en esta tanda
- docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md — directriz rectora, lista completa, DATA-01…DATA-12 y puertas.
- INSTRUCCIONES_IA.md — orden obligatorio de lectura y prioridad en cada nueva sesión.
- PLAN_DE_TRABAJO.md — fases, puerta y próxima tarea P0.
- ESTADO_Y_PROGRESO.md — estado de adquisición/interpretación.
- docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md — fases de alcance.
- docs/MATRIZ_COBERTURA_30_IDIOMAS.md — estado individual de los 30 idiomas y familias.
- docs/INVENTARIO_MAESTRO_CAPACIDADES.md — dependencias y capacidad P0 estable.
- docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md — backlog separado de adquisición e interpretación.
- docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md — flujo ordenado por puertas.

### Estado inicial honesto
G-DATA-30 debe verificarse en la directriz de Área 1; Área 2 no presume que esté abierta. G-EXTRACT-30 = 0/30 integral validado. En inglés, español y portugués existen únicamente patrones/prototipos parciales; no constituyen cobertura completa. La interpretación permanece BLOQUEADA.

### Corrección técnica de la entrega 0.12.27
Las CI iniciales detectaron primero el conflicto entre el retorno readonly de Object.freeze y el tipo JSON mutable. La corrección final cambió deepFreezeJson a una función de efecto que retorna void, congela arrays/objetos recursivamente in situ y deja que el caller devuelva la copia validada; no se fuerza un tipo mutable sobre un array readonly. También se cambió el escenario de duplicidad para partir de un sobre parcial y probar duplicidad sin superar antes el máximo de familias. El typecheck/build posterior pasó; la suite de Área 2 encontró tres expectativas antiguas de versión/capacidad, corregidas en el commit siguiente.


### Dependencias cruzadas añadidas a la prioridad P0

Se revisó la documentación reciente de Áreas 1 y 3 para evitar duplicar responsabilidades y establecer los gates reales:

- Área 1 registró fuentes candidatas UD 2.19, CLDR 49, OMW, OPUS-100 y Common Voice. Ninguna se considera adquirida aún; el inventario informa 0/30 paquetes completos, sin descargas incorporadas y licencias pendientes por recurso.
- Área 3 creó una E2E con snapshot TXT UTF-8 para 30 códigos. Está pendiente de ejecución por el bloqueo de compilación de Área 2. Aunque pase, solo valida el recorrido de snapshot que cubre; no acredita la extracción narrativa DATA-01…DATA-12.
- Área 3 identificó el bloqueo UTF-32: el lector de Área 1 lo reconoce, pero el modelo canónico/adaptador Área 2 aún no cierran el flujo. Debe auditarse y coordinarse el soporte de BOM/offsets antes de contar ese formato como adquirido.
- La corrección del módulo narrative-graph-envelope se cambió a una estrategia sin cast de array readonly: deepFreezeJson retorna void y congela recursivamente in situ; el caller devuelve la copia validada después de congelarla. La prueba de familia duplicada usa un sobre parcial, para alcanzar la condición de duplicidad sin exceder el máximo de familias.

Estos hallazgos no abren ninguna puerta. G-DATA-30 sigue 0/30 acreditado; G-EXTRACT-30 sigue 0/30 validado; interpretación BLOQUEADA.


## 2026-11-30 — Resultado de CI y corrección de expectativas de pruebas del adaptador (0.12.27)

**Commit validado parcialmente:** fdd1bb415286cb4ac82cddf6390f114e47f073db.  
**Workflows:** Área 2→3 #46545636433; integración global #46545636431.

### Resultados observados
- Typecheck/build de Áreas 2/3: PASS.
- Typecheck/build de Áreas 1/2/3: PASS.
- Área 1: 861/861 pruebas PASS.
- Área 2: 663/666 PASS, 3 FAIL por expectativas antiguas; no fueron fallos del módulo narrative-graph-envelope.
- Área 3: 1082/1082 PASS.
- Integración real Área 2→3: 15/15 PASS.
- E2E global 1→2→3: 23/23 PASS.

### Causa exacta de las tres pruebas fallidas de Área 2
1. tests/domain-extraction-audit-adapter.test.mjs: esperaba adapter.version 0.12.26; la versión real es 0.12.27.
2. tests/entity-mentions.test.mjs: la lista exacta de capacidades no incluía narrative-graph.versioned-cross-family-envelope.programmatic.
3. tests/implicit-subject-candidates.test.mjs: esperaba adapter.version 0.12.26; la versión real es 0.12.27.

### Corrección aplicada
- Las expectativas de versión se actualizaron a 0.12.27.
- La prueba de capacidades incluyó la nueva capacidad programática. No se añadió una operación ejecutable al adaptador ni una etapa DAG.
- Se mantuvieron las 10 pruebas del sobre, incluida la copia profunda inmutable, el round-trip JSON y los rechazos adversariales.

**Estado tras la corrección:** los cambios de pruebas están preparados; las matrices de CI deben repetirse sobre el commit que los incorpora. No afirmar 666/666 hasta obtener el resultado del siguiente workflow.


## 2026-11-30 — Alineación del plan y matriz con la prioridad P0 de adquisición 30/30

**ID:** `2-MULTI-30-DATA-FIRST-DOCS-ALIGNMENT-01`  
**Tipo:** corrección documental de prioridades y trazabilidad; sin cambios de runtime.

### Cambios
- Se reorganizó el programa multilingüe de `PLAN_DE_TRABAJO.md` en G-DATA-30, G-EXTRACT-30 y Fase 2 de interpretación bloqueada. Se separan las responsabilidades de Área 1 y Área 2.
- Se añadieron a `MATRIZ_COBERTURA_30_IDIOMAS.md` 30 filas de seguimiento de paquetes y extracción, respetando el orden y los nombres acordados. EN/ES/PT figuran como parciales no validados; los otros 27 como pendientes; los 30 mantienen interpretación bloqueada.
- Se aclaró en `ESTADO_Y_PROGRESO.md` que G-EXTRACT-30 está no superada/bloqueada, no aprobada; G-DATA-30 sigue en 0/30.
- Se conectó el objetivo multilingüe general con la directriz P0.
- La instrucción operativa y el documento rector `docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md` ya estaban presentes y se mantienen como referencia principal.

### Estado real y criterio
G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integralmente validados. Las señales parciales experimentales EN/ES/PT no se cuentan como idiomas superados. La interpretación sigue bloqueada hasta 30/30 en ambas puertas. La lista canónica completa permanece en el documento rector y la matriz.

### Validación
- Cambio limitado a documentación dentro de `2/`.
- No se modificó código runtime ni contratos.
- No se ejecutaron typecheck/build/tests porque no se cambió código.
- No se declara cerrada ninguna puerta ni completado el soporte de idioma por esta actualización documental.

**Commit:** el SHA del commit que incorpora esta anotación.


## 2026-11-30 — Política transversal de desarrollo propio, sin programas de terceros

**ID:** `2-PROPIO-01-DOCS-01`. **Tipo:** decisión de dirección y alineación documental. **Estado:** norma adoptada; auditoría técnica de Área 2 pendiente.

**Decisión del propietario:** todo el Motor Literario (áreas 1, 2 y 3) es desarrollo propio. Los algoritmos, extractores, analizadores, motores, recursos funcionales, adaptadores, corpus propios, pruebas y herramientas internas se diseñan y construyen dentro del proyecto. No se incorporarán programas, bibliotecas, frameworks, SDK, paquetes funcionales, binarios, parsers, OCR, traductores, modelos preentrenados, APIs ni servicios de terceros para realizar capacidades del producto. Un adaptador propio no puede ocultar ni delegar el trabajo a un motor externo.

**Infraestructura diferenciada:** Node.js, TypeScript de compilación, Git, GitHub y GitHub Actions se reconocen como herramientas/plataforma de desarrollo, versionado, ejecución y CI; no son capacidades funcionales del Motor Literario. Esta excepción está declarada y no autoriza a sumar dependencias. El manifiesto de Área 2 declara cero dependencias de runtime y TypeScript `^5.9.3` como dependencia directa de desarrollo; requiere auditoría el árbol transitivo, imports, procesos, recursos y lockfiles alternativos.

**Datos y corpus:** prioridad a recursos, corpus, fixtures y anotaciones creados o curados por el proyecto. Material de terceros solo puede considerarse para evaluación después de verificar permiso, licencia, versión, origen, checksum, idioma/variante y finalidad; no se convierte en implementación funcional ni en corpus de entrenamiento. Los manuscritos del usuario no se reutilizan para entrenamiento/evaluación sin autorización específica.

**Documentos creados o alineados dentro de 2/:**
- `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`: copia operativa de la política para Área 2 y estado honesto de cumplimiento.
- `INSTRUCCIONES_IA.md`: norma de entrada y nuevo orden obligatorio de lectura.
- `PLAN_DE_TRABAJO.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`: tarea inicial `OWN-02-01` para auditar manifiestos, lockfiles, imports, procesos, llamadas externas, workflows y recursos.
- `ESTADO_Y_PROGRESO.md`, `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`, `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`, `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md` y `docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md`: restricciones de propiedad y relación con P0.

**Secuencia de continuidad:** al abrir una sesión, leer primero las instrucciones y la política; completar una sola vez la auditoría `OWN-02-01` sin instalar ni borrar paquetes; después continuar inmediatamente la adquisición real de datos en los 30 idiomas. La interpretación sigue BLOQUEADA hasta superar G-DATA-30 y G-EXTRACT-30 en 30/30.

**Validación de esta tanda:** se consultó el manifiesto y la documentación; los cambios son exclusivamente documentales. No se modificó código, configuración ni dependencias. No se ejecutaron typecheck, build ni pruebas automatizadas porque no hubo cambios ejecutables. La auditoría de cumplimiento del código sigue pendiente y no se declara que el área esté completamente libre de dependencias funcionales externas.

**Concurrencia:** se mantuvieron los cambios recientes de las áreas 1 y 3; esta tanda solo modificó rutas bajo `2/`.


## 2026-11-30 — DATA-02/03: primer observador propio de superficie para los 30 códigos

**ID:** `2-SURFACE-30-OBS-001`. **Versión del paquete:** 0.12.28. **Versión del extractor:** 0.1.0. **Prioridad:** P0 de adquisición.

### Objetivo y decisión

Añadir una primera capacidad funcional propia que obtenga señales directamente del texto fuente en los 30 códigos declarados, sin utilizar programas, bibliotecas, modelos, servicios ni APIs de terceros. El alcance de esta primera tanda se limita a la superficie textual y a puntos de código con evidencia UTF-16; no se inicia interpretación.

### Implementación

- `src/source-surface-observations.ts`: recorrido interno con `codePointAt`, cálculo de spans UTF-16, preservación literal, tablas de rangos de escritura, clasificación de categoría/dirección aproximada, tramos, contadores, presupuesto y reporte exacto de omisiones.
- `src/index.ts`: exportación de `observeNarrativeSourceSurface` y tipos.
- `tests/source-surface-observations.test.mjs`: ocho grupos de pruebas para los 30 códigos, caracteres suplementarios, marcas combinantes, números/puntuación/espacios, RTL aproximado, resultado parcial, sustitutos aislados, getters, límites, texto vacío y regresiones de vocales tailandesas/símbolos.
- `docs/SOURCE_SURFACE_OBSERVATIONS-0.1.0.md`: contrato, algoritmo, alcance y límites.
- `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` y `docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md`: avance parcial DATA-02/03 sin modificar las puertas 30/30.
- `package.json`: versión de Área 2 incrementada a 0.12.28.

### Pruebas y resultados reales

Se trabajó en un directorio temporal aislado con una copia del módulo, el test y stubs locales mínimos para el contrato/index, sin añadir dependencias al repositorio.

- Node.js: v22.16.0.
- TypeScript global disponible: 5.8.3 (el manifiesto declara 5.9.3; no se instaló ni descargó una versión nueva).
- Compilación TypeScript estricta focalizada del nuevo módulo: **aprobada**.
- Prueba focalizada del test del observador: **8/8 grupos aprobados**.
- Se ejecutó también un segundo archivo temporal de prueba del mismo conjunto para verificar el export; ambos archivos sumaron 14/14, pero el resultado de referencia del test versionado es 7/7.
- **No** se ejecutó `npm run typecheck`, `npm run build`, `npm test` del paquete completo ni CI del repositorio sobre este snapshot. La validación focalizada no demuestra compatibilidad de todos los módulos de Área 2.
- Los fixtures son muestras sintéticas propias; no equivalen a corpus gold ni evaluación humana.

### Límites y estado de las puertas

- No detecta idioma ni variante: el código es declarado por el caller.
- Las tablas de script son parciales y no equivalen al Unicode Character Database completo ni a ISO 15924.
- No implementa grafemas, palabras, tokenización, normalización propia, lemas, POS, morfología, sintaxis o interpretación.
- La dirección fuerte es aproximada y no implementa UAX #9 completo.
- G-DATA-30: **0/30** paquetes acreditados.
- G-EXTRACT-30: **0/30** idiomas con adquisición integral validada.
- Fase 2 de interpretación: **BLOQUEADA**.

### Auditoría de propiedad OWN-02-01

Se registró en `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md`:

- `package.json`: cero dependencias runtime declaradas; TypeScript es herramienta directa de desarrollo; Node es plataforma.
- Se inspeccionaron 33 módulos previos; imports internos, sin dependencias externas, procesos ni llamadas de red identificados. El nuevo módulo añade solo un import de tipos local.
- Se inspeccionaron 40 pruebas versionadas (38 previas y dos nuevas); usan Node built-ins y módulos/helpers locales.
- No hay lockfile bajo `2/`; el árbol transitivo no se certifica.
- No se encontraron corpus/modelos externos como archivos, pero tablas/frases embebidas requieren inventario de autoría/procedencia.
- `Intl.Segmenter` sigue utilizado por `entity-mentions.ts` y `reviewed-descriptive-references.ts`; diez módulos llaman `String.normalize` o conversiones de caso. Son APIs nativas, no paquetes externos, pero no sustituyen nuestros algoritmos Unicode propios.

**OWN-02-01:** inspección inicial de imports/procesos/red documentada; estado PARCIALMENTE CERRADA por falta de lockfile/árbol transitivo, procedencia de tablas embebidas y cierre de dependencias nativas Unicode. Se abrió OWN-02-02 para construir segmentación/normalización propias con pruebas de conformidad.

### Commits de esta tanda

- `f1096f97cce395ac534835e9ecd3d6f68bad15e4` — módulo de observación de superficie.
- `8129c18d5cc1bd6d88297c96936a7a8a9d240679` — export público.
- `bc35e402e505739285d4679006eb8c32fe9cabe6` — pruebas del extractor.
- `04c98fde9a9cc73eafafc66b87ffc1e8766a2d5a` — ficha técnica.
- `f7705dd0691b030669bfcda2d2442d115a46d2d6` — auditoría OWN-02-01.
- `434abb6f734edddc0348ac3b7f110a7aa13b2ff2` — plan de trabajo.
- `72e2674258b7845d36fcce10dcfea768c87d7286` — backlog técnico.
- `0f7dea8d317e942af8e12ea06aa95d3f785eaa08` y `4600ab3f37b9500996c63b9b4ac9c1f064897875` — estado/progreso.
- `8814a1c2178a06158e0fa6f5c587096b11d28c69` — matriz de cobertura.
- `94e07b9b3b44541237ba7801df7e094f4c5abf9e` y `c64e667f638af73ac69e98adf0687847a9657a23` — instrucciones y continuidad de política.
- `afcfec45014848fce5bc82806afc88e58c259a1e` — versión de paquete 0.12.28.
- `655e55dc1907b7d2f268003c2b8de30705f2e873` — prioridad P0.

**Próximo paso:** OWN-02-02 (Unicode/segmentación propia) y ampliación DATA-02/03 con corpus propios reales revisados por idioma/variante; mantener la obtención antes de la interpretación y no declarar 30/30 sin evidencia.


## 2026-11-30 — Regresión de escritura tailandesa y símbolos en DATA-02/03

**ID:** `2-SURFACE-30-OBS-002`. **Módulo:** `src/source-surface-observations.ts`.

Durante la revisión de las tablas iniciales se detectó que el rango anterior de marcas combinantes tailandesas era demasiado amplio y podía clasificar vocales como marcas. También se comprobó que los signos de multiplicación/división no debían quedar dentro del rango latino; se añadieron/ajustaron rangos específicos y se conservó su categoría de símbolo.

**Cambios:** refinamiento de los rangos latinos, de marcas árabes y tailandesas; test de regresión que exige que las vocales tailandesas se clasifiquen como letras, sus marcas como combinantes y `×`/`÷` como símbolos de escritura común.

**Validación focalizada:** compilación estricta del módulo aprobada; Node.js 22.16.0, TypeScript global 5.8.3; **8/8 grupos del observador aprobados**. No se ejecutó la suite completa del paquete ni CI del repositorio. La prueba es una regresión de clasificación de puntos de código, no corpus gold.

**Commits:** `b651a4d7979a7800f8f1d6994b15905b36acb8de` (tablas), `d0ea505338a98d38d62133cbc0dc3402b3cb09cf` (test), `ff4b24c8e72bacf4be0a162c1ea0b13e52fff460` (ajuste de símbolos) y `133f96e9d667ba567f68eb581799efa7727fab9c` (deduplicación de rango). La versión final del archivo se verificó en main.

**Límite:** no cambia el estado de G-DATA-30 ni G-EXTRACT-30; ambos continúan sin validación integral 30/30. No inicia interpretación.


## 2026-11-30 — Guardia automática de desarrollo propio OWN-02-01

**ID:** `2-OWN-02-01-GUARD-001`. **Prueba:** `tests/own-development-policy.test.mjs`.

Se añadió una prueba propia que se ejecuta dentro del comando habitual `node --test tests/*.test.mjs` y comprueba:
- que el manifiesto no declare dependencias de runtime, optional ni peer, y que las herramientas declaradas sigan limitadas a TypeScript;
- que los imports estáticos de los módulos TypeScript de producto sean relativos a módulos propios;
- que no se introduzcan `require()`, formas habituales de carga dinámica de módulos, `child_process`, spawn/exec, fetch, WebSocket o XMLHttpRequest.

**Validación:** en el entorno temporal de prueba, junto al observador se ejecutaron los tres controles nuevos y los ocho grupos del extractor: **11/11 pruebas aprobadas**. Se usaron únicamente módulos estándar de Node y código propio. No se ejecutó toda la suite de Área 2 ni CI; los controles son estáticos y por patrones, no sustituyen la auditoría manual ni demuestran ausencia de cualquier técnica de delegación.

**Estado:** el repositorio ahora tiene 40 archivos de pruebas versionados (38 previos + observador + guardia de propiedad). OWN-02-01 sigue parcialmente cerrada por árbol transitivo sin lockfile, procedencia de tablas embebidas y APIs Unicode del runtime. G-DATA-30 y G-EXTRACT-30 siguen 0/30 integral validado.

**Commits:** `6970fdff00848ebce39dba580df97e2293767f96` (guard inicial), `e35926dfeab59a5db04c02adaf5120c4ad51a8b8` (`require`) y `44a5d20d4f9846bf1ca8b9bb9c4b4bd7d9ad5267` (cargas dinámicas habituales).


## 2026-11-30 — DATA-02: segmentador propio de grafemas integrado en la extracción de superficie

**ID:** `2-GRAPHEME-30-SEG-001`. **Versión del paquete:** 0.12.29. **Versión del extractor:** 0.1.0. **Prioridad:** P0 adquisición, anterior a interpretación.

### Implementación realizada

- `src/grapheme-segmentation.ts`: nuevo algoritmo interno por clases/rangos Unicode propios y reglas seleccionadas de límites de grafema. No llama a `Intl.Segmenter`, ICU, CLDR ni paquetes externos.
- Cobertura inicial: CR/LF y controles; marcas Extend/SpacingMark; ZWJ y Prepend; Hangul L/V/T/LV/LVT; secuencias emoji ZWJ con rangos Extended_Pictographic aproximados; pares de indicadores regionales con ejecución lineal; subconjunto de enlaces/viramas Devanagari, Bengali y Tamil.
- Conservación del origen: fragmento literal, `start/end` UTF-16 absolutos, número de puntos de código, sustitutos malformados, presupuesto y rango pendiente.
- Cuando el presupuesto de puntos de código termina dentro de un posible grafema, no se emite ese clúster incompleto: el resultado pasa a parcial y comienza el rango pendiente en el inicio del clúster.
- `src/index.ts` exporta la API pública.
- `src/source-surface-observations.ts` integra el segmentador. La observación de superficie ahora produce simultáneamente puntos de código y grafemas con evidencia. La salida conjunta adopta el menor offset completamente procesado de sus capas.
- `tests/grapheme-segmentation.test.mjs`: doce grupos sintéticos para 30 códigos, combinantes, CR/LF, emoji/banderas, Hangul, escrituras índicas, diacríticos árabes/hebreos, presupuestos, sustitutos y entradas inválidas.
- `tests/source-surface-observations.test.mjs`: ahora verifica la reconstrucción de grafemas integrada para las muestras de los 30 códigos.
- Documentación: `docs/GRAPHEME_SEGMENTATION-0.1.0.md`, `docs/SOURCE_SURFACE_OBSERVATIONS-0.1.0.md`, matriz, prioridad P0, plan, backlog, auditoría OWN-02-01/02, estado e instrucciones.

### Hallazgo de CI y corrección

El primer CI del cambio (commit `962899fb53b35d2b80765283bb7d11b62de972ce`) aprobó typecheck/build de las tres áreas, las pruebas de Área 1 y Área 3 e integración 2→3 15/15; Área 2 falló en dos pruebas. Se aislaron ambas causas:
1. El guard de imports estaba buscando `from "..."` en todo el archivo y tomó una cadena preposicional `"from"` del léxico como un import. Se cambió para analizar solo declaraciones que comienzan con `import`.
2. El test del observador esperaba consumir un punto de código dentro de un grafema cuyo límite aún no se había confirmado. Se corrigió la expectativa para conservar el clúster entero en `unprocessedRange`, sin emitir un span incompleto.
3. Se consolidó la omisión de las capas de superficie/grafema en un solo rango conjunto desde el primer offset pendiente.

### Validación CI después de las correcciones

Workflow Área 2→3:
- Typecheck/build de áreas 2 y 3: **aprobado**.
- Área 2: **1115/1115** pruebas aprobadas.
- Área 3: **689/689** pruebas aprobadas.
- Integración real 2→3: **15/15** aprobadas.
- Sin errores pendientes en ese workflow.

Workflow global 1→2→3 en el corte de esta entrada:
- Typecheck/build de las tres áreas: **aprobado**.
- Área 1: suite aprobada.
- Área 2: suite aprobada.
- Área 1: **886/886** aprobadas.
- Área 2: **1115/1115** aprobadas.
- Área 3: **689/689** aprobadas.
- Integración real global 1→2→3: **21/21** aprobadas.
- Typecheck/build de las tres áreas: aprobados.
- Run: [#46551179618](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46551179618), commit evaluado `23a12e7b296d50d5ca526db9754bfac367062de0`, conclusión `success`.
- Workflow específico [Área 2→3 #46551179658](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46551179658): Área 2 1115/1115, Área 3 689/689 e integración 15/15; conclusión `success`.

### Límites y puertas

El algoritmo de grafemas tiene **cobertura Unicode parcial**, no declara conformidad completa UAX #29, no cubre todas las propiedades/scripts/versiones/variantes y no hace segmentación lingüística de palabras. Los doce grupos y las 30 muestras son fixtures sintéticos, no corpus gold ni evaluación con libros auténticos.

El README y los 30 manifiestos de paquetes propios de Área 1 siguen con `resources: []`; G-DATA-30 continúa **0/30**. G-EXTRACT-30 continúa **0/30 integral validado** porque faltan corpus auténticos propios, revisión por idioma/variante, métricas por familia y cobertura completa DATA-01…DATA-12. La interpretación permanece **BLOQUEADA**.

**Siguiente paso:** ampliar las tablas y reglas propias con procedencia y revisión; construir segmentación propia de palabras/unidades para chino, japonés, tailandés y demás escrituras sin espacios; y obtener corpus originales del proyecto con revisión lingüística competente y métricas por variante. No interpretar hasta ambas puertas 30/30.


## 2026-11-30 — DATA-01: observador propio de estructura de fuente integrado en la superficie

**ID:** `2-SOURCE-STRUCTURE-30-OBS-001`. **Versión del paquete:** 0.12.30. **Extractor:** 0.1.0. **Prioridad:** P0 adquisición.

### Implementación

- `src/source-structure-observations.ts`: extractor propio de líneas y separadores CRLF/LF/CR/U+2028/U+2029, párrafos, líneas vacías, espacios y candidatos por puntuación terminal multiescritura.
- Mantiene `projectId/documentId/revision/language`, spans UTF-16 absolutos, fragmentos literales, ordinales y recuentos.
- Las colas sin signo se mantienen como `unterminated-tail`; los límites por puntuación son candidatos y no se interpretan como oraciones confirmadas.
- Presupuestos de texto/elementos y salida parcial con `unprocessedRange`; no se emiten líneas/candidatos posteriores a un rango no procesado.
- `src/index.ts` exporta `observeNarrativeSourceStructure`.
- `src/source-surface-observations.ts` integra `sourceStructure` con los puntos de código y la segmentación de grafemas. El agregado usa el menor offset UTF-16 completamente procesado entre sus capas.
- `tests/source-structure-observations.test.mjs`: diez grupos de fixtures sintéticos para los 30 códigos, separadores, párrafos, puntuación, comillas, colas sin signo, límites y entradas adversarias.
- `tests/source-surface-observations.test.mjs`: las muestras de superficie ahora comprueban que la capa de estructura también reconstruye exactamente el texto.
- Documentación creada en `docs/SOURCE_STRUCTURE_OBSERVATIONS-0.1.0.md`; sincronizados plan, backlog, prioridad P0, matriz, estado e instrucciones.

### Límites de esta versión

No reconoce abreviaturas, decimales, elipsis ni convenciones de puntuación por variante; puede producir falsos cortes/fusiones. No reconstruye maquetación ni orden visual del libro. No confirma oración sintáctica, cláusula, hablante, cita, evento o significado. Los 30 ejemplos son fixtures sintéticos, no corpus gold ni evidencia de cobertura real.

### Validación

La primera ejecución global detectó una única expectativa incorrecta: el extractor dividía correctamente las líneas por CR aislado, pero la prueba esperaba que un salto de línea solo crease un párrafo. Se ajustó la prueba: un párrafo puede contener varias líneas consecutivas y solo se divide por una línea vacía.

**Reejecución final:** commit evaluado `bb82ed37d0b8ac7457a9c62d5ef0bfd9fad7cfab`, conclusión `success`.
- Typecheck/build de las tres áreas: aprobado.
- CI global #46552184217: Área 1 **892/892**, Área 2 **1115/1115**, Área 3 **699/699**, integración global **21/21**.
- CI Área 2→3 #46552184138: Área 2 **1115/1115**, Área 3 **699/699**, integración **15/15**.
- Los diez grupos del nuevo `source-structure-observations.test.mjs` aparecen en los logs y pasan. No se detectaron errores de prueba.

### Puertas

G-DATA-30 continúa **0/30**: los 30 manifiestos propios de Área 1 siguen sin recursos (`resources: []`). G-EXTRACT-30 continúa **0/30 integral validado**: faltan corpus reales, gold, revisores, métricas por variante y cobertura completa DATA-01…DATA-12. La Fase 2 de interpretación permanece **BLOQUEADA**.

**Siguiente paso:** ampliar DATA-01/02/03 con unidades y palabras propias por escritura; priorizar chino, japonés y tailandés sin separación por espacios, mantener los spans literales y crear corpus propios auténticos revisados por idioma/variante. Solo tras adquirir/validar las señales de los 30 idiomas se podrá abrir interpretación.


## 2026-11-30 — DATA-03: unidades textuales propias con candidatos conservadores

**ID:** \`2-SOURCE-TEXT-UNITS-30-001\`. **Versión del paquete:** 0.12.31. **Extractor:** 0.1.0. **Prioridad:** P0 adquisición.

### Implementación

- \`src/source-text-units.ts\`: nuevo extractor interno de unidades ortográficas con límites por espacios/puntuación, offsets UTF-16 absolutos y conservación literal.
- Estrategia general: grupos ortográficos candidatos en idiomas con espacios; apóstrofos/guiones internos se mantienen dentro del grupo cuando aparecen entre segmentos no separadores.
- Vietnamita (\`vi\`): etiqueta \`syllable-candidate\`; no trata cada sílaba ortográfica como palabra léxica.
- Coreano (\`ko\`): etiqueta unidades delimitadas por espacios como candidatos ortográficos/eojeol; no resuelve morfemas.
- Chino, japonés y tailandés (\`zh/ja/th\`): aplica un trie interno provisional por coincidencia más larga sobre los puntos de código del texto, comprobando que las coincidencias terminen en fronteras de grafema. Los tramos sin coincidencia se conservan como \`unresolved-script-run\`.
- Las coincidencias del léxico semilla se marcan como \`lexicon-word-candidate\`, no como palabra confirmada.
- La salida lleva estrategia, familia de algoritmo, base de cada unidad, estado, contadores, identidad del documento/revisión, límites, advertencias y omisiones.
- \`src/index.ts\` exporta \`observeNarrativeTextUnits\`.
- \`src/source-surface-observations.ts\` incorpora \`textUnits\` junto a las observaciones por punto de código, grafemas y estructura del documento. El estado agregado es parcial si alguna capa no procesa el texto completo.
- \`tests/source-text-units.test.mjs\`: 16 grupos sintéticos con reconstrucción exacta para 30 códigos, segmentación de espacios/puntuación, apóstrofos, palabras semilla zh/ja/th, secuencias desconocidas, vi, ko, RTL/diacríticos, UTF-16 y límites.
- \`tests/source-surface-observations.test.mjs\`: verifica que \`textUnits\` reconstruya literalmente las muestras declaradas de los 30 códigos.
- Ficha: \`docs/SOURCE_TEXT_UNITS-0.1.0.md\`; sincronizados plan, backlog, matriz, auditoría, prioridad P0, estado e instrucciones.

### Corrección de prueba y CI

La primera ejecución de la nueva prueba detectó que \`物語\` estaba incluido en el léxico japonés semilla y, por tanto, el resultado correcto era \`lexicon-word-candidate\`, no \`unresolved-script-run\`. Se ajustó la expectativa: \`山中\` permanece no resuelto y \`物語\` es candidato provisional. No se retiró el término ni se debilitó el algoritmo.

En el commit/versionado \`0.12.31\` (\`c69bbf2b53b1a9ce1da8db0c2c217e8868b9ca96\`), CI global #46553459195 concluyó `success`: Área 1 892/892, Área 2 715/715, Área 3 1122/1122 e integración global 21/21. CI Área 2→3 #46553459203 también concluyó `success`: Área 2 715/715, Área 3 1122/1122 e integración 15/15. Typecheck/build aprobados.

### Límites y puertas

El léxico CJK/Thai es muy pequeño y no cubre variantes ni inflexiones; las coincidencias pueden ser ambiguas. Las unidades con espacios son candidatas ortográficas; en vi son sílabas y en ko unidades espaciales. No hay lematización, POS, morfología ni sintaxis. Los 16 grupos son fixtures, no corpus gold.

G-DATA-30 continúa 0/30; G-EXTRACT-30 permanece 0/30 integral y la interpretación BLOQUEADA. El README de Área 1 declara 30 fichas plantilla con \`resources: []\`; no hay corpus reales autorizados acreditados en esos paquetes. Este bootstrap no sustituye recursos lingüísticos ni evaluación humana.

**Siguiente paso:** incorporar corpus propios auténticos y autorizados por variante, documentar autoría/procedencia, revisar léxicos con especialistas y medir precisión/recobrado y tramos no resueltos por idioma antes de declarar soporte.


## 2026-11-30 — observador combinado de superficie 0.2.0 y paquete 0.12.32

**ID:** \`2-SURFACE-FOUR-LAYERS-001\`. **Código:** \`src/source-surface-observations.ts\`. **Paquete:** 0.12.32.

El contrato del observador combinado sube a 0.2.0 porque ahora incorpora cuatro capas: puntos de código/escritura, grafemas, estructura de fuente y unidades de texto. La parcialidad agregada recoge el menor offset pendiente entre capas y la omisión general ya no atribuye el agotamiento de presupuesto solo a puntos de código. Se añadió \`docs/SOURCE_SURFACE_OBSERVATIONS-0.2.0.md\` y se marcó la ficha 0.1.0 como histórica. El paquete subió de 0.12.31 a 0.12.32.

**Validación previa de los productores DATA-03 (0.12.31):** CI global #46553459195 aprobada (Área 1 892/892, Área 2 715/715, Área 3 1122/1122, integración 21/21); CI 2→3 #46553459203 aprobada (Área 2 715/715, Área 3 1122/1122, integración 15/15).

**Validación final del snapshot 0.12.32:** commit `1ce7d5b43d594f153ec1dfb9d14d6a5953bfc587`. CI global [#46554027955](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46554027955), conclusión `success`: typecheck/build de las tres áreas aprobados; Área 1 **892/892**, Área 2 **715/715**, Área 3 **1123/1123** e integración global **21/21**. CI específica [Área 2→3 #46554028026](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46554028026), conclusión `success`: Área 2 **715/715**, Área 3 **1123/1123** e integración **15/15**. Sin fallos de prueba.

**Puertas:** G-DATA-30 0/30, G-EXTRACT-30 0/30 integral, interpretación BLOQUEADA. El nuevo contrato no convierte fixtures en corpus ni cambia aceptación lingüística.


## 2026-11-30 — CI compartida bloqueada por typecheck de Área 3

Después de que el paquete 0.12.32 de Área 2 superara CI global y 2→3 en el commit `1ce7d5b43d594f153ec1dfb9d14d6a5953bfc587`, la IA propietaria de Área 3 publicó cambios posteriores en `main`. El job independiente de Área 3 #46554326869 sobre `d589fd3c1ac3a56ecf19796dbdbf0c9e2981b5d0` falló en `tsc --noEmit` con seis errores TS18048: `representative` posiblemente undefined en `3/src/multilingual-corpus-readiness.ts`, líneas 273, 274, 276, 278, 279 y 281.

Esta ruta es de propiedad de Área 3 y está fuera del alcance de esta carpeta. No se modificó ni se intentó corregir. Los cambios de Área 2 permanecen validados en el snapshot previo; la nueva integración compartida debe repetirse después de que Área 3 corrija ese tipo y su CI vuelva a pasar.



## 2026-11-30 — DATA-08: adquisición de límites literales de cita 0.1.0

**ID estable:** `2-DATA-08-QUOTE-BOUNDARIES-30-001`. **Prioridad:** P0 adquisición. **Paquete:** 0.12.33.

### Objetivo

Añadir una señal observable de diálogo/discurso que aún faltaba en Área 2: recuperar delimitadores tipográficos y spans de citas visibles sin convertirlos en interpretación narrativa. La tarea permanece dentro de `2/` y cumple PROPIO-01: algoritmo propio, sin dependencias funcionales externas.

### Archivos y cambios

- `src/source-quote-observations.ts`: nuevo productor `observeNarrativeQuoteBoundaries`; catálogo parcial de comillas dobles ASCII/fullwidth, curvas, bajas/altas, simples curvas, guillemets, pares japoneses y doble prime. Se añade una regla de guillemets invertidos solo para código declarado `da`.
- Conservación de span literal completo y contenido, offsets UTF-16, proyecto/documento/revisión, ID de pareja, profundidad, aperturas no cerradas, cierres huérfanos, contadores y omisiones.
- Presupuestos de texto, puntos de código y marcas; ejecución parcial y `unprocessedRange` sin consumir el siguiente delimitador.
- `src/index.ts`: exportación pública.
- `tests/source-quote-observations.test.mjs`: diez grupos sintéticos.
- `docs/SOURCE_QUOTE_BOUNDARIES-0.1.0.md`: contrato, tabla de estilos, algoritmo, límites, pruebas y trabajo pendiente.
- Sincronización de prioridad, matriz, backlog, plan, estado, inventario y esta bitácora. `package.json` se actualiza a 0.12.33.

### Decisiones y límites

1. Los delimitadores solo producen candidatos tipográficos; no se infiere diálogo, pensamiento, título ni cita editorial.
2. No se asignan hablantes, destinatarios, narrador, verbos de habla o turnos.
3. Las comillas simples curvas son ambiguas: la apertura interna similar a apóstrofo se omite mediante una heurística aproximada y el cierre simple huérfano no se cuenta como cierre seguro.
4. Los 30 códigos declarados se admiten como entrada, pero una muestra sintética por código no acredita reglas regionales, variantes BCP 47 ni cobertura lingüística.
5. Se conservan spans sin normalización y los presupuestos generan parcialidad explícita.

### Validación ejecutada

- TypeScript global 5.8.3 en compilación estricta aislada del productor: **aprobada**.
- `node --test tests/source-quote-observations.test.mjs` en la copia aislada: **10/10 aprobadas**.
- Suite completa de Área 2, build global, integración y CI del commit: **no ejecutados todavía** en este hito.
- Corpus propios auténticos, anotaciones gold y métricas por idioma/variante: **no disponibles/no validados**.

### Estado de las puertas y siguiente paso

G-DATA-30 continúa 0/30 según el registro consultado; G-EXTRACT-30 continúa 0/30 integral validado. DATA-08 es un prototipo técnico sin validación real 30/30. La Fase 2 permanece BLOQUEADA. Continuar creando corpus propios autorizados y revisados por cada idioma/variante, anotar citas/estilos/apóstrofos/casos anidados, medir exactitud de spans y extender después turnos/marcadores explícitos sin resolver hablantes.


### Confirmación posterior de CI — commit DATA-08 `868cbd3e54e404388dc28624d173dc9c63ca1e84`

Los workflows posteriores al commit terminaron con conclusión `success`:

- CI global [#46556100989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556100989): typecheck/build de Áreas 1, 2 y 3 aprobados; Área 1 **892/892**, Área 2 **725/725**, Área 3 **1130/1130** e integración global **21/21**.
- Integración Área 2→3 [#46556101063](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556101063): typecheck/build de ambas áreas aprobados; Área 2 **725/725**, Área 3 **1130/1130** e integración **15/15**.

Las diez nuevas pruebas DATA-08 están incluidas en la suite de Área 2, que pasa de 715 a 725. **Esta CI demuestra integridad técnica del snapshot, no validación lingüística 30/30.** G-DATA-30 y G-EXTRACT-30 conservan 0/30; interpretación BLOQUEADA.


## 2026-11-30 — Integración DATA-08 en el observador principal (0.3.0 / paquete 0.12.34)

**ID:** `2-SURFACE-30-OBS-003`. Tras añadir el extractor propio de límites de cita DATA-08, se cerró el paso de integración para que la señal no quedase aislada.

### Cambios

- `src/source-surface-observations.ts`: incorpora `observeNarrativeQuoteBoundaries` y publica `quoteBoundaries` junto a puntos de código, grafemas, estructura y unidades textuales.
- La versión del observador combinado pasa a 0.3.0. Su salida global es `partial` si cualquiera de las cinco capas queda parcial; `unprocessedRange` recoge el offset pendiente mínimo, incluidas las citas.
- Las advertencias de DATA-08 se propagan al resultado combinado.
- `tests/source-surface-observations.test.mjs`: añade dos grupos; comprueban citas anidadas y propagación del presupuesto/parcialidad.
- `docs/SOURCE_SURFACE_OBSERVATIONS-0.3.0.md`: contrato actualizado. La ficha 0.2.0 queda histórica.
- `docs/SOURCE_QUOTE_BOUNDARIES-0.1.0.md`: documenta la exposición independiente y el campo agregado.
- `package.json`: versión 0.12.34.

### Límite

La agregación hace disponible la señal a los consumidores del observador principal; no transforma comillas en diálogo confirmado, no identifica hablantes/turnos y no agrega interpretación. Los 30 códigos siguen siendo códigos declarados; los ejemplos son sintéticos, sin corpus gold ni revisión competente por variante.

### Validación

Typecheck/build, pruebas unitarias de Área 2, integración Área 2→3 y CI global del snapshot 0.12.34: **pendiente**. Se registrarán números de ejecución y conteos exactos después de finalización. G-DATA-30 0/30; G-EXTRACT-30 0/30 integral; interpretación BLOQUEADA.


## 2026-12-01 — DATA-INT-30: auditoría de contrato y límite de ejecución DAG

La inspección de `contracts.ts` confirmó `EngineLanguage = "es" | "pt" | "en" | "und"`. El agregador de superficie declara localmente los 30 idiomas, pero esa ampliación no está presente en el snapshot compartido ni en la lista de módulos/handlers DAG. El observador 0.3.0 está disponible como API propia directa; no se anuncia como etapa DAG ni como ejecución real 30/30.

Se dejó una propuesta versionada para acordar la migración con Áreas 1 y 3, incluyendo idioma base, tag BCP 47 opcional, `und`, registry, handler, artefacto y pruebas: `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md`. No se modificó `CONTRATO_INTEGRACION.md` unilateralmente porque el mismo contrato debe mantenerse idéntico en las tres carpetas.

### CI del paquete 0.12.34 — commit `d5f70936521b78e61b24a5f8e912c1e2355dba2e`

- CI global [#46556755637](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556755637): **success**; typecheck/build de las tres áreas; Área 1 **892/892**, Área 2 **727/727**, Área 3 **1130/1130**, integración global **21/21**.
- Integración Área 2→3 [#46556755625](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556755625): **success**; typecheck/build; Área 2 **727/727**, Área 3 **1130/1130**, integración **15/15**.

Las nuevas dos pruebas del agregador están incluidas en las 727 de Área 2. CI confirma compatibilidad técnica del snapshot, no precisión lingüística ni corpus reales. G-DATA-30 y G-EXTRACT-30 permanecen 0/30; interpretación BLOQUEADA.


## 2026-11-30 — DATA-EVAL-30: medidor propio de adquisición con gold 0.1.0

**ID:** `2-DATA-EVAL-30-001`. **Paquete:** 0.12.35.

### Objetivo

Crear el instrumento propio para medir si los extractores obtienen del texto lo que una anotación humana competente ha adjudicado, por idioma, variante y familia de señal. El evaluador consume test gold y snapshots en memoria; no genera contenido ni descarga/usa programas o corpora de terceros.

### Archivos

- `src/source-acquisition-gold-evaluation.ts`: validador de corpus, snapshots test, anotaciones, matriz de cobertura y evaluador de predicciones del observador de superficie.
- `tests/source-acquisition-gold-evaluation.test.mjs`: diez escenarios automatizados.
- `docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.1.0.md`: contrato, familias/etiquetas, partición, métricas, límites y estado.
- `src/index.ts`: export público.
- `package.json`: versión 0.12.35.
- Actualizados matriz, backlog, plan, estado, inventario, prioridad P0 y ficha del observador.

### Criterios de entrada

Solo corpus creados por el proyecto o encargados con derechos al proyecto, con referencias de creador, cesión y procedencia; tres documentos, dos fuentes, dos géneros, una partición test separada, dos revisores, evidencia y adjudicación. Cada documento test debe tener una fila por familia; cero señales requiere `reviewedEmpty`. Se valida idioma/tag, documento/revisión, longitud UTF-16 y slice exacto del excerpt. El evaluador no autentica personas/contratos y no calcula SHA-256; ese control continúa en el intake/auditor de Área 1.

### Familias y salida

Compara spans/etiquetas de Unicode scalar, script-run, grafema, línea, párrafo, candidatos de oración, saltos, líneas vacías, gaps de espacio, unidades textuales, citas completas, aperturas incompletas y delimitadores. Calcula TP/FP/FN, precisión, recobrado y F1 exactos por idioma × tag BCP47 × familia. No mezcla idiomas en una media global. El informe no contiene el texto. `measured` solo declara que se ejecutó el cálculo; no implica umbral ni aceptación.

### Validación y límites

Diez grupos de pruebas sintéticas cubren la lógica, los 30 códigos base y la separación de variantes. No son corpus reales ni evaluación lingüística de los 30 idiomas. La revisión actual de los 30 manifiestos de Área 1 confirma `resources: []` en cada uno; no se ha ejecutado evaluación con material auténtico.

Typecheck/build, suite de Área 2 y CI cruzada del commit 0.12.35: **pendientes** en esta bitácora. G-DATA-30 0/30, G-EXTRACT-30 0/30 integral. Interpretación BLOQUEADA.


### Enmienda de revisión previa a CI — control de variantes

Antes de publicar se reforzó DATA-EVAL-30: ahora compara el tag BCP 47 declarado en el snapshot test con el tag adjudicado en el manifiesto, y exige los mínimos de documentos/fuentes/géneros por variante. Se añaden dos pruebas negativas (tag discrepante y variante con corpus insuficiente); suite final: 12 grupos sintéticos. Esta corrección impide etiquetar una muestra de `es-MX` con gold `es-ES`.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


## 2026-11-30 — DATA-09: extractor de secuencias numéricas literales y evaluación (0.12.36)

**ID:** 2-DATA-09-NUMERIC-SEQUENCES-30-001.

### Objetivo
Ampliar la adquisición de señales literales del texto fuente con secuencias numéricas candidatas, sin convertirlas a valores ni interpretarlas.

### Implementación
- Se creó src/source-numeric-observations.ts 0.1.0, con ocho rangos decimales explícitos: ASCII, árabe-índico, árabe-índico extendido, devanagari, bengalí, tamil, tailandés y ancho completo.
- El extractor conserva la grafía exacta, offsets UTF-16, cantidad de dígitos/separadores, sistemas de dígitos presentes y mezcla de sistemas. Reconoce separadores solo entre dígitos.
- Valida la forma del snapshot, código declarado, formato, revisión, IDs, getters y presupuesto. Limita el texto a 2.000.000 unidades UTF-16 y el presupuesto de candidatos a 100.000 por defecto / 250.000 máximo.
- Se integró como numericSequences en el observador 0.4.0 y su parcialidad afecta el estado global y el rango no procesado.
- Se añadió la familia numeric-sequence al evaluador gold 0.2.0, con métrica exact-span-and-kind por variante y presupuesto configurable.
- Se añadió export público y se actualizó el paquete a 0.12.36.

### Pruebas incorporadas
Diez escenarios del extractor, dos de integración del observador y dos del evaluador: ocho bloques, separadores, sistemas mixtos, offsets UTF-16 tras emoji, presupuesto parcial/completo, límites, entrada vacía, 30 códigos declarados con ASCII sintético y comparación gold exacta.

**Estado de ejecución:** las pruebas se añadieron, pero no se pudieron ejecutar localmente en esta sesión remota. Typecheck, build, suite y workflows CI del nuevo commit quedan pendientes. No se infiere un resultado favorable antes de la ejecución.

### Documentos
Se añadieron SOURCE_NUMERIC_OBSERVATIONS-0.1.0.md, SOURCE_SURFACE_OBSERVATIONS-0.4.0.md y SOURCE_ACQUISITION_GOLD_EVALUATION-0.2.0.md. Se actualizaron la prioridad P0, matriz de 30 idiomas, especificación/backlog, inventario maestro, plan, estado y esta bitácora.

### Decisiones y límites
- Se eligió devolver candidatos y no valores normalizados para preservar ambigüedad.
- No se añadió soporte a números escritos con palabras, numerales tradicionales CJK ni todos los bloques Unicode Nd.
- No se usan dependencias, paquetes, parsers, modelos, APIs ni servicios externos.
- Las muestras de prueba son sintéticas; no se incorporó corpus literario real ni se usó manuscrito del usuario sin autorización específica.

### Estado de las puertas
G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integral validado. La API acepta los 30 códigos declarados, pero no acredita adquisición por variante ni precisión lingüística. La Fase 2 permanece BLOQUEADA.



### Cierre de validación CI — DATA-09 / paquete 0.12.36

Commit validado: [2a89149714732656038989e309433f241b827146](https://github.com/jmpixelapp-jpg/desarrollo/commit/2a89149714732656038989e309433f241b827146).

- [x] Integración Área 2→3: [workflow #46562843172](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562843172), **success**. Typecheck/build de Áreas 2 y 3, suites de ambas áreas e integración real 2→3 completadas.
- [x] Matriz global 1→2→3: [workflow #46562842963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562842963), **success**. Typecheck/build de las tres áreas, suites de Áreas 1/2/3 e integración cruzada completadas.

Esto acredita la validación técnica del snapshot 0.12.36, no corpus auténtico ni precisión lingüística 30/30. Los tests DATA-09 son sintéticos. G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral validado; la Fase 2 continúa BLOQUEADA.


## 2026-11-30 — DATA-10: recepción y observación verificable por lotes (paquete 0.12.37)

**ID:** `2-DATA-10-SOURCE-ACQUISITION-BATCH-001`.

Se añadió `observeSourceAcquisitionBatch` en `src/source-acquisition-batch.ts`. La entrada exige proyecto, tags objetivo BCP 47 provenientes de Área 1 y documentos con snapshot y referencias de origen, bytes/hash original, derechos, privacidad, originalidad, autoría humana, revisión lingüística, escritura, dirección y partición. Los 30 idiomas deben estar presentes en el alcance objetivo; el API devuelve una fila por cada tag objetivo aunque no haya documentos.

El lote agrupa `nb` y `nn` dentro del idioma base `no`, preservando sus tags. Por variante exige 3 documentos, 3 fuentes, 2 creadores, 2 géneros, development/validation/test y extracción completa para declarar `readyForGoldAnnotation`. Una misma fuente no puede atravesar particiones.

Se añadió `src/sha256-utf8.ts`: SHA-256 propio sobre texto UTF-8, sin `crypto`, `TextEncoder`, paquetes ni servicios en runtime. Área 2 comprueba la longitud y hash del texto canónico recibido. El SHA del archivo original sigue siendo evidencia del intake/auditor de Área 1, porque Área 2 no recibe sus bytes.

Se añadieron 17 pruebas de lote y 5 pruebas del algoritmo SHA-256. Son fixtures sintéticas. Typecheck/build/suite/CI del nuevo commit quedan pendientes hasta que terminen los workflows.

**Auditoría del corte:** 30/30 manifiestos Área 1 leídos; todos con `packageVersion: 0.0.0` y `resources: []`. Los manifiestos declaran 97 variantes en total. El registro operativo de Área 3 indica 0/97 variantes con originales aceptados; 0 creadores y 0 encargos/derechos acreditados. No hay material original autorizado incorporado que Área 2 pueda procesar en esta sesión.

**Límites:** la API es directa, no está registrada como handler DAG y no amplía `EngineLanguage = es|pt|en|und`. Las aprobaciones y referencias humanas son caller-attested, no autenticadas. El informe no incluye texto. No se ha modificado ningún contrato de las otras áreas.

**Puertas:** G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integral validado; interpretación BLOQUEADA.


## Cierre de CI DATA-10 — commit `eaa533d08be38ed61a743b6d5a1d928de185c9f9`

Validación completada el 2026-12-01 UTC sobre el código DATA-10:
- [Área 2→3, workflow #46565471336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471336): **success**; typecheck/build; Área 2 777/777, Área 3 1152/1152, integración 2→3 15/15; fallos 0, omitidas 0.
- [Matriz global 1→2→3, workflow #46565471194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471194): **success**; typecheck/build de las tres áreas; Área 1 923/923, Área 2 777/777, Área 3 1152/1152, integración global 21/21; fallos 0, omitidas 0.

**Interpretación correcta del resultado:** queda validada la compilación y la suite de software del receptor de lotes. No queda validada la obtención de corpus. Los tests de DATA-10 emplean fixtures sintéticas para verificar el programa y no son corpus reales. El CI no cambia ningún contador de recursos.

**Estado real al cierre:** manifiestos Área 1 con `resources: []` en 30/30; originales aceptados 0/97 variantes; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación bloqueada. El avance técnico no debe comunicarse como avance de adquisición.

**Próxima tarea P0:** incorporar material fuente original y autorizado al intake privado de Área 1 y registrar su evidencia real. No crear más extractores ni promover fixtures para hacer subir contadores. Una prueba técnica aprobada no sustituye un recurso de origen.


## DATA-11 — entrada ejecutable local de corpus JSONL (paquete 0.12.38)

Se implementa el puente ejecutable Área 1 → Área 2 para los recursos reales ya recibidos localmente. `npm --prefix 2 run ingest:own-data -- --project-id ID` recorre el registro de 30 paquetes, abre sus manifiestos y procesa recursos staged `literary-corpus`, `dialogue-corpus` y `gold-evaluation` en JSONL. Lee bytes originales, valida rutas/archivos regulares, SHA-256 y byteLength, decodifica UTF-8 de manera estricta y vuelve a calcular digest por documento. Cada documento pasa por las 14 familias propias de observación de superficie.

El informe entrega filas por idioma y tag objetivo, recibos por documento sin texto, familia, hashes, fuentes, titulares, géneros, particiones, contadores, recursos pendientes/aprobados/bloqueados y omisiones. Los 97 tags se obtienen de los manifiestos en tiempo de ejecución; no se hardcodean como lista fija. Recursos `pending` pueden ser observados para depuración pero no suman cobertura aprobada. No se modifica Área 1, no se suben corpus ni contratos, no se descargan textos y no se generan ejemplos.

**Comando:** `npm --prefix 2 run ingest:own-data -- --project-id motor-literario --output /tmp/motor-literario-ingestion-report.json`. El reporte debe guardarse fuera del repositorio porque puede incluir IDs y referencias privadas, aunque excluye el texto del manuscrito.

**Estado al registrar:** implementación y pruebas añadidas; typecheck/build/CI del paquete 0.12.38 pendientes de ejecución. El repositorio sigue sin paquetes locales staged con recursos. El comando es la entrada efectiva; hasta que haya archivos originales locales autorizados su salida seguirá indicando 0 documentos. G-DATA-30 y G-EXTRACT-30 no cambian.


## PROPIO-02 — Enmienda obligatoria: contenido 100 % original, sin terceros (2026-11-30)

**Decisión del propietario:** no incorporar contenido de terceros bajo ninguna finalidad, incluidos corpus, textos, datos abiertos, dominio público, obras licenciadas, scraping, traducciones ajenas, fixtures, validación, test o evaluación. Solo se admiten textos escritos originalmente dentro del proyecto y con titularidad del proyecto. DATA-10 acepta únicamente `project-created`; DATA-11 únicamente `project-authored`; JSONL solo `rightsBasis: author-owned`. El texto generado por IA debe marcarse como tal y no puede suplantar autoría humana ni corpus empírico. Área 1 aún permite históricamente `project-commissioned` en su CLI; se registra como pendiente de alineación en su área propietaria. Ver `docs/PROPIO_02_CONTENIDO_100_ORIGINAL.md`.

**Código actualizado en esta área:** DATA-10 y DATA-11 rechazan `project-commissioned` y licencias/permisos directos de terceros; se añadieron pruebas negativas específicas. La secuencia no cambia: adquisición propia en 30 idiomas primero, interpretación después.

## 2026-11-30 — DATA-11: corrección de regresión de procedencia en el escaneo local

El CI del commit `84ce4cb63aac28a087acffa413bc997cb1b83de7` detectó que el test de recorrido local de DATA-11 esperaba tres documentos extraídos, pero su fixture JSONL seguía declarando `rightsBasis: direct-permission`. Esa entrada contradice PROPIO-02 y el parser la rechazaba correctamente; el defecto estaba en el fixture positivo, no en la política del producto.

Se corrigió el fixture sintético para usar exclusivamente `rightsBasis: author-owned`, conservando su etiqueta de prueba sintética y sin presentarlo como corpus empírico. Se añadió una regresión separada que vuelve a introducir `direct-permission` y exige que el escaneo lo marque `blocked`, con cero documentos y cero recursos aprobados. No se debilitó el validador ni se admitieron permisos/licencias de terceros.

**Validación:** typecheck/build pasaron en la CI anterior; en esa ejecución Área 2 quedó en 795/796 por este fixture. La nueva suite y los workflows del commit de corrección quedan pendientes al publicar. Los fallos concurrentes observados en Área 1 (hash de un XML suplementario) y Área 3 (`zh-Hans`) están fuera de `2/` y no se modifican aquí.

**Efecto sobre datos reales:** ninguno. El texto del fixture solo prueba el código. No se recibió ningún documento real nuevo; G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30 integral y la interpretación permanece bloqueada. Siguiente paso P0: procesar originales creados dentro del proyecto cuando estén disponibles localmente, no generar fixtures para simular adquisición.

## Cierre CI — corrección de procedencia DATA-11 / commit ce3b8d8

Se verificó la CI asociada al commit `ce3b8d8b4e80ed5df3c80b2ef8294cc8f6893669`:

- [Área 2→3, workflow #46570395956](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46570395956): typecheck/build **aprobados**; Área 2 **797/797**, Área 3 **1156/1157** (un fallo ajeno en `3/tests/original-seed-corpus-30.test.mjs`, tag `zh-Hans`); integración real 2→3 **15/15 aprobada**.
- [Matriz global 1→2→3, workflow #46570396002](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46570396002): typecheck/build **aprobados**; Área 1 **932/934** (dos fallos de verificación de referencias CLDR/UCD: `attributeValueValidity.xml` carece de identidad/aviso de procedencia/licencia y el verificador UCD detecta hashes SHA-256 distintos, entre otros, para `Scripts.txt`, `ScriptExtensions.txt` y `UnicodeData.txt`); Área 2 **797/797**; Área 3 **1156/1157** por `zh-Hans`; integración global **21/21 aprobada**.

**Resultado de Área 2:** fixture positiva y regresión negativa validadas en ambas matrices. No hay fallos de typecheck/build, suite de Área 2 ni integración 2→3. El workflow global permanece fallido debido a las suites de Áreas 1 y 3; no debe describirse como CI global verde.

**Límite de originalidad:** los commits de otras sesiones incorporaron archivos de referencia CLDR/UCD en `1/`. Área 2 no los consume ni los incorpora. Bajo la instrucción del propietario de no incorporar contenido de terceros, esa incorporación requiere revisión por el área propietaria antes de considerarse compatible con la política global. Esta sesión no modificó `1/` ni `3/`.

**Datos:** los fixtures de las pruebas son material sintético interno y solo validan software. No se recibió corpus real en esta corrección; G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30 integral y la Fase 2 permanece bloqueada.


## 2026-11-30 — DATA-11 0.2.0: salida CLI fail-closed

Se corrigió la semántica de salida de `npm --prefix 2 run ingest:own-data`. Antes devolvía 0 tanto para `empty` como para `partial`, aunque el informe mostrara cero corpus o cobertura incompleta. Ahora `ingestionExitCode` asigna: `observed=0`, `blocked=2`, `empty=3`, `partial=4`, estado desconocido=5. El informe sigue escribiéndose antes de devolver un código no cero e incluye `cliExitCode`; el resumen de stdout incluye `exitCode`.

Se añadieron pruebas de la tabla de códigos y dos recorridos de CLI con directorios temporales: recepción vacía (30 idiomas/97 variantes, cero documentos, código 3) y recepción parcial (una variante sintética de prueba, código 4). Ninguna fixture se incorpora como corpus empírico.

La versión del paquete pasa de 0.12.38 a 0.12.39. El alcance sigue limitado a `2/`; el comando es solo lector y no modifica Área 1.

**Estado de datos verificado en `main`:** se inspeccionaron individualmente los 30 manifiestos actuales. Todos conservan `packageVersion: 0.0.0` y `resources: []`. Suman 97 tags objetivo; hay 0 recursos corpus declarados y 0 documentos recibibles en el repositorio. No se cambia el estado de ninguna variante.

**Puertas:** G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; Fase 2 BLOQUEADA. La prueba de código no equivale a recepción real. Typecheck/build/suite/CI del nuevo commit deben comprobarse después de publicar.


## DATA-11 0.2.0 — corrección de inicialización de código de salida

La primera ejecución CI del commit `dff0e1269afbddcceef08d48415d782c2d8c5cbb` encontró que `main()` usaba `exitCode` en la escritura/respuesta sin inicializarlo. Se corrigió calculándolo mediante `ingestionExitCode(report.status)` antes de serializar el informe. El JSON guardado ahora incluye `cliExitCode`, el resumen stdout incluye `exitCode` y el proceso devuelve esa misma variable. Las pruebas de recorrido CLI vacío/parcial ya cubren la ruta afectada.

Esta corrección no cambia la tabla de estados ni los datos. La CI del nuevo commit debe confirmar typecheck/build y la suite completa de Área 2 antes de declarar cierre.


## DATA-11 0.2.0 — precisión del alcance de variantes en fixtures

La primera CI del recorrido CLI informó correctamente `expectedVariantCount=39` para el árbol temporal usado por `area1-local-corpus-scan.test.mjs`. Ese fixture contiene 30 manifiestos de prueba, pero solo 39 tags explícitos; no reproduce los 97 tags del inventario remoto actual. Las expectativas de CLI se cambiaron a una constante derivada de los tags que contiene el propio fixture, y el nombre del test dejó de atribuirle 97 variantes.

La auditoría del repositorio sigue separada: los 30 manifiestos remotos suman 97 tags y declaran cero recursos. La cifra 39 solo describe la fixture sintética parcial del test. Ninguna de ambas cifras representa corpus recibido o cobertura lingüística validada. No cambian G-DATA-30 ni G-EXTRACT-30.


## Corrección de auditoría — semilla léxica LNG-011B.5 / DATA-12 (2026-11-30)

La auditoría original describía el estado anterior a la publicación de la semilla; queda sustituida como descripción del HEAD actual. Área 1 incorporó después 30 recursos `lexicon`, uno por idioma base. Área 2 comprobó remotamente 30 archivos JSONL con 16 filas cada uno: **480 borradores léxicos**. Todas las filas declaran `project-original-ai-assisted-draft` y `pending-native-speaker-review`; los 30 manifiestos conservan revisión `pending`.

Cobertura actual: 30/30 idiomas base, 30/97 variantes y 30/1.358 pares familia × variante; solo 1/14 familias. No es corpus de escritura humana ni gold. G-DATA-30 y G-EXTRACT-30 siguen bloqueadas; interpretación BLOQUEADA.

DATA-12 en Área 2 realiza validación estructural de estos archivos y mantiene los datos separados del corpus. La validación no sustituye la revisión lingüística humana ni certifica los lemas.


## DATA-12.1 — endurecimiento de procedencia y salida CLI

Se añadieron comprobaciones de referencias `owner-instruction:`, `assistant-authored:` y `project-original:`, fecha declarada y decodificación UTF-8 estricta byte a byte. El resumen CLI muestra recursos/entradas léxicas por separado de documentos de corpus. La CI del commit 499ce7f confirmó build/typecheck, Área 2 807/807 e integración real 2→3; la suite de Área 3 falló en su propio caso `zh-Hans`, fuera de este ámbito.


DATA-12.1 corrección de compatibilidad TypeScript: `TextDecoder` queda en la capa Node.js de la CLI; el módulo de dominio no depende de tipos DOM. SHA-256 y longitud UTF-8 siguen vinculados a los bytes originales.


## DATA-12.2 — ampliación de recursos léxicos core/expanded

La lectura de los 30 manifiestos en `main` encontró dos recursos `lexicon` por idioma base: core 0.1.0 y expanded 0.2.0. La expansión usa `assistant-generated-original-draft`, distinta de la core `project-original-ai-assisted-draft`. Se amplió el parser para aceptar ambas, rechazando mezclas dentro del mismo recurso. La prueba viva ahora audita dinámicamente los 30 paquetes y todos los JSONL referenciados: bytes, digest, esquema, tags, autoría, procedencia, revisión pending y ausencia de texto en el informe.

Los recursos siguen en revisión pendiente. El conteo final de entradas se calcula leyendo los archivos reales, no usando una cifra fija. No son corpus humano ni gold; la interpretación continúa bloqueada.


## DATA-12.3 — aceptación controlada de `semanticScopeEs`

La CI del commit 841578840f mostró que la expansión añadía `semanticScopeEs` en algunas filas de los JSONL. El parser lo rechazaba por la regla de claves exactas, por lo que solo se sumaban las 16 filas core. Se incorporó como único campo opcional conocido, con validación de contenido si aparece; cualquier otro campo adicional sigue bloqueado. La prueba en vivo valida la expansión completa.


## DATA-12.4 — inventario exacto y CI verde de Área 2 (2026-12-01)

Se verificaron los 60 archivos JSONL referenciados en los 30 manifiestos actuales:

| Serie | Archivos | Entradas por archivo | Total |
|---|---:|---:|---:|
| core 0.1.0 | 30 | 16 | 480 |
| expanded 0.2.0 | 30 | 32 | 960 |
| **Total léxico** | **60** | **48 por idioma base** | **1.440** |

Los 60 recursos y las 1.440 entradas siguen pendientes de revisión nativa; todas las filas están marcadas como borrador AI-assisted. Solo hay recepción léxica para la variante base de cada uno de los 30 idiomas; las 67 variantes restantes no reciben cobertura por inferencia. El corpus literario/dialogal y los documentos de autor todavía suman cero en esta adquisición. Solo 1 de las 14 familias de datos está presente. G-DATA-30 y G-EXTRACT-30 siguen cerradas; la interpretación sigue bloqueada.

La prueba en vivo contrasta todos los manifiestos y JSONL, verifica SHA-256 y byteLength por archivo, comprueba autoría/procedencia/estado y no permite que el informe filtre lemas, glosas, definiciones o alcances semánticos.

**CI commit 9f3ace9c:** typecheck/build de Área 2 y suite de Área 2 correctos (**811/811**); prueba real de integración Área 2→3 correcta. El workflow combinado continúa rojo por pruebas ajenas a `2/`: Área 1 reporta SHA-256 discrepantes en los recursos de referencia CLDR/UCD y un conteo de descriptors UCD desactualizado; Área 3 falla el caso de expansión regional `zh-Hans`. No se modificaron esas carpetas ni se atribuyeron esos fallos al intake de Área 2.


## DATA-12.5 — cierre de CI del baseline 0.12.43 (2026-12-01)

Commit verificado: `1db53815eb8130d98f4d25c3d0adb7a7c06e745e`.

- Área 2: typecheck/build correcto.
- Suite Área 2: **811/811 aprobadas, 0 fallidas**. La prueba en vivo valida 30 paquetes, 60 JSONL, 1.440 registros, los digests y el aislamiento del contenido.
- Integración real Área 2→3: aprobada.
- Workflow general: fallido por tests externos al alcance `2/`. Área 1: prueba CLDR de integridad con varios SHA-256 discrepantes y prueba UCD con inventario esperado 28 frente a 29 y un SHA-256 distinto. Área 3: prueba regional `zh-Hans` falla al exigir un texto/variante presente.
- Ningún archivo fuera de `2/` fue modificado por esta entrega. No se corrigieron ni ocultaron fallos de otras áreas.

**Estado de producto:** 1.440 borradores léxicos AI-assisted recibidos y estructuralmente verificados; 0 aprobados por hablantes nativos; 0 documentos de corpus literario/dialogal recibidos por este intake; 30/97 variantes y 1/14 familias. La adquisición total y la interpretación siguen bloqueadas.


## DATA-13 — implementación, CI y límites del intake orthography-unicode (2026-12-01)

Se añadió el módulo propio source-orthography-unicode-jsonl-ingestion.ts y se conectó al escáner local ingest:own-data. La nueva familia se mantiene separada de lexicon y de los corpus literarios/dialogales. El validador comprueba los 30 archivos declarados por los manifiestos, su longitud y SHA-256, procedencia del proyecto, privacidad, idioma/variante base, escrituras y dirección, seis tipos de muestra, IDs únicos y revisión pending. Además recalcula cada punto de código desde la muestra literal y exige igualdad ordenada con codePoints/codePointCount, sin normalizar ni reescribir el texto. El informe conserva conteos y metadatos, nunca text, noteEs, sampleId ni arrays U+.

Auditoría de datos:
- Core lexicon: 30 recursos × 16 filas = 480.
- Expanded lexicon: 30 recursos × 32 filas = 960.
- Orthography-unicode: 30 recursos × 6 muestras = 180.
- Total: 90 recursos entre dos familias; todos marcados AI-assisted y revisión pending.
- Cobertura de las dos familias: 30 tags base de 97; no se infiere cobertura regional.
- Corpus literario/dialogal/gold recibido en este intake: 0 documentos.

La recepción estructural no es revisión lingüística humana, no prueba representatividad ortográfica, no crea corpus humano y no abre gold. G-DATA-30 y G-EXTRACT-30 integrales permanecen 0/30; interpretación BLOQUEADA.

CI commit f3d440f:
- typecheck/build Área 2: success.
- suite Área 2: 818 tests, 818 pass, 0 fail, 0 skipped.
- prueba viva de intake multifamilia: pass.
- integración real Área 2→3: pass.
- workflow 2→3: failure por suite de Área 3 en zh-Hans.
- workflow cruzado: además falla la suite de Área 1 por discrepancias de hashes CLDR/UCD y conteo UCD; Área 2 queda verde.

Rutas modificadas por DATA-13: únicamente rutas bajo 2/. No se alteró Área 1 ni Área 3.


## DATA-13.1 — auditoría de coherencia de muestra multi-escritura

Se amplía DATA-13 para no limitarse a comprobar la presencia de una etiqueta. El intake analiza la muestra etiquetada `mixed-script-sample` con un clasificador determinista propio y rangos internos acotados para 13 escrituras. Exige como señal mínima reconocible dos escrituras de letras distintas; números, puntuación, marcas y espacios no cuentan como segunda escritura. Si no detecta dos escrituras, registra una advertencia de calidad, conserva el recurso en `pending-review` y no cambia `gateEffect: none`.

La auditoría viva de los 30 recursos ortográficos encuentra 16 advertencias en el snapshot actual: `cs, da, de, en, es, fr, id, it, nl, no, pl, pt, ro, sv, tr, vi`. El reporte solo incluye scripts reconocidos, recuento y código de advertencia; no expone texto, notas, sampleId ni puntos de código. Los otros 14 recursos muestran al menos dos escrituras reconocibles en su muestra mixta. El clasificador es parcial y no equivale a cobertura Unicode completa.

**Pruebas añadidas:** advertencia por una sola escritura, detección de escritura árabe/japonesa/coreana, rechazo de prefijo sampleId cruzado y verificación viva de las 16 advertencias del conjunto actual. Pendiente comprobar resultados en CI del commit 0.12.47.


## Cierre CI DATA-13.1 — paquete 0.12.47 (2026-12-01)

Commit de código: [dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5](https://github.com/jmpixelapp-jpg/desarrollo/commit/dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5).

- Workflow Área 2→3 [#46577247197](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247197): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 2→3 **15/15**. El workflow completo queda fallido por 2 pruebas de la suite de Área 3.
- Workflow cruzado [#46577247148](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247148): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 1→2→3 **21/21**. El workflow completo queda fallido por 4 pruebas de Área 1 y 2 de Área 3.
- Resultado atribuible a Área 2: verde en compilación, pruebas e integración; los errores del workflow se encuentran en las suites de otras áreas. No se modificó ninguna ruta fuera de `2/`.
- La auditoría viva confirma 16 advertencias de señal mixta en el snapshot actual, y los tests verifican que las salidas no exponen texto, IDs ni arrays U+.
- Sin cambio de cobertura ni puertas: 30/97 tags en las dos familias estructurales; 2/14 familias; corpus humano literario/dialogal recibido por este intake = 0; G-DATA-30 = 0/30 y G-EXTRACT-30 integral = 0/30. Borradores asistidos por IA siguen pending; interpretación BLOQUEADA.

**Cierre técnico:** DATA-13.1 queda validado en Área 2. Esto certifica comportamiento del intake y tests, no calidad lingüística ni adquisición empírica real.


## Corrección de compilación de vista Unicode — paquete 0.12.49 (2026-12-01)

El commit concurrente `8814d504e7eb1d4327096b335adeabcf25c1debf` añadió la vista reversible de consulta Unicode, pero la tabla `DECOMPOSITIONS` quedó con el par de corchetes incompleto en la entrada U+212B. TypeScript informó `TS1005: ',' expected` en la línea 42 y los dos workflows omitieron las suites al fallar el paso de compilación.

Se añade el delimitador de cierre faltante y se incrementa el paquete a 0.12.49. No se cambia ningún mapeo, regla de descomposición, normalización, comportamiento ni recurso lingüístico. La CI del commit correctivo queda pendiente de comprobación antes de cerrar la incidencia.


## Ajuste final de prueba estática de vista Unicode — paquete 0.12.50 (2026-12-01)

La CI posterior al cierre de U+212B/U+00E5 completó typecheck/build, pero la suite de Área 2 detectó una prueba estática demasiado amplia: la cadena `Intl.Segmenter` aparecía en un comentario de alcance, no en una llamada del código. La prueba ahora elimina comentarios antes de comprobar que el módulo no delega segmentación ni normalización a `Intl.Segmenter`, `.normalize(`, `.toLowerCase(` o `.toLocaleLowerCase(`.

La prueba de sustitutos aislados ya fue corregida concurrentemente para comprobar que U+D800 se conserva mientras la letra válida adyacente queda sometida al case-fold normal. Esta entrega conserva esos cambios, no modifica el algoritmo ni los recursos lingüísticos y mantiene el paquete en 0.12.50. La CI de este ajuste queda pendiente.


## DATA-14 — contrato de entrada documental de 30 idiomas (2026-12-01)

Commit de código: `046e915f266332b2ad6df224b64b892973759c42`.

La validación de `DocumentSnapshot` antes solo aceptaba `es/pt/en/und`, contradiciendo el catálogo de 30 idiomas ya usado por el observador de superficie. Se implementa `DOCUMENT_LANGUAGE_CODES` como catálogo único de 30 idiomas, `DOCUMENT_LANGUAGES` (+ `und`) y `DocumentLanguageCode`. El snapshot y su validador ahora aceptan los 30 códigos; el observador de superficie deriva de ese mismo catálogo. El tipo `EngineLanguage` queda explícitamente como subconjunto legacy de operaciones, no como lista de idiomas del intake.

Se añaden pruebas para los 30 códigos, `und`, rechazo de `xx` y coincidencia turca de mención con offsets UTF-16. Esto valida admisión del documento, no cobertura de extractores. No se recibe ni se cuenta corpus humano nuevo y no se promueve ninguna muestra AI-assisted. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.

Siguiente bloqueo P0: el lote `source-acquisition-batch` aún declara `caller-attested-not-authenticated`; los hashes verifican integridad, pero las referencias de autor/revisor no autentican identidades. Preparar atestaciones verificables de primera parte con claves bajo control del proyecto y secretos fuera de Git.

**Pruebas añadidas:** aceptación de 30 códigos, aceptación de `und`, rechazo de códigos desconocidos y coincidencia turca con rangos UTF-16. CI pendiente.


## Corrección DATA-14.1 — separar el contrato de adquisición del motor legacy (2026-12-01)

La primera implementación DATA-14 amplió `DocumentSnapshot.language` a los 30 códigos. La CI mostró que ese tipo es compartido por extractores de interpretación legacy limitados a es/pt/en/und, lo que produjo errores de compilación al exigir tablas para 30 idiomas. Esa ampliación se corrige en paquete 0.12.54:

- `DocumentSnapshot.language` y `validateDocumentSnapshot` vuelven a permanecer en el contrato legacy `es/pt/en/und`.
- Se introduce `SourceDocumentSnapshot` como tipo separado y explícito para los 30 códigos base.
- `NarrativeSourceSnapshot` y el observador de superficie usan ese tipo específico; su validador de límite de adquisición ya comprueba los 30 códigos declarados.
- La suite viva `source-surface-observations.test.mjs` contiene una muestra por cada uno de los 30 códigos y valida observación de superficie, escritura declarada, preservación literal y capas estructurales.
- Se retira el caso turco de la prueba de `entity-mentions`: ese extractor sigue usando el snapshot legacy y todavía no declara compatibilidad con todos los idiomas. La prueba de case-fold turco permanece en la unidad Unicode propia, separada de la capacidad de interpretación del motor.

Esta corrección habilita **la observación de superficie de fuentes declaradas en los 30 idiomas**, no los extractores semánticos completos. No acredita adquisición de corpus humano, morfología, sintaxis ni interpretación multilingüe. Las puertas G-DATA-30 y G-EXTRACT-30 siguen cerradas.


## DATA-14.1 — resultado CI del contrato separado (commit f0b0395, 2026-12-01)

- Typecheck/build de Áreas 1, 2 y 3: correcto en workflow cruzado.
- Suite de Área 2: **835/835**, 0 fallidas, 0 omitidas.
- Integración real Área 2→3: **15/15**, 0 fallidas.
- Integración cruzada 1→2→3: **21/21**, 0 fallidas.
- Suite Área 3 en los workflows: **1185/1190**, 5 fallidas por validaciones de su catálogo de regiones/variantes (tests 595, 600, 601, 602 y 617).
- Suite Área 1 en flujo cruzado: **934/937**, 3 fallidas en verificación local XML/UCD/hash/licencia (tests 320, 907 y 909).

Los workflows completos siguen en rojo por los fallos de las suites propietarias de Área 1 y Área 3; la compilación, suite e integración de Área 2 quedan verdes. No se modificó ningún archivo fuera de `2/` en DATA-14.1.

**Lectura de cobertura:** el test vivo de la capa de observación de superficie cubre los 30 códigos base, pero esa señal no equivale a corpus humano ni a extracción semántica completa. G-DATA-30 sigue 0/30 y G-EXTRACT-30 sigue 0/30; interpretación BLOQUEADA.


## DATA-14.2 — recibos de corpus distinguen aprobación declarada de revisión autenticada

El importador de corpus JSONL conserva la declaración `resource.review.status`, pero ahora añade `reviewAssurance: caller-attested-not-authenticated` a todos sus recibos. Incluso cuando el manifiesto declara `approved`, el importador advierte explícitamente que no autentica las referencias ni firmas de autor/revisores. `gateEffect` permanece `none`.

Se añade una prueba que entrega un manifiesto con revisión declarada aprobada y verifica que la salida conserve el estado declarado, informe que no está autenticado y no filtre el contenido de los documentos. Esto evita elevar una declaración de manifiesto a evidencia criptográficamente validada. La función Ed25519 existente de `source-acquisition-batch` sigue siendo una API distinta; conectarla al formato de corpus JSONL es una tarea posterior, no se declara realizada.

Paquete 0.12.55. Pendiente CI.


## DATA-14.3 — ingesta firmada del corpus JSONL y CLI de 30 paquetes (2026-12-01)

Paquete actualizado a 0.12.56. La capa Ed25519 de primera parte ya está conectada al recurso JSONL y al recorrido local de los 30 manifiestos. El importador firmado recalcula SHA-256 y longitud de los bytes originales, vincula los metadatos del recurso al payload firmado y exige firma del creador y de todos los revisores declarados. Las claves privadas permanecen fuera de Git; el trust store solo contiene claves públicas y debe administrarse por separado.

La CLI ingest:own-data incorpora --trust-store y --attestations-dir como pareja obligatoria. Sin ambos parámetros, una revisión approved del manifiesto sigue como caller-attested-not-authenticated y no suma a approvedCorpusResourceCount. Con ambos, cada recurso aprobado necesita su sobre de firmas; si falta o no verifica, se bloquea sin fallback. El informe separa declaredApprovedCorpusResourceCount, approvedCorpusResourceCount y pendingCorpusResourceCount, y pasa a partial si quedan recursos sin autenticación.

Validación de código en CI (commit de código anterior a la actualización de versión): typecheck/build de Áreas 2 y 3 correctos; suite de Área 2 853/853; integración real Área 2→3 15/15. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46581905187. La suite de Área 3 en ese workflow mantuvo cinco fallos de catálogo regional (tests 595, 600, 601, 602 y 617); no se modificó Área 3. Los workflows disparados por la versión 0.12.56 deben confirmarse por separado.

Cobertura no alterada: G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; documentos literarios/dialogales humanos recibidos = 0; interpretación de fase 2 = BLOQUEADA. Los fixtures con texto sintético y claves efímeras verifican el software, no se consideran corpus ni anotación gold.

Siguiente paso: cargar el trust store público que administre el proyecto, obtener sobres reales firmados por los creadores y revisores competentes, recibir recursos originales de forma privada y ejecutar la CLI por idioma/variante. No se debe abrir la fase de interpretación hasta cerrar las puertas de adquisición reales.


## DATA-14.4 — verificación antes de extraer el corpus (2026-12-01)

La siguiente mejora separa la validación del sobre de entrada de la extracción documental. La ruta firmada primero valida manifiesto, idioma, bytes, longitud, SHA-256, equivalencia UTF-8, variantes y titularidad sin parsear líneas; después verifica al creador y a todos los revisores esperados contra el trust store; solo entonces ejecuta la extracción completa. La vía sin firmas continúa marcada como `caller-attested-not-authenticated`.

La prueba usa una firma de revisor ausente junto con un límite de extracción inválido: debe fallar por la atestación antes de llegar al límite. Se prevé paquete 0.12.56; la CI de esta iteración debe confirmarse. El cambio no añade corpus, no abre `gateEffect` y no promueve pruebas sintéticas a datos reales. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


### Auditoría del registro de idiomas y variantes

La inspección de los manifiestos reales de Área 1 confirma 30/30 paquetes y 97 variantes declaradas. También confirma cero recursos literary-corpus, dialogue-corpus o gold-evaluation en los 30 manifiestos. Esta es la razón material por la que la adquisición de corpus permanece en 0: no se puede extraer texto que aún no se ha recibido ni contar borradores léxicos/ortográficos como corpus narrativo.


## Validación CI de DATA-14.3/14.4 — paquete 0.12.56

En el commit de código 3c960d2, typecheck/build de Áreas 2 y 3: correcto; Área 2: 855/855; integración Área 2→3: 15/15; integración cruzada 1→2→3: 21/21. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582335679.

El flujo completo reportó tres fallos en pruebas de referencia de Área 1 (320, 941, 943) y cinco fallos de variantes regionales de Área 3 (595, 600, 601, 602, 617). Ninguno corresponde a Área 2; la integración cruzada pasó. Registro real: 30 paquetes, 97 variantes y cero recursos de corpus literario/dialogal/gold. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.


## DATA-15 — cierre técnico de auditoría de borradores léxicos (2026-12-01)

Se incorporó source-lexicon-draft-registry.ts y se conectó el índice externo lexicon-v0.3.0 al escáner local. El registro real incluye reasonForSeparation, que se validó junto con la política de hashes, autoría, revisión y no integración. Cada uno de los 30 archivos se comprueba con Git blob SHA-1 y SHA-256; el JSONL se decodifica con un decodificador UTF-8 estricto propio, sin dependencias externas. DATA-12 expone conceptIds validados (solo identificadores) para comparar con el inventario activo. La comparación solo se marca completa si cada idioma aporta 48 conceptos activos.

El test de Área 2 cubre 30 idiomas/960 filas, archivos alterados, UTF-8 inválido, solapamiento, rutas, idiomas duplicados, campos extra y ausencia de integración. La CLI informa el resultado en un bloque aparte. 960 borradores no cambian las cifras activas ni cuentan como datos humanos.

Validación CI del commit 152ffb0: build/typecheck correcto; Área 2 864/864; integración 2→3 15/15; integración 1→2→3 21/21. Ejecuciones: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586134664 y https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586134644. El workflow global conserva fallos externos a Área 2: tests de referencias en Área 1 320/961/963 y expectativa textual en Área 3 601. La actualización de versión a 0.12.57 y sus workflows deben verificarse de forma independiente.

La puerta P0 no cambia: 60 léxicos activos/1.440 filas y 30 orthography-unicode/180 muestras siguen AI-assisted/pending; los 960 v0.3.0 siguen no registrados/pending; no hay corpus literario/dialogal humano recibido; G-DATA-30 y G-EXTRACT-30 = 0/30; interpretación bloqueada.


## DATA-15.1 — comprobación real de referencias a manifiestos (2026-12-01)

Se reforzó el criterio de verificación: el auditor ya no se basa solo en packageManifestReference=false declarado por el índice. El CLI pasa las rutas reales de manifest.resources de los 30 paquetes; el parser comprueba que cada lista sea válida y canónica y contrasta la ruta relativa de cada JSONL v0.3.0 contra la lista efectiva del manifiesto correspondiente. Rechaza referencias activas y rutas con segmentos vacíos, . o .., barras invertidas, esquemas/drive o rutas absolutas.

El resultado incluye manifestReferenceCheckStatus, manifestReferenceCheckedLanguageCount y activeManifestDraftReferenceCount. Solo se emite verified-unregistered-draft si hay 30/30 comparaciones activas de conceptId y 30/30 comprobaciones de rutas de manifiesto. Un inventario incompleto pasa a partial-unregistered-draft; el escaneo global queda partial. Se añadieron pruebas para referencia real, ruta no canónica y manifiesto ausente.


## DATA-15.1 — cierre CI y auditoría viva del paquete 0.12.58 (2026-12-01)

Código verificado en el commit f4fa8e2d (paquete 0.12.58): typecheck/build de Áreas 2 y 3 correcto; suite de Área 2 **867/867**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991103. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991090. Aunque el workflow global concluyó failure por suites externas, los pasos de Área 2 y las pruebas de integración cruzada finalizaron en verde.

La auditoría viva del registro v0.3.0 verificó los 30 archivos/960 filas, 48 conceptId activos por idioma, 30/30 comparaciones sin solapamiento y las rutas reales de manifest.resources de 30/30 paquetes; referencias activas a los JSONL de borrador: **0**. Un manifiesto incompleto o una ruta no canónica deja el resultado partial/blocked; no puede elevarse a verified-unregistered-draft.

Fallos externos del workflow cruzado: Área 1, tests 320, 961 y 963 (comprobaciones de archivos de referencia); Área 3, test 601 (expectativa textual del catálogo de idiomas). No se modificaron archivos fuera de 2/ para esta entrega.

**Cobertura de producto sin cambios:** los 960 borradores siguen assistant-generated-original-draft y pending-native-speaker-review, fuera de manifest.resources. Los recursos activos anteriores (1.440 filas léxicas y 180 muestras ortográficas) también siguen pendientes de revisión nativa. Corpus literario/dialogal humano recibido: 0. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## OWN-02-02 — migración Unicode reversible de consumidores (paquete 0.12.62, 2026-12-01)

Se añadieron migraciones de la vista Unicode propia en pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts. Sumados a entity-mentions.ts y reviewed-descriptive-references.ts, hay **10 consumidores** que usan project-unicode-view.ts para claves/validación. En implicit-subject-candidates.ts los patrones se ejecutan sobre una vista reversible por oración y cada coincidencia se remapea al texto fuente mediante originalStarts/originalEnds; se mantienen offsets UTF-16 y evidencia literal. En verbal-ellipsis-candidates.ts se migraron las claves de preposición; la búsqueda de superficie sigue usando regex Unicode.

**Validación CI del paquete 0.12.62 (commit de versión 70c3dbc):** typecheck/build correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443849. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443838. Los workflows globales concluyeron failure por pruebas externas a Área 2: Área 1 tests 320/961/963 (referencias XML/UCD) y Área 3 test 601 (contrato/catálogo regional). Los pasos de Área 2 y las integraciones concluyeron en verde.

**Pendiente técnico Unicode:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC/case-fold del runtime porque el envelope no transporta el idioma del documento. No se sustituye esa comparación hasta ampliar el contrato y las pruebas de ambos productores. También quedan conversiones minúsculas auxiliares en relative-clause-candidates.ts y etiquetas de clase/identificadores; no se clasifican como case-fold lingüístico. La vista del proyecto es un subconjunto canónico explícito: no es NFC/NFD completo, CaseFolding completo ni UAX #29.

**P0 sin cambios:** 30 idiomas/97 variantes declaradas; recursos de corpus literario/dialogal humanos recibidos = 0; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación bloqueada. Los léxicos activos y los borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review, no equivalen a corpus humano ni gold.


## OWN-02-02.3 — cierre CI de las migraciones Unicode reversibles (paquete 0.12.62, 2026-12-01)

Se confirmó el siguiente inventario de consumidores con project-unicode-view.ts: entity-mentions.ts, reviewed-descriptive-references.ts, pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts (claves de preposición). En implicit-subject-candidates.ts la vista se construye por oración y las coincidencias se mapean de vuelta a los offsets UTF-16 originales. En verbal-ellipsis-candidates.ts se migran las claves de preposición, pero la búsqueda literal sigue usando regex Unicode.

**CI del código incluido en 0.12.62 (commit previo a la documentación final):** build/typecheck de las áreas 2 y 3 correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293491. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293450. El resultado global concluyó failure por tres pruebas externas de Área 1 (320, 961, 963: validación de recursos XML/UCD) y un test de Área 3 (601: contrato/catálogo de códigos regionales). Los pasos de Área 2 y las integraciones terminaron en verde.

**Deuda restante:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC+case-fold del runtime. El envelope no recibe ni serializa el idioma de origen del documento; migrarlo correctamente requiere un cambio versionado del contrato y pruebas en ambos lados, no una inferencia silenciosa. También quedan conversiones de minúsculas auxiliares/identificadores y regex de búsqueda, que no son equivalentes a una normalización lingüística completa.

La vista propia sigue siendo un subconjunto canónico explícito: no declara NFC/NFD total, CaseFolding completo, reordenación canónica completa ni UAX #29 completo. OWN-02-01 sigue parcialmente cerrada por la ausencia de lockfile para transitivas y por la falta de expedientes independientes de procedencia/revisión para las tablas. OWN-02-02 continúa en progreso.

**Prioridad P0 sin cambios:** no hay corpus literario/dialogal humano recibido; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; los 1.440 recursos léxicos activos, 180 muestras ortográficas y 960 borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review. Interpretación BLOQUEADA.


## DATA-16 — inventario explícito y fail-closed de familias de recursos no implementadas (2026-12-01)

Se releyeron los 30 manifiestos publicados por Área 1 en el HEAD inspeccionado: 30 manifiestos, 97 etiquetas de variante y 90 recursos. El desglose es 60 recursos `lexicon` y 30 `orthography-unicode`; no aparecen recursos `literary-corpus`, `dialogue-corpus` ni `gold-evaluation`, ni una tercera familia nueva. Los recursos existentes siguen siendo borradores AI-assisted sujetos a revisión nativa, no corpus humano ni gold.

Hallazgo en `scripts/ingest-own-language-data.mjs`: las familias ajenas a los tipos admitidos se sumaban a un contador global y desaparecían del detalle por recurso/variante. Además, si un manifiesto contenía exclusivamente una familia no implementada, el escáner podía clasificarlo como `empty`. Esto no permitía distinguir con suficiente precisión “no hay recursos” de “hay recursos que el intake aún no sabe procesar”.

Cambio DATA-16: el escáner conserva un inventario de metadatos mínimos por recurso no admitido (`baseLanguage`, `resourceId`, `family`, formato, estado de revisión y variantes válidas), lo separa de `resources`, y evita incluir rutas o contenido. Agrega contadores globales, por idioma y por variante. Cualquier familia no implementada fuerza `status: partial`, incluso cuando es el único tipo de recurso presente. El recurso no se lee, no se convierte en corpus y `gateEffect` permanece `none`. Se mantiene el campo histórico `ignoredNonCorpusResourceCount` por compatibilidad.

Prueba añadida: manifiesto sintético original con una familia `narrative-morphology` no implementada; verifica inventario global/idioma/variante, estado parcial, ausencia de ruta y marcador privado en el reporte, cero corpus y puerta sin cambios. Es una prueba de software sintética, no datos lingüísticos empíricos.

Archivos modificados: `scripts/ingest-own-language-data.mjs`, `tests/area1-local-corpus-scan.test.mjs`, `package.json` (0.12.63), `INSTRUCCIONES_IA.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`; nueva ficha `docs/DATA_16_UNHANDLED_RESOURCE_FAMILY_AUDIT_0.1.0.md`. Commits de implementación inicial: `ae62b9b` (intake), `6f233d5` (prueba), `9feac6a` (versión), `7a4b85a` (continuidad), `0d2c299` (ficha).

**Puertas sin cambios:** G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integral; corpus literario/dialogal humano recibido = 0; interpretación BLOQUEADA. No se incorporó contenido externo, no se generaron corpus ficticios y no se modificaron las carpetas 1/ ni 3/. CI de DATA-16: typecheck/build, suite Área 2 (885/885) e integración 2→3 (15/15) aprobados en el commit correctivo; los workflows agregados fallan por suites externas de Áreas 1 y 3. Véase DATA-16.1.


## DATA-16.1 — corrección de serialización y verificación CI (2026-12-01)

La primera ejecución de integración encontró que `unhandledResourceFamilies` conservaba un prototipo nulo dentro de las filas de variante. El contenido era correcto, pero la prueba de contrato esperaba un objeto de reporte ordinario. Se normalizó el mapa al construir la vista pública de variantes, manteniendo las estructuras internas seguras frente a nombres de familia especiales. Commit: `97056365811b395e11904208a8f1d48f5c7ef54b`.

Resultados sobre ese commit:
- Typecheck/build de Áreas 2 y 3: aprobado.
- Suite de Área 2: **885/885**.
- Integración real Área 2→3: **15/15**.
- Suite de Área 3: falla en tests 601, 630 y 631; son externos al diff de DATA-16 y no se tocaron.
- Workflow global 1→2→3: Área 2 pasa; las suites de Áreas 1 y 3 fallan; integración cruzada: **21/21**.

Workflows: [Área 2→3 #46692971711](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692971711) · [Integración cruzada #46692971698](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692971698).

Estado de producto sin cambio: 30 idiomas/97 variantes declaradas; no hay corpus literario/dialogal humano en los manifiestos inspeccionados; G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30 integral, interpretación BLOQUEADA. DATA-16 mejora el diagnóstico del intake, no agrega muestras ni corpus. No se incorporó contenido de terceros y no se modificaron las carpetas 1/ ni 3/.


## DATA-17 — creación del paquete QA original asistido por IA 30 idiomas / 97 variantes (2026-12-01)

Se crea `data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl` con **291 textos breves** originales asistidos por IA, tres por cada uno de los 97 tags declarados por Área 1. Se registra en `registry.json` con SHA-256 `fdab113c596092a650c97e5e4c93bd330f7119e1508a7560a0d231428a32c347`, longitud UTF-8 251.882 bytes, y metadatos de autoría/clasificación.

Cada fila declara `assistant-generated-original-draft`, creador `assistant:openai-gpt-6`, `humanAuthored:false`, `pending-native-speaker-review`, `not-gold`, `non-human-empirical`, `thirdPartyContentUsed:false`, `productIntakeEligible:false`. Las variantes comparten textos neutrales de idioma base (con forma de escritura china Hans/Hant según tag); no se afirman diferencias dialectales, naturalidad regional ni revisión humana.

Se crea `scripts/audit-assistant-generated-corpus.mjs` para verificar registry, alcance 30/97/291, checksums, procedencia, unicidad, tres particiones/tres géneros por variante, escritura/dirección y ejecución de `observeNarrativeSourceSurface` en los 291 textos. Se valida cada span devuelto contra `text.slice(start,end)` en offsets UTF-16. El reporte nunca incluye texto y discrimina resultados complete/partial y unidades no procesadas. Comando añadido: `npm --prefix 2 run audit:assistant-corpus`. Se agregan pruebas en `tests/assistant-generated-corpus-pilot.test.mjs` y se actualiza el paquete a 0.12.64.

Este recurso es QA sintético original asistido por IA, no corpus humano ni gold; queda fuera de `manifest.resources` y del intake. No se ha copiado a Área 1 ni a Área 3. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA. CI pendiente de ejecución.


### DATA-17.1 — corrección del identificador de dataset detectada por CI (2026-12-01)

La CI inicial del paquete QA señaló que las filas JSONL usaban `AREA2-ASSISTANT-CORPUS-PILOT-30-97`, mientras el registro y el auditor exigían `AREA2-ASSISTANT-GENERATED-CORPUS-PILOT-30-97`. Se sustituyó el identificador en los 291 documentos y se actualizó el registro con el nuevo SHA-256 `053dc10ec22098c97faa6d9e97d7ad4e2a5c467f5cfec8c9a57fe9b73a31de9` y longitud 254.792 bytes. La prueba de integridad se reejecuta en CI sobre el commit corregido. La autoría AI-assisted, la exclusión productiva y las puertas P0 permanecen sin cambios.


### DATA-17.2 — resultados reproducibles de CI (2026-12-01)

Se revisaron los logs de GitHub Actions del snapshot con corpus y digest corregidos. Resultado de Área 2: **889/889**; build/typecheck de Áreas 2 y 3: correcto; integración real Área 2→3: **15/15**; integración cruzada 1→2→3: **21/21**. El workflow global sigue rojo por tres tests de Área 1 (320, 970, 972; verificación XML/UCD) y cuatro tests de Área 3 (557, 562, 581, 616; recepción y umbrales de variantes/código de idioma). Son fallos externos al diff de DATA-17; no se modificaron las carpetas 1/ o 3/.

Workflows: [Área 2→3 #46697013265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46697013265) · [integración cruzada #46697029824](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46697029824).

Estado de datos sin cambio: 30 idiomas/97 tags representados por 291 borradores QA asistidos por IA; sin revisión humana, sin gold y no aptos para el intake productivo. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-18 — señales numéricas nativas y auditoría ampliada de spans (2026-12-01)

Se amplió el corpus QA separado con `expectedDigitSystem` en las 291 filas. El registro declara ocho sistemas de dígitos: ASCII (22 idiomas), fullwidth (zh/ja), arabic-indic (ar), Devanagari (hi), Bengali (bn), extended-arabic-indic (fa), Thai (th) y Tamil (ta). Los textos añaden un marcador numérico del sistema esperado. Digest vigente: 265.421 bytes UTF-8; SHA-256 `5860111f524a04e55a6df723b496b8fd83f75f29d80c3273225e91676490c7c9`.

El auditor incorpora un mapa interno idioma→sistema esperado, valida que el registro y cada fila coincidan con él, exige al menos un candidato numérico por documento y verifica que su `digitSystems` incluya el sistema declarado. También compara spans de grafema, citas cerradas/abiertas, delimitadores y candidatos numéricos con slices literales del texto original.

La suite de Área 2 se amplía a **891/891**. Los dos workflows de integración ejecutan además `npm run audit:assistant-corpus --prefix 2`, de forma que el auditor del corpus QA se prueba automáticamente en cada cambio de cualquiera de las áreas cubiertas.

**CI:** [Área 2→3 #46698780001](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46698780001): build/typecheck success, Área 2 891/891, auditor success, integración 2→3 15/15. [Integración cruzada #46698770831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46698770831): auditor success y 21/21 integración cruzada. El workflow global sigue en failure por tests externos de Área 1 (320, 819, 974, 976) y Área 3 (564, 568, 583, 592, 622); no se modificaron 1/ ni 3/.

Reporte íntegro, con desglose de 30 idiomas y 97 variantes: `2/reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`. Ficha: `docs/DATA_18_DIGIT_SYSTEMS_AND_SPAN_AUDIT_30_97.md`.

No se altera la cobertura de producto: los textos siguen AI-assisted, neutrales por variante, no humanos, no gold y excluidos del intake. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-18.1 — regresiones de dígitos mezclados y offsets exactos (2026-12-01)

Se agregan dos regresiones a `tests/assistant-generated-corpus-pilot.test.mjs`:
1. Entrada `📚 12/٣٤ y ５６`: comprueba que la primera secuencia devuelve span UTF-16 [3,8), sistemas ASCII y arábigo-índico mezclados, y que la segunda devuelve [11,13) en fullwidth.
2. Entrada `12 ٣٤ ５６` con `maxCandidates: 2`: comprueba estado `partial`, `processedTextUnits: 6` y rango pendiente [6,8) que conserva la secuencia fullwidth sin procesarla.

Paquete actualizado a 0.12.66. CI sobre commit `c13485c4d68fbcf7fc924771d0b5ebf835fc7d61`: build/typecheck success; Área 2 **893/893**; auditor de corpus success; integración 2→3 **15/15**; integración cruzada **21/21**. Los workflows globales fallan por tests de otras áreas: Área 1 (320, 974, 976) y Área 3 (564, 568, 571, 584, 593, 597, 627); no se tocaron 1/ ni 3/.

Workflows: [Área 2→3 #46700112719](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700112719) · [cruzada #46700112656](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700112656). Reporte: `2/reports/DATA-18-1-mixed-numeral-regressions-CI-2026-12-01.json`; ficha: `2/docs/DATA_18_1_MIXED_NUMERAL_REGRESSIONS_0.1.0.md`.

La cobertura empírica no cambia. Todo el corpus QA sigue AI-assisted y excluido del intake; G-DATA-30 = 0/30, G-EXTRACT-30 integral = 0/30 y la interpretación permanece BLOQUEADA.


## DATA-19 — batería adversarial de Unicode y spans por variante (2026-12-01)

Se corrige una brecha del segmentador propio: U+3099/U+309A (dakuten/handakuten combinantes) y U+FF9E/U+FF9F (equivalentes halfwidth) no estaban en la tabla de extensores. `grapheme-segmentation.ts` los agrega a `EXTEND_RANGES` y `source-surface-observations.ts` los clasifica como marcas combinantes.

El auditor crea sondas QA en memoria para los 97 tags declarados. Los casos cubren combinantes de las escrituras objetivo, Hangul Jamo, conjunciones índicas, dakuten japoneses, emoji modificados/ZWJ, familia emoji, banderas RI, keycap, comillas y comillas abiertas, CRLF/U+2028/U+2029, controles LRM/RLM/aislantes, números mixtos y un surrogate aislado. Exige particiones completas y contiguas de los spans de puntos de código, grafemas y tramos de escritura, además de integridad de todos los spans auxiliares.

CI observada en el workflow [#46702184915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46702184915): build Área 2 success; suite Área 2 **893/893**; auditor success; sondas **97/97 completas**, cero parciales; 13.907 puntos de código, 31.767 spans comprobados, 12.431 grafemas, 291 spans de cita y 291 candidatos numéricos. El build de Área 3 falla en `src/multilingual-corpus-readiness.ts` (TS2345/TS18048/TS2532, líneas 176/180/182), por lo que su suite y la integración 2→3 se saltan. Área 1 presenta tres fallos externos (320, 978, 980). No se modificaron las carpetas 1/ ni 3/.

Reporte íntegro por variante: `2/reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`; ficha: `docs/DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md`.

Los datos continúan siendo fixtures de QA asistidos por IA, no humanos, no gold y excluidos del intake productivo. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-19.1 — integración de sondas adversariales a CI (2026-12-01)

La auditoría `auditAssistantGeneratedCorpus` ejecuta automáticamente una sonda adversarial en memoria para cada variante del registro. El auditor valida estado complete, presencia de scripts esperados, secuencias combinantes específicas (incluidos dakuten japoneses), emoji ZWJ, RI, keycap, CRLF, citas, controles bidi, números y malformed surrogate. Se agregan particiones sin huecos ni solapamientos para puntos de código, grafemas y tramos de escritura.

Se añade reporte con 97 filas de variante en `2/reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`. CI del paquete 0.12.67: build Área 2 success; 893/893 pruebas; auditor success; stress 97 complete, 0 partial; 13.907 puntos de código y 31.767 spans. Build Área 3 falla fuera de Área 2 y fuerza a saltar las etapas downstream de su propia carpeta. No se tocó el código de Área 3.

No se cambia G-DATA-30/G-EXTRACT-30 ni la clasificación del material QA.


## DATA-20 — auditoría de unidades textuales por las 97 variantes (2026-12-01)

Se agrega al auditor una sonda de unidades textuales por cada tag BCP 47. Valida estado complete, reconstrucción literal, partición de spans UTF-16 sin huecos ni solapamientos, estrategia declarada y preservación de tramos no resueltos.

- Chino (9 variantes): verifica coincidencias propias 我, 爱, 猫, 他, 在 y conserva 山中 sin dividir.
- Japonés (2): verifica 私, は, 猫, です, の, 物語 y conserva 山中 sin dividir.
- Tailandés (2): verifica ฉัน, รัก, แมว.
- Coreano (3): conserva unidades ortográficas/eojeol candidatas.
- Vietnamita (2): mantiene sílabas candidatas, no palabras confirmadas.
- Otros idiomas (79 variantes): candidatos ortográficos delimitados por espacios.

CI [#46703475239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46703475239): build Área 2 success; suite 893/893; auditor success; probes 97/97 complete, 0 partial; 1.709 candidatos; 11 tramos unresolved; 3.607 spans comprobados.

El workflow global sigue rojo por errores externos de Área 3 (TS2345/TS18048/TS2532 en src/multilingual-corpus-readiness.ts, líneas 176/180/182) y tres tests de Área 1 (320, 978, 980). No se modificaron esas carpetas. Reporte completo: 2/reports/DATA-20-text-unit-probes-97-2026-12-01.json; ficha: docs/DATA_20_TEXT_UNIT_ACQUISITION_PROBES_97_VARIANTS.md.

El léxico zh/ja/th sigue siendo una semilla provisional y las sondas son QA asistido por IA; no validan dialecto, palabras ni calidad lingüística. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-21 — presupuesto parcial y conservación exacta de cola por variante (2026-12-01)

Se amplía DATA-20 con una segunda pasada de \`observeNarrativeTextUnits\` por cada tag, esta vez con \`maxUnits: 1\`. La prueba exige estado \`partial\`, una sola unidad, \`processedTextUnits === firstUnit.end\`, \`unprocessedRange.start === firstUnit.end\`, final igual a la longitud UTF-16 del texto, cola no vacía y equivalencia literal de la cola con el texto fuente. También verifica que los spans del prefijo forman una partición exacta.

CI [Área 2 → 3 #46704554145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704554145), paquete 0.12.69:
- Build/typecheck Área 2: success.
- Suite Área 2: 893/893.
- Auditor: success.
- Pasada completa de unidades: 97/97 complete, 0 partial.
- Pasada limitada: 97/97 partial esperados.
- Cola pendiente total: 9.672 unidades UTF-16.
- Spans de prefijo comprobados: 97.
- Candidatos completos: 1.709.
- Tramos no resueltos preservados: 11.

La compilación de Área 3 sigue fallando fuera de esta carpeta (TS2345/TS18048/TS2532 en \`src/multilingual-corpus-readiness.ts\`, líneas 176/180/182); sus tests e integración se saltan en este workflow. No se modifica Área 3.

Reporte por variante: \`2/reports/DATA-21-text-unit-budget-97-2026-12-01.json\`. Ficha: \`docs/DATA_21_TEXT_UNIT_BUDGET_97_VARIANTS.md\`.

Los resultados partial son intencionales para probar el presupuesto, no indican que la pasada completa esté incompleta. La cola se conserva y no se cuenta como procesada. Los materiales siguen siendo QA AI-assisted, no humanos ni gold; G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, interpretación BLOQUEADA.


## DATA-22 — presupuestos parciales de grafemas, citas y números por las 97 variantes (2026-12-01)

DATA-22 añade sondas de presupuesto agotado para tres capas del observador: grafemas con \`maxGraphemes:1\`, citas con \`maxQuoteMarks:1\` y números con \`maxCandidates:1\`. Por cada tag se exige estado \`partial\`, \`processedTextUnits\` igual al inicio de \`unprocessedRange\`, final exacto en \`text.length\` y preservación literal de la cola. Las citas deben conservar una apertura \`open-at-budget\`; el extractor numérico debe preservar el primer candidato \`12/٣٤\` y dejar \`５６\` pendiente.

CI [Área 2→3 #46705341634](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46705341634), paquete 0.12.70:
- Build Área 2: success.
- Suite Área 2: 893/893.
- Auditor: success.
- Grafemas: 97/97 cortes parciales intencionales; cola agregada 14.578 unidades UTF-16.
- Citas: 97/97 cortes parciales intencionales; cola agregada 9.215 unidades UTF-16.
- Números: 97/97 cortes parciales intencionales; cola agregada 194 unidades UTF-16.
- Unidades textuales DATA-21: 97/97 partial en prueba de límite; cola 9.672 unidades UTF-16.
- Procesamiento completo de unidades DATA-20: 97/97 complete.

El build de Área 3 falla fuera de Área 2 (TS2345/TS18048/TS2532 en \`src/multilingual-corpus-readiness.ts\`, líneas 176/180/182); sus pruebas e integración downstream se saltan. No se modificó Área 3.

Informe por variante: \`2/reports/DATA-22-layer-budgets-97-2026-12-01.json\`; ficha: \`docs/DATA_22_LAYER_BUDGETS_97_VARIANTS.md\`.

Los resultados parciales son cortes intencionales de QA; las colas siguen fuera de la cuenta procesada y no se pierden. No son datos empíricos. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.

## DATA-24 — regresiones de adquisición de superficie (2026-12-01)

El commit `18f7cc34f21fc69b05a8ee07936fa0e87977c9e9` añade `tests/source-acquisition-boundary-regressions.test.mjs` y sube el paquete a **0.12.72**. La nueva batería ejecuta 1.067 pasadas en los 97 tags: 485 segmentaciones de cinco límites, 194 pasadas de citas anidadas, 194 pasadas numéricas, 97 lecturas escalares limitadas y 97 segmentaciones de texto largo.

CI [Área 2→3 #46707402776](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46707402776):
- Build/typecheck Área 2: success.
- Suite Área 2: success, incluida la nueva batería.
- Auditor QA: success (30 idiomas / 97 variantes).
- Integración 2→3: success.
- Suite Área 3: failure ajena a estos cambios; no se modificó Área 3.

Las pruebas conservan CRLF, variation selectors, ZWJ, RI, enlaces Indic, citas anidadas, separadores numéricos, offsets UTF-16 y cola exacta. Son fixtures sintéticos propios; no son escritura humana, evidencia empírica ni gold. G-DATA-30 0/30; G-EXTRACT-30 0/30; corpus humano 0; interpretación BLOQUEADA.

## DATA-25 — observador y auditor de puntuación propia (2026-12-01)

Paquete **0.12.73**. Nuevos archivos: `src/source-punctuation-observations.ts`, `scripts/audit-own-punctuation-drafts.mjs`, `tests/source-punctuation-observations.test.mjs`; nuevo comando `audit:own-punctuation-drafts`; export desde `src/index.ts`.

El auditor comprueba tres lotes internos no registrados: 180 muestras de 30 idiomas base, 372 de 62 variantes compatibles y 30 muestras Hant separadas. Total **582 filas / 97 tags**. Cada variante debe contener exactamente seis sampleTypes. El parser rechaza UTF-8 inválido/BOM/CR, líneas vacías, campos extra, digests o byteLength falsos, codePoints divergentes, IDs duplicados, scripts/dirección erróneos y cambios de procedencia o revisión. Ejecuta el observador propio y no serializa texto ni notas.

CI [Área 2→3 #46711320115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711320115):
- Build Área 2: success.
- Suite Área 2: **909/909**.
- Auditor del piloto previo: success.
- Suite Área 3: **1259/1259**.
- Integración real 2→3: **15/15**.

No se incorporó contenido a manifests. Todos los lotes siguen AI-assisted, pending-native-speaker-review y pending-formal-human-confirmation; no empíricos ni gold. No cuentan para G-DATA-30/G-EXTRACT-30: ambos 0/30, corpus humano 0, interpretación BLOQUEADA.

## DATA-26 — staging privado y preflight anterior al registro de Área 1 (2026-12-01)

Se incorporan:
- `scripts/prepare-original-source-intake.mjs`: lee los manifiestos activos, prepara 97 tags y 194 slots vacíos separados en literary/dialogue; crea plantillas incompletas y un plan versionado; nunca crea textos ni sobrescribe archivos.
- `scripts/audit-original-source-intake.mjs`: recorre los 194 slots, verifica archivos locales/UTF-8/bytes/SHA-256/rutas, ejecuta `ingestSourceCorpusJsonlResource` y produce solo métricas.
- `tests/original-source-intake-workspace.test.mjs`: pruebas de staging repetible, no sobrescritura, 194 slots vacíos, métricas estructurales, hash incorrecto, procedencia de terceros, aprobación sin firma y rechazo de enlace simbólico.
- `2/.gitignore`: ignora `.private-source-intake/`.
- `package.json`: versión 0.12.74 y comandos `prepare:original-intake` / `audit:original-intake`.

CI [Área 2→3 #46714559310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46714559310): build Área 2/3 success, suite Área 2 **918/918**, auditor del piloto success, suite Área 3 **1275/1275**, puente 2→3 **15/15**. Workflow cruzado #46714559329: builds 1/2/3 success, suite Área 2 918/918, suite Área 3 1275/1275, integración 1→2→3 21/21; la suite de Área 1 fue 1029/1032 con fallos 320/1002/1004 en XML/UCD/hash/licencias.

El staging se crea vacío; no se produjo corpus ni se registró nada en manifests. Los originales deberán ser creados por autores internos y revisados independientemente; luego Área 1 registra el recurso y Área 2 ejecuta la ruta Ed25519. G-DATA-30 0/30, G-EXTRACT-30 0/30, corpus humano 0, interpretación BLOQUEADA.

## DATA-27 — impedir que una fuente cuente como varias variantes (2026-12-01)

Se reforzó `scripts/audit-original-source-intake.mjs`: el preflight acumula en memoria los tags y slots asociados a cada `sourceId` y cada hash de texto. Si alguno cruza tags BCP 47, bloquea todos los slots involucrados. El informe v0.2.0 solo expone el número de grupos y slots en conflicto; no expone identificadores internos ni contenido.

Se agregaron dos pruebas negativas al archivo `tests/original-source-intake-workspace.test.mjs`: sourceId compartido con textos diferentes y texto compartido con sourceIds diferentes. Ambas exigen que se bloqueen los dos slots y que el informe no filtre los valores comparados. `package.json` pasa a **0.12.75**.

CI [Área 2→3 #46717402787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46717402787): builds 2/3 success, suite Área 2 **920/920**, auditor QA success, suite Área 3 **1294/1294**, integración 2→3 **15/15**. CI cruzada #46717402704: builds 1/2/3 success; Área 2 920/920; Área 3 1294/1294; integración 1→2→3 21/21; Área 1 1035/1039 (fallos 320/870/1009/1011, fuera de esta entrega). No se ha tocado Área 1/3. Los conflictos no alteran ni abren gates; los slots vacíos continúan not-received y las revisiones/firmas permanecen separadas.
## DATA-28 — impedir doble conteo por resourceId entre variantes (2026-12-01)

### DATA-28.1 — sincronizar agregados con bloqueos transversales

En la revisión del nuevo preflight se detectó una discrepancia: los contadores globales y por slot usaban el resultado posterior al control transversal, pero `languages[]` seguía resumiendo la lista previa. Se cambió a `makeLanguageSummary(catalog.targets,assessedSlots)` y se añadió una regresión que verifica `blockedSlotCount=2` en el idioma base cuando dos variantes comparten resourceId. Commits: `ba7bfb4f613eca5930fa5869a5bad1cf1e9069bc` y `b0498bd5d71270b5627bba3290db31f56e0f4042`. No se pudo ejecutar clone/tests localmente por fallo de resolución DNS de github.com; los checks CI del HEAD no publicaban estado al consultar GitHub.

**Objetivo:** cerrar el hueco de DATA-27 en la identidad de recurso. Un mismo `resourceId` no puede justificar adquisiciones independientes en dos tags BCP 47.

**Archivos de implementación/pruebas:** `scripts/audit-original-source-intake.mjs`, `tests/original-source-intake-workspace.test.mjs`, `package.json`. Ficha: `docs/DATA_28_CROSS_VARIANT_RESOURCE_ID_UNIQUENESS.md`.

**Implementación:** el preflight exige `resourceId` no vacío, agrupa sus apariciones en memoria por tags/slots y bloquea todos los slots implicados si detecta reutilización cross-tag. Añade el contador global `crossVariantDuplicateResourceGroupCount`, el contador por slot `crossVariantDuplicateResourceCount` y sube el formato del informe a 0.3.0. El resumen público no expone resource IDs, source IDs, hashes de texto ni manuscritos. Se conservan los bloqueos existentes por sourceId y SHA-256 del texto literal.

**Pruebas añadidas:** mismo resourceId con sourceIds y textos diferentes debe bloquear ambos tags y ocultar el identificador/contenido; resourceId vacío debe bloquear antes de procesar documentos. Se actualiza la prueba existente para exigir informe 0.3.0.

**Auditoría previa de Área 1:** se consultaron registry.json y los 30 manifiestos, en modo solo lectura. Se comprobaron 30 paquetes/97 tags y 90 recursos (3 por paquete: lexicon core, lexicon expanded, orthography-unicode). Los 90 declaran revisión pending y tags de variante del idioma base. No apareció una familia nueva. No se tocaron rutas de Área 1.

**Validación:** commit de código `94c5cb64977e5d1c59eb66c2b8a83caeaffe7df4`; prueba `f79182813e82612bbb266c389e1192094b1cc039`; versión `a4239e26191484d3adaae71d5438327963eb4b36`; ficha `ebd6ef99efe61123a671667dc5153b7a349bc25c`; estado `65c21056c33267807b890ab08bde5f12c7fb3237`; plan `38a10d9bd533e3b4071c3a7a2f82a2e3793c0c44`. CI del HEAD DATA-28 todavía no verificada en este registro: no se declara aprobación de build/typecheck/tests.

**Resultado de adquisición:** no se recibió ni creó corpus. G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano 0; interpretación BLOQUEADA. Siguiente paso operativo: originales internos reales por cada tag/familia, procedencia/derechos/privacidad, revisión humana independiente, registro en Área 1 e ingesta Ed25519 en Área 2. Los espacios sin originales permanecen not-received.
## DATA-29 — registrar resourceId antes de validar bytes o importar (2026-12-01)

**Objetivo:** impedir que una identidad declarada en un recurso fallido desaparezca del control de duplicados y permita que otro tag BCP 47 use el mismo resourceId.

**Hallazgo reproducido:** en DATA-28, el mapa de resourceId se actualizaba después de la llamada al importador. Cuando el primer JSONL tenía un SHA-256 incorrecto, el slot quedaba bloqueado, pero el identificador no llegaba al mapa. Una segunda variante con el mismo resourceId y un payload válido podía superar el control transversal.

**Implementación:** se movió el registro de resourceId inmediatamente después de parsear resource.json y validar que el ID sea no vacío. Ocurre antes de validar familia/tag/ruta, UTF-8, byteLength, SHA-256 y antes de extraer documentos. La detección continúa usando tags y slots, y no emite IDs privados al reporte. El importador de corpus no se altera: sigue verificando metadatos completos y hash/longitud exactos.

**Prueba:** se añade un caso con primer payload de hash incorrecto y segundo payload válido, resourceId compartido y sourceId/texto diferentes. Exige ambos slots blocked, un grupo de colisión, dos slots afectados y reporte libre de ID y textos.

**Archivos:** scripts/audit-original-source-intake.mjs; tests/original-source-intake-workspace.test.mjs; package.json (0.12.77); docs/DATA_29_RESOURCE_ID_CLAIM_BEFORE_VALIDATION.md; ESTADO_Y_PROGRESO.md; PLAN_DE_TRABAJO.md; BITACORA_DE_DESARROLLO.md; docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md; INSTRUCCIONES_IA.md.

**Commits:** código 9df3b49d87c409f6b5417310d42e328d5b407fab; prueba 22cae36d9c961e419cb8780514760ea53442adc0; versión 24c38e7e07fa68e803dffade293945906ec1f775; ficha dc9e45ef0608c18c91f3be350e891a236201e87a; estado 8a34ae24ec31d471ba725916c2ab78a1bb3e1d2f; plan a32173a3dcee794c9342805e77e3cef3de9d4bda.

**Validación:** los archivos quedaron comprometidos; no se obtuvo un estado CI verificable para el HEAD DATA-29 al documentar. Por ello no se declara que build, typecheck o suite hayan pasado.

**Efecto en adquisición:** no se recibió ni generó corpus. G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
## DATA-30 — impedir que un resourceId se comparta entre familias del mismo tag (2026-12-01)

Se amplía la unicidad de resourceId de DATA-28/29. El control anterior comparaba tags BCP 47 diferentes; el nuevo criterio cuenta slots de ingesta distintos. Por tanto, la misma identidad también bloquea si se declara en literary-corpus y dialogue-corpus del mismo tag. Esto impide que un mismo recurso se contabilice como dos familias independientes.

El informe pasa a 0.4.0. Campos canónicos: duplicateResourceIdGroupCount y duplicateResourceIdCount. Se conservan crossVariantDuplicateResourceGroupCount y crossVariantDuplicateResourceCount como alias compatibles. sourceId y SHA-256 literal mantienen el alcance transversal DATA-27 entre tags.

Se amplió el fixture para generar una fuente dialogal. Nueva regresión: mismo tag en, dos familias, resourceId idéntico, sourceIds/textos distintos; espera ambos slots blocked, una colisión, dos slots y resumen del idioma coherente. El informe no revela IDs ni textos.

Ficha: docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md. Commits: regla 54f96f82530266360d335f6a4e42ae35c035ec5e; test de familia 0a0c5d634b5a63ca659353a7e311429c7bc40063; campos canónicos 351640b47ebec6f515eed2eab50e9ce55f2a0be7; prueba depurada 370a3b39bc2dbc542b82d20b2022ea1371ff798a; versión 8ddd46d1e720b6c6cc3f8c7ea8c682beabdee1d7.

CI del HEAD DATA-30 aún pendiente de consulta. No declarar typecheck/build/tests aprobados. No hubo corpus nuevo; G-DATA-30 0/30, G-EXTRACT-30 0/30, corpus humano 0, interpretación BLOQUEADA. No se modificaron Área 1, Área 3 ni sus manifiestos.
### DATA-30.1 — registrar identidad de recurso aunque falte el JSONL (2026-12-01)

Se encontró que el preflight continuaba sin consultar resource.json cuando documents.jsonl tenía cero bytes. La plantilla vacía normal no debe bloquearse, pero una declaración resource.json con resourceId parseable constituye un claim de identidad: no puede reutilizarse en otro slot mientras se omite el payload. El nuevo flujo conserva not-received cuando falta resource.json; cuando existe y declara un resourceId no vacío, marca el slot blocked por payload vacío y registra la identidad en el mapa transversal.

Prueba añadida: slot inglés con JSONL vacío y metadatos válidos, más slot regional que reutiliza ese ID con payload independiente; ambos blocked, un grupo de duplicación, dos slots afectados y reporte sin ID/texto. Se conserva la prueba de 194 slots vacíos not-received.

Paquete 0.12.79, informe 0.5.0. Commits: implementación 052b9eb16d7779c24bceda1af7ca0363192ae5cc; test 8aaa62ecbc4a050232972e5d0b2930956f297b54; versionado informe 2a14ec5d75e216aefe471d5904df19e0e78f8414; pruebas versión  ac9ee4c17d672dc927c36c6f39cb259a995b3796; package 2cc72276ec9bf96c39413ce5fcd49b4c7f10dfe7; ficha d8387dc00d1339e48117e10fba638d73541ab392.

CI del HEAD DATA-30.1 pendiente. No declarar build/typecheck/suite aprobados. Sin entrada empírica nueva: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
### DATA-30.2 — diferenciar lote vacío de claim bloqueado (2026-12-01)

Se revisó el estado agregado del preflight: el cálculo anterior asignaba empty cuando documentCount global era cero, aun si un resource.json declarado quedaba blocked porque su documents.jsonl estaba vacío. Esto podía producir CLI 3 y ocultar un problema de integridad. Ahora, blockedSlotCount > 0 con cero documentos recibidos produce status blocked; el código de salida existente devuelve 2. Un workspace sin ningún resource.json conserva status empty y código 3. Cuando hay documentos en otros slots y bloqueos, status es partial.

Se añade regresión para resource.json presente, JSONL vacío y ningún payload restante: status blocked, un bloqueado, 193 not-received y CLI 2, sin filtrar ID. Se conserva la prueba de 194 slots vacíos (empty/CLI 3). Informe 0.6.0; paquete 0.12.80. Commits: lógica 3dfdd6f5d83feb7640352c4393ead4ff0e1b96f9; prueba df7a633d66fc5760023fc7e159c7e764691f8d9f; versión 9cbeccc1946139b7aca63d4a6c8c12d889f0a27c; ficha 6147b52cb35dee255d3acd85d8e9ff03213728d2.

CI del HEAD 0.12.80 no verificada; no declarar typecheck/build/tests aprobados. No se recibió corpus nuevo.
## DATA-31 — resource.json presente con documents.jsonl ausente (2026-12-01)

Se encontró que el preflight solo inspeccionaba metadata después de leer documents.jsonl. Cuando el JSONL estaba ausente, el catch ENOENT dejaba el slot not-received sin comprobar resource.json. Esto permitía que una declaración de resourceId omitiera su payload y no participara en la unicidad.

Se centralizó la lectura de resource.json en readResourceDeclaration. En la rama ENOENT del JSONL, el preflight comprueba si existe la declaración: si no existe, mantiene not-received; si existe y tiene un resourceId válido, registra el ID y bloquea por falta del JSONL; si la metadata está corrupta/insegura, bloquea sin inventar una identidad. La misma regla global por slots bloquea otros recursos que reclamen el ID.

Dos regresiones: (1) resource.json declarado + JSONL ausente + segundo slot regional con mismo ID y payload/texto/sourceId distintos: ambos blocked; (2) JSONL ausente y sin resource.json: not-received y CLI 3. El staging 194-slot completamente vacío mantiene su estado.

Paquete 0.12.81, informe 0.7.0. Ficha docs/DATA_31_MISSING_JSONL_RESOURCE_DECLARATION.md. Commits: código ec3e194c360ecc23b8509f12813fe1fd8a4600e1; pruebas c0cb4beee7711efd546692465477c23a1ef5f248 y 46f0a09f1af1b64559df3dcfab110c6303b45b23; versión 266ae9a91d6094d45f425f117546e10dfbd315c4; ficha 5498cb0fd65a629f1b81ec24bfd5c7405f856a6c.

CI del HEAD DATA-31 no verificada; no declarar build/typecheck/tests aprobados. No hay corpus humano nuevo ni cambio en los gates.
## DATA-32 — capturar sourceId/texto antes de la validación completa (2026-12-01)

El registro DATA-27 se alimentaba desde ingestion.documents después de que ingestSourceCorpusJsonlResource retornara. Un recurso con hash incorrecto o con JSONL pero sin resource.json fallaba antes de poblar ese registro; otro tag podía reutilizar sourceId o texto literal y no sufrir el bloqueo transversal.

Se añade recordDocumentIdentityClaims. El escáner recorre líneas JSON dentro de límites documentados, y de cada objeto parseable conserva en memoria sourceId que cumple el contrato (cadena no vacía, <=128, sin espacios exteriores ni controles) y SHA-256 propio del text (no vacío, Unicode bien formado, <=2 Mi unidades). Se registra usando el tag/familia del slot, incluso cuando otros campos del documento son inválidos. Un JSON que no se parsea no aporta claims; el importador completo sigue siendo autoridad de aceptación estructural. Se calcula el hash con sha256Utf8 del proyecto.

El escaneo se realiza antes de intentar leer resource.json y antes de validar hash/bytes/importar. Si UTF-8 no decodifica, no se inventan claims de texto; la identidad resourceId, si metadata válida, ya se reclama en el flujo existente. Se elimina el mapa tardío desde ingestion.documents.

Pruebas nuevas: payload con hash incorrecto y payload con metadata ausente, ambos con sourceId/texto compartidos con otro tag independiente; ambos slots blocked por duplicados y el reporte no filtra ID/texto. Se preservan las pruebas de ausencia real y claims de resourceId DATA-30/31.

Paquete 0.12.83, informe 0.9.0. Ficha docs/DATA_32_PREIMPORT_SOURCE_TEXT_IDENTITY_CLAIMS.md. Commits: código 0b560b6f385d4a87e6c0ca4733eb7a9f4faa12cf; tests 7b225e8d9f2267554217ed65a6db670e743628a7; informe aeddedb76b4e7cd76f029b7fe79495ced843faf3; tests versión 06d637ddcd3a4a7bb74adfe3e121e556a1a572e1; paquete 42eeb6b0b38474c5fc3df2a6f20204c2206067a9; ficha 201e20dcc00ed7375f6a09101f0eeed5430df41f.

CI del HEAD DATA-32 pendiente; no declarar build/typecheck/suite aprobados. Sin adquisición humana nueva ni cambios de cobertura.
## 2026-12-01 — Mandato permanente del propietario: hacer funcionar realmente los 30 idiomas

El propietario ordenó explícitamente que se sumen los 30 idiomas de manera tangible y que el programa trabaje efectivamente con ellos. Se registra como prioridad máxima de implementación, no como otro objetivo documental.

Se crea docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md y se enlaza desde INSTRUCCIONES_IA.md, PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y la matriz.

Se define RUNTIME-30 como contador de ingeniería separado de G-DATA-30 y G-EXTRACT-30. En el corte de esta directriz RUNTIME-30 = 0/30 aceptados: en/es/pt son prototipos parciales; los otros 27 no tienen recorrido integrado específico demostrado. Un idioma solo suma cuando el programa procesa texto de entrada por un recorrido integrado específico, produce señales y spans/offsets UTF-16, conserva unresolved/omisiones, tiene pruebas individuales y de integración y pasa CI en el mismo snapshot.

La sesión «continúa» debe seleccionar la próxima brecha funcional, implementar capacidades ejecutables, integrarlas al programa, probarlas por idioma y actualizar el contador con evidencia. Se prohíbe que el trabajo vuelva a estar dominado por auditorías auxiliares, intake, documentos o versionados mientras RUNTIME-30 siga bajo 30/30, salvo defectos que bloqueen la operación real. Todo el código/reglas/recursos funcionales continúan siendo de desarrollo propio y sin contenido/programas de terceros. Los fixtures técnicos propios sirven para pruebas, no para corpus/gold.

La matriz incorpora el estado de runtime por cada idioma. La llegada a RUNTIME-30 no modifica G-DATA-30 ni G-EXTRACT-30, ni desbloquea interpretación: la validación empírica integral conserva sus propias puertas.

Archivos:
- docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md — mandato rector y criterio por idioma.
- docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md — precedencia diaria actualizada.
- INSTRUCCIONES_IA.md — regla de arranque obligatoria para cada «continúa».
- PLAN_DE_TRABAJO.md — recorrido técnico y orden de grupos.
- ESTADO_Y_PROGRESO.md — estado honesto y nuevo contador.
- docs/MATRIZ_COBERTURA_30_IDIOMAS.md — columna RUNTIME-30 por idioma.

**Estado a este corte:** se documentó y publicó la nueva dirección; todavía no se implementó nueva cobertura funcional en esta tanda. RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30, corpus humano 0, interpretación BLOQUEADA. No presentar la documentación como avance de implementación.


## 2026-12-01 — Reparto operativo confirmado: Fase 2 DATA-30

- Se reasignó Carpeta 2 a adquisición, preparación, almacenamiento y versionado de escritos en los 30 idiomas, posterior a RUNTIME-30.
- Se creó `RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md`, `INDICE_OPERATIVO.md` y `docs/REUBICACION_RESPONSABILIDADES.md`.
- El runtime multilingüe corresponde a Carpeta 1; la comprensión narrativa corresponde a Carpeta 3.
- Los módulos de extracción narrativa existentes en 2/src se documentaron como código heredado pendiente de migración segura; no se movieron para evitar romper imports/exports/tests.
- Estado inicial DATA-30: 0/30 aceptados; hay borradores sintéticos, no corpus empírico admitido.


## DATA-33 — integrar puntuación literal en la adquisición de superficie (2026-12-02)

**Objetivo:** conectar el productor propio de puntuación, previamente exportado pero no integrado, al resultado devuelto por `observeNarrativeSourceSurface`.

**Implementación:** el agregador pasa a 0.5.0 y llama a `observeNarrativePunctuation`; expone la propiedad `punctuation` y la opción `maxPunctuationMarks`. El límite de marcas propaga `status: partial` y el menor rango UTF-16 pendiente. Se corrigió U+037E como interrogación griega; U+003B ASCII conserva el rol de separador.

**Archivos de código:** `src/source-surface-observations.ts`, `src/source-punctuation-observations.ts`. **Pruebas:** ampliación de `tests/source-surface-observations.test.mjs`; mantiene la suite propia del extractor de puntuación. **Versión:** paquete 0.12.84. **Documentación:** matriz, instrucciones, estado, plan y fichas DATA-33 del observador de puntuación y superficie 0.5.0.

**Pruebas añadidas:** recorrido sobre fixtures técnicas de los 30 códigos, comparación de spans con `text.slice(start,end)`, regresión griega U+037E/U+003B, parcialidad por `maxPunctuationMarks` y rechazo de presupuesto inválido.

**Resultado de validación al registrar:** pendiente de CI del commit resultante. No se afirma ejecución aprobada de build/typecheck/tests. Las muestras son sintéticas; no corpus humano/gold ni revisión lingüística competente. No se acredita la totalidad de variantes regionales, integración DAG o idioma operativo.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Próximo paso: continuar conectando señales de adquisición y sus límites reales, sin iniciar interpretación.


## DATA-33 — ajuste de expectativa de versión tras CI (2026-12-02)

CI del commit `acd4038b5179c37e973858cf0b2f71c7137f6dbc`: typecheck/build de Área 2 y Área 3 correctos; auditoría de QA sintético correcta; suite Área 2 **935/936**. La única falla fue una expectativa desactualizada en `tests/source-acquisition-gold-evaluation.test.mjs:341`: el contrato del agregado ahora informa `sourceSurfaceVersion = 0.5.0`, pero la prueba aún exigía `0.4.0`. La prueba se sincroniza con la versión nueva; no se cambia el algoritmo ni el resultado funcional. La repetición de CI queda pendiente en el commit correctivo.


## DATA-33 — CI final aprobada (2026-12-02)

El commit correctivo `2cceda1cda30b6702038cf02e08ebbf322677063` sincronizó la expectativa heredada `sourceSurfaceVersion = 0.5.0` en `tests/source-acquisition-gold-evaluation.test.mjs`. Workflow Área 2→3 #46780713665: **success**. Typecheck/build Área 2 y Área 3: success; suite Área 2: **936/936**, suite Área 3: **1411/1411**, auditoría QA sintético (30 códigos/97 variantes): success, integración real 2→3: **16/16**. Todas las suites indicadas finalizaron con 0 fallos. Evidencia: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46780713665

Los fixtures son sintéticos y no acreditan corpus humano, revisión nativa ni cobertura empírica. Las puertas no cambian: RUNTIME-30 0/30 aceptados, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Próximo trabajo: nuevas señales de adquisición conectadas y medibles, sin empezar interpretación.


## DATA-34 — contabilizar puntuación desde extracción hasta dataset y evaluación (2026-12-01)

Se corrige una omisión de trazabilidad: DATA-33 ya recuperaba signos en el observador de superficie, pero el lote de adquisición, el recibo JSONL por documento y el evaluador gold no enumeraban esa familia. La puntuación se detectaba, pero se perdía como contador/familia en el dataset entregable.

**Implementación:**
- `SourceAcquisitionFamily` incorpora `punctuation-mark`; el evaluador gold añade predicciones por rol tipográfico y span UTF-16 exacto.
- `observeSourceAcquisitionBatch` pasa a 0.2.0, incluye el recuento de marcas en cada recibo y en métricas por variante, y acepta `maxPunctuationMarks`.
- `ingestSourceCorpusJsonlResource` pasa a 0.2.0, añade la familia al recuento agregado y por documento, y acepta `maxPunctuationMarksPerDocument`.
- `evaluateSourceAcquisitionGold` pasa a 0.3.0, compara marca/rol/span exactos y acepta `maxPunctuationMarks`.
- El paquete pasa a **0.12.85**.

**Reglas de parcialidad:** si se agota el presupuesto, la familia aparece en `partialFamilies`, la extracción del documento queda parcial y la métrica gold no se etiqueta como completa. Los recibos siguen sin incluir textos ni excerpts del manuscrito. La procedencia, bytes, hashes y atestaciones Ed25519 conservan el contrato existente.

**Pruebas añadidas:** recuentos en lote y por variante; agotamiento e invalidación del presupuesto del lote; coincidencia gold exacta de roles/spans; parcialidad de métrica gold; recuentos JSONL por documento/variante; parcialidad e invalidación del presupuesto JSONL. Son fixtures técnicas sintéticas y no corpus humano, gold lingüístico adjudicado ni revisión nativa.

**Validación:** implementación y pruebas añadidas; ejecución CI de este commit pendiente. No declarar build/typecheck/suite aprobados hasta consultar el workflow del HEAD exacto.

**Puertas sin cambio:** RUNTIME-30 **0/30** aceptados; G-DATA-30 **0/30**; G-EXTRACT-30 integral **0/30**; corpus humano literario/dialogal recibido **0**; interpretación **BLOQUEADA**. Esta integración no crea textos, no autentica autores/revisores y no transforma muestras sintéticas en evidencia empírica.


## DATA-34 — validación posterior al merge (2026-12-02)

Commit integrado en `main`: `874932223b305a3733e95682601fbfc0aea5b31f`. Paquete 0.12.85; lote 0.2.0; ingesta JSONL 0.2.0; evaluador gold 0.3.0.

**Resultados verificados en CI del commit integrado:**
- Typecheck/build de Áreas 1, 2 y 3: success.
- Suite de Área 2: **942/942 aprobadas, 0 fallidas**.
- Auditoría de paquetes originales de idiomas y verificación de muestras base: success.
- Ingesta local de recursos originales en Área 2: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success; sus muestras siguen siendo sintéticas/no empíricas.
- Integración real Área 2 → Área 3: **16/16 aprobadas**.
- Integración cruzada Área 1 → Área 2 → Área 3: **23/23 aprobadas**.
- La suite de Área 3 queda **1413/1414**: un único fallo externo a esta carpeta en `3/tests/narrative-temporal-relation-candidates.test.mjs`, test `classifies explicit simultaneity markers for all 30 target languages`, marcador `ta` (tailandés), esperado 1 y actual 0. No se modificó Área 3 en DATA-34.

Workflows: [Área 2–3 #46783889830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889830) y [contratos cruzados #46783889798](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889798). Ambos workflows aparecen globalmente `failure` exclusivamente por esa prueba de Área 3; sus etapas de Área 2 y las integraciones indicadas finalizaron en success.

**Puertas y evidencia empírica sin cambio:** RUNTIME-30 0/30 aceptados; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano literario/dialogal recibido 0; interpretación BLOQUEADA. DATA-34 traza signos ya extraídos; no convierte fixtures sintéticas en corpus humano/gold ni valida normas de puntuación por variante.


## DATA-35 — integración del lote léxico regional (2026-12-02)


## DATA-35 — ingesta de candidatos léxicos regionales no registrados (2026-12-02)

Se añade `source-regional-lexical-draft-ingestion.ts` y se conecta a `scanArea1Packages` en `scripts/ingest-own-language-data.mjs`. El flujo local lee `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`, deriva los 67 tags esperados de los 30 manifiestos y valida bytes exactos, SHA-256, UTF-8, JSONL, esquema, unicidad, alias nb/nn → no, script ISO 15924 y dirección. La salida pública del CLI está sanitizada y no contiene lemas ni ejemplos.

**Corte inspeccionado del lote real de Área 1:** 67 tags presentes / 30 códigos base representados; 65 candidatos con metadata de escritura/dirección utilizable; 2 filas bloqueadas (`nb-NO`, `nn-NO`) porque omiten `languageName` y contienen `scriptCodes: [null]`. El importador conserva las dos razones (`missing-or-invalid-language-name`, `invalid-script-codes`) sin inventar metadata ni reescribir la fuente. Estado esperado: `partial-unregistered-draft`.

Todos los registros siguen siendo borradores asistidos por IA: revisión nativa/regional, derechos y privacidad pendientes; no gold ni corpus empírico. El importador no modifica `manifest.resources`, mantiene `packageIntegration: false` y `gateEffect: none`. No se incrementa DATA-30, G-DATA-30, G-EXTRACT-30 ni RUNTIME-30.

Pruebas incorporadas: 8 pruebas del contrato regional y una integración del CLI sobre staging actual; además se comprueba `not-present` cuando el archivo regional falta. **CI del commit que incorpora DATA-35: pendiente de ejecución.**


## DATA-35 — merge, intake regional y CI

## DATA-35 — validación posterior al merge (2026-12-02)

**Commit integrado:** `344862aae0103b2c2e7fff0085cae95a63a090b4`  
**Versión Área 2:** 0.12.86  
**PR:** [#87](https://github.com/jmpixelapp-jpg/desarrollo/pull/87)

### Evidencia de CI del commit en main

- Build/typecheck Área 1: success.
- Build/typecheck Área 2: success.
- Suite Área 1: **1131/1131**, 0 fallidas.
- Suite Área 2: **951/951**, 0 fallidas.
- Auditoría de los 30 paquetes originales, comprobación de muestras base e ingesta de recursos locales: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success. Sigue siendo evidencia técnica sintética, no corpus empírico.
- Build/typecheck Área 3: failure ajeno a DATA-35, con cuatro errores TypeScript en archivos de Área 3:
  - `3/src/narrative-document-continuity.ts:148` — TS2345, el tipo de destino se resuelve como `never`.
  - `3/src/narrative-pronoun-continuity-context.ts:63` — TS7006, parámetro `candidate` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:90` — TS7006, parámetro `c` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:100` — TS7006, parámetro `candidate` sin tipo.
- Por el fallo de compilación de Área 3, CI omite la suite e integración de esa área en estos dos workflows; no se presenta esa frontera como verificada en este commit.

### Resultado comprobable del lote regional recibido desde Área 1

- 67/67 tags regionales recibidos; 30/30 códigos base representados.
- 65 registros conservados como candidatos no registrados.
- 2 registros bloqueados: `nb-NO` y `nn-NO`; ambos omiten `languageName` y traen `scriptCodes: [null]`. Se informan ambas razones por fila; no se adivina ni corrige metadata fuente.
- Estado global: `partial-unregistered-draft`.
- La CLI no expone lemas, glosas, ejemplos ni texto fuente.

### Restricciones preservadas

Todos los registros siguen siendo borradores propios asistidos por IA, con revisión nativa/regional, derechos y privacidad pendientes; no son gold ni corpus empírico y no se integran en `manifest.resources`. `packageIntegration: false`; `gateEffect: none`.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. El siguiente trabajo continúa en adquisición/recepción y validación original por idioma/variante. No iniciar interpretación por haber recibido estos candidatos.


## 2026-12-01 — DATA-36: adquisición literal de numerales ideográficos chinos y japoneses

- **Objetivo:** recuperar spans numéricos ideográficos en las escrituras china y japonesa sin convertirlos ni interpretarlos.
- **Brecha:** el extractor numérico 0.1.0 cubría ocho bloques decimales explícitos, pero no obtenía los símbolos numéricos ideográficos habituales en zh/ja.
- **Implementación:** source-numeric-observations.ts 0.2.0 añade cjk-ideographic, conteos separados de dígitos decimales y numerales ideográficos, conteo agregado, aliases compatibles y preservación literal de offsets UTF-16. La regla solo se activa para zh/ja declarados.
- **Pruebas:** cinco casos nuevos para chino, japonés, numerales financieros, presupuesto/omisión, offsets con emoji y no extrapolación a coreano. Ejecución local aislada: TypeScript compiló; Node 22.16.0: 15/15, 0 fallidas.
- **Alcance de la ejecución:** harness aislado con stub mínimo de tipos; no es build completo, npm test de 2/ ni CI. CI del commit final pendiente de comprobación.
- **Archivos:** src/source-numeric-observations.ts; tests/source-numeric-observations.test.mjs; docs/SOURCE_NUMERIC_OBSERVATIONS-0.2.0.md; INDICE_OPERATIVO.md; package.json; ESTADO_Y_PROGRESO.md; PLAN_DE_TRABAJO.md; BITACORA_DE_DESARROLLO.md.
- **Commits del cambio:** código 77af8a9; pruebas 4bd9241; ficha ddb124b; versiones y documentación adicional posteriores en main.
- **Límites:** los numerales son candidatos literales; no hay conversión de valores, parseo de fechas ni desambiguación léxica. Puede haber falsos positivos y no se declara precisión lingüística.
- **Puertas:** RUNTIME-30, G-DATA-30 y G-EXTRACT-30 permanecen 0/30; los fixtures no son corpus gold ni humanos; interpretación continúa bloqueada.


## 2026-12-01 — DATA-37: preservación de unidades ja/th (paquete 0.12.88)

**Objetivo:** corregir dos reglas de superficie que fragmentaban texto fuente japonés y tailandés durante la obtención de unidades.

**Implementación:**
- `src/source-text-units.ts` pasa a 0.2.0 e incorpora U+30FB como conector interno japonés en secuencias contiguas.
- Los marcadores tailandeses U+0E46 (`ๆ`) y U+0E2F (`ฯ`) se mantienen unidos al tramo precedente, tanto para candidatos léxicos provisionales como para tramos no resueltos.
- Se conserva el fragmento literal y el offset UTF-16; las reglas no se aplican a otros idiomas.
- El extractor sigue sin reconocer nombres, confirmar palabras ni interpretar el significado de las marcas.

**Pruebas incorporadas:** dos pruebas japonesas (módulo directo y salida integrada de `observeNarrativeSourceSurface`) y una prueba tailandesa para ambas marcas. El resto de las pruebas existentes permanece.

**Archivos de código y documentación:** `src/source-text-units.ts`, `tests/source-text-units.test.mjs`, `package.json`, `docs/SOURCE_TEXT_UNITS-0.2.0.md`, `INDICE_OPERATIVO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora. Todos dentro de `2/`.

**Commits:** implementación `5fa54cef399a5e6cf98d842853032cecbba2108c`; índice `1c33943761ee1760f972a0d6609fd00c3efa7d65`; plan `231614bba50532f99634ab1e53200f74814ddf56`; estado `79e4dc8f67fd723e7104d965cab29cd5c667bb01`.

**Ejecución:** no se ejecutó Node/npm local. Las regresiones están añadidas pero no se declaran aprobadas; queda comprobar CI del commit exacto que contiene todo el registro.

**Límites y contadores:** corrección localizada ja/th; no equivale a soporte integral 30/30. Fixtures propias, no corpus humano ni gold. RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano recibido 0; interpretación BLOQUEADA.

**Próximo paso:** continuar adquiriendo spans de fuente por idioma/variante allí donde los marcadores ortográficos específicos aún introduzcan cortes falsos, con prueba directa e integración en la ruta del observador.


## DATA-37 — corrección detectada por CI (2026-12-01)

El primer typecheck del workflow `46798729273` detectó que el objeto de salida aún devolvía la literal de algoritmo `project-orthographic-and-provisional-lexicon-2026-11`, incompatible con el contrato actualizado a `2026-12`. Se corrigió la literal de retorno para que coincida con el tipo y el nuevo algoritmo. Commit de corrección: `97bb0f705443e9c17f3cfed9b576dc8ea3d64b46`.

El error del primer workflow queda registrado como fallo real, no se oculta. El rerun por el nuevo HEAD debe confirmar typecheck/build/tests; no se declara la corrección validada hasta obtener esos resultados.


## DATA-37 — resultados CI tras corregir expectativas obsoletas (2026-12-01)

**Snapshot probado:** `d4a99aa400d8609d8577915706bbdb499ed23db3`. Se ejecutó GitHub Actions workflow [Area 2-3 narrative integration #46798960228](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46798960228).

**Resultados propios de Carpeta 2:**
- Typecheck independiente: success.
- Build independiente: success.
- Suite `npm test --prefix 2`: **959 pruebas aprobadas, 0 fallidas**.
- Auditoría de QA sintético: **30 idiomas / 97 variantes, success**.
- Las regresiones japonesas y tailandesas de DATA-37 pasaron (tests 912–916 dentro de esa ejecución).

**Mantenimiento de pruebas incorporado:** el lote de QA DATA-36 cambió el contrato numérico: `numericCandidates` suma 291 candidatos de dígitos y 49 símbolos ideográficos adicionales (340 total), mientras `expectedDigitCandidateCount` se mantiene en 291 porque cuenta solo dígitos decimales. Se actualizaron las aserciones exactas de ambos candidatos para incluir `ideographicNumeralCount`, `numericSymbolCount` y `numericSystems`. Esto elimina expectativas anteriores al contrato 0.2.0; no añade datos productivos ni corpus.

**Fallo fuera de alcance:** el mismo workflow globaliza en failure porque el typecheck/build de Carpeta 3 falla en seis referencias de tipos dentro de `3/src/` (incluidos parámetros implícitos any y un destino tipado como never). No se modificó Carpeta 3. La integración real 2→3 queda bloqueada por ese error externo.

**Puertas y cautelas:** el éxito de suite/auditoría comprueba comportamiento técnico sobre fixtures y borradores sintéticos, no rendimiento empírico humano por variante. RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano 0; gold 0; interpretación BLOQUEADA.


## 2026-12-01 — DATA-38: preservar controles de formato invisibles (paquete 0.12.89)

**Brecha observada:** `isPunctuationCodePoint` incluía todo U+2000–U+206F, lo que trataba algunos controles Unicode invisibles como puntuación y podía introducir cortes falsos en spans RTL o con marcas de unión/dirección.

**Implementación en `src/source-text-units.ts` 0.3.0:** se excluyen los controles U+200B–U+200F, U+202A–U+202E, U+2060–U+206F y U+FEFF de la clasificación de puntuación. U+200B ZERO WIDTH SPACE se clasifica como separador explícito, conservando superficie y offsets UTF-16. ZWNJ/ZWJ y marcas direccionales/de aislamiento permanecen en las unidades, sin eliminarse ni normalizarse.

**Pruebas nuevas (3):** ZWNJ en persa y urdu por ruta integrada; LRM/RLM/WORD JOINER/bidi isolates en persa/árabe/hebreo; U+200B entre candidatos tailandeses con offsets exactos.

**Archivos:** `src/source-text-units.ts`, `tests/source-text-units.test.mjs`, `package.json`, `docs/SOURCE_TEXT_UNITS-0.3.0.md`, `INDICE_OPERATIVO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora; todos dentro de Carpeta 2.

**Commits:** implementación `3d83ffc89049f8aa351e67f9e19bce8d5a9bb3df`; índice `b2b2938b838e24cab2f76119b7c48040c14fd61e`; plan `79170f27ad26fd3211732ccd77a15360ae90cacc`; estado `c5b30c7978ebe5c1a3774b5272a0350964d847c1`; esta entrada de bitácora en un commit posterior.

**Validación:** las tres pruebas están añadidas. No se declara ejecución ni typecheck/build hasta leer CI del HEAD documental final. Son fixtures técnicos originales, no corpus humano/gold ni validación de variantes.

**Puertas sin cambio:** RUNTIME-30 0/30, G-DATA-30 0/30 y G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA. Sin dependencias ni ediciones fuera de 2/.


## DATA-38 — resultados CI y regresiones (HEAD 03d58ca1)

Se ejecutó [Area 2-3 narrative integration #46800881786](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46800881786) sobre el HEAD documental final de DATA-38.

**Resultados de Carpeta 2:** typecheck/build success; suite `npm test --prefix 2` **962/962, 0 fallidas**; regresiones nuevas 922–924 aprobadas; auditoría de QA sintético **30 idiomas / 97 variantes: success**.

**Fallo externo:** el workflow global queda en failure por typecheck/build de Carpeta 3 en archivos `3/src/`; no se modificó Carpeta 3 y la integración real 2→3 no se ejecutó. Los errores se mantienen separados de la validación de Carpeta 2.

**Naturaleza de la auditoría:** borradores asistidos por IA; `humanAuthored: false`, revisión nativa pendiente, `goldStatus: not-gold`, `empiricalStatus: non-human-empirical`, `gateEffect: none`. No es corpus humano ni gold y no aumenta las puertas oficiales.

**Contadores sin cambio:** RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA.


## 2026-12-01 — DATA-39: preservación de marcas japonesas de repetición (paquete 0.12.90)

**Brecha:** el rango U+3001–U+303F mezclaba puntuación con marcas de repetición japonesas. El extractor podía cortar `々`, `〻` y marcas verticales al separarlas del elemento repetido. Las marcas kana de repetición también podían no quedar unidas a un candidato léxico previo.

**Implementación:** `source-text-units.ts` 0.4.0 añade marcas japonesas de repetición como sufijos de la unidad precedente para `ja`: U+3005, U+303B, U+3031–U+3035, U+309D–U+309E y U+30FD–U+30FE. No expande el signo ni interpreta qué se repite; los prefijos conocidos quedan como candidatos provisionales y los desconocidos como spans sin resolver.

**Pruebas:** dos nuevas pruebas: casos `人々`, `人〻`, `人〱`, `時々`, `時ゞ`; y comprobación desde `observeNarrativeSourceSurface` para `人々`.

**Archivos:** `src/source-text-units.ts`, `tests/source-text-units.test.mjs`, `package.json`, `docs/SOURCE_TEXT_UNITS-0.4.0.md`, `INDICE_OPERATIVO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora. Todos en 2/.

**Commits:** implementación `488519ff4a36fc74c727ca00b1c2ba2a9ae30cda`; actualizaciones documentales posteriores en main.

**Validación:** pruebas escritas; typecheck/build y suite completa pendientes de CI del HEAD documental final. Fixtures propias, no corpus humano, gold ni evaluación de idioma/variante.

**Puertas:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA.


## DATA-39 — resultados CI (snapshot 5ff3df57)

Se ejecutó [Area 2-3 narrative integration #46801494731](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801494731) sobre el snapshot que ya incluía el código y pruebas DATA-39.

**Resultados de Carpeta 2:** typecheck/build success; suite **964/964 aprobadas, 0 fallidas**; las dos regresiones japonesas pasaron; auditoría de QA sintético 30 idiomas / 97 variantes success.

**Fallo externo:** el workflow global termina en failure por errores TypeScript en `3/src/`; suite e integración de Carpeta 3 omitidas. No se modificó Carpeta 3.

**Alcance:** borradores sintéticos, no corpus humano ni gold. No acredita precisión por variante. Puertas sin cambio: RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA.


## 2026-12-02 — DATA-40: perfiles ejecutables y contraste de escritura en los 30 idiomas

- **Objetivo:** dar al flujo propio de Carpeta 2 una regla consumida por runtime para cada idioma, sin depender de otra carpeta.
- **Brecha:** el extractor de unidades elegía la estrategia con tres condiciones especiales y aplicaba el resto de forma genérica; el observador no contrastaba la etiqueta declarada con las escrituras realmente vistas.
- **Implementación:** nuevo src/source-language-acquisition-profiles.ts con 30 perfiles (script esperado, dirección aproximada y estrategia de unidades). source-surface-observations.ts consulta el perfil y devuelve languageFit con estados consistent/mixed/mismatch/unverifiable/partial y avisos explícitos. source-text-units.ts consume la estrategia del perfil y devuelve languageProfileId y versión. No se modifica ni normaliza la fuente.
- **Pruebas:** las 30 muestras técnicas propias comprueban el ajuste esperado. Se agregan regresiones para etiqueta incompatible (hindi declarado con escritura árabe), mezcla árabe/latina y fuente sin letras; la suite de unidades comprueba despacho por perfil para los 30 códigos.
- **Archivos de código y prueba:** src/source-language-acquisition-profiles.ts, src/source-surface-observations.ts, src/source-text-units.ts, src/index.ts, tests/source-surface-observations.test.mjs, tests/source-text-units.test.mjs, tests/source-acquisition-gold-evaluation.test.mjs y package.json. Todo permanece en 2/.
- **Versión:** paquete 0.12.91; perfiles 0.1.0; superficie 0.6.0; unidades 0.5.0; algoritmo de unidades versionado como project-language-profiled-orthographic-and-provisional-lexicon-2026-12.
- **CI observada:** typecheck/build independiente de Carpeta 2 pasó en el commit 3141b0c1ac74fcb4762007bba5ae53c397015657. La primera suite de ese snapshot resultó 967/968 por una aserción obsoleta de sourceSurfaceVersion (esperaba 0.5.0, real 0.6.0). La aserción se corrigió en 05ff60ad3dafa1b7565d5b9fa75edc6f6bd6f5c2; la repetición está en curso, por lo que no se declara aún la suite aprobada.
- **Límites:** PROFILE-30 30/30 significa perfiles en código y consumidos por extractores; los fixtures son sintéticos y no acreditan corpus humano, dialecto ni gold. G-EXTRACT-30 empírico continúa 0/30 hasta tener fuentes autorizadas, anotación, revisión y métricas reales.
- **Dependencias:** ninguna dependencia de Carpetas 1 o 3 para desarrollar y probar 2/; no se modificó ninguna ruta fuera de 2/.

## 2026-12-02 — DATA-42: eojeol coreanos como familia de adquisición independiente

**Brecha reproducida desde el contrato:** el perfil de `ko` declaraba `space-delimited-orthographic-unit`, pero `buildUnits` solo especializaba explícitamente vietnamita y trataba el resto de unidades con espacios como token ortográfico genérico.

**Código:** `source-text-units.ts` 0.6.0 recibe la estrategia del perfil para producir `eojeol-candidate` en coreano; añade `eojeolCandidates` y `counts.eojeolCandidates`. La lista general de candidatos conserva el comportamiento compatible. El observador conjunto sube a 0.7.0.

**Pipeline de adquisición:** se añade `eojeol-candidate` a `SourceAcquisitionFamily`, al batch 0.5.0, ingesta JSONL 0.3.0 y evaluación gold 0.4.0. Los recibos cuentan spans por documento/variante; los límites de unidades marcan la nueva familia como parcial; gold compara tipo `eojeol` y spans UTF-16 exactos.

**Pruebas añadidas/actualizadas:** coreano directo e integrado; aislamiento para los otros 29 idiomas; métricas de lote; conteos de ingesta JSONL; evaluación gold exacta. Los ejemplos son fixtures técnicos propios y no corpus humano.

**Versiones:** paquete 0.12.94; unidades 0.6.0; observador conjunto 0.7.0; batch 0.5.0; JSONL 0.3.0; gold 0.4.0.

**Validación:** typecheck/build y suite completa pendientes de la CI del commit que integra código, tests y documentación. No declarar aprobado hasta observar el resultado del HEAD exacto.

**Puertas:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. No se incorporan dependencias ni recursos ajenos; todos los cambios permanecen en `2/`.

## DATA-42 — corrección tras primera CI

La primera ejecución del commit `0b2588a9d697a4eeba2c1a1184c576397493751e` detuvo typecheck de Carpeta 2 por dos literales de lista de familias sin comilla de cierre en los módulos batch y gold. Se conserva el fallo como resultado real: el typecheck no pasó y la suite no llegó a ejecutarse. Esta corrección cierra ambos literales; el nuevo HEAD debe repetir typecheck/build y suite antes de dar DATA-42 por validado.

## DATA-42 — actualización del auditor de probes coreanos

La suite ejecutada después de DATA-42 reportó dos fallos en pruebas que reutilizan `audit-assistant-generated-corpus.mjs`: el probe coreano aún exigía `orthographic-token-candidate`. Se actualiza el control para exigir simultáneamente los dos spans esperados y su clase específica `eojeol-candidate`, incluida la lista dedicada `eojeolCandidates`. No se rebaja la comprobación ni se convierte el paquete AI-assisted en corpus humano o gold.

## 2026-12-02 — DATA-43: resultados de CI y estado real de paquetes

El commit `350911c3102df485eadb6c7085c57d3f0a695d2a` quedó comprobado mediante GitHub Actions:
- typecheck/build independiente de Área 2: éxito;
- suite Área 2: 979/979 tests aprobados;
- auditor AI-assisted QA 30/97: éxito, con su exclusión del intake/gold preservada.

La integración de áreas también verificó los recursos originales: 30 idiomas con paquetes base presentes (60 recursos léxicos / 1.440 entradas y 30 recursos ortográficos / 180 muestras). La ingesta de Área 2 finalizó `partial`: 60 recursos léxicos y 30 ortográficos pendientes de revisión; 960 entradas léxicas aún en borrador no registrado como recurso aprobado; 65 candidatas regionales con 2 bloqueadas. Se conservan las cantidades como inventario observado, no como aprobación.

**Dato decisivo para la prioridad:** no se encontró corpus narrativo productivo: 0 documentos y 0 recursos de corpus. Por eso 30/30 paquetes de base no equivalen a 30/30 idiomas con datos narrativos verificados. No se aumenta ningún gate humano con muestras técnicas o borradores.

La integración completa se detuvo por sintaxis en `3/src/narrative-event-entity-linking.ts:36` al compilar Área 3, fuera de Carpeta 2. Carpeta 2 sí superó build y suite en el workflow independiente. No se tocaron archivos de `1/` ni `3/`.

**Próxima prioridad:** desarrollar el intake de documentos narrativos propios para 30 lenguas con trazabilidad y revisión nativa, sin fingir origen humano ni usar material de terceros. Interpretación sigue bloqueada hasta que adquisición y revisión estén demostradas.

## 2026-12-02 — DATA-44: métrica eojeol en el piloto 291/97

Se amplió `audit-assistant-generated-corpus.mjs` para medir `eojeolCandidateCount` por idioma, variante y total sobre los 291 borradores AI-assisted, así como en las 97 sondas. CI del HEAD `7dfc58f08912044059f4e536f9be4a37691f8bd2`: Área 2 build/typecheck correcto; 979/979 tests aprobados; auditoría QA 30/97 aprobada; 138 candidatos eojeol en los 291 textos, seis en sondas (dos por cada una de las tres variantes coreanas), cero en las otras 94 variantes.

El resultado es mecánico y solo QA. No es corpus humano/gold y no abre G-DATA-30, G-EXTRACT-30 ni interpretación. El intake narrativo productivo continúa en cero documentos; revisión nativa de recursos lingüísticos pendiente.

## 2026-12-02 — DATA-46: entrada directa de adquisición multilingüe

**Objetivo:** convertir la observación integrada existente de Área 2 en una ruta de uso directo con texto original recibido por archivo local o entrada estándar, sin depender de otra carpeta.

**Archivos nuevos:** `scripts/observe-source-text.mjs`, `tests/observe-source-text-cli.test.mjs`, `docs/DATA_46_DIRECT_SOURCE_TEXT_ACQUISITION_CLI_0.1.0.md`.

**Archivos actualizados:** `package.json` (versión 0.12.97 y comando `observe:source-text`), `INDICE_OPERATIVO.md`, `ESTADO_FASE_2_DATOS_30_IDIOMAS.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora.

**Implementación:** se añade un CLI que lee archivos UTF-8 locales o `stdin`, limita la entrada binaria a 8 MiB, rechaza UTF-8 malformado y BOM, verifica que el idioma pertenezca a los 30 códigos base y que la variante esté entre los 97 tags del registro propio. Ejecuta `observeNarrativeSourceSurface` con el perfil vigente y produce un JSON agregado con SHA-256, ajuste de escritura/dirección, conteos y estados de grafemas, estructura, unidades, citas, números y puntuación, límites y advertencias. Los spans/superficies solo se incluyen con `--include-spans`; no se escribe ni altera el manuscrito.

**Pruebas añadidas:** recorrido individual de 30 códigos base, validación individual de los 97 tags, rechazo de combinación idioma/variante ajena, privacidad agregada por defecto, inclusión explícita de spans, UTF-8 estricto y ejecución del CLI sobre archivo local. Los ejemplos son fixtures sintéticos de QA, nunca corpus humano ni gold.

**Verificación:** se incorporaron pruebas automatizadas, pero no se ejecutó una suite local desde esta sesión. La ejecución de GitHub Actions asociada al push de DATA-46 debe consultarse en el HEAD resultante; no se declara aprobada hasta verificar el resultado final. No afirmar que el CLI procesa 97 variantes con reglas regionales propias: el catálogo valida sus tags, mientras el extractor sigue usando el perfil de idioma base (`base-language-rules-only`).

**Procedencia y puertas:** no se añadieron datos de terceros, paquetes funcionales, modelos, servicios ni APIs. No se generó contenido de corpus; el número de documentos humanos recibidos continúa en 0. PROFILE-30 no aumenta; G-DATA-30 y G-EXTRACT-30 permanecen 0/30 y la interpretación sigue BLOQUEADA.

**Secuencia de commits del cambio:** CLI inicial `456e5b70f9bb781810253cd7995ca32ba243de79`; suite nueva `52fd11f40e183162538a5486048e6f5bfeba783a`; ajuste de privacidad/imports `56a2219d0763a385f6270626e01dd639f7bdd901`; comando y versión `b34f04b7dd1bdacc0cd6f6793aefddff28520a38`; documentación técnica `8f32e5ed93bcb0f8a14f0e393b360b0c232dcf2c`.

## 2026-12-02 — DATA-47: importador local de corpus original JSONL

Se creó `scripts/ingest-source-corpus-jsonl.mjs` y su comando `ingest:source-corpus-jsonl`. La entrada consiste en un manifiesto JSON local y un archivo JSONL original o stdin. El CLI valida el catálogo de Área 2 (30 códigos/97 tags), exige la lista completa de variantes objetivo para el idioma, valida que el recurso y documentos pertenecen a ese alcance, calcula SHA-256/byteLength desde los bytes reales y decodifica UTF-8 estricto. El importador procesa cada documento con la API propia `ingestSourceCorpusJsonlResource`.

Controles incluidos: formato, archivos regulares, límites de tamaño, campos exactos, family literary/dialogue, referencias de origen original del proyecto, derechos y privacidad aprobados, source/owner/genre, script/direction, variantes, particiones, unicidad y recibos sin contenido. El modo de revisión pending se mantiene como pending. Una revisión declarada approved se reporta como caller-attested-not-authenticated; el CLI no verifica identidades o firmas. La ruta no permite gold-evaluation ni inventa anotaciones.

Se añadieron pruebas de fixtures sintéticos de 30 idiomas (3 documentos con 3 fuentes, 2 titulares, 2 géneros y particiones development/validation/test), validación negativa de variantes y origen de terceros, UTF-8/BOM, privacidad del recibo, ejecución de archivo y no sobrescritura. Los fixtures solo son QA, nunca corpus humano/gold.

Actualizaciones: `package.json` pasa a 0.12.98; `INDICE_OPERATIVO.md`, `ESTADO_FASE_2_DATOS_30_IDIOMAS.md`, `ESTADO_Y_PROGRESO.md`, `INSTRUCCIONES_IA.md` y esta bitácora registran DATA-47. No se escribieron datos de corpus en Git ni en staging. El informe no persiste documentos; el archivo original sigue bajo control local del responsable.

**Pendiente de CI:** typecheck/build y suite completa de Carpeta 2 deben aprobarse para el HEAD con DATA-47. Mantener gates G-DATA-30 0/30 y G-EXTRACT-30 0/30; no declarar cobertura empírica ni desbloquear interpretación.

## 2026-12-02 — DATA-47: verificación CI del importador JSONL

Ejecución GitHub Actions [46810475320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810475320), snapshot `9eceb498dec9ddc5f1725e9510cc21bd765e412e`:
- Typecheck y build de Carpeta 2: success.
- Suite completa de Carpeta 2: 992/992 pass, 0 fail, 0 cancelled, 0 skipped.
- Auditoría del piloto QA asistido 30 idiomas / 97 variantes: success.
- Test DATA-47 recorrió lotes JSONL de los 30 idiomas, verificó estructura, privacidad del informe, y controles negativos. Son datos sintéticos de QA.

El workflow total terminó failure por un error de sintaxis independiente en Carpeta 3: `3/src/narrative-event-entity-linking.ts:38`, TS1127 Invalid character. No se tocó Carpeta 3. Esta fase de integración fallida no cambia que el build y suite de Carpeta 2 hayan aprobado de forma independiente.

No hubo corpus humano nuevo ni se aprobaron recursos productivos: G-DATA-30 0/30, G-EXTRACT-30 0/30, interpretación BLOQUEADA.

## 2026-12-02 — DATA-47.1: recepción persistente en los slots privados

Se conectó el CLI de ingesta JSONL al workspace creado por `prepare:original-intake`. Nuevo flag `--store-private-intake` y opción `--workspace`. Se valida el plan local 30/97/194, el tag/base/familia, la plantilla canónica y las rutas; exige `resource.variantTags` con solo el tag de ese slot y `relativePath=corpora/<tag>/<family>.jsonl). Requiere `documents.jsonl` vacío y `resource.json` inexistente. Escribe el metadata JSON y los bytes exactos de la entrada con permiso privado, sincroniza, evita sobrescritura y lanza `auditOriginalSourceIntake` para entregar estado del slot. El modo por defecto sigue siendo report-only. Ningún manuscrito se guarda en Git ni aparece en el recibo.

La prueba de extremo a extremo crea un workspace temporal de 194 slots, importa 3 documentos QA originales de una sola variante, verifica igualdad byte a byte, hash, resource.json, estado pending-human-review, 1 slot recibido y 0 autorización de producto; repite la escritura y comprueba que se rechaza sin alterar el contenido.

La matriz de adquisición técnica ahora procesa los 97 tags completos (tres documentos sintéticos por variante), junto con los 30 códigos base. No es corpus humano ni gold.

**CI:** ejecución [46811599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811599466), snapshot `f98180c56361efc4a8d442093a570cc169d723bd`: typecheck/build Área 2 success, 993/993 pass, audit 30/97 success. La integración global falla por TS1127 en Carpeta 3; no se modificó. Los gates productivos siguen 0/30.

## 2026-12-02 — revalidación de Área 2 después de cambios concurrentes

Workflow [46811853566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811853566), HEAD `c89e4de91f329f5c1624a43b6fd80adfb8e6ba39`: Área 2 volvió a pasar typecheck/build y **993/993 tests**; auditoría QA 30/97 correcta. La integración externa falló en typecheck de Área 3 con errores TS2345/TS7006/TS2322 en módulos document/pronoun continuity. Área 3 permaneció fuera del alcance y no fue modificada. G-DATA-30/G-EXTRACT-30 siguen 0/30; los fixtures 30/97 son sintéticos.

## 2026-12-02 — DATA-48: adquisición consciente de variantes

Se añadió `src/source-language-variant-acquisition.ts`, exportado desde `src/index.ts`. La resolución identifica subtag de idioma, escritura ISO 15924, región, alias y tipo de variante. La evaluación añade métricas de caracteres contrastivos simplificados/tradicionales para ocho tags de chino. El conjunto interno es limitado y no altera texto, no convierte, no pretende cubrir toda la norma ni introduce diccionarios o contenidos externos.

Los otros 89 tags se marcan honestamente como `base-language-rules-only` / `not-profiled`; los tags base son `not-applicable`; `nb` y `nn` se registran como aliases de `no`. La entrada DATA-46 informa perfil y evaluación del texto individual; DATA-47 entrega una evaluación por documento en el informe JSONL sin incluir el manuscrito.

Pruebas nuevas: matriz de 97 tags, ocho tags chinos especializados, concordancia, discordancia, mezcla, muestras no discriminantes, fallback de variantes regionales, alias noruegos, validación de tag e integración CLI/privacidad. Los fixtures son sintéticos y no son corpus humano/gold.

**Estado CI:** pendiente para el HEAD final con todos los tests y documentación de DATA-48. Mantener las puertas empíricas G-DATA-30 y G-EXTRACT-30 en 0/30; no se recibió corpus humano nuevo.

## 2026-12-02 — CI DATA-48: Área 2 aprobada independientemente

Run [46812872924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46812872924), snapshot `21790bc647197312712e937a57f3470ce7d2ac1e`: typecheck/build `2/` success; suite `2/` success; auditoría QA 30/97 success. El workflow global terminó failure por suite de Área 3 e integración 2–3. No se modificó `3/`. Los resultados de QA son sintéticos; no aumentan puertas de corpus humano.

## 2026-12-02 — revalidación DATA-48 en paquete 0.13.0

### Revalidación final DATA-48 — paquete 0.13.0

Ejecución GitHub Actions [46813032989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46813032989), snapshot `c5ac80f8b9a4bead15b5d44a1ed453ec7c66927c`:
- Carpeta 2 typecheck/build: success.
- Carpeta 2 suite completa: success.
- Auditoría QA 30 idiomas / 97 variantes: success.

La ejecución global terminó failure en la suite de Carpeta 3 y en la integración 2–3. La validación aquí reportada es independiente y corresponde a Carpeta 2; no se modificó Carpeta 3. No hay nuevo corpus humano productivo y las puertas G-DATA-30 / G-EXTRACT-30 permanecen 0/30.

## 2026-12-02 — DATA-49: señales ortográficas candidatas por idioma base

Se creó `src/source-language-orthographic-evidence.ts`, con 30 perfiles. 16 idiomas disponen de sets de grafemas candidatos (incluyendo cautelas para familias compartidas) y 14 permanecen en perfil de escritura sin marcadores candidatos. Cada evaluación cuenta marcadores, lista los marcadores observados y explica sus límites; no devuelve el texto completo ni spans.

El resultado se enlazó dentro de `baseLanguageOrthographicEvidence` de DATA-48, lo que lo propaga a los recibos DATA-46/47 sin exponer contenido literal. Se añadieron pruebas por todos los 30 idiomas, presencia/ausencia, repetición, script-only, integración por variante y preservación de formas Unicode sin normalización. Fixtures sintéticos únicamente.

`package.json` pasa a 0.14.0. Documento técnico: `docs/DATA_49_ORTHOGRAPHIC_ACQUISITION_EVIDENCE_0.1.0.md`. Pendiente la confirmación de CI del HEAD final. No cambia G-DATA-30/G-EXTRACT-30 ni el bloqueo de interpretación.

## 2026-12-02 — DATA-50: comparación Unicode canónica sin reescritura

Se amplió DATA-49 para comparar temporalmente candidatos mediante NFC, reduciendo falsos negativos entre formas precompuestas y descompuestas. El motor no modifica ni guarda el contenido normalizado, conserva los bytes/hash/JSONL originales y devuelve solo puntos de código numéricos de coincidencias. Se añadió prueba de `niño` precompuesto frente a `nin\u0303o` descompuesto; la segunda entrada sigue intacta y ambas producen U+00F1.

CI HEAD `c3953663cafeb7219064854027ed33f4bff88e40`, run [46814142641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46814142641): build/typecheck de Carpeta 2 success, suite completa de Carpeta 2 success y auditoría QA 30/97 success. No modifica corpus humano ni gates; DATA-G-DATA y G-EXTRACT permanecen 0/30.

## 2026-12-02 — DATA-50 validado: NFC temporal y preservación de originales

DATA-50 compara los grafemas candidatos con una vista NFC efímera para reconocer tanto la letra precompuesta como su secuencia canónicamente equivalente. La fuente no se normaliza ni modifica: bytes, SHA-256, JSONL, offsets y staging permanecen iguales. Se devuelven puntos de código numéricos, no glifos ni fragmentos.

La suite comprueba `niño` frente a `nin\u0303o`, verifica misma señal U+00F1 y preservación de la cadena descompuesta; las pruebas de DATA-49 cubren 30 perfiles, 16 sets candidatos y 14 script-only.

**CI HEAD:** `3ce8c5321d646dc40b227c055b0eb69057c90fc5`. Run [46814280229](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46814280229) terminó success, incluyendo build/typecheck y suite de Carpeta 2, auditoría QA 30/97, build/typecheck y suite de Carpeta 3, e integración 2–3.

No hubo corpus humano productivo nuevo ni cambios en gates; G-DATA-30 y G-EXTRACT-30 siguen 0/30.


## 2026-12-02 — DATA-51: reporte operativo de brechas de adquisición original

**Objetivo:** hacer que la auditoría del workspace privado sea una cola accionable para conseguir y completar datos originales en las 30 lenguas, sin crear corpus ni confundir los 97 tags con soporte regional empírico.

**Archivos nuevos:** `scripts/report-original-source-coverage.mjs`, `tests/report-original-source-coverage.test.mjs`, `docs/DATA_51_ORIGINAL_SOURCE_ACQUISITION_COVERAGE_REPORT_0.1.0.md`.

**Archivos actualizados:** `package.json` (0.16.0 y `report:original-coverage`), `INDICE_OPERATIVO.md`, `ESTADO_FASE_2_DATOS_30_IDIOMAS.md`, `ESTADO_Y_PROGRESO.md`, `INSTRUCCIONES_IA.md` y esta bitácora.

**Implementación:** nuevo CLI que consume `auditOriginalSourceIntake`, reconstruye los 30 idiomas, 97 variantes y 194 slots independientes de literatura/diálogo, y entrega por slot estado, documentos observados, mínimo estructural, requisitos pendientes y siguiente acción. Exporta Markdown, JSON y TSV; la salida a archivo es exclusiva, modo privado y no sobrescribe. La proyección excluye texto, IDs internos, hashes y metadatos de personas. No crea, modifica ni aprueba documentos del staging.

**Pruebas añadidas:** workspace temporal con todos los 194 slots vacíos; presencia de las 30 lenguas y 97 variantes; dos familias por variante; 194 filas TSV; informe Markdown; diferenciación de una familia recibida/pending-human-review frente a la otra no recibida; rechazo de cobertura incompleta y slot duplicado; validación de argumentos, salida privada y rechazo de sobrescritura. Todos los datos de la prueba son fixtures temporales sintéticos.

**Validación:** no se ejecutó la suite local desde esta sesión. GitHub Actions sí confirmó el HEAD `b23e53a6f09327ed1151cd305cca671f197667a3` en la ejecución [46816674139](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816674139): workflow Área 2–3 success; typecheck/build de `2/` success; suite `2/` **1.013/1.013 pass, 0 fail**; auditoría QA 30/97 success; suite `3/` 1.556/1.556 pass; integración real 2→3 16/16 pass. Los cuatro tests nuevos de DATA-51 aparecen aprobados dentro de la suite de `2/`.

**Límite:** DATA-51 no obtiene por sí mismo ningún documento original; solo identifica las brechas reales en el workspace que se audite. La cobertura humana no aumenta. G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación BLOQUEADA. No se han incorporado contenidos de terceros, paquetes externos ni cambios fuera de `2/`.

## 2026-12-02 — DATA-52: adquisición de superficie integrada en DAG

**Objetivo:** cerrar el recorrido runtime que faltaba para que los observadores de superficie no fueran solo APIs directas, sino una operación invocable por el planificador/ejecutor de Área 2 para los 30 idiomas base.

**Implementación nueva:** `src/source-surface-acquisition-handler.ts` y `tests/source-surface-acquisition-handler.test.mjs`; ficha técnica `docs/DATA_52_DAG_SOURCE_SURFACE_ACQUISITION_30_LANGUAGES_0.1.0.md`.

**Integración:** `extractor-registry.ts` registra `source-surface-acquisition`, `built-in-handlers.ts` publica el handler nativo, `execution-planner.ts` declara scopes de entrada/salida, `index.ts` exporta la capacidad y `adapter.ts` anuncia las siete capacidades, el contrato fuente y la operación pública. `package.json` pasa a 0.17.0. Se conservó sin cambios `EngineLanguage = es | pt | en | und`; DATA-52 usa un snapshot específico de adquisición con idioma base y tag BCP 47 declarados. Ningún archivo fuera de `2/` se editó en esta entrega.

**Comportamiento:** exige snapshots caller-supplied que coincidan exactamente con proyecto, documento, revisión y orden del plan; valida 30 códigos, tag BCP 47, campos, IDs únicos y límites. Ejecuta las capas de escritura/dirección, rangos, grafemas, estructura, unidades, citas, números y puntuación. Publica por documento spans UTF-16, perfil base, evaluación de variante, completo/parcial, warnings, omissions y rango pendiente. La cancelación que deja documentos sin procesar no produce un artefacto completo.

**Pruebas específicas:** 30 muestras de idioma base en una ejecución DAG con comprobación individual por perfil, escrituras observadas compatibles, dirección, estrategia de unidades, reconstrucción literal, grafemas/estructura/citas/números/puntuación; variante `zh-Hant-TW` y fallback regional `es-MX`; rechazo de idioma/tag cruzado, revisión ajena, duplicados; presupuesto parcial con rango UTF-16; descriptor/artefactos registrados. El perfil japonés fue afinado correctamente: la muestra no necesita contener todos los scripts permitidos, sino que la escritura observada debe ser compatible con el perfil.

**CI exacta:** HEAD de código `40ec48c16b009675a95efe5e849bf936deb0fabb`; [workflow Área 2–3 46819483897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819483897) `success`. Typecheck/build de `2/` y `3/` success; suite `2/` **1.019/1.019 pass, 0 fail**; auditoría QA 30 idiomas/97 tags success; suite `3/` **1.559/1.559 pass, 0 fail**; integración real 2→3 **16/16 pass**. Los subtests DATA-52 son 937–941 y todos pasaron. La suite general confirma que los tests heredados de versiones/capacidades del registro también quedaron sincronizados.

**Documentación sincronizada:** `INDICE_OPERATIVO.md`, `ESTADO_Y_PROGRESO.md`, `ESTADO_FASE_2_DATOS_30_IDIOMAS.md`, `PLAN_DE_TRABAJO.md`, `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`, `INSTRUCCIONES_IA.md` y ficha técnica DATA-52.

**Alcance y límites:** RUNTIME-30 queda 30/30 para la ruta técnica de adquisición superficial en códigos base. No equivale a 97 variantes regionales especializadas ni a extracción semántica integral. Ocho tags chinos tienen contraste limitado simplificado/tradicional; el resto de variantes regionales mantiene fallback explícito. Los tests usan fixtures sintéticas. G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano/gold acreditado 0; interpretación BLOQUEADA.

**Próximo paso P0:** utilizar DATA-47/intake privado para recibir originales escritos por el proyecto, diferenciados por variante y familia; procesarlos por DATA-52; resolver las brechas que aparezcan en muestras auténticas; preparar revisión competente y gold antes de mover G-EXTRACT-30. No generar corpus ficticio ni sumar datos QA.


## 2026-12-02 — DATA-53: creación y preparación de escritos en los 30 idiomas

- **Objetivo:** entregar datos escritos originales tangibles para DATA-30 y procesarlos en el programa, sin esperar corpus humano certificado.
- **Contenido:** 60 escritos en `data/original-written-corpus-30/written-corpus-30.jsonl`: 30 piezas narrativas y 30 diálogos, dos por idioma base. Composición directa en cada idioma; ninguna semilla traducida, ningún cuerpo duplicado entre los 60 registros.
- **Procedencia:** contenido original del proyecto creado con asistencia de IA. Se conserva `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`. No se presenta como texto humano ni gold; esto no bloquea su uso como datos propios de desarrollo.
- **Código:** `scripts/prepare-written-corpus-30.mjs` valida esquema, IDs, fuentes, cobertura 30/30, balance de familias, UTF-8 y unicidad; después llama a `acquireSourceText` para cada texto. El reporte excluye manuscritos y spans literales.
- **Pruebas añadidas:** `tests/written-corpus-30.test.mjs` verifica cobertura, dos familias por idioma, IDs/textos únicos y ejecución integrada de los 60 escritos. El build/suite deben confirmarse en CI tras esta entrega; no se declara éxito antes del resultado.
- **Comando:** `npm --prefix 2 run prepare:written-corpus-30`.
- **Documentación:** ficha DATA-53, README, estado de Fase 2, estado general y prioridad P0.
- **Siguiente avance:** ampliar lotes con distintos géneros y longitudes en todos los idiomas, revisar resultados por idioma y mejorar los extractores donde aparezcan parciales. No esperar certificación humana ni convertir la sesión en documentación únicamente.


### DATA-53 — cierre de validación automatizada (2026-12-02)

- Run [46822239354](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822239354), sobre el lote y el test que emite métricas agregadas.
- Resultado: 30 idiomas, 60 documentos y 60 cuerpos únicos; 30 narrativos y 30 dialogales.
- `prepareWrittenCorpus30` procesó los 60 por `acquireSourceText`: 60 completos, 0 parciales, 12.252 unidades de texto agregadas, 0 mismatches de escritura y 0 mismatches de dirección.
- Suite Área 2: 1.021/1.021 pass; typecheck/build Área 2: success; auditoría QA 30/97: success.
- El workflow general aparece failure debido al typecheck/build de Área 3; no se atribuye ese fallo al paquete 2 ni se modificó la carpeta 3.
- La clasificación de origen asistido por IA se mantiene; no se afirma autoría humana ni estado gold. La salida agregada no exporta contenido fuente ni spans literales.
- Siguiente tarea: aumentar el corpus por cada idioma a más longitudes y géneros, y usar los resultados por idioma para encontrar y corregir límites específicos de adquisición.


## 2026-12-02 — DATA-54: expansión del corpus original a cuatro géneros

- **Objetivo:** ampliar los escritos reales de desarrollo propios en los 30 idiomas, sin depender de textos humanos certificados.
- **Contenido añadido:** 60 nuevos textos, uno de descripción y uno de correspondencia por idioma; corpus total 120 documentos únicos, cuatro géneros por cada uno de los 30 códigos base.
- **Composición:** cada texto se elaboró directamente en su idioma declarado. No hay semilla común traducida ni duplicación de textos. No se incorporó material de terceros.
- **Código:** el procesador valida cuatro géneros obligatorios por idioma y su familia correspondiente, luego ejecuta los 120 por `acquireSourceText`; el informe expone contadores por género y señales por documento.
- **Pruebas:** la suite comprueba 120 IDs/textos únicos, distribución 30 por género, cuatro documentos por idioma, procedencia declarada y procesamiento completo sin mismatch.
- **Archivos principales:** `data/original-written-corpus-30/written-corpus-30.jsonl`, `registry.json`, `README.md`, `scripts/prepare-written-corpus-30.mjs`, `tests/written-corpus-30.test.mjs`, `docs/DATA_54_FOUR_GENRE_WRITTEN_CORPUS_30.md`, matriz, plan y package 0.19.0.
- **CI:** pendiente de comprobación a la hora de escribir esta entrada. Se actualizará esta bitácora con el resultado exacto, sin anticipar éxito.
- **Próximo trabajo:** verificar el lote ampliado y después empezar corpus con variantes originales independientes (97 tags), manteniendo la separación de idiomas y sin reusar traducciones.



### DATA-54 — cierre de la validación automatizada

Run [46823591743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46823591743) confirmó 30/30 idiomas; 120/120 documentos y textos únicos; 30 por género (prosa, diálogo, descripción, carta); 120 completas y 0 parciales; 22.530 unidades de texto procesadas; 0 mismatches de escritura y 0 de dirección. Typecheck/build de Área 2: success. Suite Área 2: 1.021/1.021 pass. Auditoría QA 30/97: success. El workflow global falló por el build de Área 3; no se modificó esa carpeta. El siguiente trabajo es iniciar los escritos independientes para los 97 tags regionales.



## 2026-12-02 — DATA-55: adquisición de muestras para los 97 tags

- **Objetivo:** ampliar DATA-30 desde los 30 códigos base a todos los 97 tags del catálogo, sin reetiquetar textos base ni traducir una semilla común.
- **Datos:** 67 escenas nuevas, una por cada tag regional adicional. Total actual: 187 escritos únicos; 120 base (cuatro géneros por idioma) + 67 de variante.
- **Validación:** el ejecutor importa el catálogo local y comprueba la relación base↔tag, cuatro géneros por código base y una escena independiente por tag adicional. Los alias noruegos nb y nn se verifican por el catálogo, no por prefijos asumidos.
- **Resultado CI 46824257164:** 97/97 tags con muestra, 187/187 extracciones completas, 0 parciales, 32.670 unidades procesadas, 0 mismatches de escritura/dirección, Área 2 1.021/1.021 tests pass, typecheck/build y auditoría QA 30/97 success. El workflow global falla por el build independiente de Área 3; no se modificó esa carpeta.
- **Límite:** el estado significa muestra presente y procesada; no certifica dialecto, naturalidad ni cobertura gramatical integral.
- **Siguiente prioridad:** producir más géneros y longitudes por cada uno de los 67 tags adicionales, y especializar la adquisición regional con evidencia de esas muestras.



## 2026-12-02 — DATA-57: cuatro géneros por cada tag del catálogo

- **Objetivo:** dar a todas las 97 variantes la misma variedad de géneros que los 30 idiomas base.
- **Contenido añadido:** 134 escritos, una descripción y una carta/correspondencia para cada una de las 67 variantes regionales adicionales.
- **Corpus:** 388 escritos únicos (120 base + 268 regionales). Cada tag tiene exactamente cuatro tipos: prosa/escena, diálogo, descripción y carta.
- **Composición:** se redactó cada pieza directamente para el idioma/tag declarado; no se reetiquetó un texto base ni se tradujo una semilla común.
- **Implementación:** el runner permite y exige los cuatro géneros por tag y procesa cada documento por `acquireSourceText`. Se actualizó el registro, el README, la matriz y el test integrado.
- **Pruebas:** el test comprueba 388 registros, IDs/fuentes/cuerpos únicos, cuatro géneros por cada tag y resultado del observador para cada documento.
- **CI:** pendiente en el momento de esta entrada. La bitácora se actualizará con cifras medidas, sin anticipar éxito.
- **Próximo trabajo:** verificar la extracción de 388 escritos y ampliar la longitud/cantidad de documentos por variante con contrastes más profundos.


### DATA-57 — validación CI cerrada

Run [46825550617](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825550617) confirmó 30/30 idiomas base, 97/97 tags, 388/388 escritos únicos, 120 documentos base y 268 regionales; cuatro géneros por tag; 388 completos, 0 parciales, 63.046 unidades y 0 mismatches de escritura/dirección. Typecheck/build Área 2: success; suite Área 2: 1.021/1.021 pass; auditoría QA: success. El workflow general falla en la compilación independiente de Área 3, fuera de alcance.



### DATA-58 — cierre CI de la narración extendida

Run [46826376782](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46826376782) confirmó 418/418 textos únicos completos: 30 idiomas, 97 tags, 150 base, 268 regionales, 87.128 unidades, 0 parciales y 0 mismatches de escritura/dirección. Suite Área 2 1.021/1.021 pass, typecheck/build y auditoría QA success. El workflow general aparece failure por el build independiente de Área 3; no se modificó esa carpeta.


## 2026-12-02 — DATA-60: profundidad real en las 97 narraciones

- **Hallazgo:** DATA-59 contabilizaba 97 textos long-form, pero los 67 regionales tenían un solo párrafo. La etiqueta de género no demostraba longitud estructural.
- **Producción:** se compusieron dos párrafos propios para cada una de las 67 variantes; las 30 narraciones base conservan sus tres párrafos. Total: 97 narraciones de tres párrafos y 134 párrafos regionales nuevos.
- **Integridad:** 485 registros y cuerpos únicos; IDs estables; revisión incrementada a 1 en los 67 documentos editados.
- **Código:** el ejecutor ahora exige cinco documentos por cada tag y reporta `paragraphCount` por documento y `longFormStructure` en el resumen.
- **Pruebas:** se corrigió el conteo agregado regional de cuatro a cinco y se añadieron aserciones para tres párrafos en las 97 narraciones.
- **Registro y paquete:** se corrigió `documentsPerLanguage: 4` a `documentsPerTag: 5`; versión 0.25.0.
- **CI DATA-59:** run [46827030920](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46827030920) dejó typecheck/build de Área 2 en success y auditoría QA success, pero falló los dos tests DATA-59 por las expectativas regionales antiguas. El typecheck de Área 3 falló por separado; no se modificó esa carpeta.
- **CI DATA-60:** pendiente al registrar esta entrada. No se declaran 485 extracciones completas hasta confirmar ejecución real.
- **Procedencia:** escritos originales asistidos por IA; no humanos, no gold y sin contenido de terceros. Sin efecto sobre G-DATA-30/G-EXTRACT-30.


### DATA-60 — resultado CI medido

Run [46828799383](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46828799383), HEAD `366240bd787b972ac66dced69619b249e328f063):
- **Adquisición:** 30 idiomas / 97 variantes; 485 documentos únicos (150 base + 335 regionales); 485 completos; 0 parciales; 142.271 unidades procesadas; 0 mismatches de script y 0 mismatches de dirección.
- **Área 2:** typecheck/build success; suite **1.021/1.021 pass, 0 fail**; auditoría QA 30/97 success.
- **Workflow general:** failure por el typecheck/build independiente de Área 3. Por la dependencia del workflow, tests de Área 3 e integración 2→3 quedaron skipped. Ningún archivo de Área 3 fue editado en DATA-60.
- **Conclusión de alcance:** adquisición técnica de los 485 documentos confirmada en Área 2. La clasificación de autoría sigue AI-assisted original/no humano/no gold; no se afirma certificación dialectal ni comprensión narrativa integral. Gates sin cambios.


## 2026-12-02 — DATA-61: segundo diálogo original en los 97 tags

- **Objetivo:** aumentar la muestra dialogal por idioma y variante con contenido propio y procesarla mediante el observador de Área 2.
- **Contenido:** 97 diálogos nuevos, uno para cada tag (30 base y 67 regionales), escritos de forma independiente para cada idioma/variante. Se añadieron 30 registros `original-dialogue-2` y 67 `original-variant-dialogue-2`.
- **Corpus:** 582 escritos únicos (180 base + 402 regionales); 388 de familia literaria y 194 dialogales; seis documentos por cada uno de los 97 tags.
- **Código:** DATA-30 pasa a exigir 582 documentos y seis por tag; el reporte incluye `dialogueStructure` con mínimo/máximo/promedio y 97 tags con dos diálogos.
- **Pruebas:** se amplía la prueba de cobertura a dos diálogos por tag, seis géneros/documentos por tag, 582 IDs/fuentes/textos únicos y 582 recorridos del observador. Se conservan las comprobaciones de 97 narraciones largas de tres párrafos.
- **Paquete:** 0.26.0. **CI:** pendiente de medición; no anticipar éxito.
- **Procedencia:** assistant-generated original project writing, no humana/no gold, sin contenido de terceros. Los nuevos textos no certifican dialecto, naturalidad ni atribución dialogal semántica. Gates e interpretación no cambian.


### DATA-61 — resultado CI medido

Run [46830178224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830178224):
- **Adquisición:** 30 idiomas / 97 variantes; 582 textos únicos, 180 base + 402 regionales; 582 completos; 0 parciales; 159.899 unidades; 0 mismatches de script y 0 de dirección.
- **Cobertura dialogal:** 194 diálogos en total; dos documentos por cada uno de los 97 tags.
- **Área 2:** typecheck/build success; suite **1.021/1.021 pass, 0 fail**; auditoría QA 30/97 success.
- **Workflow general:** failure por el typecheck/build independiente de Área 3; por esa dependencia, tests de Área 3 e integración 2→3 quedan skipped. Área 3 no fue modificada.
- **Conclusión:** procesamiento técnico del corpus DATA-61 confirmado en Área 2. No constituye certificación humana, dialectal, gold ni validación semántica de atribución de hablantes.


## 2026-12-02 — DATA-62: regresión de presupuesto por tag

- Se añadió un caso integrado en `tests/written-corpus-30.test.mjs` para las 97 narraciones largas.
- Ejecuta `acquireSourceText` con `maxCodePoints: 32` y requiere parcialidad explícita, offset UTF-16 coherente, cola literal hasta el final y reporte aggregate-only.
- Comprueba que el límite no corte un par sustituto UTF-16, que `processedTextUnits` sea el inicio exacto de la cola y que no se exponga el cuerpo fuente.
- El test usa los escritos y variantes locales existentes; no incorpora textos nuevos ni terceros.
- Paquete 0.27.0. CI pendiente de resultado medido.


### DATA-62 — resultado CI medido

Run [46830680276](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830680276), snapshot de CI `77d6c5f2dba46f8d7e09f6cacffe0fabd33d43f8`:
- **Área 2:** typecheck/build success.
- **Suite:** 1.022/1.022 pass, 0 fail.
- **QA:** auditoría de 30 idiomas / 97 variantes success.
- **Regresión DATA-62:** 97/97 narraciones largas ejecutadas con `maxCodePoints: 32`; todas conservaron parcialidad explícita, offsets UTF-16, cola exacta hasta el final y reporte aggregate-only; no se cortó ningún par sustituto.
- **Datos generales procesados en el mismo run:** 582/582 escritos completos, 0 parciales, 159.899 unidades, 0 mismatches de escritura/dirección.
- **Workflow global:** failure por el build independiente de Área 3. Suite de Área 3 e integración 2→3 quedaron skipped por esa dependencia. No se modificó Área 3.

Conclusión: el manejo conjunto de presupuesto reducido y cola se verifica sobre cada una de las 97 narraciones largas. No equivale a cobertura integral de todos los límites/capas ni a certificación lingüística.


## 2026-12-02 — DATA-63: presupuestos independientes de seis capas por tag

- Se añadió una prueba integrada en tests/written-corpus-30.test.mjs que toma las 97 narraciones long-form originales, una por cada tag.
- Por tag ejecuta seis límites: grafemas (maxGraphemes: 3), unidades (maxUnits: 2), estructura (maxItems: 2), citas (maxQuoteMarks: 2), números (maxCandidates: 2) y puntuación (maxMarks: 1).
- Total: 582 comprobaciones de presupuesto. Cada una exige partial, unprocessedRange no vacío, processedTextUnits igual a unprocessedRange.start, final UTF-16 igual al largo original y cola literal recuperable.
- Se reutiliza el corpus propio para las narraciones; los pequeños textos técnicos de comillas/números/puntuación solo activan los presupuestos de esas capas y no son muestras añadidas al corpus.
- Paquete 0.28.0. CI pendiente de resultado medido.


### DATA-63 — cierre CI de seis presupuestos independientes por tag

Run [46832128230](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832128230), snapshot `6f86cdb4d75f97c8593b6c190dd9f1e86fa7e062`:
- Seis capas × 97 tags = **582/582 comprobaciones pass**: grafemas, unidades, estructura, comillas, números y puntuación.
- Typecheck/build Área 2: success; suite Área 2: **1.023/1.023 pass, 0 fail**.
- Auditoría QA: 30 idiomas / 97 variantes success.
- Adquisición del lote en el mismo run: 582/582 documentos completos, 0 parciales, 159.899 unidades y 0 mismatches de escritura/dirección.
- Workflow general: failure por el build independiente de Área 3; sus tests y la integración 2→3 quedaron skipped. No se modificó Área 3.

La prueba confirma comportamiento de presupuesto/cola, no calidad lingüística, cobertura dialectal exhaustiva ni estado gold.

## 2026-12-02 — DATA-64: segunda narración corta original en los 97 tags

- **Objetivo:** aumentar la muestra narrativa breve por idioma y variante, incorporando datos propios que atraviesen la adquisición integrada.
- **Producción:** 97 relatos únicos, uno por cada tag del catálogo (30 base y 67 regionales), compuestos directamente para su idioma/variante declarada, sin semilla común ni traducción cruzada. Extensión: 47–207 puntos de código.
- **Corpus:** 679 escritos únicos: 210 base + 469 regionales; siete documentos por tag. Familia literaria: 485; familia dialogal: 194.
- **Archivos de datos:** se añadió `data/original-written-corpus-30/written-corpus-30-data64.jsonl` como segundo shard; no se reescribió el corpus original de 582 entradas.
- **Código:** `prepare-written-corpus-30.mjs` carga los dos shards, reconoce géneros de segunda narración corta y exige siete documentos por tag; el reporte añade `shortProseStructure`.
- **Pruebas:** cobertura de 97/97 tags, unicidad de IDs/source IDs/textos, familia/género y procedencia; la prueba integrada y las regresiones de presupuestos se actualizan para leer ambos shards.
- **Documentación:** ficha DATA-64, README, registro, prioridad P0, instrucciones de IA, plan y estado de fase.
- **Versión:** paquete 0.29.0.
- **Publicación:** el shard nuevo fue publicado en `main` antes de la conexión del ejecutor; la implementación y la documentación se publicaron en commits secuenciales dentro de `2/`.
- **Validación:** CI pendiente; typecheck/build y suite completa aún no declarados para DATA-64.
- **Procedencia:** creación original asistida por IA, no humana/no gold y sin terceros. No incrementa gates humanos/gold ni certifica dialectos. No se modificó nada fuera de `2/`.

### DATA-64 — resultado CI medido

Run [46835260976](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46835260976):
- **Adquisición integrada:** 679/679 documentos completos; 0 parciales; 173.579 unidades procesadas.
- **Cobertura:** 30 idiomas, 97 tags; 210 documentos base y 469 regionales; 97/97 tags con dos relatos cortos (194 en total).
- **Señales:** 0 discrepancias de escritura y 0 de dirección.
- **Área 2:** typecheck/build success; suite **1.024/1.024 pass**; auditoría original QA 30/97 success.
- **Workflow global:** failure por el build independiente de Área 3. Suite de Área 3 e integración 2→3 omitidas. No se modificó ninguna ruta fuera de la carpeta 2.

La prueba valida la ejecución técnica de los datos originales asistidos por IA; no certifica autoría humana, naturalidad dialectal, corpus gold ni interpretación narrativa. G-DATA-30/G-EXTRACT-30 se mantienen separados y la interpretación sigue bloqueada.

## 2026-12-02 — DATA-65: segunda descripción original en los 97 tags

- **Producción:** 97 descripciones únicas, una por tag, compuestas directamente para los 30 códigos base y las 67 variantes regionales; sin texto fuente común ni traducciones. Longitud: 50–225 puntos de código en el lote generado.
- **Corpus:** 776 escritos únicos; 240 base + 536 regionales; ocho por tag. Familia literaria 582; familia dialogal 194.
- **Datos:** tercer shard written-corpus-30-data65.jsonl, con géneros original-description-2 y original-variant-description-2.
- **Código:** paquete 0.30.0; preparador actualizado para leer tres shards, exigir ocho escritos por tag y calcular descriptionStructure (194, dos por tag).
- **Pruebas:** lector común de tres shards; 97/97 nuevas descripciones; unicidad de documentos, source IDs y textos; procedencia; validación de los 776 documentos en adquisición.
- **Documentación:** ficha DATA-65, README raíz/corpus, matriz, instrucciones, prioridad P0, plan y estado.
- **Validación:** CI pendiente; aún no declarar typecheck/build ni suite aprobados para DATA-65.
- **Procedencia:** escritos propios asistidos por IA, no humanos/no gold y sin terceros. No se incrementan gates empíricos ni se inicia interpretación.

### DATA-65 — resultado CI medido

Run [46836175508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46836175508):
- **Adquisición integrada:** 776/776 documentos completos; 0 parciales; 188.640 unidades procesadas.
- **Cobertura:** 30 idiomas, 97 tags; 240 documentos base y 536 regionales; dos narraciones cortas, dos descripciones y dos diálogos en cada tag (194 documentos por cada género).
- **Señales:** 0 discrepancias de escritura y 0 de dirección.
- **Área 2:** typecheck/build success; suite **1.025/1.025 pass**; auditoría original QA 30/97 success.
- **Workflow global:** failure por el build independiente de Área 3; la integración 2→3 quedó omitida. No se modificó la carpeta 3.

La prueba valida ejecución técnica de los datos originales asistidos por IA; no certifica autoría humana, naturalidad dialectal, corpus gold ni interpretación narrativa. Los gates empíricos siguen separados.

## 2026-12-02 — DATA-66: segunda carta original en los 97 tags

- **Producción:** 97 cartas únicas, una por tag, compuestas directamente para 30 códigos base y 67 variantes; sin traducción desde una carta común ni uso de terceros. Extensión comprobada: 46–185 puntos de código.
- **Corpus:** 873 escritos únicos; 270 base + 603 regionales; nueve por tag. Familia literaria 679; dialogal 194.
- **Datos:** cuarto shard `written-corpus-30-data66.jsonl`, géneros `original-letter-2` y `original-variant-letter-2`.
- **Código:** paquete 0.31.0; preparador carga cuatro shards, exige nueve escritos por tag y reporta `letterStructure` (194, dos por tag).
- **Pruebas:** cobertura 97/97 cartas, unicidad de document IDs/source IDs/textos, clasificación base/regional y procedencia; lector de corpus unificado para cuatro shards.
- **Documentación:** ficha DATA-66, README de carpeta y corpus, matriz, instrucciones, prioridad P0, plan y estado.
- **Validación:** CI [46837540784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837540784): adquisición 873/873 completa, 0 parciales, 201.338 unidades, 0 mismatches de escritura/dirección; Área 2 build/typecheck success, suite 1.026/1.026 pass y QA 30/97 success. El workflow global falló por el build independiente de Área 3; sus tests e integración quedaron omitidos.
- **Procedencia:** originales asistidos por IA, no humanos/no gold, sin terceros. No se incrementan gates humanos/gold ni se inicia interpretación.

## 2026-12-02 — DATA-67: tercer diálogo original en los 97 tags

- **Producción:** 97 escenas dialogales únicas, una por tag; 30 base y 67 regionales; cuatro intervenciones por texto. Sin traducción desde una escena común ni contenido de terceros.
- **Corpus objetivo:** 970 escritos únicos, 300 base + 670 regionales, diez por tag; familia literaria 679, familia dialogal 291.
- **Datos:** quinto shard `written-corpus-30-data67.jsonl`; géneros `original-dialogue-3` y `original-variant-dialogue-3`.
- **Código:** paquete 0.32.0; preparador lee cinco shards, exige diez escritos/tag y mide `dialogueStructure` (291, tres por tag).
- **Pruebas:** lector común de cinco shards; cobertura 97/97; unicidad de IDs/source IDs/textos; cuatro intervenciones; género/familia y procedencia.
- **Documentación:** ficha DATA-67, README, matriz, prioridad, instrucciones, plan y estado.
- **Validación:** Run [46839462706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839462706), commit `7874f639cbb26a6f4b18bee65bdce54ac9badef4`: typecheck/build, suite de pruebas y auditoría QA 30/97 de Carpeta 2 en success. La suite integrada confirmó 970 documentos completos, cobertura 30/30 idiomas y 97/97 tags, 291 diálogos (tres por tag) y cero discrepancias de escritura o dirección. El workflow general quedó en failure por el build independiente de Carpeta 3; sus pruebas y la integración 2→3 se omitieron.
- **Procedencia:** contenido original asistido por IA, no humano/no gold, sin terceros; no iniciar interpretación.

## 2026-12-02 — DATA-68: tercera narración corta original para los 97 tags

- **Datos añadidos:** 97 narraciones cortas únicas, un párrafo cada una; 30 idiomas base y 67 variantes.
- **Nuevo total:** 1.067 escritos (330 base + 737 regionales), once por tag; 776 literarios y 291 dialogales.
- **Composición por tag:** tres narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración extendida.
- **Código:** preparador de seis shards, once documentos por tag, nuevos géneros short-prose-3 y métricas de tres muestras narrativas cortas.
- **Pruebas:** lector de DATA-68, unicidad de 97 textos/IDs, procedencia, un párrafo y adquisición integrada.
- **Documentación:** ficha DATA-68, README, instrucciones, estado, plan de continuidad y registro.
- **Validación:** Run [46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2.
- **Límites:** textos originales asistidos por IA, no humanos/no gold, sin terceros; no cambian G-DATA-30/G-EXTRACT-30; interpretación bloqueada. No modificar 1/ ni 3/.

## CI DATA-68 — resultado confirmado (2026-12-02)

- **Workflow Área 2→3:** [#46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`. CI DATA-68 #46841690175, commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2.
- **Carpeta 2:** typecheck/build success; suite de pruebas success; auditoría QA 30/97 success.
- **Workflow global:** failure por build independiente de Carpeta 3; suite de Carpeta 3 e integración 2→3 omitidas.
- **Resultado:** la adquisición DATA-68 queda validada técnicamente dentro de Carpeta 2; no se atribuye el fallo de otra carpeta a este lote.
- **Límite:** contenido original asistido por IA, no humano/no gold; sin efecto sobre G-DATA-30/G-EXTRACT-30; interpretación bloqueada.

## 2026-12-02 — DATA-69: tercera descripción original en los 97 tags

- **Datos añadidos:** 97 descripciones nuevas, un párrafo cada una; 30 tags base y 67 regionales.
- **Integridad del corpus:** 1.164 textos, document IDs y source IDs únicos; los 97 tags tienen doce documentos cada uno.
- **Composición:** tres narraciones cortas, tres descripciones, tres diálogos, dos cartas y una narración larga de tres párrafos.
- **Código:** séptimo shard conectado al preparador; nuevos géneros de tercera descripción; objetivo de 1.164 documentos y doce por tag; métricas de 291 descripciones.
- **Pruebas:** se amplió el lector de shards, las expectativas del observador y se añadió una prueba de cobertura/procedencia DATA-69.
- **Versión:** paquete Área 2 0.34.0.
- **Validación:** CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron.
- **Límites:** datos originales asistidos por IA, no humanos/no gold, sin terceros; no se elevan G-DATA-30/G-EXTRACT-30 ni se inicia interpretación. Solo carpeta 2/.
- **Siguiente lote:** DATA-70, tercera carta original para los 97 tags.

## 2026-12-02 — DATA-70: notas de campo originales para los 97 tags

- **Datos verificados:** el octavo shard `written-corpus-30-data70.jsonl` contiene 97 notas de campo originales y únicas, una por cada tag: 30 base y 67 regionales. El lote está creado directamente para su idioma/tag y no reutiliza una cadena de traducción.
- **Procedencia:** `assistant-generated-original-project-writing`, `humanAuthored=false`, `thirdPartyContentUsed=false`, `goldStatus=not-gold`, `translationSource=null`, `sharedSeedReference=null`, `productIntakeEligible=false`. Contenido asistido por IA; no autoría humana, no gold ni certificación dialectal nativa.
- **Total integrado:** 1.261 escritos únicos (390 base + 871 regionales), trece por tag; 970 literarios y 291 dialogales. Por tag: tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una narración larga y una nota de campo.
- **Corrección de contrato:** la primera integración clasificó incorrectamente DATA-70 como una tercera carta, pese a que los 97 registros reales eran notas de campo. Se corrigieron `prepare-written-corpus-30.mjs`, `written-corpus-30.test.mjs`, `registry.json`, README del corpus, README principal, instrucciones operativas e índice. La métrica `letterStructure` ahora exige dos cartas por tag y `fieldNoteStructure` exige 97 notas, una por tag.
- **Documentación:** ficha vigente `docs/DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md`. La antigua ficha `DATA_70_THIRD_LETTER_ALL_97_TAGS.md` queda explícitamente marcada como reemplazada y enlaza a la fuente de verdad.
- **Suite:** CI del commit `2820745904318747accacac86d74338408f1a38a` confirmó `npm test` de Área 2 con 1.030/1.030 pruebas aprobadas, cero fallos.
- **Adquisición integrada:** el mismo job emitió `DATA-30_ACQUISITION_SUMMARY` con 30 idiomas, 97 tags, 1.261/1.261 documentos completos, 0 parciales, 261.190 unidades de texto procesadas, 1.261 textos únicos, 97 notas de campo, 194 cartas (dos por tag), 291 diálogos y 0 discrepancias de escritura/dirección.
- **Auditoría:** auditoría independiente del corpus QA 30/97 completada en success. Type-check/build independiente de Carpeta 2 también success.
- **Integración cruzada:** en el mismo workflow, la suite real 2→3 terminó success (16/16 pass). La suite independiente de Carpeta 3 falló 40/2.210 pruebas (2.170 pass); es un fallo ajeno a Carpeta 2 y no se modificó 3/.
- **CI global:** el workflow completo figura en failure por el build independiente de Carpeta 3; esto es ajeno a la carpeta 2. La suite y auditoría de Carpeta 2 sí concluyeron correctamente. No modificar Carpeta 3 para corregirlo.
- **Límites:** no se elevan G-DATA-30/G-EXTRACT-30; no se habilita intake productivo ni se inicia interpretación. Solo carpeta `2/`.
- **Siguiente lote:** DATA-71, segunda narración extensa original de tres párrafos para cada tag.

## 2026-12-02 — DATA-71: segunda narración extensa original para los 97 tags

- **Datos añadidos:** 97 narraciones extensas originales, una segunda por cada tag; 30 códigos base y 67 variantes regionales. Cada texto tiene tres párrafos y fue compuesto directamente en el idioma/tag, sin traducir la narración anterior ni una semilla compartida.
- **Archivo:** `data/original-written-corpus-30/written-corpus-30-data71.jsonl`, noveno shard JSONL. Cada registro tiene document ID y source ID propios, script, dirección, partición y variante del catálogo.
- **Preflight de datos:** 97 registros; 30 base + 67 regionales; 97 tags distintos; 97 textos únicos; 97 IDs de documento y 97 IDs de fuente únicos; tres párrafos en 97/97 narraciones; cero colisiones de texto con los 1.261 registros existentes.
- **Nuevo alcance:** 1.358 escritos únicos; 420 base + 938 regionales; catorce documentos por tag; 1.067 literarios y 291 dialogales. Cada tag tiene dos narraciones extensas y ambas cuentan con tres párrafos.
- **Código:** el preparador lee nueve shards, registra `original-long-form-2` y `original-variant-long-form-2`, exige 14 documentos por tag y calcula `longFormStructure` para 194 narraciones, dos por tag, con tres párrafos cada una.
- **Pruebas:** el lector agrega DATA-71; la prueba de inventario exige 1.358 registros, 14 por tag y dos narraciones extensas; una prueba específica comprueba las 97 segundas narraciones, sus IDs, unicidad, tres párrafos y procedencia.
- **Documentación:** registro maestro, README del corpus, README de Carpeta 2, instrucciones operativas, estado de Fase 2, matriz de cobertura, índice, ficha DATA-71 y bitácora.
- **Versión:** paquete Área 2 0.36.0.
- **Validación:** CI [46849705222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46849705222), código probado en HEAD `eef8847560d7e80a9da408b152c2b06443de9255`: build/typecheck independiente de Carpeta 2 success; suite 1.031/1.031 pass (0 fail); auditoría QA 30/97 success. El observador procesó 1.358/1.358 documentos completos, 0 parciales, 334.550 unidades de texto, 1.358 textos únicos, 97 segundas narraciones extensas y cero mismatches de escritura/dirección. La prueba integrada validó 194 narraciones largas, dos por cada tag, tres párrafos por documento.
- **Procedencia y límites:** contenido original asistido por IA, no autoría humana/no gold, sin terceros ni traducción reutilizada; no se elevan G-DATA-30/G-EXTRACT-30, no se habilita intake productivo y no se inicia interpretación. No modificar carpetas 1/ ni 3/.

## 2026-12-02 — DATA-72: una entrada de diario original para los 97 tags

- **Datos añadidos:** 97 entradas de diario originales, una por cada tag: 30 códigos base y 67 variantes regionales. Cada texto tiene dos párrafos, fue redactado directamente en el idioma/tag y no traduce ni reutiliza una entrada previa.
- **Archivo:** `data/original-written-corpus-30/written-corpus-30-data72.jsonl`, décimo shard del corpus. Nuevos géneros `original-diary-entry` y `original-variant-diary-entry`.
- **Preflight:** 97 registros, 97 tags, 97 textos únicos, 97 IDs de documento y 97 source IDs únicos; dos párrafos en 97/97 entradas; cero colisiones de texto con el corpus anterior de 1.358 escritos.
- **Distribución:** 30 entradas base + 67 regionales; partición `development` para las 30 base y `test` para 67 regionales; se mantienen script, dirección, idioma y tag del catálogo.
- **Nuevo alcance:** 1.455 escritos únicos; 450 base + 1.005 regionales; quince documentos por tag; 1.164 literarios y 291 dialogales. Cada tag suma una entrada de diario además de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo y dos narraciones extensas.
- **Código y pruebas:** el preparador ya consume diez shards, admite los dos géneros de diario, exige quince documentos por tag y calcula `diaryEntryStructure` para 97 entradas, una por tag. La suite lee DATA-72, valida 1.455 documentos/textos/IDs únicos, cobertura 30/67 y dos párrafos por entrada.
- **Registro maestro:** `registry.json` actualizado a 1.455 escritos, 450 base, 1.005 regionales, 15 por tag, diez shards y 97 diarios.
- **Documentación:** ficha DATA-72, README de corpus y área, instrucciones P0, estado de Fase 2, matriz de cobertura, índice y esta bitácora.
- **Versión:** paquete Área 2 0.37.0.
- **Validación:** workflow [46851597292](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851597292), código probado en HEAD `92be5d8c7abc8a1792295064c3d1cc3f670c6a1b`: build/typecheck independiente de Carpeta 2 success; suite de Carpeta 2 **1.032/1.032 pass, 0 fail**; auditoría QA 30/97 success. El observador procesó 1.455/1.455 documentos completos, 0 parciales, 373.020 unidades de texto, 1.455 textos únicos, 97 diarios y 0 discrepancias de escritura/dirección.
- **Integración cruzada:** build independiente de Carpeta 3 success y pruebas reales 2→3 **16/16 pass**. La suite independiente de Carpeta 3 tuvo 14 fallos en 2.210 pruebas (2.196 pass); es un fallo ajeno a Carpeta 2 y no se modificó `3/`.
- **Procedencia y límites:** contenido original asistido por IA, no humano/no gold ni certificación dialectal, sin terceros ni traducciones reutilizadas; G-DATA-30/G-EXTRACT-30 permanecen sin cambios; no se habilita intake productivo ni interpretación. Solo carpeta `2/`; no modificar `1/` ni `3/`.

## 2026-12-02 — DATA-73: segunda entrada de diario original para los 97 tags

- **Datos añadidos:** 97 segundas entradas de diario originales, una segunda por cada tag; 30 códigos base y 67 variantes regionales. Cada texto tiene dos párrafos y fue redactado directamente para su idioma/tag, sin traducir DATA-72 ni reutilizar una semilla común.
- **Archivo:** `data/original-written-corpus-30/written-corpus-30-data73.jsonl`, undécimo shard del corpus. Nuevos géneros `original-diary-entry-2` y `original-variant-diary-entry-2`.
- **Preflight:** 97 registros, 97 tags, 97 textos únicos, 97 IDs de documento y 97 source IDs únicos; dos párrafos en 97/97 entradas; longitud mínima de 103 puntos de código; cero colisiones de texto, document ID o source ID con los 1.455 registros anteriores.
- **Distribución:** 30 entradas base + 67 regionales; se conservan `baseLanguage`, `variantTag`, `scriptTag`, `direction` y partición del catálogo.
- **Nuevo alcance:** 1.552 escritos únicos; 480 base + 1.072 regionales; dieciséis documentos por tag; 1.261 literarios y 291 dialogales. Cada tag suma dos diarios, además de tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo y dos narraciones extensas.
- **Código y pruebas:** el preparador consume once shards, admite los dos géneros nuevos, exige dieciséis documentos por tag y calcula `diaryEntryStructure` para 194 entradas, dos por tag. La suite lee DATA-73, valida 1.552 documentos/textos/IDs únicos, cobertura 30/67 y dos párrafos por segundo diario.
- **Registro maestro:** `registry.json` actualizado a 1.552 escritos, 480 base, 1.072 regionales, 16 por tag, once shards y 194 diarios.
- **Documentación:** ficha DATA-73, README del corpus y de Área 2, instrucciones P0, estado de Fase 2, matriz de cobertura, índice y esta bitácora.
- **Versión:** paquete Área 2 0.38.0.
- **Primer CI:** workflow [46854605128](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46854605128), HEAD probado `5d6ff0790e78fdcaebd4311ff3f4933021a4c6a1`: build/typecheck de Carpeta 2 success, suite **1.033/1.033 pass, 0 fail**. El preparador/observador procesó 1.552/1.552 completos, 0 parciales, 402.187 unidades de texto, 1.552 textos únicos y 0 discrepancias de escritura/dirección; la suite confirmó `diaryEntryStructure` de 194 entradas (dos por tag).
- **Corrección posterior del resumen:** el campo `diaryEntries` del log inicial contaba solo DATA-72 (97); el commit `cd0cf6f0549f1ae1f32dab20b808192c64fc131e` amplió el filtro para sumar DATA-72 + DATA-73 y añadió `secondDiaryEntries` y `diaryEntryStructure`. CI de este ajuste pendiente.
- **Integración cruzada:** suite de Carpeta 3 **2.220/2.220 pass** e integración real 2→3 **16/16 pass**. El paso `audit:assistant-corpus` valida un piloto independiente de 291 registros, no el corpus DATA-30 completo.
- **Procedencia y límites:** contenido original asistido por IA, no humano/no gold ni certificación dialectal, sin terceros ni traducciones reutilizadas; G-DATA-30/G-EXTRACT-30 permanecen sin cambios; no se habilita intake productivo ni interpretación. Solo carpeta `2/`; no modificar `1/` ni `3/`.

## 2026-12-02 — DATA-74: tercera carta original para los 97 tags

- **Datos añadidos:** 97 terceras cartas originales, una tercera por cada tag; 30 códigos base y 67 variantes regionales. Cada texto tiene dos párrafos y fue redactado directamente para su idioma/tag, sin traducir ni adaptar cartas anteriores.
- **Archivo:** `data/original-written-corpus-30/written-corpus-30-data74.jsonl`, duodécimo shard del corpus. Nuevos géneros `original-letter-3` y `original-variant-letter-3`.
- **Preflight:** 97 registros, 97 tags, 97 textos únicos, 97 IDs de documento y 97 source IDs únicos; dos párrafos en 97/97 cartas; longitud mínima de 113 puntos de código; cero colisiones de texto/document/source ID con los 1.552 registros anteriores.
- **Distribución:** 30 cartas base + 67 regionales; 3 cartas por tag en total. Se conservan `baseLanguage`, `variantTag`, `scriptTag`, `direction` y partición del catálogo.
- **Nuevo alcance:** 1.649 escritos únicos; 510 base + 1.139 regionales; diecisiete documentos por tag; 1.358 literarios y 291 dialogales. Cada tag contiene tres cartas, tres narraciones cortas, tres descripciones, tres diálogos, una nota de campo, dos narraciones extensas y dos entradas de diario.
- **Código:** el preparador consume doce shards, admite los nuevos géneros, exige 17 documentos por tag y calcula `letterStructure` para 291 cartas, tres por cada uno de los 97 tags.
- **Pruebas:** la suite lee DATA-74, valida 1.649 documentos/textos/IDs únicos, 17 por tag, tres cartas por tag y una prueba específica de las 97 terceras cartas, sus IDs, unicidad, dos párrafos y procedencia.
- **Registro maestro:** `registry.json` actualizado a 1.649 escritos, 510 base, 1.139 regionales, 17 por tag, doce shards y 291 cartas.
- **Documentación:** ficha DATA-74, README del corpus y de Área 2, instrucciones P0, estado de Fase 2, matriz de cobertura, índice y esta bitácora.
- **Versión:** paquete Área 2 0.39.0.
- **Validación:** workflow [46856163626](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46856163626), HEAD probado `19c1f6af82fe26438e5e5f0a11bec5e68c5ab901`: build/typecheck de Carpeta 2 y 3 success; suite Carpeta 2 **1.034/1.034 pass, 0 fail**; suite Carpeta 3 **2.224/2.224 pass, 0 fail**; integración 2→3 **16/16 pass**. El observador de DATA-30 procesó **1.649/1.649 documentos completos**, 0 parciales, 433.935 unidades, 1.649 textos únicos y cero discrepancias de escritura/dirección. `letterStructure` informó 291 cartas, tres por tag; `diaryEntryStructure` 194, dos por tag.
- **Alcance del piloto QA:** `audit:assistant-corpus` terminó success para un piloto separado de 291 muestras (tres por tag); no es una auditoría de los 1.649 escritos DATA-30. La prueba integrada `written-corpus-30` y `DATA-30_ACQUISITION_SUMMARY` son la evidencia del procesamiento de los 1.649 registros.
- **Procedencia y límites:** contenido original asistido por IA, no humano/no gold ni certificación dialectal, sin terceros ni traducciones reutilizadas; G-DATA-30/G-EXTRACT-30 permanecen sin cambios; no se habilita intake productivo ni interpretación. Solo carpeta `2/`; no modificar `1/` ni `3/`.


## 2026-12-02 — DATA-75: partes de incidencia originales para los 97 tags

- **Datos añadidos:** 97 partes de incidencia originales, 30 idiomas base y 67 variantes, dos párrafos cada uno.
- **Archivo:** `data/original-written-corpus-30/written-corpus-30-data75.jsonl`, shard 13.
- **Géneros/familia:** `original-incident-report`, `original-variant-incident-report`, `structured-report-corpus`.
- **Preflight:** 97 tags, 97 textos únicos, 97 IDs de documento y fuente, dos párrafos por registro.
- **Procedencia:** originales del proyecto asistidos por IA; no humanos, no gold, sin terceros, sin traducciones ni semilla compartida.
- **Preparador:** se amplía a 1.746 registros y 18 por tag, recorriendo cada texto con `acquireSourceText`.
- **Validación:** CI [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377) en success para build/typecheck, suite Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3. El test integrado DATA-30 verificó 1.746 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección.


## 2026-12-02 — DATA-76: actas de reunión originales para los 97 tags

- **Datos:** 97 actas originales, 30 idiomas base y 67 variantes, dos párrafos por acta.
- **Shard:** `data/original-written-corpus-30/written-corpus-30-data76.jsonl`, número 14.
- **Familia/géneros:** `meeting-minutes-corpus`, `original-meeting-minutes` y `original-variant-meeting-minutes`.
- **Preflight:** 97 tags, 97 textos y document/source IDs únicos, dos párrafos por acta.
- **Preparador:** 1.843 registros, diecinueve por tag, adquisición de cada acta mediante `acquireSourceText`.
- **CI:** runs [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos success; typecheck/build, suites, auditoría QA 30/97 e integración 2→3 aprobados.
- **Procedencia:** contenido original asistido por IA, no humano/no gold, sin contenido de terceros.


## 2026-12-02 — DATA-77: avisos públicos originales en los 97 tags

- Shard incorporado: `data/original-written-corpus-30/written-corpus-30-data77.jsonl`, 97 documentos; 30 códigos base + 67 variantes, 97 tags únicos.
- Se integró el shard en el preparador de corpus; familia `public-notice-corpus`, géneros `original-public-notice` / `original-variant-public-notice`; comprobación de dos párrafos y longitud mínima de 100 puntos de código.
- El total objetivo pasa de 1.843 a 1.940: 600 base, 1.340 regionales, 20 por tag. Se actualizaron las pruebas de inventario, la prueba integrada y el registro maestro.
- Metadatos: creación original asistida por IA; no humano, no gold, sin terceros, sin traducción reutilizada. No certifica dialectos ni altera gates empíricos.
- Commit de integración: `074a3245cc6feedccfe9c15b216820a4781c43c3`; corrección de fixture de narraciones largas: `f6e3630b80179178ad62669673e98af2f7772977`.
- Estado CI al documentar: en ejecución para el commit corregido; el resultado del lote permanece PENDIENTE hasta leer la ejecución completa.


## 2026-12-02 — DATA-78: vía externa de entrenamiento separada

- Autorización expresa del propietario: usar corpus externos exclusivamente para entrenamiento auxiliar; no para integrar textos externos en DATA-30, QA, gold o el producto.
- Añadido `scripts/prepare-external-training-corpus.mjs`: importación Common Corpus JSONL con filtro de licencia por fila y Common Voice TSV que conserva solo `sentence`; rechazo de fuentes sin URL HTTPS, licencias no permitidas, tags fuera de los 30 idiomas, duplicados, texto demasiado corto/largo y patrones directos de email/teléfono.
- Licencias por defecto: Public Domain y CC0. CC-BY-4.0 y ODC-By-1.0 requieren `--allow-attribution` y archivo de atribuciones. Licencias NC/ND/desconocidas quedan bloqueadas.
- Creador de modelo n-grama de caracteres propio (n=2..4), por idioma base, normalización NFC/minúsculas, holdout determinista del 10 %, límites de documentos/ngramas y estado `trained-provisional` solo desde 10 documentos y 10.000 puntos de código.
- Datos/modelos externos se guardan localmente en `2/.private-training-corpus/`, excluido por `.gitignore`; no se versionan ni alteran la cuenta DATA-30.
- Fuentes seleccionadas: PleIAs Common Corpus (por licencia/documento) y Mozilla Common Voice v27.0 (texto CC0 solamente). FineWeb2 en espera de revisión adicional de CommonCrawl.
- Código publicado en commit DATA-78: `94104ea1154faf664c55055b86cc089507b91d57`. Registro, comandos y política operativa se actualizarán en el commit de documentación.
- CI DATA-78 confirmado en main: workflow Área 2→3 [46870929075](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46870929075), SHA `133d08f751b170036e3c71bcc934db3ca2f13648`, success. Typecheck/build de Áreas 2 y 3: success; suite Área 2: 1.047/1.047 pass; QA 30/97: success; suite Área 3: 2.235/2.235 pass; integración real 2→3: 16/16 pass. La prueba específica del entrenador n-grama propio también pasó. Esto valida el código y los fixtures, no significa que se haya importado ni entrenado con corpus externo real: ese paso sigue pendiente de archivos fuente licenciados en el workspace privado.


## 2026-12-02 — DATA-78: validación CI completada

- Workflow Área 2→3 [46870929075](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46870929075), SHA `133d08f751b170036e3c71bcc934db3ca2f13648`: **success**.
- Typecheck/build de Áreas 2 y 3: success.
- Suite Área 2: **1.047/1.047 pass, 0 fail**; la prueba propia del importador y entrenador n-grama se ejecutó correctamente.
- Auditoría de corpus QA de 30 idiomas / 97 variantes: success.
- Suite Área 3: **2.235/2.235 pass, 0 fail**.
- Integración real Área 2→3: **16/16 pass, 0 fail**.
- DATA-30 se mantiene en **1.940/1.940 completos**, 0 parciales, 539.444 unidades procesadas, 0 discrepancias de script y 0 de dirección.
- Límite de evidencia: los tests del entrenador usan fixtures técnicas propias. No se afirma aún que se descargó/importó un corpus externo real ni que exista un modelo entrenado con dichos textos.


## 2026-12-02 — DATA-78.1: descarga directa del export Tatoeba CC0

- Fuente: export oficial semanal `sentences_CC0.csv`, licencia CC0 1.0; cuatro campos (`id`, ISO 639-3, texto, fecha de modificación), conforme a la documentación oficial.
- El importador mapea códigos ISO 639-3 al catálogo de Área 2, conserva enlace de sentencia, rechaza IDs duplicados y textos/idiomas no aptos; excluye export general CC-BY, audio y datos de usuarios.
- Comando nuevo: `npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-11-28`. Descarga desde host oficial, valida HTTPS/host, tamaño, UTF-8 y SHA-256, guarda fuente/JSONL/modelo solo en `.private-training-corpus/` y genera perfiles n-grama privados con holdout.
- Pruebas nuevas: parser ISO-639-3 para inglés/mandarín/bengalí, licencia CC0, URL de origen, filas malformadas e IDs repetidos.
- Limitación de esta sesión: el contenedor bloquea DNS externo; no se importó ni entrenó aún el archivo real. El comando permite hacerlo desde equipo con red; CI validará parser y flujo.


## 2026-12-02 — DATA-78.1: validación CI de Tatoeba CC0 y vía de entrenamiento

- Commit probado: `8401b7a7466d59b7ceaf5b5f6bec8556fa6a7c48` (Tatoeba CC0 parser, catálogo de test ampliado con bengalí).
- CI Área 2→3 run [46873251214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873251214): **success**. Typecheck/build Área 2/3, suite Área 2 **1.049/1.049 pass**, auditoría QA 30/97, suite Área 3 **2.241/2.241 pass**, integración 2→3 **16/16 pass**.
- La suite prueba el parser Tatoeba CC0 en inglés, mandarín y bengalí, conversión ISO-639-3, URL/ID de origen, CC0 y rechazo de filas malformadas/duplicadas. No se incorporó ningún texto externo al repositorio.
- Estado del corpus externo real: **pendiente de ejecución en máquina con acceso de red**. Este entorno no resuelve DNS hacia `downloads.tatoeba.org`; el comando descargador está implementado y probado por fixtures, pero no se declara que el archivo completo ya se haya descargado o entrenado.
- Comando: `npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-11-28`. El informe resultante guarda URL final, bytes, SHA-256, recuentos por idioma, licencias, modelos y rutas privadas; textos y modelos nunca se versionan.


## 2026-12-02 — DATA-78.2: preparación de Common Voice multiidioma por carpeta

- Nuevo modo `prepare-common-voice-directory` y comando `prepare:common-voice-30` para descubrir múltiples `validated.tsv` bajo carpetas cuyo locale coincide con el catálogo de Área 2.
- Escáner recursivo: no sigue symlinks; valida rutas reales; ignora tags desconocidos; IDs namespaced por ruta de archivo.
- El parser lee solo `sentence`; descarta `client_id`, path de audio, edad, género, acentos y demás columnas. No se conserva el TSV en bruto.
- Se corrigió deduplicación: una frase idéntica en tags distintos no elimina la muestra de otro idioma/variante.
- El informe enumera fuentes con hash/bytes, tags presentes y faltantes (30/97), distribución por idioma/licencia y estado provisional de entrenamiento. No eleva DATA-30/gates.
- Pruebas añadidas con locales `en` y `pt-BR`, ignorar locale no admitido y comprobar separación de duplicados por tag.
- No se afirma importación real hasta ejecutar con archivos CC0 descargados de Mozilla Data Collective.


## 2026-12-02 — DATA-78.2: Common Voice multiidioma validado por CI

- Commit probado: `f93e095a18eff1bb10301854a1b25fcdcc6386c5`.
- CI Área 2→3 [46874863456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874863456): **success**. Typecheck/build Área 2/3: success; suite Área 2 **1.051/1.051 pass**; auditoría QA 30/97: success; suite Área 3 **2.243/2.243 pass**; integración real 2→3 **16/16 pass**.
- Pruebas agregadas verifican descubrimiento de `validated.tsv` por locale, omisión de carpetas no reconocidas y deduplicación por `languageTag`, preservando la misma frase en idiomas/tags distintos.
- Estado de datos externos: código y parser validados; no se afirma aún que los paquetes CC0 reales de Common Voice se hayan descargado ni que haya un entrenamiento externo real. El importador requiere que el usuario descargue los archivos v27.0 desde Mozilla Data Collective y los sitúe bajo el directorio local de entrada.
- Comando: `npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root`. El informe privado registra cada archivo por hash y recuentos de idiomas/tags presentes y faltantes.


## 2026-12-03 — DATA-100: suplemento de 30 relatos originales y orden de cierre de hoy

- **Orden del propietario:** trabajar en el desarrollo real de DATA-30 y terminar hoy, 3 de diciembre de 2026. La fecha límite operativa se fija en las instrucciones y el plan: 23:59, America/Sao_Paulo.
- **Datos nuevos:** 30 relatos breves de tres párrafos, redactados individualmente en cada uno de los 30 idiomas base. Se incorpora un registro por idioma con ID/source ID propios, script, dirección, género y procedencia.
- **Rutas:** `data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl`; registro `registry.json`; preparador `scripts/prepare-original-base-supplement-30.mjs`; pruebas `tests/original-base-supplement-30.test.mjs`; ficha `docs/DATA_100_ORIGINAL_WRITTEN_BASE_SUPPLEMENT_30_LANGUAGES.md`.
- **Validación implementada:** cobertura exacta de los 30 códigos base, tres párrafos, mínimo 150 puntos de código, IDs/textos únicos, procedencia explícita, verificación de script/dirección, deduplicación frente a DATA-30 y DATA-92–99, y ejecución de los 30 registros por `acquireSourceText`.
- **Comando:** `npm run prepare:original-base-supplement-30`.
- **Límite de evidencia:** el recuento inicial se verificó al construir el lote; la adquisición completa y el resultado de CI solo se declararán después de ejecutar las pruebas. Los escritos son originales asistidos por IA, no humanos certificados ni gold. No se elevan gates ni se inicia interpretación.
- **Orden para la continuidad:** no reemplazar este trabajo con reportes de avance; seguir incorporando escritos y ejecutar la preparación hasta completar los criterios de aceptación de los 30 idiomas, documentando cualquier fallo real.


## 2026-12-03 — DATA-100: CI completa en integración 2→3 y transversal

- [Área 2→3 run 47039131259](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039131259): success; typecheck/build de Áreas 2 y 3; Área 2 1.092/1.092, Área 3 2.303/2.303, auditoría QA success e integración 16/16.
- [Integración transversal 1→2→3 run 47039131296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039131296): todos los pasos success, incluyendo auditoría 30 idiomas, verificación de muestras, ingesta local, suites de las tres áreas y contratos integrados.
- DATA-100 subtests 610 y 611 pasaron. El test de adquisición recorrió 30/30 textos y confirmó 30 completos, 0 parciales, unicidad de IDs/source IDs/textos, deduplicación contra corpus previo y cero discrepancias de script/dirección.
- Se añade diagnóstico automático por idioma de puntos de código, grafemas, unidades y residuos, sin imprimir texto, IDs, URLs ni spans. Esto aportará métricas para la siguiente ejecución, sin presentarlas como evaluación humana o semántica.
- La entrega permanece como suplemento separado de DATA-30; gates sin cambios y sin inicio de interpretación.


## 2026-12-03 — DATA-100: métricas CI por idioma y corrección del diagnóstico

- El segundo ciclo reveló que el nuevo `t.diagnostic` no tenía acceso al contexto `t`. Error reproducido: `ReferenceError: t is not defined` (prueba DATA-100 número 611). Se corrigió la firma del callback para recibir `async (t) =>`; no se debilitó ni eliminó ninguna aserción.
- La repetición [Área 2→3 run 47039701727](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039701727) terminó en success: Área 2 **1.092/1.092**, Área 3 **2.303/2.303**, integración **16/16**, auditoría QA success y compilaciones success.
- DATA-100 adquirió 30/30 documentos completos, 0 parciales, 0 discrepancias de script/dirección. Agregado: **33.453 puntos de código**, **31.981 grafemas**, **11.280 unidades**, **1.137 grafemas no resueltos**.
- Por idioma, el mayor residuo está en `zh`: 289/375 (770,67/1.000); `ja`: 303/484 (626,03/1.000); `th`: 545/682 (799,12/1.000). Se conserva como brecha de adquisición/segmentación. Ceros en otros idiomas no equivalen a validación léxica ni semántica.
- Informe persistido: `reports/data100-original-base-acquisition-ci.json`; ficha actualizada `docs/DATA_100_ORIGINAL_WRITTEN_BASE_SUPPLEMENT_30_LANGUAGES.md`.
- Procedencia asistida por IA, no humana/no gold; gates DATA-30 sin cambios e interpretación sigue bloqueada.


## 2026-12-03 — DATA-101: nueve relatos CJK y minería con holdout documental

- **Datos incorporados:** nueve narraciones de tres párrafos, tres en `zh`, tres en `ja` y tres en `th`; IDs/source IDs/textos distintos; mínimo preflight 430 puntos de código; sin textos de terceros ni traducción compartida.
- **Archivos:** `data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl`, `registry.json`, `scripts/prepare-cjk-residual-supplement.mjs`, `tests/cjk-residual-supplement.test.mjs`, ficha `docs/DATA_101_ORIGINAL_CJK_RESIDUAL_SUPPLEMENT.md`.
- **Preparación real:** el preparador se basa en DATA-100, incluye DATA-100 dentro de las fuentes previas de deduplicación, pero excluye el propio DATA-101 de esa lista. Exige tres documentos por idioma y ejecuta `acquireSourceText` en cada uno.
- **Segunda vía en paralelo:** se añadió `scripts/mine-cjk-residual-candidates.mjs`, con pruebas `tests/cjk-residual-candidate-miner.test.mjs`. Minería de n-gramas de 2–5 grafemas solo desde tramos no resueltos, split determinista de documento 80/20, umbrales de recurrencia train/holdout, y ninguna inserción automática al léxico.
- **Comandos:** `npm run prepare:cjk-residual-supplement`; `npm run mine:cjk-residual-candidates`.
- **CI:** el workflow Área 2→3 se amplió para ejecutar preparación y minería reales antes de la suite de Área 2. Estado pendiente de los workflows nuevos; no afirmar validación hasta consultar el resultado.
- **Siguiente:** obtener y revisar los candidatos derivados; mejorar primero `zh`, `ja`, `th` mediante evidencia contextual y holdout. Mantener gates sin cambios y no iniciar interpretación.


## 2026-12-03 — DATA-102: diez escritos regionales CJK

- Incorporado un JSONL con diez textos originales y únicos, cada uno de tres párrafos y mínimo local de 390 puntos de código.
- Cobertura: ocho variantes chinas `zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK`; japonés `ja-JP`; tailandés `th-TH`.
- Archivos: `data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl`, `registry.json`, `scripts/prepare-cjk-regional-supplement.mjs`, `tests/cjk-regional-supplement.test.mjs`, `docs/DATA_102_CJK_REGIONAL_VARIANT_SUPPLEMENT.md`.
- Comando: `npm run prepare:cjk-regional-supplement`. El preparador incluye DATA-101 en deduplicación previa, no incluye DATA-102 consigo mismo, valida cobertura exacta de diez tags y ejecuta `acquireSourceText` en todos los registros.
- Integración CI modificada para ejecutar DATA-101 + DATA-102 y luego la minería CJK. Resultado final de esa ejecución pendiente de documentar cuando GitHub cierre el workflow.
- Procedencia: escritura original asistida por IA, no humana/no gold; no cambia gates.


## 2026-12-03 — DATA-101 / DATA-102: adquisición CJK y minería CI confirmadas

- **DATA-101:** 9/9 escritos originales CJK completos, 0 parciales; 6.299 puntos de código, 5.548 grafemas, 1.742 unidades, 4.073 grafemas no resueltos; 0 mismatch de escritura/dirección; deduplicación contra 2.746 documentos anteriores.
- **DATA-102:** 10/10 escritos regionales completos, 0 parciales; diez tags exactos (ocho zh, ja-JP y th-TH); 4.892 puntos de código, 4.632 grafemas, 1.411 unidades, 3.448 grafemas no resueltos; 0 mismatch; deduplicación contra 2.755 documentos anteriores.
- **CI:** [Área 2→3 #47042589219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042589219), success. Área 2 1.100/1.100, auditoría QA success, Área 3 2.303/2.303 e integración 16/16.
- **Minero:** 386 documentos; zh 264 (219 train /45 holdout), ja 61 (53/8), th 61 (42/19). Candidatos elegibles 3/9/78. Los filtros redujeron residuos gramaticales chinos y finales flexivos japoneses. Tailandés aún contiene fragmentos; revisión obligatoria y ninguna inserción automática al léxico.
- **Informe persistido:** `reports/data101-data102-cjk-acquisition-ci.json`.
- Procedencia IA asistida, no humana/no gold; ningún gate cambia; interpretación continúa bloqueada.

## 2026-12-03 — DATA-103: 30 escritos originales y adquisición medida

- Rama/PR: area2/data103-balanced-written-acquisition → PR #95.
- Datos: 30 escritos originales, uno por idioma base, tres párrafos por texto. IDs de documento/fuente únicos y procedencia assistant-generated-original-project-writing.
- Rutas: data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl, registry.json, README.md; scripts/prepare-original-field-investigation-supplement-30.mjs; tests/original-field-investigation-supplement-30.test.mjs.
- Comando: npm --prefix 2 run prepare:original-field-investigation-supplement-30.
- El preparador deduplica contra DATA-30 y DATA-92 a DATA-102 (2.765 escritos previos), comprueba 30 idiomas, estructura, procedencia, script/dirección y ejecuta acquireSourceText en cada texto.
- CI Área 2→3 #47047072306: success; tests DATA-103 626/627; Área 2 1.104/1.104, Área 3 2.303/2.303, integración 16/16. 30/30 completos, 0 parciales, 0 discrepancias de escritura/dirección.
- Métricas: 21.026 puntos de código, 20.077 grafemas, 7.058 unidades, 741 grafemas no resueltos. Residuos por idioma: zh 178/257, ja 184/280 y th 379/476; son señales de segmentación provisional.
- Se extendió scripts/mine-cjk-residual-candidates.mjs para consumir DATA-103. Test nuevo exige 389 documentos CJK (zh 265, ja 62, th 62), partición documental y cero inserción automática. CI posterior al cambio está pendiente.
- DATA-78.4 registra intake real Tatoeba CC0 (run #47043436964): 41.873.338 bytes, 86.952 aceptados, 475.361 rechazados, 20 idiomas con filas, cinco perfiles entrenados y holdout 8.492/8.658 (98,0827 % top-1). Solo se versionan agregados; los textos externos y modelos siguen en .private-training-corpus/.
- Procedencia: DATA-103 asistido por IA, no humano/no gold; Tatoeba solo entrenamiento auxiliar CC0. No cambia DATA-30, gates ni interpretación.

## 2026-12-03 — DATA-104: 67 escritos originales regionales

- Se incorporan 67 escritos originales, uno por cada tag no base del registro oficial 30/97, sin reetiquetar ni traducir textos base. Cada uno tiene tres párrafos y contexto local independiente.
- Datos: data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl; registro y README en el mismo directorio.
- Preparador: scripts/prepare-original-regional-variant-supplement-67.mjs; prueba: tests/original-regional-variant-supplement-67.test.mjs; comando npm --prefix 2 run prepare:original-regional-variant-supplement-67.
- Preflight de contenido: 67 tags, 67 IDs de documento y fuente, 67 textos únicos; tres párrafos cada uno; mínimo 246 puntos de código por escrito y 74 por párrafo.
- El preparador deduplica contra DATA-30 y DATA-92–DATA-103; comprueba perfil de idioma base, tag regional, script/dirección, procedencia y adquisición por acquireSourceText. El informe agrega por variante sin exponer texto fuente, superficies, IDs ni spans.
- El minero CJK incorpora DATA-103/104 y procesa 399 documentos: zh 273 (226 train/47 holdout), ja 63 (55/8), th 63 (44/19). Candidatos elegibles 3/9/80; sin inserción automática, revisión manual requerida.
- CI Área 2→3 #47048865830: success; tests DATA-104 639 y 640 pasaron; Área 2 1.107/1.107, Área 3 2.303/2.303, integración 2→3 16/16. 67/67 completas, 0 parciales, 0 discrepancias, deduplicación contra 2.795 documentos.
- Procedencia: asistencia de IA, no autoría humana certificada ni gold; dialecto/variante no validado por hablantes nativos. DATA-104 permanece separado del inventario DATA-30 y no cambia gates.

---


---
## 2026-12-03 — DATA-105: relatos originales de historia oral en 30 idiomas / 97 tags

- **Datos creados:** 97 textos de tres párrafos, uno por cada tag del catálogo (30 base + 67 regionales), con escenarios propios para cada idioma/locale. Archivo JSONL y registry independientes en `data/original-written-oral-history-supplement-30/`.
- **Procedencia:** escritos originales asistidos por IA, sin texto de terceros ni semilla de traducción común; no son humanos certificados, no gold y no son elegibles para el producto.
- **Preparación ejecutable:** nuevo `prepare-original-oral-history-supplement-97.mjs`; valida cobertura exacta 30/97, reparto 30+67, estructura, unicidad, procedencia, deduplicación contra DATA-30 y DATA-92–104, y llama `acquireSourceText` en los 97 escritos.
- **Pruebas:** nuevo test de contenido, adquisición completa, privacidad y minería CJK. El test requiere 97/97 completos, 0 parciales, 0 mismatch y cobertura exacta; esos son criterios, no resultados declarados todavía.
- **Frente de minería:** se añadió DATA-105 al listado del minero CJK. La regresión espera 412 documentos CJK (zh 282, ja 65, th 65), partición documental y no auto-inserción. Pendiente de CI.
- **Paquete:** versión 0.43.0 y comando `prepare:original-oral-history-supplement-97`.
- **Rama:** `area2/data105-original-oral-history-97`. Cambios limitados a Área 2.
- **Siguiente:** abrir PR, leer los resultados de CI, corregir cualquier fallo y solo después completar el informe agregado con los valores medidos.


### DATA-105 — primer resultado CI y corrección de regresión histórica

Run Área 2→3 #47051966096 terminó con conclusión global **failure** en el paso `Run Folder 2 unit suite`. Las pruebas específicas de DATA-105 registraron 97/97 completas, deduplicación frente a 2.862 documentos y minería CJK de 412 documentos (282/65/65), con 55.740 puntos de código, 53.271 grafemas, 18.228 unidades y 2.274 grafemas no resueltos (zh 1.366, ja 340, th 568). Sin embargo, el workflow completo no fue verde: una aserción histórica todavía esperaba 399 documentos CJK. Se corrigió la expectativa y se repitió la suite; no contar #47051966096 como ejecución exitosa.


### DATA-105 — cierre de suites de integración

La corrección del total CJK quedó validada: Area 2-3 narrative integration #47052287520 terminó success (Área 2 1.110/1.110, Área 3 2.303/2.303, integración 16/16). Cross-area contract integration #47052287547 también terminó success; sus pasos de build, auditorías, suites e integración 1→2→3 concluyeron success. Se elevó el inventario a 2.959 escritos propios (DATA-30 separado en 1.940; suplementos 1.019). Los últimos cambios documentales de inventario y evidencia activaron una verificación final de CI.


### DATA-105 — reconciliación de evidencia y estado de main (3 de diciembre de 2026)

La consulta directa de los runs aclara la secuencia: #47051966096 fue fallo global, aunque los checks específicos del lote informaran 97/97; #47052287520 fue el rerun success (Área 2 1.110/1.110, Área 3 2.303/2.303, integración 16/16) y #47052287547 fue success transversal. La confirmación siguiente también fue verde: #47052547768 y #47052547685, ambos success sobre el commit DATA-105 actualizado. La documentación y el registro ya no deben presentar el primer run como verde ni dejar las verificaciones posteriores como «in progress».

La integración posterior en main, #47057301468, terminó success sobre `7366e12e0cae8458fc7c47c9c2398c330aae7094`; sus pasos de build/typecheck de Área 2, auditoría 30 idiomas, verificación de muestras base, ingesta local, suite Área 2, QA, suite Área 3 e integración pasaron. Este run se cita con su SHA exacto: no representa automáticamente los commits posteriores de main.

Common Voice v27 permanece en estado de catálogo/preflight, no de ingesta local: 27/30 idiomas base y 29 tags objetivo confirmados; faltan `ko`, `no` y `th`. No hay paquetes, archivos, frases ni modelos importados. Se descarga solo desde Mozilla Data Collective, con CC0-1.0 verificado por locale; importar únicamente `sentence` de `validated_sentences.tsv` cuando `is_used=true` y `clips_count>=1`, sin audio ni metadatos de participantes. No intentar identificar hablantes ni re-alojar. Tatoeba CC0 sí tiene una adquisición auxiliar independiente medida (86.952 registros aceptados, 20/30 idiomas con filas y cinco perfiles n-grama), siempre separada de DATA-30/producto.


## 2026-12-03 — Revisión del lote paralelo DATA-106 y bloqueo de integración

En la rama `area2/data106-cjk-and-commonvoice-intake` hay 97 registros originales de paisaje sonoro comunitario: 30 tags base + 67 regionales, tres párrafos cada uno. Inspección directa del JSONL: 97 filas, 97 tags/IDs de documento/IDs fuente/textos únicos y 46.337 puntos de código.

- **Adquisición:** #47055885876 success sobre `daac5b54ccce7ed3b0751f3cfcab4cd4f21eef95`: 97/97 completos, 0 parciales, 0 discrepancias de escritura/dirección, deduplicación frente a 2.959 documentos; Área 2 1.117/1.117, Área 3 2.303/2.303 e integración 2→3 16/16. Integración transversal #47055885927 success en el mismo SHA.
- **Revisión posterior de PR #97:** Área 2→3 #47056386936 success; transversal #47056386920 failure únicamente en el paso de suite independiente de Área 1. En el mismo job, build de Áreas 1/2/3, suite Área 2, auditoría QA, suite Área 3 e integración 2→3 pasaron. PR #97 sigue abierta y no fusionada.
- **Señales DATA-106:** 46.337 puntos de código, 44.254 grafemas, 14.854 unidades y 2.011 grafemas no resueltos (zh 1.214, ja 244, th 553). Son métricas de adquisición/segmentación, no comprensión semántica ni naturalidad dialectal.
- **Common Voice v27:** el catálogo confirma 27/30 idiomas base y 29 tags objetivo; faltan por confirmar `ko`, `no` y `th`. Estado: 0 paquetes descargados, 0 archivos locales, 0 frases importadas y 0 modelos. Los conjuntos oficiales se descargan exclusivamente desde Mozilla Data Collective; verificar CC0-1.0 para cada locale. Importar solo `validated_sentences.tsv`, columna `sentence`, de filas `is_used=true` con `clips_count>=1`; excluir audio y metadatos de participantes. Mozilla prohíbe intentar identificar hablantes o re-alojar los datos. Fuentes: https://commonvoice.mozilla.org/en/datasets y https://common-voice.github.io/common-voice-docs/en/datasets/.
- **CJK v3:** la PR propone ampliar la minería con partición documental y sin auto-inserción léxica. No reemplazar el estado de DATA-105 integrado en `main` hasta fusionar la PR #97 y validar su HEAD completo.

DATA-106 es trabajo real medido en una rama paralela, pero no se cuenta dentro del inventario integrado de `main` hasta la fusión. No modificar la rama de PR #97 ni duplicar sus textos desde esta línea de trabajo.

---



## 2026-12-03 — DATA-117: deduplicación entre fuentes y cobertura exacta por tag

Se detectó que dos importaciones distintas podían aportar la misma superficie a un único entrenamiento, porque la clave anterior usaba el ID documental de cada fuente. El nuevo código deduplica por idioma base y SHA-256 del texto normalizado antes del split determinista; así, una misma frase no puede aparecer una vez en train y otra en holdout. Se prioriza de forma reproducible Public Domain, CC0, CC-BY y ODC-By, en ese orden, conservando las reglas de licencia existentes.

Los recibos de preparación incorporan conteos por tag exacto, tags objetivo representados/faltantes, locales explícitos, variantes regionales exactas y fallbacks al tag base. No se infiere región desde ISO/alias. El modelo informa entradas, textos únicos y duplicados excluidos sin publicar texto ni IDs fuente.

Pruebas añadidas: duplicado entre fuentes con diferencia de mayúsculas/minúsculas; determinismo al invertir el orden de entrada; separación entre fallback base y locales regionales exactos. Ficha: [DATA-117](docs/DATA_117_EXTERNAL_CROSS_SOURCE_QUALITY.md). CI pendiente del HEAD de la PR. DATA-30, los gates y la interpretación no cambian.


### DATA-117 — comprobación sobre el export real Tatoeba CC0

El workflow de intake [47170587517](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47170587517) terminó success sobre el commit de implementación `31d5c90f1d8aa5796430d0fe9340c52d090f7f07`. Adquirió 86.952 frases CC0 (20/30 idiomas base). Aunque la importación inicial no registró duplicados exactos, el nuevo deduplicador encontró 11 superficies repetidas después de NFC/lowercase y dejó 86.941 textos únicos: 78.226 train y 8.715 holdout. La prueba provisional obtuvo 8.509/8.651 top-1 (98,3586 %) sobre cinco perfiles elegibles.

Cobertura de tags: 20/97, con 86.952 fallbacks al idioma base, cero regionales exactos y 77 tags ausentes. Tatoeba no aporta cobertura regional por inferencia. Recibo sin texto ni IDs: `reports/data117-tatoeba-cross-source-dedup-ci.json`. Este workflow validó el intake real del commit de código; la suite completa de integración del HEAD final de la PR #124 sigue pendiente. DATA-30/gates/runtime no se alteran.


## 2026-12-03 — DATA-118: auditoría de recibos privados PleIAs Common Corpus

Se amplió `audit:external-training-coverage` para reconocer la tercera fuente aprobada con filtro de derechos por documento. El auditor acepta un recibo privado explícito bajo `2/.private-training-corpus/`, comprueba conciliación de entradas/aceptadas/rechazadas/duplicadas, subtotales por idioma y tag, distribución de licencias y atribución exigida para CC-BY/ODC. Se usa el catálogo 30/97 para asignar cada tag a su idioma base, sin derivar variantes por prefijo.

La cobertura combinada de Tatoeba, Common Voice y Common Corpus ahora informa de forma independiente si están presentes los 30 idiomas base y los 97 tags objetivo. El recibo Common Corpus no se lee ni se publica cuando falta; en ese caso se marca `awaiting-private-preparation-report`. Se rechazan paths fuera del workspace privado y se conserva la separación de DATA-30/producto.

Las pruebas añadidas cubren recibo válido con CC0/Public Domain/CC-BY, un fallback base, dos tags regionales explícitos, licencia/atribución inconsistente y path fuera del workspace. **La implementación no descargó ni importó el corpus; la adquisición efectiva sigue pendiente del archivo JSONL privado y su recibo real.** CI pendiente del HEAD de la PR.


### DATA-118 — CI final confirmada (3 de diciembre de 2026)

HEAD de código y pruebas `17588a3058dc9587169d36e504a4680d0370d963`: Área 2→3 [workflow #47175161115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175161115), **Área 2 1.149/1.149**, Área 3 2.303/2.303, integración 16/16; transversal [workflow #47175161159](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175161159), Área 1 2.044/2.044, Área 2 1.149/1.149, Área 3 2.303/2.303 e integración 23/23. Todos los pasos: success. Los recibos de Common Corpus se validaron con fixtures; aún no se importa un lote real privado.


### 2026-12-05 — DATA-30: LitBank y adquisiciones privadas PD/CC0 en paralelo

- LitBank se centralizó en `2/data/external-litbank/` como fuente de anotaciones para COMPRENSIÓN-30. Se añadieron README, manifiesto y auditor `audit-litbank-source.mjs`; la auditoría verifica CC BY 4.0, revisión de origen, tamaños UTF-8 y Git blob SHA de cada archivo. CI #47452257085 success.
- DATA-163 run #47452206297 success: staging privado para una obra en Tamil, español, inglés, francés, portugués e italiano; el workflow publicó solo agregados y eliminó textos del runner.
- DATA-176 run #47452206383 success: edición sueca CC0 en staging privado con auditoría y limpieza.
- La garantía de derechos de DATA-163 es declarativa por recurso, no autenticación criptográfica ni dictamen legal independiente; queda pendiente auditoría de las fuentes y sus ediciones. Ninguno de estos lotes se cuenta como gold de comprensión hasta mapear/validar anotaciones.
- Integración con Área 3: el evaluador LitBank lee los archivos desde Área 2, evitando duplicación y haciendo explícita la propiedad de datos.


### 2026-12-05 — importación de StorySparkQA para QA narrativa contextual

- Se importó un archivo de StorySparkQA con 19 QA de *The Tale of Peter Rabbit*, 9 secciones y triples de conocimiento externo. Fuente fijada al commit `ad161e9cd2ecc1a926adc144ce39a5416996aea9`; licencia MIT, copyright 2024 Jiaju Chen.
- La obra original de Beatrix Potter (1866–1943), publicada en 1902, se revisó para Brasil bajo art. 41 de Lei 9.610/1998: plazo terminado el 31-12-2013; dominio público desde 01-01-2014. Project Gutenberg #14304 la identifica como texto de Beatrix Potter y la marca PD en EE. UU.
- El auditor #47454435655 success verificó el aviso MIT, los bytes/hashes y la estructura del CSV. 18 conceptos aparecen literalmente; uno usa forma canónica que no coincide literalmente, se conserva y se marca como límite de alineación.
- Se añadió integración con Área 3 para cargar historia completa por concatenación de 9 secciones y 19 QA con conocimiento externo.
- No se entrenó ni se evaluaron predicciones. La muestra es benchmark candidato, no gold interno adjudicado.

### 2026-12-05 — DATA-30: corregir regresión de política de dependencias de desarrollo

- Diagnóstico de CI #47457882853: la suite de Área 2 fallaba en tests/own-development-policy.test.mjs porque esperaba únicamente typescript en devDependencies, mientras package.json declara hyparquet 1.34.1 para la inspección acotada de metadatos Parquet (DATA-183).
- No se añadió dependencia de runtime: dependencies, optionalDependencies y peerDependencies deben seguir vacías. Se ajustó la prueba para permitir únicamente hyparquet 1.34.1 y TypeScript como herramientas de desarrollo fijadas.
- Cambio de prueba: commit bea5529662f323c21b10bacbed259d9e4e5ffe65. Validación CI posterior pendiente.
- El fallo anterior no afectaba los builds independientes de Áreas 2/3; la suite Área 2 había fallado por esta aserción desactualizada. No se modificó ni relajó el control de imports externos del código de producto.
### 2026-12-05 — DATA-30: corregir regresión de política de dependencias de desarrollo

- Diagnóstico de CI #47457882853: la suite de Área 2 fallaba en tests/own-development-policy.test.mjs porque esperaba únicamente typescript en devDependencies, mientras package.json declara hyparquet 1.34.1 para la inspección acotada de metadatos Parquet (DATA-183).
- No se añadió dependencia de runtime: dependencies, optionalDependencies y peerDependencies deben seguir vacías. Se ajustó la prueba para permitir únicamente hyparquet 1.34.1 y TypeScript como herramientas de desarrollo fijadas.
- Cambio de prueba: commit bea5529662f323c21b10bacbed259d9e4e5ffe65. Validación CI posterior pendiente.
- El fallo anterior no afectaba los builds independientes de Áreas 2/3; la suite Área 2 había fallado por esta aserción desactualizada. No se modificó ni relajó el control de imports externos del código de producto.
### Validación CI — política de dependencias de desarrollo DATA-30 (2026-12-05)

- La integración Área 2→3 #47459014560 terminó SUCCESS. Incluyó build independiente de Área 2, suite completa de Área 2 y los controles de corpus permitidos.
- La prueba de política corregida acepta hyparquet 1.34.1 únicamente como dependencia de desarrollo, mantiene vacíos dependencies/optionalDependencies/peerDependencies y no amplía imports de runtime.
- Los pasos de adquisición DATA-101/DATA-110 y exportación DATA-149 permanecieron skipped por política; la auditoría externa también permaneció skipped. No se adquirió corpus externo.

### 2026-12-04 — DATA-184: preflight de escritura fuente para los 30 idiomas

- Se detectó que el adaptador de adquisición privada DATA-163 admitía 30 códigos base pero exigía `Script=Latin`; esto bloqueaba fuentes válidas en escrituras no latinas.
- Se implementó `assessExpectedSourceScript` con perfiles explícitos para los 30 idiomas, soporte combinado Han/kana para japonés y requisito Hangul para coreano.
- El mínimo exige `max(100, 1 % de los puntos de código)` de escritura esperada, evitando aceptar un documento por un carácter aislado.
- Se añadieron pruebas sintéticas para los 30 idiomas, escrituras incorrectas, evidencia incidental, japonés, coreano y códigos no admitidos.
- No se añadieron obras al catálogo ni se descargó texto externo. La clasificación lingüística del observador sigue siendo independiente; no se infieren variantes regionales ni se alteran G-DATA-30/G-EXTRACT-30/COMPRENSIÓN-30.
- Ficha técnica: [DATA-184](docs/DATA_184_MULTISCRIPT_SOURCE_SCRIPT_PREFLIGHT_30_LANGUAGES.md).
- Estado: implementación en rama `data30/area2-multiscript-source-script-guard`; CI pendiente. Próximo paso: validar CI, ejecutar únicamente registros ya revisados y ampliar fuentes solo tras verificación individual de derechos y tag.

2026-12-05 — Se amplió reference-only-package-entrypoints.test.mjs para ejecutar localmente el hard-stop de las 13 operaciones bloqueadas y verificar exit 9/diagnóstico sin red. Commit: 2e581a8; índice actualizado en 837e9a6. CI pendiente.

2026-12-05 — Hallazgo adicional de política: `audit:human-test-corpus` leía textos desde `.private-human-test-corpus` y `prepare:human-test-workspace` instruía incorporar escritos PD/CC0, incompatibles con OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03. Ambos comandos npm quedaron bloqueados; la prueba de entrypoints ahora cubre 15 operaciones y ejecuta el hard-stop localmente. Commits: 352ab04, 178fe78; CI pendiente.

2026-12-05 — Se detectó que las cinco Actions externas podían invocar scripts directamente, eludiendo los comandos npm. Se añadieron guards al inicio de los 11 CLIs afectados y una prueba que ejecuta cada uno en modo `--help` y exige el rechazo central antes de lectura/red. Los jobs de adquisición/auditoría se fijaron en `if: false`; las nuevas ejecuciones de DATA-176, DATA-163, StorySparkQA, LitBank y PleIAs aparecen `skipped`. Historial: los runs anteriores a los guards incluyen DATA-176 #47479139261 (success, con cleanup success), StorySparkQA #47479139294 (success), LitBank #47479139362 (success), DATA-163 #47479139309 (failure antes de las siguientes muestras) y PleIAs #47479139255 (failure antes del escaneo). No se reutilizan sus resultados; las ejecuciones anteriores son históricas y no autorizan más procesamiento. CI de la nueva batería de hard-stops pendiente.

2026-12-05 — La primera ejecución de la nueva suite DATA-30 reveló tres expectativas heredadas incompatibles con reference-only: auditor humano CLI aún esperaba lectura de workspace; preparador esperaba crear workspace; la prueba nueva esperaba el texto estándar del guard para `prepare-external-training-corpus`. Se corrigió el guard estándar y se cambiaron las pruebas para aceptar `--help` seguro, pero exigir bloqueo para ejecución real; el README del workspace ahora prohíbe poblarlo y mantiene `resources: []`. Nueva CI del HEAD final pendiente.

2026-12-05 — DATA-30: la ingesta JSONL ahora detecta claves de objeto duplicadas antes de aceptar el registro, incluidas claves equivalentes expresadas con escape Unicode (documentId / \u0064ocumentId). Se conserva el parseo único con JSON.parse y se añade una prueba de regresión que evita que parsers distintos interpreten metadatos diferentes. Type-check/build, suite de Área 2 y auditorías de corpus propio: SUCCESS. Integración Área 2→3 #47480803122 y transversal #47480803157: SUCCESS, incluidas las pruebas reales productor-consumidor. Sin lectura ni adquisición de corpus externo.

## 2026-12-05 — protección transversal de política y contratos DATA-30

- Se verificó que la política operativa raíz restaurada prohíbe adquirir, importar, copiar, almacenar o procesar corpus externos, incluso CC0/dominio público, y prohíbe su uso en pruebas, evaluación, entrenamiento y producto.
- DATA-30 continúa trabajando únicamente con recursos originales del proyecto y fixtures sintéticos; no se inició adquisición ni procesamiento de fuentes externas.
- Los workflows históricos de adquisición revisados contienen gates de bloqueo `if: false`; las verificaciones de referencia-only y de integración continúan en CI.
- No se declara una nueva validación de DATA-30 en esta tanda: la actividad fue de protección de política compartida y se mantiene pendiente la ejecución de CI transversal más reciente.


## DATA-30 — validación estricta de marcas temporales de revisión (2026-12-05)

- `narrative-action-relation-graph.ts` ya no depende únicamente de `Date.parse`, que puede normalizar fechas de calendario imposibles. Ahora valida mes, días según año bisiesto, hora, minuto, segundo y componentes del desplazamiento horario antes de aceptar `reviewedAt`.
- Regresión sintética para 30 de febrero, mes 13, hora 24, minuto 60, segundo 60 y desplazamiento `+01:60`; se conserva una fecha bisiesta válida con zona horaria y milisegundos.
- Commits: `76cbc34a` (implementación), `ecef9411` (pruebas).
- CI de la nueva revisión pendiente; no se declara aprobada hasta completar build y suite de Área 2 e integración con Área 3.

## DATA-30 — incremento de integridad y rendimiento (2026-12-05)

- 2026-12-05 — El adaptador de asignaciones de participantes ahora rechaza cadenas con espacios exteriores mediante `requireString`; los IDs no canónicos ya no entran al envelope de producción. Se añadieron regresiones para `assignmentId` e `interventionCandidateId` con padding. Commits: `d449931a`, `8cdf7aff`. Validación CI del HEAD final pendiente.


## DATA-30 — detección de duplicados normalizados en textos breves (2026-12-05)

- Se corrigió una brecha de DATA-119: los textos con menos de 20 unidades word-like quedaban fuera de la comparación Jaccard y podían ser copias exactas sin diagnóstico.
- La auditoría ahora calcula una huella SHA-256 efímera de una vista NFKC/minúsculas/espacios colapsados para cada documento; el cotejo de igualdad se ejecuta para todas las longitudes y se mantiene separado de la similitud aproximada por shingles.
- El informe agrega coincidencias por idioma base y tags implicados, pero no expone texto, IDs, huellas ni hashes individuales. La coincidencia se clasifica como candidato de revisión, no como plagio ni como veredicto de autoría.
- Rutas: `scripts/audit-original-written-quality.mjs`, `tests/audit-original-written-quality.test.mjs`, `docs/DATA_119_ORIGINAL_WRITTEN_CONTENT_QUALITY_AUDIT.md`.
- Commits de implementación/pruebas/documentación: `2c08231a`, `a5ab2a0d`, `0ee67c54` y commits de documentación posteriores. Build y suite de Área 2 pendientes de CI; no se declara PASS todavía.
- Próximo paso: revisar la ejecución de CI; después ejecutar el auditor contra el inventario real y comparar los nuevos contadores con los informes anteriores sin cambiar DATA-30 ni sus gates.


## DATA-30 — adquisición CC0 y Wikisource en paralelo (2026-12-08)

- Se verificó la nueva adquisición oficial Tatoeba CC0: 86.954 registros aceptados, 20 idiomas base presentes, cinco perfiles de n-gramas con volumen suficiente y cero tags regionales explícitos. Holdout de cinco idiomas: 8.651 documentos, top-1 accuracy 98,3586 %. Este resultado corresponde solo al identificador estadístico de idioma, no al motor neuronal narrativo. Informe: `docs/DATA30_EXTERNAL_CC0_ACQUISITION_PROGRESS_2026-12-08.md`. Run: [47992215208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992215208).
- Se creó en `main` un flujo independiente de adquisición pública Wikisource para una edición española de 1842, con manifiesto de revisión asistida por IA, pin exacto de página/revisión y licencia de transcripción CC BY-SA 4.0. No usa claves ni secretos; el texto queda en staging privado y el artefacto publicado es solo el informe agregado.
- La automatización nueva evita los defectos observados en una rama de trabajo independiente: invoca Node directamente (sin mezclar banner npm en JSON) y utiliza la normalización de URL vigente. No se modificó esa rama.
- Workflow: `.github/workflows/area2-wikisource-public-seed.yml`; manifiesto: `data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`. Run: [47992578516](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992578516), pendiente al documentar.
- MASSIVE 1.1 se volvió a descargar/preparar y entrenar en CI con 479.109 registros y 333.906 ejemplos de entrenamiento; test accuracy 36,2672 %, macro-F1 29,8805 %. Modelo auxiliar de intención, no comprensión narrativa. Run: [47992215351](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992215351).
- Próximos pasos paralelos: comprobar el workflow Wikisource; medir y ampliar las brechas de Tatoeba; seguir obteniendo fuentes PD/CC0 sin credenciales; mejorar el contrato de ejemplos narrativos por tarea y la evaluación fuera de muestra; mantener los 30 idiomas y 97 tags como objetivos, no como cobertura ya demostrada.


## DATA-148 — primera adquisición Wikisource real verificada en main (2026-12-08)

- Run [47992901091](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992901091) SUCCESS: una revisión española exacta de Wikisource, página 130629 / revisión 1264639, licencia de transcripción CC BY-SA 4.0.
- Preparación privada: 46.973 bytes; artefacto público solo agregado, 1.517 bytes. Sin texto fuente en Git, logs o artefacto.
- Corregido el fallo de `fetch` de Node en el runner: descarga por `curl`, verificación de revisión/licencia y snapshot local inyectado al preparador.
- Corregida normalización de URL Creative Commons con sufijo localizado `/deed.es`; test de regresión en `tests/wikisource-training-corpus.test.mjs`.
- Workflow: `.github/workflows/area2-wikisource-public-seed.yml`; manifiesto: `data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`.
- Artefacto agregado: [16137492531](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992901091/artifacts/16137492531).
- Límite: una sola obra `es`; no representa cobertura de 30 idiomas ni de 97 variantes. Próximo paso: adquirir más obras PD/CC0/licenciadas compatibles para idiomas de menor cobertura y mantener el split por obra.


## 2026-12-08 — MASSIVE v4, DATA-148 IA y ampliación de Wikisource

- **Entrenamiento real auxiliar MASSIVE 1.1:** run [47993190383](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47993190383) SUCCESS. 479.109 registros reales, 29 tags exactos/28 idiomas base; 333.906 train, 58.957 validation y 86.246 test. MLP v4: validation accuracy 0,425751; test accuracy 0,434385; test macro-F1 0,393017. Baseline mayoritario test: accuracy 0,070276 y macro-F1 0,002226. Checkpoint 4.068.506 bytes, SHA-256 `cf3e3764d55126cc357219aa7de04853b30269d9b458f3218d520951d163f22c`. Es clasificador auxiliar de intención, no comprensión narrativa ni entrenamiento de las ocho tareas.
- **Corrección DATA-148 → COMPRENSIÓN-30:** PR [#544](https://github.com/jmpixelapp-jpg/desarrollo/pull/544) fusionado en main, commit `204ec9268061f7a930fd4ac0f501ccdf6c438c5d`. El adaptador admite revisión IA explícita de derechos, privacidad y tags regionales, con evidencia, jurisdicción, razonamiento y confianza alta; no exige revisores humanos inexistentes ni etiqueta la revisión como humana. La revisión no se presenta como dictamen jurídico ni como certificación de hablante nativo.
- **Adquisición Wikisource repetida:** run [47994192835](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47994192835) SUCCESS con revisión de la edición de Cervantes fundamentada para Brasil. 47.031 bytes preparados en staging privado; solo informe agregado de 1.517 bytes publicado. Sigue siendo una obra en español; no equivale a cobertura 30/97.
- **Integración:** run [47994192772](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47994192772) SUCCESS: suite Área 2 1.333/1.333, suite Área 3 2.998/2.998 y pruebas de integración 19/19. Run [47994192722](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47994192722) SUCCESS: build y contratos entre Áreas 1–2–3, 34/34 pruebas de contrato.
- **Nueva ampliación de adquisición:** PR [#545](https://github.com/jmpixelapp-jpg/desarrollo/pull/545) agrega candidatos de capítulos checos de Babička (1924) y ucranianos de Микола Джеря (1926). El script consulta solo metadatos /bare y descubre pageId/revisionId/licencia; no descarga texto, no autoriza entrenamiento y mantiene la revisión IA final pendiente. Los pins exactos y licencias deben validarse en Actions antes de crear manifiestos de adquisición.

### Próximos pasos
1. Validar CI de PR #545 y ejecutar el descubrimiento de los cuatro pins exactos de cs/uk.
2. Revisar cada edición y licencia de transcripción; generar manifiestos por obra con derechos y privacidad asistidos por IA, sin certificación humana.
3. Ampliar fuentes a los demás idiomas base y tags regionales solo con evidencia exacta.
4. Añadir métricas MASSIVE por locale/clase y ampliar las cabezas auxiliares sin usar MASSIVE como supervisión narrativa.
5. Alimentar las ocho tareas del motor recurrente solo con paquetes narrativos externos con evidencia y particiones por obra suficientes; no entrenar ni evaluar con fuga entre capítulos de la misma obra.


## 2026-12-08 — adquisición Wikisource extendida a cs/uk

- Workflow de descubrimiento [47996038714](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47996038714) SUCCESS. Consulta solo metadatos REST /bare: cuatro páginas, dos idiomas, cero discrepancias de licencia y ningún texto descargado.
- Pins descubiertos: cs Babička/I pageId 3046 revisionId 284292; cs Babička/II 3132/284289; uk Микола Джеря (1926)/I 424962/792696; uk Микола Джеря (1926)/II 425512/793304. Las cuatro transcripciones declaran CC BY-SA 4.0.
- Se amplía el manifiesto de Wikisource a cinco páginas y tres idiomas base: es=1, cs=2, uk=2. Los derechos subyacentes se revisan por obra para Brasil conforme al art. 41 de la Ley 9.610/1998; la licencia de transcripción CC BY-SA 4.0 permanece separada y con atribución.
- Nuevo runner multi-página valida pins y licencia antes de descargar HTML, usa snapshots privados en memoria y solo publica informe agregado. PR #547 pendiente de CI.
- No se declara adquisición real de las cinco páginas hasta que el runner termine SUCCESS. Tampoco se entrena el motor narrativo con estos textos hasta completar privacidad por obra y suficiente diversidad de obras/particiones.


## 2026-12-08 — corrección de transporte Wikisource y ampliación vietnamita

- **DATA-148, fallo de seguridad corregido:** la suite detectó que las dos solicitudes HTTP del preparador Wikisource (metadatos y HTML de revisión) usaban `redirect: "follow"`, aunque el contrato exige bloquear redirecciones fuera del host aprobado. Se cambiaron ambas a `redirect: "error"`; la comprobación de origen final permanece como defensa adicional.
- **Validación completa posterior a la corrección:** run [48049750227](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48049750227) SUCCESS. Build independiente de Área 2 y Área 3, suite de Área 2 SUCCESS, auditoría del corpus QA 30/97 SUCCESS, suite de Área 3 SUCCESS e integración real Área 2→3 SUCCESS.
- **Concurrencia de entrenamiento narrativo:** se cambió `cancel-in-progress` a `true` para que una ejecución con código/manifiesto obsoleto no retenga el grupo de concurrencia y bloquee el entrenamiento de la revisión actual. Nuevo run [48050016072](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48050016072), que vuelve a compilar, adquirir, verificar privacidad y entrenar el RNN propio con el código corregido.
- **Ampliación de cobertura de adquisición:** se añadió al catálogo de candidatos la edición vietnamita `Truyện Kiều (bản Duy Minh Thị 1872)`, atribuida a Nguyễn Du (1765–1820). La evidencia pública identifica la edición de 1872; el candidato sigue sin autorización de entrenamiento hasta descubrir pageId/revisionId/licencia de transcripción y completar la revisión IA por obra. Workflow de descubrimiento [48050123802](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48050123802).
- **Conteo del catálogo:** 10 candidatos en ocho idiomas base; el descubrimiento es solo metadatos, no descarga texto ni acredita cobertura entrenada. La adquisición de nueve páginas previamente aprobadas mantiene siete idiomas base hasta que se apruebe otra obra.
- Próximo paso: verificar pins vietnamitas, completar el entrenamiento narrativo actual, y continuar incorporando obras PD/CC0 para idiomas aún sin material, conservando el split por obra y la separación entre cobertura del catálogo y cobertura entrenada.


## 2026-12-08 — Wikisource: redirecciones controladas y décima obra incorporada

- Se corrigió el fallo de transporte que impedía adquirir obras: la API REST devolvía una redirección legítima y el modo `redirect: error` la rechazaba. El descargador ahora usa `redirect: manual`, sigue hasta cuatro saltos únicamente si cada destino permanece en el mismo origen HTTPS y rechaza downgrade HTTP, origen externo, Location ausente o exceso de saltos. La verificación final de origen se mantiene.
- Se añadieron pruebas para redirecciones same-origin permitidas y cross-origin/HTTP bloqueadas; se actualizó el contrato de las pruebas existentes a `redirect: manual`.
- El descubrimiento metadata-only confirmó para la obra vietnamita: página `Truyện Kiều (bản Duy Minh Thị 1872)`, pageId `21488`, revisionId `95521`, transcripción CC BY-SA 4.0; 10 candidatos en 8 idiomas, sin descargar texto ni autorizar por sí mismo el entrenamiento.
- Se incorporó la obra vietnamita al manifiesto con revisión asistida por IA y jurisdicción Brasil: Nguyễn Du 1766–1820; art. 41 de la Ley 9.610/1998 establece 70 años desde el 1 de enero siguiente al fallecimiento, por lo que la obra subyacente es PD en Brasil desde 1891. La transcripción digital sigue CC BY-SA 4.0 y conserva atribución/compartir igual. La revisión no se presenta como certificación legal ni humana independiente.
- Dataset de adquisición actualizado a `2026-12-08-multilingual-wikisource-10-pages`: 10 páginas, 8 idiomas base, 8 obras. Se actualizaron todos los gates del workflow de COMPRENSIÓN-30 para exigir 10 páginas/registros y 8 obras/idiomas.
- Workflow de entrenamiento de la nueva revisión: [48050714392](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48050714392). Integración Área 2–3: [48050718746](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48050718746). Validar adquisición, paquete y métricas antes de declarar entrenamiento exitoso.


## 2026-12-08 — DATA-148: diagnóstico y corrección de identificación de cliente Wikimedia

- La ejecución `48050714392` confirmó que la validación del manifiesto admitió 10 obras, pero la adquisición real falló en las respuestas HTTP de Wikisource: el endpoint HTML devolvió respuesta no satisfactoria en el primer intento y el endpoint de metadatos también falló en los reintentos. El workflow limpió los textos y artefactos privados y no llegó a construir el paquete ni entrenar el RNN.
- Se contrastó el cliente con la documentación oficial de MediaWiki REST API: los ejemplos actuales utilizan la cabecera específica `Api-User-Agent`. La implementación enviaba únicamente `User-Agent`. Se añadió `Api-User-Agent` a metadatos y HTML, conservando `User-Agent`, con identificador de cliente y URL pública del repositorio.
- El diagnóstico de respuestas ahora incluye código HTTP, estado y tipo de contenido, evitando mensajes genéricos que oculten si el siguiente fallo es 403, 404, 429, 5xx o tipo de contenido inesperado.
- Se añadió prueba automatizada para exigir `Api-User-Agent`. No se relajan los controles de origen, HTTPS, IDs/revisiones/licencias fijados, derechos por obra, límites de descarga ni borrado de datos privados.
- Referencia técnica: documentación oficial MediaWiki REST API, ejemplos de cliente con `Api-User-Agent`: https://www.mediawiki.org/wiki/API:REST_API/Reference.
- Validación pendiente: ejecución automática posterior a estos commits; solo se considerará entrenamiento completado cuando el workflow adquiera las obras, genere el paquete, entrene y publique métricas agregadas.


## 2026-12-08 — DATA-148 adquisición real completada; conexión privada Área 2→3 corregida

- La ejecución `48051258229` completó la adquisición real tras añadir `Api-User-Agent`: **10 páginas**, **862.048 bytes** privados, **8 idiomas base** (es, cs, uk, bn, hi, ta, el, vi), y **10 transcripciones CC BY-SA 4.0**. El informe agregado no incluyó texto fuente ni identificadores individuales.
- El siguiente paso detectó que `create-wikisource-sequence-manifest.mjs` recibía la ruta del JSONL privado, pero no el valor `DATA148_PRIVATE_ROOT`; por defecto validaba contra el directorio privado local del repositorio y rechazaba correctamente el staging externo de GitHub Actions.
- Corrección aplicada en `.github/workflows/comprension30-external-narrative-training.yml`: el paso de secuenciación ahora recibe `DATA148_PRIVATE_ROOT=${{ runner.temp }}/area2-wikisource-private`, manteniendo el manifiesto y el texto fuera del repositorio. El adaptador posterior ya acepta rutas privadas externas y mantiene la comprobación de rutas.
- También se cambió la concurrencia del entrenamiento COMPRENSIÓN-30 a `cancel-in-progress: false`; un nuevo commit ya no cancela un entrenamiento activo antes de que termine.
- La ejecución `48051414580` corresponde a la revisión anterior sin la ruta privada propagada; la ejecución con la corrección de entorno es `48051563632`. Validar sus resultados antes de afirmar que el RNN fue entrenado.


## 2026-12-08 — Regresión de prueba y cobertura de CI corregidas

- La integración `48051289252` encontró una única regresión en `2/tests/wikisource-training-corpus.test.mjs`: el test todavía esperaba el identificador del cliente DATA-148 0.3.0 después de actualizarlo a 0.3.1. Los demás 1.359 tests de Folder 2 pasaron en esa ejecución.
- Actualicé las aserciones para 0.3.1 y añadí comprobación explícita de `Api-User-Agent` tanto para metadatos como HTML.
- Añadí el test de adquisición de Wikisource a los paths que disparan COMPRENSIÓN-30, para que un cambio en las pruebas del importador no quede sin revalidar.
- Nueva validación de integración disparada: `48051709257`; integración contractual: `48051709443`. La ejecución de entrenamiento con staging privado corregido es `48051563632`; validar la nueva etapa de secuenciación y la posterior generación de paquete antes de afirmar aprendizaje.


## 2026-12-08 — DATA-148: paquete externo generado; contrato del informe corregido

- La ejecución `48051563632` superó compilación, revisión de derechos, descarga, comprobación privada y secuenciación: 10 páginas/8 obras/8 idiomas, 10/10 sin coincidencias de contacto directo.
- El adaptador Área 2→3 generó **6.088 ejemplos weak-label**, repartidos uniformemente entre ocho tareas (761 por tarea). No son etiquetas gold humanas; la señal es débil y determinista.
- El job falló después de generar el paquete porque el JSON de informe persistido no incluía el campo `status`, aunque el contrato del workflow sí lo exigía. El objeto de retorno CLI incluía el estado, pero el informe agregado escrito a disco no.
- Se corrigió el contrato añadiendo `status: area2-wikisource-narrative-package-prepared` al informe persistido y una prueba para `status` y `works`. No se relaja ningún gate ni se publican textos.
- Nueva ejecución COMPRENSIÓN-30 disparada por los cambios de adapter/pruebas; comprobar que llega a entrenamiento RNN y que produce métricas antes de declarar aprendizaje.


## 2026-12-08 — RNN: presupuesto de cómputo del entrenamiento integrado

- El primer paquete real contiene 6.088 ejemplos weak-label adicionales a DATA-77. La búsqueda de tres candidatos con cuatro épocas cada uno (12 épocas acumuladas) podía reducir la ventana contextual calculada por debajo del mínimo de 32 tokens y abortar antes del entrenamiento.
- Ajusté la búsqueda de calibración a dos exponentes de ponderación de clase (`0.5` y `1.0`), con dos épocas por candidato. El presupuesto de operaciones sigue siendo un límite duro; no se aumenta artificialmente ni se desactiva para forzar una ejecución.
- La selección continúa realizándose solo sobre calibración; el holdout de DATA-77 permanece reservado para evaluación final. El nuevo modelo conserva las ocho cabezas y el etiquetado weak-label de fuentes externas se mantiene separado de gold humano.
- La ejecución que validará este ajuste se disparó con el commit `3eb2fb617df64dd836f8c23bd1a05de114bf1e9d`; no se atribuyen métricas hasta completar entrenamiento y evaluación.


## 2026-12-08 — Primer entrenamiento RNN completado y corrección de clases minoritarias

- El workflow `48052199386` terminó correctamente: motor RNN propio v0.5.0, arquitectura `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`, 1.940 documentos originales del proyecto, 3.954 ejemplos train, 1.496 calibration, 10.368 test y 298 ejemplos externos LitBank CC BY 4.0. Ocho cabezas entrenadas/evaluadas; checkpoint privado e informe agregado publicado.
- Métricas globales sobre weak labels: accuracy train 84,45%, calibration 80,88%, test 81,77%. **No equivalen a comprensión narrativa**: el macro-F1 por tarea estuvo aproximadamente entre 0,423 y 0,513, balanced accuracy entre 0,449 y 0,526, y la recuperación de la clase `signal-present` fue 0 en varias tareas. El modelo estaba aprendiendo principalmente la clase mayoritaria.
- La selección de hiperparámetros ya utiliza macro balanced-F1 como criterio primario, pero el límite de pesos minoritarios 12:1 seguía siendo insuficiente para la fuerte desproporción observada. Se amplió el tope a 50:1 y la búsqueda a exponentes `1.0`, `1.5`, `2.0`, manteniendo dos épocas por candidato y el presupuesto duro de operaciones. La calibración independiente elige; el test no participa en selección.
- La nueva búsqueda no se declara mejor hasta comparar macro-F1, balanced accuracy y recall minoritario en el holdout. La accuracy bruta se reporta como métrica secundaria para evitar conclusiones engañosas.
- Validación automática disparada por commits `83f10a74`, `fffeb6a3` y `89686507`; workflows de neural training y COMPRENSIÓN-30 deben producir nuevos informes antes de considerar mejorada la capacidad.


- Cobertura medida en el informe RNN v0.5.0: **30/30 idiomas base y 97/97 tags objetivo** tanto en entrenamiento como en evaluación (100% de presencia de pares exactos). Esta cifra acredita que hay ejemplos por idioma/tag en DATA-77; no acredita comprensión semántica, calidad nativa ni dominio de todas las variantes.


## 2026-12-08 — Entrenamiento DATA-148 real y refuerzo de señales multilingües

- La ejecución `48052199331` completó adquisición, manifiesto privado, paquete y entrenamiento RNN v0.5.0 con **6.088 ejemplos externos train-only**, **8 obras**, **8 idiomas** (bn, cs, el, es, hi, ta, uk, vi), 1.940 documentos DATA-77 y cobertura de pares exactos de **30/30 idiomas y 97/97 tags**.
- En ese primer entrenamiento Wikisource, accuracy de test sobre weak labels: **80,34%**; el macro-F1/balanced accuracy y el recall por clase muestran desequilibrio grave. La recuperación positiva fue 0 en memoria, evento, causalidad y coherencia, por lo que no se declara comprensión fiable.
- La ejecución `48052667594` amplió el entrenamiento a una búsqueda de tres pesos de clase y tope 50:1. Con 9.744 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de evaluación, accuracy weak-label 71,67%; mejoró el recall positivo de evento, referencia, temporal y coherencia (aprox. 0,51–0,53), pero siguió en 0 para memoria, diálogo y causalidad. La accuracy bruta cae al reforzar la clase minoritaria; se prioriza el balance, no una cifra inflada.
- Se ampliaron los diccionarios de señales débiles para memoria, causalidad y coherencia en los ocho idiomas del corpus Wikisource y se añadieron pruebas por idioma. Se preservaron señales script sin límites ASCII para CJK y se activó comparación sin distinción de mayúsculas para alfabetos no latinos.
- Validación del cambio: motor neural y pruebas de calidad de Área 3 pasan en `48053807510` y `48053807463`; la integración de la revisión anterior encontró fixtures Tatoeba/PleIAs obsoletos, corregidos por el colaborador en commits `1139d71c` y `d2a3261c`. La nueva integración está en `48054156274`.
- La ejecución de reentrenamiento con las señales ampliadas y corpus Wikisource es `48054020392`; está en la etapa de entrenamiento. No atribuir mejora hasta revisar su informe de calibración y holdout.
- Common Voice v27: catálogo metadata-only verificado con **30/30 idiomas base**, **33/97 tags regionales**; no se descargaron audio/textos ni se leyó contenido. Se mantiene sin claves ni aceptación automatizada de términos.


## 2026-12-08 — DATA-30 MASSIVE 1.1: adquisición y entrenamiento auxiliar completados

- Workflow `48055228147` completó la descarga del archivo público oficial MASSIVE 1.1, verificación SHA-256 y entrenamiento de una cabeza neuronal auxiliar de intención.
- Licencia: **CC BY 4.0**. Se adquirieron **479.109 registros** distribuidos de forma equilibrada en **29 locales exactos / 28 idiomas base** (incluye zh-CN y zh-TW). Splits: 333.906 train, 58.957 validation, 86.246 test. No se publicaron utterances ni se conservaron identificadores de trabajadores o juicios individuales.
- Modelo auxiliar: 60 clases de intención; 10 épocas; posterior correction exponent 1.0; test accuracy **43,44%**, macro-F1 **39,30%**, frente a baseline mayoritaria **7,03%**. El test no participó en optimización. Una clase no tiene soporte en el test y los resultados por idioma/clase siguen siendo desiguales.
- Esto es evidencia de entrenamiento supervisado real para **clasificación de intención**, no comprensión general ni el RNN narrativo. Se conserva como cabeza auxiliar complementaria y se mantiene su atribución CC BY 4.0.
- Artefacto agregado y modelo atribuido: [ejecución 48055228147](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055228147).


## 2026-12-08 — DATA-148 ampliado: 29 páginas verificadas, 27 idiomas

- Se revisaron los 20 candidatos nuevos del descubrimiento metadata-only. Se admitieron 19 obras nuevas y se fijaron sus revisiones exactas; se excluyó el candidato español de 1608 por duplicar Don Quijote ya presente en la edición de 1842. Se dejó en espera el candidato árabe de 1905 porque la edición incorpora un índice atribuido a Muhammad Masoud cuya fecha de fallecimiento no quedó verificada.
- El manifiesto ahora contiene **29 páginas exactas, 27 obras y 27 idiomas base**: las 10 páginas ya admitidas más 19 obras nuevas (en, fr, ja, pt, nl, sv, pl, ru, de, zh, it, ko, ro, fa, ur, da, he, th, no). Cada una tiene pageId/revisionId fijados y transcripción CC BY-SA 4.0; la revisión posterior distinguió la declaración Dublin Core específica de la página (CC BY-SA 3.0 y GFDL) del valor REST 4.0 por defecto del wiki. El manifiesto ahora selecciona CC BY-SA 3.0 y conserva el valor por defecto 4.0 por separado.
- Revisión de derechos asistida por IA en jurisdicción Brasil: art. 41 de la Ley 9.610/1998, plazo de 70 años desde el 1 de enero siguiente a la muerte del último autor/editor relevante. Se revisaron también las capas editoriales: Cheng Weiyuan (1818) y Gao E (1815) para la edición china; Baek Du-yong (1872–1935) para la edición coreana; Foroughi (1877–1942) para la selección persa; y los dos compiladores noruegos, tomando la muerte más tardía. La página japonesa conserva la atribución de entrada/corrección Aozora y la licencia CC BY-SA 4.0. Esta revisión no se presenta como certificación legal ni humana independiente.
- El workflow de adquisición/paquete se amplió a 29 páginas/27 idiomas/27 obras. Para mantener el presupuesto de cómputo duro con el paquete externo mayor, la búsqueda del RNN pasa a una época por candidato (tres pesos de clase), y la calibración de umbrales por tarea se hace exclusivamente sobre el split calibration; el holdout sigue intacto.


## 2026-12-08 — recibos complementarios y corrección de licencia

### Adquisición externa y cobertura
- MASSIVE 1.1: 479.109 ejemplos aceptados, 29 locales exactos y 28 idiomas base. El clasificador auxiliar de intención completó 10 épocas; test accuracy 43,44% y macro-F1 39,30%.
- Tatoeba CC0: 86.954 oraciones aceptadas en 20 idiomas base. Cinco idiomas alcanzaron volumen suficiente para el clasificador inicial; 15 quedan con volumen bajo y 10 sin ejemplos.
- El auditor de unión externa valida presencia de datos en 30/30 idiomas base al combinar recibos MASSIVE y Tatoeba. Esta cifra no demuestra competencia ni cobertura de las 97 variantes.

### RNN multitarea: recibo de baseline adicional
- Run 48057049091: RNN v0.5.0 de ocho cabezas, con 3.954 ejemplos de entrenamiento, 1.496 de calibración, 10.368 de evaluación y 298 ejemplos LitBank train-only.
- En este run concreto, accuracy de evaluación contra weak labels 80,72%, macro-F1 medio 46,82% y balanced accuracy media 50,04%.
- Este es un recibo de baseline LitBank-only, no sustituye los otros recibos de entrenamiento narrativo registrados en esta bitácora ni debe tratarse como el estado final del motor. No hay gold evaluation ni aptitud de producción.
- Los positivos de memory y causal en este baseline fueron 16 y 5, respectivamente; la ampliación de supervisión positiva sigue siendo prioritaria.

### Wikisource y correcciones de integración
- El descubrimiento metadata-only produjo 30 candidatos y 28 idiomas con pageId/revisionId fijados. Es un catálogo de candidatos, distinto del manifiesto de entrenamiento vigente de 29 páginas y 27 idiomas.
- La página italiana declara CC BY-SA 3.0 y GFDL en sus metadatos específicos; el REST 4.0 es el default del wiki. El manifiesto selecciona 3.0 y conserva la evidencia de ambos niveles.
- El filtro privado retiró 9 patrones numéricos en un registro y ningún correo en una ejecución previa. El texto y las coincidencias no se publicaron.
- El adaptador de secuencias admite CC BY-SA 3.0/4.0; el builder y el contrato TypeScript aceptan evidencia DC específica por página y conservan el default del sitio.
- Calidad de Área 3: workflow 48059903799 completado correctamente con type-check y pruebas.
- Entrenamiento Wikisource integrado: workflow 48059903802 pasó compilación y gate de derechos; la adquisición exacta continúa en curso. No se contabiliza aún como corpus entrenado.

### Siguientes acciones
1. Terminar adquisición y construir el paquete externo train-only.
2. Verificar que la secuencia y el paquete conservan licencias por obra/página y el recuento de redacciones.
3. Entrenar y comparar métricas por cabeza, especialmente memory y causal.
4. Mantener métricas independientes por idioma y variante; no convertir presencia de etiquetas en capacidad demostrada.


## 2026-12-08 — ajuste de presupuesto del paquete narrativo Wikisource

- La ejecución 48059903802 completó adquisición privada de 29 páginas/27 idiomas, verificación de derechos, manifiesto de secuencia y paquete weak-label. El paquete bruto produjo 41.080 ejemplos (5.135 por tarea), pero el entrenamiento no pudo comenzar porque el presupuesto de 1.500 millones de operaciones exigía una ventana inferior al mínimo de 32 tokens. No se publicó ni retuvo checkpoint.
- Corrección aplicada: muestreo determinista estratificado de hasta 24 ejemplos por obra/tarea, con selección equilibrada de positivos y negativos y conservación de positivos raros cuando no superan el cupo. Máximo teórico: 5.184 ejemplos externos; el informe conserva cantidades anteriores y posteriores al muestreo.
- Se añadieron pruebas de determinismo, balance y conservación de positivos, y el workflow ahora concilia ejemplos, etiquetas, límite y presupuesto antes de entrenar.
- Calidad de Área 3 pasó con los cambios del builder; el nuevo workflow 48060966042 está repitiendo la adquisición. Todavía no se registran métricas de entrenamiento de este paquete.


## 2026-12-16 — verificación del HEAD main y evidencia del motor neuronal DATA-30

- HEAD auditado: `1401e8eca718240a966f1fd76ad29bd897d2974b` (`DATA-30: validate source acquisition outcome receipts (#916)`).
- Los workflows [Cross-area contract integration #49903598254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49903598254) y [Area 2-3 narrative integration #49903598179](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49903598179) finalizaron `success`. La suite de Área 2 registró 3.078 pruebas aprobadas y cero fallidas.
- El log de CI ejecutó realmente el motor neuronal independiente sobre 1.940 escritos originales asistidos por IA: 1.164 train, 194 validation y 582 test; MLP y Transformer consumieron 1.920 muestras cada uno; el holdout registró 5,5600068632 bits/byte y perplejidad 262,6345119762. La evaluación técnica cubrió 30/30 idiomas y 97/97 variantes.
- Los datos de esta ejecución son corpus propio asistido por IA, no autoría humana ni gold. No hay evidencia en estos workflows de que el entrenador BPE multifuente haya consumido snapshots públicos frescos; los fixtures de integración prueban el cableado, no sustituyen el recibo de una adquisición real.
- El registro del HEAD endurece la validación de estados de adquisición: fuentes admitidas con documentos, fuentes omitidas con advertencia y respuestas IndicCorp malformadas rechazadas sin fallback silencioso.
- Se añadió el informe [DATA30_VERIFICACION_MAIN_2026-12-16](reports/DATA30_VERIFICACION_MAIN_2026-12-16.md) y su referencia en el índice operativo.
- Estado: CI y entrenamiento neuronal propio verificados; entrenamiento BPE externo real, comparación pareada con fingerprint idéntico, mejoras por variante y comprensión/fluidez general siguen pendientes. DATA-30 continúa abierto.


## 2026-12-16 — eliminar el cuello de botella global de idiomas con baja disponibilidad

- Auditoría de `makeSamples` en `neural-subword-language-model.mjs`: el cupo común se calculaba con el mínimo de muestras disponibles entre todos los idiomas. Un solo idioma con poca disponibilidad reducía innecesariamente el entrenamiento de los otros 29, aunque tuvieran muestras válidas sin usar.
- Corrección aplicada a MLP y Transformer: ahora cada idioma tiene su propio cupo `min(perLanguageLimit, globalLanguageBudget, availableSamples)`; la asignación sigue siendo round-robin y nunca duplica ni sobre-muestrea ejemplos. Si un idioma agota sus muestras, los demás pueden consumir el presupuesto restante hasta su propio límite.
- Los recibos de ambos optimizadores ahora registran `selectedSamplesByLanguage`, `perLanguageSampleQuotas` y `unusedSampleBudget`, además de la disponibilidad previa. Se conserva `commonLanguageSampleQuota` como métrica diagnóstica de compatibilidad, no como límite global.
- Se versionó la política como `per-language-availability-round-robin-v2` dentro de la configuración que entra en el fingerprint del checkpoint; los checkpoints generados con la política anterior no se reanudan silenciosamente como si tuvieran la misma selección de muestras.
- Nueva regresión: una lengua de baja disponibilidad aporta sus 4 muestras reales mientras dos lenguas con capacidad aportan 100 cada una; se espera aprovechar 204 muestras en lugar de limitar las tres a 4 cada una. La prueba también comprueba que el recibo declara las muestras seleccionadas y el presupuesto no utilizado.
- Archivos: `scripts/neural-subword-language-model.mjs`, `tests/neural-subword-language-model.test.mjs`.
- Estado de validación: cambios publicados en `main`; CI del HEAD final pendiente. No se declara el nuevo comportamiento aprobado hasta que finalice la suite.


## 2026-12-16 — regresión ampliada de cupos por idioma en MLP y Transformer

- Se amplió la prueba de disponibilidad desigual para ejecutar también el Transformer con los mismos documentos y límites que el MLP.
- La prueba verifica en ambos optimizadores: inglés con 4 muestras disponibles y seleccionadas; español con 100; chino con 100; total 204; presupuesto máximo 300 y 96 no usados; cuotas declaradas exactamente `{ en: 4, es: 100, zh: 100 }`.
- Se aclaró el criterio del algoritmo: el presupuesto se divide por igual entre idiomas base para proteger el balance. Si un idioma no dispone de todas sus muestras, esa falta no reduce las cuotas de los demás; el remanente queda deliberadamente sin usar en lugar de sobreponderar idiomas con más recursos. La prioridad es incorporar nuevos datos al idioma escaso, no repetir datos abundantes.
- El recibo MLP y Transformer expone disponibilidad, selección real, cuota y presupuesto no utilizado. La política `per-language-availability-round-robin-v2` permanece incluida en el fingerprint de checkpoints.
- Archivos modificados: `scripts/neural-subword-language-model.mjs`, `tests/neural-subword-language-model.test.mjs`.
- Validación: el commit de la prueba MLP+Transformer y la aclaración de política se publicaron en `main`; CI del HEAD final sigue pendiente. No se afirma que la regresión ya haya pasado.

## 2026-12-16 — integridad verificable del presupuesto real de muestras

- Se endureció `assertData30NativeOptimizerCoverage`: cuando el modelo incluye los diagnósticos del muestreador v2, ahora valida que disponibilidad, selección y cuotas cubran exactamente los idiomas del catálogo y que los conteos sean positivos.
- La selección declarada debe coincidir con `samplesByLanguage`; la cuota de cada idioma debe ser exactamente el mínimo entre su disponibilidad, el límite configurado y el presupuesto global por idioma.
- El recibo también comprueba que `samples + unusedSampleBudget` coincide con `config.maxSamples`. Así, una cuota falsificada, un consumo no conciliado o un presupuesto residual incorrecto bloquean el informe.
- El informe multifuente ahora conserva para MLP y Transformer `availableSamplesByLanguage`, `selectedSamplesByLanguage`, `perLanguageSampleQuotas` y `unusedSampleBudget`, permitiendo localizar dónde falta corpus sin confundir disponibilidad con consumo efectivo.
- Se añadieron regresiones negativas para cuotas, selección y presupuesto manipulados. Los fixtures históricos sin diagnósticos v2 siguen siendo válidos para las pruebas unitarias de compatibilidad.
- Archivos modificados: `scripts/train-data30-native-wikisource-subword.mjs`, `tests/train-data30-native-wikisource-subword.test.mjs`.
- Validación: los workflows anteriores del commit `5946646` finalizaron correctamente; los cambios de esta tanda aún requieren la ejecución de CI en el nuevo HEAD. No se afirma todavía que las nuevas pruebas hayan pasado.
- Ampliación de la puerta de integridad: el presupuesto global por idioma debe coincidir con `max(1, floor(maxSamples / idiomas))`; además, la prueba del runner comprueba que MLP y Transformer publican los cuatro diagnósticos de muestreo.
- La ejecución de CI del HEAD anterior `5946646` terminó con éxito en ambos workflows de integración. Los workflows del nuevo HEAD están en cola; esa validación no se extrapola a los commits nuevos.

## 2026-12-16 — comparación pareada exige consumo externo verificable en ambos optimizadores

- Se cerró una brecha en el comparador de corridas: antes bastaba con que el informe declarara una fuente externa admitida; eso no demostraba por sí solo que sus ejemplos hubieran llegado a los optimizadores.
- Para toda corrida marcada como entrenamiento externo, el comparador ahora exige recibos samplesBySource válidos tanto para MLP como para Transformer. Cada fuente declarada debe registrar al menos una muestra consumida en ambos modelos y la suma por fuente debe coincidir exactamente con el total de muestras del optimizador.
- La salida comparativa expone los conteos de muestras externas realmente consumidas por MLP y Transformer, separados de los documentos admitidos. Así no se confunden documentos disponibles, documentos incorporados y muestras procesadas.
- Se agregaron regresiones para fuente declarada pero no consumida y para totales de muestras inconsistentes.
- Archivos modificados: scripts/compare-data30-neural-runs.mjs, tests/compare-data30-neural-runs.test.mjs.
- Validación pendiente de CI para este commit; no se afirma ejecución local ni entrenamiento neuronal en esta tanda.


## 2026-12-16 — corrección de validación del comparador tras CI

- La primera ejecución de CI encontró que la prueba de totales inconsistentes recibía el mensaje de error genérico de fuente no consumida, porque ambas condiciones estaban agrupadas en una sola rama.
- Se separaron los rechazos: los totales de `samplesBySource` que no igualan `optimizer.samples` ahora generan un error específico; la falta de consumo de una fuente externa mantiene su propio diagnóstico.
- Esto mejora la precisión del control y permite que la regresión compruebe exactamente la condición que pretende cubrir. La nueva ejecución de CI queda pendiente.


## 2026-12-16 — proporción de consumo externo en los optimizadores

- El comparador ahora presenta, además del conteo absoluto de muestras externas, su proporción sobre todas las muestras procesadas por cada optimizador.
- La proporción se calcula por fuente e independientemente para MLP y Transformer; esto permite ver si una fuente externa tiene presencia marginal o significativa en el lote realmente entrenado, sin confundirla con el volumen de documentos admitidos.
- Se añadieron aserciones de regresión con proporciones esperadas de 0,333333 y 0,4 en el fixture controlado.
- Esta métrica describe composición del entrenamiento; no demuestra por sí sola mejora de calidad. La mejora debe seguir midiéndose con el held-out idéntico.
- Validación CI pendiente para este cambio.


## 2026-12-16 — cierre de fuentes no declaradas en recibos de entrenamiento

- Se endureció el comparador de ejecuciones externas: ahora exige que ambos optimizadores acrediten consumo de la fuente original del proyecto y solo de las fuentes externas declaradas y admitidas en el recibo de procedencia.
- Se rechazan explícitamente fuentes adicionales no declaradas, incluso si sus conteos hacen cuadrar el total de muestras.
- Se protege la suma de muestras frente a desbordamientos de enteros seguros de JavaScript.
- Se añadieron regresiones para consumo desde una fuente no declarada y para desbordamiento de los totales.
- Esto evita que una ejecución sea presentada como reproducible y conforme cuando el recibo incluye fuentes que no aparecen en su manifiesto de admisión.
- Validación CI pendiente; no se afirma un nuevo entrenamiento.


- Ajuste posterior de fixtures: los recibos sintéticos de regresión usan ahora el identificador real de la fuente original de Área 2 (`AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS`), para que las pruebas de fuente externa no declarada y de desbordamiento alcancen las condiciones que pretenden verificar.


## 2026-12-16 — separar admisión de corpus y consumo efectivo por el optimizador

- La auditoría detectó que el recibo de adquisición de IndicCorpV2 etiquetaba los documentos admitidos como `admitted-and-used-for-training` antes de ejecutar MLP y Transformer. En ese punto del flujo solo se había preparado y admitido el feed; todavía no existía evidencia de consumo por los optimizadores.
- Se corrigió el estado a `admitted-for-training`. El consumo real continúa acreditándose únicamente después del entrenamiento mediante `samplesBySource`, `samplesByLocaleAndSource` y las validaciones del comparador de corridas.
- Se actualizó la prueba de contrato para impedir que el recibo de adquisición afirme entrenamiento anticipadamente. La distinción es deliberada: preparado/admitido no equivale a usado; usado no equivale a mejora de calidad.
- Validación CI de este cambio: pendiente. No se ejecutó un nuevo entrenamiento en esta tanda.


## 2026-12-16 — trazabilidad del consumo externo por idioma

- El muestreador registraba muestras por idioma, variante y fuente, pero no exponía directamente el cruce idioma × fuente. Esto dificultaba detectar si un corpus externo estaba siendo consumido solo en idiomas de alta disponibilidad mientras otros seguían dependiendo exclusivamente del corpus propio.
- Se añadió `samplesByLanguageAndSource` a la telemetría de MLP y Transformer y a sus recibos de entrenamiento. Los conteos reflejan muestras seleccionadas por cada optimizador, no documentos admitidos.
- Las regresiones verifican que la suma por idioma × fuente coincide con el total de muestras y que Tatoeba CC0 aparece en el consumo efectivo de cada idioma del fixture.
- La métrica permite localizar brechas de consumo por idioma y orientar la adquisición siguiente. No altera el muestreo ni implica que una fuente cubra idiomas que no contiene.
- Validación CI pendiente; no se ejecutó entrenamiento nuevo en esta tanda.

## 2026-12-16 — Consumo por idioma y fuente: paridad MLP/Transformer y validación cruzada

- Se corrigió una asimetría real detectada al revisar los recibos: el MLP emitía `samplesByLanguageAndSource`, pero el Transformer no. Ambos optimizadores generan ahora el mismo desglose a partir de las muestras efectivamente seleccionadas para entrenamiento.
- La integridad del recibo exige ahora ese mapa y comprueba tres conciliaciones: (1) idioma/fuente contra los pares locale/fuente realmente consumidos, (2) totales por fuente contra `samplesBySource`, y (3) que no aparezcan pares idioma/fuente ajenos a las entradas admitidas.
- Se ampliaron las pruebas con casos de discrepancia y pares no admitidos. La prueba de balance de familias comprueba el desglose por idioma/fuente en MLP y Transformer.
- Esto mejora la trazabilidad del entrenamiento y permite detectar, por idioma, qué fuentes externas llegaron realmente a cada optimizador. No incorpora datos nuevos por sí mismo ni demuestra calidad lingüística.
- Estado de ejecución: los cambios están publicados en `main`; la validación de GitHub Actions para el HEAD final debe comprobarse por separado. No se declara un nuevo entrenamiento ni una mejora de métricas hasta disponer de un artefacto generado por ese HEAD.

## 2026-12-16 — Comparación de consumo externo por idioma (MLP y Transformer)

- Se amplió `compare-data30-neural-runs.mjs`: para aceptar una ejecución con fuentes externas ya no basta con que cada fuente aparezca en el total global del optimizador. El informe debe incluir también `samplesByLanguageAndSource` y sus sumas deben conciliar exactamente con `samplesBySource` y el total de muestras de ese optimizador.
- Se rechazan claves idioma/fuente mal formadas, conteos no positivos/no seguros y fuentes no declaradas en el recibo por idioma. Se conserva la exigencia de que cada fuente externa admitida tenga consumo demostrable tanto en MLP como en Transformer.
- El comparador ahora publica la proporción de muestras externas por idioma y por optimizador, además del porcentaje global. Esto permite identificar si una fuente externa solo alimentó algunos idiomas sin confundir admisión global con cobertura lingüística.
- Se añadieron regresiones para conciliación idioma/fuente, y se amplió la prueba de comparación válida para verificar porcentajes por idioma en ambos modelos.
- Alcance: diagnóstico del consumo real registrado por los optimizadores; no fuerza cobertura externa 30/30 cuando una fuente no ofrece esos idiomas, no sustituye adquisición adicional y no demuestra comprensión ni calidad generativa.
- Estado: cambios publicados en `main`; workflows de integración y suite completa deben terminar sobre el HEAD final antes de declarar validación aprobada. No se ejecutó un nuevo entrenamiento en esta tanda.

## 2026-12-16 — DATA-30: corrección del límite de épocas para reanudación BPE

- La CI del commit `f837896a0ca1503c64dbe85e0663b74eeb0ccfde` detectó un fallo reproducible en la prueba de reanudación exacta de MLP y Transformer BPE: la prueba compara una ejecución de seis épocas con otra reanudada hasta seis, pero ambos entrenadores rechazaban configuraciones superiores a cuatro (`epochs inválidos`).
- Se corrigieron las dos guardas de configuración de `2/scripts/neural-subword-language-model.mjs`: el máximo acumulado pasa de 4 a 100 épocas, alineado con la variable `DATA30_INDICCORP_BPE_EPOCHS` documentada para el entrenamiento reanudable.
- El cambio no altera el optimizador, los pesos, los datos ni las métricas; permite que la política de reanudación ya implementada ejecute los objetivos acumulados superiores a cuatro en lugar de abortar.
- Commit de corrección: `cf4e69ef9b675efe1cfb5e4d936b1e7d2e263526`.
- Evidencia previa: la suite de Área 2 había fallado únicamente en la prueba 890 por este límite; las pruebas restantes registraron 3.077 aprobadas y 1 fallida. El build y las integraciones 2→3 finalizaron correctamente.
- **Pendiente de verificación:** CI del nuevo HEAD y entrenamiento real acumulado con checkpoints persistentes. No se contabiliza todavía como mejora de pérdida ni como consumo de corpus externo.

## 2026-12-16/17 — DATA-30: nueva adquisición CC0 y entrenamiento neuronal externo iniciados

- Se actualizó el flujo activo `.github/workflows/area2-external-corpus-intake.yml` para etiquetar la recuperación Tatoeba CC0 con `2026-12-16` en lugar de `2026-12-12`. La descarga sigue siendo del export oficial CC0 y el contenido permanece en staging privado y train-only.
- El flujo integra en un mismo entrenamiento los registros Tatoeba CC0, páginas Wikisource fijadas por manifiesto y revisión previa, e IndicCorpV2 CC0 (bn, hi, ta, ur). El script `train-neural-character-language-model.mjs` alimenta el motor autoregresivo y los candidatos BPE MLP/Transformer; las verificaciones exigen evidencia de consumo en el optimizador, no solo preparación de archivos.
- El cambio activó automáticamente la ejecución GitHub Actions `49948660272` desde el commit `1198586c95de6caee15450eb274fd7a35a0e91ae`.
- Al registrar esta entrada, la ejecución estaba en fase de preparación del entorno Node; todavía no se afirma descarga completa, entrenamiento, mejora de métricas ni artefactos publicados.
- El flujo conserva permisos de solo lectura del contenido del repositorio, no requiere secretos API, publica únicamente checkpoints y reportes agregados, y elimina staging privado al finalizar.
- La integración general anterior de Área 2→3 terminó con 3.078 pruebas de Área 2 aprobadas, 19 pruebas de Área 3 aprobadas y prueba transversal aprobada. Esto valida contratos y regresiones, no equivale a entrenamiento externo completado.


## 2026-12-16/17 — bloqueo detectado en la ruta Wikisource del entrenamiento externo

- La inspección del código fuente, no una suposición sobre el estado de Actions, detectó una incompatibilidad previa al entrenamiento: `2/scripts/build-wikisource-neural-training-package.mjs` mantiene deshabilitado deliberadamente el puente de texto externo DATA-30 → COMPRENSIÓN-30 (`COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED = false`) y su prueba exige que el adaptador rechace esa transferencia.
- El flujo activo intenta ejecutar precisamente ese adaptador en su paso de conversión. Por tanto, no se debe afirmar que Wikisource será consumido por el motor mientras no exista una ruta compatible con la política. No se modificó ni se eludió esa salvaguarda.
- Se detectó además una discrepancia de versión: el manifiesto Wikisource vigente declara `2026-12-15-multilingual-wikisource-50-pages-39-works`, mientras el paso del flujo referencia una carpeta de preparado con versión `2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works`. Debe alinearse la ruta de entrada con la versión real del manifiesto.
- Existe una vía nativa DATA-30 ya implementada en `wikisource-native-training-intake.mjs` y en `train-neural-character-language-model.mjs`, separada del puente de Área 3. La corrección pendiente debe conectar el preparado de Wikisource a esa admisión nativa, conservar validación de licencia, pin de página/revisión, hash, train-only, deduplicación y exclusión de solapamientos; no debe reactivar el puente bloqueado.
- Ejecución observada: GitHub Actions `49948660272`; Tatoeba CC0 descargado y preparado correctamente; la adquisición Wikisource seguía ejecutándose al registrar esta entrada. El paso de entrenamiento no había comenzado y no hay todavía métricas posteriores ni checkpoints publicados.
- Próxima acción técnica: adaptar la conversión y el consumo para la ruta nativa de Área 2, añadir pruebas de contrato y de rechazo del puente, y verificar que el informe acredita muestras Wikisource realmente seleccionadas por los optimizadores. No tocar el flujo de Área 3 ni presentar la descarga como aprendizaje.


## 2026-12-16/17 — conectar Wikisource a la admisión nativa de DATA-30 sin abrir el puente de Área 3

- Se corrigió `2/scripts/build-wikisource-neural-training-package.mjs`: el comando de compatibilidad ya no intenta construir un paquete para COMPRENSIÓN-30. Valida los registros con `admitNativeWikisourceTrainingRecords` y conserva los JSONL originales como entrada nativa de Área 2. Las exportaciones históricas del puente siguen rechazando la transferencia y `COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED` permanece en `false`.
- La resolución de entrada ahora usa la versión declarada por el manifiesto vigente (`2026-12-15-multilingual-wikisource-50-pages-39-works`) dentro del almacén privado de adquisición. Si el flujo invoca la ruta histórica de 35 páginas, no se crea un alias con una versión falsa: se localiza el archivo real de la versión actual y se valida contra el manifiesto.
- Se adaptó `2/scripts/train-neural-character-language-model.mjs` para reconocer registros Wikisource nativos recibidos mediante la ruta de compatibilidad del flujo, ejecutar la admisión DATA-30 y mantener los filtros train-only, licencia, pin de página/revisión, hash, deduplicación y exclusión de solapamientos con validación/test. Los paquetes externos legacy siguen pasando por su validador separado.
- Se añadieron pruebas para confirmar que el puente Área 3 permanece cerrado, que el staging nativo conserva los registros y que los hashes alterados se rechazan antes de entrenar.
- El manifiesto actual tiene 50 páginas en los 30 idiomas base. 49 tienen estado de calidad no registrado y una está marcada como transcripción sin corregir; el intake nativo excluye esta última por defecto. Esto es cobertura de fuente preparada, no evidencia de consumo por los optimizadores.
- Commits de esta tanda: `b5c74043a8a1060293a4c51feda5c612e10326dd` (staging nativo), `4802a8cf01e7c632602f8254810748cc298bb24d` (consumo nativo en el entrenador) y `d48f0f2da42c36139f825fc726b2090876d25f65` (pruebas).
- Validación CI del HEAD `d48f0f2` pendiente; la ejecución de adquisición anterior sigue ocupando el grupo de concurrencia y el nuevo entrenamiento externo está en cola. No se afirma todavía consumo de Wikisource, métricas mejoradas ni checkpoints nuevos.


## 2026-12-17 — integridad de contenido en la caché de tokens BPE

- La validación existente de la caché BPE comprobaba la identidad del tokenizador, procedencia y registro, IDs dentro del vocabulario y conciliación de longitud UTF-8. La revisión identificó que una secuencia de IDs distinta podía conservar la misma longitud total y superar esas comprobaciones.
- Se reforzó `resolveEncodedDocuments` para decodificar los IDs almacenados y exigir igualdad exacta con el texto original antes de entregar la caché a MLP o Transformer. La comprobación es lineal en el tamaño codificado y evita volver a ejecutar el algoritmo BPE completo.
- Se añadió una regresión que sustituye un token de un byte por el token válido `b:00`, conserva el recibo de longitud UTF-8 y exige que el entrenador rechace el texto reconstruido distinto.
- Alcance: integridad de la entrada reutilizada; no cambia corpus, selección de muestras, arquitectura, hiperparámetros ni pesos. No se declara entrenamiento nuevo ni mejora de pérdida por esta corrección.
- Validación automatizada del HEAD posterior: pendiente de GitHub Actions.


## 2026-12-17 — comparación pareada completa de MLP y Transformer BPE

- Se amplió `compare:data30-neural-runs` para reconocer los informes del runner nativo BPE y comparar también el MLP, además del Transformer que ya estaba soportado.
- Ambos modelos exigen el mismo fingerprint y cantidad de documentos de test entre baseline/candidato; sus métricas globales, por 30 idiomas y por 97 variantes se comparan por separado. Se rechaza cualquier evaluación que declare ejemplos externos en held-out, y se exige presencia simétrica del MLP en ambos informes.
- Se conserva intacto el contrato de salida histórico de Transformer (`overall`, `byLanguage`, `byVariant`) y se añade `byModel.mlp` / `byModel.transformer` para inspeccionar los dos candidatos sin romper consumidores anteriores.
- Se incorporaron pruebas sintéticas para mejora pareada MLP/Transformer, cobertura 30/97, fingerprint compartido, ausencia de ejemplos externos en test y compatibilidad con informes históricos que solo contienen Transformer.
- Esto mejora la evaluación reproducible; no incorpora datos ni ejecuta un entrenamiento. La mejora o regresión real solo se declarará cuando existan dos informes de ejecución con el mismo fingerprint de test.


## 2026-12-17 — informe pareado BPE dentro de la ejecución multifuente real

- El entrenador autoregresivo ya ejecuta BPE-MLP y BPE-Transformer sobre los mismos documentos train-only. Ahora genera además `data30NativeSubwordPairedRun` dentro del informe privado existente, sin repetir descargas, tokenización ni optimización.
- El nuevo recibo contiene el fingerprint SHA-256 del test propio (IDs, tags exactos y hash del texto normalizado), métricas globales y agrupadas de MLP/Transformer, consumo de muestras por fuente e idioma, checkpoints/épocas y recibos de licencia/versión de las fuentes externas efectivamente consumidas por ambos optimizadores.
- Los documentos externos no consumidos por ninguno de los optimizadores se identifican separadamente y no se cuentan como aprendizaje. Una fuente externa consumida por solo uno de los dos modelos bloquea el recibo pareado. Tatoeba incorpora su versión y CC0 desde el recibo fresco de adquisición; Wikisource, MOT e IndicCorp conservan sus metadatos por documento.
- El comparador admite tanto el recibo independiente como el informe completo existente que lo contiene. También permite los múltiples IDs propios `AREA2-DATA*` sin aceptar fuentes no declaradas.
- Se añadieron pruebas sobre huellas, conciliación de muestras, fuentes no consumidas, fuentes parcialmente consumidas, metadatos/licencias train-only y envoltura del informe completo.
- El siguiente push de este entrenador activa el flujo de adquisición/entrenamiento ya existente; solo los resultados CI posteriores podrán confirmar descarga, consumo de muestras, checkpoints y métricas reales. Esta implementación no afirma anticipadamente que el entrenamiento se haya completado ni que las métricas hayan mejorado.

- Ajuste adicional de interoperabilidad de recibos: el informe pareado normaliza `sourceVersion`/`sourceLicense` desde `datasetVersion`/`license` para MOT e IndicCorp, y toma la versión/licencia CC0 de Tatoeba desde su recibo agregado porque el adaptador de Tatoeba reduce el registro para entrenamiento. La procedencia original no se altera.

- La primera ejecución CI del recibo pareado encontró y aisló un nombre incorrecto del predicado de objeto en la adaptación del comparador. Se corrigió para reutilizar `obj`, el helper ya definido; las métricas/modelos/entrenamiento no se modifican.

- Se amplió la procedencia por fuente para conservar múltiples licencias legítimas dentro de un mismo release (por ejemplo, obras Wikisource de dominio público, CC-BY y CC-BY-SA): se publica el conjunto ordenado y un resumen combinado, sin reducirlo a una licencia inventada.
- Se ajustó la expectativa de la regresión de metadatos a la nueva validación explícita del recibo de licencia por documento.


## 2026-12-17 — corte CI de Área 2 y adquisición CC0 separada de consumo

- Área 2→3 run 50041685593 terminó SUCCESS sobre el commit f0712b4: 1.689 pruebas Área 2, 3.078 pruebas Área 3 y 19 contratos de integración aprobados. La integración transversal run 50041685442 había pasado builds 1/2/3, suites 1/2 y auditorías de corpus, pero la suite de Área 3 seguía en curso al sondeo; no se marca como resultado completo.
- En HEAD b092acb, el run 50042108712 había pasado builds, unión externa y auditorías de intake/calidad; la suite de Área 2 aún estaba en ejecución. La regresión añadida para licencias mixtas de Wikisource queda pendiente de este run.
- Tatoeba CC0 fresco: run 50041224064 aprobó política/importación y descarga/preparación train-only. Wikisource seguía en adquisición; entrenamiento con datos externos, verificación de muestras del optimizador y checkpoints no estaban todavía acreditados.
- Smoke DATA-77 run 50041224051 estaba entrenando candidatos; no había aún evaluación publicada. El código posterior añade recibos pareados BPE de MLP/Transformer y normalización de fuentes; esto es infraestructura verificable, no evidencia de aprendizaje hasta completar una ejecución y publicar su informe.


## 2026-12-18 — trazabilidad de evidencia de respuestas narrativas

**Cambio:** el generador de respuestas narrativas de DATA-30 adjunta una verificación léxica de la respuesta completa contra los documentos suministrados. Las coincidencias devuelven documento, revisión, fragmento y offsets en puntos de código Unicode sobre el texto normalizado NFC. La ausencia de coincidencia queda explícita como `no-exact-match`, con evidencia vacía.

**Pruebas añadidas:** coincidencia española; offset Unicode de texto chino; metadatos de documento; respuesta ausente; contrato del campo de verificación en inferencia.

**Archivos de implementación:** `2/scripts/train-narrative-answer-generator.mjs`; `2/tests/narrative-answer-generator.test.mjs`.

**Documentación:** `2/docs/DATA_211_NEURAL_NARRATIVE_TEXT_GENERATOR.md` y `2/reports/DATA30_EVIDENCIA_COMPLETA_NARRATIVA_2026-12-18.md`.

**Validación pendiente:** para HEAD `47b22e138ae1c706c8d40e238b1ed8e1380fdc58`, GitHub Actions creó los workflows de integración narrativa `50279104103`, integración entre áreas `50279104191` y DATA-77 `50279104093`; al registrar esta entrada aún estaban pendientes. No se declara aprobada la suite ni la integración hasta obtener sus conclusiones.

**Límite:** coincidencia literal = trazabilidad textual, no prueba de implicación semántica, causalidad o corrección. No se añadieron textos externos ni se afirma mejora de comprensión.


## 2026-12-18 — cobertura literal parcial sin inflar soporte completo

**Cambio:** el verificador narrativo conserva `exactMatch` como comprobación estricta de la respuesta completa y añade cobertura por segmentos de puntuación/párrafo: `segmentCoverage`, recuentos, evidencia por segmento y segmentos no encontrados. Una coincidencia parcial nunca cambia el estado global a respuesta completamente respaldada.

**Pruebas:** respuesta española de dos frases con una sola frase presente (cobertura 0,5, estado global no exacto); respuesta china con segmento completo; metadatos y offsets Unicode.

**Límite:** segmentación por puntuación heurística; cobertura literal no demuestra implicación, relevancia ni causalidad. No se afirma comprensión ni mejora de calidad sin evaluación semántica independiente.



## 2026-12-18 — cobertura y frecuencia de evidencia entre capítulos

- El verificador léxico mantiene un localizador por documento coincidente y añade `occurrenceCount` para contar todas las apariciones exactas del segmento en el texto NFC, incluidas las solapadas. El offset conservado corresponde a la primera aparición del documento.
- Se agregan `evidenceDocumentCount`, `contextDocumentCount` y `evidenceDocumentCoverage`, calculados sobre los documentos que contienen al menos un segmento de la respuesta. La métrica describe distribución textual entre capítulos, no calidad semántica.
- Regresiones: una frase presente en dos capítulos y ausente en un tercero (cobertura documental 2/3), además de una palabra repetida tres veces en un documento.
- Archivos: `2/scripts/train-narrative-answer-generator.mjs`, `2/tests/narrative-answer-generator.test.mjs`, documentación DATA-211 e informe de evidencia narrativa.
- No se incorporó corpus externo ni se ejecutó entrenamiento en esta tanda. No se afirma comprensión narrativa: relevancia, implicación y causalidad siguen requiriendo evaluación independiente.
- Validación CI del nuevo HEAD pendiente; el workflow transversal del HEAD anterior aún estaba en ejecución al iniciar esta tanda.


- Regresión complementaria de trazabilidad narrativa: cuenta dos apariciones solapadas de `ana` en `banana`; verifica que un emoji suplementario anterior al fragmento cuenta como un punto de código y que `cafe\u0301` coincide con `café` después de NFC. Esto protege offsets y frecuencias sin convertir coincidencia literal en evidencia semántica.


- Diagnóstico CI #50280183540 del HEAD `11cf648`: compilaciones de `2/` y `3/`, auditoría de unión externa, preparación privada de intake, auditoría de disponibilidad/calidad y auditoría del corpus original pasaron; la suite de `2/` encontró un único fallo en la nueva prueba de distribución documental. El fixture esperaba dos coincidencias exactas de una frase con punto final, pero el primer documento contenía la frase seguida de una conjunción sin ese punto. El verificador se comportó correctamente: coincidencia literal estricta. Se corrigió el fixture para que ambos documentos contengan la misma frase exacta, sin relajar el verificador. La suite de `3/` y la integración 2→3 seguían en curso en ese momento. La repetición sobre HEAD posterior debe confirmar el arreglo.



## 2026-12-18 — repetición DATA-77 y diagnóstico de memoria

- DATA-77 run #50280183362 (HEAD `11cf648`) y run #50280617835 (HEAD `609a024`) terminaron SUCCESS. Se descargaron ambos artefactos de informe agregado y se comparó su JSON completo: todos los campos y valores son idénticos. Es evidencia de repetibilidad de los informes bajo la misma configuración/semilla, no de aprendizaje adicional ni de comprensión humana.
- Ambos informan 1.940 escritos originales; 457/187/1.296 documentos train/calibration/test; 7.304/3.352/18.296 ejemplos; 0 ejemplos externos; cobertura nominal 30/30 idiomas y 97/97 variantes.
- Métricas débiles de test repetidas: recall positivo macro 17,63%, macro-F1 50,34%, balanced accuracy macro 51,76%. Recall positivo por tarea: character 7,35%; memory 0%; event 5,06%; dialogue 36,46%; reference 61,87%; temporal 7,35%; causal 21,74%; coherence 1,18%.
- Memoria, 789 consultas test: balanced accuracy 48,40%→56,94% y no-answer recall 47,87%→93,09%, a costa de answerable recall 48,92%→20,80%, query accuracy 45,12%→37,26% y MRR 94,93%→93,93%. Es un trade-off de abstención, no una mejora global.
- Ambos informes siguen marcados `development-diagnostic-not-final-independent-holdout`, `goldEvaluation=false`, `productionEligible=false`; no son evaluación gold humana. No consumieron corpus externo ni publicaron texto fuente/checkpoints.


- Se añadieron huellas SHA-256 sobre UTF-8/NFC para respuesta (`answerSha256`), fragmento (`excerptSha256`) y documento completo (`documentSha256`). El hash documental se calcula una vez por documento por llamada. Tests comprueban formato, estabilidad con revisión distinta y cambio ante modificación de contenido. Los hashes detectan identidad/cambio de snapshot, pero no autentican origen ni demuestran respaldo semántico.


- Tercera ejecución DATA-77 #50281153449 (HEAD `bd24a0d`) finalizó SUCCESS: build + suite COMPRENSIÓN-30, entrenamiento de ocho cabezas, verificación de procedencia, publicación solo de métricas agregadas y eliminación del checkpoint privado pasaron. El JSON del artefacto se comparó byte a byte con los JSON de #50280183362 y #50280617835: mismo SHA-256 `e1dbb282b7526635b25803ce43dc05989b38d931802e71b43a7a92fff9d4afa4`. Tres ejecuciones reproducibles; no mejora de calidad. Las métricas siguen débiles y no gold; el HEAD posterior con fingerprints de evidencia necesita CI propio.


- Recuperación narrativa: el ranking solo recibe `anchorBoost` de anclas `supported`. Los estados `candidate` y `ambiguous` permanecen visibles y trazables, pero no modifican scores. Nuevos contadores `supportedAnchorCount` / `unconfirmedAnchorCount` y tests que comparan resultados con/sin anclas. Es un endurecimiento contra sesgo de hipótesis, no una mejora de recall declarada.


- Evaluador narrativo: añadió `questionWithoutEvidenceCount`, `answerabilityCounts` y `byTask`. `questionCount` ahora refleja todas las preguntas del split, mientras Recall@k/MRR usan explícitamente solo preguntas con evidencia. Test añadido con pregunta insuficiente sin spans: se cuenta en cobertura/answerability sin contaminar recall de localización.


- Corrección DATA-30 del evaluador narrativo: Recall@1/3/5 usaba `questionCount` (todas las preguntas) como denominador, aunque las preguntas sin spans gold se excluían del ranking. Ahora usa `questionWithEvidenceCount`, alineado con MRR y con la definición de recuperación. Regresión añadida: incorporar una pregunta `insufficient-information` no debe alterar Recall/MRR del conjunto respondible. Código, test, DATA_209 y bitácora actualizados; pendiente CI de esta rama, sin entrenamiento nuevo ni mejora de capacidad declarada.


- 2026-12-18 — recuperación narrativa de documentos largos: corregido el límite prefix-only que descartaba toda oración posterior a `maxCandidatesPerDocument`. El recuperador ahora cuenta oraciones y selecciona posiciones deterministas distribuidas por el documento completo (incluye principio y final; con presupuesto 1 toma el centro), manteniendo offsets y anclas trazables. Añadidas regresiones para evidencia al final de una historia larga y presupuesto unitario. Pendiente compilación/CI; no se ejecutó entrenamiento ni se declara mejora semántica. El muestreo uniforme puede omitir evidencia intermedia y debe compararse en test real antes de aumentar su presupuesto por defecto.

- Comprobación aislada del algoritmo de muestreo ejecutada con Node v22.16.0: fixture de 81 oraciones con presupuesto 5 seleccionó índices 0/20/40/60/80 e incluyó el acontecimiento final; presupuesto 1 seleccionó la oración central. Es un smoke test del algoritmo equivalente, no ejecución de la suite del repositorio ni validación CI.


- 2026-12-18 — muestreo híbrido de evidencia narrativa: el límite por documento combina posiciones distribuidas por toda la historia con candidatos de mayor puntuación léxica respecto de la pregunta. La selección léxica usa un min-heap acotado al presupuesto restante; no consulta respuestas esperadas ni almacena todas las oraciones. Añadida regresión para evidencia relevante en zona central de documento extenso. Se conserva el caso de presupuesto unitario y el de evidencia final. Esto mejora cobertura potencial de recuperación léxica, no demuestra comprensión ni garantiza encontrar paráfrasis. CI y suite completa pendientes.

- Smoke test aislado del muestreo híbrido con Node v22.16.0: historia de 81 oraciones, presupuesto 5; la selección mantuvo extremos y añadió la oración central con `Mara escondió la llave de plata` por su puntuación léxica (0,76 frente a 0,01 de las frases de relleno). Se comprobó el min-heap acotado y el límite de cinco candidatos. No equivale a ejecutar el módulo TypeScript compilado ni la suite del repositorio; CI sigue pendiente.


- 2026-12-18 — puente entre memoria de eventos y recuperación narrativa: nuevo `createNarrativeEvidenceAnchorsFromObjectEventGraphs` adapta evidencia de nodos de evento de grafos revisados a anclas `event-mention`, conservando proyecto/documento/revisión/offsets/extracto. El recuperador vuelve a validar el span contra el texto exacto antes del ranking y mantiene el impulso solo para anclas `supported`. Añadida regresión para conversión, trazabilidad y rechazo de revisión/extracto inconsistentes. El adaptador ahora recibe snapshot/proyección/metadatos y ejecuta internamente `validateNarrativeObjectEventGraphProjection`; además rechaza proyecto ajeno y proyecciones duplicadas por documento/revisión. La validación no autentica criptográficamente al revisor. Test sintético añadido, no ejecutado; build/typecheck/suite/CI/benchmark y evaluación con corpus revisado pendientes. No se afirma mejora de recuperación ni comprensión semántica.

- Refinamiento del puente de eventos: cuando varios nodos comparten exactamente el mismo span documental, se deduplica la ancla por documento/revisión/rango para evitar impulsos repetidos sobre la misma evidencia. Test añadido; pendiente ejecución.

- Endurecimiento del puente: `createNarrativeEvidenceAnchorsFromObjectEventGraphs` requiere `expectedProjectId` y rechaza grafos de otro proyecto; evita mezclar eventos cuando IDs de documento/revisión coinciden entre proyectos. Test de aislamiento añadido; pendiente ejecución.

- Corrección de integridad del adaptador: se eliminó la confianza implícita en el caller. Cada entrada incluye snapshot, grafo y metadatos de revisión; el adaptador ejecuta `validateNarrativeObjectEventGraphProjection` antes de extraer spans, que verifica evidencia exacta, relaciones, contadores y eventos confirmados sin ambigüedades/omisiones. Rechaza múltiples proyecciones del mismo documento/revisión. Prueba reescrita para construir un grafo real mediante el proyector oficial; pendiente ejecución.

- 2026-12-18 — conservación de cronología en recuperación: cada ancla de evento incluye `eventId`, `timelineId`, `chronologyOrder`, tipo y procedencia de revisión. Si varios eventos comparten span, se conserva una sola ancla para evitar boost duplicado, pero su lista `events` retiene todos los eventos ordenados; `matchedAnchors` devuelve esa estructura al consumidor. Test verifica ambos eventos y su orden declarado. Esto no infiere causalidad ni cronología global entre capítulos. Test pendiente de ejecución.

- Refuerzo de entrada: `validateAnchors` valida cada referencia de evento (IDs únicos, timeline, orden entero, tipo permitido y timestamp ISO 8601 con zona). Tests negativos añadidos para orden fraccionario y procedencia temporal inválida; pendientes de ejecución.

- Ajuste de capacidad: el máximo de referencias de evento por ancla se alinea a 5.000, igual al límite de eventos de una proyección. La deduplicación de span mantiene todos los eventos sin duplicar el impulso de ranking.

- Inmutabilidad de procedencia: al validar anclas, se clonan y congelan las referencias de evento y su array anidado; test comprueba que la salida no expone metadatos mutables del caller.

- 2026-12-18 — reconstrucción de estado de objetos entre capítulos: nuevo `buildNarrativeObjectStateTimelines` valida lotes contra sus snapshots y reproduce eventos explícitos por objeto/línea temporal. Conserva existencia, condición, poseedor y ubicación solo cuando los eventos revisados lo respaldan; detecta transferencias/movimientos cuyo origen contradice el estado conocido, introducciones duplicadas, eventos posteriores a destrucción y empates de orden. Los ambiguos y conflictos no modifican el estado. Añadidos tests de transferencia y movimiento entre tres capítulos, eventos ambiguos/empatados, contradicción de poseedor, aislamiento de proyecto y documentos repetidos. No extrae eventos de prosa ni infiere causalidad/identidad. Tests aún no ejecutados; typecheck/build/suite/CI pendientes.

- Regresión adicional del replay: un evento `found` posterior a `destroyed` se marca como conflicto y no restaura el objeto a presente; el estado destruido permanece. Test añadido.

- Corrección guiada por CI: la primera ejecución de integración detectó `TS7006` en los callbacks que clonan referencias de evento dentro de `validateAnchors`. Se tiparon explícitamente como `NarrativeEvidenceEventReference` ambos callbacks anidados; nueva ejecución de typecheck/build pendiente.

- Memoria de objetos: se añade `uncertainFields` para distinguir el último valor confirmado de un atributo cuyo estado pudo cambiar por un evento ambiguo o conflictivo. Transferencias/movimientos contradictorios invalidan certeza de poseedor/ubicación; empates marcan los atributos afectados. Eventos posteriores explícitos pueden resolver campos inciertos. Tests cubren ambigüedad seguida de confirmación y contradicción de poseedor. CI/typecheck aún debe validar esta tanda.

- Nueva memoria de acciones por personaje: `buildNarrativeCharacterActionTimelines` consume el grafo agregado de asociaciones acción-objeto revisadas, exige una asignación explícita de timeline y orden global por arista aceptada, agrupa por referencia estable de personaje y marca empates como `ambiguous-order`. Conserva evidencia y procedencia por capítulo/revisión. No infiere cronología, alias, relaciones interpersonales ni causalidad. Añadidos tres tests y comando focalizado; typecheck/build/tests/CI pendientes.

- Endurecimiento de la memoria de acciones por personaje: `timelineId`/`edgeId` rechazan espacios exteriores y `chronologyOrder` negativo; test adicional.

- Se añade `queryNarrativeCharacterActions`: consulta memoria por referencia estable de personaje, filtros opcionales por timeline/objeto/tipo de evento, exclusión predeterminada de cronología ambigua con contador explícito y límite de salida. Se incorporan dos tests de consulta/filtros; suite focalizada ahora tiene seis escenarios. Pendiente typecheck/build/ejecución CI.

- Endurecimiento de consulta de memoria: se verifica versión del contrato, identificadores de timeline y consistencia de cada entrada con su personaje/línea temporal; se rechazan resultados manipulados. Test adicional de integridad; la suite focalizada queda con siete escenarios. Ejecución real de typecheck/tests/CI aún pendiente.

- Nueva API `queryNarrativeObjectState`: recupera estado final de un objeto por timeline, expone incertidumbre global y por campos, permite exigir certeza selectiva y omitir eventos; valida el contrato y la coherencia de snapshots/eventos. Se añaden cuatro tests de consulta, incertidumbre, ausencia de timeline e integridad. Pendiente ejecutar build y suite.

- Endurecimiento de `queryNarrativeCharacterActions`: ahora aplica el límite global de 5000 entradas y valida tipos de evento/revisiones en toda la memoria, incluso en timelines que no coinciden con el filtro consultado. Se añade test de corrupción fuera del filtro y de límite global; la suite focalizada de acciones queda con ocho escenarios.

- Endurecimiento adicional de `queryNarrativeObjectState`: comprueba IDs únicos de eventos, revisiones, tipos de evento y coherencia de snapshots `before/after`, rechazando combinaciones imposibles entre flags y referencias de poseedor/ubicación. Test adicional de transición manipulada; la suite de estado de objetos queda con doce escenarios.

- Corrección semántica de certeza en `queryNarrativeObjectState`: un atributo `unknown` o sin poseedor/ubicación conocidos ya no cuenta como cierto por el mero hecho de no tener contradicción. Los requisitos selectivos se satisfacen solo con valores conocidos y no inciertos. Se ajusta la regresión para distinguir certeza global de certeza de un campo solicitado.
