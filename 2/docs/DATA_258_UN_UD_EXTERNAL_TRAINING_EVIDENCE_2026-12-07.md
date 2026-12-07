# DATA-258 — auditoría de adquisición y entrenamiento externo UN/UD

**Fecha:** 2026-12-07  
**Área:** DATA-30 (carpeta 2)  
**Rama de evidencia:** `experiment/data30-char-ngram-language-head-20261207`  
**Commit ejecutado:** `e8833d80eb781e704e35635198b737fbc3dfd24c`  
**Objetivo:** separar de forma verificable adquisición, preparación, entrenamiento y evaluación; no contar una descarga exitosa como entrenamiento si no hubo filas elegibles.

## 1. United Nations Parallel Corpus v1.0 — entrenamiento real completado

- Workflow: [#47796783748](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47796783748), conclusión `success`.
- Artefacto privado: `data30-un-parallel-corpus-v1-47796783748`, ID `16050552071`, 565.819 bytes, ZIP SHA-256 `cabecb6e4895532d8f076241698333209a7a8a40419e56797dd58bf4c35d85f8`.
- Fuente oficial: [UN Corpus download](https://www.un.org/dgacm/content/uncorpus/Download). La evidencia de adquisición registra la base de dominio público para documentos oficiales, la atribución académica y la obligación de conservar el aviso/disclaimer de Naciones Unidas.
- Inventario: 11.365.709 filas alineadas observadas; muestra determinista de 120 unidades alineadas; 107 train, 5 dev y 8 test agrupados por ID de oración alineada antes de expandir las 30 direcciones.
- Ejemplos resultantes: 3.210 train, 150 dev y 240 test; seis idiomas base (`ar`, `zh`, `en`, `fr`, `ru`, `es`), 30 direcciones, cero tags regionales observados.
- Entrenamiento: una época real del motor propio `DATA30-SHARED-MULTITASK-NEURAL-ENGINE 0.6.0-position-aware-pooled-encoder`; objetivo activo exclusivamente `translation`; 3.210 actualizaciones; loss medio de entrenamiento 2,620664; sin pesos preentrenados ni datos sintéticos.
- Evaluación reservada (teacher-forced): dev, 150 ejemplos, accuracy de token 0,529730 y exact match 0; test, 240 ejemplos, accuracy de token 0,573219 y exact match 0. La evaluación no actualiza parámetros.
- El modelo es un prototipo compacto CPU, embedding 8, vocabulario 256 y una época. La accuracy de token no equivale a calidad de traducción completa. No se observó ninguna traducción exacta; no hay base para declarar competencia de traducción ni razonamiento.
- La muestra no reemplaza el corpus completo. Las seis lenguas no representan cobertura de los 30 idiomas ni de las 97 variantes; el test reservado proviene de la muestra interna, no del test oficial de Naciones Unidas.

## 2. Universal Dependencies 2.19 — adquisición correcta, entrenamiento no ejecutado

- Workflow: [#47796783902](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47796783902), conclusión `success` para descarga, inventario, auditoría, suite de pruebas, publicación y limpieza.
- Artefacto privado: `data30-ud-2.19-source-annotated-data-47796783902`, ID `16050550709`, 164.388 bytes, ZIP SHA-256 `06fe04c46efe2193751cb06b687c1be5d734efd0f72245534e47703c8798e96e`.
- Descarga oficial LINDAT: 693.380.762 bytes; SHA-256 `f1f1f4974df9cc9bbe05d90004f80396ee1819d6a8479c51e8a598ef1ebac346`.
- Inventario: 402 treebanks; 398 clasificados fuera del filtro automático PD/CC0, 3 con revisión requerida y 1 admitido automáticamente como PD/CC0.
- El único treebank admitido fue `UD_Old_Turkish-Clausal`; no tiene etiqueta explícita `Language:`, no coincide con ninguno de los 30 idiomas objetivo y no aporta splits elegibles.
- Resultado de importación: 0 filas train, 0 dev y 0 test en morfología y sintaxis. El archivo de resultado dice explícitamente `NOT_COMPLETED_MISSING_TRAIN_DEV_OR_TEST_SOURCE_ROWS` y `training: not-run`.
- **Conclusión:** este workflow no entrenó el motor neuronal con UD. Su conclusión `success` solo significa que adquisición, inventario, auditoría y limpieza finalizaron correctamente. No contabilizarlo como entrenamiento morfosintáctico.

## 3. Hallazgos y acciones

1. Mantener el filtro automático estricto: no admitir automáticamente un treebank por el solo hecho de que el conjunto UD se publique como recurso lingüístico.
2. DATA-159 permite evaluar CC BY y CC BY-SA para la operación concreta. Crear/revisar una ruta individual por treebank y por capa (obra, anotación, compilación, paquete), registrando jurisdicción, permisos de entrenamiento/evaluación, atribución y, cuando corresponda, ShareAlike. Hasta completar la revisión, el treebank permanece fuera del entrenamiento.
3. Repetir adquisición UD tras revisión de los treebanks que cubran idiomas objetivo. Verificar idioma, release, licencia por capa, splits reales, integridad, hashes y particiones sin fuga.
4. Ampliar UN Corpus más allá de la muestra de 120 filas; incrementar datos y épocas de manera controlada, conservar test sellado y añadir métricas de generación libre y calidad de secuencia. No mezclar las seis lenguas observadas con cobertura de variantes.
5. Mantener en paralelo el clasificador Unicode/n-gramas, la adquisición de fuentes narrativas y los motores de interpretación/razonamiento. Los resultados de cada tarea deben quedar separados por objetivo, idioma, variante, fuente y partición.

## 4. Estado verificable

| Frente | Estado | Evidencia |
|---|---|---|
| UN: descarga y procedencia | Completado | Workflow #47796783748 |
| UN: traducción supervisada | Entrenamiento real, una época | 3.210 ejemplos train |
| UN: evaluación reservada | Completada, calidad insuficiente | Test token accuracy 0,573219; exact match 0 |
| UD: descarga e inventario | Completado | 402 treebanks |
| UD: importación elegible | Sin filas objetivo | 0 train/dev/test |
| UD: entrenamiento morfosintáctico | No ejecutado | `TRAINING-RESULT.json` = not-run |
| Cobertura 30 idiomas / 97 variantes | No demostrada por estos dos experimentos | UN solo 6 idiomas, 0 variantes; UD 0 idiomas objetivo |

**Regla de reporte:** una ejecución de CI en estado success no demuestra por sí sola que el modelo haya entrenado. Verificar siempre el artefacto `TRAINING-RESULT.json`, sus ejemplos efectivos, tareas activas y métricas reservadas.
