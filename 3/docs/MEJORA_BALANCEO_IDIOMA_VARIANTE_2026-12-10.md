# COMPRENSIÓN-30 — balanceo de entrenamiento por idioma y variante

**Fecha:** 2026-12-10  
**Área:** exclusivamente `3/`  
**Rama de trabajo:** `work/comprension30-locale-balanced-rnn-20261210`  
**Arquitectura anterior:** RNN Elman multitarea v0.8.0 / v6  
**Arquitectura candidata:** RNN Elman multitarea v0.9.0 / v7

## Diagnóstico

El entrenamiento anterior equilibraba tareas y clases, pero no la contribución de cada par exacto idioma/variante dentro de una misma tarea y clase. Un idioma o variante con muchos más ejemplos podía seguir dominando el gradiente aunque la lista de idiomas/variantes apareciera completa en el informe. La presencia de 30 idiomas y 97 variantes no equivale a contribución equilibrada ni a competencia validada.

## Cambio funcional

Se añadió ponderación por frecuencia de grupo `tarea:clase:idioma/variante`:

1. Cuenta ejemplos por par exacto para cada tarea y clase.
2. Calcula un peso de raíz inversa de frecuencia: `sqrt(total / (número_de_pares * cuenta_del_par))`.
3. Limita la razón máxima/mínima a 8:1 para evitar amplificar en exceso grupos pequeños y ruidosos.
4. Normaliza la media ponderada por número de ejemplos a 1 dentro de cada tarea/clase.
5. Multiplica este peso por los pesos existentes de tarea, clase y dificultad antes de aplicar el gradiente.

El algoritmo no inventa datos, no rellena pares ausentes y no modifica etiquetas. Los grupos sin ejemplos siguen siendo brechas de cobertura. La arquitectura se versiona a v0.9.0/v7 para impedir cargar silenciosamente checkpoints incompatibles.

## Diagnósticos reproducibles

El reporte del checkpoint ahora conserva:
- `localeLossWeights`: peso calculado para cada grupo tarea/clase/idioma/variante presente;
- `localeBalance.strategy`: identificador estable del método;
- cantidad de grupos, límite de razón, mínimo, máximo y media global por ejemplo.

Se añadió una prueba determinista con ocho ejemplos españoles y uno inglés por tarea/clase. La prueba verifica que el grupo menos representado recibe mayor peso por ejemplo, que la media ponderada por ejemplo permanece en 1 y que el límite declarado se respeta.

## Evidencia y límites

- Prueba nueva: `tests/narrative-neural-sequence-engine.test.mjs`, balanceo por par exacto idioma/variante.
- El fixture es sintético y solo demuestra el cálculo y su integración en el paso de pérdida.
- No es corpus humano, no es gold, no demuestra una mejora de recall ni comprensión narrativa.
- No se ejecutó entrenamiento privado con el feed DATA-195 en este cambio.
- Se mantiene el modelo de referencia y no se promueve la candidata a producción.
- CI Área 3 #48502306146: typecheck/build y **3.071/3.071 pruebas aprobadas**. Integración Área 2→3 #48502306099: suite de Área 3 **3.071/3.071** e integración **19/19** aprobadas. Integración transversal #48502306101: suite de Área 3 **3.071/3.071** e integración **34/34** aprobadas.
- Ambos workflows integrados terminan globalmente en failure por una prueba de Área 2 ajena a esta carpeta: `2/tests/neural-subword-language-model.test.mjs`, aserción `generated.length > "The author".length` (test 764). No se modifica Área 2 por el alcance exclusivo de este trabajo.
- No se ejecutó entrenamiento privado DATA-195 en esta validación. La evidencia de CI demuestra integridad del código y el fixture de ponderación, no mejora de recall ni comprensión.
- No se modificó ningún archivo fuera de `3/`.

## Próximo paso

Ejecutar CI completa y entrenamiento reproducible con paquetes DATA-195 de Área 2 que tengan derechos y procedencia revisados; comparar v0.9.0 contra v0.8.0 con la misma partición, semilla y presupuesto, informando precisión, recall, F1, lift y cobertura por cada idioma/variante. Mantener separadas las anotaciones de origen, las weak labels y el gold humano adjudicado.


## Addendum 2026-12-10 — señales de memoria/causalidad y entrenamiento integrado

Se amplió el detector de supervisión débil de memoria y causalidad con formas y construcciones de neerlandés, polaco, sueco, rumano, danés, noruego y urdu. La ampliación se limita a señales lingüísticas explícitas; no pretende resolver correferencia, causalidad implícita ni interpretación pragmática. Se añadió una prueba por idioma y capacidad.

La CI de Área 3 sobre el commit de esta ampliación aprobó **3.071/3.071 pruebas**, sin fallos ni omisiones. La ejecución DATA-77 v0.8.0 volvió a completar entrenamiento y evaluación, pero sus métricas permanecieron iguales; por tanto, no se atribuye mejora de modelo a la ampliación de señales. El informe de referencia externo v0.8.0 (2.465 ejemplos externos, 33 obras) mantiene recall débil de memoria 0%, causalidad 3,81% y coherencia 0%. La siguiente ejecución de corpus externo está en cola para comparar la versión con cambios integrados. Las métricas weak-label no equivalen a gold.


## Resultado v0.9.0 y siguiente paso v0.9.1 — 2026-12-10

