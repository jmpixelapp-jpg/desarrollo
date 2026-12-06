# RUNTIME-30 — arquitectura integrada de tres motores

**Fecha:** 2026-12-06  
**Estado:** arquitectura híbrida incorporada. Los adaptadores estadístico, neuronal y lingüístico y el orquestador concurrente están implementados; el motor neuronal propio v0.3.0 dispone de entrenamiento, inferencia y checkpoint verificable. La ejecución [47618690814](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47618690814) completó adquisición y entrenamiento real 30/30 (30 fuentes, 180.000 puntos de código), consumió el perfil y el bundle de motores en 30/30 y eliminó los artefactos privados al terminar. Una repetición [47621199460](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47621199460) está en curso para validar la versión actual del validador de checkpoints. No hay pesos persistentes disponibles: el checkpoint de CI fue efímero y no se publicó.  
**Ámbito:** exclusivamente `1/` (RUNTIME-30), 30 idiomas y 97 variantes catalogadas.

## Decisión de arquitectura

RUNTIME-30 se desarrollará como un sistema híbrido compuesto por tres motores cooperantes. Ninguno sustituye a los otros y los tres se desarrollan en paralelo, conectados mediante contratos tipados, evidencia trazable y pruebas de regresión.

1. **Motor estadístico:** aprende regularidades cuantificables de los corpus autorizados. La capacidad ya ejecutada es un perfil privado de n-gramas Unicode de caracteres 1–3. En el futuro puede incorporar estadísticas lingüísticas adicionales si existe autorización, datos adecuados y una evaluación que demuestre utilidad. Sus puntuaciones son evidencia candidata, no etiquetas lingüísticas ni comprensión.
2. **Motor neuronal multilingüe:** componente propio implementado en `runtime30-neural-engine.ts`, versión v0.4.0. La arquitectura actual usa embeddings de caracteres, idioma y posición relativa, proyección tanh y softmax para predecir el siguiente punto de código dentro de una ventana de cuatro puntos; incluye entrenamiento SGD determinista, inferencia top-k, generación autoregresiva con temperatura/semilla reproducible, evaluación holdout por idioma y serialización/validación de checkpoints. Es un baseline neuronal generativo de capacidad limitada: no equivale a un LLM, parser general ni comprensión semántica/sintáctica abierta. La generación debe evaluarse por idioma y no puede presentarse como texto gramaticalmente correcto sin pruebas. El código y las pruebas unitarias acreditan implementación; el entrenamiento con corpus externos, el consumo del checkpoint en el pipeline productivo y la evaluación en 30 idiomas/97 variantes solo se acreditan con workflows y métricas verificables. No se incorporan modelos, pesos, código ni APIs neuronales de terceros.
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
- Estos contratos son el punto común de integración. El baseline neuronal propio ya existe en código y dispone de pruebas de entrenamiento, inferencia y checkpoint; su conexión con el pipeline documental productivo y la validación cruzada de los tres motores siguen siendo trabajos separados que requieren CI verificable.

## Estado inicial de incorporación — 2026-12-06

- Motor estadístico: **implementado en alcance acotado**; el perfil Unicode n-grama 1–3 se entrenó con 30/30 fuentes/idiomas autorizados y fue consumido por el runtime. No equivale a un modelo lingüístico completo.
- Motor neuronal multilingüe: **baseline propio implementado** (v0.4.0 en esta rama, tras añadir generación autoregresiva); el entrenamiento externo reproducible está implementado en el pipeline, pero no se declara completado hasta verificar el workflow privado y el checkpoint resultante.
- Motor lingüístico especializado: **implementación parcial existente** en morfología, sintaxis, semántica, relaciones, pragmática y reconciliación; persisten límites de cobertura y de análisis abierto.
- Evaluación IA: política aprobada; medición por idioma/variante/capa pendiente de completar y registrar.
- Desarrollo: los cuatro frentes anteriores son simultáneos y deben reflejarse en bitácora, cambios de código, pruebas y estado.

## Orden inmediato de implementación (sin serializar los frentes)

1. Establecer contratos neutrales entre motores y puntos de integración en runtime.
2. En paralelo, ampliar análisis especializado y evaluación IA; mantener el entrenamiento estadístico autorizado reproducible.
3. Ampliar el baseline neuronal propio desde predicción local de caracteres hacia objetivos contextuales más largos, tokenización/segmentación multilingüe y cabezas multitarea; medir transferencia y sesgo por idioma/variante.
4. Ejecutar y auditar el pipeline privado de entrenamiento neuronal ya autorizado para las 30 fuentes exactas de la allowlist; verificar manifiesto, splits sin fuga, checkpoint privado, evaluación por idioma y pruebas de memorización antes de afirmar entrenamiento completado o distribuir artefactos.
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


## Incremento RUNTIME-30 — generación neuronal autoregresiva v0.4.0 (2026-12-06)

- Se amplió `runtime30-neural-engine.ts` con `generateRuntime30Text`, una API de generación autoregresiva que reutiliza la distribución neuronal de siguiente punto de código.
- La API admite idioma BCP 47 canónico, máximo de puntos generados, top-k, temperatura y semilla; la semilla usa un generador pseudoaleatorio local determinista.
- La respuesta separa el prompt normalizado del texto generado e informa longitud, idioma, modelo, versión, semilla, temperatura y top-k.
- Se mantienen límites estrictos: 1–512 puntos nuevos, top-k 1–32 y temperatura 0.1–2. No se aceptan prompts vacíos, idiomas no canónicos ni parámetros inválidos.
- Se añadieron pruebas de determinismo, conservación del prompt, validación de parámetros y generación con escritura china sin dividir pares sustitutos.
- La generación es una capacidad funcional de bajo nivel del baseline; no demuestra calidad literaria, comprensión semántica, razonamiento ni cobertura de 97 variantes.
- Evidencia de entrenamiento previo: la versión 0.3.0 completó una primera ejecución privada con el corpus sintético DATA-30 (1.940 documentos, 30/97; 429.448 ejemplos train; NLL holdout 5,3153; top-1 12,58%). El checkpoint temporal se eliminó después de evaluación. La versión 0.4.0 de esta rama añade generación, pero aún debe repetir entrenamiento/evaluación y mejorar los tags con top-1 cero; evidencia detallada en PR [#386](https://github.com/jmpixelapp-jpg/desarrollo/pull/386).
- Validación inicial: la primera suite detectó que un prompt compuesto solo por espacios se aceptaba; se corrigió la validación y se añadió el rechazo de prompts whitespace-only. También se alineó el texto del README raíz con el test de consistencia AI-evaluated. Nueva CI del HEAD corregido pendiente; no se afirma PASS hasta observarla.
- Próximos pasos simultáneos: ejecutar CI focal; evaluar la generación con holdouts disjuntos por idioma; ampliar tokenizer/contexto y objetivos de entrenamiento; continuar DATA-30 en Área 2 sin alterar sus ramas ni sus datos.
