# DATA-223 — auditoría de preparación real del motor multitarea

Fecha: 2026-12-06  
Alcance: exclusivamente Área 2 / DATA-30.

## Decisión de lanzamiento

**NO LANZAR ENTRENAMIENTO DE PRODUCCIÓN TODAVÍA.** La orden funcional es entrenar simultáneamente las nueve capacidades, compartiendo parámetros. La infraestructura disponible en el repositorio no demuestra todavía que el motor actual optimice nueve objetivos distintos ni que haya un runner con corpus privado integral disponible. Ejecutar ahora el prototipo sobre proxies o sobre un subconjunto generaría un checkpoint que no acredita las capacidades solicitadas.

## Hallazgos técnicos verificados en el código

Archivo auditado: `scripts/data30-multitask-neural-engine.mjs`.

1. El planificador sí intercala las nueve tareas y las dirige a parámetros compartidos cuando existen ejemplos para todas.
2. Sin embargo, `trainOne()` aplica a cada tarea exactamente la misma pérdida de predicción autoregresiva de tokens. No consulta `supervision`, ni calcula objetivos diferenciados para:
   - reconocimiento: clasificación de idioma/tag;
   - morfología: análisis/rasgos y segmentación;
   - sintaxis: estructura/dependencias o constituyentes;
   - semántica: relaciones y roles con anotación verificable;
   - contexto: resolución discursiva y coherencia;
   - comprensión: respuestas sustentadas en evidencia;
   - generación: continuación/instrucción condicionada;
   - traducción: pares paralelos auténticos y dirección explícita;
   - variante regional: identificación/contraste sustentado en evidencia regional.
3. El encoder actual promedia embeddings de tokens y los pasa por una capa densa tanh. Esta representación pierde orden y estructura de secuencia en el resumen de entrada; no es un encoder contextual tipo Transformer/GRU/LSTM.
4. El decoder comparte una proyección de vocabulario y condiciona cada paso en el vector fijo y el token anterior. Es una referencia experimental mínima, no un motor de comprensión/razonamiento multilingüe de producción.
5. Por tanto, que el planificador informe nueve tareas activas y nueve pérdidas no significa que existan nueve supervisiones semánticamente correctas. La pérdida actual solo mide predicción de tokens.
6. La validación de entrada del motor y el gate externo tienen contratos distintos. El gate estricto requiere procedencia, evidencia, hash, train split y supervisión revisada, pero la rutina de entrenamiento no consume esa supervisión como objetivo. Se necesita un contrato unificado y fail-closed.

## Datos y cobertura

- El catálogo objetivo declara 30 idiomas base y 97 tags regionales.
- El corpus original asistido por IA y sus proxies son material de desarrollo/prueba de tuberías; no son gold data humana ni validación independiente. Los proxies no deben convertirse en etiquetas semánticas o traducciones fabricadas.
- El UN Parallel Corpus v1.0 es un candidato legítimo para pares de traducción en ar, zh, en, fr, ru y es: los documentos subyacentes son declarados de dominio público por la ONU; deben conservarse IDs, alineaciones, calidad, símbolos, atribución y descargo. No cubre 30 idiomas/97 tags ni las otras ocho tareas por sí solo.
- Los conjuntos oficiales de desarrollo/prueba del proveedor deben permanecer retenidos y no entrar en entrenamiento.
- La brecha de supervisión semántica verificada continúa bloqueante.

## Plan de ingeniería obligatorio antes del entrenamiento integral

### A. Objetivos y arquitectura
1. Definir un esquema de ejemplo versionado con `task`, tags origen/destino, `input`, `target`, `supervision`, evidencia y procedencia.
2. Implementar una cabeza/función de pérdida específica por tarea y una representación compartida contextual que preserve orden y dependencias; no presentar el decoder actual como suficiente.
3. Normalizar escalas de pérdidas, balancear tareas y tags sin duplicación artificial, y registrar gradientes/actualizaciones por cabeza y parámetros compartidos.
4. Mantener evaluación por tarea, idioma y tag, más métricas de calibración y pruebas adversariales. No mezclar datos de evaluación con entrenamiento.
5. Mantener el motor v0.1 como baseline experimental hasta que la nueva arquitectura supere tests y baseline.

