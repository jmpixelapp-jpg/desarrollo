# RUNTIME-30 — arquitectura neuronal propia, evolución v0.4.0

**Estado:** arquitectura propia v0.4.0 implementada e integrada al pipeline de adquisición/entrenamiento. El modelo usa ventana contextual de ocho puntos de código, embeddings de idioma y posición relativa. El workflow de entrenamiento real se verifica por ejecución; no se afirma éxito hasta que termine adquisición, entrenamiento, evaluación holdout, consumo por runtime y limpieza. El checkpoint se escribe únicamente en el directorio privado temporal del runner y se elimina al finalizar CI.

## Qué se implementó

- Red neuronal de predicción de siguiente punto de código Unicode: embedding → capa oculta tanh → softmax.
- Entrenamiento con SGD, semilla fija y pérdida por época.
- Vocabulario compartido multilingüe con fallback <unk>; no presupone separación por espacios y conserva caracteres Unicode como puntos de código.
- Inferencia top-k e implementación del contrato Runtime30NeuralEngine. La salida es evidencia candidata ortográfica, nunca comprensión semántica o sintáctica.
- Serialización/deserialización de checkpoint con validación estructural. El módulo no escribe archivos: el entorno de entrenamiento debe custodiar el checkpoint fuera del repositorio.
- Bloqueo de entrenamiento para identificadores que no pertenezcan al conjunto exacto de fuentes autorizadas entregado por el cargador.

## Límites conocidos

Este baseline es un predictor neuronal local de siguiente punto de código con ventana contextual de cuatro puntos y posiciones relativas; no es un Transformer, LLM, parser, modelo de traducción ni motor semántico. Establece un primer ciclo reproducible de entrenamiento/inferencia, con alcance todavía ortográfico. Contexto de largo alcance, segmentación específica por escritura, multitarea y memoria de contexto siguen pendientes. La distribución de pesos permanece bloqueada hasta auditoría de memorización, privacidad y licencia.

## Ejecución y custodia

El llamador debe cargar únicamente documentos procedentes de data/external-corpus/authorized-literature-sources-v1.json, verificar cada obra/licencia/hash antes de entregar texto al entrenador y proporcionar el SHA-256 del manifiesto. No imprimir ni persistir el texto. Guardar la serialización únicamente en almacenamiento privado aislado; no subir checkpoint, vocabulario derivado ni corpus a Git.

## Evidencia de entrenamiento real 30/30 — workflow 47618690814

La ejecución [47618690814](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47618690814) terminó en `success`:
- 30/30 fuentes de la allowlist adquiridas y verificadas, 6.000 puntos de código por idioma (180.000 en total).
- 75% de cada muestra para entrenamiento (4.500 puntos) y 25% para holdout (1.500 puntos).
- Modelo neuronal v0.4.0 entrenado en 134.970 ejemplos, una época; pérdida final 2,570987. Holdout disjunto: 44.970 ejemplos, NLL 3,050505.
- Checkpoint efímero privado: 50.631 bytes, SHA-256 `54e9bed5d8460b46760145e2b117a452f75c7ceb021db0623801875a1571b3e9`.
- El runtime consumió el perfil y el bundle de tres motores en 30/30 idiomas. Texto bruto y checkpoint se eliminaron del runner al finalizar.

Este resultado acredita adquisición y entrenamiento real, pero no comprensión semántica, evaluación lingüística general ni persistencia de pesos para reutilización. El holdout procede de las mismas obras y no es gold independiente. La ejecución ocurrió antes del endurecimiento posterior del validador de checkpoints; ese cambio requiere repetir el workflow.

## Evidencia de esta entrega

La suite tests/runtime30-neural-engine.test.mjs cubre determinismo, descenso de pérdida, bloqueo de fuentes no autorizadas, predicción Unicode, condicionamiento por idioma, contexto sin fuga futura, round-trip y rechazo de checkpoints corruptos. Los resultados del commit actual deben confirmarse en CI. El entrenamiento con fuentes reales solo se declara al concluir el workflow dedicado.

