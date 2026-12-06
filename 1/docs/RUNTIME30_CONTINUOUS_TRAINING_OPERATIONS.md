# RUNTIME-30 — operación de entrenamiento recurrente

## Estado de implementación

- El workflow `.github/workflows/area-1-runtime30-licensed-literature-training.yml` conserva los disparadores de cambios relevantes y ejecución manual.
- Se añadió una ejecución programada diaria a las 03:17 UTC.
- La concurrencia usa un grupo por rama y `cancel-in-progress: false`; una ejecución activa no se cancela por otra que llegue después.
- Cada ejecución instala dependencias, compila, verifica la allowlist legal, adquiere las fuentes aprobadas, entrena los motores estadístico, neuronal propio y las nueve capas especialistas, y ejecuta las comprobaciones del runtime.
- El texto fuente, los archivos OCR, los perfiles y los checkpoints permanecen en almacenamiento temporal del runner y se eliminan al terminar, incluso si falla el job.

## Límite técnico actual — no confundir recurrencia con aprendizaje incremental

El entrenador actual no acepta checkpoints anteriores como entrada ni combina gradientes/estadísticas previas con nuevas fuentes. Cada ciclo vuelve a adquirir y entrenar desde cero usando la allowlist vigente. Por tanto, el cron implementa **reentrenamiento recurrente**, no aprendizaje incremental acumulativo. Si la allowlist no cambia, un ciclo diario puede producir el mismo resultado.

Tampoco se conserva un modelo activo entre ejecuciones: el workflow elimina expresamente los archivos generados. No se suben modelos, checkpoints, texto ni ejemplos a artifacts públicos, cachés compartidas ni al repositorio.

## Capacidad neuronal añadida

El motor neuronal propio ahora admite continuación de SGD desde un checkpoint compatible mediante `initialCheckpoint` en `trainRuntime30NeuralModel`. La continuación:
- recupera los tensores entrenados en lugar de inicializarlos aleatoriamente;
- acumula épocas, ejemplos, historial de pérdida y procedencia de fuentes;
- actualiza el hash del manifiesto;
- rechaza checkpoints incompatibles si cambian el esquema, vocabulario, idiomas, semilla, tasa de aprendizaje o dimensiones de tensores.

Esta capacidad está protegida por pruebas automatizadas. Es una primitiva de continuación real, pero aún no está conectada al workflow recurrente ni a un almacenamiento de checkpoints.

## Siguiente fase obligatoria para aprendizaje incremental persistente

1. Definir almacenamiento privado de checkpoints, independiente del repositorio público.
2. Cifrar checkpoints antes de transferirlos y verificar autenticidad, versión de esquema, hash, tamaño y compatibilidad del runtime al recuperarlos.
3. Incorporar carga/reanudación real en los tres motores: acumulador estadístico, estado neuronal entrenable y nueve perfiles especialistas.
4. Mantener un ledger de fuentes procesadas por identificador, versión y hash; incorporar solo fuentes nuevas o modificadas que vuelvan a superar la verificación legal.
5. Entrenar en un candidato aislado, evaluar en holdout no usado para entrenamiento y comparar con el modelo estable; promover únicamente si supera las puertas de calidad para los 30 idiomas.
6. Mantener rollback al último checkpoint estable y recuperación idempotente ante interrupciones.
7. No guardar texto fuente, OCR, muestras, ejemplos de holdout ni derivados que reconstruyan contenido protegido en el almacenamiento persistente.

## Seguridad y veracidad

- No almacenar checkpoints privados en commits o artifacts descargables de un repositorio público.
- No usar GitHub Actions cache como almacenamiento durable de modelos.
- No declarar aprendizaje incremental activo hasta que exista reanudación probada, almacenamiento privado configurado y pruebas de recuperación.
- La ejecución programada puede demorarse por las restricciones de concurrencia de GitHub Actions; no es un proceso 24/7 ni garantiza ejecución exacta al minuto.
- Los resultados de entrenamiento solo se consideran válidos cuando el job completo termina correctamente y el reporte de evaluación confirma cobertura de los 30 idiomas y de los tres motores.
