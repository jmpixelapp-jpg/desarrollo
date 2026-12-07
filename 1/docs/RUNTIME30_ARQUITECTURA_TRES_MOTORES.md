# RUNTIME-30 — arquitectura integrada de tres motores

**Fecha:** 2026-12-06  
**Estado (actualizado 2026-12-07):** arquitectura híbrida incorporada: motores estadístico, neuronal y lingüístico especializado, adaptadores y orquestador concurrente implementados. El workflow privado [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) terminó `success`: adquirió y procesó las 141 entradas del registro aprobado; entrenó el motor neuronal propio v0.4.0 con 30/30 idiomas base, 1.430.846 ejemplos de entrenamiento, vocabulario de 6.295 unidades (límite 8.192), ventana contextual de 8 puntos de código y NLL medio de holdout 3,40818. El checkpoint neuronal temporal fue de 2.213.216 bytes, SHA-256 `74456e342b5c20565117cb1f55efda200fe5442257bc87efe2e95be496bc74f9`; el bundle conjunto fue de 72.242.953 bytes, SHA-256 `d11fcad735eab33641cf9b56ab2668fa53324f037b14c9bc0192aeb07a33ef18`. El workflow verificó el runtime y eliminó el directorio temporal al finalizar. Por tanto, el entrenamiento real v0.4.0 sí está acreditado, pero la retención privada persistente del checkpoint sigue pendiente: no hay pesos persistentes disponibles ni checkpoints públicos. El estado `success` no acredita comprensión lingüística profunda ni entrenamiento separado de las 97 variantes.  
**Ámbito:** exclusivamente `1/` (RUNTIME-30), 30 idiomas y 97 variantes catalogadas.

## Actualización de preentrenamiento especialista — 2026-12-06