## Integración de entrenamiento real con la allowlist

El pipeline dedicado `scripts/train-approved-literature-runtime30.mjs` entrega al entrenador neuronal propio la partición de entrenamiento (75%) de cada texto adquirido/verificado de la allowlist exacta de 30 obras. La partición final del 25% queda separada y se usa mediante `evaluateRuntime30NeuralModel` para calcular pérdida negativa media y exactitud top-1 de siguiente punto de código por variante/idioma. El entrenador produce un checkpoint JSON separado y privado, con hash SHA-256, IDs de fuentes, idiomas/variantes, hash de procedencia, semilla, hiperparámetros y pérdida por época.

Comando de ejecución controlada (la salida debe estar en una carpeta privada fuera del repositorio):

```bash
npm run train:approved-literature-runtime30 --prefix 1 -- --max-code-points=4000 --output=/ruta/privada/runtime30-profile.json
```

La ejecución genera junto al perfil el archivo `.neural-checkpoint.json` y el informe `.report.json`. El workflow público de CI los mantiene solo en el runner temporal y los elimina al terminar; por tanto, CI valida adquisición/entrenamiento/reproducibilidad, pero no conserva un checkpoint reutilizable a largo plazo. No se suben pesos ni textos a GitHub.

La evaluación holdout es interna a una única obra por idioma y mide predicción ortográfica de siguiente carácter. No acredita comprensión, generalización a otros géneros ni gold independiente.

## Arquitectura neuronal contextual multilingüe v0.2.0

El checkpoint `runtime30-char-context-window-v2` sustituye el baseline de un solo carácter por un predictor neuronal de ventana contextual de ocho puntos de código. La representación compartida combina la media de los embeddings de los cuatro caracteres previos disponibles con un embedding aprendido específico del tag de idioma; una proyección `tanh` alimenta la cabeza softmax de siguiente carácter. Los gradientes actualizan embeddings de caracteres, embeddings de idioma y la cabeza de salida mediante SGD determinista.

La inferencia ahora exige un tag presente en el checkpoint y utiliza el mismo contexto y embedding lingüístico que el entrenamiento. La evaluación holdout reproduce exactamente esa ruta de inferencia, por idioma, con NLL y top-1. Checkpoints antiguos `runtime30-char-context-v1` no son compatibles con el esquema v2 y deben conservarse separados; no migrar pesos reinterpretando sus dimensiones.

**Alcance honesto:** esto mejora el contexto ortográfico local y el condicionamiento por idioma, pero sigue siendo un modelo neuronal pequeño de predicción de caracteres. No es todavía un encoder de documentos, Transformer, parser morfosintáctico ni modelo semántico. La pérdida de siguiente carácter no acredita comprensión. La arquitectura posterior deberá incorporar secuencias más largas, subpalabras/morfemas y objetivos multitarea, con evaluación fuera de obra y sin afirmar gold independiente.

## Evidencia del especialista lingüístico: abstención explícita por capa

El adaptador `Runtime30LanguageDocumentSpecialistEngine` ahora emite una evidencia `unavailable` por cada capa solicitada cuyo runtime no entregue perfiles: morfología, sintaxis, relaciones gramaticales, semántica contextual, relaciones semánticas, pragmática y ambigüedad. Cada abstención identifica la capa, versión del runtime y razón de indisponibilidad; no se inventa un análisis ni se confunde falta de recurso con una lectura negativa. Cuando hay perfiles reales, se conservan sus spans, estados y procedencia.

Esta mejora hace visibles los huecos de recursos en el orquestador. No agrega por sí sola reglas, léxicos ni cobertura lingüística nueva; las capas siguen dependiendo de recursos revisados disponibles en el runtime.


## Contexto documental y señal estadística condicionada