La comparación externa v0.8.0/v0.9.0, con datos, seed, contexto y presupuesto iguales, elevó recall positivo macro de 19,04% a 29,30%, precisión positiva macro de 11,54% a 24,74%, F1 macro de 47,44% a 49,72% y exactitud balanceada macro de 47,91% a 51,30%. Son métricas weak-label. Recall de causalidad (6,50%), coherencia (12,06%) y personajes (10,53%) continúa bajo. Se detectó que la ampliación de ventanas de evidencia solo había generado 30 ventanas de escritos originales y ninguna de corpus externo. v0.9.1 añade ventanas externas solo para train positives con derechos, checksum, anotación weak verificada y continuidad/offset válidos; calibration/test y anotaciones source-annotation quedan excluidas. El reporte ahora incluye los pesos de tarea y de idioma/variante.


## v0.9.1 — fallo de offsets y corrección v0.9.2

La primera ejecución externa v0.9.1 superó adquisición, gates de derechos y preparación del paquete, pero el motor rechazó algunas ventanas porque compartían el offset inicial del span original con un texto derivado distinto. La ejecución se marca como fallida; no se conserva ni promueve checkpoint.

v0.9.2 construye un índice por obra/capítulo/offset de origen, conserva el texto asociado a cada posición y omite cualquier ventana externa que reutilice un offset ocupado por un texto distinto. Las ventanas idénticas de una misma posición entre tareas pueden compartir offset; los fragmentos distintos no. Se añadió una prueba específica para el conflicto de offset cero. Se conserva la validación estricta del paquete y no se fabrican offsets.


## v0.9.2 — resultado real y trade-off de ventanas externas

El entrenamiento externo v0.9.2 terminó correctamente con 2.536 ejemplos externos, 33 obras, 6.456 train combinados, 1.496 calibration y 10.368 test. Se añadieron 264 ventanas train-only (30 project-original y 234 external-corpus). El contexto seleccionado bajó de 94 a 90 tokens por el presupuesto de cómputo.

Comparado con v0.9.0 bajo el mismo holdout y semilla: recall positivo macro 29,30%→43,83% (+14,54 puntos), balanced accuracy macro 51,30%→52,42% (+1,12), pero precisión positiva macro 24,74%→19,22% (-5,52) y F1 macro 49,72%→46,28% (-3,44). El recall de memory/causal/coherence subió, pero las ventanas en dialogue/reference/temporal degradaron F1 de tareas que ya eran más fuertes y el contexto perdió cuatro tokens. v0.9.2 queda como candidato orientado a recall, no como mejor modelo general; v0.9.0 conserva el mejor F1 macro.

## v0.9.3 — ventanas externas selectivas

Se restringen las ventanas externas a las cabezas de menor recall observadas en v0.9.0: character, memory, event, causal y coherence. Se excluyen dialogue, reference y temporal de la ampliación externa para conservar su distribución y presupuesto de contexto; los escritos originales del proyecto siguen usando sus ventanas previas. Máximo una ventana externa por ejemplo, offsets estrictos y etiquetas weak. El objetivo es mantener la ganancia de recall de las cabezas débiles sin degradar las tareas fuertes ni reducir tanto el contexto.


## v0.9.3 — resultado comparativo con ventanas externas selectivas (2026-12-10)

Entrenamiento real completado con 2.536 ejemplos externos de 33 obras (train-only), 6.336 ejemplos de entrenamiento combinados, 1.496 calibration y 10.368 test. Seed 3012026, 92 tokens, 2 épocas. Se añadieron 144 ventanas train-only: 30 de textos originales del proyecto y 114 externas, restringidas a character (25), memory (23), event (5), causal (41) y coherence (20). No se generaron ventanas externas para dialogue, reference ni temporal.

| Métrica macro sobre ocho tareas | v0.9.0 | v0.9.2 | v0.9.3 |
|---|---:|---:|---:|
| Recall positivo (weak labels) | 29,30 % | 43,83 % | **44,53 %** |
| Precisión positiva (weak labels) | 24,74 % | 19,22 % | **22,99 %** |
| F1 macro (weak labels) | **49,72 %** | 46,28 % | 47,40 % |
| Exactitud balanceada macro | 51,30 % | 52,42 % | **54,25 %** |

v0.9.3 domina v0.9.2 en las cuatro métricas. Frente a v0.9.0, eleva recall +15,23 puntos y balanced accuracy +2,95, pero reduce precisión -1,75 y F1 -2,32. Por ello se conservan v0.9.0 (mejor F1 macro) y v0.9.3 (mejor recall/balanced accuracy) como candidatos experimentales distintos; ninguno es gold ni producción.

Recall por tarea v0.9.3: character 10,53%; memory 69,07%; event 39,55%; dialogue 66,27%; reference 32,92%; temporal 41,78%; causal 36,59%; coherence 59,57%. La precisión sigue siendo baja en memory (11,67%), event (11,42%), dialogue (13,87%), temporal (13,38%), causal (13,47%) y coherence (15,27%). Las evaluaciones siguen basadas en weak labels; se requiere gold humano independiente.

La adquisición externa cubre 30 idiomas base y 30/97 tags exactos (30,93%). El conjunto combinado DATA-77 + externo conserva cobertura declarada de 30 idiomas/97 tags, pero esto no significa que el corpus externo contenga 97 variantes. goldEvaluation=false y productionEligible=false.