- El pipeline privado `train-approved-literature-runtime30.mjs` incluye ahora un recorrido autosupervisado de las nueve capas especialistas (morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, idiomatismos y ambigüedad) sobre los mismos segmentos de entrenamiento autorizados y sin introducir los bloques holdout.
- El perfil especialista se genera por idioma y queda fuera del runtime de producción mientras no haya recursos lingüísticos exactos revisados. Sus observaciones son señales distribucionales, no análisis ni etiquetas lingüísticas.
- El schema del artefacto se elevó a `runtime30-specialist-corpus-pretraining/1.1.0`. Las características se agregan por su forma literal únicamente durante la ejecución en memoria y se serializan como SHA-256 de 64 caracteres; no se conservan cadenas literales. Esto evita que colisiones del índice FNV-1a anterior fusionen características distintas. Los hashes no son anonimización: las características cortas o frecuentes pueden ser objeto de ataques de diccionario, por lo que el checkpoint y sus hashes siguen siendo privados y requieren controles de acceso.
- TypeScript/build y la regresión del nuevo formato pasaron en [CI #47634270618](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270618): 2.385/2.385 pruebas y 9/9 guardas aprobadas. El entrenamiento real y la generación del checkpoint privado quedaron completados en el workflow dedicado [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866); el perfil especialista se calculó en el runner temporal, pero no se conserva como recurso productivo revisado.
- El checkpoint especialista es privado y efímero en CI; no se sube a GitHub ni se incorpora automáticamente al producto. La evaluación de las capas productivas continúa dependiendo de recursos revisados y de evidencia de runtime, no de la mera existencia de un perfil de preentrenamiento.

---

## Decisión de arquitectura

RUNTIME-30 se desarrollará como un sistema híbrido compuesto por tres motores cooperantes. Ninguno sustituye a los otros y los tres se desarrollan en paralelo, conectados mediante contratos tipados, evidencia trazable y pruebas de regresión.

1. **Motor estadístico:** aprende regularidades cuantificables de los corpus autorizados. La capacidad ya ejecutada es un perfil privado de n-gramas Unicode de caracteres 1–3. En el futuro puede incorporar estadísticas lingüísticas adicionales si existe autorización, datos adecuados y una evaluación que demuestre utilidad. Sus puntuaciones son evidencia candidata, no etiquetas lingüísticas ni comprensión.
2. **Motor neuronal multilingüe:** componente propio entrenable. La versión actual v0.4.0 implementa embeddings compartidos de caracteres, embeddings de idioma y posición relativa, proyección tanh y cabeza softmax para predecir el siguiente punto de código en una ventana de ocho puntos. Dispone de entrenamiento SGD determinista, inferencia top-k, evaluación holdout por idioma y serialización/validación de checkpoint. El alcance sigue siendo ortográfico local; no debe describirse como comprensión semántica o sintáctica. El entrenamiento privado v0.4.0 ya está acreditado por [workflow #47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866): 30/30 idiomas base, 1.430.846 ejemplos, vocabulario 6.295/8.192 y NLL medio de holdout 3,40818. El checkpoint se eliminó al terminar el runner; la retención privada persistente sigue pendiente. No se incorporan código, APIs, servicios, pesos ni modelos preentrenados de terceros.
3. **Motor lingüístico especializado:** integra y razona sobre morfología, sintaxis, semántica, relaciones gramaticales y semánticas, ambigüedad, pragmática, modismos y matices culturales. Conserva alternativas, offsets, procedencia y explicaciones; puede abstenerse cuando no hay evidencia suficiente.

## Flujo cooperativo

- El motor estadístico aporta señales de distribución, escritura y regularidades observadas.
- El motor neuronal aporta representaciones y puntuaciones contextuales, siempre con versión, procedencia y límites conocidos.
- El motor especializado aporta análisis explícitos, reglas y recursos por idioma/variante, relaciones tipadas y restricciones lingüísticas.
- Un reconciliador compara evidencias, detecta contradicciones, conserva lecturas alternativas y decide si existe soporte suficiente para emitir una interpretación.
- Ninguna puntuación estadística o neuronal puede sobrescribir silenciosamente evidencia lingüística explícita ni forzar una lectura única ante ambigüedad.

## Desarrollo simultáneo: frentes permanentes

Los siguientes frentes avanzan en paralelo; no se espera que uno termine para iniciar los demás:

### A. Motor estadístico
- Mantener y auditar el pipeline autorizado existente.
- Mejorar cobertura y robustez de perfiles sin conservar texto fuente ni n-gramas literales.
- Medir sesgo por tamaño de muestra, género, época, escritura y variante.
- Exponer puntuaciones como evidencia calibrable/diagnóstica, no como certeza.

### B. Motor neuronal multilingüe
- Definir interfaces de encoder, tokenizer/segmentador, cabezas de tarea, entrenamiento, inferencia y serialización.
- Diseñar un baseline pequeño propio y comparar objetivos autosupervisados y multitarea; documentar coste, memoria, latencia y cobertura de escrituras.
- Mantener separación por idioma/variante cuando sea necesaria y compartir parámetros solo cuando las pruebas demuestren transferencia útil.
- Crear un pipeline reproducible con semillas, splits, hashes, manifiestos, versionado de arquitectura y evaluación adversarial.
- No descargar ni integrar modelos/pesos de terceros.
- **Autorización neuronal expresa vigente:** desde 2026-12-06, `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` permite entrenar privadamente el modelo neuronal propio con las mismas 30 fuentes exactas de la allowlist. No amplía el conjunto de fuentes ni autoriza modelos/pesos/código/APIs de terceros. Checkpoints privados y trazables; distribución bloqueada hasta auditoría específica de licencia, privacidad y memorización. Ver [autorización neuronal](RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md).

### C. Motor lingüístico especializado
- Extender análisis morfológico y sintáctico más allá de coincidencias de plantillas.
- Ampliar interpretación contextual, papeles semánticos, negación, modalidad, tiempo, causalidad y correferencia.
- Fortalecer relaciones gramaticales/semánticas y reconciliación entre capas.
- Ampliar pragmática, actos de habla, registro, idiomatismos, ironía, metáfora y variación cultural.
- Tratar explícitamente segmentación y recursos específicos para chino, japonés, tailandés y vietnamita, además de escrituras mixtas y variantes.

### D. Integración y evaluación IA
- Mantener pruebas por idioma base, variante, escritura, fenómeno y capa.
- Evaluar casos normales, negativos, ambiguos, adversariales, ruido, mezcla de idiomas y abstención.
- Ejecutar una evaluación principal y una revisión adversarial; documentar desacuerdos e incertidumbre.
- Medir precisión/recall/F1 solo con referencias adecuadas; en otro caso informar cobertura, consistencia, errores y abstención.
- No etiquetar casos IA como `human-gold` o `independent-gold`.
- Ejecutar regresiones cruzadas cada vez que cambie cualquiera de los tres motores.

## Contratos e integración

Las interfaces deben evitar acoplamiento directo entre implementaciones. Cada evidencia intercambiada debe declarar, como mínimo:
- `engine` y `engineVersion`;
- `languageTag` y variante aplicable;
- `layer` y tipo de evidencia;
- offsets y unidad de offset (UTF-16 en las APIs actuales);
- `sourceKind`, procedencia y versión del recurso/modelo;
- puntuación y significado de esa puntuación (sin llamar probabilidad a una puntuación no calibrada);
- alternativas, contraevidencia, incertidumbre y motivo de abstención.

La salida consolidada debe preservar el ledger de evidencia y permitir reconstruir por qué se eligió, mantuvo o rechazó cada interpretación.

## Política de datos, licencias y privacidad

- Para el motor estadístico y el neuronal, seguir estrictamente `AGENTS.md`, `PROJECT_PERMISSIONS.md`, `1/docs/EXTERNAL_CORPUS_TRAINING_POLICY.md`, `1/docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md` y la allowlist exacta `1/data/external-corpus/authorized-literature-sources-v1.json`.
- El motor estadístico usa la autorización `OWNER-CC0-PD-TRAINING-2026-12-05`; el motor neuronal propio usa la ampliación `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`. Ambos permisos cubren solo las mismas 30 fuentes exactas y no habilitan fuentes nuevas.
- El entrenamiento neuronal privado con esas 30 fuentes ya está autorizado; no solicitar una autorización adicional para ese uso. Comprobar licencia/procedencia por obra antes de cada adquisición y registrar cada ejecución.
- Los datos sintéticos originales pueden usarse para pruebas de contrato y desarrollo, pero no deben presentarse como exposición lingüística auténtica ni como gold.
- No almacenar ni subir corpus bruto, extractos, OCR, frases fuente o datos privados. No copiar código de terceros.

## Criterios de avance verificable

Un motor no se considera terminado por tener documentación o compilar:
- **Estadístico:** pipeline real reproducible, procedencia/licencia verificada, artefacto derivado privado, consumo por runtime y evaluación de sesgo/calidad.
- **Neuronal:** arquitectura propia implementada, entrenamiento reproducible autorizado, checkpoint propio, inferencia integrada, evaluación por idioma/variante/tarea, robustez y mediciones de recursos.
- **Especializado:** capacidades ejecutadas en runtime con recursos versionados, cobertura explícita y pruebas lingüísticas funcionales por fenómeno.
- **Integración:** trazabilidad entre motores, resolución conservadora de conflictos, abstención correcta y regresiones cruzadas aprobadas.

Los resultados de CI demuestran propiedades técnicas, no comprensión universal. No publicar porcentajes de capacidad sin una medición reproducible y su denominador.

## Primera implementación de contratos — 2026-12-06

- Se añadió `1/src/language-engine-contracts.ts`: contratos TypeScript para los motores estadístico, neuronal y lingüístico especializado; petición común; evidencia con idioma/capa/versión/procedencia/spans UTF-16; bundle de motores; y reconciliación conservadora inicial.
- La reconciliación conserva todo el ledger, no selecciona por puntuaciones crudas, deja múltiples lecturas como ambiguas, detecta contradicción superpuesta y se abstiene si no hay evidencia `supported`.
- Se añadió `1/tests/language-engine-contracts.test.mjs` con casos de selección única, ambigüedad, contradicción y abstención.
- Estos contratos son el primer punto de integración, no una afirmación de que el modelo neuronal ya exista ni de que los motores estén conectados al pipeline documental de producción. La integración real y la ejecución de CI quedan pendientes de verificación.

## Estado inicial de incorporación — 2026-12-06

- Motor estadístico: **implementado en alcance acotado**; el perfil Unicode n-grama 1–3 se entrenó con 30/30 fuentes/idiomas autorizados y fue consumido por el runtime. No equivale a un modelo lingüístico completo.
- Motor neuronal multilingüe: **aprobado como componente de arquitectura; no implementado ni entrenado todavía**.
- Motor lingüístico especializado: **implementación parcial existente** en morfología, sintaxis, semántica, relaciones, pragmática y reconciliación; persisten límites de cobertura y de análisis abierto.
- Evaluación IA: política aprobada; medición por idioma/variante/capa pendiente de completar y registrar.
- Desarrollo: los cuatro frentes anteriores son simultáneos y deben reflejarse en bitácora, cambios de código, pruebas y estado.

## Orden inmediato de implementación (sin serializar los frentes)

1. Establecer contratos neutrales entre motores y puntos de integración en runtime.
2. En paralelo, ampliar análisis especializado y evaluación IA; mantener el entrenamiento estadístico autorizado reproducible.
3. Crear baseline neuronal propio (encoder y tokenizer/segmentador iniciales) sin dependencias ni pesos externos; ejecutar pruebas de forma, Unicode, batching, determinismo y consumo de recursos.
4. Preparar pipeline de entrenamiento neuronal aislado y reproducible, pero no ejecutar con corpus externo hasta que exista autorización específica.
5. Integrar salidas de los motores mediante reconciliación conservadora y pruebas de contradicción/ambigüedad.
6. Actualizar el estado real con commits, workflows, métricas, limitaciones y siguientes cambios funcionales.


## Endurecimiento del contrato de ejecución — 2026-12-06

El orquestador de los tres motores valida ahora la entrada antes de ejecutar trabajos concurrentes:

- exige un tag BCP 47 canónico exacto del catálogo RUNTIME-30; rechaza tags desconocidos, variantes no catalogadas, los tags especiales und/mul y alias con casing no canónico, sin fallback silencioso;
- valida cada capa solicitada contra el conjunto explícito de capas soportadas;
- exige texto y contextos de tipo cadena;
- limita el texto analizado a 1.048.576 unidades UTF-16 y el contexto externo combinado a 65.536;
- conserva la ejecución concurrente, el ledger completo de evidencias y las contradicciones sin forzar una interpretación única.

Se añadieron regresiones para tags desconocidos/no canónicos, variantes exactas, capas inválidas, tipos de contexto y límites de tamaño. Esto fortalece integración y seguridad de entrada; no demuestra por sí solo cobertura lingüística para los 97 tags.


## Aislamiento de latencia entre motores — 2026-12-06

El orquestador admite ahora un plazo independiente por motor (5.000 ms por defecto; rango configurable de 1 a 60.000 ms). Si un motor no responde dentro del plazo, se registra como fallo `ENGINE_TIMEOUT`; los resultados de los otros motores se conservan y el resultado global queda `partial`, sin bloquear indefinidamente el análisis del editor. La cancelación física del trabajo interno no se promete: el deadline limita la espera del orquestador, no aborta una operación que no implemente cancelación.

Se añadieron pruebas con un motor que nunca resuelve, comprobando que los otros dos motores devuelven evidencia y que los límites de configuración se validan.

## Actualización de estado tras el primer entrenamiento autorizado — 2026-12-07

Esta sección **sustituye los estados iniciales históricos** de los apartados anteriores que indicaban que el motor neuronal no estaba implementado o que faltaba autorización para entrenar. La autorización del propietario está vigente y el primer ciclo real terminó correctamente en GitHub Actions run [47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866).

- **Estadístico:** reconstrucción real completada con 141 fuentes validadas y 30 perfiles de idioma base. El perfil sigue siendo ortográfico/distribucional; no es un analizador sintáctico o semántico.
- **Neuronal:** arquitectura propia v0.4.0 entrenada realmente con 1.430.846 ejemplos, una época y 30 embeddings de idioma base. Holdout de 3.057.068 ejemplos, NLL 3.408183061272604. La tarea es predicción del siguiente punto de código; no es un LLM ni un parser.
- **Especialista:** preentrenamiento completado con 1.692 documentos y nueve capas distribucionales en 30 idiomas base. Las capas no equivalen a análisis lingüístico gold y deben seguir conectándose a recursos exactos y salidas del runtime.
- **Integración/evaluación:** orquestador y ledger existen, pero la matriz lingüística IA de 97 tags × 6 dimensiones × 5 escenarios no está completa. Las pruebas de contratos/CI no se contabilizan como evaluación lingüística.
- **Variantes:** ninguna variante se declara entrenada independientemente por herencia del idioma base. El informe de entrenamiento marca expresamente variantTrainingStatus: not-trained-separately.
- **Persistencia:** el transporte cifrado de checkpoints existe, pero el almacenamiento remoto no estaba configurado en ese ciclo. Los artefactos se mantuvieron en temporales privados y se eliminaron al terminar; por tanto, no hay todavía checkpoint persistente recuperable ni entrenamiento incremental acreditado.

Los siguientes desarrollos se ejecutan en paralelo: (A) ampliar entrenamiento estadístico/neuronal con controles por idioma y cobertura de escritura; (B) mejorar el objetivo neuronal más allá del siguiente carácter, sin exagerar capacidades; (C) convertir perfiles especialistas en evidencia runtime respaldada por recursos revisados; (D) ejecutar la evaluación IA y las regresiones por tag exacto. Toda promoción requiere evidencia reproducible, no solo pérdida de entrenamiento o compilación.


## Auditoría de ejecución verificable — 2026-12-07, workflow #47754018866

Esta sección registra lo que el workflow ejecutó realmente, separando preentrenamiento de capacidad lingüística disponible en el runtime:

- **Adquisición:** 141/141 entradas de la allowlist adquiridas y validadas durante la ejecución; 30/30 idiomas base alcanzados. El muestreo acumulado fue de 12.229.783 puntos de código y 10.044 registros estadísticos. Los textos fuente, OCR y perfiles temporales se eliminaron al finalizar; rawTextPersisted=false y rawTextUploaded=false.
- **Motor estadístico:** perfil privado generado para 30/30 idiomas, 10.044 registros, 54.042.120 bytes, SHA-256 eb638e17a4eee6fa021ff93aeebd8fb41c718d2451f80885376dcc7ed8bf7c75. El holdout informó Top-1 1,0 y Top-3 1,0 en la tarea acotada de siguiente carácter; estas métricas no representan precisión lingüística general.
- **Motor neuronal:** entrenamiento propio completado para 30/30 idiomas base, 1.430.846 ejemplos, una época, vocabulario 6.295/8.192 y ventana de ocho puntos de código; holdout de 3.057.068 ejemplos, NLL medio 3,408183. La cobertura de puntos de código fue 99,9406 %, pero la cobertura de tipos distintos fue 89,7955 %; japonés, coreano y chino concentran parte importante de los tipos fuera de vocabulario. No se entrenaron parámetros por separado para las 97 variantes: el informe declara not-trained-separately. La prueba automatizada de routing ejercita las 97 etiquetas y sus fallbacks a idioma base; eso no equivale a entrenamiento ni evaluación lingüística de cada variante.
- **Preentrenamiento del especialista:** se procesaron 1.692 secuencias para nueve capas en 30 idiomas (morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, modismos y ambigüedad). Es preentrenamiento autosupervisado distribucional, no etiquetas lingüísticas ni un parser. En la verificación del runtime, las nueve capas devolvieron estado unavailable en las 30 lenguas: no hay recursos especialistas productivos conectados que respalden esas capacidades. No contar esas capas como comprensión implementada/ejecutada.
- **Integración:** los tres adaptadores se ejecutaron sin fallo técnico en los 30 idiomas base, pero el motor especialista no aportó evidencia disponible para las nueve capas anteriores. La integración técnica no significa que las tres ramas aporten análisis útil en cada solicitud.
- **Checkpoints:** la ejecución terminó correctamente, pero los tres secretos RUNTIME30_CHECKPOINT_STORE_URL, RUNTIME30_CHECKPOINT_STORE_TOKEN y RUNTIME30_CHECKPOINT_ENCRYPTION_KEY estaban vacíos. Se entrenó desde cero y se borraron los checkpoints temporales. No existe evidencia de retención privada persistente ni de reanudación incremental completada.

### Próximas tareas técnicas derivadas de esta auditoría

1. Conectar almacenamiento privado cifrado y demostrar un ciclo pull → reanudación incremental → push → pull de verificación, sin exponer pesos en el repositorio público.
2. Desarrollar recursos especialistas utilizables por idioma y variante; comenzar por morfología y sintaxis con evidencia explícita, abstención y pruebas adversariales. El preentrenamiento estadístico no debe activar automáticamente esos recursos.
3. Extender el informe de evaluación IA a una matriz de 97 variantes × capas, con resultados reales por variante y estado explícito de fallback; no reutilizar métricas del idioma base como aprobación de la variante.
4. Aumentar cobertura de vocabulario por tipos para escrituras logográficas y silábicas, especialmente ja, ko y zh, antes de ampliar la afirmación de cobertura neuronal.

El resultado de este workflow es evidencia de adquisición y entrenamiento real; no acredita comprensión profunda, aceptación lingüística AI-evaluated por variante ni retención privada permanente.