### B. Adquisición
1. Obtener corpus de fuentes oficiales/autorizadas desde un runner de adquisición, sin guardar textos en el repositorio.
2. Para UN Corpus, verificar cada fragmento descargado, tamaño, hash, integridad de archivo, IDs, alineaciones y puntuaciones; no reconstruir si falta una parte.
3. Registrar por documento: URL oficial, identificador/símbolo, idioma, fecha, base jurídica, evidencia, hash, atribución y transformación.
4. Separar documentos completos antes de segmentar en train/validation/test; reservar intactos los dev/test oficiales.
5. No asignar tags regionales a partir del idioma base sin evidencia.
6. Semántica, morfología y sintaxis requieren recursos anotados/targets válidos específicos. Si no hay cobertura verificable, el gate debe bloquear; no fabricar targets.

### C. Ejecución privada
1. Runner autorizado con Node >=22.13 y dependencias fijadas.
2. Montar dataset y manifiesto privados desde almacenamiento protegido; corpus y checkpoints no se publican en Git.
3. Ejecutar tests, auditoría de licencias, integridad, fuga entre splits y gate de 9 tareas × 97 tags.
4. Lanzar una única corrida multitarea compartida solo si todas las condiciones pasan.
5. Guardar checkpoint privado con versión de arquitectura, hashes del manifiesto/dataset, configuración, semilla, commit, métricas por tarea/tag e historial de ejecución.
6. Verificar que las nueve cabezas/objetivos están activas y actualizan el modelo; no basta con nueve etiquetas de tarea.
7. Si el gate falla, detener y reportar brechas exactas; no activar modo subset ni generar un checkpoint presentado como integral.

## Capacidad de ejecución disponible en esta sesión

La conexión GitHub permite leer y modificar archivos y consultar ejecuciones existentes, pero no ofrece una acción de despacho de workflow ni una terminal/runner para ejecutar Node y montar el corpus privado. No hay ejecución de Actions asociada al último commit consultado. Por eso no se puede afirmar que el motor haya sido enviado a entrenar desde esta sesión.

## Criterio verificable de finalización

Solo informar «entrenamiento integral ejecutado» cuando exista una corrida real identificable, nueve objetivos específicos activos, cobertura requerida demostrada, manifiesto y splits auditados, checkpoint privado verificable y métricas por tarea/tag. Hasta entonces, el estado correcto es `blocked-before-training`.

## Próximos pasos

1. Rediseñar la arquitectura/objetivos multitarea y su contrato de supervisión.
2. Implementar y probar ingestión verificable del UN Parallel Corpus.
3. Conseguir corpus supervisados elegibles para los otros idiomas/tags y tareas.
4. Unificar gate y motor, completar 9 × 97.
5. Configurar runner privado real, ejecutar CI y lanzar entrenamiento integral.


## Actualización de evidencia DATA-30 — 2026-12-06 (hora São Paulo)

Esta actualización supersede las frases de esta auditoría que indiquen que el UN Parallel Corpus era solo candidato o que no se habían adquirido fuentes externas. Las observaciones anteriores siguen siendo históricas y correctas para su fecha/run; el nuevo lote está registrado íntegramente en [DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md](DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md).

Adquisiciones con artefacto real ya publicado en la rama de corrección:
- Tatoeba CC0: 86.963 oraciones; 20/30 idiomas base; ausentes el/fa/id/ko/ro/ta/th/tr/ur/vi. Volúmenes muy desiguales.
- Wikidata Lexemes CC0: 10.568 train, 345 dev, 666 test; 30/30 idiomas base para morfología.
- Wikidata estructurado CC0: 870 relaciones source-annotated en 29/30 idiomas; noruego no completó por HTTP 502.
- UN Parallel Corpus v1.0: adquisición y hashes comprobados; 2.000 alineaciones muestreadas para 60.000 ejemplos en 30 direcciones de seis idiomas oficiales; sets oficiales de evaluación separados.

Al último control seguían ejecutándose la adquisición de 97 tags Wikidata exactos, las siete ediciones PD Text Corpus y las 18 versiones Midvash PD sourceVerified. El workflow experimental de entrenamiento [47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295) seguía en la espera de los siete artefactos requeridos; no había creado el dataset mixto ni confirmado actualizaciones de pesos/checkpoint.

La nueva evidencia mejora el acceso a datos reales, pero no elimina los bloqueos arquitectónicos de esta auditoría: el motor v0.1 sigue promediando embeddings, usa una pérdida genérica de predicción de tokens para las tareas y no tiene objetivos/pérdidas especializadas ni evaluación independiente. Se mantiene la decisión: no declarar el sistema como motor funcional de nueve habilidades y no lanzar entrenamiento de producción. El workflow experimental debe continuar cerrado por sus puertas; si falta 30/30 o supervisión adecuada, debe fallar y reportar el hueco.
