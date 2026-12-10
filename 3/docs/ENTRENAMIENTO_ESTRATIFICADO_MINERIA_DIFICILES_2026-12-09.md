# COMPRENSIÓN-30 — entrenamiento estratificado y minería de ejemplos difíciles

**Fecha:** 9 de diciembre de 2026  
**Rama:** `work/comprension30-stratified-hard-mining-20261209`  
**Estado:** implementación propuesta en PR; validación CI y entrenamiento real pendientes.

## Problema observado

El entrenamiento secuencial aplicaba una permutación global aleatoria por época. Aunque ya ponderaba pérdida por tarea y clase, el orden de actualización no controlaba la concentración temporal de ejemplos de una clase/tarea. Tampoco conservaba una señal de dificultad entre épocas: todos los ejemplos recibían el mismo factor de dificultad.

## Cambio implementado

1. Agrupar índices por estrato `tarea:etiqueta`.
2. Barajar cada estrato con el generador pseudoaleatorio sembrado del entrenamiento.
3. Construir el orden de cada época por round-robin entre estratos. Cada ejemplo fuente aparece exactamente una vez por época; no se crean copias ni se cambian etiquetas.
4. Medir la dificultad por ejemplo mediante la pérdida logarítmica no ponderada de su predicción antes de la actualización.
5. Desde la segunda época, calcular por estrato la dificultad media y aumentar el peso únicamente de los ejemplos por encima de esa media. El incremento se limita por `hardExampleMiningRate` (rango [0,1]) y por un exceso relativo máximo de 2.
6. Normalizar los pesos de dificultad a media 1 dentro de cada estrato. La minería no reemplaza los pesos inversos de clase/tarea ni cambia el peso medio de cada estrato.

Configuración segura predeterminada tras la ablación: `samplingStrategy=global-shuffle` y `hardExampleMiningRate=0`. El perfil `task-label-stratified-round-robin` con tasa 0.5 queda disponible solo como experimento explícito; la tasa 0 permite aislar el efecto del orden. La semilla, configuración y métricas del reporte permiten repetir la ejecución.

## Evidencia incorporada al checkpoint

- `samplingStrategy`: identifica `task-label-stratified-round-robin`.
- `hardExampleMiningRate`: intensidad aplicada.
- `hardExampleMiningReweightedExamples`: cantidad de ejemplos cuyo peso normalizado fue superior a 1 en la última época.
- `meanHardExampleWeight`: media observada de los pesos normalizados (debe ser 1 salvo tolerancia numérica).

## Comparación diagnóstica reproducible DATA-77

Dos ejecuciones completadas con los mismos 1.940 documentos, 3.686 ejemplos train, 1.496 calibration y 10.368 evaluation (0 ejemplos externos) permitieron detectar una regresión antes de cambiar el criterio de selección:

| Ejecución | Versión | Recall positivo macro | Precisión positiva macro |
|---|---:|---:|---:|
| Baseline PR #663 | 0.5.0 | 0.3328 | 0.1506 |
| Candidato estratificado/minería, selección antigua | 0.6.0 | 0.2211 | 0.0968 |

El candidato inicial empeoró ambas métricas; por tanto, el equilibrado y la minería por sí solos **no demostraron mejora**. La ejecución candidata también reveló un error de signo exclusivamente en el acumulador informativo de `trainingLoss` (la fórmula de gradiente no dependía de ese acumulador); se corrigió y se añadió una aserción de pérdida no negativa.

Una tercera ejecución con selección F2-first y la tasa de minería explícita `0.5` obtuvo recall positivo macro **0.2348**, precisión positiva macro **0.1786** y F2 positivo macro **0.1643**. Frente al baseline, la precisión sube, pero recall y F2 siguen por debajo; por tanto, tampoco se acepta como mejora. La suite completa de COMPRENSIÓN-30 y typecheck/build de Área 3 sí pasan en ese commit.

La comparación justifica cambiar la selección de hiperparámetros a F2 positivo primero. La ejecución final de ese cambio sigue pendiente y deberá compararse con el baseline usando exactamente el mismo split. Las métricas anteriores son concordancia con weak labels, no gold humano.

## Selección de checkpoints orientada a recuperar positivos

La evaluación diagnóstica DATA-77 mostró que el criterio anterior priorizaba el F1 balanceado antes que el F2 positivo. En un escenario donde las etiquetas positivas son escasas y la red tiene poca separación, ese orden puede seleccionar un checkpoint que predice casi todo como negativo. Se invierte el orden de selección: F2 positivo macro y recall positivo macro son primarios; F1 balanceado y exactitud balanceada son salvaguardas secundarias. La calibración conserva sus límites de precisión positiva ajustada por prevalencia y recall negativo mínimo del 50 %, de modo que no se autoriza una predicción indiscriminada de positivos.

Esta modificación cambia la selección de candidato, no las etiquetas ni los umbrales de evaluación. Debe volver a entrenarse y evaluarse con el mismo split por obra antes de declarar cualquier mejora.

