## 2026-12-12 — workflow baseline RNN convertido a gate de elegibilidad

- El workflow `.github/workflows/comprension30-neural-training.yml` dejó de invocar `train-narrative-neural-multitask.mjs` con DATA-77. Ahora instala dependencias, compila Área 3, ejecuta su suite y registra que no se leyó corpus ni se generó checkpoint.
- La concurrencia del workflow ahora cancela ejecuciones antiguas del mismo grupo para que una actualización de política detenga trabajos anteriores.
- El guard incondicional del entrenador RNN se conserva como defensa en profundidad; la nueva ruta de CI ya no espera deliberadamente el error del guard.
- El workflow DATA-30 autoregresivo continúa siendo un gate de builds/eligibilidad sin corpus read/training.
- El workflow externo conserva derechos y adquisición privada, pero los modelos autoregresivo/RNN quedan diferidos hasta que haya train/calibration/test independientes por obra; no hay fallback DATA-77.
- Verificación anterior del motor en HEAD bdf48e3e: Área 3 #48961213964, 3.073/3.073; Área 2–3 #48961214018 SUCCESS; transversal #48961213994 SUCCESS. El nuevo workflow baseline y la actualización documental están disparando CI de nuevo.
- No hay checkpoint v0.6.0, métricas comparativas ni gold humano. No declarar mejora neuronal demostrada.

## 2026-12-12 — integración cruzada completa en HEAD bdf48e3e

- Área 3 #48961213964 SUCCESS: TypeScript/build y 3.073/3.073 pruebas.
- Área 2–3 #48961214018 SUCCESS: builds independientes, auditoría de catálogo e intake, controles de duplicados/solapamiento, suites de Área 2 y 3 e integración real 2→3 PASS.
- Contrato transversal #48961213994 SUCCESS: builds y suites de Áreas 1/2/3, auditoría de paquetes de idioma, ingest local y verificación de contratos cruzados PASS.
- Gate DATA-30 #48961213958 SUCCESS: solo builds de Área 2/3 y registro de la exclusión DATA-77; no abre ni enumera corpus.
- Baseline RNN #48961214028: 3.073/3.073 pruebas PASS, luego el entrenador aborta en guard antes de leer DATA-77; verificación/publicación omitidas, cleanup privado SUCCESS, sin checkpoint.
- Workflow externo #48961213995: build y derechos por obra PASS; pin Tatoeba FAIL; Wikisource se obtuvo en staging privado, pero verify/manifest/package quedaron omitidos; autoregressive/RNN aplazados y cleanup PASS.
- No hay checkpoint v0.6.0, métricas de comprensión comparadas ni gold humano admitido. La mejora neuronal no se ha demostrado.

## 2026-12-12 — límite global de informes gold y rechazo de spans sin orden

- El evaluador gold humano ahora impone un presupuesto global de 10.000 índices ausentes conservados en las vistas previas de continuidad. Antes el límite era por grupo, lo que podía producir una salida agregada O(grupos × registros); el límite global mantiene el coste acotado. Cada grupo conserva `missingSequenceIndexesTruncated` para no presentar la vista previa como inventario completo.
- Prueba nueva con dos obras que tienen un hueco de un millón de capítulos: la suma de listas emitidas queda exactamente dentro de 10.000, y el segundo grupo declara truncamiento cuando se agota el presupuesto.
- El constructor de contexto ahora conserva spans sin offsets bajo clave de ID de ejemplo, no por texto. Si hay varios spans de un capítulo sin offset, se rechazan aunque sus textos sean idénticos; así no se deduplican accidentalmente repeticiones narrativas.
- Prueba nueva para dos spans de texto idéntico sin offsets: debe fallar por orden de fuente ambiguo; la prueba con offsets explícitos continúa pasando.
- Área 3 #48960990732 PASS: TypeScript/build, 3.073/3.073 pruebas en HEAD `a2348dd9`. Los cambios documentales posteriores vuelven a activar CI.
- Gate DATA-30 #48960990720 PASS sin lectura de corpus. Baseline #48960990749: suite 3.073/3.073 PASS y luego guard de DATA-77 antes de leer shards; cleanup privado PASS, sin checkpoint.
- Workflow externo #48960990844: build y gate por obra PASS, snapshot Tatoeba FAIL, Wikisource staging privado en curso; ningún entrenamiento habilitado. Las etapas de modelo siguen diferidas y cleanup `always()`.
- Área 2–3 y contrato transversal del HEAD anterior habían completado SUCCESS; la nueva tanda del último HEAD sigue pendiente.
- No hay checkpoint RNN v0.6.0, datos gold humanos ni métricas comparativas. No declarar mejora neuronal demostrada.

## 2026-12-12 — ensamblado de continuidad estricto y cobertura de continuidad gold

- Diagnóstico: el constructor de contexto agrupaba por continuidad y capítulo, pero no exigía identidad homogénea de idioma, variante, fuente, obra, release y licencia. Además, varios spans de un mismo capítulo podían ordenarse por orden de entrada si no había offsets.
- El motor ahora rechaza una continuidad que mezcle alguno de esos campos. Si hay más de un span distinto en el mismo capítulo, requiere `sequenceOffset` explícito, entero y único; no infiere orden desde el orden de llegada.
- Se añadieron pruebas para mezclar idiomas/fuentes, spans sin offsets, offsets válidos y prevención de fuga de spans posteriores.
- El evaluador gold humano ahora informa cobertura estructural de continuidad: grupos, registros asociados, multi-capítulo, grupos completos desde índice cero, grupos con huecos internos, grupos que empiezan después de cero, cobertura incompleta y máximo índice observado.
- Cada grupo gold incluye índices presentes, huecos internos, longitud del prefijo ausente, tareas sometidas/aceptadas y si la lista de huecos fue truncada. La vista previa está acotada por el número de registros; un salto de un millón de capítulos no materializa un millón de elementos.
- Se exige misma identidad de obra/fuente/release/licencia/idioma/variante por continuidad gold; la anotación conserva doble revisión independiente y adjudicación humana de desacuerdos. Esto no crea gold ni adjudica datos.
- Área 3 #48960015034 SUCCESS en HEAD `6e0d6031`: TypeScript/build y 3.072/3.072 pruebas.
- Área 2–3 #48959829660 SUCCESS y transversal #48959829670 SUCCESS en HEAD `6e0d6031`: suites de áreas, auditorías y contratos cruzados PASS.
- Gate DATA-30 #48960015053 SUCCESS sin corpus read/training. Baseline RNN #48960015041 pasó 3.071/3.071 y terminó en guard previo a DATA-77; cleanup privado SUCCESS, sin checkpoint. Workflow externo #48960015209: build/gate por obra PASS; Tatoeba pin FAIL; Wikisource staging privado, luego pasos de verificación/manifest/package omitidos, entrenamientos diferidos y cleanup SUCCESS.
- Sin paquete autorizado con train/calibration/test independientes y sin anotación humana gold admitida. No hay checkpoint v0.6.0, métricas comparativas ni mejora neuronal demostrada.

## 2026-12-12 — validación cruzada actualizada y protección de datos heredados

- HEAD validado: `e64d78af31b4463e0f9fbea81e44a3089131387c`; PR #745 sigue en borrador.
- Área 3 #48958271497: TypeScript/build y 3.067/3.067 pruebas PASS, incluyendo flujo full-context/BPTT y memoria v2 aislada por `continuityId`.
- Área 2–3 #48958271678: compilaciones independientes de 2/ y 3/, auditoría de catálogo de corpus externo, intake, original-written quality/near-duplicates y overlap audit PASS; suite de Área 2 PASS tras corregir dos fixtures sin `sourceId` y una expectativa de procedencia obsoleta. La suite de Área 3 y la integración real 2→3 seguían en curso al registrar.
- Transversal #48958271483: builds independientes de 1/, 2/ y 3/, verificación de paquetes de 30 idiomas, muestras originales e ingest local PASS; suite de Área 1 PASS y suite de Área 2 en curso.
- DATA-30 autoregressive gate #48958271651 SUCCESS: compila contratos de Área 2/3 y registra la exclusión de DATA-77 sin enumerar ni leer corpus y sin ejecutar entrenamiento.
- COMPRENSIÓN-30 baseline #48958271652: suite completa 3.067/3.067 PASS; luego el script RNN termina deliberadamente en el guard previo a cualquier lectura de DATA-77. Verificación de procedencia/publicación omitidas y limpieza privada SUCCESS; no checkpoint.
- Workflow externo #48958271387: build y gate de derechos por obra PASS; pin Tatoeba falla la comprobación del snapshot y adquisición Wikisource sigue en curso. Las etapas de entrenamiento autoregresivo y RNN ya fueron sustituidas por pasos explícitos de aplazamiento (DATA-77 no elegible; Wikisource train-only sin calibration/test independiente). Cleanup continúa configurado con `always()`.
- Smoke antiguo DATA-77 de caracteres #48957820981 quedó cancelado por concurrencia mientras su paso de entrenamiento estaba en curso; la limpieza privada terminó correctamente y no se publicó artefacto. No se puede descartar lectura o cálculo parcial anterior a la cancelación, por lo que ese run no aporta métricas ni checkpoint reutilizable.
- Se corrigieron solo fixtures de pruebas de Área 2 para declarar `AREA2-test-fixture`; no se cambió el clasificador de fuentes, la allowlist ni la política de corpus. El test que ensaya reparto de familias continúa usando IDs externos admitidos solo como etiquetas de simulación controlada.
- No se ha entrenado RNN v0.6.0 ni hay métricas comparativas o gold humano. CI de software no se presenta como mejora neuronal.

## 2026-12-12 — aislamiento de memoria por obra y segunda validación de Área 3

- El estado persistente RNN ahora incluye `memoryStateVersion: 2` y `continuityId`; continuar requiere el mismo ID de obra/sesión. Se rechazan estado de esquema anterior, ID distinto/ausente, checkpoint/idioma/variante incompatibles y valores corruptos.
- El adaptador documental usa `projectId/documentId` por defecto para una inferencia aislada y exige `continuityId` explícito para reanudar un `previousState`. Las APIs de memoria reutilizan el ID guardado en el estado.
- Pruebas nuevas verifican aislamiento entre novelas y el rechazo de estados antiguos. La primera ejecución de esta modificación tuvo 3.066/3.067 porque un test comparaba estados anónimos distintos; se corrigió para proporcionar explícitamente el mismo ID en ambas pasadas.
- Área 3 CI #48957355843 SUCCESS en el HEAD `45424b7f1317cd0590ccd3230789d6b31bfa3e21`: TypeScript PASS, build PASS, 3.067/3.067 PASS.
- Área 2–3 #48957355846: builds independientes de Área 2/3 PASS; suite de Área 2 seguía en ejecución al registrar. Contrato transversal #48957355935 en cola.
- Workflow externo #48957355830: build y gate de derechos PASS; snapshot Tatoeba fijado FAIL; adquisición Wikisource seguía en curso, sin manifiesto/paquete/entrenamiento confirmados. DATA-77 baseline se cancela por la cola; el script aborta antes de leer ese corpus.
- Sin checkpoint v0.6.0 ni métricas comparativas. La corrección de aislamiento protege la continuidad entre obras; no mide recuperación de hechos ni demuestra mejora humana.

## 2026-12-12 — aislar estado recurrente por identidad de obra

- Hallazgo: el estado persistente del RNN estaba ligado al hash exacto del checkpoint, idioma y variante, pero no a la obra. Un llamante podía pasar por error el estado de una novela al capítulo de otra narración escrita en el mismo idioma y con el mismo modelo; el motor no podía detectarlo.
- Cambio en `src/narrative-neural-sequence-engine.ts`: los estados ahora llevan `continuityId` y `memoryStateVersion: 2`. Reanudar exige proporcionar el mismo ID canónico; IDs distintos o ausentes, estado de versión anterior, idioma/variante/checkpoint distintos y estados numéricamente inválidos se rechazan. El contador de fragmentos también se protege ante desbordamiento.
- `createInitialMemoryState` acepta identidad explícita de obra/sesión; las sesiones sin ID crean una identidad efímera que debe reutilizarse desde el estado al continuar.
- `predictWithMemory`, `predictAllForDocument` y `predictForDocument` propagan el ID. El adaptador documental usa `documentId` por defecto para una llamada única y requiere `continuityId` explícito si recibe `previousState`.
- Calibración/evaluación utilizan IDs internos únicos por ejemplo; no comparten estados entre ejemplos.
- Pruebas nuevas: continuar con el mismo ID, rechazar ID cruzado y ausente, rechazar estados sin versión de esquema, validar el ID en predicción y actualizar la ruta adaptadora capítulo-a-capítulo.
- No se modifican corpus ni etiquetas. No es una mejora neuronal medida; es una corrección funcional de aislamiento que impide contaminar la memoria entre obras.
- CI de este cambio pendiente en el nuevo HEAD; conservar la PR en borrador.

## 2026-12-12 — bloquear entrenamiento heredado con DATA-77

- Al abrir la PR #745, los workflows configurados en `main` se activaron y uno de ellos invocaba el entrenador legacy con DATA-77; otro combinaba DATA-77 con un paquete externo train-only.
- El estado vigente del proyecto declara DATA-77, material asistido por IA, no elegible para entrenamiento, calibración, evaluación ni gold. Este trainer no debe inferir permiso del campo `project-original` ni mezclar un holdout no admisible con datos externos.
- Se añadió un bloqueo incondicional al inicio de `scripts/train-narrative-neural-multitask.mjs`, antes de `readdir`/lectura del corpus, y una prueba estática que exige que el guard preceda el primer acceso a shards.
- La adquisición externa del workflow separado sigue su propio gate de derechos; un paquete train-only no autoriza completar calibration/test con DATA-77.
- Verificación de ejecuciones: el baseline #48955923137 falló en la suite antes del entrenamiento (paso train omitido); el baseline #48956052201 pasó 3.067 pruebas y luego terminó por el guard explícito antes de leer DATA-77. El run previo #48955711116 fue cancelado en cola sin jobs. El run externo #48955711106 falló durante build y omitió gate/adquisición/entrenamiento. No se observó lectura ni entrenamiento DATA-77.
- Run externo actual #48956052376: build y gate de derechos pasaron; la verificación del snapshot Tatoeba falló y la adquisición Wikisource seguía en curso. El modelo autoregresivo requiere Tatoeba SUCCESS; el RNN, si se alcanza tras generar el paquete train-only, aborta con el guard antes de leer DATA-77. La limpieza privada está configurada como always(). La conexión GitHub no ofrece acción cancel-run; no se afirma cancelación manual.
- Se conserva la PR como borrador; la suite de software puede validarse aparte del entrenamiento, y no debe utilizarse como excusa para usar corpus no elegible.

## 2026-12-12 — RNN: flujo de contexto completo con BPTT truncado (candidato experimental)

- Rama: `research/comprension30-streamed-context-truncated-bptt-20261212`.
- Hallazgo: el RNN entrenaba sobre ventanas muestreadas, pero evaluación/inferencia recorrían el contexto completo; al continuar capítulos, la inferencia repetía marcadores de idioma/variante que el entrenamiento y la evaluación concatenada solo insertaban al inicio.
- Cambio en `src/narrative-neural-sequence-engine.ts`: versión 0.6.0; entrenamiento de secuencia completa (contexto previo por obra + texto actual), avance sobre todo el prefijo y BPTT restringido al último `maxTokens`; marcadores de idioma/variante una sola vez por continuidad; contador conservador de operaciones y presupuesto máximo de 1.500.000.000.
- El informe registra `totalSequenceTokens`, `truncatedBpttExamples`, `backpropagationHorizonTokens` y `trainingOperations`; los checkpoints antiguos quedan incompatibles de forma explícita.
- Pruebas nuevas: continuidad full-context en las ocho tareas, cobertura 100 % de los tokens de entrada, serialización del checkpoint y equivalencia del estado oculto entre capítulos procesados por separado y texto concatenado.
- Documentación: `docs/EXPERIMENTO_RNN_CONTEXTO_COMPLETO_BPTT_TRUNCADO_2026-12-12.md`.
- Datos: no se descargó, incorporó ni procesó ningún corpus. Los fixtures solo validan mecánica de software; no se usan para entrenamiento operativo, calibración ni test gold.
- Entrenamiento comparativo: no ejecutado. DATA-77 sigue excluido de cualquier afirmación de comprensión; el paquete train-only propuesto en Wikisource no contiene un test/calibration independiente apto para aceptar una mejora.
- CI Área 3: workflow #48956052392 SUCCESS, TypeScript/build y 3.067/3.067 pruebas PASS. La primera ejecución detectó dos contratos de prueba heredados (límite anterior de 256 KiB y muestreo esperado); se actualizaron al límite unificado de 1 MiB, cobertura completa y BPTT truncado. No se declara mejora neuronal demostrada: no hay entrenamiento candidato ni baseline admisible con test independiente.
- Decisión provisional: conservar como candidato si CI pasa; revertir si el presupuesto impide entrenamientos autorizados representativos o si la comparación independiente muestra regresiones.
- Siguiente paso: ejecutar type-check, build y suite completa de Área 3; después preparar entrenamiento/holdout con obras distintas y derechos aprobados para comparar v0.5.x frente a v0.6.0 en idénticas condiciones.

## 2026-12-11 — baseline DATA-77 posterior a la corrección de muestreo

- Workflow Área 3 #8464 (run 48784275212): type-check/build y 3.064/3.064 pruebas PASS.
- Workflow neuronal #2281 (run 48784275288) SUCCESS en SHA 266456992edf3e94de9b5020ccec3504f2883f40. Entrenamiento RNN v0.5.0 con 1.940 documentos DATA-77, 3.686 ejemplos train, 1.496 calibration y 10.368 test; 30 idiomas y 97 tags. Artifact agregado 16522855017; el checkpoint privado se eliminó.
- Este run no incorporó ejemplos externos ni grupos de continuidad (externalExamples=0). Por ello sirve como baseline actual y no demuestra efecto de la corrección de contexto.
- Weak-label test P/R/F1/F2 y FP/FN: character 62,5/8,8/15,4/10,6 (3/52); memory 0/0/0/0 (0/73); event 11,6/41,8/18,2/27,5 (426/78); dialogue 13,0/45,2/20,1/30,2 (504/91); reference 45,2/60,7/51,8/56,8 (355/190); temporal 16,2/56,8/25,2/37,8 (627/92); causal 9,5/6,7/7,8/7,1 (67/98); coherence 13,4/41,8/20,3/29,4 (382/82).
- Diagnóstico: memoria predice cero positivos; causalidad tiene recall 6,7%; eventos, diálogo, temporalidad y coherencia conservan una carga muy alta de falsos positivos. No hay gold humano; productionEligible=false.
- Se habilitó ejecución del workflow externo en PR para que el próximo candidato utilice el paquete train-only de Wikisource y se mida antes de integrar. Run #482 pendiente. La mejora no se declarará hasta esa comparación.
- Integración Área 2–3 y contrato transversal todavía pendientes.

## 2026-12-11 — COMPRENSIÓN-30: corregir expectativa de regresión heredada sobre contexto largo

- La primera ejecución de CI confirmó TypeScript PASS, pero el test de Área 3 falló porque una regresión antigua esperaba que los capítulos previos desaparecieran cuando el capítulo actual superaba la ventana.
- Se actualizó el contrato probado para que la prueba heredada exija conservar el contexto histórico disponible y muestrear el capítulo actual con el presupuesto restante.
- El workflow de entrenamiento detuvo la ejecución antes de entrenar, por la suite fallida; no produjo checkpoint ni métricas de candidato.
- Commit de corrección de prueba: 8b9860e197b1094cbdcfeb4af3faa287b0e1c922. Se espera una nueva ejecución completa.

## 2026-12-11 — COMPRENSIÓN-30: recuperar contexto histórico en ventanas de entrenamiento

- Se revisó el camino real de construcción de secuencias del RNN multitarea y se encontró que sampleNarrativeContextTokens descartaba priorContext si el capítulo actual alcanzaba el límite de tokens.
- Se corrigió la asignación de la ventana: hasta un tercio para el tramo más reciente de capítulos previos; resto para el capítulo actual con muestreo ordenado; presupuesto libre reasignado al historial si el capítulo actual es corto. Se mantiene el límite de tokens.
- Se añadió tests/narrative-neural-context-preservation.test.mjs con cuatro regresiones, incluyendo capítulos largos y el límite mínimo.
- Se documentó el experimento en docs/EXPERIMENTO_PRESERVACION_CONTEXTO_ENTRE_CAPITULOS_2026-12-11.md y se actualizó ESTADO_Y_PROGRESO.md.
- Hipótesis: recuperar contexto que antes se perdía puede mejorar memoria y tareas dependientes de continuidad. No está demostrado hasta ejecutar CI y comparar un reentrenamiento con el mismo split/test y baseline.
- Baseline previo: run 48248767687 en SHA 886fe180bacf03f2de078045fe63187a84294bb9; DATA-77-only, externalExamples=0, informe agregado publicado y checkpoint privado eliminado. No se atribuye ese run a esta corrección.
- Rama: comprehension-30/context-memory-preservation-20261211.

## 2026-12-05 — mandato funcional explícito COMPRENSIÓN-30 y alineación documental transversal

- Se estableció como objetivo obligatorio que COMPRENSIÓN-30 interprete y razone sobre escritos completos y capítulos, no solo que ejecute detectores aislados o validadores.
- Se creó `OBJETIVO_FUNCIONAL_COMPRENSION_30.md` como especificación central de las siete capacidades: evolución de personajes; conocimiento por personaje y momento de adquisición; referencias y diálogo directo/indirecto; acontecimientos y cronologías; causalidad/contradicciones/consecuencias; coherencia global entre capítulos; validación independiente por 30 idiomas y 97 variantes.
- Se actualizaron las instrucciones, plan, estado y README de Área 3 para hacer el mandato visible y normativo. Se alinearon las instrucciones y README de Áreas 1 y 2 con sus aportes concretos al objetivo: estructura documental trazable y evidencia/grafo narrativo, respectivamente.
- La especificación define descomposición funcional, comportamiento de razonamiento, colaboración simultánea, validación independiente y criterio de terminado. Los tests sintéticos siguen siendo regresiones técnicas, no corpus humano ni gold.
- Esto es un cambio documental de alcance y criterios, no una afirmación de que las siete capacidades ya estén terminadas. El desarrollo funcional y su validación siguen pendientes y deben registrarse con código, pruebas y evidencia verificable.

## 2026-12-05 — COMPRENSIÓN-30: indexar evidencia de checkpoints epistemológicos

- Se detectó un recorrido repetido en `narrative-event-epistemic-bridge.ts`: cuando falta un ID de entrada, el bridge buscaba la evidencia de cada extremo recorriendo todas las entradas. Con muchos checkpoints el fallback podía crecer como O(H × C).
- Se incorporó `entryIdsByEvidence`, índice por clave exacta de evidencia que conserva conjuntos de IDs y permite consultar ambos extremos sin escanear el historial completo.
- Se conserva la conducta semántica: evidencia encontrada con ID distinto sigue siendo error de procedencia; evidencia sin coincidencia no produce comparación ni se interpreta como ausencia de conocimiento.
- Regresión sintética: 1.500 entradas y 1.500 checkpoints no enlazados. Verifica recuentos, abstención y entradas no emparejadas.
- Documento: `docs/INDICE_EVIDENCIA_CHECKPOINTS_EPISTEMICOS.md`.
- Commits: `a34b8956` implementación; `e6790d71` prueba; `1dee7b01` contrato; `b667fcb9` índice operativo.
- CI pendiente. Los datos de la regresión son sintéticos, no gold ni validación humana.

## 2026-12-04 — COMPRENSIÓN-30: validar procedencia de eventos y diálogo antes de fusionar

- `src/narrative-pronoun-context-fusion.ts` valida ahora las listas de IDs de eventos, candidatos co-localizados e intervenciones de diálogo: exige IDs canónicos y sin duplicados.
- La co-localización debe pertenecer tanto a los candidatos declarados por el informe de eventos como a los candidatos de la referencia pronominal. Una coincidencia de participante de diálogo solo se acepta si su ID está en ambos conjuntos declarados; antes, un participante inconsistente podía convertirse silenciosamente en ausencia de señal.
- Se añadieron regresiones para IDs de evento fuera de candidatos, participante de diálogo ajeno y duplicados de procedencia.
- Commits: implementación `33a2dd9b784d9008af2a0f5cc37623c614d65564`; pruebas `cee31d54b6ef7c9648434f64b5216baf3d9dfc50`.
- CI COMPRENSIÓN-30 aprobada: workflow #47459993332 (type-check, build y suite de Área 3); la ejecución sobre el commit de pruebas #47459886672 también terminó success. Integraciones transversales asociadas canceladas, no se cuentan como aprobadas. La fusión sigue sin resolver identidad ni confirmar correferencia.
- Próximo paso: verificar cardinalidad/consistencia de los tres informes upstream y avanzar vínculos narrativos entre escenas conservando ambigüedad y evidencia.

## 2026-12-04 — integridad de candidatos en la fusión de contexto pronominal

- Se detectó que la construcción del mapa de continuidad podía sobrescribir silenciosamente candidatos repetidos con el mismo `entityId` dentro de un `findingId`.
- `src/narrative-pronoun-context-fusion.ts` ahora valida cada identificador upstream con la regla canónica existente y rechaza duplicados antes de indexar.
- `tests/narrative-pronoun-context-fusion.test.mjs` añade regresiones para IDs duplicados y mal formados.
- La decisión es de integridad, no de resolución: no se escoge un duplicado, no se altera la convergencia contextual y todos los resultados siguen `not-confirmed`.
- Commits de código/prueba: `3eff82b067c9533fa43767b8af5d51cf4f5a5269`, `a4ceb9cbea967388589eaba6e730a9fe858d3370`.
- CI pendiente de ejecución/resultado.
- Próximos pasos: ampliar la validación de cardinalidad y coherencia entre informes de continuidad, eventos y diálogo; después revisar los resultados de CI y continuar con vínculos de personajes entre escenas.
  
> **REGLA MAESTRA VIGENTE:** desarrollo simultáneo y continuo de RUNTIME-30, DATA-30 y COMPRENSIÓN-30. Ningún gate bloquea trabajo independiente de otra área. Política: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

## 2026-12-04 — armonización documental: desarrollo simultáneo de las tres áreas

- Decisión operativa: RUNTIME-30, DATA-30 y COMPRENSIÓN-30 se desarrollan simultáneamente. Los gates separados miden aceptación y disponibilidad de entradas; no bloquean el inicio ni la continuidad del trabajo independiente de otra carpeta.
- Se retiraron o marcaron como históricos los mandatos secuenciales que exigían cerrar RUNTIME-30 antes de DATA-30 o cerrar RUNTIME-30/DATA-30 antes de comenzar COMPRENSIÓN-30.
- Se alinearon arquitectura maestra, README raíz, AGENTS, prioridades de las tres carpetas, instrucciones IA, planes, estados, índices y documentos históricos de bloqueo.
- Política vinculante: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md). Arquitectura: [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).
- Dependencias: identificar contrato/DTO/snapshot concreto que falte, documentar su efecto acotado, desarrollar con contratos/fixtures propios claramente etiquetados, probar errores/límites y conectar cuando llegue la entrada real.
- No se rebajaron criterios de aceptación ni se convirtió fixture sintético en corpus humano/gold. La integración y aceptación con entradas reales siguen dependiendo de sus evidencias respectivas.
- Próximos pasos: (1) continuar implementación/pruebas en las tres carpetas en el mismo ciclo; (2) registrar dependencias exactas y responsables; (3) integrar progresivamente productores y consumidores; (4) auditar nuevos documentos operativos antes de añadir reglas que puedan contradecir la política transversal.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) avanzan simultáneamente. Ninguna espera el cierre de otra para desarrollar tareas independientes. La prioridad RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordena integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las órdenes históricas de bloqueo quedan sustituidas como instrucciones operativas. Política: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

## 2026-12-04 — precisión cronológica en trayectorias epistemológicas

- Se detectó pérdida de precisión en los puntos de comparación: cada checkpoint conservaba el orden editorial del documento, pero omitía el orden cronológico dentro de ese documento.
- Los checkpoints ahora exponen `chronologyOrder`, `leftChronologyOrder` y `rightChronologyOrder`, además de las evidencias e IDs de entrada que ya se conservaban.
- Esto permite distinguir cambios sucesivos dentro de un mismo capítulo y rastrear el último estado anotado de cada personaje en el punto comparado. No se altera la regla que excluye empates y anotaciones ambiguas de comparaciones concluyentes.
- Prueba específica y CI pendientes.

## 2026-12-04 — CI aprobada: preguntas ambiguas en auditoría de diálogo

- Área 3 CI #47445180759 terminó `success` sobre el commit de implementación `f5a2bdd88c822f332bd9b7bc6973ba404ecb0960` y prueba `96e4f912111f2d9c09af240a0419bcc9a2d2959f`.
- Type-check, build y suite completa aprobados: **2.664 passed / 0 failed / 0 skipped**.
- La nueva prueba distingue una respuesta enlazada a una pregunta explícitamente ambigua de una respuesta cuya pregunta no está en el lote; conserva evidencia del extremo ambiguo.
- El adaptador editorial también reconoce el nuevo motivo y exige evidencia relacionada antes de emitir un hallazgo candidato.
- La primera CI #47445046957 detectó que faltaba integrar el motivo en el adaptador exhaustivo; se corrigió en `9d74003f2e02e5fc834d659a9233f14cf6b59445` y la ejecución posterior aprobó.
- Integraciones Área 2→3 y transversal asociadas quedaron canceladas; no se contabilizan como aprobadas.
- La suite automatizada no equivale a validación humana ni acredita comprensión real en 30 idiomas.

## 2026-12-04 — adaptación editorial de enlaces a preguntas ambiguas

- La primera CI de esta mejora detectó que el adaptador editorial mantenía un mapa exhaustivo de razones y no conocía el nuevo estado `answer-linked-question-ambiguous`.
- Se incorpora una conversión explícita a hallazgo candidato de continuidad, exige ID y evidencia de la pregunta relacionada y mantiene la salida como `candidate/unreviewed`.
- Type-check de la primera ejecución falló por contrato exhaustivo; build/tests no se ejecutaron. Corrección integrada; CI pendiente.

## 2026-12-04 — distinguir preguntas ambiguas de preguntas ausentes

- El auditor de diálogo conserva ahora un índice separado de intervenciones ambiguas, sin incorporarlas al índice de atribuciones seguras.
- Cuando una respuesta enlaza explícitamente una pregunta ambigua del mismo documento y línea temporal, informa `answer-linked-question-ambiguous` y conserva evidencia de ambos extremos; ya no la confunde con una pregunta ausente.
- Los enlaces a preguntas no incluidas en el lote continúan con su estado previo. No se adivina la pregunta ni se valida el intercambio ambiguo.
- Prueba de regresión añadida para distinguir ambos escenarios y comprobar la evidencia de la pregunta ambigua.
- Sin corpus externo, dependencias nuevas ni cambios fuera de `3/`. CI pendiente.

## 2026-12-04 — CI aprobada: integración de intercambios pregunta-respuesta

- Área 3 CI #47444657426 terminó `success` sobre el commit `002b1b9377f553205df4098d1982b49a58a7fbb6`.
- Type-check aprobado; build y suite completa aprobados: **2.663 passed / 0 failed / 0 skipped**.
- La prueba de síntesis confirma la proyección de ambos extremos de un intercambio al expediente correspondiente y la emisión de señal de revisión ante discrepancia de participantes.
- Las ejecuciones anteriores #47444417264 y #47444540389 fallaron en el contrato de entrada y opcionalidad estricta respectivamente; ambas causas se corrigieron y no se ocultan.
- Integración Área 2→3 y transversal asociadas a esta ráfaga terminaron `cancelled`; no se contabilizan como aprobadas. Deben verificarse en ejecuciones limpias independientes.
- La validación humana multilingüe continúa pendiente; la suite sintética no demuestra comprensión humana ni cobertura real 30/30.

## 2026-12-04 — ajuste de opcionalidad estricta en hallazgos de intercambio

- CI #47444540389: TypeScript detectó que `relatedDocumentId` se asignaba como `string | undefined` en vez de omitirse cuando el documento relacionado no está disponible (`exactOptionalPropertyTypes`).
- Se corrige la construcción del extremo de respuesta usando inclusión condicional de la propiedad; se mantiene la opcionalidad estricta del contrato.
- Type-check anterior falló; build/tests no ejecutados. CI correctiva pendiente.

## 2026-12-04 — corrección de contrato de integración de intercambios

- CI #47444417264 detectó que el cuerpo de síntesis ya consumía `dialogueExchanges`, pero la propiedad opcional no había quedado declarada en la firma pública de entrada.
- Se añade la propiedad al contrato de `synthesizeNarrativeEventInterpretation`; se conserva el tipado estricto y no se usa `any` ni se debilita TypeScript.
- Type-check previo: falló por esta omisión de interfaz; build/tests no se ejecutaron. Nueva CI pendiente.

## 2026-12-04 — integración de intercambios pregunta-respuesta en expedientes de acontecimiento

- La síntesis narrativa acepta el informe del auditor de intercambios explícitos pregunta-respuesta y proyecta cada hallazgo al expediente del acontecimiento cuando la evidencia de la pregunta o de la respuesta queda completamente contenida en el span exacto del evento (mismo documento y revisión).
- Cada expediente distingue si el acontecimiento contiene el extremo de respuesta o el de pregunta, conserva IDs de ambas intervenciones, estado estructural, documento relacionado y explicación.
- Los enlaces con participantes incompatibles, orden irresuelto, extremos ambiguos o pregunta no encontrada generan señal de revisión; no se promueve un intercambio como semánticamente correcto.
- Pruebas ampliadas para ambos extremos, discrepancia de participantes y rechazo de informes de otro proyecto. Sin corpus externo ni dependencias nuevas.
- CI pendiente.

## 2026-12-04 — auditoría y corrección de fixture de turnos

- CI #47443754821: type-check aprobado; suite falló en una prueba de síntesis porque el fixture del puente de diálogo omitía `utteranceEvidence`, campo requerido por el contrato de `NarrativeEventDialogueMatch`.
- El código de producción ordenaba correctamente los turnos por el inicio de la evidencia; el fixture incompleto provocó `Cannot read properties of undefined (reading 'start')`.
- Se completa el fixture con evidencia exacta, hablante, destinatario, timeline, tipo, estado de fuente y resolución no confirmada. No se relaja el código ni el contrato.
- Nueva CI pendiente.

## 2026-12-04 — COMPRENSIÓN-30: preservar estructura comunicativa en expedientes de evento

- La síntesis de acontecimientos ahora conserva por turno el ID de hablante y destinatario, timeline, tipo de intervención (pregunta/respuesta/declaración/etc.), estado de localización, estado de fuente, resolución no confirmada y evidencia textual.
- Se mantiene la lista compacta de turnos inequívocamente localizados y la lista separada de turnos ambiguos; el nuevo detalle no convierte candidatos en hechos confirmados.
- Prueba ampliada: comprueba que pregunta/respuesta, hablante/destinatario y ambigüedad llegan íntegros al expediente.
- Sin corpus externo, dependencias ni cambios fuera de `3/`. CI pendiente.

## 2026-12-04 — resultado CI: expedientes con entidades coocurrentes

- [x] Área 3 CI #47443302779 terminó `success` sobre el commit de pruebas `2235a6691febb190b1c2786217e7c61bd903c2f6`.
- [x] Type-check y build aprobados.
- [x] Suite completa: **2.663 passed / 0 failed / 0 skipped**.
- [x] Incluye prueba unitaria de `cooccurringEntityIds` y prueba de propagación por `understandMultilingualProject`.
- [ ] Workflows de integración Área 2→3 y transversal asociados a esta ráfaga quedaron `cancelled`; no se contabilizan como aprobados. Requieren ejecución limpia posterior.
- [ ] Validación lingüística humana por idioma/fenómeno sigue pendiente; los fixtures son sintéticos y no acreditan comprensión humana ni cobertura real de 30 idiomas.

## 2026-12-04 — COMPRENSIÓN-30: entidades coocurrentes en expedientes de acontecimiento

- Se amplía `NarrativeEventInterpretationDossier` para exponer `cooccurringEntityIds` del acontecimiento, ordenados y congelados.
- La información ya estaba validada y disponible en `workContext`; ahora llega al expediente interpretativo completo, en vez de perderse al sintetizar.
- Se explicita que coocurrencia no asigna agente/paciente/hablante ni prueba identidad o estado mental.
- Se añade prueba unitaria y prueba de integración del agregador de proyecto. Fixtures sintéticos propios; sin corpus externo ni dependencias nuevas.
- CI de este cambio: pendiente.

## 2026-12-04 — corrección de fixtures de arcos de personaje

- La primera CI tras endurecer `narrative-character-arc-synthesis` aprobó type-check pero falló 2 pruebas por fixtures que no incluían `cooccurringEntityIds` en sus eventos y por un offset de evidencia de 1 unidad.
- Se corrigieron los datos de prueba para ajustarlos al contrato y al índice UTF-16 exacto. No se relajaron las validaciones del módulo.
- Nueva ejecución de CI pendiente; la ejecución fallida queda registrada como tal.

## 2026-12-04 — COMPRENSIÓN-30: endurecimiento de anclaje de arcos de personaje

- `narrative-character-arc-synthesis.ts` exige que la evidencia literal de cada cambio, decisión o consecuencia quede contenida en la evidencia del acontecimiento asociado.
- Exige además que el ID del personaje figure entre las entidades coocurrentes del acontecimiento; impide atribuir un arco a un personaje sin vínculo estructural registrado.
- Se añaden regresiones para evidencia exacta pero ajena al acontecimiento y para personaje no vinculado. La coocurrencia no demuestra rol semántico, identidad global, causalidad ni estado mental.
- Implementación y fixtures son propios; no se añaden dependencias ni se utilizan corpus externos.
- Validación CI de este cambio: pendiente de ejecución tras los commits.

## 2026-12-04 — CI verde: spans de oración en enlace evento-entidad

- CI Área 3 [#47283450722](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283450722): **SUCCESS**.
- Type-check aprobado; build y suite completa: **2.589 passed / 0 failed / 0 skipped**.
- Incluye las pruebas de rechazo de segmentos solapados y registros de oración mal formados.
- Integraciones Área 2→3 y transversal: pendientes al momento de esta verificación.

## 2026-12-04 — integridad de spans de oración en enlaces evento-entidad

- Se encontró que `linkNarrativeEventEntities` ordenaba los segmentos antes de validar sus registros y no comprobaba que los spans de oración fueran disjuntos.
- Se corrigió el orden de validación para que datos mal formados fallen con un error explícito; los segmentos solapados ahora se rechazan antes de indexar menciones.
- Se añadieron dos regresiones con fixtures sintéticos propios: solapamiento de oraciones y registro nulo.
- Implementación: `1d34d730f74cfbd5ad794d7bfa9a8a783e8143af`. Pruebas: `72797d699c2e83a4da6a320cd7a374314adaac0d`.
- CI de Área 3, Área 2→3 y transversal en ejecución al momento del registro; sin resultado final aún.

## 2026-12-01 — CI aprobado para el primer motor COMPRENSIÓN-30

- Workflow Área 3 [46778793681](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46778793681), commit `6f0a120547c6f356c53a235b26f99195cb1eb36d`: **SUCCESS**.
- Type-check, build y suite completa aprobados.
- La primera ejecución detectó que la prueba esperaba la forma con mayúscula inicial del marcador temporal; se corrigió el analizador para conservar el fragmento literal original como valor, no la forma del lexicón. La ejecución posterior quedó verde.
- Integraciones cruzadas aún en ejecución en el momento de esta anotación; no se les atribuye éxito.



# COMPRENSIÓN-30 — candidatos estructurados de acontecimientos (2026-12-02)

- Se amplió `3/src/narrative-signal-analysis.ts` con `NarrativeEventCandidate` y `eventCandidates` en el informe.
- Cada candidato agrupa evidencia literal de predicados (acción/habla), marcadores temporales, negación, pronombres y diálogo; conserva la oración fuente, índices y estado candidato/ambiguo.
- No se asignan personajes ni se afirma que los acontecimientos sean hechos confirmados. Las referencias pronominales quedan como indicios sin resolver.
- Prueba original añadida en `3/tests/narrative-signal-analysis.test.mjs` para candidatos de habla y acción, negación, diálogo y evidencia UTF-16.
- Commits: motor `02eec92221c2d5aee8f64bef067e547031d9a0ec`; pruebas `ff969c44dededbc96d8216b4a9f162cd037247d7`.
- CI disparado para el commit de pruebas: workflow Área 3 e integraciones en cola al registrar esta nota; pendiente de resultado. Las muestras son sintéticas y no validan comprensión humana ni cobertura lingüística real.


## 2026-12-02 — enlace prudente entre entidades y acontecimientos

- Nuevo módulo `3/src/narrative-event-entity-linking.ts`: asocia menciones de entidad previamente identificadas con candidatos de acontecimiento cuando su evidencia cae dentro de la misma oración.
- Conserva identificadores, clase de entidad y evidencia literal. La relación se etiqueta únicamente `co-occurs-in-sentence`; el rol semántico queda `not-assessed`.
- Las menciones upstream ambiguas permanecen ambiguas. El módulo no descubre entidades, no resuelve correferencia y no atribuye agente, paciente ni hablante.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas en `3/tests/narrative-event-entity-linking.test.mjs` cubren enlace por oración, ambigüedad, evidencia de otro documento y eventos sin mención asociada.
- Commits: módulo `cf314984202eff8f1851950c280cd0f8d942af7c`; validación y export `bf46f807857764a2b77448e7c9266bf122fb404b`, `adf830f3c6858ca6b20a81666372769116930fac`; pruebas `859b754bbc0b9a7af1d950bd8814b916a1bc32a4`, `5bb358ccbe89db4283dcf64a4e6177c27b22dbaa`.
- CI remoto pendiente tras estos cambios. Fixtures originales sintéticos: no constituyen datos humanos reales ni certifican cobertura lingüística de 30 idiomas.


## 2026-12-02 — candidatos de relaciones temporales explícitas

- Nuevo `3/src/narrative-temporal-relation-candidates.ts`: enlaza provisionalmente un marcador temporal de una oración con el candidato de acontecimiento anterior más próximo, solo como hipótesis local.
- Distingue `after`, `before`, `sequence-unspecified`, `simultaneous` y `unresolved`. Los marcadores ambiguos (por ejemplo, «después» sin contexto suficiente) permanecen ambiguos.
- Conserva la evidencia del marcador y de ambas oraciones. No infiere cronología absoluta, duración ni causalidad y no reemplaza `narrative-timeline.ts` ni `narrative-causality-audit.ts`.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas nuevas en `3/tests/narrative-temporal-relation-candidates.test.mjs`.
- Commits de implementación y pruebas: `dcae514b5363650cd8f508ff79fbb69e921e8936`, `1e3996cdd4a7811ed049549ccda5f80a1bf6855b`; export: `2956bb57f64eee9bf26c869dbfb497947789afab`.
- Los casos son textos sintéticos propios; el catálogo de marcadores es inicial y no acredita comprensión humana ni cobertura validada de 30 idiomas. CI pendiente.


## 2026-12-02 — corrección de clasificación habla/acción y simultaneidad en los 30 idiomas

- La CI detectó un fallo real en la prueba de candidatos: formas como «dijo» estaban duplicadas en los conjuntos de acción y habla, por lo que un verbo de habla podía producir falsamente un candidato `mixed`. Se corrigió el constructor de léxicos para que las formas compartidas con habla no se dupliquen como acción genérica.
- Se incorporó un catálogo inicial de marcadores explícitos de simultaneidad para los 30 códigos lingüísticos del motor. La señal temporal queda asociada a evidencia literal; no equivale a comprensión completa ni a validación por hablantes.
- Se amplió el clasificador de relaciones temporales con esas variantes y se añadió una prueba de simultaneidad que verifica que no se genera causalidad.
- Pruebas sintéticas nuevas: separación habla/acción y detección de marcadores en 30 idiomas. Commits: `223d27d44f93b02fad55924c0ef7e9df4a68f59b`, `63ab3859af27896d164bc31e4865c596f9e5eba5`, `0caa83dd8948c084a5e4017122893d698e7cbe82`, `05b74a90e0b3e4b504f6646fd55eb4f651fb4b9d`.
- La CI anterior del Área 3 falló por la clasificación habla/acción indicada; se corrigió. La nueva ejecución debe confirmar el arreglo. No se declaran aprobadas pruebas hasta consultar el resultado remoto.


### Ajuste de fixture de simultaneidad

- La primera prueba de simultaneidad no produjo candidato porque el verbo del segundo enunciado («preparó») no estaba en el léxico conservador de acciones; la prueba pretendía evaluar el marcador temporal, no ampliar el léxico de predicados. Se sustituyó por «abrió», forma ya reconocida, manteniendo el alcance de la prueba.
- Commit correctivo de prueba: `24c3ba1b0fc7b3f1b7e122af76943167a14f3b7b`. La nueva CI queda pendiente de resultado remoto.


## 2026-12-02 — orientación inequívoca de relaciones temporales

- Se corrigió un problema de modelado: los campos anteriores podían sugerir que el evento actual siempre era posterior al de referencia, incluso cuando el marcador era «before/antes».
- Se sustituyeron por `referenceEventId` y `currentEventId`; la relación se define explícitamente desde el evento actual respecto al evento previo de referencia. Así, `before` significa que el evento actual se propone como anterior al de referencia, y `after` como posterior.
- Prueba sintética añadida para «Antes, ella salió», verificando relación `before`, evidencia de ambos eventos e identidades distintas. Commits: `7feeb8f2305eacd7ce00bab9ad43a7bd7f5c8d0e`, `1570deb7fa451853b418b7f79a26d0e7d2cc732f`, `1a1f534ab3389e9f8473e892670c731c067bcb27`.
- CI del cambio pendiente de terminar. No se afirma validación final hasta comprobar sus workflows.


## 2026-12-02 — cobertura de clasificación de simultaneidad por idioma

- Se sincronizó el catálogo del clasificador temporal con los marcadores explícitos incorporados al analizador de señales, evitando que una frase detectada como temporal termine sin clasificar solo porque faltaba en la segunda capa.
- Se añadió una prueba de integración sintética para los 30 idiomas objetivo: dos candidatos de acontecimiento separados por un marcador propio de simultaneidad; se exige relación `simultaneous` y estado `candidate`, sin inferir causalidad.
- Los textos de la prueba son originales/sintéticos. Esta comprobación verifica coherencia interna entre los dos catálogos y la tubería, no calidad idiomática validada por hablantes ni comprensión completa.
- Commits: `50f84f6e8746f26147b9b70b9f028875dd8379df`, `fd238e72bf31cb22573a49806f41a03bbde3fd90`. CI pendiente.


## 2026-12-02 — corrección de duplicación de marcadores temporales

- La CI de la matriz sintética de simultaneidad detectó un caso concreto en chino: el marcador `与此同时` estaba presente tanto en el léxico temporal base como en el catálogo ampliado, y el recolector lo emitía dos veces. El motor de relaciones generaba por ello dos relaciones para una sola evidencia.
- Se corrigió el recolector para deduplicar términos antes de buscar coincidencias y se añadió una regresión que exige una sola señal temporal para ese marcador. La prueba multilingüe de relaciones conserva la expectativa de una sola relación por marcador.
- Commits: `4b8a1c3c6d037d361c40a8c395c4f274b5a6ecf3`, `bce3de64d6c1625afd9f0cc823581be1ecafa5e8`. CI nueva pendiente; el fallo anterior no se oculta y queda documentado.


## 2026-12-02 — prioridad a marcadores temporales compuestos

- La primera deduplicación eliminó términos idénticos, pero CI mostró que en chino `与此同时` también contiene el marcador más corto `同时`. Eran dos coincidencias solapadas, no dos apariciones independientes.
- Se ajustó únicamente la extracción temporal para conservar la coincidencia más larga cuando contiene por completo otra más corta. Las demás categorías léxicas mantienen su comportamiento. Las pruebas existentes verifican una señal y una relación para el marcador chino, además de los 30 fixtures sintéticos.
- Commit: `84dd594cc29bf7a77ee978c64863c54951bb10b9`. La corrección requiere CI nueva.


## 2026-12-02 — ajuste del fixture ruso de simultaneidad

- La CI posterior al cambio de marcadores solapados dejó de fallar en el caso chino y señaló el fixture ruso: el texto usaba formas femeninas `открыла/ушла`, mientras el léxico de acciones inicial contiene formas masculinas `открыл/ушёл`. El test estaba midiendo una forma que el analizador no declara reconocer.
- Se corrigió el fixture a `Он открыл дверь. Тем временем Он ушёл.` para probar el marcador temporal con predicados presentes en el léxico, sin ampliar artificialmente la cobertura lingüística. Esto no equivale a resolver flexión rusa; esa limitación permanece.
- Commit de prueba: `51004b0aa56f62119dd2c2734fb1b0ef4b82d619`. CI pendiente.


## 2026-12-02 — sincronización de marcadores de simultaneidad portugués e italiano

- La CI detectó que el analizador de señales emitía correctamente `Enquanto isso` (pt), pero el clasificador temporal no incluía esa expresión y devolvía `unresolved`. El mismo desfase existía para los marcadores italianos usados por la matriz (`Nel frattempo`).
- Se sincronizó `CUES.simultaneous` con las formas propias ya declaradas por el catálogo de señales: `enquanto isso`, `ao mesmo tempo`, `simultaneamente`, `nel frattempo`, `allo stesso tempo` y `contemporaneamente`.
- No se amplía la afirmación de cobertura: son reglas explícitas iniciales y fixtures sintéticos, no comprensión validada por hablantes. La corrección se envió a CI en el commit `583954c475949d904b4da95e8a0f2966850a6f65`; workflows pendientes al documentar.


## 2026-12-02 — catálogo compartido y segmentación hindi

- Se eliminó la duplicación del catálogo de simultaneidad: `NARRATIVE_SIMULTANEOUS_MARKERS` queda exportado desde `narrative-signal-analysis.ts` y `narrative-temporal-relation-candidates.ts` deriva su conjunto `simultaneous` de ese catálogo compartido. Así una expresión incorporada en la capa de señales no puede quedar ausente en la capa de relaciones por mantenimiento manual independiente.
- CI identificó que el fixture hindi no generaba dos acontecimientos. La causa real era que `splitSentences` no reconocía el danda devanagari `।`; por tanto, el texto de dos oraciones se trataba como una sola. Se incorporó `।` al patrón de segmentación y el fixture conserva dos predicados explícitos del léxico inicial.
- Commits: `c68a9ea1` (exportación), `0832493d` (reutilización), `84f19775` (referencia actualizada), `41f46fb3` (segmentación danda) y `d5042edb` (fixture hindi). Los commits intermedios tuvieron fallos de CI: primero una referencia antigua al nombre del catálogo y luego la segmentación hindi; no se consideran aprobados.
- Workflows de Área 3 e integración lanzados para `41f46fb3` estaban en ejecución al registrar esta nota. Los casos son sintéticos y no validan comprensión humana ni morfología completa de hindi.


## 2026-12-02 — ajuste de fixture hebreo y revisión de matriz temporal

- La matriz sintética de simultaneidad detectó que el ejemplo hebreo usaba formas femeninas `פתחה` y `עזבה`, ausentes del léxico explícito inicial. Se cambió a `הוא פתח את הדלת` / `הוא עזב`, que utiliza formas incluidas (`פתח`, `עזב`). Esto corrige el fixture; no añade flexión hebrea al motor.
- La misma revisión ya había exigido alinear ejemplos hindi, urdu y polaco con las formas que el prototipo declara reconocer. La cobertura sigue siendo de coincidencias explícitas, no de comprensión morfológica.
- Commit de fixture hebreo: `0cc7c707`. CI de Área 3, integración 2→3 e integración transversal iniciadas para este commit; pendientes al registrar esta nota.


## 2026-12-02 — fixtures hebreo, ucraniano y checo; regresión de danda

- La matriz temporal reveló fixtures con formas verbales de género que no están en los catálogos explícitos iniciales. Se alinearon los ejemplos hebreo (`פתח`, `עזב`), ucraniano (`відкрив`, `пішов`) y checo (`otevřel`, `odešel`) con las formas que el motor declara reconocer. Estos cambios no agregan soporte morfológico para formas femeninas.
- Se añadió una prueba independiente para hindi que exige dos oraciones separadas por `।`, dos señales de acción y offsets de evidencia que reconstruyen exactamente el texto original.
- Commits relevantes: `0cc7c707` (hebreo), `2a3539b9` (ucraniano), `573fe95f` (checo), `a114c63f` (regresión danda).
- CI de Área 3 e integraciones para `573fe95f` estaba en ejecución al documentar; no se declara aprobada la matriz hasta que termine.


## 2026-12-02 — fixture noruego

- La matriz de simultaneidad encontró que el fixture noruego usaba `dro`, forma no declarada en el léxico inicial. Se sustituyó por `gikk`, forma explícita reconocida; el primer predicado usa `åpnet`, también declarado.
- Commit: `84519f5b`. CI de Área 3 iniciada; resultado pendiente al registrar esta entrada. El ajuste es del fixture y no amplía el inventario morfológico noruego.


## 2026-12-02 — reconocimiento explícito de formas femeninas en tamil

- La matriz de simultaneidad volvió a fallar en `ta`: el fixture usa `திறந்தாள்` y `சென்றாள்`, pero el léxico tamil solo declaraba las formas masculinas `திறந்தான்` y `சென்றான்`.
- Se añadieron las dos formas femeninas al inventario de acciones tamil. Se agregó una prueba unitaria independiente que exige detectar ambas señales y verificar que los offsets UTF-16 recuperan exactamente la evidencia original.
- Commits: `168c6e96` (léxico), `a602f721` (prueba). Esto amplía el reconocimiento explícito de dos formas; no equivale a análisis morfológico tamil general.
- CI para `a602f721`: iniciada y pendiente al registrar esta entrada.



## 2026-12-02 — delimitación de diálogo y apóstrofos en contracciones

- La revisión del detector de citas encontró un falso positivo estructural: el apóstrofo ASCII se procesa como delimitador de cita sin distinguir su uso interno en palabras inglesas como `didn't` y `wouldn't`. Si después aparece otra comilla simple, el motor podía atribuirle a la contracción el inicio de un fragmento de diálogo.
- Se incorporó una comprobación contextual conservadora: un apóstrofo ASCII o tipográfico entre caracteres de letra, marca o número se trata como parte de palabra y no como delimitador. Las comillas simples que delimitan una cita siguen siendo reconocidas.
- Se añadieron dos regresiones con contracciones inglesas y citas posteriores; ambas exigen que solo se extraiga el contenido realmente entrecomillado y que la evidencia conserve offsets exactos.
- Este cambio mejora la delimitación de citas; no amplía el inventario léxico ni demuestra comprensión de diálogo/hablantes. Validación automatizada pendiente de CI.


## 2026-12-02 — corrección de regresión en límites de apóstrofos

- La primera ejecución de CI detectó que la nueva comprobación de apóstrofos no estaba aplicando correctamente las clases Unicode: dos pruebas fallaron porque el detector aún capturaba el apóstrofo de contracciones como `didn't` y `wouldn't`.
- Se corrigió la expresión regular Unicode y la comparación del apóstrofo tipográfico, manteniendo la distinción entre apóstrofos internos de palabra y comillas simples delimitadoras.
- El fallo no se ocultó ni se modificaron las expectativas: se corrigió la implementación. Commit correctivo: `e29dd703`.
- Las dos pruebas de regresión permanecen activas. Nueva ejecución de CI pendiente; no se declara validado hasta obtener resultado exitoso.


## 2026-12-02 — límites de párrafo por salto de línea

- La segmentación ahora reconoce saltos de línea LF y CRLF como límites duros entre unidades de texto, además de conservar los terminadores de oración ya admitidos.
- Se añadió una regresión con texto tailandés en dos líneas, sin puntuación occidental ni espacios entre palabras. La prueba comprueba dos unidades y el texto exacto de cada una.
- Esto permite separar párrafos/unidades explícitamente delimitados por el documento; no es un segmentador lingüístico tailandés ni resuelve límites de oración dentro de una misma línea.
- El campo histórico `sentenceCount` sigue contando segmentos heurísticos, incluidos los separados por salto de línea; la limitación queda documentada para evitar interpretarlo como segmentación lingüística completa.
- Validación automatizada pendiente de CI.


- Revisión posterior al commit inicial: se detectó que el patrón se había escrito con barras invertidas duplicadas y, por tanto, no reconocía saltos de línea reales. Se corrigió en `3a877033` para usar CR/LF efectivos. La validación CI de esta corrección queda pendiente.


## 2026-12-02 — matriz ejecutable de cinco señales para los 30 idiomas

- Se añadió `tests/narrative-signal-lexicon-coverage.test.mjs`, que ejecuta el analizador narrativo real sobre los 30 perfiles léxicos y comprueba acción, habla, temporalidad, negación y pronombres en cada idioma.
- Para cada una de las 150 comprobaciones, la prueba exige la familia y el término esperados, offsets UTF-16 exactos y conservación de proyecto, documento y revisión.
- Los textos de control se componen exclusivamente con términos ya escritos en los catálogos propios del repositorio. No se descargó ni incorporó corpus, código o contenido de terceros.
- Diseño y límites: `docs/MATRIZ_EJECUTABLE_SENALES_NARRATIVAS_30_IDIOMAS.md`.
- Commits de los dos archivos: `51081369dbedf0807b25c714c44d91642fdbe4bb` (prueba) y `747ce974df2fe4618f27cbd2f4bff994ccc29030` (documentación).
- La prueba aún no se ha ejecutado en un entorno Node.js de este trabajo; por tanto, su resultado queda **pendiente de CI**. Aunque pase, solo acredita la ejecución de términos declarados, no comprensión morfológica, semántica, pragmática ni validación humana de los 30 idiomas.


## 2026-12-01 — endurecimiento de evidencia en enlaces evento-entidad

- La revisión detectó que el enlace verificaba el fragmento contra la oración solo cuando la mención ya coincidía con un evento. Una mención mal ubicada entre oraciones podía quedar sin enlace sin que su pertenencia al snapshot narrativo se validara de forma suficiente.
- Ahora cada mención debe estar contenida en una oración reportada y su fragmento debe reconstruirse exactamente desde la evidencia de esa oración antes de intentar cualquier enlace.
- Se añadieron regresiones para rechazar una mención situada en el espacio entre oraciones y otra cuyo texto no coincide con el rango declarado. Se conserva la regla de no asignar roles semánticos por coocurrencia.
- Commits: `4ab57ae7236c56ae0ace38ec8f6bbce770fe5bdd` (validación), `9edfd6c24426bb64e52498abde9ada0a5d21286e` (pruebas) y `5e1f17d494885534b48a965aba2ea232737a9b0b` (ajuste del fixture para aislar el caso de evidencia alterada).
- La suite no se ha ejecutado localmente ni se ha observado aún un resultado CI asociado; estado de validación: **pendiente**.


## 2026-12-01 — integridad del vínculo entre acontecimiento y oración fuente

- Se endureció `narrative-event-entity-linking.ts`: antes de enlazar menciones, cada candidato de acontecimiento debe referenciar un índice de oración existente y su evidencia completa (proyecto, documento, revisión, offsets y fragmento literal) debe coincidir exactamente con esa oración.
- Se rechazan índices de oración duplicados, acontecimientos mal formados e identificadores de acontecimiento repetidos, para evitar enlaces ambiguos o evidencia desacoplada del texto fuente.
- Se añadieron regresiones sintéticas para evidencia de acontecimiento alterada y colisión de identificadores. Se mantiene la abstención semántica: coocurrencia no asigna agente, paciente ni correferencia.
- Validación local/CI de estos cambios: pendiente; no se declara aprobada.


## 2026-12-01 — unicidad de referencias pronominales adaptadas

- Se reforzó `narrative-pronoun-antecedent-adapter.ts` para rechazar identificadores de hallazgo repetidos dentro de una misma respuesta y rangos pronominales duplicados en el mismo proyecto/documento/revisión.
- Esta validación evita que dos registros compitan por representar la misma aparición textual o que un identificador repetido haga indistinguibles los hallazgos al consumir el resultado.
- Se añadieron regresiones sintéticas para ambas colisiones. No se elige antecedente: los candidatos únicos siguen siendo no confirmados y los ambiguos/no resueltos se conservan.
- Validación local/CI pendiente; no se declara aprobada.


## 2026-12-02 — alcance explícito de la distancia en antecedentes pronominales

- Se precisó el contrato de salida de `narrative-pronoun-antecedent-adapter.ts`: `distanceInUtf16` mide únicamente el hueco literal entre el final de la mención y el inicio del pronombre, en unidades UTF-16.
- El informe ahora declara expresamente que esa medida no es distancia entre oraciones/párrafos ni distancia discursiva. También deja constancia de que el adaptador no evalúa límites de oración, concordancia, función sintáctica, saliencia ni continuidad de personaje porque el contrato upstream actual no aporta evidencia estructurada suficiente para hacerlo sin inventar inferencias.
- Se añadió una regresión sintética que verifica el cálculo literal y la presencia de ambas limitaciones. Se mantienen candidatos únicos sin confirmar y ambigüedades sin resolver.
- Textos sintéticos propios. No se afirma comprensión pronominal plena ni cobertura lingüística validada de 30 idiomas. Ejecución local/CI pendiente.


## 2026-12-02 — identidad de proyecto y límites Unicode en evidencia pronominal

- Se endureció `adaptEvidence` para exigir que cada fragmento upstream declare el mismo `projectId`, además de documento y revisión. Antes el adaptador reconstruía el proyecto desde el snapshot y podía ocultar una evidencia que omitiera o declarara otro proyecto.
- Se añadió la misma protección de límites UTF-16 que ya existe en el adaptador de menciones: los offsets no pueden dividir un par sustituto de un carácter Unicode suplementario. Esto evita aceptar fragmentos parciales de caracteres representados por dos unidades UTF-16.
- Los fixtures sintéticos ahora incluyen explícitamente `projectId`; se agregaron regresiones para proyecto ajeno, identidad ausente y corte de par sustituto.
- No se cambia el estado epistemológico: candidatos siguen sin confirmar y la compatibilidad gramatical permanece `not-assessed`. Textos sintéticos propios. Ejecución local/CI pendiente.


## 2026-12-02 — integridad de menciones para continuidad de personajes

- Se reforzó `narrative-context.ts`, que agrupa recurrencias de entidades previamente identificadas: ahora rechaza que una misma aparición textual (mismo proyecto, documento, revisión y rango) se atribuya a dos hallazgos distintos, aunque tengan IDs de entidad diferentes. Evita que la recurrencia consolide silenciosamente una colisión de identidad.
- El analizador también rechaza offsets que dividen pares sustitutos UTF-16, incluso cuando se invoca directamente y no a través del adaptador upstream.
- Se agregaron dos regresiones sintéticas: rango idéntico asignado a dos personajes y evidencia que corta un carácter suplementario.
- La recurrencia sigue describiendo menciones ya resueltas; no confirma identidad, correferencia ni continuidad narrativa. Fixtures originales; ejecución local/CI pendiente.


## 2026-12-02 — continuidad de personajes entre documentos

- Nuevo `3/src/narrative-document-continuity.ts`: agrega menciones ya resueltas de varios documentos del mismo proyecto y detecta IDs de personaje presentes en al menos dos documentos.
- La secuencia respeta el orden de documentos recibido; cada aparición conserva documento, revisión, rango y fragmento exacto. Se excluyen menciones ambiguas y se rechazan documentos repetidos, proyectos ajenos, colisiones de rango, cambios de clase de entidad y offsets que corten pares sustitutos UTF-16.
- El módulo no reconcilia nombres ni alias entre capítulos: requiere IDs estables upstream. La igualdad de ID se trata como identidad previamente aportada, no como correferencia probada. Tampoco infiere cronología, evolución psicológica ni coherencia de trama.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas originales en `3/tests/narrative-document-continuity.test.mjs`.
- Validación local y CI pendientes; no se declara comprensión longitudinal validada.


## 2026-12-02 — tipado estricto del informe de continuidad de personajes

- Se detectó una incoherencia de contrato: el informe se denomina continuidad de personajes, pero aceptaba cualquier `entityKind` y podía incluir objetos o lugares en `recurringCharacters`.
- El módulo ahora exige `entityKind: character` en cada mención, antes de agruparla. Se añadió una regresión sintética para impedir que una entidad no-personaje se presente como personaje recurrente.
- No se amplía la resolución de identidad: los IDs siguen siendo aportados por el extractor upstream. Validación local/CI pendiente.



## 2026-12-02 — contexto de continuidad para candidatos pronominales

- Nuevo `3/src/narrative-pronoun-continuity-context.ts`: conecta candidatos del adaptador pronominal con el informe de continuidad documental.
- Solo adjunta recurrencia cuando la mención nominal del candidato coincide exactamente en proyecto, documento, revisión, offsets y fragmento con una aparición del informe de continuidad.
- Conserva candidatos ambiguos y referencias sin resolver. La salida mantiene `resolutionStatus: not-confirmed`; recurrencia no equivale a correferencia ni selecciona antecedente.
- Añade cinco pruebas sintéticas para coincidencia exacta, evidencia no coincidente, ambigüedad, referencias no resueltas, proyectos ajenos e identidades duplicadas. Exportado desde `3/src/index.ts`.
- Commits: módulo `f5622f8`, pruebas `61144e7`, export `c77aac0`. Validación de build/tests y CI pendiente de confirmación.


## 2026-12-02 — puente de candidatos pronominales y turnos de diálogo

- Nuevo `3/src/narrative-pronoun-dialogue-bridge.ts`: contrasta referencias pronominales ya adaptadas con turnos conversacionales previamente anotados.
- Solo considera turnos cuya evidencia literal contiene el rango exacto del pronombre y cuyos datos pertenecen al mismo proyecto, documento y revisión.
- Para referencias de rol `speaker` compara el ID candidato con `speakerId`; para `addressee`, con `recipientId`. El resultado informa coincidencia o discrepancia, nunca confirma correferencia ni reescribe la atribución del diálogo.
- Si más de un turno contiene el pronombre o el turno es ambiguo, el resultado queda ambiguo. Las referencias sin turno y los pronombres no resueltos se conservan.
- Se añadieron seis pruebas sintéticas originales y se exportó el módulo desde `3/src/index.ts`.
- Commits: motor `e978012`, pruebas `c1ea93e`, exportación `9581f56`. Build, tests y CI pendientes de confirmación.


## 2026-12-01 — contexto de acontecimientos para candidatos pronominales

- Nuevo `3/src/narrative-pronoun-event-context.ts`: conecta referencias pronominales adaptadas con acontecimientos del analizador narrativo y menciones ya enlazadas al mismo acontecimiento.
- Exige que la evidencia del pronombre, las oraciones, los acontecimientos y las menciones coincidan exactamente con el snapshot (proyecto, documento, revisión, offsets y fragmentos); también valida que el fragmento literal corresponda al pronombre declarado.
- Informa candidatos de personaje co-localizados dentro de la evidencia de un acontecimiento, pero no selecciona antecedentes, no confirma correferencia y mantiene `semanticRole: not-assessed`. Conserva estados ambiguos, no resueltos y sin acontecimiento.
- Se añadieron pruebas sintéticas originales para contexto coincidente, ausencia de acontecimiento, múltiples acontecimientos, enlaces ambiguos, referencias no resueltas y evidencia/snapshot inválidos. El módulo se exporta desde `3/src/index.ts`.
- Commits: módulo inicial `0826a7f`, pruebas `72411a9`, validación literal `366346a`, fixtures `f56782b`, exportación `07f48ba`.
- No se incorporaron datos ni código de terceros. Build, ejecución local de pruebas y CI quedan pendientes de verificación; no se declara comprensión de correferencia validada.


- Revisión de robustez posterior: el puente ahora valida la estructura de la lista de oraciones, rechaza acontecimientos nulos/mal formados o con IDs repetidos y exige que cada enlace aporte una entidad de clase `character` con identificador válido. Se añadieron regresiones para acontecimientos nulos y enlaces de entidades de otra clase.
- Commits correctivos: motor `d7d7494`, endurecimiento `f4374be`, pruebas `ae0b254` y `5c998c9`. Los archivos fueron recuperados de GitHub tras los commits; la ejecución de `npm test` y CI sigue sin confirmarse (la consulta de workflows para el commit de pruebas devolvió una lista vacía).


## 2026-12-01 — integridad de evidencia en relaciones temporales

- Se reforzó `3/src/narrative-temporal-relation-candidates.ts`: ahora exige la lista de oraciones, índices únicos, acontecimientos con identificadores únicos y evidencia exactamente igual a la oración de origen.
- Las señales temporales deben tener identificadores únicos, valor textual y evidencia dentro de la oración correspondiente; el valor debe coincidir literalmente con el fragmento de evidencia (normalización NFC y minúsculas, sin alterar el texto fuente).
- Se añadieron regresiones para señales temporales manipuladas o asignadas a otra oración, IDs de acontecimientos duplicados y evidencia de evento alterada.
- Esto protege la procedencia de los candidatos de orden temporal; no mejora por sí mismo la cobertura de marcadores ni valida cronologías semánticas. Las relaciones siguen siendo locales y no prueban causalidad.
- Commits: motor `c323e42`, pruebas `2b8a1b3`. No se incorporó material de terceros. Build, `npm test` y CI siguen pendientes de ejecución/verificación.

- Endurecimiento adicional: los registros de eventos y señales se validan antes de ordenarse, de modo que entradas nulas o mal formadas no provocan accesos prematuros durante la ordenación. Se añadió una regresión para un evento nulo. Commits adicionales: motor `ae07ad4` y `f5178f3`, pruebas `015e3ab`.


## 2026-12-01 — consistencia de señales globales y evidencia por oración

- La revisión del consumidor de relaciones temporales encontró que el informe exponía cada señal en dos vistas (report.signals y sentence.signals), pero el consumidor solo comprobaba la vista global. Un informe manipulado podía presentar fragmentos distintos entre ambas vistas.
- Ahora se validan IDs globales únicos, pertenencia de cada señal a su oración, evidencia literal dentro de esa oración y correspondencia estructural completa entre las listas global y local. También se rechazan señales omitidas de la vista local o repetidas entre oraciones.
- Se añadieron regresiones sintéticas para divergencia de evidencia local/global, omisión local y valor global alterado.
- Commits: motor 67a5adc1; pruebas 974358fc.
- El cambio protege la integridad del informe consumido; no amplía el léxico ni acredita comprensión lingüística. Ejecución de pruebas y CI pendiente de confirmación.

## 2026-12-02 — ampliación de señales temporales relacionales en 30 perfiles

- Se creó un catálogo interno de marcadores temporales relacionales adicionales por idioma y se conectó a la extracción de señales temporales.
- La cobertura de extracción se prueba con dos formas explícitas por cada uno de los 30 perfiles (60 casos sintéticos); los offsets y fragmentos continúan procediendo del snapshot.
- Se amplió el clasificador con términos adicionales conservadores. Los términos que no estén clasificados inequívocamente se mantienen como unresolved en lugar de forzar before/after.
- Commits: d526f3c, effe0a1, 56b215d, 85b093d.
- Pendiente: typecheck, build, suite completa y CI remota. No afirmar éxito hasta comprobarlo.
- Pruebas sintéticas originales; no son corpus humano ni evaluación gold. No aumenta el contador de COMPRENSIÓN-30 validada.
## 2026-12-02 — pruebas de clasificación temporal posterior en los 30 idiomas

- Se agregaron 30 escenarios sintéticos con eventos en ambas oraciones y un marcador explícito de posterioridad en la oración actual.
- La prueba verifica la relación `after`, su estado candidato y la vinculación al evento previo del texto, para los 30 perfiles.
- Commit: 36ea9b7.
- No se ha ejecutado la suite en este entorno; la consulta de estados de CI no devolvió estados. Mantener el resultado como pendiente hasta ejecutar npm test y revisar fallos.

## 2026-12-01 — propagación conservadora de ambigüedad pronominal al contexto de diálogo

- Auditoría de `narrative-pronoun-dialogue-bridge.ts`: el puente podía marcar como `candidate` una referencia pronominal cuya lista upstream ya era ambigua, siempre que coincidiera con un único turno de diálogo. Eso rebajaba indebidamente la incertidumbre.
- Corrección: una referencia solo puede resultar `candidate` cuando su estado upstream es `single-candidate`, existe exactamente un candidato personaje y el turno no es ambiguo. Los estados `ambiguous` y `unresolved` se validan contra la cardinalidad de candidatos; se comprueba también que el pronombre coincida con su evidencia literal.
- Pruebas sintéticas añadidas para propagación de ambigüedad, cardinalidad incoherente, clase de entidad inválida y discrepancia entre pronombre y evidencia.
- Commits: implementación `f1e812a316afb58bf2b648537c079d9ad58e20c4`; pruebas `7c7c4597797a9330b9753d44ad4bf14e31ce9596`.
- Los escenarios son originales y sintéticos. No constituyen validación humana ni demuestran comprensión completa en los 30 idiomas. La ejecución local/CI de esta modificación está pendiente; la consulta de ejecuciones asociadas al commit de pruebas no devolvió workflows.

## 2026-12-01 — validación de cardinalidad en continuidad pronominal

- Auditoría de `narrative-pronoun-continuity-context.ts`: el contexto documental aceptaba referencias cuya etiqueta `candidateStatus` no coincidía con el número de candidatos. Eso podía contaminar el seguimiento de personajes entre documentos.
- Corrección: se exige exactamente un candidato para `single-candidate`, al menos dos para `ambiguous` y cero para `unresolved`; se rechazan IDs duplicados, candidatos que no sean personajes y evidencias de candidato de otro documento/revisión. También se validan rol y pronombre.
- Pruebas sintéticas añadidas para los tres desajustes de cardinalidad y para evidencia de revisión ajena.
- Commits: implementación `778f4755cac8f93ab45ae72b4430a54caab748f9`; pruebas `9d0d7a1948684d2a37e381435e7dbeffc2a39f5b`.
- No se afirma resolución de correferencia: la recurrencia documental sigue siendo contexto, no prueba de identidad antecedente. Pruebas/CI pendientes de ejecución.


## 2026-12-02 — rechazo de rangos nominales en colisión dentro de candidatos pronominales

- Se añadió una protección de integridad al adaptador de antecedentes: candidatos con IDs diferentes ya no pueden atribuirse la misma aparición textual exacta en el mismo hallazgo.
- La regla detecta una colisión de identidad en la evidencia de origen; no elige cuál identidad es correcta ni transforma el hallazgo en una resolución.
- Se incorporó un caso sintético original que reproduce la colisión. Commits: `3006548` (motor) y `c9a533b` (regresión).
- Pruebas locales y CI pendientes de ejecución/verificación.


## 2026-12-02 — controles de integridad en contexto pronominal de acontecimientos

- El consumidor de contexto de acontecimientos ahora no confía ciegamente en las referencias que recibe: vuelve a comprobar cardinalidad/estado, rol, evidencia de mención del mismo snapshot y coincidencia entre fragmento y forma nominal.
- La mención candidata debe preceder al pronombre en el texto. Esto es una condición estructural conservadora, no una prueba de antecedencia ni correferencia.
- Se añadieron regresiones sintéticas para estados incompatibles con el número de candidatos y evidencia/formas alteradas. Commits: `ef729a8` (motor), `abbdd3d` (pruebas). Validación automatizada pendiente.


## 2026-12-01 — identificadores canónicos en continuidad documental

- La auditoría detectó que `requireId` aceptaba identificadores con espacios exteriores. Eso permitía representar una misma identidad con formas textuales distintas (por ejemplo, `ana` y ` ana `) y dividir silenciosamente los grupos de continuidad.
- Ahora el analizador rechaza IDs no canónicos en proyecto, documento y entidad: deben ser cadenas no vacías, de hasta 256 unidades y sin espacios al inicio o al final. No normaliza ni fusiona IDs automáticamente.
- Se añadió una regresión sintética para los tres campos. Commits: motor `4456f30`, pruebas `6eb8816`.
- Validación local y CI todavía pendientes; no se declara aprobada la suite. El cambio protege consistencia de claves, pero no resuelve identidades ni demuestra correferencia.


## 2026-12-01 — identificadores canónicos en el adaptador de antecedentes pronominales

- La auditoría detectó que el adaptador aceptaba IDs con espacios exteriores, aunque después los utilizaba como claves de identidad. Esto podía crear identidades textualmente distintas por un error de formato.
- Se añadió validación canónica (rechazo, no normalización) para proyecto, documento, hallazgo y entidad candidata. Se mantienen intactos los textos de evidencia y los mensajes explicativos.
- Regresión sintética añadida para los cuatro campos. Commits: motor `a55bcdb`, pruebas `549cf21`.
- Ejecución local y CI pendientes; no se afirma que la prueba pase ni que la correferencia esté resuelta. El cambio solo endurece la integridad de identificadores.


## 2026-12-01 — rechazo de atribuciones de menciones solapadas

- En la auditoría de continuidad documental se detectó que solo se rechazaban rangos de evidencia exactamente iguales. Dos rangos parcialmente solapados podían atribuir una misma porción de texto a personajes distintos.
- La validación ahora rechaza cualquier solapamiento de intervalos UTF-16 dentro del mismo documento, no solo duplicados exactos. Se añadió una regresión sintética con rangos parcialmente superpuestos.
- Commits: motor `4170b35`, prueba `2bd2f93`. Esta protección evita doble atribución textual; no resuelve identidades ni correferencia.
- Pruebas locales y CI pendientes; no se declara la suite aprobada.


## 2026-12-01 — integridad de candidatos pronominales y snapshot

- Auditoría del adaptador de antecedentes: se detectó que projectId y documentId del snapshot todavía pasaban por la validación genérica de texto, aunque deben ser IDs canónicos. Ahora se rechazan espacios exteriores.
- La validación de menciones candidatas ahora rechaza rangos parcialmente solapados entre identidades distintas, no solo rangos exactamente iguales.
- Se corrigió además el bloque del validador canónico que había quedado serializado con secuencias literales `\\n`; el código fuente quedó normalizado con saltos de línea reales. Se verificó mediante una nueva lectura del archivo.
- Pruebas sintéticas añadidas para IDs de snapshot no canónicos y rangos parcialmente solapados. Commits principales: `d69ea26`, `105c57d`, `f03f3fa`, `a94db63`.
- No se ha ejecutado `npm test` ni se dispone de confirmación CI en esta sesión; el cambio está publicado, pero su validación de ejecución sigue pendiente.


## 2026-12-01 — integridad del contexto pronominal de acontecimientos

- Se reforzó `narrative-pronoun-event-context.ts`: IDs de proyecto/documento, acontecimientos, enlaces evento-entidad, hallazgos pronominales y candidatos deben ser canónicos (sin espacios exteriores, no vacíos y con límite de longitud).
- Se detectó además que el informe de enlaces podía repetir exactamente una misma relación evento-entidad, inflando la evidencia de co-localización. Ahora se rechaza la repetición exacta.
- Se añadieron pruebas sintéticas para IDs no canónicos y enlaces duplicados. Commits: motor `ce37659`, pruebas `1de5701`, ajuste de validación `876432b`.
- Alcance conservador: la co-localización sigue sin confirmar correferencia ni rol semántico. No se añadieron recursos ni datos externos.
- No se han ejecutado pruebas locales ni se ha confirmado CI; la validación de ejecución permanece pendiente.


## 2026-12-01 — corrección efectiva de solapamientos en continuidad documental

- Reauditoría del archivo `narrative-document-continuity.ts`: la declaración ya era un arreglo de intervalos, pero el cuerpo conservaba llamadas `.has()` y `.add()` propias de un Set. Esa inconsistencia podía impedir compilar el módulo. Se sustituyó el bloque completo por comprobación de intersección de intervalos y almacenamiento mediante `push()`.
- Se añadió una prueba sintética para rangos parcialmente solapados atribuidos a identidades diferentes.
- Commits: motor `4b70e91`; prueba `aae8ece`.
- Esta corrección reemplaza la afirmación anterior de que la protección estaba completa: ahora el cambio sí quedó aplicado al bloque de validación real. No se ha ejecutado la suite ni confirmado CI; la compilación todavía debe verificarse.


## 2026-12-01 — negación y confianza de relaciones temporales

- `narrative-temporal-relation-candidates.ts` ahora consulta las señales `negationSignals` de ambos acontecimientos vinculados. Si el acontecimiento de referencia o el actual contiene un marcador explícito de negación, la relación se conserva pero su estado pasa a `ambiguous`; no se presenta como acontecimiento afirmado.
- Se documenta que el módulo no resuelve automáticamente el alcance de la negación. Esto es deliberadamente conservador: marcadores como `no` o `never` pueden negar el predicado, pero las construcciones complejas requieren análisis sintáctico adicional.
- Se añadieron pruebas sintéticas para negación en el acontecimiento previo, negación en el acontecimiento actual y control positivo sin negación. Los ejemplos son originales y artificiales, no datos humanos ni evaluación lingüística externa.
- Commits: motor `87ddef1`; pruebas `062e445` y ajuste de fixture inglés `7b22df3`.
- Pendiente: ejecutar `npm test` en entorno Node >=22.13. No se afirma que las pruebas hayan pasado.


## 2026-12-01 — abstención ante múltiples predicados en una oración

- `narrative-signal-analysis.ts` ya no presenta automáticamente como evento único confirmado una oración que contiene más de una señal de predicado (`action` o `speech`). La interpretación de la oración y el candidato de evento pasan a `ambiguous`.
- Motivo: el módulo aún no segmenta sintácticamente predicados coordinados ni distingue con fiabilidad entre eventos independientes, fases de un mismo evento y construcciones complejas. Mantener un único candidato seguro podía fusionar acciones diferentes y contaminar relaciones temporales posteriores.
- Se añadieron pruebas sintéticas originales para una oración inglesa con dos acciones y un control con un solo predicado. No son datos humanos ni una evaluación de calidad lingüística.
- Commits: motor `84e3931`; pruebas `d5fd0d4`.
- No se han ejecutado `typecheck`, `build` ni `test`; la validación de ejecución sigue pendiente.


## 2026-12-01 — abstención ante predicados con negación explícita

- La auditoría detectó una inconsistencia: el módulo ya conservaba señales de negación y las relaciones temporales ambiguas, pero el análisis inicial todavía podía etiquetar como `candidate` un predicado dentro de una oración con negación.
- Ahora cualquier marcador de negación detectado en la misma oración fuerza `interpretation: "ambiguous"` y, por tanto, `eventCandidates[].status: "ambiguous"`. No se afirma que la acción haya ocurrido.
- Se documenta expresamente que esta es una abstención a nivel de oración: no determina el alcance sintáctico de la negación. Es una salvaguarda conservadora, no un analizador de negación completo.
- Se añadieron pruebas sintéticas originales para contraste negativo/positivo y para comprobar que no se declara resuelto el alcance. No son datos humanos ni validación lingüística externa.
- Pruebas no ejecutadas en esta sesión; quedan pendientes `npm run typecheck`, `npm run build` y `npm test` en Node >=22.13.


## 2026-12-01 — aislamiento de negación entre oraciones

- Se añadieron dos regresiones sintéticas: una verifica que una negación no contamine el acontecimiento positivo de la oración siguiente; la otra comprueba que un marcador de negación sin predicado detectado no genera un acontecimiento.
- El comportamiento sigue siendo conservador dentro de cada oración: no se afirma que el alcance sintáctico esté resuelto. Las pruebas están publicadas, pero no ejecutadas en esta sesión.


## 2026-12-01 — cautela ante marcadores temporales citados o en conflicto

- `narrative-temporal-relation-candidates.ts` ahora evita interpretar como cronología narrativa un marcador temporal cuyo fragmento está dentro de diálogo citado: la relación queda `unresolved` y `ambiguous`.
- Si una misma oración contiene varios marcadores temporales, cada vínculo se conserva como `unresolved` y `ambiguous`, en vez de escoger arbitrariamente una lectura.
- Se añadieron dos regresiones sintéticas para diálogo citado y marcadores competidores. Publicadas en GitHub; no se ejecutaron localmente en esta sesión.
- Estos controles no resuelven la semántica del discurso indirecto ni el alcance pragmático; solo evitan afirmaciones cronológicas injustificadas.



## 2026-12-02 — corrección de integridad en contexto pronominal de acontecimientos

- Auditoría del módulo `narrative-pronoun-event-context.ts` encontró cinco secuencias de escape `\\n` escritas literalmente en el fuente. Se sustituyeron por saltos de línea reales para restaurar la sintaxis TypeScript.
- La suite ya contenía una regresión que espera el rechazo de enlaces evento-entidad duplicados, pero el módulo solo los acumulaba. Se añadió detección de duplicados usando evento, entidad y evidencia/rango de mención; además, `link.eventId` y `link.entityId` deben ser IDs canónicos.
- Commit de corrección: `d8630e375ee9d6eb3c62ac76dfd275481cec7207`. Los casos de prueba son sintéticos y originales. No se declara ejecución de pruebas ni CI verde hasta verificar el resultado remoto.



## 2026-12-02 — cierre de validación canónica de IDs de eventos

- Se detectó que el contexto pronominal aceptaba IDs de acontecimiento con espacios exteriores, aunque aplicaba la regla canónica a IDs de snapshot, referencias, enlaces y candidatos. Esto permitía un identificador formalmente no canónico en el índice `eventById`.
- Se incorporó `requireCanonicalId(event.id, "event.id")` y se alineó la regresión sintética preexistente con el mensaje de error esperado. Commits: motor `79112e08fc01e76fe7a99592ead4a743176aab9f`; prueba `a296b3973cd52f6c46b06479709009b9feb3bd00`.
- Los fixtures siguen siendo originales y sintéticos. La publicación no demuestra que la suite se haya ejecutado ni que la CI haya terminado correctamente.



## 2026-12-02 — auditoría de integridad de recurrencia pronominal

- Hallazgo: el contexto pronominal aceptaba informes de continuidad cuyo `documentCount` o `occurrenceCount` podía contradecir los registros reales. Tampoco exigía que `occurrence.documentId` coincidiera con `occurrence.evidence.documentId`, y algunos IDs y candidatos posteriores al pronombre no se verificaban suficientemente.
- Corrección: validación estructural de recuentos y documentos únicos; coherencia de documento/evidencia; IDs canónicos en recurrencias, referencias y candidatos; precedencia temporal textual del candidato respecto del pronombre; y coincidencia documental reforzada al adjuntar recurrencia.
- Pruebas nuevas con fixtures inventados para regresión. No son corpus humanos ni datos externos. Commits: `cb86fc59cb1a44b8ce511783c50cc3db75f4fd27`, `321cd4e30f03dfb306c29c912220835278d61b2a`, `0130f5ec08154d77aba009293ef89ec8f01fcc13`. No se declara ejecución ni aprobación CI.



## 2026-12-02 — colisión de identidades en una misma mención textual

- Auditoría: el enlazador podía emitir dos enlaces `candidate` cuando dos IDs de personaje diferentes reclamaban exactamente el mismo rango de texto. La coocurrencia no permite decidir cuál ID es correcto.
- Corrección: las reclamaciones de identidades distintas sobre el mismo rango se mantienen como enlaces `ambiguous`; los registros exactamente duplicados se rechazan. Se endureció también la forma canónica de IDs de acontecimiento y entidad.
- Pruebas de regresión con texto sintético creado para el proyecto; no representan anotaciones humanas ni datos externos. Commits: `0dfc23bc2c21a98457155159b4fe2baf6e9101a5`, `946652dbd55b9b86491841c00f429e3317c09ac9`, `1d413953d435b71bb9c9cffb5fa8e68c96792c64`. No se declara ejecución ni aprobación CI.



## 2026-12-02 — evitar candidatos pronominales sin apoyo co-localizado

- Hallazgo: el contexto de evento podía devolver estado `candidate` aun cuando el único candidato pronominal no coincidía con ninguna identidad de personaje enlazada al acontecimiento. La presencia del pronombre dentro de una oración-evento no aporta evidencia de que ese candidato participe en ella.
- Corrección: el estado pasa a `ambiguous` si la intersección entre candidatos y entidades enlazadas está vacía. Se mantiene `resolutionStatus: not-confirmed`, `semanticRole: not-assessed` y la lista de candidatos original. Se documentó expresamente la limitación y se añadió un caso de regresión sintético.
- Commits: `4213733d5afe9a24cd1abc2bbe185524039e48d9`, `74c33086807716ce6be84e007d0f8672f0902996`. Sin ejecución de pruebas ni CI confirmado.



## 2026-12-02 — discrepancia de identidad en referencias de diálogo

- Auditoría del puente entre pronombres y turnos de diálogo: se calculaba `participantCandidateMatch`, pero el estado podía seguir siendo `candidate` aunque el participante no coincidiera con ningún candidato antecedente. Esto hacía que el resultado pareciera respaldar una asociación que los propios IDs contradecían.
- Corrección: `candidate` ahora exige coincidencia única de participante/candidato, un solo turno contenedor, turno no ambiguo y un único candidato antecedente. Si falta coincidencia, el resultado es `ambiguous`; los candidatos no se sustituyen y la resolución permanece `not-confirmed`.
- Prueba sintética actualizada. Commits: `3e506557dd9b7b2729a1aab94bce1421f658927b`, `322d63b5e9b3ab2ae6eb54e43f7aa4af59004299`. No hay ejecución de pruebas ni CI confirmado.



## 2026-12-02 — normalización estricta de IDs en puente de diálogo

- La auditoría encontró que el puente validaba que IDs de turnos y participantes fueran strings no vacíos, pero no rechazaba espacios exteriores. Esto permitía que `ana` y ` ana` fueran tratados como entidades diferentes, creando discrepancias silenciosas entre módulos.
- Se incorporó `requireCanonicalId` para IDs de turno, hablante, destinatario, hallazgo pronominal y candidatos. No se normalizan silenciosamente los IDs: se rechazan para conservar integridad referencial. Se añadió prueba sintética para los cinco campos.
- Commits: `ba40b1022129d37aa54b77823db14fc425cc2c9c`, `93a7173c46949c0bbfbbbb1461546c565af3abad`. No se ejecutaron pruebas ni se confirmó CI.



## 2026-12-02 — límites Unicode seguros en evidencias de diálogo

- Auditoría de offsets: `validEvidence` comprobaba límites enteros y coincidencia exacta con `String.slice`, pero no impedía que `start` o `end` cortaran un par sustituto UTF-16. Un rango de media unidad de un carácter suplementario no representa un límite de carácter válido.
- Corrección: se detecta si cada límite cae entre un sustituto alto y uno bajo; en tal caso la evidencia se rechaza. Se incorporó una prueba sintética con emoji para cubrir el límite de cierre.
- Commits: `0c8723cde37945d217aac20d981001b98420fab9`, `4f5edaefa9bbcb5cb9331b66c99d4a6b6b69df86`. Sin ejecución de pruebas ni CI confirmado.



## 2026-12-02 — validación de identidad del snapshot en puente pronominal-diálogo

- La auditoría detectó que el puente comprobaba que las evidencias coincidieran con los campos del snapshot, pero no validaba la forma canónica de `projectId`/`documentId` ni el dominio numérico de `revision`.
- Corrección: IDs canónicos no vacíos, sin espacios exteriores y de hasta 256 unidades; revisión como entero seguro no negativo. Se agregaron casos sintéticos para espacios exteriores, valores negativos, fraccionarios y fuera del rango seguro.
- Commits: `a16eb5feb408f3cabe8e4ea0f3dc559573d1e433`, `fc112e942354b6a33b5c9f6205389b94e1e82000`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — validación de revisión y límites Unicode en contexto de acontecimientos

- Auditoría de `narrative-pronoun-event-context.ts`: la validación de evidencias ya protegía los límites UTF-16 frente a cortes de pares sustitutos, pero el snapshot no rechazaba revisiones negativas, fraccionarias o fuera del rango entero seguro.
- Se añadió la validación de `snapshot.revision` y se documentaron regresiones sintéticas para los tres casos inválidos y para límites Unicode partidos. La prueba Unicode protege una garantía ya existente.
- Commits: `d871ee3a07ae3ce9f7c1103f38afae5c6865259a`, `8e5d4ba3b93749cfbeaa34920c56935d37cb6013`. Sin ejecución local ni CI confirmado.



## 2026-12-02 — integridad de offsets y fragmentos en contexto de continuidad pronominal

- La revisión detectó que el contexto de continuidad comprobaba que las evidencias tuvieran offsets enteros y fragmentos no vacíos, pero no que la longitud UTF-16 del fragmento coincidiera con el intervalo declarado. Tampoco validaba de forma completa el rango y el texto de `pronounEvidence`.
- Corrección: validación de revisión/rango/fragmento pronominal, coincidencia NFC y minúsculas con el pronombre, y `excerpt.length === end - start` para pronombre, mención candidata y aparición recurrente. Se agregaron pruebas sintéticas para los tres puntos de entrada.
- Commits: `e99c442a4f69fc64846c87ef4fdcdb24ec252b29`, `e120714b21d7c30bfe9281d17b70e501ca506404`. No se ejecutaron pruebas ni se confirmó CI.



## 2026-12-02 — endurecimiento de identidad y revisión del snapshot pronominal

- Se cerró una inconsistencia en `narrative-pronoun-antecedent-adapter.ts`: `snapshot.projectId` y `snapshot.documentId` solo exigían texto no vacío, a diferencia de los demás identificadores canónicos. Se sustituyó esa comprobación por `requireCanonicalId`.
- Se agregaron casos de regresión para `revision` negativa, fraccionaria y fuera del rango de enteros seguros. La revisión del adaptador mantiene el principio de no confirmar correferencia ni seleccionar candidatos ambiguos.
- Commits: `3971f51eb79d26f906dd1919e429cb0a8b3dd827`, `eb279ce2ae8d15697d238ebebd35bbc6e353a3012`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — validación Unicode de menciones en enlaces evento-entidad

- La auditoría del enlace por coocurrencia detectó que los offsets de menciones podían dividir un par sustituto UTF-16 dentro de la oración. También se exigió que los IDs de proyecto y documento de la evidencia no contengan espacios exteriores ni excedan 256 unidades.
- El enlace continúa siendo solo `co-occurs-in-sentence`: no asigna agente/paciente ni confirma identidad o correferencia. Se añadieron regresiones sintéticas para offsets Unicode inválidos y metadatos no canónicos.
- Commits: `8ca2b95aba60e1793781baafdda54fd4d56f8492`, `c30aee3c75169f8806be2b822ab2a69627a2467f`, `ea423c7098aa203a0e45dc591c5ab42618d22930`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — validación estricta de evidencia temporal

- La auditoría de `narrative-temporal-relation-candidates.ts` encontró que la vista de oraciones aceptaba evidencias sin validar la longitud exacta de fragmento, revisión documental y coherencia de snapshot. Se añadió validación común para IDs canónicos, revisión segura, offsets, fragmentos y rechazo de límites Unicode que dividen pares sustitutos.
- Se exige que las oraciones del informe pertenezcan al mismo proyecto/documento/revisión. Se añadieron pruebas sintéticas de evidencia truncada, revisión negativa y límite Unicode inválido. No se cambia la política conservadora: marcadores múltiples, diálogo citado y negación no se elevan a hechos confirmados.
- Commits: `343088c2ee9dc99b6e7d443182b8db9dcb7bfd0b`, `2eeceb902380edf9c7fddd6e764c598a0a524fcf`, `5c27fce5973651220954ac81987d49a80d12d146`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — integridad de identidad en análisis narrativo inicial

- La auditoría de `narrative-signal-analysis.ts` detectó que el snapshot aceptaba IDs con espacios exteriores y el `requestId` no aplicaba una regla canónica. Ahora los tres identificadores se validan de forma estricta, sin normalizarlos silenciosamente, y se limita su longitud a 256 unidades.
- Se redujeron búsquedas repetidas del catálogo temporal dentro de cada oración: la lista de coincidencias se calcula una vez y se conserva la selección de coincidencias máximas para evitar señales redundantes de subfrases.
- Se añadieron regresiones con entradas sintéticas. Este cambio refuerza integridad y eficiencia; no amplía por sí solo la comprensión lingüística. Commits: `26cdb05536933038495cd900f058a84c39042a33`, `3f3fbeae8afcaa12cfc64ae7fbbb26f39eacdfa9`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — primera capa de condicionalidad para los 30 idiomas

- Se amplió el análisis narrativo con una categoría de señal `conditional` y el estado de interpretación `hypothetical`. Se añadieron marcadores explícitos iniciales para inglés, chino, español, francés, alemán, ruso, japonés, portugués, italiano, árabe, coreano, neerlandés, hindi, bengalí, urdu, turco, polaco, sueco, persa, indonesio, vietnamita, griego, hebreo, ucraniano, rumano, checo, tailandés, danés, noruego y tamil.
- Política conservadora: si se detecta un marcador, los candidatos de predicado de esa oración quedan hipotéticos; no se confirma su ocurrencia. La implementación aún no delimita subordinadas ni maneja morfología, alcance de negación o condicionales contrafácticos complejos. Los marcadores son un léxico de arranque, no validación lingüística exhaustiva.
- Se añadieron pruebas sintéticas iterativas para los 30 perfiles y una regresión en español. Commits: `7158ce492fa0328ee093ba653642dd913d005649`, `84df824acd8075190d6233ee9481cb158c9333f6`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — interpretación modal explícita

- Se incorporó una segunda dimensión de no-afirmación: posibilidad e incertidumbre. El catálogo `NARRATIVE_MODALITY_MARKERS` define formas iniciales por cada uno de los 30 idiomas; `modality` se conserva como señal trazable y los candidatos exponen `modalitySignals` y estado `modal`.
- La precedencia es deliberadamente conservadora: si hay marcador condicional y modal en la misma oración, la interpretación queda `hypothetical`; si solo hay marcador modal, queda `modal`. En ambos casos el predicado no se presenta como hecho confirmado.
- Se añadieron pruebas sintéticas para todos los idiomas y para la precedencia. No se interpreta el alcance modal, no se separan sentidos de posibilidad/capacidad/permiso/cortesía y los marcadores pueden producir falsos positivos en usos no modales. Commits: motor `a0bbcdc71d4753c0003e6dad5544ae1fa5825d40`; pruebas `97b5917b29585ebbd8f004570c794f6abacc5504`. Ejecución de pruebas pendiente; CI no confirmado.



## 2026-12-02 — señales de interrogación en los 30 idiomas

- El motor ahora registra una señal `interrogative` respaldada por el signo final `?`, `؟` o `？`, y asigna `question` a los candidatos de predicado de esa oración. Se amplió el segmentador para reconocer el signo de ancho completo utilizado, entre otros, en chino y japonés.
- La regla evita tratar automáticamente una pregunta como un acontecimiento afirmado. Orden de precedencia: condicional > modalidad > interrogación > controles de negación/ambigüedad. Pruebas sintéticas recorren los 30 idiomas y cubren la precedencia.
- Alcance deliberadamente limitado: puntuación explícita, no comprensión de interrogativas indirectas, retóricas, presuposiciones o preguntas sin signo. Commits: `8e8e3e3afa463b8ea2c36af8d35113e441c195d0`, `7402106058d653aa8b29b7171229af09b2f34b70`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — las relaciones temporales respetan el estatus del evento

- La capa temporal ya no puede elevar a relación candidata una pareja donde el evento anterior o el actual no sea afirmativo. Los estados hipotético, modal, interrogativo y ambiguo fuerzan `status: ambiguous`; se conserva el marcador temporal y su etiqueta tentativa, pero no se afirma que los eventos ocurrieron.
- Se añadieron seis escenarios sintéticos para probar hipótesis/modalidad/pregunta en ambos extremos de la relación, más un caso afirmativo de control. Esta mejora conecta las capas COMPRENSIÓN-30: interpretación de oración y razonamiento temporal.
- La regla no resuelve alcance sintáctico, cronología absoluta ni causalidad. Commits `71c0331bdfc1c9d4011f800c1c7bfbb89fdb3c74` y `144ee09e260029110234cc10802281a0d9ec46a9`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — ambigüedad del acontecimiento de referencia

- La selección del acontecimiento anterior más cercano sigue siendo una heurística local. Si el texto contiene más de un acontecimiento previo, el módulo registra la relación con el antecedente más cercano como referencia provisional y la marca ambigua. No afirma que el marcador se refiera necesariamente a ese antecedente.
- Prueba sintética añadida para dos antecedentes previos y un evento posterior. No resuelve referencias entre capítulos, recuerdos, líneas temporales múltiples ni relaciones discursivas de largo alcance. Commits `7fdf80047da2172181d0c35e5b3355bf7ac92e76` y `9382839f7aacb76f90f79622a3084bb03d1f9993`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — señales temporales sin anclaje de acontecimiento

- Se corrigió una omisión de observabilidad: las señales temporales de oraciones sin evento candidato se descartaban del recuento de no resueltas. Ahora incrementan `unresolvedCueCount`, sin crear relaciones ni asociarlas artificialmente al evento previo.
- Se agregó una regresión sintética para una frase temporal contextual («Later, in the evening.») sin predicado de acción detectado. Esto separa la detección de un marcador de la existencia de una relación temporal interpretable. Commits `7f3ae02d7ed438794b062fc38d4ad3c09d847524` y `080e5974307dc8a2d2a0ca07cca1a21066181e6d`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — observabilidad diferenciada de relaciones temporales ambiguas

- El informe ahora expone `ambiguousRelationCount` aparte de `unresolvedCueCount`. El primer contador informa cuántas relaciones tentativas fueron emitidas pero permanecen ambiguas por diálogo citado, varios marcadores, negación, eventos no afirmativos o antecedentes competidores. El segundo conserva el recuento de señales temporales sin una relación interpretable.
- Se añadieron aserciones sintéticas para comprobar que un marcador no resuelto con antecedente puede producir una relación ambigua, mientras que un marcador sin evento ancla no produce relación ambigua. Commits `fc1502eec636d806578afa9d0439060dfab4f944` y `fe762ce1983a029dd53af4ee46e4145901e83533`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — contrato de evidencia de oración en el análisis temporal

- Se eliminó la validación parcial de la evidencia de oración y se reutilizó `validEvidence`, que verifica IDs canónicos, revisión, offsets, correspondencia exacta entre longitud y fragmento, y límites Unicode. La validación ocurre antes de relacionar eventos, evitando aceptar snapshots cuyas oraciones tengan offsets incompatibles con su texto.
- Pruebas sintéticas nuevas: rechazo de `projectId` con espacios exteriores y de un `end` que no corresponde a la longitud del fragmento. Commits `d7150e456d4a24f059cbf08478c0e53d4ac2a619` y `2b17f76aaf183cda2f248c6cb05d8ef6661fdb17`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — orden documental verificable en relaciones temporales

- Se detectó que la lógica de antecedentes temporales compara `sentenceIndex`, mientras que los acontecimientos también llevan offsets de origen. Para impedir que un informe inconsistente haga que ambas referencias discrepen, se añadió una validación de orden creciente de `evidence.start` al recorrer oraciones por índice.
- La comprobación permite huecos entre oraciones y no presupone que sus offsets sean contiguos. Se agregó una prueba sintética de offsets retrocedidos. Commits `e35bea482373f636d3fd256040b548f8236d87bf` y `d76358d0ed146bd1dd2329ecee7874cc190f6546`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — integridad de límites entre oraciones para relaciones temporales

- Se detectó un segundo caso de inconsistencia documental: dos oraciones podían tener offsets iniciales ordenados y aun así compartir parte de su evidencia. La validación ahora requiere que `next.start >= previous.end`, además de mantener el orden por índice. No exige contigüidad, por lo que los espacios y separadores permanecen permitidos.
- Se añadió prueba sintética de rechazo de spans solapados. Commits `324e2dd143d6abca2ab59c9fd6a4417b87655e60` y `26bc991af83825db0dc66e234cd68544f9bb5302`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — aislamiento por idioma del clasificador temporal

- Se corrigió una debilidad de `classifyCue`: consultaba un conjunto combinado de marcadores de los idiomas y podía asignar una relación por coincidencia léxica ajena al idioma del documento. Ahora recibe `report.language`, filtra por `NARRATIVE_RELATION_TEMPORAL_MARKERS[language]` y limita la simultaneidad a `NARRATIVE_SIMULTANEOUS_MARKERS[language]`.
- La clasificación sigue siendo conservadora: coincidencias ausentes o con varias orientaciones se mantienen como `unresolved`; la forma española `después` conserva su tratamiento ambiguo. Se añadió regresión sintética con informe inglés etiquetado como español. Commits: `11c6838e7d028b29f9fa1416fc73aef271b9be20`, `8b59309e771615332213c5256fb948ed6fdc3448`. No se afirma ejecución de pruebas.

## 2026-12-02 — marcadores de secuencia explícita para los 30 perfiles

- Se identificaron formas temporales presentes en los catálogos lingüísticos que no tenían categoría en `CUES`. Se incorporaron marcadores de secuencia no direccional para los perfiles correspondientes, evitando atribuirles `before` o `after` cuando la forma solo expresa continuación u orden narrativo.
- Se incorporó una prueba sintética parametrizada con un caso por cada uno de los 30 idiomas. Se exige una relación `sequence-unspecified` con estado candidato. Los ejemplos son originales y sintéticos. La ejecución de pruebas queda pendiente; no se declara validación humana.
- Commits: `e76b6d9c0e240e6e45f2b04c7c6629992479a53a`, `3b80ba8af050c3eadbda234f42dd0bbbdb36e8d8`, `599846865c3b825a9ca7206121c4e48cbb20b86d`.

## 2026-12-02 — asignación direccional de marcadores temporales por idioma

- Auditoría de `NARRATIVE_RELATION_TEMPORAL_MARKERS` frente a `CUES` detectó marcadores que el analizador sí extraía, pero que la capa relacional no podía clasificar como anterioridad o posterioridad. Se amplió el inventario de `after` y `before` con formas localizadas que ya figuran en los perfiles lingüísticos.
- Se mantuvo la política conservadora: el marcador debe estar en el catálogo del idioma del informe; si aparece en varias categorías o su dirección no es inequívoca, el resultado sigue siendo `unresolved`. Se agregaron casos sintéticos para portugués, griego, danés, noruego, inglés y español.
- Commits: `237f7328ea29f66799d245a9de25db25a64a0363`, `fef829055882224f1b8715124c5c85466f255dde`, `f91c4da25258fe2bc7b5546d3c41d4983ab6ca1c`, `d8cff15d623a605c58d0e3133271da5bde26dd6d`. Ejecución de pruebas pendiente; no se declara validación humana.

## 2026-12-02 — cierre del cableado de clasificación temporal por idioma

- La revisión de la ruta de ejecución reveló una discrepancia entre la firma de `classifyCue(value, language)` y su invocación: faltaba el segundo argumento. Esto podía impedir la compilación estricta o dejar incompleta la nueva restricción por idioma. La llamada ahora entrega `report.language`.
- Se añadió una prueba de regresión que mezcla un marcador inglés con un informe español y exige abstención. Commits: `162da51251a5f67e33fbfa641c190a5f76d2afa2` y `fb8c56edcfe2d9505e0fa41fe1c54b2d98d173ec`. No se afirma que la suite se haya ejecutado.

## 2026-12-02 — corrección de la ruta de simultaneidad

- Se comparó la lista de términos que la extracción considera temporal (`temporal + simultaneidad + direccionales`) con la puerta de entrada del clasificador. La puerta solo admitía los direccionales, por lo que rechazaba los marcadores simultáneos válidos aunque ya estuvieran extraídos y catalogados por idioma.
- La clasificación ahora admite explícitamente el catálogo simultáneo del idioma; no se amplía la clasificación con términos de otros idiomas. Se añadieron tres casos sintéticos (inglés, español y portugués) para evitar la regresión. Commits: `530867576ee76457a74bf3a2832394d220cedf68` y `f68c297c4db3244a590092a2b25b15d2f41914c5`. Ejecución pendiente.

## 2026-12-02 — cobertura de extracción simultánea en 30 perfiles

- Se agregó una prueba sintética con un marcador simultáneo por perfil lingüístico. La aserción comprueba que cada forma configurada aparece en `report.signals` como señal `temporal`; no presupone que la extracción léxica por sí sola comprenda el alcance, el evento paralelo o la cronología.
- La validación de relaciones simultáneas con acontecimientos reales sintéticos en todos los perfiles sigue pendiente. Commit `81862f3123d684d2db95dab0cb3dd6272e425c14`. Pruebas no ejecutadas.

## 2026-12-02 — abstención ante simultaneidad fuera de idioma o en diálogo

- Se añadieron pruebas negativas para evitar que un marcador de simultaneidad de otro perfil lingüístico o una expresión dentro de diálogo citado se interpreten como cronología narrativa. El motor ya aplica el filtro por idioma y la detección de diálogo; las pruebas fijan ambos comportamientos como contrato.
- Commit `bf5c2dd35f47bc042523e420a8768f538e417e8f`. Ejecución de suite pendiente; no se afirma validación humana.

## 2026-12-02 — simultaneidad sin evidencia de intervalos

- Ajuste semántico: una relación marcada como `simultaneous` ya no recibe estado `candidate` únicamente porque exista un marcador explícito y dos candidatos de acontecimiento en oraciones distintas. Pasa a `ambiguous` hasta que exista evidencia temporal de intervalos que permita justificar solapamiento; el marcador se conserva como señal, no como demostración de simultaneidad física.
- Se actualizaron las pruebas sintéticas para los 30 perfiles y el caso general: comprueban `relation: simultaneous`, `status: ambiguous` y el recuento de ambigüedad. No se modifican las clasificaciones `after`, `before` o `sequence-unspecified`.
- Commits: motor `d726f72c957b2731e9fa8755a41f0f956f2df18a`; pruebas `954c40a8b97b38fc40fa5ab868b3f3dce91d54b9`. Pruebas no ejecutadas en este entorno; CI pendiente de confirmación.

## 2026-12-02 — referencias temporales competidoras explícitas

- El informe temporal ahora expone `referenceEventCandidateIds` con todos los acontecimientos anteriores que podrían servir de referencia local y `referenceSelectionStatus` (`unique` o `ambiguous`). El campo heredado `referenceEventId` conserva el acontecimiento previo más cercano solo por compatibilidad y no debe interpretarse como selección confirmada cuando hay competidores.
- Se añadieron pruebas para el escenario con Mara, Leo y dos acontecimientos previos, y para el caso con una única referencia previa. La relación sigue siendo ambigua cuando hay más de un antecedente local; no se asigna un actor ni un rol semántico a partir de coocurrencia.
- Commits: motor `9fc720cb25407e43c7255084638235fdd1965f76`; pruebas `67de9e588fbf7a62fe6620608b80a879ea73ce5a`. No se ejecutó la suite; CI no confirmado.
- Limitación mantenida: el analizador admite como máximo un candidato de acontecimiento por oración y marca como ambiguas las oraciones con varios predicados detectados. Resolver sujetos, agentes y cambios de escena requiere análisis sintáctico/discursivo adicional y evidencia anotada; esta ampliación no lo simula.

## 2026-12-02 — ambigüedad pronominal limitada a la identidad candidata

- Corrección en el contexto pronombre-acontecimiento: antes, cualquier enlace ambiguo de cualquier personaje co-localizado en la oración podía marcar como ambigua la referencia pronominal, incluso si pertenecía a una identidad distinta de los candidatos del pronombre. Ahora la ambigüedad se calcula sobre los enlaces de las identidades candidatas coincidentes y se expone `coLocatedAmbiguousCandidateEntityIds`.
- Se conserva la cautela: un enlace ambiguo de la propia identidad candidata mantiene el resultado ambiguo; un personaje ajeno no contamina esa referencia. Ningún estado confirma correferencia ni rol semántico.
- Commits: motor `27aceae9189e120ec935ad79f89b3dca10a61f03`; pruebas `b064c9c5811f2660494a329d4aecf0562ead27de`. Suite no ejecutada; CI pendiente.

## 2026-12-02 — integridad del orden en continuidad pronominal

- Se endureció `narrative-pronoun-continuity-context.ts`: el informe de continuidad ya no se acepta si reutiliza un mismo `documentOrder` para documentos distintos, asigna varios órdenes a un mismo documento o presenta las apariciones de un personaje en orden documental/textual inverso.
- Esto protege la recurrencia adjunta a candidatos pronominales contra informes inconsistentes o manipulados. La coincidencia exacta de evidencia sigue siendo requisito; la recurrencia no resuelve el antecedente ni demuestra identidad discursiva.
- Se añadieron dos regresiones sintéticas para órdenes documentales incompatibles y apariciones invertidas. Commits: motor `fde81c9f2b708574bb40128e9769de00a58d20c6`; pruebas `c5a1c4c0b53ddad466f17e993ec5b6f048b85171`.
- Suite local no ejecutada en esta sesión. No se declara CI aprobada hasta consultar una ejecución real.

## 2026-12-02 — aislamiento de proyecto en continuidad pronominal

- Se detectó que el constructor validaba la identidad del proyecto en cada evidencia, pero no exigía que todas las apariciones del informe pertenecieran a un único proyecto. Un informe serializado manipulado podía mezclar proyectos.
- Ahora se fija el proyecto al leer la primera aparición y se rechazan las siguientes si pertenecen a otro. Se añadió una regresión sintética que mezcla `projectId` entre apariciones.
- La recurrencia sigue exigiendo igualdad exacta de documento, proyecto, revisión, offsets y fragmento; no se infiere alias ni se confirma correferencia.
- Commits: motor `6bd1fdcae2228ad95bda23fa04f5a3c09dcd25c1`; prueba `201893f13659f3f5dbf328a93afff26f18600140`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — procedencia explícita de identidad entre documentos

- Se auditó la continuidad documental: el motor agrupa menciones por `entityId` estable recibido del extractor upstream y no dispone de evidencia suficiente para reconciliar nombres, alias o identidades entre documentos.
- Para evitar que el resultado se lea como identidad demostrada, cada candidato del contexto pronominal ahora expone `identityBasis: "upstream-entity-id"`. La limitación del informe declara que compartir `entityId` no demuestra que dos menciones sean la misma persona ni reconcilia alias.
- Se amplió la prueba sintética para exigir que la base de identidad quede explícita. No se añadió heurística de alias ni fusión de personajes.
- Commits: motor `d78cdf042b722e82f82ad854695e5e85e4959ac1`; prueba `6a62b530997599dc142b54ddf6a7dcb85262ff6f`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — etiquetas de alias conservadas como hipótesis no verificadas

- Auditoría del adaptador pronominal: `matchType` (`canonical-name` o `alias`) llega desde el extractor upstream. El adaptador valida la evidencia literal, pero no dispone de un registro independiente que pruebe que un alias pertenece al personaje indicado.
- Cada candidato ahora expone `matchTypeVerification: "upstream-unverified"`. Se conserva la etiqueta original y el fragmento literal, pero se declara explícitamente que este módulo no verifica la relación alias-personaje ni confirma correferencia.
- Se añadió una prueba sintética con una etiqueta `alias`; verifica conservación del texto y del tipo declarado, estado de verificación no confirmada y `resolutionStatus: "not-confirmed"`.
- No se creó un reconciliador automático ni se fusionaron entidades por coincidencia de nombres. Para verificar alias se necesitaría una fuente de identidad independiente y evidencia trazable, que el contrato actual no proporciona.
- Commits: adaptador `44f58f922bccabf7113071f8930374f1aacb67a7`; prueba `8ff5f2b28921c35c2f520f3e695de27d27d20de0`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — variación de nombres bajo un mismo identificador

- Se amplió `narrative-document-continuity`: además de seguir `entityId` upstream, ahora registra las formas literales observadas en la evidencia de cada aparición (`observedForms`).
- Si un mismo ID aparece con más de una forma literal, el resultado expone `surfaceVariationStatus: "multiple-forms-unverified"`. Esto señala una variación que requiere revisión; no declara que las formas sean alias, no fusiona IDs distintos y tampoco divide automáticamente un ID compartido.
- Se añadió una prueba sintética con «Ana» y «Eva» bajo el mismo ID upstream para comprobar que ambas formas se muestran y quedan explícitamente sin verificar.
- La prueba complementa el control existente que impide unir nombres iguales con IDs distintos. No se ha demostrado la identidad real de ningún personaje.
- Commits: motor `499812a8c66b2922c9344c1bb4a23bfa32e98829`; prueba `d08cfeba49339b261d97680ffba48dd14cc39617`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — límites de detección de contradicciones de identidad

- Auditoría del contrato de `narrative-document-continuity`: las menciones contienen `entityId`, `entityKind`, estado y evidencia literal (`TextEvidence`). No incluyen atributos semánticos del personaje como edad, parentesco, biografía o rasgos.
- Por ello, el motor no puede afirmar contradicciones semánticas entre descripciones. Una diferencia de fragmentos («Ana» / «Eva») queda como `multiple-forms-unverified` y requiere revisión; no es prueba de alias ni de contradicción. La ausencia de variación literal tampoco prueba identidad.
- Se hicieron explícitos estos límites en el informe y se añadieron aserciones a la prueba sintética. No se inventó un detector de contradicciones sin datos suficientes.
- Commits: motor `387e877bfd7aa5f1b65480a83b5245d863546f2c`; prueba `cf666e83100c48aac242627b8d824a0c63f95448`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — conflictos de clase en enlaces entidad–acontecimiento

- Auditoría de `narrative-event-entity-linking`: los enlaces se basan en coocurrencia dentro de una oración; el módulo no asigna roles semánticos.
- Se añadió la detección de un mismo `entityId` declarado con más de un `entityKind` en el mismo informe. Los IDs afectados se exponen en `identityKindConflictEntityIds` y todos sus enlaces quedan `ambiguous`; el motor conserva el conflicto y no elige arbitrariamente una clase.
- Prueba sintética: una identidad aparece como `character` en una mención y `object` en otra oración. Se comprueba que el ID queda listado y que ambos enlaces son ambiguos.
- Esto detecta una contradicción de metadatos de clasificación, no una contradicción semántica de la historia. No demuestra que la entidad esté bien identificada ni asigna agente/paciente.
- Commits: motor `1b809786ab701c02215b6fa57a01bc00a8898261`; prueba `123d1a2af0dfb1a0a0c38e58cf6361ab9bb13096`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — atribuciones textuales solapadas entre identidades

- Se amplió `narrative-event-entity-linking` para detectar rangos de evidencia que se solapan en el mismo snapshot y son reclamados por `entityId` distintos.
- En lugar de escoger una identidad, los enlaces de ambas menciones quedan `ambiguous`; el informe expone `overlappingIdentityConflictCount`, que cuenta las menciones afectadas.
- Se añadió una prueba sintética con los rangos «Mara» y «ara» atribuidos a IDs distintos. Ambos enlaces deben permanecer ambiguos.
- El solapamiento puede representar una atribución incompatible o entidades textuales anidadas; el motor no tiene evidencia para decidirlo. No se interpreta como contradicción semántica confirmada.
- Commits: motor `88e11af6bbd5fb2292e769f083bad1d46503b1c0`; prueba `2068603ce356c115e96ae803bc05a0525c44076a`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — aislamiento de revisión en informes narrativos

- Auditoría de `narrative-event-entity-linking`: el módulo ya exigía que cada evento coincidiera con su oración y que cada mención coincidiera con el snapshot de su oración, pero no imponía que todas las oraciones de un mismo informe pertenecieran a la misma revisión.
- Se añadió una validación global: todas las oraciones del informe deben compartir `projectId`, `documentId` y `revision`. Un informe que mezcla revisiones se rechaza antes de producir enlaces, incluso si cada evento coincide individualmente con su oración.
- Prueba sintética: se altera la revisión de la segunda oración y de su evento correspondiente; el módulo debe rechazar el informe completo.
- Esto evita mezclar versiones documentales, pero no compara el contenido de revisiones sucesivas ni determina cuál es semánticamente correcta.
- Commits: motor `62e6b982c4eaee87ccb7dba8dbaecd4eee39ac41`; prueba `8156287601a9d7dbb63d1bf1eb8f96e61c33418f`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — validación explícita del perfil lingüístico temporal

- Auditoría: el clasificador temporal indexa los catálogos por `report.language`. Un informe alterado con un código desconocido podía llegar a una lectura indefinida del catálogo y fallar de forma incidental.
- Se valida ahora, al inicio de `identifyNarrativeTemporalRelationCandidates`, que el idioma exista tanto en el inventario direccional como en el de simultaneidad. Un perfil desconocido se rechaza con un `TypeError` descriptivo antes de clasificar marcadores.
- Prueba sintética: un informe inglés válido, modificado deliberadamente al perfil inexistente `xx`, debe rechazarse con el mensaje de perfiles admitidos.
- Esta comprobación valida el código de perfil, no la detección automática del idioma ni la calidad lingüística de sus catálogos.
- Commits: motor `f908294bf61df897407906520983ab3516e07ed7`; prueba `5a64344e765a9875543ea73249d2fd5a74136850`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — coherencia de pruebas para simultaneidad temporal

- Revisión del enlace entre marcador y acontecimiento: el módulo ancla cada marcador al candidato de la misma oración y valida que la señal temporal conserve su evidencia literal, snapshot y pertenencia a las vistas global/local. Cuando no existe evento en esa oración, cuenta el marcador como no resuelto y no inventa un enlace.
- La auditoría encontró una regresión de prueba antigua para inglés, español y portugués que aún esperaba `status: candidate` para simultaneidad, aunque la regla conservadora vigente exige `status: ambiguous` porque un marcador no demuestra solapamiento de intervalos.
- Se corrigió el nombre y la expectativa de esa prueba para que coincida con la semántica implementada. La prueba de extracción de marcadores de los 30 perfiles permanece separada y no se presenta como validación de comprensión.
- Límite: el anclaje actual es a nivel de oración; no identifica de forma independiente el predicado exacto ni el sujeto al que modifica el marcador.
- Commit de prueba: `1618d302c2d7f84c5e40cb428a8ce498a1724b50`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — coherencia del idioma en contexto pronominal

- Auditoría de `narrative-pronoun-event-context`: el módulo validaba que eventos, menciones y pronombres pertenecieran al snapshot exacto, pero no comprobaba que `signalReport.language` coincidiera con `snapshot.language`.
- Se añadió una validación global antes de cruzar candidatos pronominales con enlaces evento-entidad. Si los idiomas declarados difieren, el módulo rechaza el cruce con `RangeError`; no intenta reinterpretar las señales con un perfil distinto.
- Prueba sintética: snapshot en español con informe narrativo etiquetado en inglés; debe rechazarse.
- La igualdad de etiquetas evita mezclar perfiles declarados, pero no demuestra que el idioma real del texto haya sido identificado correctamente ni resuelve correferencia o roles semánticos.
- Commits: motor `af7834d9139ea1e2a50e68e703692a300315c846`; prueba `cb326e86c41eac2929343e76d94d2b3e49fbd647`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — integridad de las oraciones fuente del contexto pronominal

- La auditoría de `narrative-pronoun-event-context` detectó que el cruce de cada acontecimiento con su oración buscaba por `sentence.index`, pero no validaba globalmente que los índices fueran únicos ni que toda la evidencia de `signalReport.sentences` perteneciera al snapshot actual.
- Se añadió una validación previa: cada oración debe tener índice entero seguro no negativo, índice único y evidencia textual exacta del mismo proyecto, documento y revisión. Se rechazan duplicados y evidencia de otra revisión antes de generar contexto pronominal.
- Pruebas sintéticas añadidas para índice repetido y evidencia de oración con revisión ajena.
- Esta validación protege la integridad estructural del informe; no mejora por sí sola la identificación de personajes, la correferencia ni la comprensión semántica.
- Commits: motor `93a0d5938a7e67e6ddfd278eda47fcd9501df7a1`; prueba `15eb8586538981d1713595a93d559be49fd4c352`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — aislamiento de proyecto en continuidad pronominal

- Auditoría conjunta de `narrative-document-continuity` y `narrative-pronoun-continuity-context` detectó que el informe de continuidad no exponía su `projectId`. El consumidor podía comprobar que las apariciones compartieran proyecto entre sí, pero no comparar inequívocamente referencias pronominales contra el proyecto del informe, especialmente cuando no había personajes recurrentes.
- El informe de continuidad ahora declara `projectId`. El consumidor exige un identificador canónico, verifica que cada aparición pertenezca a ese proyecto y rechaza referencias pronominales de otro proyecto antes de adjuntar contexto. La comprobación también funciona cuando `recurringCharacters` está vacío.
- Pruebas sintéticas añadidas para referencia ajena con informe vacío y para apariciones que contradicen el proyecto declarado.
- Esto asegura aislamiento de proyecto y procedencia; no verifica la identidad real de los personajes ni resuelve correferencia.
- Commits: productor `98ead0734d52465b3e1a85b8a72bd007968480b5`; consumidor `b67ba86ced1c7f4f092db9d23b33ac4ccb53af0f`, `cb5d7e5a9dd27ecb5f991e325808a1f445c0db9f`; pruebas `3ff3d7e02b9bdcc985e405b2691fc4792c10d480`, `fda943fd748f957595516af67719dadbdf48d58b`. Suite no ejecutada; CI no confirmado.
- Prueba adicional del productor: confirma que `projectId` se conserva incluso cuando el informe no tiene personajes recurrentes. Commit de prueba `8128589feef30babf991d3a8026693b59af4215f`.

## 2026-12-02 — propagación de variación nominal al contexto pronominal

- Auditoría de la conexión `narrative-document-continuity` → `narrative-pronoun-continuity-context`: el productor ya exponía `observedForms` y `surfaceVariationStatus`, pero el consumidor descartaba ambos campos. Así, una recurrencia basada en el mismo `entityId` podía llegar al contexto pronominal sin su advertencia de formas distintas.
- El contexto pronominal ahora conserva `observedForms` y `surfaceVariationStatus` por candidato cuando la mención coincide exactamente con una aparición recurrente. Si no existe coincidencia verificable, expone `not-recurring` y una lista vacía. Nunca convierte variación de forma en alias confirmado ni en resolución del pronombre.
- El consumidor valida que `observedForms` sea una lista no vacía, sin duplicados y con etiquetas compatibles: una forma → `single-form`; varias → `multiple-forms-unverified`.
- Pruebas sintéticas: variación Ana/Eva propagada sin confirmar identidad; rechazo de etiqueta incompatible; candidato sin aparición recurrente marcado `not-recurring`.
- Commits: consumidor `744efbc1896aa1026f9087ae9a2c0050de9ea39c`; pruebas `2ea975de9ddc1ca0c737d343582a89ebb0f3f2a8`. Suite no ejecutada; CI no confirmado.
- Endurecimiento adicional del consumidor: `observedForms` ahora debe coincidir exactamente con el conjunto de fragmentos de las apariciones de continuidad, no solo con la etiqueta `surfaceVariationStatus`. Se añadió prueba para formas inventadas/no respaldadas y se incrementó `NARRATIVE_PRONOUN_CONTINUITY_CONTEXT_VERSION` a `0.2.0` por el cambio del contrato. Commits: motor `0e9598767e6f18d5482153bf5716d0e9b36bb013`; prueba `b61d5a629aa596702c50e6780b007c448cf38540`.

## 2026-12-02 — identidad upstream explícitamente no verificada y base de enlace de eventos

- Auditoría conjunta de continuidad documental, contexto pronominal y enlaces acontecimiento-entidad. Se detectó que la advertencia general sobre IDs upstream no estaba representada como estado estructurado en cada grupo recurrente; asimismo, el enlace evento-entidad indicaba coocurrencia en texto, pero no nombraba esa base en un campo específico.
- `narrative-document-continuity`: cada grupo recurrente expone `identityStatus: upstream-id-unverified`. El estado deja claro que el ID compartido fue recibido del extractor y no demuestra identidad de persona.
- `narrative-pronoun-continuity-context`: propaga y valida el mismo estado por candidato. La continuidad exacta y la recurrencia nunca cambian el estado a identidad verificada. Se incrementa el contrato a `0.3.0`.
- `narrative-event-entity-linking`: cada enlace expone `linkBasis: same-sentence-cooccurrence`; el campo hace explícito que el vínculo solo significa que la mención y el evento comparten oración. No implica agente, paciente, causa, participante ni correferencia. Se incrementa el contrato a `0.2.0`.
- Pruebas sintéticas añadidas/extendidas: estado no verificado en informes de continuidad; propagación al contexto pronominal; rechazo de un informe que falsifica el estado; conservación del estado para candidatos sin coincidencia exacta; base de coocurrencia en enlaces.
- Commits: continuidad `56cb22b9366899ea9f7aa8d651d154436b8c33ed`; contexto pronominal `db1bb301b01376eb7080f7b875e10c765eef5bd0`; enlaces `152734ea5eda4e9c86675769bc425c1ac8687cae`; tests continuidad `4689ffafd94f3cc37e5d1a1617edc50e22ee20d5`, contexto `dd16850bd7054633b48090973e75e038bc5f9199`, enlaces `175da0aecd1d3291c6f409c79e703fb144906366`.
- No se ejecutó la suite en este entorno; CI no confirmado. Las pruebas son sintéticas y no representan datos humanos auténticos ni validación lingüística exhaustiva.
- Versionado de contratos: continuidad documental `0.2.0` (commit `5b593de29feee2d540a6a7a97b7c9dc03b0f057f`); contexto pronominal `0.3.0`; enlace acontecimiento-entidad `0.2.0`, ahora también declarado en cada informe mediante `version` (commit `74376a036984be551326fad91099014f29d6e8b7`); pruebas de versión `fae54ed89261be09395d017d98fb4744f3f281c3` y `205dfb0d29ce8c9b1a2140a8951c9a5cf4b484d0`.


## 2026-12-02 — procedencia explícita en los puentes pronombre–acontecimiento y pronombre–diálogo

- Auditoría del flujo downstream: el contexto pronombre–acontecimiento consumía enlaces evento–entidad sin exigir la versión del contrato ni el campo estructurado `linkBasis`. Un objeto serializado podía omitir la procedencia declarada por el productor y aun así entrar al cruce.
- `narrative-pronoun-event-context.ts`: ahora exige informe evento–entidad versión `0.2.0` y que cada enlace declare `linkBasis: same-sentence-cooccurrence`. Cada elemento de salida conserva `contextBasis: same-sentence-cooccurrence`; el informe declara versión `0.2.0`. Esto impide interpretar la co-localización como participación semántica.
- `narrative-pronoun-dialogue-bridge.ts`: cada coincidencia conserva `matchBasis: pronoun-contained-in-utterance` y `participantSource: upstream-dialogue-annotation`. El informe declara versión `0.2.0`. La coincidencia de ID de participante con candidato sigue sin confirmar correferencia.
- Pruebas sintéticas añadidas: rechazo de enlaces sin base explícita, base inventada o versión obsoleta; comprobación de procedencia y base explícitas en resultados de diálogo, incluidos los no coincidentes.
- Commits: contexto acontecimiento `5a69299436b17902539e2e555ba88978cf24154d`; puente diálogo `e34e663dbd7da49f053a510c634877591587d64b`; pruebas acontecimiento `74b16f5deca5e9ccc21f4211afa927ca0da00cfb`; pruebas diálogo `41089575c4846884957cf30b21880796b0fdf820`.
- Los cuatro archivos se recuperaron de `main` después de los commits y se verificaron sus versiones y campos nuevos. La suite no se ejecutó en esta sesión y no se declara CI aprobada. Los casos son sintéticos y no prueban comprensión lingüística humana ni cobertura real de los 30 idiomas.


## 2026-12-02 — endurecimiento del puente de dependencias entidad–participante

- Se elevó `multilingual-entity-dependency-bridge.ts` a versión 0.2.0.
- El puente ahora valida identidad documental coincidente, IDs canónicos y únicos, procedencia declarada, estado explícito de enlace de entidad, offsets/longitud UTF-16 de evidencia y campos de participante.
- Se rechaza un participante anotado como `expressed` cuando carece de evidencia; los estados `not-expressed` y `unknown` sin evidencia permanecen sin enlace.
- Se añadieron regresiones para IDs duplicados, evidencia de otro documento, ausencia de procedencia explícita y participante expresado sin evidencia. Se conserva la ambigüedad de menciones duplicadas sin asignarlas a relaciones.
- Documentación: `docs/PUENTE_DEPENDENCIAS_ENTIDAD_MULTILINGUE.md`.
- Commits: motor `4e7c6d8bfd4ab6b0abe8a1f586f4637acc981822`; pruebas `265692bafd56694f791df1c329cddf14e66213d3`; documentación `920e08069bde6b18e88b88e806de0aa6056d2f1e`.
- No se ejecutó typecheck/build/tests en este entorno; CI debe confirmar el cambio. Los fixtures son sintéticos, no corpus humano ni validación lingüística.
- Límite: el puente no recibe el snapshot completo y por ello no puede recalcular el fragmento de evidencia contra el texto original; valida coherencia estructural, identidad documental y longitud del span. Resolver con un adaptador de snapshot en la siguiente tarea, sin duplicar el productor de datos.


### Compatibilidad del consumidor downstream — versión 0.2.0

- La revisión de consumidores encontró que `multilingual-event-participant-bridge.ts` exigía aún la versión 0.1.0 del puente de dependencias. Se actualizó la comprobación estricta a 0.2.0 y su fixture de integración al mismo contrato.
- Commits: consumidor `df4fce4b60d8aede70e9db678218702e0c27cbca`; prueba `9a97410ffefa9dd8e1196b8425f3d64abb8cb97f`; documentación `eeab406aacc9bd08d88a6f20b73709e746a289ec`.
- La CI no ha devuelto ejecuciones ni estados para el commit de pruebas consultado; por tanto, no se declara typecheck, build ni suite aprobados. Revisar workflows tras el HEAD actual.


## 2026-12-02 — verificación de evidencia contra snapshot original (contrato 0.3.0)

- Se cerró la limitación pendiente del puente entidad–dependencia: ahora recibe el `DocumentSnapshot` original y valida cada evidencia comparando `snapshot.text.slice(start, end)` con el excerpt exacto, además de comprobar proyecto, documento, revisión y límites del span.
- Se elevó `MULTILINGUAL_ENTITY_DEPENDENCY_BRIDGE_VERSION` de 0.2.0 a 0.3.0 por el nuevo parámetro obligatorio.
- Se actualizó `multilingual-event-participant-bridge.ts` para exigir 0.3.0 y su fixture de integración.
- Se añadieron pruebas para excerpts falsificados de igual longitud, revisión discordante, fin de span fuera del documento y offsets UTF-16 con un carácter suplementario (emoji). Se corrigió también el fixture de relación para construir el excerpt desde el offset real.
- Documentación actualizada en `docs/PUENTE_DEPENDENCIAS_ENTIDAD_MULTILINGUE.md`.
- Commits: motor `1a249f3b6efc4580dcbf1a81c10830700521be22`; fixtures base `dc6e15a216c2b0b78d7a82dc7d95056e324274da`; pruebas UTF-16 `3b38671e26501a67da2efe0b9688f33ace568bd0`; consumidor `7f1dae54120af47a087cf6d0208016e340b072de`; fixture consumidor `87d37524cc016e4ec31801fd1f21b048423370ea`; documentación `6830ff55980377da5e8d8c58c4a9aaee0745b2a6`.
- La consulta de workflows y estados de commit para la prueba no devolvió ejecuciones ni checks. No se afirma que typecheck, build o tests hayan pasado.
- Los fixtures siguen siendo sintéticos. Esta mejora acredita correspondencia literal de spans con el snapshot suministrado, no correferencia, análisis sintáctico automático ni comprensión validada de ningún idioma.
- Pendiente inmediato: auditar invocadores del contrato 0.3.0, ejecutar suite completa y conectar snapshots reales versionados de DATA-30 cuando estén disponibles.


## 2026-12-02 — verificación contra snapshot en puente acontecimiento–participante (contrato 0.2.0)

- Se elevó `multilingual-event-participant-bridge.ts` a 0.2.0 y ahora requiere el `DocumentSnapshot` original.
- Se verifican literalmente contra `snapshot.text.slice(start, end)` la evidencia del acontecimiento, la mención y la mención del enlace de dependencia. Se rechazan excerpts falsificados de igual longitud y snapshots con identidad/revisión discordante.
- Se valida cada DTO de dependencia antes de emparejarlo: IDs canónicos, participante, proposición, relación, función, voz, rol, estado de expresión, marcador `exact-span` y procedencia.
- Se mantiene la regla conservadora: solo se enlaza una coincidencia única de entidad + span exacto. Coocurrencia no se convierte en participación semántica.
- Pruebas sintéticas añadidas para evidencia falsa, falta de snapshot, identidad discordante, procedencia ausente, IDs no canónicos y DTOs mal formados.
- Documentación: `docs/PUENTE_EVENTO_PARTICIPANTE_MULTILINGUE.md`.
- Commits: motor `58b8bcbc2f2e0c6b17438bf52b7d2a962d330fb2`; pruebas base `4062f936ae07e513ddf189cecc3bc8d592e41535`; validación estricta `89590a5f45db989d73416c98e5862014af038020`; pruebas adversariales `4fc50984c48427b8f12ee7a732b5c113fb38b180`; documentación `945ad1b22e4035beaa7f593f411b571c78728e61`.
- No se ejecutó typecheck/build/suite y no hay confirmación CI. Las pruebas son fixtures sintéticos, no evaluación lingüística humana.
- Siguiente tarea: auditar invocadores del contrato 0.2.0, actualizar cualquier fixture/consumidor y conseguir ejecución CI antes de integrar este puente en flujos activos.


## 2026-12-02 — propagación de snapshot verificado a concordancia evento–marco (contrato 0.2.0)

- La auditoría de consumidores detectó que `multilingual-event-frame-concordance.ts` seguía exigiendo el puente evento–participante 0.1.0. Se actualizó para consumir 0.2.0.
- Se elevó el propio contrato de concordancia a 0.2.0 y ahora exige el `DocumentSnapshot` original.
- La evidencia del evento, mención, proposición y participantes del marco se compara literalmente con `snapshot.text.slice(start, end)`; los informes deben compartir proyecto, documento y revisión con el snapshot.
- Se añadieron pruebas sintéticas para excerpts falsificados de igual longitud, evidencia de participante falsificada, ausencia de snapshot y revisión discordante.
- Documentación: `docs/CONCORDANCIA_MARCO_EVENTO_PARTICIPANTE.md`.
- Commits: concordancia `93a9048b1c5f2066c64fc771908f360ed69c5782`; pruebas `e0ca879126d2f12bcca6d14c210c4d4a192d3ed6`; documentación `17edcb972a442453e3fb7f887fc11ab62398a03a`.
- No se ejecutaron typecheck/build/tests; no hay confirmación CI. Los fixtures son sintéticos y no acreditan comprensión lingüística humana.
- Siguiente tarea: seguir la cadena de consumidores, verificar invocadores y ejecutar la suite completa con el entorno CI disponible.


## 2026-12-02 — endurecimiento de concordancia de participantes de marco

- Auditoría de `multilingual-event-frame-concordance.ts`: se detectó que `ambiguousEventIds` omitía asociaciones ambiguas cuando sí existía una coincidencia de span. Ahora el estado ambiguo de origen se conserva siempre.
- Antes del cruce se validan todos los participantes de todos los marcos, no solo los del marco que coincide con un evento. La evidencia se contrasta con el snapshot original incluso cuando el marco queda sin asociación.
- Se rechazan participantes expresados sin evidencia y la reutilización de un `participantId` entre proposiciones.
- Pruebas sintéticas añadidas: propagación de ambigüedad, evidencia falsificada en marco no asociado, span ausente en participante expresado e ID duplicado entre proposiciones.
- Commits: motor `5fc07e90227fe844686c2649e1f0fcb30d56a4f5`; pruebas `55848c0174885ee67e4f5149e810a7842020a07f`; documentación `5568e6818c1e39545145371e307f7d8919a63b06`.
- No se ejecutaron tests/typecheck/build ni hay confirmación CI. Los fixtures son sintéticos y no acreditan validación lingüística de 30 idiomas.
- Próximo paso: auditar contrato y consumidores del informe de concordancia, y conseguir ejecución de suite antes de declararlo integrado.


### Unicidad global de identificadores de participantes

- Se amplió el control de IDs: un `participantId` debe ser único en todo el documento, incluso si la duplicación aparece dentro de una misma proposición. Se añadió regresión para duplicado intra-proposición.
- Commits complementarios: motor `c82aae0a539b4d3a3230727808ed57958c0f4c89` y limpieza `96bee760c24f0936e2b94c47d90e4ba28ae84504`; prueba `86fe614484e6aa37a4d03dc2a2fda65c7f83bcf8`; documentación `67c9c55e9d26a3177e521521c3bdb279df3b795a`.
- Se conserva la advertencia: los tests no se ejecutaron aquí; no se declara CI aprobada.


## 2026-12-02 — revalidación independiente de marcos proposicionales en concordancia

- Se detectó que el consumidor de concordancia confiaba en `counts.expressedParticipants` del informe integrado y no verificaba todos los metadatos internos de cada marco.
- Ahora revalida idioma, propositionId, documento, revisión, procedencia, evidencia literal del predicado, contención del predicado y participantes expresados dentro de la proposición, roles y estados permitidos.
- El contador de participantes expresados se recalcula desde los participantes recibidos y se compara con el contador declarado; se rechazan informes inconsistentes.
- Se añadieron cuatro pruebas sintéticas: contador manipulado, identidad de marco discordante, idioma discordante y evidencia de participante fuera del tramo proposicional.
- Commits: motor `fd545e746d65077f265cdc7afbef8079fae13b7e`; pruebas `a8036624078d0a8a37439d95cfb8ec887500d658`; documentación `0d8967adfb41eadaff02453c6727965d48d14b0a`.
- No se ejecutaron tests, typecheck ni build; no se declara CI aprobada. Los casos añadidos son sintéticos.
- Próxima prioridad: auditar el origen de los informes de marcos y la validación de alcance/operadores; no interpretar coocurrencia léxica como alcance semántico.


### Identidad documental del informe evento–entidad

- Se detectó que el puente evento–participante validaba spans contra el snapshot, pero no comparaba la identidad declarada del informe evento–entidad con el snapshot.
- Ahora exige coincidencia de proyecto, documento y revisión entre ambos informes y el snapshot antes de procesar enlaces.
- Se añadieron regresiones sintéticas para documento y revisión discordantes; se actualizó el fixture para incluir identidad documental.
- Commits: motor `4eaec40397db7ebf8a19386354a208a22ea37d84`; pruebas `2652f6e740bec8d4208f3ee3b844b8c185d22711`; documentación `c74f5eb9ea0b585416cfc89484982e0f4c14d459`.
- Ejecución de pruebas y CI no confirmadas.


## 2026-12-02 — precisión del informe de operadores proposicionales

- Auditoría del auditor de negación/modalidad: cuando hay N pistas negativas y M modales en una misma proposición, el módulo enumeraba N × M combinaciones. Aunque el estado advertía que solo era coocurrencia, el nombre `pairs` podía leerse como emparejamiento entre operadores.
- Se añadió a cada registro `pairingBasis: "cartesian-cooccurrence-not-operator-pairing"` y al contador `cooccurrenceCombinations`. Se conserva `negationModalityPairs` por compatibilidad, documentando que cuenta combinaciones, no relaciones lingüísticas.
- Se mantienen `relationStatus: "co-occurrence-only-not-semantic-scope"` y `semanticScope: "unresolved"`; no se introduce inferencia de alcance.
- Se reforzaron las pruebas sintéticas para exigir la etiqueta explícita en las combinaciones múltiples.
- Documentación nueva: `3/docs/OPERADORES_PROPOSICIONALES_COOCURRENCIA.md`.
- Commits: auditor `7d99b2a865031db0898a35ddc737bf54bc5527eb`; pruebas `977b0332779d5aaf802ceb8cc61f913aa7e81799`; documentación `72f79837c756d0ee942d20c8e295358fd4e7bf3a`.
- No se ejecutaron tests, typecheck ni build. Los fixtures son sintéticos; no se afirma validación humana ni cobertura lingüística efectiva de 30 idiomas.
- Siguiente prioridad: revisar los detectores léxicos de negación/modalidad para colisiones, homógrafos y contexto, manteniendo los resultados como candidatos hasta disponer de análisis lingüístico contextual.


## 2026-12-02 — ambigüedad de categoría en pistas modales

- Se identificó una colisión real del inventario: formas como `may` (inglés) y `puede` (español) figuran en más de una categoría modal y se emitían como candidatos separados sin una marca estructurada de ambigüedad.
- `multilingual-modality-candidates.ts` ahora añade `categoryAmbiguity`: `cross-category-ambiguous` cuando el mismo tramo coincide con varias categorías, o `single-category-lexical-cue` cuando solo coincide con una categoría del inventario. Ninguna etiqueta significa interpretación confirmada.
- `multilingual-proposition-cue-linker.ts` propaga esa marca al enlazar los candidatos con alcances proposicionales explícitos; no la elimina en la integración.
- Pruebas sintéticas nuevas: ambigüedad para `may`, para `puede`, cue de obligación sin colisión y propagación de ambigüedad a través del linker.
- Documentación nueva: `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: detector `7879a27fc35b4af8f43e71214963f46515dbbea2`; pruebas detector `758dfdd38dca0c909da203a55828692ffc629cbc`; documentación `fc40552619d5ccee0adb4c2e70c48b6ceb37fc88`; propagación `c7b7ea06f1eaf3fdeaa73f8b67c7eae892511b6f`; prueba linker `6eb7e46957d7dac44ed2b0fee028467f035567cc`.
- No se ejecutaron tests, typecheck ni build. Fixtures sintéticos; no demuestran validación humana ni comprensión efectiva de 30 idiomas.
- Siguiente prioridad: corregir el inventario y la tokenización de pistas con usos funcionales múltiples, empezando por marcadores de negación ambiguos (p. ej. español `no` como respuesta discursiva y francés `ne` en construcciones elípticas) y formas dependientes de morfología.


## 2026-12-02 — señal conservadora para negación discursiva inicial

- Se observó que el linker geométrico podía enlazar `No, gracias.` como si la pista tuviera el mismo papel que una negación proposicional; la capa de enlace no disponía de una señal contextual.
- `multilingual-negation-candidates.ts` ahora emite `contextSignal`. Marca `sentence-initial-discourse-marker-possible` solo cuando la forma coincide al inicio del segmento y va seguida de puntuación compatible con respuesta/marcador discursivo. El resto queda como `propositional-context-unresolved`; no se afirma que sea proposicional.
- El linker propaga la señal sin elevar el estado de interpretación. El auditor excluye de las combinaciones negación-modalidad las pistas marcadas como posible marcador discursivo y las contabiliza en `discourseMarkedNegationCues`.
- Pruebas sintéticas nuevas: `No, gracias.`, `No vino.`, `No, thanks.`, propagación por linker y exclusión de las combinaciones de operadores.
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: detector `8937eb82d66b717f00df7223f747b4c238872b55`; pruebas `063b00ffdc2859b712d0e04807a78677f8fa60f8`; linker `1cce10eea6afff8604ade25396901eb77c241203`; auditor `b412d4c4f986851a9682a5109dfa35051c0bb307`; pruebas linker `0d9251b9969a421bf2f3bf97d2a8ce874106b21a`; pruebas auditor `540c475f4af5d3a7e19447dfdd59ed0738fae370`; documentación `cfbb8b5482aa946f940fc7cbbb096d9f6aa0ef9a`.
- No se ejecutaron tests, typecheck ni build. Los casos agregados son fixtures sintéticos; no hay validación humana de esta heurística.
- Limitación explícita: la puntuación no determina función discursiva. La heurística puede dar falsos positivos y falsos negativos; debe sustituirse o complementarse con análisis contextual validado.


## 2026-12-02 — morfología negativa unida a la palabra

- La inspección mostró que el detector por defecto exige límites de palabra, por lo que no encontraba de forma fiable morfemas negativos unidos a una base verbal.
- Se incorporó el clítico inglés `n't` al inventario y se permite buscarlo dentro de una forma verbal (ejemplo sintético: `isn't`), conservando offsets UTF-16 exactos.
- Para coreano se habilitó la búsqueda interna de las formas negativas ya presentes en el inventario; esto permite detectar `않` dentro de `않았다`. No se afirma que el detector segmente morfemas ni resuelva la conjugación.
- Se corrigió además la expresión regular de espacios de la señal de puntuación discursiva: ahora utiliza un espacio en blanco real (`\\s`) en vez de una clase que podía interpretarse como barra o letra s.
- Pruebas sintéticas nuevas: clítico inglés unido, control negativo con `tenant`, y morfema coreano dentro de forma flexionada.
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: inventario/detección `a2f3267914830ca502ad274887b2e35d151fcb2f`; corrección de regex `1936aa82c70837eb43f51afe8e87c206d13c6a9b`; pruebas `1a10f32f6723ca61e7179093847692c17a0d0746`; documentación `547397794a67c6fe7b98120d41481ef39ec0fb1b`.
- No se ejecutaron tests, typecheck ni build. Los ejemplos son sintéticos y no constituyen validación humana ni cobertura morfológica completa de los 30 idiomas.
- Siguiente prioridad: revisar negación morfológica por idioma sin aplicar reglas universales; priorizar análisis de clíticos y afijos con evidencia y controles de falsos positivos antes de ampliar inventarios.


## 2026-12-02 — detección acotada de sufijos modales turcos

- La revisión del inventario reveló que las formas `-ebilir`, `-meli` y `-malı` estaban almacenadas con guion morfológico, pero el buscador intentaba encontrar el guion literalmente. En texto real, ese guion no aparece: las formas están unidas a la raíz.
- Se corrigió el buscador para tratar las entradas que comienzan por guion como sufijos de final de palabra, exclusivamente para turco. Se añadieron `-abilir` y `-ebilir` para la pista de posibilidad/capacidad y se mantienen `-meli` y `-malı` para obligación.
- Los candidatos incluyen `cueMorphology`: `suffix-form` o `lexical-form`. La evidencia contiene solo el tramo sufijal con offsets del snapshot.
- Pruebas sintéticas nuevas: `yapabilir`, `gitmeli`, control de no coincidencia dentro de `yapılabilirlik`, y preservación de una pista léxica (`gerekir`). El archivo de pruebas de modalidad pasa a contener 14 pruebas declaradas.
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: motor `e2a73846e942f647eb778f401b102208eede64cd`; pruebas `2fadb87afe3e79291397b94e96919d44529d9b9d`; documentación `25fdd0261c4c0d08cd2b68e42d56c238677ce22a`.
- No se ejecutaron tests, typecheck ni build. Los ejemplos son sintéticos; no hay validación de hablantes ni análisis morfológico productivo completo del turco.
- Siguiente prioridad: revisar reglas de coincidencia dentro de palabra para cada escritura/idioma, separando segmentación ortográfica, afijación y clíticos. No se generalizará la regla turca a otros idiomas.


## 2026-12-02 — límites de palabra para negación en checo y coreano

- Auditoría de falsos positivos: la búsqueda interna general para checo podía detectar `ne` dentro de `konečně`; para coreano podía detectar `안` dentro de `동안`.
- Se restringió checo: `ne` se admite solo como prefijo al inicio de palabra; las otras formas checas requieren límites ordinarios.
- Se restringió coreano: se eliminó la búsqueda interna general y se conserva solo `않` como prefijo acotado para formas flexionadas como `않았다`. Las formas `안`, `못`, `없` y `아니` ya no se buscan arbitrariamente dentro de palabras.
- Pruebas adversariales nuevas: rechazo de `konečně`, detección de `nepřišel`, rechazo de `동안` y detección de `않았다`. El archivo contiene 19 llamadas explícitas a test y un bucle que genera 30 casos por idioma: 49 casos de prueba al ejecutarse (sin afirmar que hayan sido ejecutados).
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: motor `9c993b3da0784b77c39fa657adaba2296dee587c` y `c1278dd13ce75a31823ab72b24b9b25f863489fe`; pruebas `2b805f3408487ace3eb2fbae16a04411dec57f80`; documentación `4f962fa30377a1292ef31947e3782ec53a5216b6`.
- No se ejecutaron tests, typecheck ni build. Los ejemplos son sintéticos; no hay validación de hablantes ni segmentación morfológica completa.


## 2026-12-02 — trazabilidad de coincidencias internas en negación (zh/ja/th)

- Auditoría de falsos positivos potenciales: la búsqueda interna necesaria en chino/japonés/tailandés también captura secuencias que pueden no ser negación, por ejemplo `不` en `不但` y `ない` en `危ない`. En tailandés la escritura sin espacios hace que el límite de palabra no pueda inferirse con esta heurística.
- El detector ahora añade `matchContext`: `word-boundary-or-prefix` o `word-internal-context-required`. No se suprimen indiscriminadamente las coincidencias internas porque también existen negaciones productivas válidas; quedan explícitamente pendientes de contexto léxico.
- El linker propaga la marca sin alterar `interpretationStatus: not-interpreted`. Se agregaron cuatro pruebas al detector y una prueba de propagación al linker, todas con fixtures sintéticos.
- Documentación actualizada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- No se ejecutaron tests, typecheck ni build. No hay CI confirmada para estos cambios. Esto reduce el riesgo de interpretar coincidencias internas como negación, pero no resuelve homógrafos ni valida comprensión de chino, japonés o tailandés.


- Corrección de auditoría posterior: la marca `word-internal-context-required` también se aplica cuando la secuencia está pegada a una palabra por un solo lado (caso típico en chino/japonés), no únicamente cuando hay caracteres a ambos lados. Se conserva `word-boundary-or-prefix` para formas independientes y prefijos checo/coreano expresamente autorizados. Commit correctivo: `c87812c7ed7a948b2b2e1171b82220780c0ba7e2`.


## 2026-12-02 — advertencia contextual para coincidencias internas de modalidad

- Se extendió al detector modal la trazabilidad de límites introducida en negación. Cada `ModalityCandidate` declara `matchContext` (`word-boundary-or-prefix` o `word-internal-context-required`).
- La marca identifica coincidencias adyacentes a letras/marcas/números, particularmente relevantes para chino, japonés y tailandés. No elimina automáticamente coincidencias porque algunas construcciones modales válidas son gráficamente continuas.
- El linker de proposiciones propaga la marca del detector modal. Se agregaron cuatro pruebas del detector (chino `可以`, japonés `可能`, tailandés `ได้` y control inglés `must`) y una prueba de propagación.
- Documentación, estado y bitácora actualizados. Las pruebas son sintéticas; no se ejecutaron tests, build ni typecheck y no se confirma CI.


## 2026-12-02 — prioridad de expresiones modales completas

- Auditoría de colisiones por subcadena: la expresión francesa `peut-être` podía generar simultáneamente una coincidencia de permiso por el fragmento `peut` y una coincidencia de posibilidad por la expresión completa.
- El detector ahora prioriza la forma léxica más larga cuando varias coincidencias comparten el mismo offset inicial; las coincidencias independientes como `peut` conservan su ambigüedad entre categorías.
- Se agregaron dos pruebas sintéticas: expresión completa y forma independiente ambigua.
- Documentación, estado y bitácora actualizados. No se ejecutaron tests, build ni typecheck; CI pendiente de verificación.


## 2026-12-02 — colisiones en expresiones modales compuestas de otros idiomas

- Se añadieron pruebas adversariales para dos inventarios con expresiones compuestas que contienen una pista más corta al inicio: tailandés `ได้รับอนุญาต` frente a `ได้`, y vietnamita `được phép` frente a `được`.
- Ambas deben conservar la expresión completa de permiso y no emitir por separado el fragmento inicial como otro candidato.
- Se añadió un control chino: `可以` conserva las dos categorías en el mismo tramo porque se trata de una colisión real del inventario, no de una subcadena de una expresión más larga.
- Las pruebas son fixtures sintéticos; no se ejecutaron localmente. Estado de CI pendiente de consulta.


## 2026-12-02 — supresión de subcandidatos anidados

- La auditoría del caso tailandés mostró que `ได้รับอนุญาต` contiene dos formas del inventario: `ได้` al inicio y `อนุญาต` más adelante. La regla previa solo suprimía subcandidatos con el mismo offset inicial y dejaba escapar `อนุญาต`.
- Se generalizó la prioridad de expresión completa: un candidato se suprime si su tramo está completamente contenido en el tramo de una expresión léxica más larga. Se mantienen las colisiones de categorías sobre el mismo tramo y las pistas distintas y adyacentes.
- Se añadieron dos pruebas sintéticas: supresión de ambas subcadenas tailandesas y conservación de `may` + `must` como pistas adyacentes independientes.
- Motor y pruebas publicados; documentación, estado y bitácora actualizados. No se ejecutaron tests/build/typecheck. CI pendiente de consulta.


## 2026-12-02 — auditoría de subexpresiones danesas y tailandesas

- Se compararon las formas de los 30 inventarios para localizar candidatos literales contenidos en expresiones más largas. La búsqueda sirve para generar casos de regresión, no para afirmar equivalencia semántica.
- Se añadieron pruebas para danés `må gerne` (permiso) frente a `må` y tailandés `เป็นไปได้` (posibilidad) frente a `ได้`; en ambos casos prevalece la expresión completa.
- Se añadió un control danés `måske` para asegurar que el prefijo `må` no se detecta como candidato independiente dentro de una palabra con límites ortográficos convencionales.
- Los tests son sintéticos y no se ejecutaron localmente. CI, build y typecheck no están confirmados.


## 2026-12-02 — riesgo de homografía no modal en inglés

- Se añadió `lexicalContextRisk` al detector modal: `known-nonmodal-homograph-possible` para las pistas inglesas `can`, `may` y `must`, y `no-specific-homograph-flag` para las demás pistas sin regla explícita.
- La marca no decide si la aparición es auxiliar modal, sustantivo u otro uso; todos los resultados siguen siendo `lexical-candidate`.
- El linker de alcances proposicionales propaga la marca sin elevar `interpretationStatus`.
- Se añadieron regresiones sintéticas para las tres formas, un control español y propagación del caso `can` en el linker.
- No se ejecutaron tests localmente; CI/build/typecheck no confirmados. La regla cubre solo tres homógrafos ingleses conocidos y no debe extrapolarse a los otros 29 idiomas.


## 2026-12-02 — corrección de integración de riesgo léxico

- La revisión de los cambios anteriores encontró dos defectos: faltaba declarar el inventario `NON_MODAL_HOMOGRAPH_RISK` usado por el detector, y el linker declaraba `lexicalContextRisk` pero no lo incluía al construir cada enlace.
- Se declaró explícitamente el mapa inglés para `can`, `may` y `must`, y se añadió el campo al objeto de enlace emitido.
- Se recuperaron y revisaron las pruebas existentes: hay regresiones para los tres homógrafos en el detector y una prueba de propagación del caso `can` en el linker. La prueba del linker habría detectado el campo omitido al ejecutarse.
- Archivos corregidos y documentación actualizada; las pruebas no se ejecutaron localmente y no hay confirmación de CI/build/typecheck.


## Conservación de morfología modal en el enlace proposicional

La auditoría de consumidores encontró que `ModalityCandidate` ya distinguía `suffix-form` y `lexical-form`, pero `PropositionCueLink` no exponía esa propiedad. El linker ahora conserva `cueMorphology` en cada enlace; para candidatos de negación se usa `not-applicable`. Se añadieron regresiones sintéticas para el sufijo turco `-meli` y la forma léxica `gerekir`. La propagación solo conserva la clasificación superficial del detector: no valida segmentación ni interpreta modalidad.

- No se ejecutaron tests, typecheck ni build en este entorno; no hay CI confirmada.

- Commits publicados en esta tanda: linker `70e4a6851e382ce7e58e9cb12fa616df92ae0b80`; regresiones `5e0ce0905facbe75f13ceffa9c6f976264cf4089`; documentación `d2a0b2847da90ece9d73ffec0cbc54d394ed4ec8`; estado `392f89fdc0575f0b98c6861f1c5f9243aa615c49` y cierre de bitácora `286887607f39808643a40334116f97948a2162f8`.


## Procedencia completa de la concordancia

La auditoría encontró que `EventFrameParticipantConcordance.annotationOrigins` copiaba únicamente las procedencias del puente evento-participante y omitía `frame.annotationOrigin`. Eso podía hacer que una concordancia pareciera íntegramente humana aunque el marco fuera sintético. Ahora cada resultado reúne las procedencias del puente y del marco; los contadores sintético/humano se calculan sobre ambas fuentes. Se añadieron tres regresiones sintéticas para ambas direcciones de mezcla y para el caso íntegramente humano. Esta corrección mejora la trazabilidad de procedencia, no valida el contenido lingüístico de las anotaciones.

- No se ejecutaron tests, typecheck ni build; CI no confirmada.


## Procedencia de la mención evento–entidad

Se detectó que el enlace narrativo evento–entidad no transportaba la procedencia de la anotación de mención, y el puente evento–participante solo conservaba la procedencia de dependencias. Ahora `NarrativeEventEntityMention` exige `annotationOrigin` (`human-authored` o `synthetic-test`), el enlace lo conserva y el puente combina esa fuente con las procedencias de dependencia. Se versionaron los contratos afectados: enlace narrativo 0.3.0, puente evento–participante 0.3.0 y concordancia evento–marco 0.3.0. Se añadieron regresiones para propagación, rechazo de procedencia ausente y mezcla humano/sintético. Esto documenta la procedencia declarada; no verifica de forma independiente quién creó las anotaciones.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Propagación de procedencia al grafo de contexto narrativo

La auditoría de consumidores detectó que `narrative-event-context-graph.ts` seguía exigiendo `NarrativeEventEntityLinkReport` 0.2.0 tras la actualización del productor a 0.3.0, y descartaba `annotationOrigin` al construir participantes. Se actualizó el consumidor a 0.3.0; ahora valida y conserva el origen en cada participante y expone contadores separados de coapariciones sintéticas y humanas. Se añadieron regresiones para mezcla de procedencias y rechazo de informes antiguos o enlaces sin origen. El contador refleja la procedencia declarada, no una verificación independiente de autoría.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Procedencia conservada en la integración de consecuencias

La auditoría del siguiente consumidor encontró que `narrative-event-consequence-bridge.ts` aceptaba cualquier versión del grafo de contexto y omitía por completo `participants` al producir sus nodos de consecuencia. Eso cortaba la trazabilidad de entidades justo al integrar causalidad e impactos. El contrato del puente pasa a 0.2.0, exige `NarrativeEventContextGraphReport` 0.2.0, registra `eventGraphVersion` y conserva la lista de participantes, incluidos sus `annotationOrigin`. Se añadieron regresiones para rechazo del grafo antiguo y conservación de procedencia sintética. La procedencia sigue siendo declarativa, no una auditoría independiente de autoría.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Integridad documental del impacto en el puente de estado de personaje

La revisión del consumidor `narrative-event-character-state-bridge.ts` encontró que un impacto podía declarar un `sourceEventId` válido y, aun así, aportar evidencia de otro documento o revisión del mismo proyecto. El puente lo asociaba al evento únicamente por ID, creando una unión documental no sustentada. Ahora exige que la evidencia del impacto pertenezca al mismo `documentId` y `revision` del evento de origen; offsets distintos siguen permitidos porque el impacto puede citar otro tramo del mismo documento. El contrato del puente pasa a 0.2.0 y se añadieron pruebas negativas para documento y revisión discordantes. Sin snapshot textual en esta interfaz, el puente no puede verificar aquí que el excerpt coincida con el texto fuente; esa validación debe permanecer en la auditoría upstream.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Identidad de las entradas en comparaciones epistemológicas

La auditoría de `narrative-event-epistemic-bridge.ts` encontró que un checkpoint de trayectoria se vinculaba a eventos mediante `leftEvidence` y `rightEvidence`, pero copiaba `leftEntryId` y `rightEntryId` sin comprobar que esos IDs identificaran las entradas de evolución que contenían exactamente esas evidencias. También faltaba comprobar que ambas entradas pertenecieran al `knowledgeId` y `timelineId` del hallazgo. Ahora cada checkpoint debe resolver dos entradas existentes, cotejar sus evidencias completas y confirmar conocimiento y línea temporal antes de crear la comparación. El contrato del puente pasa a 0.2.0. Se añadieron regresiones para IDs inexistentes, evidencia intercambiada e identidad de conocimiento/línea temporal discordante. Los checkpoints cuyos spans no enlazan a eventos siguen sin convertirse en comparaciones, pero ya no pueden atribuirse a entradas arbitrarias.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Validación estructural de las pistas de evolución epistemológica

La revisión de `narrative-epistemic-trajectories.ts` detectó que consumía informes sin comprobar sus versiones y aceptaba entradas cuyas identidades podían contradecir la pista contenedora (dominio, grupo, conocimiento o línea temporal). Tampoco impedía `entryId` repetidos entre pistas ni verificaba que el personaje acotado perteneciera al grupo de continuidad. El auditor ahora exige los contratos 0.1.0 de evolución y continuidad, valida IDs únicos, coherencia pista–entrada, pertenencia del personaje al grupo, formato de evidencia y órdenes no negativos antes de comparar. La salida se versiona como 0.2.0. Se añadieron pruebas para identidad de pista contradictoria, IDs repetidos y versiones no admitidas. La validación estructural no sustituye el cotejo con snapshots, que corresponde al productor de evolución.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Integridad de identidad en el productor de evolución

La auditoría de `narrative-character-knowledge-evolution.ts` encontró que aceptaba registros de personaje cuyo `scopedCharacterId` no correspondía a `documentId`, `revision` y `sourceCharacterId`. También podía aceptar el mismo personaje como miembro de varios grupos de continuidad, haciendo posible duplicar o atribuir una trayectoria a grupos incompatibles. El productor ahora exige versiones 0.1.0 de contexto y continuidad, verifica la identidad documental compuesta de cada personaje, valida estados y miembros de grupos, exige que cada miembro exista en el contexto y pertenezca a un solo grupo, y comprueba que cada binding apunte a esa única membresía. Se añadieron pruebas sintéticas para metadatos discordantes, membresía duplicada, miembros inexistentes y versión incompatible.

- Tests/build/typecheck no ejecutados en esta tanda; CI pendiente de confirmación.


## Desambiguación de IDs entre conocimiento y memoria

La revisión detectó que el productor de evolución hacía únicos los `eventId` por dominio (`knowledge` y `memory`) en lugar de hacerlo globalmente. Eso permitía que una anotación de conocimiento y otra de memoria compartieran el mismo identificador, aunque los recuerdos admiten `sourceEventId` para referirse a un acontecimiento original. Ahora `eventId` debe ser único en ambos dominios y se rechaza una referencia de memoria cuyo `sourceEventId` sea su propio `eventId`. No se exige que todo `sourceEventId` encuentre una entrada en estos dos lotes: puede identificar un acontecimiento narrativo externo a los eventos de conocimiento/memoria suministrados. Se añadieron dos pruebas sintéticas de colisión y autorreferencia.

- Tests, typecheck y build no ejecutados; CI no confirmada.


## Orden temporal de referencias a acontecimientos de origen de recuerdos

El productor de evolución ahora coteja referencias `sourceEventId` que resuelven dentro del mismo lote: cuando el evento de origen y el recuerdo comparten `timelineId`, el `chronologyOrder` del origen debe ser estrictamente anterior al del recuerdo. Las referencias externas o pertenecientes a otra línea temporal se conservan sin inferir su orden. Se añadieron pruebas para inversión temporal, referencia previa válida y referencia externa no resuelta. Esta regla no confunde el orden editorial entre documentos con la cronología narrativa: solo compara `chronologyOrder` dentro de una misma línea temporal.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Referencias cronológicas y registros ambiguos

Se corrigió el cotejo temporal de `sourceEventId`: la regla de precedencia estricta solo se aplica si tanto el acontecimiento de origen como el recuerdo están marcados `supported` y comparten `timelineId`. Si cualquiera de los dos está `ambiguous`, se conserva la referencia y su estado, sin rechazar el conjunto por una cronología no confirmada. Se añadieron dos pruebas sintéticas para ambos sentidos de ambigüedad. Las reglas anteriores para referencias resueltas y respaldadas se mantienen.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Aislamiento de recuerdos en conflictos de identidad

Se corrigió la clave de consolidación de `narrative-character-knowledge-evolution.ts`: cuando un grupo tiene estado `identity-conflict`, los recuerdos (`domain: memory`) se particionan por `scopedCharacterId`, incluso si coinciden `memoryId` y `timelineId`. Así no se fusionan recuerdos de personajes cuya identidad está expresamente en conflicto. Los grupos `reviewed-continuity` conservan la consolidación interdocumental. Se añadieron dos pruebas sintéticas: aislamiento de dos personajes en conflicto y conservación de continuidad revisada. El ajuste no afirma que los recuerdos sean distintos en significado; solo evita atribuirlos a una misma pista sin identidad resuelta.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Referencias de recuerdos a acontecimientos de otros personajes

Se añadió una regresión que enlaza mediante `sourceEventId` un recuerdo atribuido a Bea con un acontecimiento atribuido a Ana. El productor conserva `sourceCharacterId` del recuerdo como Bea y el `sourceEventId` como referencia explícita, pero mantiene separadas las pistas de conocimiento y memoria y sus grupos de continuidad. La referencia identifica el acontecimiento mencionado como origen; no prueba que ambos personajes compartieran la experiencia, que fueran testigos, ni que sus identidades sean la misma. La prueba usa datos sintéticos y no añade inferencias de co-presencia o perspectiva.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Procedencia declarada de recuerdos comunicados y documentales

Se añadió `sourceId` opcional a los eventos de memoria para conservar la referencia explícita a quien comunica un recuerdo (`told-by-other`) o al documento de origen (`document`). El campo se valida como identificador no vacío, se propaga desde `CharacterMemoryEventInput` a las entradas de evolución y se conserva en los elementos de revisión del auditor. `sourceId` es distinto de `sourceEventId`: el primero identifica la fuente comunicadora/documental declarada; el segundo identifica el acontecimiento al que el recuerdo se refiere. No se exige `sourceId` cuando la fuente no está identificada y su presencia no autentica existencia, consulta ni fiabilidad. Se añadieron pruebas sintéticas de propagación para una persona y un documento, además de una revisión de memoria.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Cadena de procedencia: fuente inmediata y fuente original

Se incorpora `sourceChain` opcional a eventos de conocimiento y memoria. La lista se ordena desde la fuente inmediata (`sourceId`, primer elemento) hasta la fuente original conocida. Para declarar una transmisión indirecta se requieren al menos dos identificadores; se rechazan IDs vacíos, repetidos/cíclicos y discrepancias entre `sourceId` y el primer eslabón. La cadena se conserva en las observaciones de revisión y en las entradas de evolución narrativa. La comprobación temporal existente de adquisición solo puede cotejar el vínculo inmediato cuando hay una adquisición anotada para esa fuente, identidad de conocimiento y línea temporal compatibles; no valida automáticamente los eslabones posteriores. Todas las cadenas siguen siendo atribuciones declaradas, no prueba de que cada intermediario transmitiera fielmente el dato ni de que la fuente original sea fiable.
- Pruebas sintéticas añadidas; no ejecutadas localmente. Build, typecheck y CI no confirmados.


## Distinción explícita entre transmisión, corroboración y contradicción de fuentes

Se añade `sourceRelation` (`transmitted`, `corroborated`, `contradicted`, `unknown`) a eventos de conocimiento y memoria y se propaga a las observaciones de revisión y a la evolución narrativa. `sourceId` sigue identificando la fuente; la relación indica el papel que la anotación le atribuye respecto al mismo `knowledgeId` o `memoryId`. Una relación explícita exige `sourceId`; una `sourceChain` declarada solo es compatible con `transmitted`. `epistemicKind` y `originKind` permanecen independientes: rumor/fact/deception y experiencia/relato/documento no describen el papel de la fuente. Corroborar no demuestra independencia ni verdad; contradecir no demuestra falsedad ni implica que el personaje haya rechazado la afirmación. Son etiquetas de anotación, no juicios automáticos. Se añadieron regresiones sintéticas de validación, distinción y propagación. No se ejecutaron tests, build ni typecheck; CI no confirmada.


## 2026-12-02 — recuperación inicial de tipado estricto tras CI global #46845704754

La revisión del log remoto identificó que el build de Carpeta 3 no falló por un único módulo: el job reportó errores TypeScript distribuidos en auditorías de conocimiento/memoria, exportaciones públicas, análisis de cláusulas, puentes multilingües, fusión de contexto pronominal, evolución de conocimiento y trazas interdocumentales. La suite de Carpeta 3 y la interpretación del lote DATA-78 fueron omitidas por el fallo del build; no se atribuye PASS a ninguna de ellas.

Correcciones acotadas aplicadas en esta tanda:
- `character-knowledge-audit.ts`: se omite `sourceRelation` cuando su valor es `undefined`, compatible con `exactOptionalPropertyTypes`.
- `character-memory-audit.ts`: reutiliza el tipo `SourceRelation` del módulo de conocimiento, evitando exportar dos símbolos homónimos desde `index.ts`; también omite la propiedad opcional cuando no está definida.
- `multilingual-event-participant-bridge.ts`: importa `DocumentSnapshot` desde `contracts.ts`, su módulo propietario.
- `multilingual-document-interpretation-ledger.ts`: alinea las versiones admitidas del puente de participantes y de concordancia con sus versiones actuales `0.3.0`.
- `multilingual-clause-graph-audit.ts`: protege los accesos indexados de la pila y del recorrido inverso ante `noUncheckedIndexedAccess`.

Commits de corrección:
- `8a46624696f957d0a536a682edbcd34cf562622c`
- `cbcbe24076c32b77b133f521569744d08e9a7229`
- `8c64137522c0270d52b5573d8d5a039769e2f023`
- `9841b9a9b20cee7a1c8822d6da572ab6bdc0cc9e`
- `72690294db684f579868c979a45e046967920ade`

Estado de validación de esta tanda: los cambios están publicados en `main`, pero todavía no se dispone de una nueva ejecución de build/typecheck/suite posterior a estos commits. No declarar corregida la compilación. El log de CI anterior conserva errores pendientes en `multilingual-clause-relation-audit.ts`, `multilingual-dependency-relation-audit.ts`, `multilingual-modality-candidates.ts`, `multilingual-negation-candidates.ts`, `multilingual-event-participant-bridge.ts`, `narrative-pronoun-context-fusion.ts` y varios módulos de evolución/continuidad. La siguiente tanda debe continuar desde los errores TS concretos del log, corregir por grupos pequeños y volver a validar antes de afirmar éxito.

Alcance preservado: solo Carpeta 3 / COMPRENSIÓN-30. No se modificaron RUNTIME-30 ni DATA-30. Los fixtures sintéticos no son validación humana de los 30 idiomas.


## 2026-12-02 — segunda tanda de correcciones y validación CI en curso

Se continuó la recuperación del build de COMPRENSIÓN-30 a partir del log histórico del job 143337308391. Correcciones adicionales publicadas en `main`:
- Tipado explícito del contador de relaciones entre cláusulas y del lookup de participantes de dependencias.
- Corrección del tipo intermedio de candidatos modales y del indexado estricto de los límites de contexto en modalidad/negación.
- Alineación de versiones consumidas: enlaces evento-entidad `0.3.0`, puente epistemológico `0.2.0`, puente de estado de personaje `0.2.0`.
- Eliminación de validaciones contra campos de snapshot inexistentes en el informe evento-entidad; la identidad se comprueba con el snapshot y la evidencia de cada enlace.
- Correcciones de indexado estricto en los recorridos de grafos de cláusulas y cadenas de referencia.
- Tipado de callbacks de participantes predicativos, pistas/lecturas proposicionales y candidatos pronominales.
- Manejo explícito de opcionales y de índices de secuencias en evolución de conocimiento; buckets de facetas tipados en síntesis y comparación de trayectorias.
- Contexto de obra: títulos opcionales omitidos cuando no existen; tipos de fuente y selección de documento protegidos.

Commits de esta tanda (referencias publicadas):
`7c9d895bec7c1e425438ad3e52248e2ab7545531`,
`427b2f6cbad2713ec6a90a584632de7fc36f3f3e`,
`853128512d2ea7e1487e255c55f3e787766b7012`,
`cbf5470044ca860c5b9b8bf524e46b873f13b412`,
`5576400e2c27de8f546dbc628c1e97292459a251`,
`2c32811d3cba095b061572c7369729ad5d01e172`,
`7005a2c5eb3bbab6309eea1d66a156f80048ec25`,
`4304e3ab471f5b5fb0090fa87767b9026f0f095b`,
`8055cbe01e8531c9775effd742d6fb73282f078a`,
`a933604b681f6eceb9e86fcd68ba7068857165c3`,
`bb3a03587f45ede33b11b4b5fa7d93b3548f6af7`,
`4c182e8205ff23f9e494c676ea183d433efa30d2`,
`0321772df9bc681ddf89ca79b0fa68582c2bba3d`,
`0346725ec3972c39df93e36024381362a4758f45`,
`eccf51babf96d4c76c057a7e60a801c3b840c365`,
`0106be2b44c74a31a7d09bcaf35e5f9034651551`,
`7a968947bbc4e5c99e435def5b3b16f8e386cf33`.

Validación: push a `main` inició automáticamente el workflow **Area 3 Literary Analysis Quality**, ejecución `46847046642`, job `143341879408` (**Area 3 TypeScript build and tests**). En la última consulta el job estaba `queued`; por tanto, no se declara PASS ni se afirma que el build esté reparado. Consultar el resultado y corregir los errores nuevos que arroje esta ejecución.

Alcance preservado: solo carpeta `3/`, COMPRENSIÓN-30. Las correcciones de tipado y contratos no convierten candidatos léxicos ni anotaciones sintéticas en comprensión semántica validada. La siguiente fase depende del resultado de CI y de añadir evaluación humana/corpus real por idioma.


## 2026-12-02 — corrección puntual de compatibilidad del puente epistemológico

- La revisión del log CI `46847046642` confirmó un error TS2367 en `narrative-event-epistemic-bridge.ts`: el guard admitía `trajectories.version` como `0.1.0` o `0.2.0`, pero el contrato importado declara literalmente `0.2.0`. TypeScript detectaba una comparación imposible.
- Se ajustó la validación para aceptar exactamente `0.2.0`, conservando la comprobación estricta de versión.
- Commit de código: `c20fdca311ee7e29f25f588e726ed5ad4f8aab02`; actualización del estado: `9a9854b05a463108b448ce15737891aa6b85f37d`.
- Esta corrección elimina únicamente ese error concreto del log anterior. El resto de errores TypeScript permanece pendiente; no se declara build, suite ni integración aprobados. Debe consultarse la nueva CI y continuar por grupos de errores.
- Alcance: carpeta 3 / COMPRENSIÓN-30. No se modifican RUNTIME-30 ni DATA-30. No se altera la distinción entre anotaciones sintéticas y validación humana.


## 2026-12-02 — recuperación de pruebas tras type-check aprobado

La CI `46851521958` ejecutó el paquete de Carpeta 3 con type-check aprobado, pero la suite terminó con 2.196/2.210 pruebas correctas y 14 fallidas. El fallo de tipado anterior quedó superado; no se declaró build/test global aprobado.

Correcciones publicadas en `main` para los fallos identificados:
- El informe de señales narrativas ahora conserva `projectId`, `documentId` y `revision` del snapshot; el informe de enlaces evento-entidad propaga esa identidad.
- El puente multilingüe de participantes exige que la identidad del informe evento-entidad coincida exactamente con el snapshot, además de validar los spans de evidencia.
- La concordancia de marcos mantiene un conjunto explícito de IDs de participantes expresados emparejados, separado de los índices de enlaces de eventos.
- El fixture del puente epistemológico se actualiza a la versión vigente `0.2.0` del contrato de trayectorias; no se relaja la validación de versiones del módulo.

Commits: `4ca63b5c4bde3bd2faa144ee2a2b4f27b54c136a`, `b6754e7029eca4ad236a9533aabc7d741e5e41cc`, `b74c8cffc811a4f9e711cc5ab8616df5aefdefd0`, `6f0183eb642808050d58b7d99ecf48fdf5f028fd`, `1e11642db71af410833eacab7527ad9e640815d3`.

Validación posterior: workflows de Área 3 disparados por estos commits aún en cola/en ejecución al documentar esta tanda. Debe consultarse la CI del HEAD más reciente. No atribuir PASS a las pruebas corregidas hasta obtener logs completos. Los fixtures sintéticos siguen sin equivaler a validación lingüística humana de 30 idiomas.


## 2026-12-02 — CI de COMPRENSIÓN-30 recuperada

- **Workflow Área 3:** [46851874572](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851874572), commit probado `1d19dff9d5ac506ccfa55ab5ee036d7cbf8a00dc`.
- **Type-check:** success.
- **Build + suite:** success; **2.210/2.210 pruebas aprobadas, 0 fallidas**.
- La corrección conserva compatibilidad del puente epistemológico con trayectorias `0.1.0` heredadas y `0.2.0` actuales; los fixtures nuevos usan el contrato actual.
- Quedaron corregidos los fallos de identidad de snapshot entre informes, trazabilidad de participantes expresados y versión de fixtures epistemológicos.
- La CI confirma salud técnica del paquete de Carpeta 3 en ese SHA. No equivale a validación humana de comprensión semántica para 30 idiomas ni certifica calidad dialectal; los datos de prueba siguen requiriendo evaluación lingüística independiente.
- El commit de documentación de esta entrada no altera código. La siguiente prioridad es avanzar desde validación sintética/estructural a evaluación real por idioma y registrar cobertura, abstenciones y errores semánticos por separado.


## 2026-12-02 — CI PASS de Carpeta 3

Ejecución **Area 3 Literary Analysis Quality** #46851874572, commit probado `1d19dff9d5ac506ccfa55ab5ee036d7cbf8a00dc`: TypeScript PASS, build PASS, **2.210 pruebas PASS / 0 FAIL**. URL: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851874572

Correcciones finales de la ronda: unmatched frame participant IDs ahora excluye participantes ya emparejados; el puente evento-entidad/dependencias valida metadatos de snapshot opcionales cuando están presentes; el puente epistemológico admite reportes de trayectoria 0.1.0 y 0.2.0 y conserva la validación de IDs/evidencias de checkpoints. Las pruebas cubren además fixtures de 30 códigos lingüísticos, pero siguen siendo sintéticas donde así se declara.

No interpretar el PASS como validación lingüística real. Queda pendiente la evaluación humana/corpus real por idioma, con métricas de calidad y separación estricta entre datos sintéticos y humanos.


## 2026-12-02 — endurecimiento del criterio global de evaluación de 30 idiomas

- Auditoría del evaluador `multilingual-interpretation-evaluation.ts`: el estado global `complete` admitía que 29 idiomas estuvieran `not-evaluated`, siempre que al menos uno tuviera gold adjudicado. Eso podía presentar una evaluación parcial como completa.
- Corregido: `complete` ahora exige que los 30 idiomas objetivo tengan estado `measured` (cobertura de unidades revisadas/adjudicadas); si falta cualquiera, el estado es `partial`. Si ninguno tiene gold revisado, sigue `not-evaluated`.
- Añadidas regresiones: un único idioma evaluado no completa el total; un conjunto exhaustivamente revisado de los 30 idiomas sí puede alcanzar `complete` (incluidos negativos adjudicados sin positivos). La prueba usa fixtures sintéticos y no se presenta como corpus real.
- Commits: lógica `d489d163896da861c7e313baed263aafecfd0ac6`; regresiones `8a753368247095128d16b003f18486fca60f2112`, `d19de9b9ab5d4249262cc8b96f847d53421a845c`.
- CI posterior: workflows de Área 3 disparados por los commits de cambio aún en cola al documentar; no se declara PASS hasta inspeccionar ejecución del HEAD más reciente.
- Próximo paso: usar corpus original con derechos/privacidad verificados y adjudicación humana independiente por idioma/variante/fenómeno; no rellenar la cobertura con traducciones de semillas compartidas ni fixtures.


## 2026-12-02 — cobertura positiva sintética de formas verbales en 30 códigos

Se añadió un fixture positivo por cada idioma en `tests/multilingual-verbal-form-candidates.test.mjs`; cada uno comprueba detección de una forma superficial concreta y exactitud de offsets UTF-16. La prueba no afirma que se haya identificado el predicado ni que se cubra toda la morfología del idioma.

CI **Area 3 Literary Analysis Quality** #46852345379, SHA `6c033bb6a830e4585cd09e2b22c33035aa9bb58b`: TypeScript PASS, build PASS, **2.211/2.211 tests PASS, 0 FAIL**. https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46852345379

Mantener los 30 idiomas como cobertura de smoke test, no como idiomas validados. La evaluación real sigue pendiente de corpus autorizado, gold doblemente revisado y métricas por idioma/fenómeno.


## 2026-12-02 — deduplicación de entradas en inventarios verbales

- Auditoría del nuevo escáner superficial de formas verbales encontró entradas repetidas dentro de inventarios (por ejemplo, `haben` en alemán y `sunt` en rumano). La iteración original podía emitir dos candidatos idénticos para una única aparición del texto y sesgar los conteos.
- El escáner ahora recorre las formas únicas dentro de cada clase verbal; las coincidencias homógrafas entre clases distintas se conservan para no borrar ambigüedad potencial.
- Añadida regresión para ambos idiomas y unicidad de `candidateId`.
- Commits: implementación `734db3bebfe456970253e55ed9ebdc1dfce7af34`; prueba `dfa7c36622a64e876cebcf987684810dc1e2b331`.
- CI de la implementación y regresión aún en cola al registrar esta nota. No se declara validada hasta que finalice el workflow del HEAD correspondiente.
- Alcance: corrige duplicados del inventario; no agrega análisis morfológico, desambiguación contextual ni comprensión semántica. Los ejemplos siguen siendo sintéticos.


### Resultado CI adicional — inventario verbal de 30 códigos

- Workflow Área 3 `46852509886`: **SUCCESS**, commit `d37a1023e2daf58e746391a885380c2257c2ca02`.
- Type-check y build aprobados; logs confirman **2.212/2.212 pruebas, 0 fallos**. Esta ejecución valida ese HEAD, que incluye la matriz de formas superficiales; no incluye todavía la corrección posterior de duplicados `734db3b`/`dfa7c36`, cuya CI sigue pendiente.


## 2026-12-02 — corrección de fixture turco en conectores causales

- La CI del escáner de conectores causales falló en el caso turco porque el texto de prueba empezaba con mayúscula `Çünkü`, mientras la aserción comparaba literalmente con `çünkü`. El patrón del motor ya busca sin distinguir mayúsculas/minúsculas; el defecto estaba en la aserción, que confundía coincidencia válida con conservación de caja.
- Se cambió la prueba de los 30 idiomas para comparar las formas tras normalización a minúsculas, manteniendo intacta la evidencia original del documento.
- Commit correctivo: `4129583fea9a4f4817897dfeac9bbd3ce8964335`. CI pendiente.
- No se presenta esta prueba como comprensión causal: el módulo solo detecta candidatos léxicos y no determina límites de cláusula ni relación causal real.
- Las CI previas de deduplicación verbal también fallaron por el mismo test causal turco incluido en el HEAD; sus pruebas específicas aún deben confirmarse en un HEAD posterior a esta corrección.


## 2026-12-02 — robustez del inventario de conectores

- Se eliminan formas duplicadas dentro de cada clase funcional antes de compilar el patrón de búsqueda, evitando evidencia duplicada para la misma entrada repetida. Se mantienen las coincidencias entre clases distintas porque pueden reflejar ambigüedad funcional genuina.
- Se añadió una prueba de unicidad de `candidateId` para los 30 códigos y una comprobación de conservación de una lectura complementante inglesa.
- Commits: implementación `5b88b277dd8309e84f48c07abd4b7096b4fd398e`; regresión `a89f45393f618077d74e1baf7643cff7b9d1dea6`.
- CI de estos cambios pendiente.
- La detección sigue siendo léxica: no interpreta cláusulas ni demuestra causalidad, aunque el lexema detectado sea causal en un contexto de ejemplo.


## 2026-12-02 — anclaje bilateral de evidencia en relaciones entre cláusulas

- Se endureció `auditMultilingualClauseRelations`: además de validar snapshot, revisión, proposiciones y conector opcional, ahora exige que el tramo de evidencia de la relación abarque los dos anclajes predicativos de los extremos relacionados.
- Esto evita aceptar como evidencia de una relación entre dos proposiciones un fragmento local que solo documenta uno de los predicados. La regla valida cobertura textual, no la verdad de la etiqueta gramatical ni su interpretación semántica.
- Se agregó una regresión negativa para una evidencia que cubre el primer predicado pero omite el segundo.
- Commits: implementación `3c4abb402ade0b8217435b79d86f3b11712b8a50`; prueba `5fc75e95ad0e97d2740af14be1621f774c137b45`.
- CI pendiente para estos commits.


## 2026-12-02 — cobertura de proposiciones completas en evidencia relacional

- Se reforzó `auditMultilingualClauseRelations`: la evidencia de una relación debe abarcar los tramos completos de evidencia de ambas proposiciones anotadas, no solamente los dos predicados. Así se evita certificar una relación usando un fragmento que omite parte de una de las cláusulas.
- La prueba negativa ahora cubre ambos predicados, pero omite el comienzo de la primera proposición; el auditor debe rechazar ese caso.
- Commits: implementación `c34cf31494f0cd3e7bfa9af6ae4c917812d5d831`; prueba `5cf3c2232ec079ce5e587b8e98b68bd7b7b4ed8c`.
- CI pendiente. La validación sigue siendo estructural: no confirma que la relación anotada sea semántica o gramaticalmente correcta.


## 2026-12-02 — límites correctos de fragmentos alrededor de conectores

- Se corrigió `multilingual-clause-fragment-candidates`: el fragmento derecho comienza después del conector (antes lo incluía) y ambos fragmentos quedan limitados a la unidad oracional que contiene el disparador. El fragmento izquierdo también queda acotado al comienzo de esa unidad.
- Se ajustó la expectativa de la prueba española y se añadió una regresión con tres oraciones para impedir que el contexto de la oración anterior o posterior se cuele en los fragmentos.
- Commits: implementación `cc08c18071a0f6c9a72347edb4741dadcb9127b1`; pruebas `ff7db622cfcd8fd483ef91ce4bb4a965d6558e88`.
- CI pendiente. Los fragmentos siguen siendo hipótesis geométricas, no análisis de cláusulas.


## 2026-12-02 — regresiones multilingües de fragmentos

- Se añadieron pruebas de conectores compuestos en francés (`parce que`) para verificar que el disparador completo se excluye de ambos fragmentos y que el texto posterior empieza después de la expresión completa.
- Se añadió una prueba de puntuación española que comprueba que los fragmentos a ambos lados de la coma no invaden las oraciones contiguas.
- La suite específica del commit `ff7db622cfcd8fd483ef91ce4bb4a965d6558e88` terminó correctamente; el primer workflow integral `46853944858` había fallado por ejecutar el código corregido con la expectativa antigua del test previo. La ejecución posterior `46853970916` pasó, y el workflow integral de documentación `46853992890` también pasó, incluyendo ambas suites e integración 2→3.
- Nuevas regresiones: commit `2353a5d723814c8a1133da3006a9445871f86255`. Validación de este último commit pendiente.


## 2026-12-02 — smoke test geométrico de conectores en 30 idiomas

- Se incorporó un lote de 30 fixtures, uno por idioma objetivo, para verificar que un disparador causal superficial se detecta y que ni el fragmento izquierdo ni el derecho absorben el conector.
- La prueba valida offsets y segmentación geométrica, no la naturalidad de las frases, la función gramatical real del conector ni la comprensión semántica del idioma.
- Commit de pruebas `5d6ff0790e78fdcaebd4311ff3f4933021a4c6a1`; workflow Area 3 `46854605120` completado con éxito: Type-check y 2.220 pruebas aprobadas, cero fallos.
- Los workflows de integración completa asociados a esta modificación continúan pendientes de cierre.


## 2026-12-02 — limpieza de puntuación en los bordes de fragmento

- Se amplió `trimSpan` para retirar puntuación separadora al inicio y al final de los fragmentos, incluyendo coma, punto y coma, dos puntos y variantes de puntuación CJK y árabe. La evidencia del disparador sigue conservándose por separado.
- Se añadieron regresiones para español, chino y árabe con conectores precedidos por coma. Se verifica que los fragmentos no retengan esa puntuación de borde.
- Commits: implementación `3235c5310725fa987d6f0cbabc5b73795ecff212`; pruebas `c45bd22` y ajuste de fixtures `17131ae0f330f484eef3fbc384b5097cbc866323`. Validación CI pendiente.

- Ajuste de fixture: el caso español de puntuación se limita ahora a una oración sin una segunda relación interna, para que la prueba mida exclusivamente la limpieza del borde junto al conector; commit `63cf3482ac36411c56a7cee68ad43d63a32371fe`. También se corrigieron las muestras china y árabe para que los tramos esperados coincidan exactamente con los conectores reales del inventario (`17131ae0f330f484eef3fbc384b5097cbc866323`).


## 2026-12-02 — evitar falsos disparadores en números

- El generador de hipótesis de fragmentos ahora ignora comas y dos puntos situados entre dígitos Unicode. Esto evita interpretar separadores decimales/de millares y horas como posibles límites de cláusula.
- Se añadieron regresiones en español y árabe (incluidos dígitos arábigo-índicos) y un control que conserva la coma discursiva posterior a un número.
- Commits: implementación `448c549e58c304f2e0e2898a4d73dde2de286dc1`, corrección de escape Unicode `701ad27331f4f55af0ac5f01644cfa641b3dcce7`, pruebas `27f23294e82920e104bbb0f94b24152e4453c58c`. CI pendiente.


## 2026-12-02 — acotar fragmentos al separador interno más cercano

- El análisis de CI del lote de puntuación mostró dos expectativas fallidas: el fragmento derecho de un conector se extendía más allá de un punto y coma en español y de una coma china. La suite no se maquilló: se corrigió la lógica.
- Ahora las hipótesis disparadas por conectores se recortan al separador interno más cercano a cada lado (coma, punto y coma, dos puntos y equivalentes CJK/árabes). Los separadores numéricos entre dígitos se excluyen de ese recorte.
- Implementación: `21b6c90169ca86b55e1551b90a58883ba3d3e463`. La validación CI de este commit está pendiente.

- Corrección posterior a la primera ejecución del recorte: cuando el separador aparece inmediatamente antes del conector (p. ej. `Llegó, porque...`), no existe contenido entre la coma y el conector. En ese caso se conserva la frase anterior a la coma como fragmento izquierdo; si sí hay contenido tras el separador, se prefiere ese tramo. Commit `9a538cf2201ccf3cb8de0b4fc18d77653cc873b6`. La regresión detectó y guió este ajuste; CI pendiente.


## 2026-12-02 — rendimiento y límites del escáner de negación

**Objetivo:** quitar trabajo cuadrático evitable en el cálculo de límites de palabra y acotar recursos de escaneo.

**Archivos modificados:**
- `src/multilingual-negation-candidates.ts`: helpers de punto de código adyacente, comprobación de solapamiento sin arreglo temporal, límite de 2.000.000 unidades UTF-16 y validación de entrada endurecida.
- `tests/multilingual-negation-candidates.test.mjs`: regresiones de emoji/offset, límite de tamaño e identificadores/códigos inválidos.
- `docs/OPTIMIZACION_ESCANER_NEGACION_MULTILINGUE.md`: diseño, alcance y limitaciones.

**Decisiones:** conservar la API y los estados existentes; ninguna forma léxica se eleva a interpretación confirmada. Se usa inspección de puntos de código vecinos para mantener semántica Unicode sin recorrer el prefijo entero en cada coincidencia.

**Pruebas:** se añadieron tres pruebas. No se ejecutaron localmente typecheck, build ni tests; se requiere CI remota. No se declara éxito antes de consultar los checks del commit.

**Commits:** código `aa0eff942af5f5538161603d6abd7f01cbbce921`; tests `e1efb1ecfb5feefcf2fba74980807f2bf07eded2`; documentación `eead2aa6c00926a9f59390f76ab9f868b593cba1`.

**Límites:** texto máximo de 2.000.000 unidades UTF-16; el escaneo sigue siendo léxico y multipasada por forma; no detecta alcance ni interpreta negación. Los fixtures son sintéticos.


### Incidencia y corrección detectadas por CI

La primera ejecución de Área 3 falló en typecheck/build porque la sustitución automatizada del archivo dejó las llamadas a `codePointBefore`/`codePointAt` pero no insertó sus definiciones (el ancla de sustitución no coincidió). Se inspeccionó el archivo publicado, se añadieron explícitamente las dos funciones y se publicó el commit `113e997b3907aa85f76d5930857c4348bb5b3e75`. No se declara validación exitosa hasta que finalice la CI posterior a esta corrección.


### Resultados CI confirmados

- Área 3 Literary Analysis Quality workflow 46869724338: SUCCESS; Type-check y build correctos; 2227 pruebas aprobadas, 0 fallidas.
- Área 2→3 workflow 46869724255: SUCCESS; typecheck/build de Áreas 2 y 3, suite de Área 2, auditoría QA y suite de Área 3; 16 pruebas de integración aprobadas, 0 fallidas.
- Workflow global 1→2→3 46869724249: FAILURE por una prueba de Área 1 que importa el export inexistente `DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS` desde `1/dist/language-evidence-candidates.js`. En ese mismo workflow, Área 3 pasó 2227/2227 y las pruebas de integración cruzada pasaron 23/23. No se modificó la carpeta 1.
- Resultado de esta tarea: cambio del escáner de negación validado en Área 3 y en integración Área 2→3. La puerta global sigue afectada por la incidencia ajena de Área 1.


## 2026-12-02 — variantes tipográficas de negación

- Se amplió el inventario inglés con `n’t` y el francés con `n’` para reconocer el apóstrofo tipográfico U+2019, frecuente en prosa editorial.
- El clítico inglés sigue marcado como forma interna de palabra; la elisión francesa se declara prefijo reconocido. No se interpreta el alcance semántico.
- Pruebas nuevas para ambas formas, verificando fragmento y offsets UTF-16 exactos.
- Commits: implementación `090e8f2942401cf335d2cb44730751c444594f8c`; pruebas `f1298287880f0ddb26cfc8f294444f282a4b8b17`; documentación `ee76dde81f0ed78f5b2abcf1a0f99ae69347111a`.
- CI pendiente; no declarar la ampliación validada hasta observar los checks.


### Incidencia CI — clasificación del prefijo francés U+2019

La CI encontró que el lexema francés `n’` era detectado pero recibía `word-internal-context-required`; la prueba exige `word-boundary-or-prefix`. Resultado del primer intento: 2228/2229. Se corrigió la clasificación de prefijos declarados para incluir las dos variantes francesas `n'` y `n’`, commit `0345974c53c5d6ca1cdbdd205944fb4a87e93bd6`. CI de la corrección pendiente.


### CI final de la ampliación tipográfica

- Workflow Área 3 46870318365: **SUCCESS**, Type-check y build; 2229/2229 pruebas, 0 fallos.
- Workflow Área 2→3 46870318917: **SUCCESS**, typecheck/build de Áreas 2 y 3, pruebas de Área 2, auditoría QA, pruebas de Área 3 e integración real 16/16.
- Se confirma que la corrección francesa U+2019 pasó la suite. Los resultados siguen siendo validación técnica con fixtures sintéticos, no validación lingüística humana de 30 idiomas.



## 2026-12-02 — optimización paralela de formas verbales, modalidad y fragmentos

**Formas verbales:** se reemplazó `Array.from(text.slice(0, offset))` por lectura de puntos de código adyacentes, preservando offsets UTF-16. Se añadió validación de IDs canónicos, clave propia de idioma y pruebas de emoji, límite de texto y entradas inválidas.

**Modalidad:** se aplicó la misma mejora de límites Unicode, validación de IDs y lenguaje, y límite de 2.000.000 unidades. Se añadieron pruebas de offset UTF-16, tamaño máximo e identificadores/códigos no válidos.

**Fragmentos:** la asignación de conectores a unidades dejó de recorrer todos los conectores por cada unidad; usa un cursor sobre listas ordenadas por offset. Se añadió prueba con 300 unidades y 300 conectores.

**Commits:** verbal `5227589b2900b4b9ed75d90842e917923a7b9684`; test verbal `76751508f6de65ee623fe86b040a0d84c852ff32`; modalidad `e5c763b5473d9f19c7e15e6443d98219b9de5a10`; test modalidad `68ea7f971720028548510da916a519b65b4fc6b0`; cursor `b81eb12c3e7d019ae09d8cb2f3667a0ac86c9328`; test `b8b5156af150b49c0cf4b91502e7a000df4cd6ff`.

**Validación:** CI aún en curso; los resultados se registrarán tras su finalización. Los cambios no elevan los resultados a interpretación semántica confirmada.


### CI de la tanda paralela de optimización

- Área 3 Literary Analysis Quality: **SUCCESS**, workflow [46871189044](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189044), commit `d68f6ec590e16a3868f3c66fbce3aae41dabcc28`. Type-check/build y suite **2236/2236**, 0 fallos.
- La suite aprobada incluye las optimizaciones de formas verbales, modalidad y asignación lineal de conectores a unidades.
- Integración Área 2→3 workflow [46871189027](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189027): typecheck/build de Áreas 2 y 3 correctos; las suites de integración continúan ejecutándose al registrar esta nota.
- La prueba de estrés de fragmentos contiene 300 unidades y 300 conectores; CI de Área 3 la incluye y pasó.


### Integración confirmada de la tanda paralela

- Área 2→3: **SUCCESS**, workflow [46871189027](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189027). Typecheck/build de Áreas 2 y 3, suite Área 2, auditoría del corpus QA original (30 idiomas / 97 variantes), suite Área 3 e integración real **16/16**, 0 fallos.
- Área 3 aislada: **SUCCESS**, workflow [46871189044](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189044), **2236/2236** tests, 0 fallos.
- El resultado valida técnicamente la tanda en Área 3 y su integración con Área 2. No es una validación lingüística humana del contenido de los 30 idiomas.


### Índice de intervalos para referencias pronominales en diálogo

- El puente pronombre-diálogo reemplaza el filtro completo de turnos por referencia por un árbol de intervalos centrado, reduciendo la búsqueda de turnos que contienen cada pronombre y manteniendo el orden de salida.
- Se conserva la semántica conservadora: contención textual no confirma identidad del hablante ni autoría del pronombre.
- Prueba de estrés añadida: 1.200 turnos y 1.200 referencias, con verificación de emparejamiento individual.
- Commits: índice `df1a0912e2d41795d1604b0ac7628e92c6eab55a`; prueba `d3ce06373a73cd5b6b10cf089924ff4bfe148b90`.
- CI de esta ampliación pendiente.


### CI del índice de contención pronombre-diálogo

- Área 3: **SUCCESS**, workflow [46871554519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871554519), typecheck/build y suite **2237/2237**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46871554445](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871554445), typecheck/build de ambas áreas, suite Área 2, auditoría QA original 30 idiomas/97 variantes, suite Área 3 e integración **16/16**, 0 fallos.
- El test nuevo de estrés (1.200 turnos y 1.200 referencias) pasó en la suite de Área 3. La búsqueda indexada preserva el orden de turnos y la etiqueta `not-confirmed`.
- La integración de esta tanda queda técnicamente aprobada; la validación semántica humana de referentes y diálogos sigue pendiente.


### Índice de menciones por oración en enlaces evento-entidad

- Se eliminó la búsqueda lineal de oración por mención y el cruce completo eventos × menciones.
- Oraciones ordenadas una vez; asignación de mención mediante búsqueda binaria; menciones agrupadas por índice de oración; cada evento procesa solo su grupo.
- Se conserva el orden de salida y la semántica de coaparición candidata; no se deducen roles, causalidad ni correferencia.
- Prueba de estrés: 600 oraciones y 600 menciones; exige al menos 500 enlaces producidos por el analizador.
- Commits: optimización `8ecfa6e606475b1914775e7eab29440cbfdfebd4`; uso del índice de oración validado `9ebb6f47ae906bdacbbe4707bd3bbc89ec469a95`; prueba `dbd95925a518e93547eca0d1d9bc7e8b1aabbf0c`.
- CI pendiente.


### Validación CI de enlaces evento-entidad indexados

- Área 3 Literary Analysis Quality: **SUCCESS**, workflow [46872163237](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872163237), typecheck/build y suite **2238/2238**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46872163440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872163440), typecheck/build de ambas áreas, suite Área 2, auditoría del corpus QA (30 idiomas / 97 variantes), suite Área 3 e integración **16/16**, 0 fallos.
- La prueba de 600 oraciones/menciones quedó incluida en la suite aprobada. La optimización mejora el indexado de evidencias; no equivale a comprensión semántica ni valida por sí misma la calidad de anotaciones.


### Indexación de vínculos verbo-fragmento y verbo-marco

- `multilingual-verb-fragment-linker.ts`: los candidatos verbales se ordenan una vez; cada fragmento usa búsqueda binaria para localizar candidatos que empiezan en su rango y confirma la contención exacta.
- `multilingual-verb-frame-bridge.ts`: árbol de intervalos para consultar candidatos verbales solapados con spans predicativos anotados; conserva todos los solapamientos y su clasificación original.
- Pruebas de estrés: 400 oraciones / hipótesis de fragmento y 500 anotaciones predicativas.
- Commits: fragmentos `b51e46dbe48e22755353bfbf62bcd5e624300f65`; test fragmentos `c3e7603ebe00d9cc4d1844eac5c3bb49e19531dd`; árbol verbo-marco `2503db168b50f718e326d1fdb6f94a83feb6912e`; limpieza `f28c7def2ad02742a9e3df4af8f6ba5507a5ab22`; test verbo-marco `a5e32904bbe971145a72e559bf1ae475452bc395`.
- CI pendiente.
- Alcance: alineación geométrica de evidencias; no prueba que una forma sea predicado ni que una hipótesis sea cláusula sintáctica.


### CI de indexación de vínculos verbales

- Área 3: **SUCCESS**, workflow [46872593478](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872593478), typecheck/build y suite **2240/2240**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46872593479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872593479), typecheck/build de ambas áreas, suite Área 2, auditoría QA original (30 idiomas / 97 variantes), suite Área 3 e integración **16/16**, 0 fallos.
- Las nuevas pruebas de 400 fragmentos y 500 anotaciones predicativas pasaron. Se valida la integridad técnica de la indexación, no la corrección semántica de los marcos ni la comprensión humana.


### Indexación de alcances proposicionales

- Se reemplazó el cruce completo candidatos léxicos × alcances explícitos por un árbol de intervalos centrado.
- Se conservan todos los alcances solapados, la clasificación contenido/límite y el orden original; no se fuerza una proposición única.
- Prueba de estrés añadida: 800 proposiciones y 800 pistas de negación, con comprobación de cero pérdidas y cero falsos enlaces entre tramos adyacentes.
- Commits: índice `52f42520e15a935c727bd8dc7cc38f9d7f39e653`; test `c84dca0f2f40c862f3cb58f4af98f9b137356585`.
- CI pendiente. Alcance técnico: indexación de evidencias, no interpretación semántica de operadores.


### CI de indexación de alcances proposicionales

- Área 3: **SUCCESS**, workflow [46873037468](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037468), typecheck/build y suite **2241/2241**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46873037569](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037569), typecheck/build de ambas áreas, suite Área 2, auditoría QA original (30 idiomas / 97 variantes), suite Área 3 e integración **16/16**, 0 fallos.
- Prueba nueva de 800 proposiciones/800 pistas aprobada. El índice conserva asociaciones geométricas y no interpreta alcance semántico.
- La integración transversal 1→2→3 del mismo commit está ejecutándose; no se declara aprobada todavía.


### Integración transversal completa confirmada

- Área 1→2→3: **SUCCESS**, workflow [46873037533](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037533). Compilación independiente de las tres áreas, auditoría de los 30 paquetes lingüísticos, muestras base originales en 30 idiomas, ingestión de recursos locales en Área 2, ejecución de borradores sintéticos en 30 idiomas, suites de las tres áreas y pruebas reales de integración **23/23**, 0 fallos.
- Área 2→3: **SUCCESS**, workflow [46873037569](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037569), integración **16/16**, 0 fallos.
- Área 3 aislada: **SUCCESS**, workflow [46873037468](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037468), suite **2241/2241**, 0 fallos.
- La verificación con borradores sintéticos demuestra funcionamiento del recorrido técnico en 30 idiomas; no equivale a corpus humano, comprensión general ni validación de calidad lingüística.


### Optimización del grafo de cláusulas

- Se eliminó el filtrado completo de todas las relaciones por cada componente fuertemente conexa.
- Ahora se asigna cada nodo a su componente y se agrupan las aristas internas en una sola pasada, preservando ciclos y sus relationId.
- Kosaraju sigue siendo iterativo, sin riesgo de desbordamiento de pila por recursión en documentos largos.
- Prueba de estrés: cadena de 1.200 proposiciones y 1.199 relaciones; CI pendiente.
- Commits: optimización `421a0bc5752bddc4444779a3f30c62acea506ec2`; test `bdff9c0108a93d994f188447e04a1324b2f1144a`.
- El análisis sigue siendo topológico sobre relaciones anotadas; no interpreta jerarquía discursiva ni significado.


### Índice de uniones evento-participante

- El puente evento-participante ya no recorre todas las dependencias para cada enlace narrativo.
- Indexa las dependencias por entityId y evidencia exacta de mención (proyecto, documento, revisión, offsets y excerpt).
- Conserva uniones únicas, casos ambiguos, dependencias consumidas y enlaces no emparejados.
- Prueba de estrés añadida: 1.200 eventos/menciones y 1.200 anotaciones de dependencia.
- Commits: índice `a49b895df5068c7dcedb83ed2f5b94414c3384db`; limpieza `dcfc2848f48e895d01f07316451f3381a92decdf`; test `b47311fee740a66f1948b7bd3e9cc952fd183c79`.
- CI de esta tanda pendiente. El puente sigue uniendo anotaciones explícitas: no interpreta roles ni descubre participantes.


### CI de la unión evento-participante

- Área 3 aislada: **SUCCESS**, workflow [46874171254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874171254), type-check/build y suite **2243/2243**, 0 fallos.
- La nueva prueba de 1.200 uniones exactas pasó. Se corrigió el fixture para que el snapshot contuviera el texto sintético completo y se comprobó la correspondencia por eventId, respetando el orden lexicográfico del informe.
- Integración Área 2→3 y transversal 1→2→3 del mismo commit siguen en ejecución; no se declaran aprobadas aún.


### Confirmación de CI posterior a la corrección de la prueba de estrés

- Área 3 aislada, commit `ab571583ec856d80e70ad73505e6ce0dc6bfbd14`: **SUCCESS**, workflow [46874342635](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874342635), **2243/2243**, 0 fallos.
- Type-check, build y prueba de estrés de 1.200 uniones evento-participante aprobados.
- La integración Área 2→3 para este commit continúa ejecutándose. La integración 1→2→3 también sigue pendiente; la compilación de las tres áreas se ha completado, pero hay una incidencia de tests en Área 1 fuera del alcance de esta carpeta.


## 2026-12-03 — indexación de intersecciones en trazas interdocumentales

- **Objetivo:** eliminar el cruce cuadrático al detectar eventos compartidos por los dos extremos de una relación narrativa y evitar reconstruir varias veces el contexto de una misma entidad.
- **Archivos:** `3/src/narrative-cross-document-event-trace.ts`, `3/tests/narrative-cross-document-event-trace.test.mjs`, `3/ESTADO_Y_PROGRESO.md`.
- **Implementación:** intersección mediante `Set` y caché local por `entityId`; conserva IDs exactos, orden de salida, evidencia y estados de revisión.
- **Prueba añadida:** 9.000 eventos (6.000 por extremo, 3.000 compartidos), con comprobación de cardinalidad y orden determinista.
- **Seguridad semántica:** no añade inferencias de identidad, relación, causalidad ni cronología.
- **Validación:** commits publicados secuencialmente en `main`; no se ejecutaron pruebas locales. Resultado CI pendiente de observación.

- **Ajuste de estrés:** el mismo escenario verifica también 9.000 IDs y 9.000 evidencias de ciclo; se indexó la pertenencia de eventos mediante `Set` para evitar un segundo recorrido cuadrático.


## 2026-12-03 — segunda pasada de índices en trazas interdocumentales

- Se añadió índice `eventId → evento/posición original` para materializar evidencias de ciclos sin volver a escanear todos los acontecimientos por cada ciclo.
- Se añadió caché de conjuntos de IDs por entidad para reutilizar endpoints en comparaciones múltiples.
- Se preserva el orden de evidencia de entrada aunque el listado público de IDs del ciclo permanezca ordenado lexicográficamente.
- Regresiones: orden original de evidencias y 100 comparaciones repetidas con el mismo endpoint.
- Validación CI pendiente; cambios limitados a `3/`.


## 2026-12-03 — límites UTF-16 en evidencias de identidad

- Se endureció la validación de offsets de evidencia para impedir que inicio o fin dividan un par sustituto UTF-16.
- Se mantiene la comparación exacta entre excerpt y snapshot; el cambio solo rechaza spans mal delimitados.
- Regresiones con ambos límites de un emoji suplementario.
- Validación CI pendiente; alcance exclusivo de `3/`.


### Validación CI de trazas interdocumentales y límites UTF-16

- Workflow Área 3 [47257342076](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257342076): **SUCCESS**, type-check/build y **2575/2575** pruebas, 0 fallos.
- Se corrigió el fixture de regresión para representar low/high surrogates aislados reales; la suite final valida ambos límites de evidencia.
- Área 2→3 y 1→2→3 siguen pendientes de resultado en workflows [47257342194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257342194) y [47257342022](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257342022).


### CI final de Área 3 con cobertura positiva de Unicode

- Commit [134b83fa](https://github.com/jmpixelapp-jpg/desarrollo/commit/134b83fa3b6e9356f579a3350aa4e700597e5284): añade aceptación explícita de evidencia con el par sustituto completo.
- Workflow [47257507575](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257507575): **SUCCESS**, type-check/build, **2576/2576**, 0 fallos.
- Integración 2→3 y transversal 1→2→3 fueron canceladas antes de ejecutar; quedan fuera de la validación de esta tanda.


## 2026-12-03 — primer inventario de corpus humano público

- Se consultó el manifiesto de `tideswellgroup/multilingual-classics-markdown`: 144 obras, 53 lenguas y 66 locales; la colección declara CC0 1.0 y conserva URL, edición y postura de derechos por obra.
- Cruce con los 30 códigos lingüísticos del motor: 27 perfiles cubiertos por 103 obras candidatas; faltan `id`, `ro` y `da`. La cifra es inventario, no 103 obras ya descargadas ni aprobadas.
- Se registró la fuente, cobertura, política de admisión y tres rutas para completar los idiomas ausentes en `3/CORPUS_HUMANO_FUENTES_PUBLICAS.md`.
- Se estableció exclusión provisional de OCR `noisy`/`alpha`, defectos abiertos relevantes y capas editoriales con licencia distinta; la capa CC-BY 4.0 identificada en Old Tibetan Chronicle no se trata como CC0.
- Cada muestra que pase el filtro deberá conservar fuente primaria, autor/edición, etiqueta de derechos y SHA-256. Los textos humanos se etiquetarán aparte de `synthetic_test`; anotaciones gold requerirán revisión humana competente.
- No se declara validación gold ni comprensión multilingüe completa por el mero hallazgo del catálogo. Los estados de derechos se revisarán por obra y jurisdicción antes de cualquier uso más amplio.


### Ampliación de búsqueda de idiomas sin cobertura (2026-12-03)

- Se localizaron candidatos primarios para completar los tres perfiles ausentes del primer índice: `Hikayat Abdullah` (id), `Amintiri din copilărie` de Ion Creangă (ro) y `Et Juledigt` de H. C. Frederiksen (da).
- Se registraron los enlaces y las comprobaciones pendientes en `3/CORPUS_HUMANO_FUENTES_PUBLICAS.md`. No se admiten aún como muestras gold: falta confirmar el texto primario, la edición/transcripción y la etiqueta de derechos de cada copia.
- Cobertura localizada: 30/30 perfiles con al menos una ruta de fuente candidata; el catálogo principal cubre 27/30 y los tres restantes tienen candidatos externos individuales. La cobertura de fuente no es todavía cobertura de corpus descargado, revisado o gold.


## Corrección de cobertura y estado de adquisición (2026-12-03)

- Se incorporaron 27 archivos de texto fuente CC0, uno por idioma: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `vi`, `el`, `he`, `uk`, `cs`, `th`, `no`, `ta`.
- Se creó `3/corpus/human/manifest.json` con 27 registros, URL de fuente primaria, metadatos de autor/obra, locale, licencia declarada, Git blob SHA upstream y estados separados de derechos/calidad/gold.
- Se añadió `3/corpus/human/README.md`, con política de uso interno, límites de licencia, exclusiones y separación explícita entre texto humano, texto sintético y corpus gold.
- Se añadió auditor reproducible `3/scripts/audit-public-domain-human-corpus.mjs` y prueba `3/tests/public-domain-human-corpus.test.mjs`. El auditor verifica rutas, UTF-8 estricto, unicidad, metadatos de frontmatter, longitudes y calcula SHA-256 de los archivos locales.
- Corrección importante: la cobertura 30/30 indicada en la nota anterior no era válida. La página indonesia localizada era un comentario moderno sobre `Hikayat Abdullah`; el scan de la obra original es Malay/Jawi y no un texto indonesio moderno verificado. El candidato rumano disponible usa una transcripción CC BY-SA, y el danés de Project Gutenberg requiere revisar términos/territorio y no es CC0. Se excluyen los tres.
- Estado correcto: **27/30 idiomas con muestra fuente incorporada; 0/27 anotadas como gold; 3 idiomas pendientes (`id`, `ro`, `da`)**. Ninguna muestra se declara validación humana de la comprensión del motor.
- Los cambios de código/datos requieren CI verde antes de declarar la auditoría técnica aprobada.


## 2026-12-04 — adquisición, análisis completo y protocolo gold del corpus humano

- Se incorporaron 27 textos fuente CC0, uno por idioma, con manifiesto de procedencia y estados de derechos/calidad separados. Cobertura material actual: **27/30**; faltan `id`, `ro`, `da`.
- Se añadió auditor de integridad local y análisis completo con `understandMultilingualDocument`. El análisis de los 27 documentos terminó sin errores: 2.704.266 unidades UTF-16; 64.298 oraciones; 95.623 hipótesis de cláusula; 49.471 conectores candidatos; 10.886 negaciones; 2.093 modalidades; 26.606 formas verbales; 82.457 candidatos pronominales; 48.327 señales narrativas; 2.735 eventos candidatos; 98 temporales; 2.346 causales.
- Integridad Unicode: 320 avisos, todos de controles de unión U+200C/U+200D; `bn` 84 (66 U+200C + 18 U+200D), `fa` 236 (U+200C). Cero sustitutos sin pareja, controles prohibidos, controles bidi y U+FFFD. No se eliminan: requieren revisión lingüística contextual.
- Se registraron el informe completo por idioma y la guía de anotación independiente en `3/corpus/human/ANALISIS_INICIAL_2026-12-03.md` y `3/corpus/human/GUIA_ANOTACION_VALIDACION.md`.
- Área 3 CI: **SUCCESS**, workflow [47260216316](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216316), **2.580/2.580**.
- Área 2→3: **SUCCESS**, workflow [47260216358](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216358), Área 2 **1.262/1.262**, Área 3 **2.580/2.580**, integración **16/16**.
- Integración transversal 1→2→3: no aprobada; la ejecución [47260216273](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216273) quedó cancelada. No inferir éxito transversal a partir de la compilación individual ni de la integración 2→3.
- **Gold humano validado: 0.** Las fuentes son humanas; las anotaciones aún no tienen doble revisión independiente ni adjudicación. Los conteos del motor son candidatos, no aciertos.


## 2026-12-03 — autorización permanente de adquisición pública documentada

- Se registró la autorización expresa del usuario para buscar y adquirir proactivamente por Internet textos humanos de dominio público/CC0 para desarrollo y evaluación interna, sin volver a pedir permiso por cada fuente o idioma.
- Documento vinculante de trabajo: `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; referencia también incorporada en README y `manifest.json`.
- Condiciones: verificar por separado obra y transcripción/edición; conservar licencia, procedencia y SHA-256; excluir derechos inciertos, CC BY-SA y traducciones protegidas; no redistribuir externamente ni usar para entrenamiento; separar fuentes, sintéticos, anotaciones y gold.
- Nuevos candidatos localizados para completar idiomas: RoDraCor (rumano, CC0 explícito en corpus.xml y TEI) y el dataset Archive of Danish Literature (danés, Public Domain Mark 1.0, descarga institucional). Gapura/Leiden Libraries presenta registros indonesios con CC0, pero se debe verificar texto digital y variedad antes de incorporarlos.
- Los candidatos no se cuentan como incorporados hasta completar descarga, verificación de texto/licencia y auditoría del Área 3.


## 2026-12-03 — ampliación rumana bajo CC0 y autorización permanente

- Se incorporó `corpus/human/ro/001-ro.md`: **Barbu Lăutariul**, Vasile Alecsandri (1854), convertido desde el TEI de [RoDraCor](https://github.com/dracor-org/rodracor/blob/main/tei/alecsandri-barbu-lautariul.xml). El corpus declara CC0 y el archivo TEI declara CC0 tanto para la transcripción digital como para la fuente original. La muestra conserva hablantes, acotaciones y estructura de diálogo.
- Cobertura provisional: **28/30 idiomas**; pendientes `id` y `da`. La conversión rumana aún requiere comparación manual con el TEI; no es gold.
- Se amplió el auditor/pruebas para aceptar repositorios CC0 distintos y actualizar cobertura de 27 a 28 sin debilitar los controles de procedencia, derechos pendientes y no-gold.
- Autorización permanente de búsqueda/adquisición ya documentada en `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; no volver a pedir permiso dentro de ese alcance.
- Nuevas pistas: [Gapura / Leiden Libraries](https://www.gapura.org/buku/detail/36) declara CC0 para un libro indonesio de 1930; falta verificar OCR/texto descargable y variedad. [Royal Danish Library LOAR](https://loar.kb.dk/handle/1902/49121) declara Public Domain Mark 1.0 para 156 obras danesas; falta recuperar e inspeccionar el archivo de 34,59 MB.
- Aún no hay gold humano: las 28 muestras siguen sin anotación doble independiente ni adjudicación.


## 2026-12-03 — corpus humano ampliado a 29 idiomas y permiso protegido por CI

- Se mantiene el permiso expreso y permanente para buscar e incorporar textos humanos de dominio público/CC0 sin volver a solicitar autorización por cada fuente. Referencia: `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; manifiesto: `policy.standingUserAuthorization`.
- Cobertura incorporada: **29/30 idiomas** (27 de Tideswell, 1 rumano de RoDraCor, 1 danés de Grundtvig's Works). Solo falta `id`.
- El danés `Et Særsyn i det nittende Aarhundrede` (1804) se incorporó desde un archivo CC0 de Grundtvig's Works con commit upstream fijado. Se añadió soporte para referencias upstream inmutables por blob o commit.
- El auditor y la suite de pruebas ahora verifican automáticamente que el permiso no se pierda del manifiesto ni del documento. Estado de CI para esta ampliación: pendiente de ejecución.
- Para indonesio se registraron candidatos CC0 y motivos de no admisión: LibriVox Indonesia requiere recuperar el archivo y revisar derechos de la traducción; Gapura solo presenta imágenes; la transcripción de Azab dan Sengsara en Wikisource es CC BY-SA; por tanto, ninguno se cuenta como corpus adquirido.
- El documento de anotación gold sigue vigente. **Gold humano: 0**; las muestras no equivalen a validación humana.


## 2026-12-03 — ampliación a 29 idiomas y análisis completo aprobado en Área 3

- Corpus humano de dominio público/CC0: **29/30 idiomas**; queda pendiente `id`. Incorporaciones recientes: rumano desde RoDraCor y danés desde Grundtvig's Works. Todas las muestras permanecen separadas de `synthetic_test` y no cuentan como gold.
- Análisis completo del motor: **29/29 documentos procesados sin errores**, 2.708.256 unidades UTF-16, 64.366 unidades de oración, 95.731 hipótesis de límites de cláusula, 49.517 candidatos de conectores, 10.895 de negación, 2.098 de modalidad, 26.635 formas verbales, 82.559 candidatos pronominales, 48.351 señales narrativas, 2.735 eventos candidatos, 98 candidatos temporales y 2.348 fragmentos causales candidatos.
- Integridad Unicode: 320 avisos de controles de unión U+200C/U+200D (bengalí 84; persa 236). No se eliminaron ni normalizaron; requieren revisión lingüística contextual.
- Auditor de procedencia: aprobado; permiso permanente presente en el manifiesto y protegido por prueba/CI. No volver a solicitar permiso por cada fuente.
- CI Área 3: [47263353060](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47263353060), **2.580/2.580 pruebas aprobadas**, type-check y build correctos.
- Las integraciones 2→3 y 1→2→3 de esta revisión se cancelaron antes de completar sus suites debido a nuevos pushes concurrentes. No declarar esas integraciones aprobadas. Una ejecución anterior sí completó 23/23 pruebas contractuales, pero el workflow global quedó cancelado y Área 1 registró 7 fallos de 2.175.
- **Gold humano: 0**. No se calcularon precisión, recall, F1 ni acuerdo interanotador; los candidatos del motor no son hechos validados.
- Informe completo: `3/corpus/human/ANALISIS_29_IDIOMAS_2026-12-03.md`.


## 2026-12-04 — corrección de precedencia epistémica en transmisión de conocimiento

- **Archivo:** `src/narrative-knowledge-transmission.ts`.
- **Problema:** el análisis anterior seleccionaba la adquisición previa más reciente solo entre observaciones `supported`. Una observación `ambiguous` posterior quedaba ignorada y podía producir una confirmación excesiva.
- **Cambio:** ahora se selecciona primero el checkpoint previo más reciente, sin filtrar por estado. Si ese checkpoint es ambiguo, el hallazgo queda `ambiguous-source-acquisition`; una adquisición confirmada posterior puede resolver una ambigüedad anterior.
- **Regresiones:** se añadieron pruebas para ambos órdenes temporales y para verificar que no se cuenta como adquisición confirmada una observación ambigua más reciente.
- **Límites:** el módulo sigue comparando anotaciones explícitas con evidencia exacta; no interpreta diálogo, no infiere estados mentales y no acredita comprensión humana ni cobertura lingüística.
- **CI:** el workflow de Área 3 y la integración 2→3 se encuentran en ejecución para el commit de pruebas; no declarar validación hasta que terminen.


## 2026-12-04 — optimización de agrupación de coherencia global

- **Archivo:** `src/narrative-global-coherence-audit.ts`.
- **Problema:** cada componente conectado volvía a recorrer la lista completa de vínculos para calcular sus relaciones; con muchos componentes pequeños, el coste crecía como `O(C × E)`.
- **Cambio:** los componentes se indexan una vez y cada vínculo validado se asigna a su componente en una sola pasada. La salida conserva el orden estable y los mismos conteos de relaciones.
- **Regresión:** 1.500 componentes desconectados (3.000 observaciones y 1.500 vínculos) verifican agrupación y conteos.
- **Límites:** solo se agrupan observaciones y relaciones explícitas con evidencia exacta; no se infiere coherencia desde el manuscrito. La suite CI de este commit debe confirmar el cambio.

## 2026-12-04 — asignación contextual de diálogo en escritos largos

- **Objetivo:** eliminar una búsqueda lineal repetida al asociar menciones de personajes con oraciones durante la propuesta de hablantes.
- **Archivos:** `src/narrative-dialogue-speaker-candidates.ts`, `tests/narrative-dialogue-speaker-candidates.test.mjs`, `docs/ASIGNACION_CONTEXTUAL_DIALOGO_ESCALA.md`, `ESTADO_Y_PROGRESO.md`, `INDICE_OPERATIVO.md`.
- **Implementación:** spans ordenados una sola vez, detección explícita de solapamientos y búsqueda binaria de la oración contenedora. La entrada original no se reordena ni muta.
- **Regresiones:** 500 turnos con evidencia exacta y rechazo de spans solapados. Las pruebas existentes conservan ambigüedad y no confirmación.
- **Complejidad:** asignación O(S log S + M log S), más validación y recorrido de datos.
- **Límites:** no añade análisis sintáctico ni identifica definitivamente al hablante; todos los resultados siguen siendo candidatos dependientes de anotaciones y señales upstream.
- **Validación:** commits publicados; CI pendiente. No declarar typecheck, build o suite aprobados hasta consultar el workflow.

### Resultado CI — asignación contextual de diálogo

- Área 3 [#47295535156](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47295535156): **SUCCESS**; type-check y build correctos; **2.605/2.605 pruebas**, 0 fallos.
- La regresión de 500 turnos y el rechazo de spans solapados quedaron ejecutados dentro de la suite aprobada.

## 2026-12-04 — búsqueda indexada en transmisión de conocimiento

- **Problema:** cada transferencia recorría todos los eventos para localizar adquisiciones del emisor, generando trabajo repetido en proyectos extensos.
- **Cambio:** índice por grupo de continuidad, conocimiento y timeline; buckets ordenados una sola vez y búsqueda binaria del checkpoint anterior/empatado/posterior. Orden final estable por comparación ordinal.
- **Prueba:** 1.500 eventos ajenos no alteran la identificación de la adquisición previa correcta. Se mantienen las pruebas de ambigüedad, cronología, identidad y evidencia exacta.
- **Alcance:** optimiza el contraste de anotaciones explícitas; no infiere lo que el personaje sabe, ni transforma diálogo en transferencia confirmada.
- **CI:** pendiente de resultado remoto.

### Resultado CI — índice de continuidad de conocimiento

- Área 3 [#47296657906](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47296657906): **SUCCESS**; type-check/build correctos; **2.606/2.606 pruebas**, 0 fallos.

## 2026-12-04 — índice de intervalos para contexto pronominal de acontecimientos

- **Problema:** el contexto pronominal recorría todos los eventos por referencia y buscaba la oración de cada evento mediante búsqueda lineal.
- **Cambio:** mapa de oraciones por índice; índice de intervalos de eventos ordenado por inicio, máximo fin acumulado y búsqueda binaria; conjuntos de enlaces y ambigüedades por evento.
- **Regresión:** 1.200 oraciones sintéticas independientes, con verificación de que cada pronombre solo recibe el evento y personaje de su propia oración.
- **Semántica:** no se confirma antecedente ni identidad; la co-localización sigue siendo contexto; roles semánticos permanecen `not-assessed`.
- **Complejidad:** preparación O(E log E); consulta O(log E + K) para intervalos contenedores visitados/devueltos, más cruce de entidades asociadas. Intervalos muy anidados pueden exigir visitar múltiples candidatos, lo cual preserva la ambigüedad.
- **CI:** pendiente de verificación remota.
- **Diseño:** `docs/INDICE_INTERVALOS_CONTEXTO_PRONOMINAL_EVENTOS.md`.


### CI — contexto pronominal de acontecimientos

- Área 3 [workflow #47297314102](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47297314102): **SUCCESS**; type-check y build aprobados; suite completa **2.607/2.607 pruebas**, 0 fallos. Incluye la regresión de 1.200 oraciones independientes.
- Esta validación corresponde al commit de implementación y prueba `b0699eee`; las modificaciones documentales posteriores tienen su propia ejecución de CI pendiente.

## 2026-12-04 — procedencia auditable en la fusión del contexto pronominal

- **Brecha:** la fusión de continuidad, acontecimientos y diálogo emitía coincidencias booleanas pero perdía evidencia e identificadores de origen necesarios para revisar la interpretación.
- **Cambio:** cada resultado conserva pronombre/rol/span exacto; cada candidato conserva forma y span exacto, recurrencia documental, IDs de eventos y IDs de utterances solo cuando corresponden a ese candidato.
- **Regresión:** comprueba procedencia y que los IDs contextuales no se filtren a candidatos sin coincidencia.
- **Límites:** convergencia sigue siendo acuerdo contextual, no correferencia; fuentes upstream no quedan verificadas; estado no confirmado.
- **CI:** pendiente.
- **Contrato:** `docs/PROCEDENCIA_FUSION_CONTEXTO_PRONOMINAL.md`.

- La primera ejecución de CI (#47298148443) detectó un error de inferencia TypeScript en el mapa de continuidad; se corrigió tipando explícitamente el mapa en el commit `491cec1519fc57420919e0a1541346548bbd46ee`. La validación del commit correctivo queda pendiente de workflow.

## 2026-12-04 — índice de vínculos causales por acontecimiento

- **Problema:** el puente evento-consecuencia recorría todas las aristas dos veces por cada evento para separar vínculos entrantes y salientes (O(E × C)).
- **Cambio:** dos mapas por eventId, origen y destino; cada arista se indexa una vez en cada dirección. La construcción total pasa a O(E + C), más ordenaciones locales de impactos.
- **Prueba:** grafo sintético con 1.200 acontecimientos y 1.199 vínculos; valida grados entrantes y salientes en varios nodos.
- **Semántica:** correlación permanece distinta de causalidad; anotaciones ambiguas se preservan; no se deduce causalidad del orden temporal.
- **CI:** workflow #47298579891 en curso.
- **Diseño:** `docs/INDICE_VINCULOS_CAUSALES_POR_EVENTO.md`.

- CI Área 3 [#47298579891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47298579891): **SUCCESS**; type-check y build correctos; suite completa **2.608/2.608 pruebas**, 0 fallos. La prueba de grafo causal de 1.200 eventos quedó incluida.

## 2026-12-04 — corrección de clasificación de cobertura del ledger

- Se detectó una clasificación engañosa: combinaciones parciales (por ejemplo, marco + entidad sin participantes de evento) se publicaban como anotaciones integradas. También había estados inalcanzables porque el marco proposicional es obligatorio.
- Se sustituyó por estados explícitos que describen el número/tipo de canales adicionales presentes. La cobertura individual por canal sigue siendo autoritativa.
- Pruebas añadidas para marco-only, entidad-only sobre marco, participantes sobre marco, canales estructurales y combinaciones parciales.
- No se infiere rol semántico ni se completan huecos. CI pendiente de ejecución.
- Diseño: `docs/ESTADOS_COBERTURA_LEDGER_PROPOSICIONAL.md`.

- Validación final: CI Área 3 #47299149002 SUCCESS; type-check/build aprobados, 2.611 pruebas aprobadas y 0 fallos.

## 2026-12-04 — ensamblaje escalable del contexto global de historia

- Problema: el constructor del contexto narrativo filtraba relaciones temporales, causales e impactos globales por cada acontecimiento.
- Solución: índices de adyacencia por origen/destino y por evento de impacto; cada enlace se indexa una vez por extremo y cada impacto una vez.
- Prueba: 1.400 eventos, 1.399 enlaces causales, 1.400 impactos; comprueba grados de entrada/salida y asociación local.
- No se añaden inferencias ni se confunde tiempo, coaparición, correlación o causalidad.
- **Decisión histórica del 2026-12-04, supersedida el 2026-12-06:** se corrigieron entonces los pasos de CI de adquisición/exportación para mantener una interpretación reference-only. No conservar esa decisión como regla operativa vigente; consultar `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`.
- Diseño: `docs/INDICE_RELACIONES_CONTEXTO_HISTORIA.md`.

- CI validada sobre el código de esta ronda: Área 3 #47299775570 SUCCESS (2.612/2.612); Área 2–3 #47299775569 SUCCESS, build de Áreas 2/3, suites y 16/16 pruebas de integración. Los pasos de adquisición/exportación y auditoría de corpus externo aparecen skipped.


## 2026-12-04 — atribución conservadora de IDs de acontecimientos en fusión pronominal

- **Brecha detectada:** el informe de contexto de acontecimientos expone por separado la lista de eventos que contienen el pronombre y la lista de candidatos co-localizados. La fusión anterior copiaba todos los IDs de evento a cada candidato coincidente, aunque el informe aplanado no permitía reconstruir qué evento correspondía a qué candidato.
- **Corrección:** mantener la señal booleana de co-localización por candidato, pero atribuir IDs de evento únicamente cuando hay exactamente un evento contenedor y un candidato co-localizado. Ante varios eventos o candidatos, omitir IDs en vez de inventar asociaciones.
- **Regresión añadida:** escenarios con múltiples eventos y múltiples candidatos; comprueba que no se atribuyen IDs ambiguos y que la señal de co-localización se conserva.
- **Límites:** no cambia la resolución de correferencia, no crea relaciones evento-personaje nuevas y no confirma identidades. Es una mejora de procedencia y abstención.
- **Dependencias:** ninguna nueva; implementación propia en TypeScript y pruebas Node.js ya existentes.
- **CI:** pendiente de ejecución para los commits de esta corrección.
- **Contrato:** `docs/PROCEDENCIA_FUSION_CONTEXTO_PRONOMINAL.md`.


## 2026-12-04 — ejecución práctica de comprensión a nivel de obra/proyecto

- **Brecha detectada:** existía el orquestador `understandMultilingualProject`, pero el CLI `document:understand` solo exponía snapshot individual o lotes independientes. No había una ruta CLI explícita para ejecutar la composición de capítulos, continuidad y contexto de obra.
- **Implementación:** `analyzeProjectJSON` delega en el orquestador de proyecto; el parser del CLI detecta manifiestos `{projectId, documents:[{snapshot,...}]}` y devuelve `mode: "project"`. Se mantienen intactos los modos de snapshot y batch existentes.
- **Pruebas:** se añadieron regresiones para continuidad de una entidad anotada en dos capítulos, agregación multilingüe, salida CLI de proyecto y rechazo de evidencia de otro proyecto.
- **Documentación:** `docs/USO_COMPRENSION_PROYECTO_COMPLETO.md` especifica manifiesto, ejecución, entradas opcionales y límites interpretativos.
- **Límites:** el CLI no inventa entidades, antecedentes, hablantes, causalidad ni cronología; la continuidad requiere IDs upstream y la evidencia mantiene offsets por documento.
- **CI:** ejecución automática pendiente para este commit.


## 2026-12-04 — vínculos causales explícitos entre capítulos con evidencia de tres extremos

- **Brecha:** el contexto de obra compilaba relaciones temporales y causales dentro de cada documento, pero no ofrecía un contrato separado para causas y consecuencias anotadas entre capítulos. Se mantenía correctamente la abstención automática, pero faltaba una vía de entrada auditada.
- **Implementación:** nuevo módulo `narrative-cross-document-causal-links.ts`. Cada relación requiere IDs de ambos acontecimientos, evidencia exacta de ambos extremos y un pasaje relacional exacto en uno de los dos documentos. Requiere estado supported/ambiguous y origen human-authored/synthetic-test.
- **Integración:** `understandMultilingualProject` acepta `crossDocumentCausalLinks`, expone el informe y métricas; el contrato se exporta desde `src/index.ts`. Los vínculos locales no se reescriben ni se mezclan con los nuevos enlaces.
- **Semántica:** correlación se contabiliza aparte; ambigüedad se conserva; no se infiere relación por orden de capítulos, coaparición o identidad de personaje. El informe no se presenta como validación independiente de la anotación.
- **Regresión:** casos apoyados, ambiguos, correlacionales y rechazos de evidencia obsoleta, externa o de eventos del mismo documento.
- **Documentación:** `docs/USO_COMPRENSION_PROYECTO_COMPLETO.md`.
- **CI:** pendiente para esta ronda.


- **Ajustes de validación de la misma ronda:** CI detectó primero una incompatibilidad de `exactOptionalPropertyTypes` al pasar una propiedad opcional con valor `undefined`; se corrigió usando inclusión condicional de `links`. La siguiente suite ejecutó 2.619 pruebas y detectó una aserción antigua que esperaba literalmente la frase previa de limitaciones; se conservó la formulación de abstención compatible con el contrato y se añadió una aserción explícita de que no aparecen vínculos entre capítulos sin anotación. Nueva ejecución pendiente sobre el commit final.

- **Validación final:** CI Área 3 #47301978876 SUCCESS; type-check, build y suite completa **2.619/2.619 pruebas aprobadas, 0 fallos**. Commit validado: `7d8f620a02aff6e96b2d09a14dbc0818f7db66cf`.


## 2026-12-04 — composición de conocimiento, memoria y perspectiva de personajes a nivel de obra

- **Brecha:** los módulos de evolución de conocimiento, transmisión, divergencia epistemológica y trayectorias existían como capacidades separadas; el orquestador de proyecto no ofrecía un punto único para ejecutarlos conjuntamente.
- **Implementación:** nuevo `src/narrative-project-character-knowledge-context.ts`. Compone evolución de conocimiento/memoria, trayectorias epistemológicas, auditoría de transferencias y divergencias desde un contexto narrativo, continuidad de identidad revisada, snapshots, orden editorial explícito, bindings y anotaciones de conocimiento/memoria.
- **Integración:** `understandMultilingualProject` acepta opcionalmente `characterKnowledgeContext`, devuelve el informe compuesto y expone contadores agregados. El módulo se exporta desde `src/index.ts`.
- **Diálogo y fuentes:** las transferencias se auditan solo cuando hay anotación de evento y binding de fuente; la adquisición previa del emisor debe estar anotada. No se infiere que hablar equivale a saber, comprender o creer.
- **Perspectiva:** las divergencias se presentan como señales para revisión, no como contradicciones factuales ni prueba de engaño. Memoria y conocimiento se mantienen como dimensiones separadas.
- **Regresión:** nuevo `tests/narrative-project-character-knowledge-context.test.mjs` y ampliación de `tests/multilingual-project-understanding.test.mjs` para integración del orquestador. Casos de identidad incompatible, fuente no resuelta, ambigüedad y orden/revisión documental.
- **Documentación:** ampliada `docs/USO_COMPRENSION_PROYECTO_COMPLETO.md`.
- **CI:** pendiente para esta ronda.

- **Ajuste de integración tras CI:** la primera ejecución confirmó type-check correcto, pero la prueba del orquestador detectó que el informe compuesto se calculaba y contabilizaba sin incluirse en el objeto de retorno. Se corrigió la proyección del campo `characterKnowledgeContext`; se vuelve a ejecutar CI sobre el commit corregido.

- **Validación final de la fase:** CI Área 3 #47302724241 SUCCESS sobre commit `e09d3ca8d38103ce35b35127f94e94f16f89509c`; type-check, build y **2.625/2.625 pruebas aprobadas, 0 fallos**. La revisión de CI detectó y permitió corregir la omisión del informe compuesto en la respuesta del orquestador.


## 2026-12-04 — integración de diálogos y referencias pronominales en comprensión de obra

- **Brecha:** la atribución candidata de hablantes y la comparación de pronombres dentro de una cita existían a nivel documental, pero faltaba una composición por proyecto y su integración opcional en el orquestador multilingüe.
- **Implementación:** nuevo `src/narrative-project-dialogue-context.ts`, que valida snapshots exactos, compone informes por documento y agrega concordancias, discrepancias, ambigüedades y referencias sin emparejar.
- **Integración:** `understandMultilingualProject` acepta `dialogueContext`, devuelve el informe agregado y expone métricas de candidatos, coincidencias y ambigüedades. Exportación pública desde `src/index.ts`.
- **Criterio interpretativo:** la concordancia de un hablante candidato con los antecedentes de un pronombre es corroboración, nunca resolución confirmada. No se deduce comprensión, creencia, escucha, memoria ni transmisión de conocimiento a partir del diálogo.
- **Pruebas:** nuevo `tests/narrative-project-dialogue-context.test.mjs` con concordancia, discrepancia y rechazo de evidencia ajena al proyecto/snapshot.
- **Validación:** CI Área 3 #47303458498 SUCCESS sobre commit `0a3292f6668189f1c03b7d1c129ae5c2dcf3d23c`; type-check y build correctos; suite completa **2.628/2.628 pruebas aprobadas, 0 fallos**. La integración cruzada general #47303458455 se detuvo antes de llegar al Área 3 por un error de type-check preexistente en Área 1 (`src/language-evidence-candidates.ts:566`), independiente de esta implementación.


## 2026-12-04 — puente de intervenciones de diálogo y acontecimientos de obra

- **Brecha:** los turnos de diálogo anotados tenían hablante/destinatario y evidencia, mientras que la cadena narrativa tenía eventos con evidencia; faltaba una unión trazable entre ambos niveles.
- **Implementación:** nuevo `src/narrative-event-dialogue-bridge.ts`. Vincula un turno únicamente a eventos de la misma revisión documental cuyo span contenga el span completo de la intervención. Devuelve IDs candidatos y distingue localización única, ambigua y sin vínculo.
- **Integración:** `understandMultilingualProject` acepta opcionalmente `dialogueEvents`, devuelve `eventDialogueBridge` y expone métricas agregadas. Módulo exportado en `src/index.ts`.
- **Seguridad interpretativa:** no se deduce causalidad, comprensión, escucha, creencia, respuesta, adquisición de conocimiento ni identidad verificada. Múltiples eventos contenedores permanecen ambiguos; turnos sin contenedor permanecen sin vincular.
- **Pruebas añadidas:** localización ambigua en dos eventos anidados, localización única y rechazo de evidencia de otro documento/revisión.
- **Validación:** pendiente de CI para el commit de esta fase.


## 2026-12-04 — auditoría de intercambios de diálogo entre capítulos

- **Brecha:** la auditoría conversacional existente validaba enlaces pregunta-respuesta dentro de un documento; las preguntas explícitamente enlazadas desde otro capítulo quedaban sin resolver en esa vista local.
- **Implementación:** nuevo `src/narrative-project-dialogue-exchange-audit.ts`. Recorre todos los turnos anotados del proyecto y sigue exclusivamente `linkedQuestionId` explícitos, validando tipo de intervención, línea temporal, orden declarado y reciprocidad de hablante/destinatario.
- **Integración:** `understandMultilingualProject` devuelve `dialogueExchangeAudit` y métricas de enlaces válidos, enlaces entre documentos y problemas. Exportación pública desde `src/index.ts`.
- **Pruebas:** nuevo `tests/narrative-project-dialogue-exchange-audit.test.mjs`: intercambio válido entre capítulos, respuesta anterior a pregunta, extremos ambiguos, pregunta no incluida, participantes incompatibles y revisión documental incorrecta.
- **Límites:** no se emparejan turnos por proximidad; pregunta ausente del lote no se declara inexistente; no se juzga adecuación semántica de la respuesta ni comprensión del destinatario.
- **Validación:** pendiente de CI para el commit de esta fase.


## 2026-12-04 — alineación de intervenciones y adquisición de conocimiento

- **Brecha:** la obra ya podía auditar trayectorias de conocimiento y, por separado, intercambios de diálogo; faltaba contrastar una revelación/respuesta con una adquisición explícita posterior del destinatario a escala de proyecto.
- **Implementación:** nuevo `src/narrative-dialogue-knowledge-alignment.ts`. Exige coincidencia exacta de `informationId`/`knowledgeId`, destinatario/personaje y evento de adquisición declarado. Compara línea temporal, orden y fuente cuando está anotada.
- **Integración:** `understandMultilingualProject` expone `dialogueKnowledgeAlignment` cuando se entregan diálogos y `characterKnowledgeContext`; añade métricas de alineaciones compatibles y adquisiciones no encontradas. Exportado desde `src/index.ts`.
- **Pruebas sintéticas originales:** alineación posterior compatible, adquisición previa, línea temporal distinta, fuente distinta, adquisición ausente, candidatos múltiples y evidencia de revisión incorrecta.
- **Límites:** una coincidencia temporal no demuestra causalidad, comprensión, aceptación ni recuerdo. No se infiere transmisión desde preguntas, secretos, negaciones, correcciones ni proximidad textual.
- **Validación:** pendiente de CI para esta fase.


## 2026-12-04 — auditoría de relecturas retrospectivas

- **Brecha:** el contexto de obra ya reunía acontecimientos, causalidad, personajes, diálogo y conocimiento, pero no disponía de una estructura específica para enlazar una interpretación posterior con la lectura anterior del mismo acontecimiento.
- **Implementación:** nuevo `src/narrative-retrospective-reframing-audit.ts`. Cada anotación enlaza un `targetEventId` con un `priorInterpretationId` y clasifica la relación declarada como relectura, corrección, aclaración, contradicción o confirmación.
- **Integración:** nueva opción `interpretationRevisions` en `understandMultilingualProject`; informe `retrospectiveReframing` y contadores de revisiones, enlaces y contradicciones para revisión. Exportación pública desde `src/index.ts`.
- **Pruebas sintéticas originales:** relectura entre capítulos, contradicción pendiente de revisión, extremo ambiguo, acontecimiento no encontrado, orden declarado inválido y evidencia con revisión incorrecta.
- **Límites:** no se infiere equivalencia semántica, contradicción factual, verdad de una lectura, causalidad ni identidad. La revisión no modifica el acontecimiento de origen; conserva la evidencia de cada documento.
- **Validación:** CI pendiente para el commit de esta fase.


## 2026-12-04 — comparación de afirmaciones por perspectiva

- **Brecha:** las variaciones entre afirmaciones podían aparecer como contradicciones aunque pertenecieran a perspectivas, fuentes o líneas temporales distintas.
- **Implementación:** nuevo `src/narrative-claim-perspective-audit.ts`. Compara afirmaciones con `propositionId` y `eventId` explícitos, conservando polaridad, perspectiva, timeline, fuente, orden declarado y evidencia.
- **Regla de conflicto:** solo se señala oposición de polaridades afirmada/negada dentro de la misma perspectiva y timeline, con anotaciones respaldadas. No determina verdad ni intención.
- **Integración:** opción `perspectiveClaims` e informe `claimPerspectiveAudit` en `understandMultilingualProject`; contadores por conflicto, variación de perspectiva, variación temporal y ambigüedad. Exportación pública.
- **Pruebas sintéticas originales:** prueba directa del auditor y prueba de integración en `understandMultilingualProject`; conflicto en contexto idéntico; perspectiva distinta; timeline distinta; fuente distinta; afirmación ambigua/incierta; acontecimiento sin anclaje; evidencia de revisión incorrecta; proposición enlazada a varios eventos.
- **Validación:** CI pendiente para esta fase.


## 2026-12-04 — expedientes integrados de interpretación por acontecimiento

- **Objetivo:** reunir contexto de una obra sin perder la trazabilidad entre documentos, acontecimientos, personajes, diálogos y afirmaciones.
- **Implementación:** `src/narrative-event-interpretation-synthesis.ts` produce un expediente por evento con evidencia exacta, enlaces temporales/causales, impactos, turnos de diálogo, grupos de afirmaciones por perspectiva y revisiones retrospectivas.
- **Integración:** `understandMultilingualProject` publica `eventInterpretationSynthesis` y contadores de cobertura/contexto/revisión; módulo exportado desde `src/index.ts`.
- **Pruebas:** módulo `tests/narrative-event-interpretation-synthesis.test.mjs` verifica trazabilidad causal/temporal, impactos, contexto de diálogo ambiguo, conflictos por perspectiva, revisiones y rechazos de proyecto/evento no coincidente.
- **Regla semántica:** es un índice de síntesis de anotaciones verificadas, no una paráfrasis generativa ni una resolución automática de verdad. La secuencia temporal no se convierte en causalidad.
- **CI de auditoría de perspectivas:** corregido error sintáctico del test; run `47305919718` completó con Type-check, build y tests exitosos.
- **Validación de esta nueva síntesis:** pendiente en CI.


## 2026-12-04 — síntesis de trayectorias de personajes y control permanente de documentación

- **Implementación:** nuevo `src/narrative-character-arc-synthesis.ts`. Construye expedientes por personaje con anotaciones explícitas de `state-change`, `decision` y `consequence`, enlazadas a acontecimientos, cronología declarada, línea temporal y evidencia textual exacta.
- **Integración:** `understandMultilingualProject` acepta `characterArcAnnotations` y devuelve `characterArcSynthesis`; incluye contadores de expedientes, anotaciones, decisiones, consecuencias y relaciones sin resolver. Exportado desde `src/index.ts`.
- **Pruebas sintéticas:** `tests/narrative-character-arc-synthesis.test.mjs` cubre orden de trayectoria, enlaces explícitos, enlaces ambiguos/ausentes, evidencia que no coincide y eventos inexistentes.
- **Incidencia de validación:** el primer CI de Área 3 detectó un error TypeScript al consultar `characterId` en una entrada normalizada que no lo exponía. Corregido en el commit `297ce9c8831517abd66281bd9601d9a89165f74f`, manteniendo el ID de personaje en un índice auxiliar interno. También se corrigió el offset del fixture antes de esa ejecución.
- **Estado de CI:** la ejecución inicial falló en Type-check; la validación del commit correctivo queda pendiente. No declarar esta capa aprobada hasta revisar type-check, build y suite completa.
- **Límites:** una relación entre decisión y consecuencia anotada no demuestra causalidad; para eso se exige un vínculo causal independiente. No se infieren motivaciones, emociones, intención, aprendizaje, aceptación, estados mentales ni identidad entre capítulos.
- **Próximos pasos priorizados:**
  1. Verificar CI del commit correctivo y resolver cualquier fallo restante.
  2. Añadir integración de trayectorias con conocimiento/memoria del personaje y causalidad interdocumental, preservando fuentes y timelines.
  3. Reforzar resolución de referencias entre capítulos con candidatos, evidencia y estado no confirmado; no fusionar identidades automáticamente.
  4. Construir una lectura global de obra que conecte cambios de personaje, decisiones, diálogos, acontecimientos y consecuencias con expedientes revisables.
  5. Mantener pruebas sintéticas originales, documentación de uso, limitaciones y métricas en cada incremento.


## 2026-12-04 — lectura contextual integrada por acontecimiento (COMPRENSIÓN-30)

- **Brecha atendida:** los análisis de acontecimiento, referencia pronominal, diálogo, entidad, tiempo y causalidad se exponían en informes separados. La salida documental no ofrecía un expediente común de contexto para revisar cada acontecimiento dentro del escrito completo.
- **Implementación:** nuevo `src/multilingual-document-reading-context.ts`, función `buildMultilingualDocumentReadingContext` (v0.1.0). Se integra en `understandMultilingualDocument` como `readingContext`.
- **Composición:** evidencia de predicados, tiempo, negación, modalidad, referencias de participantes, citas, pronombres, hablantes candidatos, menciones de entidad, relaciones temporales y fragmentos causales; incorpora las oraciones narrativa anterior/posterior y navegación por orden de lectura.
- **Controles:** exige identidad exacta de snapshot/revisión/idioma, spans UTF-16 literales, extremos temporales coincidentes con acontecimientos, entidades enlazadas al evento y citas con contenido dentro de sus delimitadores. Mantiene separados orden de lectura/cronología, coaparición/identidad, conector/causa y cita/hablante.
- **Pruebas añadidas:** `tests/multilingual-document-reading-context.test.mjs`; composición de contexto con diálogo, pronombres y personaje, orden de lectura frente a cronología y ejecución por los 30 códigos base.
- **Datos/derechos:** solo fixtures originales sintéticos; no se consultó, descargó, importó ni procesó corpus externo. La cuarentena de 29 textos históricos permanece intacta.
- **Validación:** commit nuevo; type-check, build y suite completa deben consultarse en el workflow asociado. No atribuir éxito ni contador de pruebas antes del resultado terminal.
- **Aceptación lingüística:** sin cambios; 0/30 idiomas y 0/97 variantes hasta evidencia humana original, doble revisión y adjudicación.
- **Próximos pasos priorizados:**
  1. Verificar type-check/build/suite completa y corregir fallos en el commit siguiente.
  2. Añadir revisión específica de resolución de referencias y papeles semánticos con DTOs aprobados de Área 2, sin inferirlos desde cercanía.
  3. Completar contexto de párrafo/escena y discurso indirecto conservando spans y abstenciones.
  4. Integrar ejecución con snapshots/documentos originales autorizados cuando RUNTIME-30 y DATA-30 entreguen evidencia admitida.
  5. No elevar cobertura gold ni aceptación por los tests sintéticos de esta capa.


### Corrección de CI — lectura contextual por acontecimiento (2026-12-04)

- **Primera ejecución:** Área 3 workflow [#47438607539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47438607539) falló en TypeScript `TS2345`: el DTO temporal no expone cabecera `projectId/documentId/revision`.
- **Causa:** la nueva capa intentó validar metadatos de snapshot a nivel de informe para un tipo que solo lleva identidad dentro de la evidencia de cada relación.
- **Corrección:** se elimina esa suposición y se mantienen validaciones estrictas de cada `cueEvidence`, `referenceEventEvidence` y `currentEventEvidence` contra el snapshot exacto. No se debilita la validación ni se acepta un vínculo sin spans válidos.
- **Estado:** commit correctivo; type-check/build/tests y workflows transversales deben volver a consultarse. La primera ejecución se conserva como fallo documentado.


### Corrección del fixture de orden de lectura — 2026-12-04

- **Primera suite tras corregir TS2345:** Área 3 workflow #47438724879 llegó a Type-check success y falló en 1 prueba nueva; 2.657 pruebas pasaron y 1 falló.
- **Causa:** el fixture inglés usaba `arrived`, que no figura en el vocabulario original de acciones configurado para el detector; el segundo acontecimiento no se emitió y la prueba estaba exigiendo una detección no soportada por el catálogo.
- **Corrección:** se reemplaza el verbo del fixture por `went`, que sí está en el lexicón propio existente. No se amplía artificialmente la cobertura ni se debilita la aserción de dos acontecimientos.
- **Estado:** nueva suite pendiente en el commit correctivo.


## 2026-12-04 — indexación de lectura contextual y regresión de escala

- **Mejora:** se reemplazaron búsquedas globales repetidas por índices por oración y por ID de acontecimiento para pronombres, citas, hablantes, fragmentos causales, menciones y relaciones temporales.
- **Complejidad:** asignación de evidencias a oraciones mediante búsqueda binaria sobre spans ordenados; consulta de los expedientes mediante mapas por oración/evento. Se conserva orden fuente estable y se rechazan spans de oración solapados.
- **Regresión añadida:** documento sintético original con 300 acontecimientos y comprobación de orden/encadenamiento de lectura.
- **Validación previa del diseño:** el commit `2432a8ba11c2c115638ecdc5d09a13e2f15f5e7a` pasó Área 3 CI #47438924458 con Type-check/build y 2.658/2.658 pruebas; esta optimización es un incremento nuevo y requiere su propia CI.
- **Próximos pasos:** validar type-check/build/suite, comprobar las dos integraciones cross-area y registrar sus estados terminales; después continuar con párrafos/escenas y referencias de discurso indirecto.


## 2026-12-04 — bloques estructurales del documento

- **Implementación:** la lectura contextual conserva bloques delimitados por líneas en blanco o separadores Unicode U+2029; los saltos simples permanecen dentro del bloque.
- **Integración:** cada expediente de acontecimiento incorpora blockId y evidencia literal del bloque. El informe documental publica bloques con IDs, ordinal, offsets, separación de origen, acontecimientos y oraciones asociados.
- **Cautela:** el estado es candidato estructural; no se afirma que el bloque sea un párrafo semántico, capítulo o escena. No se deduce estructura solo de un salto simple de línea.
- **Pruebas:** dos separaciones explícitas con saltos simples internos; y documento sin separador vacío que permanece en un único bloque.
- **Validación:** pendiente de CI del commit de esta fase.


### Corrección del fixture de bloques estructurales — 2026-12-04

- Primera ejecución: Área 3 workflow #47439594955 pasó Type-check y 2.660/2.661 pruebas; falló únicamente la prueba de dos bloques.
- Causa demostrada: el fixture codificó las dos barras invertidas y la letra n (\\\\n) dentro del texto de prueba; no insertó saltos de línea reales. El analizador recibió un solo bloque, de acuerdo con su entrada.
- Corrección: los fixtures y expectativas ahora usan escapes JavaScript de salto real (\\n) para materializar líneas nuevas al ejecutarse. La regla del analizador no se cambia.
- Segunda prueba: el caso sin línea en blanco ya había pasado y permanece igual en intención; se ajusta su entrada para contener un único salto simple real.
- Estado: commit correctivo; nueva CI pendiente.


## 2026-12-04 — validación técnica de lectura contextual y bloques estructurales

- **HEAD validado:** `11d52474fc9fca7277a5decbfaefaeca18b1f570`.
- **Área 3 CI:** workflow [#47439817460](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817460) SUCCESS; TypeScript type-check, build y **2.661/2.661 pruebas PASS**, 0 fallos, 0 omitidas. Incluye regresión de 300 acontecimientos, bloques separados por línea en blanco/U+2029 y texto con saltos simples.
- **Integración Área 2→3:** workflow [#47439817511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817511) SUCCESS. Área 2: **1.235/1.235 pruebas**; Área 3: **2.661/2.661**; integración real productor/consumidor: **16/16**. Todas con 0 fallos y 0 omitidas.
- **Integración transversal 1→2→3:** workflow [#47439817538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817538) todavía `in_progress` en la última consulta. Ya completó con success las compilaciones independientes de Áreas 1, 2 y 3, auditoría de 30 paquetes lingüísticos propios, muestras base de 30 idiomas, ingesta de recursos originales locales y análisis de borradores sintéticos en 30 idiomas. La suite de Área 1 está success; la suite de Área 2 seguía `in_progress`. No declarar el workflow transversal terminado.
- **Controles de política:** DATA-101, DATA-110, exportación/publicación DATA-149 y auditoría de solapamiento de corpus externo figuran `skipped`; no se descargó ni incorporó material externo. El intake privado propio, la auditoría de disponibilidad/integridad y la auditoría de calidad/duplicados de originales locales terminaron en success.
- **Alcance de la entrega:** el motor genera expedientes contextuales por acontecimiento con evidencia UTF-16, cita/hablante candidato, referencias pronominales, coapariciones, relaciones temporales y fragmentos causales; además asigna bloque estructural candidato. La separación de orden textual/tiempo narrativo, coaparición/identidad y conector/causalidad permanece explícita.
- **Aceptación lingüística:** sin cambios; COMPRENSIÓN-30 permanece en **0/30 idiomas base y 0/97 variantes aceptados lingüísticamente**. Las 2.661 pruebas, el análisis sintético de 30 códigos y las 16 integraciones no sustituyen documentos humanos originales, revisión nativa, doble anotación ni adjudicación.
- **Próximos pasos priorizados:**
  1. Consultar el resultado terminal de la integración transversal #47439817538; registrar su resultado y posibles fallos.
  2. Conectar los DTOs semánticos revisados de Área 2 para anáforas/catáforas, discurso indirecto, participantes y papeles de predicado, preservando estados ambiguos.
  3. Añadir contexto de escena y referencia interdocumental mediante IDs explícitos y revisión de identidad; no inferir uniones por nombre o cercanía.
  4. Recibir originales propios con derechos/procedencia y revisores nativos por variante; ejecutar doble anotación y adjudicación.
  5. Mantener 0/30 y 0/97 hasta superar todas las puertas gold.


## 2026-12-04 — COMPRENSIÓN-30: integración de conocimiento/memoria en expedientes de acontecimiento

- **Brecha:** las trayectorias longitudinales de conocimiento y memoria ya se consolidaban a nivel de proyecto, pero los expedientes individuales de acontecimiento no exponían las observaciones anotadas en su propio span documental.
- **Implementación:** `narrative-event-interpretation-synthesis.ts` acepta opcionalmente `characterKnowledgeContext`. Para cada acontecimiento selecciona entradas de `evolution.tracks` solo si `documentId`, `revision` coinciden y el span de evidencia de la entrada queda íntegramente contenido en la evidencia del acontecimiento.
- **Campos conservados:** `entryId`, dominio knowledge/memory, grupo de continuidad, personaje, item, timeline, orden documental y cronológico, clase de evento, clase epistemológica/origen, estado de fuente, estado de secuencia y procedencia `sourceEventId/sourceRelation` cuando existen.
- **Controles:** proyecto distinto rechazado; evidencia de otra revisión/documento excluida; ambigüedad y empate producen señales explícitas; `sourceEventId` no se añade a enlaces causales.
- **Pruebas sintéticas:** asociación positiva de conocimiento/memoria, exclusión por documento/revisión, no creación de causalidad y rechazo de proyecto ajeno.
- **Límite interpretativo:** compartir span no demuestra que el personaje conozca, comprenda, acepte o recuerde realmente la información; la síntesis refleja únicamente anotaciones de origen. Tampoco establece causalidad del conocimiento sobre el acontecimiento.
- **Validación:** pendiente de CI del commit de este incremento; no declarar aprobación hasta revisar TypeScript, build y suite completa.
- **Siguiente paso:** enlazar referencias indirectas y decisiones posteriores con IDs explícitos de acontecimiento/personaje, conservando candidatos múltiples y sin inferir causalidad por proximidad.


### Validación técnica — integración de conocimiento/memoria en expedientes (2026-12-04)

- **CI Área 3:** workflow [#47446481662](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446481662) SUCCESS. TypeScript type-check y build correctos; suite completa **2.667/2.667 PASS**, 0 fallos. Las pruebas nuevas `projects knowledge and memory observations only into exact containing event evidence` y `rejects character knowledge context from another project` terminaron PASS.
- **Incidencias corregidas:** la primera ejecución falló por secuencias `\\n` literales introducidas en el fuente; se reemplazaron por saltos de línea reales y se completó el contrato de entrada y los contadores que faltaban. El fixture negativo de documento ajeno se corrigió después para usar `chapter-3` y no compartir el documento del segundo acontecimiento.
- **Commits de implementación/prueba:** `ef3737d6b8a8cdf8f4773a682dec5fa7287a2e74`, `fea2b5033cfdd27e7482aba8bd619be2fb2ca587`, correcciones `d7c2fcc5642b709a8ba7244de1a901b0d638d6f5`, `aa176cfff1075139f117a442beb663fde52a644a` y `e7ce077a60ae662a7ccd1f2db8bb2c19e9519ac2`.
- **Integración Área 2→3:** workflow [#47446481633](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446481633) `in_progress` en la última consulta; no declarado aprobado. Workflow transversal #47446481697 cancelado, no aprobado.
- **Alcance de la validación:** la CI confirma contratos y pruebas sintéticas; no acredita calidad interpretativa humana ni aceptación lingüística de COMPRENSIÓN-30.


### Incidencia de CI en HEAD posterior — 2026-12-04

- Después de validar el incremento de COMPRENSIÓN-30 en `e7ce077a60ae662a7ccd1f2db8bb2c19e9519ac2`, el HEAD compartido recibió otros cambios en `3/src/multilingual-morphosyntax-candidate-analysis.ts` y `3/src/index.ts`.
- La CI de Área 3 sobre `9e8f440246fb44f76753a11809e4d77d74c34f14`, workflow #47446746139, falló en `npm run typecheck` con TS2339: `DialogueAttributionCandidate` no expone `evidence` en líneas 510–511 del nuevo módulo. No se atribuye este fallo a la síntesis de conocimiento/memoria, cuyo commit de prueba previo pasó type-check, build y 2.667 tests.
- Integración Área 2→3 #47446746084 y transversal #47446746079 fueron canceladas por pushes posteriores; no declarar aprobaciones.
- **Acción pendiente:** corregir/validar el nuevo módulo de morfosintaxis y ejecutar nuevamente CI sobre el HEAD final; después repetir integraciones canceladas.



### COMPRENSIÓN-30 — integración de cadenas de referencia indirecta (2026-12-04)

- Se amplió narrative-event-interpretation-synthesis.ts con entrada opcional referenceChainContext de tipo NarrativeReferenceChainContextReport.
- Cada claim enlazado se proyecta únicamente si la evidencia del endpoint que coincide con el contexto referencial tiene proyecto, documento y revisión iguales a los del acontecimiento y su span completo queda dentro del span del acontecimiento. La evidencia del endpoint relacionado se conserva para auditoría, pero no crea otro enlace por proximidad.
- El expediente conserva finding, entidad candidata, claim/annotation, relationKind, estado upstream, endpoint coincidente, estado de continuidad, endpoint relacionado, evidencia de ambos extremos, relación documental y estado not-confirmed.
- Las anotaciones ambiguas producen indirect-reference-annotation-ambiguous; los conflictos de identidad producen indirect-reference-identity-conflict. No se infiere correferencia, identidad, causalidad ni veracidad.
- Se añadieron pruebas sintéticas para asociación exacta, exclusión de otro acontecimiento, ambigüedad, conflicto de identidad y proyecto distinto.
- **Validación observada:** workflow Área 3 #47448088383 SUCCESS en commit 626cd99c52e1729d4da37848c932bd8bd978e8d0; type-check y build correctos; suite 2.679 PASS, 0 FAIL. Los dos tests nuevos terminaron PASS.
- **Correcciones durante CI:** se corrigió el cierre de tipo de la lista Readonly en el expediente; un error inicial de type-check quedó resuelto. La corrección del narrowing de metadatos de revisión en multilingual-pragmatic-figurative-candidate-analysis.ts fue incorporada en commit concurrente 626cd99... y quedó cubierta por la CI exitosa.
- **Restricción de fase:** conforme a 3/docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md, Fase 1 precede a Fases 2 y 3. 1/data/own-language-packs/README.md registra 0/30 paquetes READY_OFFLINE, 60/1.358 pares familia-variante íntegros y cero aprobados. El inventario de Carpeta 2 registra 3.076 escritos originales asistidos por IA, no humanos ni gold. Por tanto, este avance es una mejora de componente aislada; no se seguirá ampliando la ejecución de Fase 3 ni se declarará interpretación 30/30 hasta cerrar las puertas previas.


### Recuperación de CI Área 3 — 2026-12-04

- Una ejecución posterior detectó TS2322 en `multilingual-contextual-lexical-sense-analysis.ts`: el array de dimensiones de revisión se infería como `string[]` y no satisfacía la unión literal del contrato.
- Corrección: se conserva la lista como tupla literal mediante `as const`. Commit `5bb5b04b14df0e7ff57d95b488a7224d95aa4727`.
- **Validación:** workflow Área 3 #47448664442 SUCCESS; type-check, build y **2.679/2.679 PASS**, 0 fallos. El cambio de continuidad referencial y sus dos pruebas permanecen incluidos y pasan.
- La integración Área 2→3 y la transversal deben revisarse por separado; no inferir aprobación a partir de Área 3.


### 2026-12-04 — COMPRENSIÓN-30: arcos de personaje integrados en expedientes de acontecimiento

- Código: `3/src/narrative-event-interpretation-synthesis.ts` acepta `characterArcs` y proyecta entradas `decision`, `state-change` y `consequence` al expediente de su `eventId`.
- Integridad: además de proyecto, documento y revisión, se verifica que el fragmento de evidencia de la anotación esté dentro del fragmento del acontecimiento y que ambos textos coincidan exactamente en el desplazamiento relativo. Los eventos ajenos, documentos/revisiones distintos y fragmentos fuera de span se excluyen.
- Trazabilidad: se conservan annotationId, characterId, kind, chronologyOrder, timelineId, status, relationStatus, relatedAnnotationIds, descripción opcional y evidencia. Se añaden contadores de cobertura y ambigüedad.
- Pruebas: casos positivos para decisión/cambio/consecuencia en dos acontecimientos y negativos para documento distinto y evidencia ajena al span.
- Commits de implementación/prueba: `bb3d51d4c22ea22764d61c990ddff4fe70e51e10` y `c5413e888aede978fb714f92e6bb20b6f73b4135`.
- Investigación externa: LitBank (`dbamman/litbank`) declara CC BY 4.0 y aporta anotaciones literarias de entidades, eventos, correferencia y atribución de diálogo (~210.532 tokens, inglés). Su uso requiere atribución y auditoría de los derechos de los textos fuente por elemento/jurisdicción. GLUCOSE declara CC BY-NC 4.0; queda en cuarentena hasta verificar compatibilidad no comercial.
- Decisión de flujo: las tres áreas se desarrollan simultáneamente; los gates no deben paralizar tareas independientes. Se actualizó la prioridad operativa para reflejar esta instrucción.
- CI Área 3: run `47450452788` en ejecución al iniciar la documentación; resultado pendiente. Integración Área 2→3 #47450452796 pendiente y transversal #47450452787 en ejecución; no declararlas aprobadas.


### 2026-12-04 — incorporación de muestra LitBank CC BY 4.0 y evaluador de integridad

- Se fijó la fuente oficial LitBank al commit `3e50db0ffc033d7ccbb94f4d88f6b99210328ed8` y se incorporó la muestra de *Alice's Adventures in Wonderland* en `3/data/external-litbank/alice/` con atribución y enlace CC BY 4.0.
- Se almacenaron texto y cuatro capas de anotación: correferencia, entidades, eventos y citas/atribución. El manifiesto `3/data/external-litbank/manifest.json` registra commit, licencia, jurisdicciones revisadas, conteos, rutas y Git blob SHAs.
- Conteos observados: 452 spans de correferencia, 75 spans de entidades, 93 spans de eventos; 19 citas y 19 atribuciones de hablante. Las spans de las tres capas textuales coinciden con offsets/superficies del texto; el test automatizado reproduce estas comprobaciones.
- Se añadió `3/scripts/evaluate-litbank-sample.mjs`, prueba `3/tests/litbank-external-evaluation.test.mjs` y comando `npm run eval:litbank`.
- CI Área 3 #47450744032 SUCCESS, TypeScript y build correctos, 2.695/2.695 PASS, 0 fallos. La prueba LitBank aparece como subtest 471 y terminó PASS.
- La política de propietario `PROJECT_PERMISSIONS.md` se actualizó el 2026-12-04: permite expresamente descargar, almacenar, procesar, entrenar y evaluar con material externo cuando los derechos/licencias cubran cada operación; los pipelines genéricos sin manifiesto compatible siguen bloqueados por seguridad. No se vuelve a pedir permiso general.
- Siguiente trabajo: adaptar etiquetas gold a contratos internos y medir precisión/recobrado/F1; ampliar fuentes autorizadas a otros idiomas. Este piloto no equivale a 30/30 ni a una evaluación completa de comprensión contextual.


### 2026-12-05 — COMPRENSIÓN-30: contexto previo de conocimiento/memoria en decisiones

- Cambio en `narrative-event-interpretation-synthesis.ts`: las entradas `decision` de arcos de personaje incluyen `precedingKnowledgeContext` con observaciones previas del mismo personaje/timeline/documento/revisión y cronología anterior.
- La proyección ordena por cronología/ID, conserva evidencia y estado de cada observación, y marca como `review-required` cualquier fuente ambigua o empate de secuencia. Se añade señal y contadores para revisar contexto epistemológico.
- La prueba verifica inclusión de conocimiento previo apoyado y memoria ambigua; excluye conocimiento posterior, otra persona, timeline y documento. La limitación explícita evita convertir antecedente temporal en motivo o causa.
- CI Área 3 #47452298438: success, 2.702/2.702 tests, type-check/build aprobados.
- La muestra LitBank se centralizó en Área 2 y el evaluador de Área 3 ahora lee desde `2/data/external-litbank/`; auditoría de procedencia/bytes de Área 2 #47452257085 success.


### 2026-12-05 — decisiones contextualizadas por diálogo y consecuencias causales

- Se añadió `precedingDialogueContext` a decisiones: recoge turnos anteriores del mismo personaje participante en el mismo timeline/documento/revisión, ordenados por offset. Se conservan ambigüedades y se exige revisión cuando la atribución no es única/apoyada.
- Se añadió `characterDecisionConsequenceLinks`: requiere referencia explícita de la anotación de decisión a una anotación de consecuencia, mismo personaje/timeline y evidencia destino exacta dentro del evento destino.
- La causalidad solo se etiqueta desde una arista explícita causa→efecto entre los dos eventos; si no existe, se conserva `no-explicit-causal-edge`. No se convierte relación narrativa ni precedencia temporal en causalidad.
- CI Área 3 #47453097610 success: 2.702/2.702 PASS, 0 fallos; type-check/build aprobados.
- Se documentó como siguiente frente el benchmark de preguntas/respuestas sobre narrativas completas; candidatos con licencias inciertas no se importan.


## 2026-12-04 — COMPRENSIÓN-30: aislamiento de turnos de diálogo por acontecimiento

- Se corrigió `multilingual-document-reading-context.ts`: antes, cada expediente de acontecimiento recibía todos los candidatos de hablante de su oración, aunque el candidato correspondiera a otro verbo de habla o a otra cita.
- Ahora cada candidato de hablante se incorpora únicamente cuando coinciden **ambas anclas** con las señales del acontecimiento: evidencia del verbo de habla y evidencia de la intervención citada. No se resuelve automáticamente la identidad del hablante; se conservan los estados candidato/ambiguo.
- Se añadió una regresión de dos turnos en una misma oración que separa dos acontecimientos y comprueba que ningún expediente hereda candidatos del otro turno.
- Archivos funcionales: `3/src/multilingual-document-reading-context.ts`; prueba: `3/tests/multilingual-document-reading-context.test.mjs`.
- Commits: implementación `09e777c79945fd870a4cb93bf21f01ada26f3e4e`; prueba `4aafe7f4cd69bcb001f7295822c99785671891d7`.
- Estado de validación al registrar: CI del cambio aún no confirmada. No declarar pruebas aprobadas hasta consultar el workflow del commit de prueba.
- Alcance: mejora la separación de turnos y la atribución contextual candidata; no demuestra comprensión semántica, sintaxis completa ni validación humana.
- Próximos pasos: (1) ejecutar y corregir type-check/build/suite; (2) ampliar pruebas con discurso indirecto, incisos y citas anidadas; (3) comprobar integración del expediente por acontecimiento con arcos de personaje y continuidad interdocumental; (4) medir ambigüedad y abstención sin convertir coocurrencia en identidad.

## 2026-12-04 — corrección de tipado tras CI de lectura contextual

- La primera ejecución de Área 3 sobre la prueba de aislamiento de turnos (#47456791109, commit 4aafe7f4) falló en TypeScript: los callbacks de filtrado/mapa heredaron parámetros implícitos any desde la forma de los candidatos.
- Se corrigió sin debilitar el modo estricto: importación explícita de NarrativeSignal y anotaciones de TextEvidence[] en las anclas de verbo de habla/cita.
- Commit correctivo: cee2873ffddb52dea836e06c043249e877cec1ea.
- En esa ejecución, build y suite no llegaron a ejecutarse porque el type-check falló. El nuevo commit correctivo aún requiere CI completa; no se cuenta como aprobado.
- Próximo paso inmediato: obtener type-check/build/suite verde; si aparece un fallo de fixture o de comportamiento, corregirlo y volver a ejecutar. Después ampliar casos de discurso indirecto, incisos y citas anidadas.

## COMPRENSIÓN-30 — citas sin atribución visible para revisión (2026-12-04)

- `src/multilingual-document-reading-context.ts`: el expediente ahora emite `quoted-dialogue-speaker-unresolved` cuando una cita no tiene ningún candidato de hablante con evidencia superpuesta; el conteo `eventsWithUnattributedQuotedDialogue` hace visible el volumen de expedientes que requieren revisión.
- Regresión sintética original en `tests/multilingual-document-reading-context.test.mjs`: cita presente, cero candidatos de hablante y señal explícita de revisión.
- Commits: `55a242548cd186094caf74ca59c9b1b36d062b61` (código), `dbe5481b49d4bfa3fe97e9433956848f3dedc929` (prueba).
- La mejora no atribuye automáticamente el diálogo ni interpreta intención; expone una ausencia de evidencia para revisión humana. CI de este nuevo incremento pendiente.
- Próximo: validar type-check/build/suite; ampliar regresiones para discurso indirecto, incisos y citas anidadas; medir falsos positivos/abstenciones por idioma.

### CI — citas sin candidato de hablante (2026-12-04)

- Área 3 workflow #47457581676: **SUCCESS**; Type-check aprobado y paso combinado de build + pruebas automatizadas aprobado.
- Validación correspondiente al commit de prueba `dbe5481b49d4bfa3fe97e9433956848f3dedc929`; la actualización documental posterior no altera el código validado.
- Se confirma el incremento técnico de señalización de citas no atribuidas; no confirma la identidad del hablante ni aceptación humana/gold.

## COMPRENSIÓN-30 — aislamiento de citas entre acontecimientos de una oración (2026-12-04)

- Corrección funcional: `multilingual-document-reading-context.ts` ya no copia todas las citas indexadas por oración a cada expediente de acontecimiento. Cada expediente conserva solo citas que se solapan con sus propias señales de diálogo.
- Riesgo corregido: en una oración con dos turnos, un expediente podía heredar la cita del otro y generar una falsa señal de hablante no atribuido.
- Regresión ampliada en `tests/multilingual-document-reading-context.test.mjs`: cada uno de los dos expedientes debe contener exactamente su propia cita y no heredar la alerta del turno vecino.
- Commits: código `93f60e197511e1bbc767dba52e33c1e2d349f652`; prueba `5846c89b5e9198e96a02c73087baab9efba25da2`. CI de este nuevo incremento pendiente.
- La asociación depende de spans de señal existentes; no resuelve sintaxis, identidad ni atribución semántica completa.

## COMPRENSIÓN-30 — atribución de diálogo discriminada por turno (2026-12-04)

- Hallazgo: narrative-dialogue-speaker-candidates.ts marcaba como ambiguos todos los candidatos de una oración con más de un verbo, cita o mención, aunque cada cita tuviera una combinación textual claramente más próxima.
- Cambio funcional: se agrupan combinaciones compatibles por cita, se prioriza la combinación de menor distancia textual entre mención, verbo de habla y cita, y se conservan como ambiguos los empates entre atribuciones igualmente próximas. Toda salida sigue not-confirmed; la distancia es una heurística, no análisis sintáctico ni prueba de identidad.
- Pruebas añadidas/ajustadas: dos turnos Ana/Luis en una misma oración deben quedar vinculados a sus respectivas citas; dos atribuciones con igual evidencia/distancia para una cita deben seguir ambiguas.
- Commits: implementación e99c859e54b8d12eca451632c3ff522eb9612181; regresión principal 5162362c1f34950ba4424f3ba0c712f8ca1ad2b0; regresión de empate bfbe0bdbf2c8a4ad1249ba8dfe7c57a84f13fbae.
- Validación pendiente: todavía no aparece workflow asociado al commit final; no declarar este incremento aprobado hasta ejecutar type-check/build/tests en CI.
- Integración transversal previa 47457882853: type-check/build independientes de carpetas 2 y 3 aprobados; suite de carpeta 3 aprobada; integración real 2→3 aprobada. La suite de carpeta 2 falló. Los pasos de adquisición/exportación de corpus quedaron omitidos; la auditoría de corpus externo retirada por política también quedó omitida. El detalle del log del fallo no estuvo disponible en la consulta, por lo que la causa raíz sigue sin determinar.
- CI de la corrección de lectura contextual 47457883023: SUCCESS, Type-check y build/pruebas de Área 3 aprobados.
- Próximos pasos: (1) conseguir el log y aislar el fallo de la suite de Área 2 sin relajar controles; (2) validar esta nueva heurística de hablantes en CI; (3) probar incisos, citas anidadas, discurso indirecto y estructuras con verbo pospuesto; (4) evaluar falsos enlaces por idioma antes de ampliar el alcance.
### Validación CI — atribución de hablantes por turno (2026-12-05)

- Área 3 workflow #47458230075: SUCCESS. Type-check aprobado; compilación y suite completa aprobadas: 2.711/2.711 tests, 0 fallos.
- La validación corresponde al código y pruebas funcionales introducidos en commits e99c859e54b8d12eca451632c3ff522eb9612181, 5162362c1f34950ba4424f3ba0c712f8ca1ad2b0 y bfbe0bdbf2c8a4ad1249ba8dfe7c57a84f13fbae. Una actualización posterior solo renombra el test para reflejar el comportamiento nuevo.
- Se confirma la mejora heurística de separar candidatos por cita y conservar empates ambiguos. No confirma sintaxis, identidad ni atribución humana.
### 2026-12-05 — COMPRENSIÓN-30: validar candidatos de antecedente antes de cruzarlos con diálogo

- Hallazgo: compareDialogueSpeakerWithPronounCandidates consumía referencias pronominales tipadas, pero su API pública no revalidaba que candidateStatus coincidiera con el número de candidatos ni que la evidencia de cada antecedente correspondiera a su forma, distancia y posición literal.
- Cambio: ahora valida estados single-candidate/ambiguous/unresolved contra cardinalidad; exige IDs de personaje únicos, evidencia exacta del snapshot, forma literal coincidente, antecedente anterior al pronombre y distancia UTF-16 exacta. Rechaza datos incoherentes antes de cruzarlos con candidatos de hablante.
- Regresiones: contradicción de cardinalidad para los tres estados y evidencia con forma, distancia o posición alteradas.
- Commits: código cbad0357a25909261056c5bf14f056e26f9ca9dc; pruebas 064ae992a9f002b24d9ac098003a5421e0188ec2. CI pendiente.
### Diagnóstico y corrección de regresiones — validación de antecedentes (2026-12-05)

- Primera CI del cambio `cbad0357a25909261056c5bf14f056e26f9ca9dc` / `064ae992a9f002b24d9ac098003a5421e0188ec2`: TypeScript aprobado; suite 2.713 tests con 2.709 PASS y 4 FAIL.
- Causa: dos fixtures legacy no respetaban la distancia UTF-16 real (uno declaraba distancia 0 entre «Marta» y «Yo»); el caso «pronombre fuera de la cita» usaba un span superpuesto con el antecedente; y el test trataba incorrectamente unresolved + cero candidatos como entrada inválida.
- Correcciones de fixtures: `b7ded365a1891d0c215d08cacca851f02bf7d3e3` y `986ce1fc98de221361dba8ea3e34dc1258717cf8`. Ahora el caso externo al diálogo usa una aparición posterior del pronombre con distancia exacta; unresolved sin candidatos se conserva como válido y no atribuido; fixture de proyecto calcula distancia real.
- Nueva CI Área 3 #47458839475 y Área 2→3 #47458845124 / transversal #47458845101: pendientes al registrar esta entrada. No declarar aprobado hasta ver resultados.
### Hallazgo adicional — referencias pronominales unresolved no deben cruzarse (2026-12-05)

- En la segunda CI se detectó un comportamiento funcional adicional: el comparador generaba una coincidencia con el hablante aunque la referencia estuviera marcada unresolved y no tuviera ningún antecedente candidato. Eso podía convertir la mera presencia de una cita en una falsa concordancia de antecedente.
- Corrección: las referencias con candidateStatus unresolved ya no participan en el cruce con hablantes; permanecen unmatched y sin atribución. Se corrigió además el fixture del pronombre fuera de cita para que el span incluya exactamente el token, sin puntuación.
- Commits: código 4504c6af2790ff76bac784e063106a366e4eac00; prueba 03b43ea8cf74bb4aeb3c8640970db96b80e0597c. CI #47458977496 pendiente.
### CI aprobada — referencias pronominales y contexto de hablantes (2026-12-05)

- Área 3 workflow #47459014474: SUCCESS; TypeScript y build/pruebas aprobados para el cambio que excluye referencias unresolved del cruce con hablantes.
- Integración Área 2→3 workflow #47459014560: SUCCESS; builds independientes de Área 2 y Área 3, suite completa de Área 2, auditorías de intake/originales, suite completa de Área 3 e integración real 2→3 aprobadas.
- Pasos de adquisición DATA-101/DATA-110, exportación DATA-149 y auditoría de corpus externo permanecieron skipped conforme a la política vigente; no se adquirió ni incorporó corpus externo.
- La corrección DATA-30 de la aserción hyparquet quedó validada por la suite Área 2 en el workflow de integración. Los cambios de comprensión conservan el estado not-confirmed y no elevan candidatos a identidades confirmadas.
## 2026-12-05 — COMPRENSIÓN-30: precisión de spans contextuales y cierre de regresiones RUNTIME-30

- **Commit de implementación:** `1101bda609d5508087dc54f6b334ec34ec1a5643` — `fix(area-3): prefer exact pragmatic markers within sentence`.
- El localizador de marcadores pragmáticos ahora prioriza una coincidencia con límites de token observados dentro de la misma oración frente a coincidencias por subcadena en esa oración. Corrige el caso indonesio en el que el marcador independiente `Ya` también coincidía dentro de `saya`; conserva la búsqueda por subcadena cuando no existe una coincidencia completa en esa oración.
- La prueba contextual de hindi ahora deriva el estado de límite de la evidencia realmente localizada (caracteres anteriores/posteriores al span), en vez de asumir que todo idioma habilitado para búsqueda flexible produjo necesariamente una subcadena.
- **Área 3 #47464515305:** SUCCESS; type-check y suite completa **2.718/2.718 PASS**, cero fallos. La repetición sobre HEAD documental posterior #47464659145 también terminó SUCCESS con **2.718/2.718 PASS**.
- **Área 2→3 #47464515329:** SUCCESS; builds de las áreas 2/3, suites, auditorías de intake/originales y pruebas reales de integración productor-consumidor PASS.
- La corrección concurrente de cuarentena de evaluadores externos (commits `3a0b671e0b454fd712909f616df5b8d3acbdf69b` y `fc10a9dc2d219345b3af46bb4e523fbdd75d9f81`) mantiene LitBank/StorySparkQA bloqueados antes de leer los datos históricos.
- **Estado histórico del 2026-12-05, supersedido en cuanto a corpus externos el 2026-12-06:** no se elevaron borradores a gold ni se marcaron idiomas como validados por hablantes. En aquella ejecución, los entrypoints LitBank/StorySparkQA estaban bloqueados bajo la interpretación reference-only entonces aplicada. Ese bloqueo general fue corregido; solo sigue en cuarentena el lote histórico concreto de 29 archivos. No inferir que corpus externos nuevos están prohibidos.
- En la última consulta, la integración global de las tres áreas #47464515387 seguía ejecutando las suites; los workflows nuevos disparados por el commit documental #84a08bd6 también estaban en curso. No declarar esos gates globales aprobados hasta verificar su conclusión.

2026-12-05 — narrative-knowledge-transmission ahora aísla por scopedCharacterId adquisiciones de grupos identity-conflict/unlinked; solo reviewed-continuity comparte historial epistemológico entre documentos. Dos regresiones añadidas. Commits: 190d4ad, 5b876d2; índice 646bea5. Typecheck/build/CI pendientes.

2026-12-05 — CI independiente de Área 3 #47479062799 en commit f7e785e: type-check, build y suite automática success. Incluye el fix de knowledge-transmission y las dos regresiones de identidad en conflicto. Integración transversal posterior pendiente.

2026-12-05 — COMPRENSIÓN-30: synthesizeNarrativeEventInterpretation incorpora contexto de conocimiento/memoria previo entre documentos cuando se aportan documentOrders editoriales exactos y characterContinuityBindings con estado reviewed-continuity. Sin ambos requisitos, no fusiona identidades ni proyecta observaciones de otros documentos. Distingue earlier-ordered-cross-document-observation de contexto del mismo documento, conserva ambigüedad/empates como review-required, expone continuityGroupId y contabiliza crossDocumentPrecedingKnowledgeContextEntries. Se añadieron regresiones para orden, identidad conflictiva, observaciones posteriores y contexto ambiguo. Área 3 CI #47480803152: SUCCESS. Integración Área 2→3 #47480803122 y transversal #47480803157: SUCCESS, incluidas las suites completas y pruebas reales de integración.

## 2026-12-05 — evolución epistemológica, rechazo y aislamiento de identidades

- `character-knowledge-audit.ts`: se añadió la señal `relied-on-after-rejection`. Detecta uso relied-on posterior a un rechazo explícito cuando no existe readquisición/corrección posterior y no hay un empate intermedio que impida ordenar la secuencia.
- `character-knowledge-finding-adapter.ts`: convierte esa señal en hallazgo editorial candidato de continuidad, severidad moderate, conservando evidencia del uso y del rechazo.
- Se añadieron regresiones para rechazo seguido de uso, readquisición, corrección y barreras de cronología ambigua; además, prueba de conversión al hallazgo editorial.
- `narrative-character-knowledge-evolution.ts`: las secuencias de conocimiento y memoria en grupos `identity-conflict` se particionan por personaje documental exacto, evitando mezclar conocimiento de identidades no resueltas.
- Se añadió prueba con dos personajes de un mismo grupo en conflicto que comparten knowledgeId, timeline y orden: deben producir tracks separados.
- Commits: `93952611`, `50422f2a`, `2e79d8d8`, `f0caeed2`, `40c13f29`, `71938b91`.
- CI de Área 3 y DATA-30→COMPRENSIÓN-30 para `71938b91`: en ejecución al registrar esta entrada; el type-check del cambio previo ya había pasado, pero no se atribuye todavía PASS a la nueva suite.
- Límite: las señales siguen basadas en anotaciones explícitas y evidencia exacta; no se afirma que el motor infiera estados mentales directamente del texto ni que alcance comprensión humana completa.


## COMPRENSIÓN-30 — límite de cadenas de transmisión de conocimiento (2026-12-05)

- `src/character-knowledge-audit.ts` exporta `MAX_CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LENGTH = 32` y rechaza cadenas declaradas mayores con `RangeError`; no las trunca.
- Se mantiene la validación de mínimo de dos fuentes, fuente inmediata coincidente, IDs válidos y ausencia de ciclos.
- Regresión añadida para una cadena de 33 fuentes; especificación: `docs/CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LIMIT.md`.
- Commits: `488b6506` (implementación), `6ee01035` (prueba), `b0f684a5` (documentación).
- CI del nuevo HEAD pendiente de observación; no se declara validado hasta ver type-check, build y suite.
- La cadena es procedencia declarada, no prueba de transmisión ni de verdad. Solo se usan datos sintéticos propios.


## COMPRENSIÓN-30 — optimización de cronología de fuentes (2026-12-05)

- Se precalcula una sola vez la primera adquisición por grupo de emisor/conocimiento/línea temporal; el cotejo de receptores consulta un mapa en vez de filtrar repetidamente todos los eventos de la fuente.
- Se conserva la semántica anterior para empates: adquisición del emisor anterior o empatada no se marca; primera adquisición posterior sí se marca, incluso si varias adquisiciones futuras están empatadas.
- Regresión añadida para empate futuro. Commits: `962ec3ec`, `36663119`, `9151f6c8`.
- CI pendiente para el HEAD con la prueba nueva.

## COMPRENSIÓN-30 — índice de contención diálogo–acontecimiento (2026-12-05)

- `narrative-event-dialogue-bridge.ts` deja de recorrer todos los acontecimientos por cada turno. Agrupa spans por documento/revisión, ordena por inicio y precalcula máximos de fin; cada turno usa búsqueda binaria y poda de spans que no pueden contenerlo.
- Se conserva la regla semántica: solo contiene si el acontecimiento cubre el span completo del turno en el mismo documento y revisión; coincidencias múltiples siguen ambiguas y no se infieren causalidad, comprensión del destinatario ni identidad del hablante.
- Regresión sintética de 1.200 documentos/acontecimientos/turnos con coincidencia individual; no incorpora corpus externo.
- Commits: implementación `b7aff87e`, prueba `75e097c4`. Validación CI del HEAD posterior pendiente; no declarar aprobado hasta completar los workflows.

## COMPRENSIÓN-30 — normalización estricta de identidades conversacionales (2026-12-05)

- `character-dialogue-audit.ts` ahora rechaza identificadores con espacios exteriores en utteranceId, speakerId, recipientId, timelineId, informationId y linkedQuestionId. Evita que referencias visualmente equivalentes se traten como IDs diferentes en los enlaces pregunta–respuesta y en el seguimiento de información.
- Se añadió una regresión que cubre las seis clases de identificador. No se normalizan silenciosamente IDs ni se reescribe evidencia de origen.
- Commits: `6aa570e9` (implementación), `7dbe6d6d` (regresión). CI del nuevo HEAD pendiente.


## 2026-12-05 — constructor de orden editorial global de documentos

**Objetivo:** habilitar la comparación longitudinal entre capítulos con un orden editorial explícito y auditable, sin confundirlo con la cronología interna de la historia.

**Implementación**
- Nuevo `src/narrative-work-document-order.ts`: valida inventario, revisiones, IDs, orden editorial único y cobertura completa/parcial.
- Nueva prueba `tests/narrative-work-document-order.test.mjs`: siete grupos de escenarios positivos/negativos y límites.
- Nueva documentación `docs/ORDEN_EDITORIAL_GLOBAL_DOCUMENTOS.md`.
- Exportación pública añadida a `src/index.ts`.

**Decisiones**
- No inferir orden desde títulos, IDs, nombres de archivo, fechas ni orden de entrada.
- No asignar automáticamente posición a documentos ausentes.
- Mantener separadas la secuencia editorial y las líneas temporales/cronologías diegéticas.
- No añadir dependencias ni datos externos.

**Commits**
- Código: `6f55fd7b31d229255134a0b99cfd18f8b643a895`.
- Pruebas: `ba1cc88452a38346a36dd214ef4bec5fd3d39c1d`.
- Documentación: `8f53596cc2006e272518ab27d95c91470446e3f6`.
- Exportación: `a772b626ec33220d0778e2f5d7a83d9dc6b6fc06`.

**Verificación:** CI pendiente de observación; no se afirma que typecheck/build/tests hayan pasado. La integración con consumidores de conocimiento/síntesis sigue pendiente.

**Alcance:** mejora la base verificable para personajes, conocimiento, cronología y coherencia entre capítulos; no interpreta por sí sola el contenido narrativo ni demuestra cobertura lingüística.


## 2026-12-05 — auditoría temporal entre capítulos

Se implementó una frontera explícita para enlazar eventos de documentos diferentes, conservando evidencia verificable y estado no confirmado. La auditoría detecta ciclos en las anotaciones before/after, pero no elige automáticamente qué anotación corregir. Las relaciones de intervalo permanecen independientes.

Archivos: `src/narrative-cross-document-temporal-audit.ts`, `tests/narrative-cross-document-temporal-audit.test.mjs`, `docs/AUDITORIA_TEMPORAL_ENTRE_DOCUMENTOS.md`; exportación desde `src/index.ts`.

Commits: `87ec51175ee951c243735dda247ae816e180e14d`, `7abb1827974830ff118e5d259e3bcb871d54ba77`, `02cd5eefcfe3965f207dbd47c546568bb48b1122`, `a12964ebee085b6731523644236d3f7a3925b457`.

Verificación automática de CI pendiente; no se afirma aprobación de build o pruebas.


## 2026-12-05 — integración de cronología entre capítulos

Se añadió una síntesis que recibe el contexto de obra y la auditoría temporal interdocumental, valida sus extremos y revisiones, y construye un índice global de acontecimientos y relaciones. Detecta ciclos before/after que atraviesan capítulos sin resolverlos automáticamente. Las relaciones de intervalo no se convierten en precedencia.

Archivos: `src/narrative-work-chronology-synthesis.ts`, `tests/narrative-work-chronology-synthesis.test.mjs`, `docs/SINTESIS_CRONOLOGICA_GLOBAL_OBRA.md`, exportación en `src/index.ts`.

Commits: `0e1314711e77d88b828d7b83487cf6e76efc01d6`, `82169c72a03b802b9b52ce7a035d9451899c3a1e`, `ad518df889f16649421072d6d5059b851b9f5e75`, `5a1a32ae0e83c46d1322e4da58a4a0c060c76b15`.

CI/typecheck/build no confirmados.


## 2026-12-05 — conexión del orden editorial con evolución de conocimiento

Se añadió un adaptador entre `NarrativeWorkDocumentOrderReport` y `NarrativeKnowledgeEvolutionDocumentOrder`. El módulo exige que ambos informes correspondan al mismo proyecto y que el orden cubra exactamente todos los documentos y revisiones vigentes. Rechaza secuencias parciales para impedir que el análisis longitudinal de conocimiento y memoria asigne posiciones inventadas.

Archivos: `src/narrative-knowledge-editorial-order-adapter.ts`, `tests/narrative-knowledge-editorial-order-adapter.test.mjs`, `docs/ADAPTADOR_ORDEN_EDITORIAL_CONOCIMIENTO.md`, exportación en `src/index.ts`.

Commits: `50f52e87d0a71b20855c1b9040b9b8cbfe88aa66`, `ac3ea00f250ea71847c022f9ea0ed93fb5ca863f`, `1e201d65bd537a106011419485d7e76ce3d47cc7`, `f5e11c342a79f65b16eaa3bb80fe61f2e2970941`.

CI/typecheck/build aún no confirmados.


## 2026-12-05 — puente entre cronología global y conocimiento

Se añadió un adaptador que conecta observaciones de conocimiento con el índice global de eventos cuando ya existe `sourceEventId`. Verifica el proyecto y la pertenencia documental, expone enlaces temporales entrantes/salientes y señala observaciones cuyo evento participa en ciclos de precedencia. Las entradas sin evento explícito se informan sin inferir correspondencias; el dominio de memoria no se mezcla con conocimiento.

Archivos: `src/narrative-knowledge-chronology-bridge.ts`, `tests/narrative-knowledge-chronology-bridge.test.mjs`, `docs/PUENTE_CRONOLOGIA_CONOCIMIENTO.md`, exportación en `src/index.ts`.

Commits: `c599eca6fe1ac8c3fc34cdbf09c62830c1c61b62`, `4ba4b23a6eb3611b22248498031acfd6c958039d`, `f3d406bff26af1c293a8bea2921ee80d2bff5b05`, `e8a8a5a294ba632008bc8ef197cdca675400b813`.

CI/typecheck/build no confirmados.


## 2026-12-05 — integración estados de personajes/cronología

Se publicó `narrative-character-state-chronology-bridge.ts`. El adaptador recorre las facetas de `NarrativeCharacterStateSynthesisReport`, usa su `eventId` explícito para recuperar relaciones temporales del índice cronológico y verifica proyecto, documento, revisión y evidencia. Devuelve enlaces entrantes/salientes, alertas de ciclos y eventos no vinculados. No interpreta proximidad como causalidad ni infiere cambios psicológicos.

Pruebas: `tests/narrative-character-state-chronology-bridge.test.mjs`; documentación: `docs/PUENTE_ESTADOS_PERSONAJE_CRONOLOGIA.md`; exportación añadida a `src/index.ts`.

Commits: `cd2d9fa6`, `469bdb62`, `d97145ea`, `700cb378`, `9c717ea8`, `8fdb9c15`. CI/typecheck/build no confirmados.


## 2026-12-05 — síntesis integrada de continuidad narrativa del proyecto

Se añadió `narrative-project-continuity-synthesis.ts`, que compone cuatro resultados existentes: síntesis cronológica, puente conocimiento/eventos, puente estados de personajes/eventos y coherencia epistemológica global. Valida el proyecto compartido, la existencia de IDs de eventos y relaciones, y la coincidencia de documentos entre evento y evidencia. Calcula indicadores conjuntos y una cola de revisión con ciclos temporales, entradas sin evento, facetas no vinculadas y señales epistemológicas.

Pruebas: `tests/narrative-project-continuity-synthesis.test.mjs`. Documentación: `docs/SINTESIS_CONTINUIDAD_NARRATIVA_PROYECTO.md`. Exportación en `src/index.ts`.

Commits: `76ad154e`, `09e6f755`, `9b61aa8d`, `c17b91c4`, `9470a312`. Typecheck/build/CI no confirmados.


## 2026-12-05 — puente causalidad/cronología interdocumental

Se publicó `narrative-causal-chronology-bridge.ts`. El módulo valida los eventos y documentos de los vínculos causales interdocumentales frente al índice cronológico y recupera relaciones `before`/`after` directas en ambos sentidos. Clasifica el contraste como compatible con la anotación, conflicto que requiere revisión, orden no resuelto o correlación no causal. No infiere causalidad desde precedencia temporal ni calcula transitividad.

Se integró opcionalmente en `narrative-project-continuity-synthesis.ts`; los conflictos se añaden a la cola de revisión y se exponen contadores conjuntos. Pruebas: `tests/narrative-causal-chronology-bridge.test.mjs` y ampliación de `tests/narrative-project-continuity-synthesis.test.mjs`. Documentación: `docs/PUENTE_CAUSALIDAD_CRONOLOGIA_INTERDOCUMENTAL.md`. Exportación añadida a `src/index.ts`.

Commits: `155bd3e2`, `238dcdfd`, `eb1e349b`, `0a273f2a`, `4d5c2062`, `c4d86f58`, `1a11bf05`, `bd5ac151`. Typecheck/build/CI no confirmados.


## 2026-12-05 — integración de coherencia global de referencias

Se amplió `narrative-project-continuity-synthesis.ts` para incorporar opcionalmente `NarrativeGlobalReferenceCoherenceReport`. El agregador valida que el informe pertenezca al mismo proyecto, que las señales tengan IDs únicos y que mantengan la interpretación de revisión no concluyente. Añade contadores de señales/afirmaciones y una cola de revisión propia para referencias globales. No resuelve identidades ni convierte ciclos estructurales en contradicciones semánticas.

Pruebas añadidas en `tests/narrative-project-continuity-synthesis.test.mjs` para señales integradas y discrepancias de proyecto. Typecheck/build/CI aún no confirmados.

Commits: integración `969836edfdd00c50ecc4b6b7e55ac463ec734d54`; pruebas `cbb5ab37333d0742441b8762ac053000bed77b1e`.


## 2026-12-05 — contexto de referencia conectado a coherencia global

Se amplió `narrative-global-reference-coherence.ts` con la entrada opcional `chainContext`. Cada contexto con afirmaciones indirectas enlazadas se incorpora como `reference-chain-context`, preservando el ID del hallazgo, entidad candidata, IDs de afirmación y documentos relacionados. Se contabilizan contextos con conflicto de identidad y contextos ambiguos. La señal permanece en revisión y no confirma correferencia ni identidad.

Se añadieron pruebas de integración y de rechazo de informes de otro proyecto. Commits: `899bab597710266725633411c4ddb3809fc04830`, `ff50021990edcf88688e8694df44773cdf3ffb6b`, `727538718258fa9a0d6008802395d0d3a6f1a499`. CI/build/typecheck todavía no confirmados.


## 2026-12-05 — consecuencias de personajes integradas en continuidad global

Se integró `NarrativeEventConsequenceBridgeReport` de forma opcional en `narrative-project-continuity-synthesis.ts`. La síntesis valida que cada evento y documento coincida con el índice cronológico, rechaza eventos duplicados e IDs de impacto ausentes o repetidos, preserva el informe fuente y añade una cola `character-consequence-review`. También expone contadores de eventos con impactos, impactos totales e impactos ambiguos. La integración no declara causalidad ni atribución semántica demostrada.

Se añadieron pruebas para la cola de revisión y el rechazo de un documento que no coincide con la cronología. Commits: `f5408cb942a1460fda88105dff23dfe941b04460`, `7e86839365da52327741689599c65706b545c1b0`, `1c284d642358e16c56986745713b6b3b90b7cf94`. CI/build/typecheck aún no confirmados.


Ajuste posterior de validación: el agregador ahora comprueba estructura de eventos/impactos y estado `supported|ambiguous`, y añade efectivamente los IDs a `character-consequence-review`. Se agregó prueba de rechazo de `impactId` duplicado. Commits: `784f3c1ebe83abe33393f707f6f23a62f3e63cac` y `7f240e44de0722cc9ea3a947daf9d0ba50506375`. CI/build/typecheck continúan sin confirmación.

## 2026-12-05 — evolución de identidad conectada a continuidad global

Se añadió el input opcional `characterEvolution` a `narrative-project-continuity-synthesis.ts`. La integración verifica proyecto, existencia de eventos y documentos, unicidad de grupos y correspondencia exacta de cada faceta con timeline mediante grupo de continuidad, timeline, eventId, tipo de faceta, itemIds, documento y revisión. Las facetas con timeline sin enlace exacto se rechazan; las ambiguas y pendientes se contabilizan, sin resolver identidades automáticamente. Se añadieron pruebas de integración y de rechazo por IDs discordantes. Commits: `7ef625ebfef2a870e5e8470b02a52c04aedb757b`, `80c8ffe11ca00c16e0c50943c87b67baf1d5b941`, `9f96679dbc45f450a9f94ef51ed2f2c57fd21e13`. CI/build/typecheck no confirmados.


## 2026-12-05 — corrección de fixture y endurecimiento de procedencia

La ejecución del workflow de calidad informó type-check correcto y 9 pruebas fallidas. El error común era una fixture de `knowledgeChronology` que no incluía `documentId`, mientras que el contrato de continuidad exige coincidencia con el documento del evento. Se corrigió la fixture a `d1`. En paralelo, se endureció la validación de `characterEvolution`: evidencia de cada faceta debe coincidir con documento y revisión, documentos no se repiten dentro de un grupo, itemIds deben ser válidos y status debe pertenecer a `supported|ambiguous|review-required`. Las facetas ambiguas y pendientes se colocan en la cola de revisión. Se añadió prueba para evidencia con revisión obsoleta. Commits: `62c979daedcb5bbf8abaeade39883de802698e0f`, `873805a66d99f4e95b993961d325a25fe6227c3a`, `e3339f302d3a1ca8c803cc4a3d9eb2cf90bad6e7`. El nuevo workflow sigue en curso; sin aprobación todavía.


## 2026-12-05 — contraste de cadenas de referencia con evolución de identidad

Se conectó el informe de cadenas de referencia indirecta a la síntesis de continuidad global. La comparación con evolución de identidad usa exclusivamente `relatedEndpoint.scopedCharacterId` frente a `memberScopedCharacterIds` de grupos revisados. No se compara `entityId` con IDs de personaje, no se infiere equivalencia por nombre ni se resuelve la correferencia. Se exige que las afirmaciones permanezcan `not-confirmed`, con evidencia emparejada y estados de continuidad admitidos. Se agregaron contadores para claims enlazados, coincidencias con grupo, conflictos y ausencia de grupo, además de la cola `reference-chain-identity-review`. Pruebas para coincidencia exacta, conflicto/no coincidencia y rechazo de resolución confirmada. Commits: `b4cd19e8d17eb5b7c41b1eea2c46aa2e5733bd0a`, `161bdd163bbb04e5a5b5847f364572fdc1682f9a`, `6c6047aa88447ec3031e210e8176a779fc828317`. El workflow de área 3 del commit de implementación terminó con éxito; la suite con pruebas nuevas y la integración entre áreas aún requieren resultado final.


## 2026-12-05 — adaptador wire de participantes de diálogo entre Áreas 2 y 3

Se implementó un consumidor real del envelope serializado de Área 2 `narrative-dialogue-participant-resolution` (contrato 1.0.0). El adaptador de Área 3 valida identidad de proyecto/documento/revisión, estado de asignación, fuente narrator-reported y spans UTF-16 exactos; convierte solo referencias explícitamente unresolved a referencias del analizador documental con cero candidatos y resolución no confirmada. `understandMultilingualProject` ya acepta el envelope opcional y expone contadores de importación. Pruebas cubren la entrada correcta y evidencia obsoleta. Se mantiene la frontera entre paquetes y no se reejecuta el extractor de Área 2. Commits: `7b74938bc8fcdf80e0ee9c62082558efdbaf580e`, `e6bbeb8952938ae2757540c3b8b30f88d1278083`, `a2ba5e6f8e809b2e13ce641a986567c53f7a1239`, `19e60a5a6c6483d7165497bc1a58028c75f6b863`. CI de Área 3 e integración 2→3 pendientes de resultado final.


### Preservación de resultados parciales del productor de diálogo

Se endureció el adaptador para no perder `status` ni `processedInterventions` del productor por documento. Un documento `limit-reached` hace que el informe importado completo quede marcado `partial`; la limitación queda visible en la salida y no se transforma en una falsa ausencia de asignaciones. Se añadió una prueba para este caso. Commits `91475e26906d6b7a8a0d3acddc2bdb779b944d90` y `566eabb54b5a586211a8bb30eb051544a4823dc1`.


## 2026-12-05 — integración del resultado de antecedentes pronominales Área 2 → Área 3

Se extendió `understandMultilingualProject` para recibir `pronounAntecedentDiscoveries`, validar cada snapshot completo y adaptar los hallazgos de Área 2 con `adaptNarrativePronounAntecedents`. Los informes se conservan por documento aunque no contengan hallazgos; las referencias importadas alimentan `dialogueReferenceContext` y permanecen sin correferencia confirmada. Se agregó una prueba en `3/tests/integration/areas-2-3.dialogue-participant-assignments.integration.test.mjs` que ejecuta `discoverPronounAntecedentCandidates` desde el paquete compilado de Área 2 y pasa el resultado al paquete compilado de Área 3. También prueba salida vacía y rechazo de revisión obsoleta. Commits `99657490c76e1add7deb5be2193d5a5223edc4b5`, `87cdb825c7b8e9ccc686589155705997e323068d`, `b3bf3aa4d575dcb11c6fdcf4d686578e4dab7e1f`.


## 2026-12-05 — conexión de la tubería candidata al orquestador de comprensión de proyecto

Se conectó `analyzeMultilingualComprehensionCandidates` a `understandMultilingualProject` mediante `comprehensionDrafts` por documento. La tubería ahora acepta un `baseUnderstanding` previamente calculado y valida su identidad de proyecto, documento, revisión e idioma. Así el orquestador comparte el análisis base del mismo snapshot en vez de ejecutar dos veces la comprensión documental. Los resultados se exponen en `comprehensionCandidatePipelines` y se agregan documentos, módulos ejecutados y tareas de revisión humana. Se añadieron pruebas de orquestación y de rechazo de reporte base obsoleto. Commits `2d4fb88c0dceef7680ec93cc5af023a8f1277465`, `d68a447cf37a2ec27a7ecdb3c89dffde0e73f16b`, `348ef5038452eed604a05d8c62a8bda0366f9991`, `8482286219e749173d67cc3f84c9e448538a2a4f`.


### Endurecimiento del contrato de reutilización del análisis base

La tubería de comprensión candidata ahora verifica `sourceFormat` y `integrity.utf16Length` además de proyecto, documento, revisión e idioma antes de aceptar un informe base externo. Se agregó una prueba que rechaza tanto formato distinto como texto de longitud distinta. No se afirma identidad criptográfica del contenido; se valida el alcance declarado por el contrato actual. Commits `6435d022d6c267e117d642d4044388fb2f3e936e` y `b01bbd93a8560c9ab305ec8fd66020dfe2a2cd86`.


### Corrección de integración 2→3 detectada por CI — 2026-12-05

La ejecución de `Area 2-3 narrative integration` completó las 2.795 pruebas unitarias de Área 3 (2.795 aprobadas, 0 fallos), pero falló al cargar `areas-2-3.dialogue-participant-assignments.integration.test.mjs`: el import de Área 2 resolvía erróneamente a `3/2/dist/index.js`. Se corrigió la ruta relativa para resolver `2/dist/index.js` desde la raíz del repositorio. Commit `13b38403f6834b7115d800f120a52f01b74c283f`. La nueva CI debe confirmar la corrección; no se considera aprobada todavía.


### Cola unificada de revisión humana de comprensión por proyecto

La orquestación de Área 3 ahora consolida las tareas de los cuatro módulos candidatos en `comprehensionHumanReviewQueue`. Cada elemento preserva `documentId`, `revision`, discriminante del módulo y el objeto de tarea original tipado. Se agregó regresión para verificar que la cola conserve la procedencia y que su tamaño coincida con el contador del proyecto. La cola no aprueba ni promueve interpretaciones. Commits `00fc2e5f901ae9c5c611016e38405b15922a7dc8` y `6b4abcd8ab50bc45bbbe5f0a49a3265924035eaf`.


## 2026-12-05 — orden reproducible en evolución de personajes

- Se sustituyeron los desempates basados en `localeCompare` por comparación ordinal UTF-16 en la auditoría de desarrollo de personajes.
- La ordenación de eventos y transiciones deja de depender del locale del host, manteniendo la salida estable entre entornos.
- Se añadió una regresión con IDs `Z`, `a` y `ä`; verifica el orden ordinal y no modifica la evidencia textual.
- Documentación: `docs/ORDEN_DETERMINISTA_EVOLUCION_PERSONAJES.md`.
- No se ejecutaron pruebas locales en esta sesión; typecheck, build y suite quedan pendientes de CI del nuevo commit.
- Alcance: corrección de determinismo de presentación; no extrae rasgos ni demuestra por sí sola evolución psicológica.


## 2026-12-05 — determinismo del puente causal-cronológico

- Brecha: el orden final de vínculos interdocumentales dependía de `localeCompare`, por lo que el mismo informe podía serializarse en orden distinto según locale del host.
- Implementación: comparación ordinal UTF-16 explícita en `src/narrative-causal-chronology-bridge.ts`.
- Prueba: regresión sintética con IDs `Z`, `a`, `ä` en `tests/narrative-causal-chronology-bridge.test.mjs`.
- Documentación: estado del proyecto actualizado.
- No se ejecutaron pruebas locales en esta sesión. Typecheck, build y suite deben confirmarse en CI del nuevo HEAD.
- Límites: solo corrige orden reproducible; no demuestra causalidad ni comprensión narrativa completa.
- Próximos pasos: (1) verificar CI; (2) revisar límites de validación de referencias y orden temporal; (3) conectar el informe con el agregador global conservando estados ambiguos y evidencia.


## 2026-12-05 — orden estable de señales globales

- Brecha detectada: los integradores de coherencia epistemológica y referencial ordenaban señales con `localeCompare`, dependiente del locale del host.
- Corrección: comparación ordinal UTF-16 explícita en `narrative-global-epistemic-coherence.ts` y `narrative-global-reference-coherence.ts`.
- Pruebas nuevas con IDs Unicode `Z`, `a` y `ä`, verificando el mismo orden entre entornos.
- No se usaron corpus externos ni se incorporaron datos de terceros; se usaron fixtures sintéticos originales.
- CI del nuevo HEAD pendiente; no se declara PASS sin observarlo.
- Alcance limitado a reproducibilidad de informes, no a comprensión narrativa completa.


## 2026-12-05 — cola unificada de revisión: orden estable

- Brecha detectada: la cola transversal del proyecto seguía usando localeCompare para ordenar categorías.
- Corrección en narrative-project-continuity-synthesis.ts: comparación ordinal UTF-16 independiente del locale del host.
- Regresión nueva: consolida a la vez revisión causal-temporal, epistemológica, referencial, ciclos, conocimiento no enlazado y eventos de estado de personaje no enlazados; verifica el orden total estable.
- Pruebas sintéticas originales; no se ingirieron corpus ni textos externos.
- CI/typecheck/build pendientes de confirmación.


## 2026-12-05 — diálogo y adquisición de conocimiento: orden estable

- Brecha: el integrador diálogo-conocimiento utilizaba `localeCompare` en el desempate de adquisiciones y en el orden final de hallazgos.
- Corrección: comparación ordinal UTF-16 explícita para IDs de evento, documento e intervención.
- Prueba de regresión: permuta la entrada y comprueba el mismo orden de hallazgos y adquisiciones para IDs `Z`, `a` y `ä`.
- Se mantienen las salvaguardas: una adquisición posterior compatible no demuestra causalidad ni comprensión; no se infiere transferencia desde el diálogo.
- Pruebas con datos sintéticos originales; no se utilizaron corpus externos.
- CI pendiente de resultado.


## 2026-12-05 — escalabilidad de alineación diálogo-conocimiento

- Se eliminó el barrido completo de eventos de conocimiento para cada intervención.
- El módulo ahora indexa adquisiciones por destinatario e ID de información y consulta únicamente el conjunto pertinente.
- Se añadió regresión con 400 pares independientes para verificar que no se mezclen destinatarios ni identificadores de información.
- Complejidad esperada del recorrido de indexación y consulta: O(K + D + coincidencias), en lugar de O(K × D), donde K son eventos de conocimiento y D intervenciones elegibles.
- Pruebas originales sintéticas; CI pendiente.


## 2026-12-05 — determinismo de memoria narrativa

- El módulo de auditoría de memoria aún usaba `localeCompare` en el orden de secuencias y la cola de revisión.
- Se reemplazó por comparación ordinal explícita, evitando resultados distintos por locale/entorno.
- Prueba sintética comprueba el orden de revisión con IDs Unicode.
- Se conserva la semántica de eventos empatados, formación, olvido, corrección y disputa; no se resolvieron automáticamente los casos ambiguos.
- No se usaron corpus externos como datos de entrenamiento o prueba.


## 2026-12-05 — estabilidad de evolución epistémica entre documentos

- Se eliminó la dependencia de locale al ordenar entradas por documento/ID y tracks de conocimiento/memoria.
- Regresión sintética permuta eventos con identificadores Unicode y comprueba la estabilidad de la salida.
- Se conservan los enlaces de continuidad explícitos; no se equiparan contenidos por similitud textual.
- No se utilizaron corpus externos como datos de prueba o entrenamiento.


## 2026-12-05 — integridad del puente conocimiento-cronología

- Se reforzó la integridad referencial: cada relationId debe ser único y no vacío; los ciclos solo pueden mencionar relaciones presentes en el grafo.
- Se estabilizó el orden de salida por IDs Unicode con comparación ordinal explícita.
- Pruebas nuevas cubren relaciones duplicadas, ciclos colgantes y orden de entradas vinculadas/no vinculadas.
- Los enlaces siguen siendo explícitos; el puente no infiere qué evento produjo el conocimiento.


## 2026-12-05 — diagnóstico de regresiones de pruebas

- La ejecución del Área 3 completó typecheck/build, pero falló 3 de 2.870 pruebas. Se inspeccionaron los logs y se aislaron tres causas en pruebas: el test de memoria mezclaba orden por posición y por ID; el test de diálogo reutilizaba evidencia de otro snapshot; el test de 400 adquisiciones esperaba orden numérico natural no implementado.
- Se corrigieron los datos de prueba y la expectativa para reflejar los contratos reales. No se ocultaron fallos ni se declaró CI exitoso.


## 2026-12-05 — integridad de entradas huérfanas de conocimiento

- Se cerró un hueco en la validación de integridad de la síntesis global: la lista de entradas no vinculadas aceptaba IDs vacíos y duplicados. Ahora valida identidad no vacía y unicidad global frente a entradas enlazadas y otras entradas huérfanas.
- Se añadieron pruebas sintéticas negativas para los dos casos.


## 2026-12-05 — evidencia diálogo-conocimiento y orden determinista de cronología

- La prueba de ordenación de diálogo fallaba porque las evidencias de adquisición conservaban el documentId del snapshot base al variar el documento. Se corrigió el fixture para construir evidencia exacta por documento; no se relajó la validación de producción.
- La síntesis de cronología aún dependía de locale al ordenar relationId y el índice documental/de eventos. Se sustituyó por comparación ordinal UTF-16 explícita.
- Regresión sintética con IDs `Z`, `a` y `ä`; verifica tanto orden de relaciones como de eventos.
- Commits: `a7755520`, `b1002fca`, `316c4254`, documentación `645edc3f`.
- No se importaron ni procesaron corpus externos; no se ejecutó entrenamiento de modelos. CI pendiente de resultado del HEAD documentado.


## 2026-12-06 — base técnica externa de referencia para COMPRENSIÓN-30

- Se consultó bibliografía pública de lingüística computacional y comprensión narrativa para orientar siete líneas simultáneas: personajes/identidad, conocimiento/memoria, referencias/diálogo, acontecimientos/tiempo, causalidad/contradicciones, coherencia global y evaluación por variante.
- Se documentaron decisiones de arquitectura propias y referencias bibliográficas en `docs/BASE_TECNICA_REFERENCIAS_NARRATIVAS_MULTILINGUES.md`.
- En esa sesión las fuentes se usaron únicamente como referencia conceptual. No se descargó, leyó, almacenó, procesó, anotó ni incorporó corpus; no se copiaron implementaciones, dependencias, modelos ni pesos. Esta es una descripción de lo que ocurrió en esa sesión, no una limitación del permiso actual.
- **Interpretación de permisos de esa fecha, supersedida el 2026-12-06:** se afirmó que Área 3 estaba limitada a reference-only. Esa conclusión fue incorrecta y quedó sustituida por la política específica `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` y la sección de Área 3 de `PROJECT_PERMISSIONS.md`. La cuarentena de los 29 archivos históricos sí permanece.
- Commit documental: `32eeeacb0fd1e229fbdfa980a279f8516d079816`.
- No se ha ejecutado TypeScript/build/tests para este cambio documental; no se declara CI aprobada ni avance de validación humana.


## 2026-12-06 — determinismo interdocumental de evolución de personajes

- Se eliminó `localeCompare` de los desempates de facetas y grupos en `narrative-cross-document-character-evolution.ts`; ambos usan comparación ordinal UTF-16 explícita, independiente del locale del host.
- Se añadió regresión sintética original que comprueba el orden estable de IDs Unicode `Z`, `a` y `ä` tanto en grupos como en eventos/facetas.
- Este cambio fortalece el eje personajes/identidad/evolución y la reproducibilidad de la cronología editorial usada por la síntesis global. No infiere identidad, causa ni evolución psicológica.
- Commits: implementación `740832b2aa3b34bbf99fb0a8075c503576bb0302`; pruebas `a956f0b6259155cbbd042b6157efa155a4a4d76d` y `604eade7731061b05456eb5ac2b988923a832f2a`.
- No se ejecutó la suite local; la consulta de workflows para el HEAD no devolvió ejecuciones. CI y regresión quedan pendientes de verificación. No se usaron corpus externos, ni para entrenamiento ni para pruebas.


## 2026-12-06 — determinismo de identidad interdocumental y control de calidad

- Se corrigió `src/narrative-identity-continuity.ts`: la ordenación de grupos ya no depende de `localeCompare`; utiliza comparación ordinal estable.
- Se añadió regresión con IDs Unicode `Z`, `a`, `ä` en `tests/narrative-identity-continuity.test.mjs`.
- La corrección previa de `src/narrative-cross-document-character-evolution.ts` y su prueba Unicode permanecen en el mismo conjunto de cambios.
- Commits: `d3853f628adb0809f773bce5b352700e5a242436` (implementación identidad); `8420b00c302ce82dfddfcab6e6f3184343dee635` (prueba identidad).
- GitHub Actions, workflow `Area 3 Literary Analysis Quality`, run `47608117446`: type-check SUCCESS y build/tests SUCCESS.
- En el mismo push, `Cross-area contract integration` terminó CANCELLED y `Area 2-3 narrative integration` seguía PENDING al último chequeo. No se declara integración transversal aprobada.
- Los cambios y pruebas de esta ejecución usaron datos sintéticos propios; no se utilizó corpus externo para entrenamiento, evaluación o fixtures. **Nota temporal:** esta entrada fue redactada antes de incorporar/reafirmar en la documentación la autorización específica de corpus externos para COMPRENSIÓN-30. La afirmación de que `PROJECT_PERMISSIONS.md` solo autorizaba RUNTIME-30 quedó supersedida por la sección independiente de Área 3 y por `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`; no debe usarse como regla vigente.


## 2026-12-06 — corrección de contradicciones sobre autorización de corpus externos

- Se detectó que la enmienda del propietario del 2026-12-02 autorizaba corpus externos para entrenamiento, calibración y evaluación, pero documentos posteriores habían reducido el alcance a consulta bibliográfica.
- El propietario reafirmó expresamente el permiso para COMPRENSIÓN-30 el 2026-12-06.
- Se creó docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md como política operativa central y se actualizó PROJECT_PERMISSIONS.md con un apartado independiente para Área 3.
- Se corrigieron los documentos de autorización, política de datos, registro de continuidad, registro de fuentes, instrucciones de IA, índice operativo, objetivo funcional y estado del proyecto.
- La autorización cubre datos para desarrollo, entrenamiento de componentes propios, calibración, regresión y evaluación, siempre sujeta a derechos/licencias y condiciones por fuente.
- No autoriza software, código, bibliotecas, APIs, servicios, modelos preentrenados ni pesos de terceros.
- Área 2 conserva la adquisición primaria. Los 29 archivos históricos en cuarentena siguen bloqueados hasta revisión individual.
- Resultado: corrección documental; no se descargó ni procesó corpus, no se ejecutó entrenamiento y no se declara ninguna fuente aprobada.

## 2026-12-06 — actualización del motor neuronal narrativo 0.2.0

- Archivos: `src/narrative-neural-engine.ts`, `tests/narrative-neural-engine.test.mjs`, `docs/MOTOR_NEURONAL_NARRATIVO_0.1.0.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`.
- Se amplió el codificador con bigramas/trigramas ordenados y bandas posicionales; checkpoint versionado como 0.2.0.
- Se añadió separación por obra: el artefacto conserva hashes de `workId` y bloquea solapamientos entre train y test.
- Validación: pendiente de GitHub Actions después del commit; no se afirma que el nuevo código haya pasado typecheck/build/tests.
- Datos: no se adquirieron ni procesaron corpus externos en esta tanda; los 29 archivos históricos de `corpus/human/` siguen en cuarentena.
- Límite: orden local mejorado, pero todavía no hay red recurrente de memoria narrativa de largo alcance.

## 2026-12-06 — entrenamiento multitarea del motor 0.2.0

- Workflow `47651741310` terminó `success`: build, entrenamiento de ocho cabezas y subida de artefacto.
- Lote DATA-77: 1.940 escritos, 5.152 ejemplos train y 10.368 holdout; ocho tareas; 30 idiomas y 97 variantes observadas.
- Métricas frente a etiquetas débiles: loss 0,283792; train 86,0443%; holdout 92,1296%. Por idioma: inglés 64,50%; por variante: `en-US` 59,03%.
- El artefacto privado `15987829030` contiene checkpoint v0.2.0 y reporte agregado. No contiene corpus bruto ni fue publicado en Git.
- La fuente es escritura original asistida por IA, no corpus externo ni gold. La ejecución no demuestra comprensión narrativa generalizable; `productionEligible=false`.
- Workflow de Área 3 `47651741315`: type-check y suite aprobados. Integraciones Área 2→3 y transversal seguían en ejecución al registrar esta entrada.

## 2026-12-06 — RNN secuencial propia y paquete externo

- Se añadió `src/narrative-neural-sequence-engine.ts`: RNN Elman con BPTT, codificación Unicode determinista, ocho cabezas multitarea, checkpoint y holdout aislado por hashes de obra.
- Se añadió `src/narrative-neural-sequence-evidence-adapter.ts` para clasificar evidencia exacta de analizadores sin confirmar hechos ni alterar canon.
- Se añadió `src/narrative-neural-external-package.ts` y contrato JSONL para paquetes de Área 2; verifica derechos del texto y de las etiquetas por separado. El script acepta `COMPRENSION30_EXTERNAL_NARRATIVE_EXAMPLES_JSONL` y solo reporta agregados.
- CI Área 3 `47652786960`: 2.899/2.899 pruebas aprobadas. Entrenamiento `47652319162`: éxito; artefacto privado `15989081073`.
- DATA-77: 5.152 train / 10.368 holdout, ocho tareas, 30 idiomas/97 tags. RNN: 89,8148% holdout débil, loss 0,319376; reference 67,90%, inglés 62,67%, `en-US` 56,94%.
- Corrección de métrica: solo 80/5.152 ejemplos train exceden 96 tokens; el muestreo uniforme ordenado alcanza 99,6687% de cobertura media. La RNN no conserva memoria entre capítulos.
- El MLP 0.2.0 conserva mejor concordancia holdout (92,13%). La RNN es un incremento arquitectónico experimental, no una mejora validada ni una sustitución aceptada.
- No se incorporó corpus externo en esta ejecución (`externalExamples=0`). Los 29 archivos históricos en cuarentena siguen bloqueados.

## 2026-12-06 — muestreo uniforme y manifiesto externo reforzado

- El contador anterior de truncamiento era incorrecto; se sustituyó por `sampledExamples` y `averageTokenCoverage`.
- RNN entrenada con muestreo uniforme de todo el documento: 80/5.152 ejemplos train muestreados; cobertura media 99,6687%; holdout débil 89,8148%.
- Área 3 CI `47652786960`: 2.899/2.899 pruebas aprobadas.
- El contrato externo ahora exige checksum, release, licencias separadas, permisos de uso, privacidad aprobada, retención, acceso, atribución y revisión específica de variante.
- No se usó corpus externo: `externalExamples=0`; la adquisición primaria sigue en Área 2.
