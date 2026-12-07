# RUNTIME-30 — informe verificable de ejecución

**Fecha del registro:** 2026-12-07  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Workflow:** [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866)  
**Job:** [146413155345](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866/job/146413155345)  
**Estado:** `success`

## Resultado confirmado

El workflow ejecutó adquisición de las fuentes aprobadas, entrenamiento estadístico, entrenamiento del motor neuronal propio, preentrenamiento de perfiles especialistas, comprobación de consumo por runtime y eliminación de temporales. Los once pasos del job terminaron en `success`; no se generaron artefactos descargables.

| Indicador | Resultado registrado |
|---|---:|
| Idiomas base procesados por el entrenamiento | 30/30 |
| Recursos nuevos procesados por el modo estadístico | 141 |
| Recursos nuevos procesados por el modo neuronal | 141 |
| Puntos de código usados por el muestreo neuronal | 1.432.486 |
| Ejemplos de entrenamiento neuronal | 1.430.846 |
| Idiomas entrenados por el motor neuronal | 30 |
| Tamaño del vocabulario neuronal | 6.295 (límite 8.192) |
| Ventana de contexto neuronal | 8 puntos de código |
| Secuencias de entrenamiento por idioma | 12 |
| Checkpoint neuronal temporal | 2.213.216 bytes |
| Bundle temporal de checkpoints | 72.242.953 bytes |

El log identifica el modelo como `runtime30-position-aware-char-context-v4`, modo estadístico `full-rebuild`, modo neuronal `initial-training` y modo especialista `initial-full-corpus-rebuild`.

## Integridad, privacidad y trazabilidad

- `rawTextPersisted=false` y `rawTextUploaded=false`.
- `neuralModelTrained=true`.
- `independentGoldValidation=false`.
- SHA-256 del checkpoint neuronal temporal: `74456e342b5c20565117cb1f55efda200fe5442257bc87efe2e95be496bc74f9`.
- SHA-256 del bundle temporal: `d11fcad735eab33641cf9b56ab2668fa53324f037b14c9bc0192aeb07a33ef18`.
- El job ejecutó el paso de limpieza que elimina el directorio temporal al finalizar. Los hashes permiten identificar los artefactos de esa ejecución, pero **no** significan que los pesos estén retenidos. No hay checkpoint persistente disponible acreditado por este workflow.
- No se publicaron corpus, textos brutos, OCR, checkpoints ni artefactos de entrenamiento.

## Límite crítico: variantes regionales

El propio informe de entrenamiento registra:

`variantTrainingStatus = not-trained-separately; all corpus documents are assigned to their 30 base-language profiles`.

Por tanto, el resultado acredita entrenamiento por los 30 idiomas base, **no entrenamiento separado ni aceptación de las 97 variantes**. Los tags regionales presentes en los metadatos de fuentes tampoco prueban cobertura de todas las variantes objetivo. Se requiere un ciclo posterior con asignación locale-específica, particiones y métricas por variante; no se debe inferir rendimiento regional a partir del perfil base.

## Alcance real de los motores

- **Estadístico:** rebuild de perfiles con las 141 fuentes procesadas. El perfil de n-gramas es una señal ortográfica/distribucional, no comprensión lingüística.
- **Neuronal propio:** entrenamiento real confirmado de v4 con 30 idiomas y ventana de ocho puntos de código. El objetivo registrado es predicción contextual local de caracteres; no demuestra por sí mismo morfología, sintaxis, semántica ni pragmática.
- **Lingüístico especialista:** el pipeline ejecutó el modo de preentrenamiento especialista sobre el corpus. Sus agregados no equivalen a análisis lingüístico validado ni sustituyen los recursos explícitos por idioma/variante.
- **Integración/evaluación:** el job verificó el consumo del bundle por el runtime. Esta ejecución no constituye evaluación lingüística independiente ni aceptación interna completa de las cinco capas por cada variante.