El motor neuronal ahora concatena `contextBefore` con el fragmento solicitado antes de construir su ventana contextual de ocho puntos de código. No consume `contextAfter`, evitando fuga de información futura en la tarea de predicción del siguiente carácter. La evidencia indica si se usó contexto precedente y el tamaño de ventana, pero no devuelve el texto contextual.

El adaptador estadístico mantiene el conjunto de candidatos completo y añade el rango y log-likelihood del idioma solicitado (resolviendo tags regionales al idioma base). Esta señal es comparativa y no decisoria: no asigna idioma, variante ni confianza calibrada.


## Arquitectura neuronal contextual con posiciones relativas v0.4.0

El esquema `runtime30-position-aware-char-context-v3` añade embeddings relativos aprendidos a las cuatro posiciones de contexto. La entrada ya no reduce los caracteres previos a una media sin orden: cada carácter contribuye junto con su vector de distancia respecto del carácter objetivo. Entrenamiento, inferencia y evaluación holdout usan exactamente la misma codificación posicional; los gradientes actualizan embeddings de caracteres, idioma y posición, además de la cabeza softmax.

La migración es deliberadamente incompatible con v2: los checkpoints anteriores no contienen la matriz de posiciones y no se reinterpretan como v3. La validación estructural comprueba dimensiones y finitud de los tensores, esquema, vocabulario, tags de idioma, IDs de fuente, hiperparámetros y ledger de pérdidas por época. Las pruebas cubren determinismo, posiciones, predicción, round-trip, evaluación y rechazo de metadatos corruptos.

**Límite:** el cambio preserva el objetivo de predicción de siguiente punto de código. Aporta orden local al contexto, pero no constituye todavía un modelo de morfemas, sintaxis, semántica, pragmática ni comprensión narrativa. Esas capacidades siguen siendo responsabilidad del especialista lingüístico y de COMPRENSIÓN-30, con recursos y evaluación separados.


## Transparencia de locale en inferencia — 2026-12-06

La inferencia neuronal ya no oculta la diferencia entre una variante solicitada y la etiqueta presente en los embeddings de entrenamiento. Si no existe tag exacto, puede utilizar el embedding de la misma lengua base, pero informa en el payload `languageResolution: "base-language-fallback"`, `requestedLanguageTag` y `modelLanguageTag`, además de un diagnóstico explícito. Si no existe embedding exacto ni de la misma base, se abstiene y no devuelve predicciones.

Por tanto, entrenar una obra en `pt-PT` no cuenta como entrenamiento específico de `pt-BR`; el fallback permite una predicción candidata, pero no valida la variante. Se añadieron pruebas para fallback visible, locale exacto y abstención sin embedding.


## Holdout estratificado dentro de cada obra — 2026-12-06

El pipeline de las 30 fuentes autorizadas dejó de reservar únicamente el último 25% de cada muestra. Ahora divide cada obra en 16 bloques contiguos deterministas y reserva cada cuarto bloque para holdout, distribuyendo la evaluación por inicio, zonas intermedias y final del texto. Los otros 12 bloques alimentan el perfil estadístico y el modelo neuronal. Los conjuntos son disjuntos por puntos de código y los textos se mantienen transitorios.

El informe privado de entrenamiento usa schema 1.3.0 y registra explícitamente la estrategia, fracciones 75/25, número de bloques y separación. Este diseño reduce el sesgo de evaluar solo el cierre de cada obra; no convierte el holdout en un conjunto independiente de autores/obras ni en gold lingüístico.


## Checkpoint locale integrity — 2026-12-06

Checkpoint loading now verifies every stored language tag against the exact canonical RUNTIME-30 language catalogue. Unknown and non-canonical tags are rejected before inference. Regression coverage mutates a serialized checkpoint to `en-ZZ` and verifies parser rejection. Implementation commit: `0367ab35d7883819c170b1158f7bef1bef932771`; regression commit: `154678b5770184b4a94fc25a06fe387b766b9c66`. CI status is pending until the corresponding workflow reports completion.


