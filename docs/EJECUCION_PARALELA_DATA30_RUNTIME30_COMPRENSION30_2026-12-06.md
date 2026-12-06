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
