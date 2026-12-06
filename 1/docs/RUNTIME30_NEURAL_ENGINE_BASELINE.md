# RUNTIME-30 — arquitectura neuronal propia, evolución v0.3.0

**Estado:** arquitectura propia v0.3.0 implementada e integrada al pipeline de adquisición/entrenamiento. El modelo usa ventana contextual de cuatro puntos de código, embeddings de idioma y posición relativa. El workflow de entrenamiento real se verifica por ejecución; no se afirma éxito hasta que termine adquisición, entrenamiento, evaluación holdout, consumo por runtime y limpieza. El checkpoint se escribe únicamente en el directorio privado temporal del runner y se elimina al finalizar CI.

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

El checkpoint `runtime30-char-context-window-v2` sustituye el baseline de un solo carácter por un predictor neuronal de ventana contextual de cuatro puntos de código. La representación compartida combina la media de los embeddings de los cuatro caracteres previos disponibles con un embedding aprendido específico del tag de idioma; una proyección `tanh` alimenta la cabeza softmax de siguiente carácter. Los gradientes actualizan embeddings de caracteres, embeddings de idioma y la cabeza de salida mediante SGD determinista.

La inferencia ahora exige un tag presente en el checkpoint y utiliza el mismo contexto y embedding lingüístico que el entrenamiento. La evaluación holdout reproduce exactamente esa ruta de inferencia, por idioma, con NLL y top-1. Checkpoints antiguos `runtime30-char-context-v1` no son compatibles con el esquema v2 y deben conservarse separados; no migrar pesos reinterpretando sus dimensiones.

**Alcance honesto:** esto mejora el contexto ortográfico local y el condicionamiento por idioma, pero sigue siendo un modelo neuronal pequeño de predicción de caracteres. No es todavía un encoder de documentos, Transformer, parser morfosintáctico ni modelo semántico. La pérdida de siguiente carácter no acredita comprensión. La arquitectura posterior deberá incorporar secuencias más largas, subpalabras/morfemas y objetivos multitarea, con evaluación fuera de obra y sin afirmar gold independiente.

## Evidencia del especialista lingüístico: abstención explícita por capa

El adaptador `Runtime30LanguageDocumentSpecialistEngine` ahora emite una evidencia `unavailable` por cada capa solicitada cuyo runtime no entregue perfiles: morfología, sintaxis, relaciones gramaticales, semántica contextual, relaciones semánticas, pragmática y ambigüedad. Cada abstención identifica la capa, versión del runtime y razón de indisponibilidad; no se inventa un análisis ni se confunde falta de recurso con una lectura negativa. Cuando hay perfiles reales, se conservan sus spans, estados y procedencia.

Esta mejora hace visibles los huecos de recursos en el orquestador. No agrega por sí sola reglas, léxicos ni cobertura lingüística nueva; las capas siguen dependiendo de recursos revisados disponibles en el runtime.


## Contexto documental y señal estadística condicionada

El motor neuronal ahora concatena `contextBefore` con el fragmento solicitado antes de construir su ventana contextual de cuatro puntos de código. No consume `contextAfter`, evitando fuga de información futura en la tarea de predicción del siguiente carácter. La evidencia indica si se usó contexto precedente y el tamaño de ventana, pero no devuelve el texto contextual.

El adaptador estadístico mantiene el conjunto de candidatos completo y añade el rango y log-likelihood del idioma solicitado (resolviendo tags regionales al idioma base). Esta señal es comparativa y no decisoria: no asigna idioma, variante ni confianza calibrada.


## Arquitectura neuronal contextual con posiciones relativas v0.3.0

El esquema `runtime30-position-aware-char-context-v3` añade embeddings relativos aprendidos a las cuatro posiciones de contexto. La entrada ya no reduce los caracteres previos a una media sin orden: cada carácter contribuye junto con su vector de distancia respecto del carácter objetivo. Entrenamiento, inferencia y evaluación holdout usan exactamente la misma codificación posicional; los gradientes actualizan embeddings de caracteres, idioma y posición, además de la cabeza softmax.

La migración es deliberadamente incompatible con v2: los checkpoints anteriores no contienen la matriz de posiciones y no se reinterpretan como v3. La validación estructural comprueba dimensiones y finitud de los tensores, esquema, vocabulario, tags de idioma, IDs de fuente, hiperparámetros y ledger de pérdidas por época. Las pruebas cubren determinismo, posiciones, predicción, round-trip, evaluación y rechazo de metadatos corruptos.

**Límite:** el cambio preserva el objetivo de predicción de siguiente punto de código. Aporta orden local al contexto, pero no constituye todavía un modelo de morfemas, sintaxis, semántica, pragmática ni comprensión narrativa. Esas capacidades siguen siendo responsabilidad del especialista lingüístico y de COMPRENSIÓN-30, con recursos y evaluación separados.