## 2026-12-06 — entrenamiento real y preservación de fronteras

La ejecución [#47617808857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47617808857) entrenó el perfil estadístico y el modelo neuronal propio v0.3 con 30 obras allowlisted: 180.000 puntos de código muestreados, 150 registros estadísticos, 134.970 ejemplos neuronales, una época, pérdida 2,570987 y holdout interno de 44.970 ejemplos con NLL 3,050505. El runtime verificó el perfil y el bundle de tres motores en 30/30 idiomas. No fue una validación gold independiente ni demuestra comprensión semántica o sintáctica.

El checkpoint (50.631 bytes; SHA-256 `54e9bed5d8460b46760145e2b117a452f75c7ceb021db0623801875a1571b3e9`) existió solo en el directorio temporal privado del runner y se eliminó al terminar. La retención privada duradera aún no está configurada.

El pipeline actualizado preserva ahora las fronteras de los 16 bloques intercalados: cada bloque de entrenamiento/holdout es una secuencia independiente, evitando transiciones artificiales entre fragmentos separados. Los chunks estadísticos se extraen por puntos de código Unicode. El reporte pasa a schema `1.4.0` y expone métricas holdout e integración. La nueva ejecución sobre el código actualizado está pendiente; no se reutilizan los resultados de v0.3 como si fueran de esta nueva segmentación.


## 2026-12-06 — evolución v0.4.0: ventana contextual ampliada

Se amplió la ventana de contexto neuronal de 4 a 8 puntos de código, conservando embeddings de idioma y posiciones relativas aprendidas. El cambio incrementa el contexto disponible para la predicción de siguiente punto de código; **no convierte el modelo en parser morfológico, sintáctico o semántico**. El esquema del checkpoint cambia a `runtime30-position-aware-char-context-v4` para impedir la carga accidental de pesos v0.3 con dimensiones posicionales incompatibles. La validación de build, pruebas y reentrenamiento de corpus autorizado para v0.4 queda pendiente hasta completar CI.


## 2026-12-07 — evidencia v0.4.0 y contrato de runtime de 97 tags

La ejecución de entrenamiento real [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) terminó correctamente con 141 entradas de la allowlist adquiridas/procesadas y el motor neuronal v0.4.0 entrenado en los 30 idiomas base:
- 1.430.846 ejemplos de entrenamiento y vocabulario compartido de 6.295 unidades (límite 8.192).
- Ventana contextual de ocho puntos de código Unicode.
- NLL medio de holdout: 3,40818. Este indicador mide predicción de siguiente carácter; no demuestra comprensión lingüística.
- Checkpoint temporal: 2.213.216 bytes, SHA-256 `74456e342b5c20565117cb1f55efda200fe5442257bc87efe2e95be496bc74f9`.
- Bundle combinado: 72.242.953 bytes, SHA-256 `d11fcad735eab33641cf9b56ab2668fa53324f037b14c9bc0192aeb07a33ef18`.

El checkpoint y el bundle de esa ejecución fueron temporales y se eliminaron al terminar el runner. Esta evidencia no acredita persistencia durable ni que el último ciclo de entrenamiento actualmente en curso haya terminado.

El commit `03e413c789cf08f051c8876289762653e253921d` amplió la prueba de contrato del bundle para solicitar las 11 capas (ortografía, morfología, sintaxis, semántica, relaciones gramaticales, relaciones semánticas, pragmática, modismos, pragmática cultural, ambigüedad e integración) en los 97 tags catalogados. La ejecución de regresión [#47774578761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47774578761) terminó en éxito. Esta es cobertura técnica con fixtures sintéticos: confirma el contrato y la orquestación de motores, no la calidad lingüística de cada tag ni 97 modelos entrenados por separado.