La CI técnica focal que verificó el nuevo schema y las regresiones del preentrenamiento está documentada en [#47634270618](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270618): 2.385/2.385 pruebas y 9/9 guardas reportadas como aprobadas. Esa CI es evidencia técnica, no gold lingüístico.

## Próximas tareas técnicas

1. Implementar retención privada persistente de checkpoints con control de acceso, versionado, manifiesto, hash y restauración comprobable; mantenerlos fuera del repositorio y de artefactos públicos.
2. Añadir muestreo, perfiles, evaluación y reporte separados por locale para las 97 variantes, sin etiquetar una variante como cubierta por herencia del idioma base.
3. Ampliar los objetivos neuronales más allá de predicción de caracteres únicamente cuando exista una tarea propia definida, datos autorizados adecuados y evaluación reproducible.
4. Ejecutar la matriz IA por idioma, variante y capa: morfología, sintaxis, semántica contextual, pragmática/cultura, integración y robustez adversarial; registrar abstenciones y fallos.
5. Medir regresiones, latencia, memoria y generalización por escritura, género y región. No convertir pérdida de entrenamiento en una medida de comprensión.

## Criterio de comunicación

Este informe separa adquisición/entrenamiento ejecutados, verificación técnica, integración observada y capacidades aún no demostradas. No declara las 97 variantes terminadas, no atribuye validación humana y no afirma que exista un checkpoint persistente.


## Verificación posterior del commit — CI #47763075665 / #47763075720

La ejecución posterior a este informe terminó correctamente:

- Runtime Node.js 26 en Windows, Ubuntu y macOS: **3/3 jobs success**.
- QA de Área 1: **2.435/2.435 pruebas aprobadas**, 0 fallidas; type-check/build, auditoría de normalización Unicode, tablas Unicode generadas y benchmark ejecutados.
- Guardas de política de corpus: **9/9 pruebas aprobadas**, incluidos rechazo de CC-BY, fuentes no verificadas y fuentes fuera de allowlist.
- Verificación de muestras originales: **90 muestras propias en 30 idiomas (3 por idioma)**; las revisiones nativas permanecen pendientes y el contador de corpus empírico de ese paquete de muestras propias es 0.
- Las etapas de adquisición Tatoeba, Universal Dependencies y Common Voice del workflow general quedaron **skipped**. No las cuento como adquisición ni entrenamiento en esta ejecución.
- El informe de cobertura de paquetes sigue mostrando estados parciales, con pares variante/familia faltantes, no verificados o sin aprobación. Por tanto, CI verde no equivale a cobertura lingüística completa.

Ejecuciones: [matriz y QA #47763075665](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47763075665) · [guardas #47763075720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47763075720).

**Conclusión actualizada:** la base TypeScript compila y supera las regresiones técnicas en tres sistemas operativos; el pipeline de entrenamiento privado anterior está acreditado por #47754018866. La cobertura de 97 variantes, los recursos lingüísticos aprobados por variante, la evaluación IA completa y la retención remota de checkpoints todavía no están acreditados. El entrenamiento neuronal sigue siendo predicción local de siguiente carácter, no comprensión profunda.


## Ejecución paralela adicional — 2026-12-07 06:27 UTC

### Integración RUNTIME-30
- Commit `39e40371`: el orquestador ahora rechaza IDs de evidencia que colisionan entre motores, no solo duplicados dentro de una respuesta individual.
- Commit `06ca3f43`: añade regresión que simula una colisión estadístico/neural y comprueba que la respuesta conflictiva se excluya sin perder evidencias válidas de los otros motores.
- CI #47763524875 terminó en **success**: compilación/type-check y regresiones; **2.436/2.436 pruebas** y **9/9 guardas de política**, 0 fallidas. El job declara expresamente que es una verificación sintética/de referencia y no invoca adquisición de corpus.
- Para evitar la cola de concurrencia anterior, el grupo de concurrencia del workflow de entrenamiento privado pasó de v8 a v9 (commit `ce3cb9c5`). Se inició la ejecución #47763891282. En la última consulta estaba en compilación y verificación de allowlist; la adquisición y el entrenamiento todavía no habían comenzado. No atribuirle nuevos datos ni pesos hasta que termine.

### COMPRENSIÓN-30
- La ejecución #47763633859 terminó correctamente: build, suite completa, entrenamiento DATA-77 y publicación del informe agregado.
- Entrenamiento con **1.940 documentos originales del proyecto**, **3.656 ejemplos de entrenamiento** y **10.368 ejemplos de evaluación**, distribuidos en ocho tareas (personaje, memoria, evento, diálogo, referencia, temporalidad, causalidad y coherencia).
- Exactitud agregada reportada: **87,74% frente a etiquetas débiles** generadas por reglas; no es gold humano ni prueba de comprensión generalizable. El informe conserva `goldEvaluation=false` y `productionEligible=false`.
- La ejecución #47763552556 había fallado tras 2.961 pruebas aprobadas por un `SyntaxError` al cargar el script de entrenamiento; la versión posterior del script y la ejecución #47763633859 terminaron correctamente. La corrección no convierte la métrica de etiquetas débiles en validación independiente.

### DATA-30
- El piloto de adquisición rumano/tamil #47763872457 seguía ejecutando las pruebas de Área 2; adquisición de textos ELTeC-rom y Project Madurai, entrenamiento y evaluación aún estaban pendientes en la última lectura.
- Una ejecución anterior (#47763844577) fue cancelada antes de la adquisición. No contarla como adquisición ni entrenamiento completado.

### Límites vigentes
- La ejecución de COMPRENSIÓN-30 usa DATA-77 original del proyecto; no es evidencia de que se hayan incorporado corpus externos.
- La ejecución RUNTIME-30 #47763891282 es la que debe confirmar el siguiente ciclo de adquisición/entrenamiento CC0/PD de sus 141 candidatos; hasta completar el paso de adquisición no hay nuevos conteos.
- No se ha acreditado entrenamiento independiente de las 97 variantes ni persistencia remota de checkpoints en esta tanda.


### Actualización de ejecución — 2026-12-07 06:29 UTC

- RUNTIME-30 #47763891282 superó la compilación y validación de la allowlist y entró en la etapa de adquisición/entrenamiento privado. La etapa seguía activa en la última consulta; aún no se dispone de un resultado final ni de nuevos conteos verificables.
- DATA-30 #47763872457: **1.351/1.351 pruebas del Área 2 aprobadas**. La adquisición ELTeC-rom terminó con 88 documentos aceptados, 0 en cuarentena y 2.000/500/500 ejemplos seleccionados para train/dev/test. El paso tamil falló: las cuatro obras configuradas no produjeron un conjunto válido de train/dev/test y el resumen indicó 0 train, 0 dev y 500 test. El pipeline se detuvo antes de combinar y entrenar el piloto. Por tanto, los 88 documentos rumanos se cuentan como adquiridos en la etapa privada, no como entrenamiento completado.
- El informe de fallo se conserva en la ejecución [DATA-30 #47763872457](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47763872457). No se relajó el control de derechos ni se forzó la división de un mismo documento entre entrenamiento y evaluación.
- La integración narrativa Área 2→3 #47763872528 seguía en ejecución; no se declara aprobada hasta que finalice.


### Actualización de entrenamiento y calidad — 2026-12-07 06:31 UTC

- COMPRENSIÓN-30 #47764132465 terminó correctamente. La suite reportó **2.961/2.961 pruebas aprobadas**; el entrenamiento de ocho tareas se completó con 3.656 ejemplos de entrenamiento y 10.368 de evaluación.
- Exactitud agregada de evaluación frente a etiquetas débiles: **87,74%**. Por tarea, los resultados más débiles son **referencia 62,73%** (813/1.296) y **diálogo 87,73%** (1.137/1.296). El resto: personaje 95,60%, memoria 95,60%, evento 89,66%, temporalidad 83,56%, causalidad 95,76% y coherencia 91,28%.
- La calibración frente a etiquetas débiles también identifica diálogo como área débil (**50,27%**) y referencia en **73,26%**. Próxima mejora prioritaria: más ejemplos difíciles y negativos controlados para resolución de correferencia/referencia y atribución de diálogo; mantener evaluación separada por documento y evitar aumentar artificialmente la puntuación con etiquetas generadas por las mismas reglas.
- El reporte de entrenamiento muestra 30/30 idiomas y 97/97 etiquetas regionales presentes en su cobertura de datos de entrenamiento. Esto significa cobertura de etiquetas en el conjunto evaluado; **no demuestra 97 corpus regionales independientes, revisión nativa por variante ni entrenamiento lingüístico separado por locale**.
- Área 3 Literary Analysis Quality #47764132436 terminó con éxito y su suite también reportó **2.961/2.961 pruebas**.
- La integración narrativa Área 2→3 #47764221096 y el contrato cruzado #47764199955 continuaban en ejecución en la última consulta.
- DATA-30 #47764221014 fue cancelada antes de la adquisición. No se cuenta como entrenamiento completado.
- RUNTIME-30 #47763891282 continúa activo en la etapa de adquisición/entrenamiento privado; los logs de esa etapa aún no están disponibles. No se afirma todavía un nuevo total de obras o ejemplos.
- El ciclo de adquisición y entrenamiento de Area 1 #47764200020 está en cola. El preflight inicial ya tiene TypeScript/build y QA pendientes; los pasos de adquisición no han comenzado.

**Prioridad técnica derivada de los resultados:** reforzar referencia/correferencia y atribución de diálogo en COMPRENSIÓN-30, cerrar la adquisición tamil sin romper la separación train/dev/test por obra, completar el entrenamiento RUNTIME-30 y exigir evidencia por variante antes de considerar las 97 variantes listas.

### Actualización de COMPRENSIÓN-30 — 2026-12-07 06:38 UTC

- Se restauró en main la separación estratificada por idioma/tag exacto: development se distribuye entre entrenamiento y calibración, validation se integra de forma determinista en esos dos grupos y test permanece intacto. Se bloquea la fuga de una misma obra entre particiones.
- Se añadió selección de hiperparámetros mediante la partición de calibración (2, 4 y 6 épocas), con macro-exactitud de las ocho tareas como objetivo y micro-exactitud para desempate.
- La ejecución [COMPRENSIÓN-30 #47765140479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47765140479) terminó en success: build, suite completa, entrenamiento, calibración, evaluación y publicación del checkpoint/reporte agregado.
- Modelo propio: unicode-token-elman-rnn-bptt-multitask-v1, versión 0.3.0.
- Particiones por documento: 457 train, 187 calibration, 1.296 test (1.940 en total). Por ejemplos/tareas: 3.656 train, 1.496 calibration, 10.368 test.
- Hiperparámetros seleccionados por calibración: tokenSize 24, hiddenSize 16, ventana 53 tokens, 6 épocas, learning rate 0,025, seed 3012026.
- Exactitud frente a etiquetas débiles: calibración 84,63%; test 87,74%. Por tarea en test: personaje 95,60%, memoria 95,60%, evento 89,66%, diálogo 87,73%, referencia 62,73%, temporalidad 83,56%, causalidad 95,76%, coherencia 91,28%.
- Este ciclo no incorporó corpus externos (externalExamples=0); usó los 1.940 documentos originales asistidos por IA de DATA-77. No presentarlo como entrenamiento externo ni como validación gold. El informe declara goldEvaluation=false y productionEligible=false.
- La cobertura reportada es 30/30 idiomas y 97/97 tags exactos en las particiones del corpus original. Es cobertura de datos propios por etiqueta, no certificación humana de cada variante ni evidencia de corpus externos regionales.
- El workflow Área 3 #47765140493 terminó correctamente. La integración Área 2→3 #47765140430 seguía activa en la última consulta.
- El ciclo externo RUNTIME-30 #47763891282 sigue sin resultado final visible; no se suman nuevos documentos ni pesos a las métricas hasta que termine.


### Resiliencia de adquisición CC0/dominio público — 2026-12-07 06:46 UTC

- El ciclo anterior #47763891282 alcanzó muestras válidas en los 30 idiomas, pero tres fuentes Gutenberg devolvieron HTTP 504 (francés, rumano y danés) después de los reintentos acotados. El job terminó antes del entrenamiento; esa adquisición parcial no se contabiliza como modelo entrenado.
- En los commits `5789d6bc` y `d0d2f355`, el colector ahora pone en cuarentena únicamente fallos transitorios HTTP 5xx por fuente y continúa con las demás. No se omiten fallos de licencia, procedencia, hash, parsing ni reconstrucción del runtime.
- El entrenamiento admite el subconjunto efectivamente descargado solo si conserva las 30 lenguas y el mínimo agregado de 4.000 puntos de código por lengua. Cada muestra sigue vinculada a una entrada exacta de la allowlist; el informe registra IDs y códigos de las fuentes temporalmente fallidas. Si una fuente previamente entrenada deja de estar presente, el control de versiones de checkpoint fuerza el reinicio seguro del agregado afectado.
- Se añadió una regresión que simula un 504 en una fuente inglesa y verifica que el resto puede completar la validación 30/30 sin rebajar derechos.
- La verificación sintética y de política RUNTIME-30 #47766312977 terminó en success. La nueva adquisición/entrenamiento privado #47766313100 superó compilación y allowlist y estaba en la etapa de adquisición/entrenamiento al registrar esta actualización; todavía no se publican cifras nuevas de entrenamiento.
- No se habilitaron Tatoeba, UD ni Common Voice genérico: sus pasos continúan deshabilitados por la política vigente. La ruta externa activa sigue limitada a las obras individualmente verificadas CC0/dominio público de la allowlist.
