# RUNTIME-30 — operación de entrenamiento recurrente

## Estado de implementación

- El workflow `.github/workflows/area-1-runtime30-licensed-literature-training.yml` conserva los disparadores de cambios relevantes y ejecución manual.
- Se añadió una ejecución programada diaria a las 03:17 UTC.
- La concurrencia usa `runtime30-approved-literature-training-v9-${{ github.ref }}` con `cancel-in-progress: true`: un nuevo push que coincida con los filtros del workflow puede cancelar la ejecución activa. Evitar commits en esas rutas mientras haya una adquisición larga en curso; los cambios de documentación fuera de los filtros no la cancelan.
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

Esta capacidad está protegida por pruebas automatizadas y ya está conectada al workflow recurrente cuando se configura el almacenamiento privado cifrado descrito abajo. Sin esos secrets, el workflow vuelve a entrenar desde cero y lo declara en el log.

## Continuación neuronal y almacenamiento privado cifrado

El entrenador acepta `--resume-checkpoint-bundle=RUTA_PRIVADA`. Cada obra queda identificada por ID, SHA-256 de la muestra y huella de licencia. El motor estadístico incorpora únicamente fuentes nuevas mediante fusión de conteos de n-gramas hasheados; el motor neuronal filtra las versiones ya procesadas y continúa SGD desde los pesos guardados. Para mantener el coste acotado, el motor neuronal selecciona ventanas contiguas centrales equilibradas entre las fuentes y los 12 bloques de cada obra: hasta 1.500.000 ejemplos en el primer entrenamiento y 2.000.000 acumulados como máximo en el checkpoint. El motor estadístico y los especialistas siguen procesando la muestra autorizada completa. El vocabulario y los 30 embeddings lingüísticos se mantienen estables: los caracteres nuevos fuera del vocabulario se asignan a `<unk>`. Si una fuente previamente entrenada se elimina, cambia o cambia su identidad de licencia, el checkpoint se descarta y los agregados se reconstruyen desde el corpus vigente para no conservar contribuciones obsoletas.

El transporte remoto se implementa en `1/scripts/runtime30-private-checkpoint-store.mjs`: AES-256-GCM, clave de 32 bytes, autenticación Bearer sobre HTTPS, validación de digest y escritura local con permisos privados. Admite un endpoint HTTPS GET/PUT propio o, de forma directa, la API de contenidos de un repositorio GitHub privado separado. La segunda opción evita desplegar un servicio adicional y guarda únicamente ciphertext en el historial privado.

Configuración recomendada:
1. Crear en GitHub un repositorio **privado** separado llamado `runtime30-private-checkpoints` (no usar `desarrollo`, que es público) y crear su rama `main`.
2. Crear un fine-grained Personal Access Token limitado exclusivamente a ese repositorio, con permiso **Contents: Read and write**.
3. En **desarrollo → Settings → Secrets and variables → Actions**, crear estos tres secrets (nunca los compartas en el chat):
   - `RUNTIME30_CHECKPOINT_STORE_URL`: `https://api.github.com/repos/jmpixelapp-jpg/runtime30-private-checkpoints/contents/runtime30/checkpoint-bundle.json`
   - `RUNTIME30_CHECKPOINT_STORE_TOKEN`: el fine-grained token anterior.
   - `RUNTIME30_CHECKPOINT_ENCRYPTION_KEY`: Base64 de 32 bytes aleatorios, independiente del token. Puedes generarla localmente en PowerShell con `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`; guárdala directamente como secret y no la publiques.

El adaptador comprime el bundle antes de cifrarlo con AES-256-GCM: admite hasta 128 MiB de JSON original y 50 MiB de payload comprimido para que la API de contenidos de GitHub pueda transportarlo sin superar el límite de archivo. Si el payload comprimido supera ese tamaño, debe usarse un endpoint privado de objetos compatible con GET/PUT en lugar del repositorio de contenidos. El adaptador consulta el SHA del archivo privado antes de actualizarlo, por lo que cada ejecución crea una nueva versión cifrada en el historial de ese repositorio privado. La API devuelve 404 si el checkpoint aún no existe; eso inicia el primer ciclo. El token debe tener acceso únicamente al repositorio privado de checkpoints.

El workflow comprueba que estén configurados los tres o ninguno. Con los tres, restaura el checkpoint neuronal antes de entrenar y cifra/guarda la versión nueva después. Con ninguno, ejecuta desde cero y lo informa; una configuración parcial falla de forma cerrada. El código no guarda checkpoints en el repositorio público, artifacts, caché de Actions ni logs.

**Alcance que sigue pendiente:** el motor estadístico ya fusiona deltas; el neuronal reanuda SGD. Las nueve capas especialistas se reutilizan sin recomputar cuando el ledger de fuentes no cambia; si se agregan fuentes, se reconstruyen desde el corpus completo. No se fusionan aún como delta incremental porque el formato de sus resúmenes conserva solo los rasgos dominantes. El repositorio privado y los tres secrets deben configurarse por el propietario antes de que la persistencia remota quede activa. Falta completar la continuación de especialistas y probar una ida/vuelta real, recuperación y rollback. Por tanto, aún no se declara aprendizaje incremental integral de los tres motores.

## Siguiente fase obligatoria para aprendizaje incremental persistente

1. Definir almacenamiento privado de checkpoints, independiente del repositorio público.
2. Cifrar checkpoints antes de transferirlos y verificar autenticidad, versión de esquema, hash, tamaño y compatibilidad del runtime al recuperarlos.
3. Completar la continuación incremental de las nueve capas especialistas; los motores estadístico y neuronal ya tienen continuación desde el bundle.
4. Mantener un ledger de fuentes procesadas por identificador, versión y hash; incorporar solo fuentes nuevas o modificadas que vuelvan a superar la verificación legal.
5. Entrenar en un candidato aislado, evaluar en holdout no usado para entrenamiento y comparar con el modelo estable; promover únicamente si supera las puertas de calidad para los 30 idiomas.
6. Mantener rollback al último checkpoint estable y recuperación idempotente ante interrupciones.
7. No guardar texto fuente, OCR, muestras, ejemplos de holdout ni derivados que reconstruyan contenido protegido en el almacenamiento persistente.
8. Completar el despliegue/configuración del endpoint privado y ejecutar una prueba de ida y vuelta real en Actions, seguida de prueba de recuperación y rollback.

## Seguridad y veracidad

- No almacenar checkpoints privados en commits o artifacts descargables de un repositorio público.
- No usar GitHub Actions cache como almacenamiento durable de modelos.
- No declarar aprendizaje incremental activo hasta que exista reanudación probada, almacenamiento privado configurado y pruebas de recuperación.
- La ejecución programada puede demorarse por las restricciones de concurrencia de GitHub Actions; no es un proceso 24/7 ni garantiza ejecución exacta al minuto.
- Los resultados de entrenamiento solo se consideran válidos cuando el job completo termina correctamente y el reporte de evaluación confirma cobertura de los 30 idiomas y de los tres motores.