## Resultado de la ablación controlada DATA-77

La ejecución de tres candidatos con los mismos 1.940 documentos, 3.686 ejemplos, semilla, pesos de clase, 96 tokens y dos épocas seleccionó:

| Muestreo | Minería difícil | F2 positivo macro en calibración |
|---|---:|---:|
| Estratificado round-robin | 0.5 | 0.2518 |
| Estratificado round-robin | 0.0 | 0.2363 |
| Barajado global | 0.0 | **0.3244** |

El candidato elegido fue barajado global sin minería. En el test aislado reprodujo exactamente el baseline v0.5.0: recall positivo macro 0.3328, precisión positiva macro 0.1506 y F2 positivo macro 0.2288. La coincidencia de métricas indica que las dos opciones nuevas no justifican sustituir todavía el régimen anterior.

Por ello, el motor mantiene **barajado global y minería desactivada como valores predeterminados seguros**. El muestreo estratificado y la minería difícil permanecen disponibles como opciones explícitas de experimento; solo se promoverán si superan el baseline en test sin usarlo para seleccionar.

## Diseño de la ablación controlada de muestreo/minería

Se añade una tercera configuración de entrenamiento para comparar, con los mismos pesos por clase y semilla:
- estratificado + minería 0.5;
- estratificado + minería 0.0;
- barajado global + minería 0.0 (control comparable al régimen anterior).

Los tres candidatos reciben dos épocas y el mismo presupuesto de contexto; la calibración selecciona por F2 positivo macro y el test queda fuera de la selección. Este experimento separa el efecto de la minería difícil del efecto del orden estratificado. No se dará por buena la nueva estrategia si no recupera al menos el F2/recall del baseline sin degradar precisión y balanced accuracy de forma inaceptable.

## Corrección de continuidad de memoria entre capítulos

La CI detectó que el estado recurrente del capítulo anterior podía perder influencia efectiva después de procesar el siguiente capítulo. Se añadió un carry residual explícito en el límite de capítulo: la nueva representación conserva el 50 % del estado anterior y combina el 50 % con la salida recurrente del capítulo actual. Este mecanismo evita que la contracción del RNN borre silenciosamente todo el estado previo.

El carry es una política determinista de persistencia, no una compuerta aprendida ni prueba de que el modelo recuerde correctamente cada hecho. Debe evaluarse con pruebas de retención, interferencia, actualización y olvido selectivo sobre secuencias multi-capítulo antes de considerarlo memoria narrativa fiable.

## Pruebas y validación

Se añade una regresión de entrenamiento que comprueba estrategia, intensidad, normalización y rechazo de valores fuera de rango. La prueba utiliza exclusivamente fixtures `synthetic-test` con habilitación explícita de test.

La ejecución de CI y el entrenamiento DATA-77 se disparan mediante PR. Hasta que terminen, el resultado es **pendiente**: no se atribuye mejora a recall, F1, comprensión, idiomas ni variantes. La comparación válida debe conservar el mismo split por obra y reportar métricas por las ocho tareas, idioma y variante; la partición test no puede intervenir en la selección del modelo.

## Límites que permanecen

- La minería optimiza el régimen de actualización, pero no corrige etiquetas débiles erróneas ni crea gold humano.
- El codificador sigue siendo un Elman-RNN con embeddings Unicode hash; no equivale a comprensión semántica integral ni garantiza memoria factual a través de libros completos.
- Los 30 idiomas y 97 variantes son el catálogo objetivo, no una afirmación de validación independiente. La aceptación lingüística requiere evidencia por par idioma-variante.
- Los datos de corpus externos solo pueden utilizarse tras la revisión de derechos, licencia, privacidad, procedencia y finalidad de cada fuente/release. Los lotes históricos en cuarentena siguen excluidos.
- No se modifica calibración/test ni se utilizan esas particiones para seleccionar ejemplos difíciles.

## Criterio de aceptación posterior a CI

Aceptar la mejora únicamente si:
1. typecheck, build y suites unitarias/integración terminan correctamente;
2. el entrenamiento consume todos los ejemplos conciliados una sola vez por época;
3. el reporte confirma la estrategia y pesos normalizados;
4. la comparación de baseline y candidato se realiza con idénticas particiones por obra;
5. recall positivo aumenta sin colapso de precisión, especificidad o balanced accuracy;
6. no se presenta weak-label como anotación humana independiente.


## Límite de contexto acumulado en historias completas

La evaluación externa MCM detectó que concatenar todos los capítulos anteriores podía superar el máximo de entrada del estado recurrente (262.144 caracteres), incluso cuando cada fragmento individual era válido. La corrección conserva íntegra la evidencia actual y limita el historial por la izquierda, priorizando los fragmentos previos más recientes; evita que el acumulado exceda el presupuesto de inferencia. Una regresión reproduce una historia con 16 fragmentos largos. Este límite es una política de ventana contextual, no memoria ilimitada ni evidencia de comprensión de libros completos.
