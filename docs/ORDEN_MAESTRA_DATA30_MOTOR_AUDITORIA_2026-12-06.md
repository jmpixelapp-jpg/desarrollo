# DATA-30 + motor neuronal propio — ejecución de la orden maestra

**Corte de auditoría:** 2026-12-06  
**Rama de trabajo:** `work/data30-neural-master-order-20261206`  
**Base revisada:** `main`  
**Naturaleza de esta entrega:** auditoría documental y definición de trabajo ejecutable; no equivale a adquisición, entrenamiento ni aceptación lingüística.

## 1. Alcance operativo

Las áreas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) deben avanzar en paralelo. Las dependencias técnicas limitan solo la integración que las necesita. Esta regla coincide con `DESARROLLO_PARALELO_3_AREAS.md`.

Se mantienen separados:
- corpus externos licenciados;
- escritos originales asistidos por IA;
- originales humanos propios;
- fixtures sintéticos y referencias de evaluación generadas por IA;
- checkpoints y perfiles derivados privados.

Ningún recuento de documentos, fixture o locale catalogado equivale por sí solo a cobertura lingüística funcional.

## 2. Hallazgos comprobados en el HEAD consultado

### DATA-30

1. El punto de entrada de Área 2 es `2/README.md`, con instrucciones operativas en `2/INSTRUCCIONES_IA.md`, plan en `2/PLAN_DE_TRABAJO.md` y procedimiento de intake en DATA-178.
2. La autorización transversal y DATA-159 permiten adquirir y usar recursos externos para desarrollo y entrenamiento cuando los derechos de cada obra, edición, transcripción, anotación y release cubran el uso concreto. No existe una prohibición general `reference-only` o `test-only`.
3. Wikisource tiene importador propio, pero exige manifiestos revisados por obra, jurisdicción y transcripción; cada variante regional requiere atestación exacta por obra. La existencia del importador no demuestra que se hayan adquirido obras.
4. PleIAs Common Corpus continúa bloqueado para adquisición de texto por el límite del servicio `/rows` (HTTP 422, row-group de 808.219.040 bytes frente al límite de 300.000.000). La inspección de footer Parquet solo acredita metadatos, no filas ni textos.
5. Common Voice v27 está descrito como texto CC0 únicamente, con manifiesto exacto por locale y exclusión de audio e identificadores/datos de participantes. El registro consultado no acredita importación de frases.
6. Las cifras históricas de Tatoeba no se reutilizan como nueva adquisición ni como prueba de cobertura DATA-30; deben conservar su condición de snapshot histórico y auxiliar.

**Consecuencia operativa:** continuar la adquisición con fuentes cuya licencia y release estén verificadas, y no esperar a resolver PleIAs para activar fuentes independientes. Cada lote debe producir recibo privado, SHA-256, versión, licencia, locale/tag exacto, filtros, transformaciones, particiones y métricas agregadas sin texto fuente en CI.

### Motor neuronal propio

1. El código actual declara `runtime30-position-aware-char-context-v4`, versión `0.4.0`, con ventana contextual de ocho puntos de código, embeddings de carácter/idioma/posición, proyección tanh y softmax de siguiente punto de código.
2. El propio contrato y la documentación describen este modelo como predictor ortográfico local, no como LLM, parser, sistema semántico ni motor de razonamiento general.
3. El entrenamiento confirmado en el registro de arquitectura para la versión anterior no acredita el entrenamiento de v0.4.0. El documento de autorización identifica la repetición v0.4 y la retención persistente del checkpoint como pendientes en el corte consultado.
4. El workflow de entrenamiento está preparado para entrenar el predictor neuronal, el perfil estadístico y nueve perfiles especialistas en una ejecución; el perfil especialista es preentrenamiento distribucional y no equivale a morfología/sintaxis/semántica resueltas.
5. La autorización neuronal específica de RUNTIME-30 limita el entrenamiento externo a obras individuales verificadas como CC0 1.0 o dominio público y registradas en `1/data/external-corpus/authorized-literature-sources-v1.json`. No autoriza modelos, pesos, código ni servicios de terceros.

**Consecuencia operativa:** el siguiente hito neuronal no es aumentar el número de documentos en un informe, sino producir y retener privadamente un checkpoint v0.4 reproducible, con manifiesto, hash, particiones sin fuga, métricas por idioma y pruebas de regresión. Después se amplían objetivos multitarea y tareas contextuales; no se etiquetará el predictor de siguiente carácter como comprensión.

