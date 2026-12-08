# Ejecución paralela DATA-30 + RUNTIME-30 + COMPRENSIÓN-30

**Fecha de corte:** 2026-12-06  
**Base:** `main` en `68adbfedbc2aa5fe2eb7de598d6e7b231c246cc4`  
**Rama de registro:** `work/data30-parallel-execution-evidence-20261206`

## 1. Evidencia de entrenamiento neuronal real ya ejecutado

Workflow: [RUNTIME-30 run #47617808857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47617808857)  
Commit entrenado: `0243509273d9c8a9f06cbef6475fd6fd3036cbc2`  
Resultado del job: `success`.

El job adquirió 30 obras individuales del registro autorizado y ejecutó el entrenador propio. El código de ese commit era `runtime30-position-aware-char-context-v3`, versión `0.3.0`, ventana contextual de 4 puntos de código.

Métricas verificadas en el log:
- 30 idiomas base con datos adquiridos y validados.
- 30 fuentes literarias individuales.
- 6.000 puntos de código muestreados por idioma; 180.000 en total.
- 4.500 puntos de entrenamiento y 1.500 de holdout por idioma.
- 150 registros para el perfil estadístico.
- 134.970 ejemplos neuronales.
- 1 época.
- pérdida final de entrenamiento: 2.5709870770510332.
- NLL del holdout interno: 3.0505046097878323.
- checkpoint neuronal generado: 50.631 bytes, SHA-256 `54e9bed5d8460b46760145e2b117a452f75c7ceb021db0623801875a1571b3e9`.
- runtime verificado en 30 idiomas.
- texto bruto y checkpoint no se publicaron; el runner eliminó el directorio temporal.

**Alcance:** entrenamiento real de un predictor neuronal de siguiente punto de código, no comprensión semántica, razonamiento general, traducción ni evaluación gold independiente. El holdout es interno al mismo conjunto de obras.

**Persistencia:** no se encontró artefacto de checkpoint en el run. La retención privada persistente no queda demostrada por esta ejecución.

## 2. Estado de la arquitectura actual frente a la ejecución

En `main`, el motor está en:
- schema: `runtime30-position-aware-char-context-v4`;
- versión: `0.4.0`;
- ventana contextual: 8.

Por tanto, el entrenamiento v0.3 anterior no valida automáticamente v0.4. La autorización neuronal del propietario registra explícitamente como pendientes la repetición de entrenamiento con la versión nueva y la retención persistente del checkpoint.

El registro de fuentes de RUNTIME-30 contiene ahora 136 entradas individuales repartidas entre los 30 idiomas base. Esto es un inventario autorizado, no evidencia de que las 136 obras ya se hayan adquirido o entrenado. La próxima ejecución debe registrar por separado obras intentadas, descargadas, admitidas, rechazadas y realmente usadas.

## 3. DATA-30: adquisición, preparación y brechas

### Evidencia histórica externa

DATA-153 registra una adquisición Tatoeba CC0 anterior de 86.952 documentos, 20/30 idiomas base y 20/97 tags representados; cinco idiomas alcanzaron volumen provisional para perfil estadístico. El holdout fue del mismo export, por lo que no es gold independiente.

La ficha es histórica. La política actual de Área 2 mantiene Tatoeba suspendido para nuevas importaciones hasta revalidar release y controles; el registro anterior no se reutiliza automáticamente.

### Fuentes y estado de las rutas

- Wikisource: importador disponible; exige revisión de derechos por obra, edición y jurisdicción, y revisión humana exacta para cada variante regional. Sin manifiesto válido no hay admisión.
- Common Voice v27: ruta de texto CC0 únicamente, con atestación exacta por locale; excluir audio e identificadores/metadatos de participantes.
- PleIAs Common Corpus: la adquisición de texto completo continúa bloqueada por el límite del servicio de row-groups; inspección de metadatos/footer no equivale a descarga de filas.
- Los 97 tags no deben heredar cobertura desde el idioma base.

### Evidencia de ejecución del 6 de diciembre

Workflow [Area 1 runtime and corpus preparation #47649599846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47649599846), commit `68adbfedbc2aa5fe2eb7de598d6e7b231c246cc4`, terminó `success`.

- Suite de Área 1: 2.413 pruebas aprobadas, 0 fallidas, 0 omitidas.
- Auditoría de muestras originales: 90 muestras propias/auxiliadas, 3 por cada uno de los 30 idiomas; las revisiones nativas siguen pendientes y `empiricalCorpusCount=0`.
- La auditoría cubrió 97 tags exactos: 30 tags tenían al menos una familia declarada e íntegra; 0 tenían familias aprobadas por revisión. La cobertura no está lista para aceptación regional.
- Los pasos de adquisición externa en ese workflow fueron omitidos por la condición del evento; esta ejecución no descargó Tatoeba, Common Voice, UD ni otros corpus.

No se confunde el éxito de pruebas con adquisición externa ni cobertura lingüística real.

## 4. COMPRENSIÓN-30: desarrollo paralelo

El área 3 continúa desarrollando sus siete capacidades funcionales:
1. personajes y evolución;
2. quién conoce cada información, cuándo y por qué vía;
3. referencias y diálogos directos e indirectos;
4. acontecimientos y cronologías;
5. causalidad, contradicciones y consecuencias;
6. continuidad e interpretación entre capítulos/obras;
7. evaluación independiente por idioma, variante y fenómeno.

La suite, los detectores y los contratos son infraestructura de desarrollo. No acreditan comprensión integral sin documentos reales de evaluación, gold independiente, revisión nativa y resultados por fenómeno.

El workflow de integración transversal #47649599807 estaba en ejecución al tomar este corte; no se registra como aprobado ni se anticipa su resultado.

## 5. Trabajo simultáneo siguiente

### Frente A — DATA-30
- Mantener la adquisición por fuentes independientes y no esperar a resolver PleIAs.
- Aumentar el volumen real de idiomas con pocos datos y localizar fuentes compatibles para los idiomas ausentes.
- Ejecutar manifiestos por obra y tag exacto; no inferir variantes.
- Separar recibos de adquisición, paquetes preparados, datos entrenables y corpus propios.

### Frente B — RUNTIME-30 neuronal
- Ejecutar v0.4.0 con las obras permitidas de la allowlist actual, registrando cobertura real por idioma y fuente.
- Confirmar el split documental/secuencial y las fronteras de secuencia; evitar que el final de un segmento prediga el inicio de otro.
- Conservar checkpoint privado cifrado, manifiesto, hashes y evaluación; no subir pesos ni textos al repositorio.
- Ampliar el entrenamiento desde la predicción ortográfica a objetivos multitarea implementados y medidos por separado: denoising/span masking, identificación de idioma/escritura, segmentación y representación contextual.
- No llamar a esas tareas comprensión semántica sin evaluación específica.

### Frente C — COMPRENSIÓN-30
- Continuar los siete analizadores/razonadores de forma independiente con contratos versionados.
- Construir evaluación externa separada por idioma, variante y fenómeno; conservar spans, procedencia, incertidumbre y abstención.
- Preparar adaptadores para consumir lotes autorizados de Área 2 sin duplicar adquisición ni mezclar corpus externos con originales propios.

## 6. Reglas de aceptación

- Un documento en el catálogo no cuenta como adquirido.
- Un texto adquirido no cuenta como entrenado hasta que aparece en el manifiesto de ejecución.
- Un checkpoint temporal no cuenta como persistente.
- Un idioma base no cuenta como variante regional.
- Un test sintético no cuenta como gold humano.
- Una métrica de siguiente carácter no cuenta como comprensión.
- Cada frente avanza independientemente; solo las integraciones dependientes esperan sus entradas.

## 7. Registro de honestidad

Esta ficha registra evidencia obtenida de logs reales y distingue los resultados históricos de los actuales. No afirma que se haya lanzado una nueva descarga o entrenamiento v0.4 durante esta tanda. La ejecución más reciente #47649599846 verificó código, pruebas y cobertura estructural; sus pasos de adquisición externa fueron omitidos. El siguiente hito técnico es la repetición v0.4 sobre las fuentes permitidas y la conservación privada del checkpoint, mientras Área 2 amplía adquisición y Área 3 continúa su desarrollo independiente.

## 8. Addendum de evidencia y límites de autorización — 2026-12-06 12:48 UTC

### DATA-30 — adquisiciones PD/CC0 confirmadas

- Tatoeba: workflow [#47650981170](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650981170) terminó correctamente con **86.963 frases originales CC0**, 20/30 idiomas base y 10 idiomas base ausentes (el manifiesto enumera exactamente: el, fa, id, ko, ro, ta, th, tr, ur, vi). No se incluyeron traducciones, audio ni tags regionales inferidos. Particiones verificadas para cinco tareas: reconocimiento de idioma (78.145 train / 4.453 dev / 4.365 test), sintaxis, comprensión, generación y contexto.
- PleIAs: workflow [#47650981057](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650981057) terminó correctamente con 18 documentos PD, un idioma base y cero tags regionales exactos. Sus particiones de prueba para sintaxis, comprensión y generación tienen cero ejemplos; no se deben usar para evaluar esas tareas ni inflar su cobertura.
- Los artefactos de ambos workflows son privados de Actions y tienen retención temporal de 30 días. La adquisición no equivale a entrenamiento.
- La ejecución de entrenamiento mixto de nueve objetivos continúa en cola/cancelada por sucesivas actualizaciones de la rama. No hay checkpoint compartido DATA-30 confirmado todavía. El workflow también espera adquisiciones adicionales (ONU, Wikidata estructurado, Lexemes y tags exactos) que deben terminar y publicar artefactos antes de entrenar.

### RUNTIME-30 — ejecución real en curso

- La suite Area 1 terminó correctamente en Ubuntu, Windows y macOS en [#47650886814](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650886814).
- La adquisición/entrenamiento privado desde la allowlist de obras PD/CC0 está en ejecución en [#47650876394](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650876394). Al corte, el job había terminado instalación y estaba compilando/verificando la allowlist; todavía no había comenzado la descarga ni el entrenamiento. No declarar un checkpoint v0.4 hasta confirmar el último paso y la persistencia cifrada.

### COMPRENSIÓN-30 — exclusión por licencia

- Una prueba de entrenamiento externa [#47650914352](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650914352) produjo 962 ejemplos, pero las fuentes eran LitBank CC BY 4.0 y StorySparkQA MIT. Aunque esas licencias permiten ciertos usos, **no satisfacen el permiso de este proyecto, que limita los corpus de entrenamiento a dominio público o CC0 verificable**.
- En consecuencia, el artefacto de esa ejecución queda **EXCLUIDO / NO AUTORIZADO PARA INTEGRACIÓN O USO**. Sus métricas (pérdida 0.6391 y exactitud in-sample 71.52% en la última ejecución) no cuentan como progreso aceptado.
- Se restauró el workflow de entrenamiento a la versión que usa exclusivamente datos originales del proyecto y se retiraron de la rama de trabajo los materiales, adaptadores y rutas de entrenamiento de LitBank/StorySparkQA. Los resultados de ese artefacto no deben reutilizarse.
- COMPRENSIÓN-30 sigue desarrollándose con sus capacidades existentes; la siguiente ruta externa debe consumir únicamente los paquetes PD/CC0 de DATA-30 o fuentes nuevas individualmente verificadas como PD/CC0. La evaluación gold y humana continúa pendiente.

### Regla de autorización reforzada

Para las tres áreas, solo se incorporan textos/datos externos cuando el manifiesto individual demuestra **Public Domain o CC0**, versión exacta, procedencia, integridad y permiso para entrenamiento. CC BY, MIT, CC BY-SA, licencias comerciales, etiquetas no verificadas, datos sintéticos y material con derechos ambiguos no cuentan como corpus autorizado para este proyecto. No se reutiliza el artefacto #47650914352.

## 9. Seguimiento de ejecución — corte 2026-12-06 12:50 UTC

- DATA-30: el intento de entrenamiento conjunto #47651306170 volvió a cancelarse antes de crear un job; no produjo checkpoint. La rama continúa recibiendo commits concurrentes y las ejecuciones pendientes se sustituyen. La adquisición Tatoeba #47650981170 y PleIAs #47650981057 permanece como evidencia válida de adquisición, pero el entrenamiento compartido de nueve objetivos sigue sin estar confirmado. La adquisición de tags regionales exactos #47650999450 continúa pendiente.
- RUNTIME-30: #47650876394 sigue ejecutando el paso privado de adquisición y entrenamiento. Compilación y verificación de la allowlist completadas; el paso de adquisición/entrenamiento aún no ha concluido. No hay checkpoint v0.4 persistente confirmado al corte.
- COMPRENSIÓN-30: se restauró el workflow principal a la versión de entrenamiento sobre corpus originales del proyecto y la rama de trabajo ya no contiene archivos de LitBank/StorySparkQA, adaptadores ni scripts externos derivados de esas fuentes. La verificación del árbol de la rama confirma cero rutas residuales con esos nombres. La ejecución #47650914352 sigue excluida por licencia; su artefacto histórico no debe descargarse ni utilizarse. El conector disponible no expone una operación para borrar artefactos de Actions; queda marcado como no autorizado y no reutilizable hasta su expiración automática.
- La documentación operativa de esta corrección está en esta ficha y el cambio de limpieza se limita a la rama de trabajo de COMPRENSIÓN-30; no se ha incorporado ese contenido a main.
## 10. Evidencia actualizada — corte 2026-12-06 12:55 UTC

### DATA-30 — nuevos paquetes PD/CC0

- **Tatoeba CC0**, workflow [#47651617936](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651617936): adquisición oficial finalizada; 86.963 frases originales; 20/30 idiomas base; 10 ausentes (el, fa, id, ko, ro, ta, th, tr, ur, vi). Solo frases originales CC0-1.0; excluye traducciones, audio y metadatos de participantes. Se generaron particiones train/dev/test para cinco tareas. Artefacto privado Actions de 17.241.180 bytes, SHA-256 del ZIP `8c1d23deff0ad886b7383e07e1dd79a750f9717654fe1b77cdc5c038e3fb2458`.
- **PleIAs**, workflow [#47651617969](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651617969): shard fijado por hash, 18 documentos individualmente admitidos como Public Domain (18 PD, 0 CC0), un idioma base y cero tags regionales exactos. Conteos: reconocimiento de idioma 16/1/1; sintaxis 58/3/0; contexto 80/5/5; comprensión 58/3/0; generación 58/3/0 (train/dev/test). No usar este shard como test para sintaxis, comprensión ni generación. Artefacto privado Actions 28.930 bytes, SHA-256 `4674c440a0f99fada0c2ff6f9e6611caa86adda40054101d5a6ca595a7f87de3`.
- La validación estricta DATA-30 [#47651682837](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651682837) terminó correctamente. La adquisición por edición PD/CC0 de Escrituras [#47651648556](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651648556) está en ejecución; la adquisición de tags exactos Wikidata [#47651617992](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651617992) sigue pendiente.
- El entrenamiento compartido de nueve objetivos [#47651749456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651749456) sigue pendiente y todavía no tiene jobs. No hay checkpoint DATA-30 conjunto generado en esta tanda. Las adquisiciones Tatoeba y PleIAs no equivalen a que ese entrenamiento haya comenzado.

### COMPRENSIÓN-30 y Área 3

- Entrenamiento del motor narrativo de ocho tareas [#47651741310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651741310): 5.152 ejemplos train, 10.368 ejemplos test, pérdida 0,2837919993, exactitud train 86,04% y test 92,13% contra etiquetas débiles. Checkpoint e informe empaquetados en artefacto Actions privado de 53.661 bytes.
- **Procedencia:** DATA-77, 1.940 escritos originales generados/auxiliados por IA dentro del proyecto; no son corpus externos PD/CC0 ni textos humanos. Las etiquetas son reglas léxicas/estructurales, humanAuthored=false, goldEvaluation=false, productionEligible=false. El resultado acredita ejecución de entrenamiento, no comprensión humana generalizable ni gold.
- Área 3 [#47651741315](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651741315): TypeScript build y **2.888 pruebas aprobadas, 0 fallidas** en el commit de main de esa ejecución.
- En la rama de trabajo COMPRENSIÓN-30 se corrigió candidateCount: ahora cuenta únicamente resultados no abstendidos, no todos los spans evaluados. También se retiró el comando obsoleto train:external-narrative, que apuntaba a un entrenador ya eliminado por la revisión de licencias. La revisión del árbol de la rama feature/comprension30-external-multitask-v1 confirma que no quedan rutas de datos ni scripts LitBank/StorySparkQA ni el entrenador externo retirado. Commits de corrección: a02d7f6ceb449ceac572c863d0f6f4d19f107eec y 76aed983e9f17d4a07038c786615041ad60ca0c0 (la rama continúa recibiendo commits concurrentes).

### RUNTIME-30

- La ejecución privada [#47650876394](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47650876394) continúa en progreso en el paso de adquisición de obras autorizadas, reanudación del bundle privado y verificación. El build y la validación de allowlist terminaron, pero el paso principal no ha reportado finalización; no se confirma checkpoint v0.4 persistido. No se publican textos ni pesos en el repositorio.

### Próximos hitos bloqueantes

1. Completar Escrituras PD/CC0 y tags exactos; verificar ONU, Wikidata estructurado y Lexemes como artefactos válidos de la misma rama antes de lanzar el entrenamiento compartido.
2. Conseguir que el workflow de nueve objetivos pase a in_progress, descargue las seis fuentes requeridas, supere los gates de 30 idiomas y publique el checkpoint más el manifiesto/auditoría.
3. Completar RUNTIME-30 y verificar que el checkpoint privado se conserva realmente; si solo existe en el runner temporal, no cuenta como persistencia.
4. Mantener COMPRENSIÓN-30 con su corpus original separado del corpus externo y preparar la siguiente ruta de supervisión narrativa solo con documentos individualmente PD/CC0 o CC0 y anotaciones verificables. No convertir tareas de oración de Tatoeba en etiquetas narrativas gold.
5. Mantener evaluación nativa y gold independiente por idioma, variante y tarea; las métricas weak-label actuales no sustituyen esa validación.