## 3. Secuencia de ejecución paralela

### Frente A — DATA-30
- Inventariar manifiestos y recibos por fuente, separando candidatos, descargados, admitidos, rechazados y entrenables.
- Preparar lotes exactos de Common Voice v27 solo cuando el manifiesto del locale y el paquete CC0 estén comprobados.
- Continuar Wikisource con obras concretas, revisión de derechos y pin de revisión/transcripción; no inferir variantes.
- Mantener PleIAs en inspección técnica acotada hasta que exista un lector seguro que verifique el shard completo y los derechos por fila.
- Medir cobertura real por idioma y por los 97 tags; reportar ausencia como cero, no como fallback.

### Frente B — motor neuronal
- Repetir entrenamiento sobre la versión exacta del código actual, con split documental y de secuencias verificable.
- Verificar que los límites de secuencia nunca conecten el final de un segmento con el comienzo de otro.
- Retener checkpoint privado fuera de GitHub; comprobar parseo, hash, reanudación compatible y borrado de corpus temporal.
- Publicar métricas por cada idioma del checkpoint: ejemplos, NLL, top-1, cobertura de vocabulario y abstenciones.
- Diseñar y probar objetivos separados de denoising/masked-span, clasificación de idioma/escritura y representación contextual antes de afirmar aprendizaje semántico.
- Mantener el motor lingüístico especialista y el reconciliador en desarrollo paralelo.

### Frente C — COMPRENSIÓN-30
- Continuar productores/consumidores de evidencia narrativa con contratos versionados.
- Preservar fuente, revisión, spans, incertidumbre y alternativas para entidades, participantes, acciones, eventos, relaciones y tiempo.
- Evaluar causalidad, contradicción, conocimiento de personajes y coherencia longitudinal con conjuntos separados del entrenamiento.
- No bloquear el trabajo independiente por la falta de un lote de DATA-30.

## 4. Puertas de evidencia

| Capacidad | Evidencia mínima para declararla |
|---|---|
| Adquisición real | Recibo de fuente/release, bytes, hash, licencia, filtros y registros aceptados |
| Cobertura de idioma | Registros reales aceptados por idioma, no solo catálogo o fallback |
| Cobertura de variante | Registros con tag exacto y procedencia compatible; no heredar cobertura base |
| Entrenamiento neuronal | Checkpoint privado verificable, configuración, fuentes, split, hash y métricas |
| Comprensión | Evaluación por tarea y fenómeno con referencias explícitas, errores, abstención y regresiones |
| Integración | Prueba real productor-consumidor sobre versiones compatibles |
| Seguridad de datos | Corpus bruto y checkpoints privados; CI solo con métricas agregadas y metadatos no sensibles |

## 5. Registro de esta tanda

- Se consultaron los puntos de entrada de `main` de DATA-30, la autorización transversal, DATA-159, la política de desarrollo paralelo, la autorización neuronal y la arquitectura de tres motores.
- Se verificó el código de `1/src/runtime30-neural-engine.ts`, el entrenador `1/scripts/train-approved-literature-runtime30.mjs`, el importador Wikisource y el registro externo de Área 2.
- No se ejecutaron descargas, entrenamiento ni suites en esta tanda: la integración disponible permite leer y modificar archivos/ramas de GitHub, pero no proporciona un runner local ni una acción de despacho de workflows. Por tanto, no se declara entrenamiento nuevo ni pruebas PASS.
- No se modificaron corpus, allowlists, manifiestos de terceros ni archivos de ramas colaborativas.

## 6. Próximos cambios de código

1. Añadir pruebas de integridad de frontera y de separación de documentos para los splits del entrenador neuronal.
2. Implementar una retención privada y verificable del bundle neuronal (modelo, perfil especialista, manifiesto y evaluación) sin subirlo al repositorio.
3. Construir un intake Common Voice por release/locale que valide el manifiesto antes de descargar o procesar y que excluya audio y metadatos personales.
4. Ampliar la matriz de adquisición a 97 tags con contadores reales por fuente y estados explícitos.
5. Incorporar objetivos neuronales multitarea y evaluación por fenómeno, sin convertir métricas ortográficas en comprensión semántica.

**Regla de cierre:** cada punto solo pasa a completado después de una implementación, prueba ejecutada y evidencia reproducible.