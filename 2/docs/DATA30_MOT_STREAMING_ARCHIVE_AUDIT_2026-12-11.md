# DATA-30 — auditoría MOT v1.11 con listado tar en flujo

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y pruebas añadidas; adquisición externa completa pendiente de CI en main.

## Problema técnico

El auditor MOT ejecutaba `tar -tzf` y `tar -tvzf` mediante `spawnSync`, acumulando ambos listados completos en memoria con un límite de salida de 256 MiB. MOT contiene millones de documentos JSON; aunque el archivo comprimido pase sus pins SHA-256, un listado suficientemente grande puede exceder el buffer y hacer que el corpus sea rechazado antes de inspeccionar artículos.

Ese rechazo era opcional y no interrumpía Tatoeba/Wikisource, pero impedía aprovechar los nueve assets MOT de CC BY 4.0 y su contenido VOA de dominio público cuando el listado excedía los límites de proceso.

## Cambio implementado

- Sustituye la doble captura de listados en memoria por un único `tar -tvzf` procesado línea a línea.
- Conserva solamente contadores agregados; no guarda nombres de archivos, texto ni metadatos de artículos en el informe público.
- Valida el tipo de miembro, tamaño y ruta segura de cada entrada durante el flujo.
- Sigue rechazando enlaces simbólicos, hardlinks, dispositivos, rutas absolutas, traversal y archivos que superen el límite de 10 GB descomprimidos. Permite la entrada raíz convencional `./` únicamente cuando `tar` la declara directorio; una entrada raíz como archivo sigue prohibida.
- Añade una comparación explícita entre la ruta del listado simple y la ruta extraída del listado verbose en la función de validación reutilizable. El flujo en producción usa la ruta del listado verbose validada directamente.
- Mantiene intactos los nueve pins de tamaño/SHA-256, el staging privado, el filtrado de artículos, el idioma ISO-639-3 exacto, URLs HTTPS, la atribución CC BY 4.0 y la separación train-only.

## Seguridad y límites

La salida continua de `tar` no se almacena en un array. El proceso tiene un límite de diez minutos, acumula como máximo 8 KiB de stderr y aborta ante una ruta desmesurada o una entrada no permitida. El límite de tamaño descomprimido se aplica incrementalmente a los archivos regulares.

No se rebaja ninguna compuerta de derechos o integridad para conseguir más datos. Si el archivo contiene un enlace, una ruta insegura, un tamaño excesivo o un artículo no válido, continúa siendo rechazado.

## Validación requerida

- Pruebas unitarias: parseo de línea verbose, tipos permitidos, rechazo de enlaces/rutas inseguras y conciliación de la ruta con el listado. Una prueba de integración crea un `.tgz` real con `tar` y comprueba el listado en flujo, incluidos el directorio raíz y nombres con espacios.
- Suite de Área 2 e integración aprobadas.
- Ejecución del workflow externo en main: los nueve archivos deben pasar los pins y controles, producir artículos elegibles en los nueve idiomas, al menos 32 documentos únicos por idioma y recibir muestras reales del optimizador BPE y del modelo de caracteres.
- Hasta que esa ejecución termine, el número de documentos MOT admitidos y consumidos sigue siendo **cero**.

La modificación elimina un posible límite de memoria del auditor; no demuestra por sí sola que MOT ya haya sido incorporado ni que haya mejorado las métricas del modelo.


## Control adicional del consumo real por locale (2026-12-13)

Se endureció el recibo del entrenador para MOT v1.11. Antes, las comprobaciones directas de los tres modelos solo exigían que el contador global de la fuente fuera mayor que cero; eso podía ocultar que una o más de las nueve lenguas admitidas no hubieran llegado al optimizador. Ahora `assertMotTrainingSamples` verifica, por separado para el LM autoregresivo de caracteres, BPE-MLP y BPE Transformer:

- cada uno de los nueve pares idioma/locale MOT presente en los documentos admitidos tiene un contador de muestras estrictamente positivo;
- la suma de muestras por locale concilia exactamente con el contador de la fuente MOT;
- el informe agrega muestras por idioma sin publicar textos, URLs, IDs ni hashes individuales.

Se añadió una prueba unitaria que cubre el caso correcto de nueve locales y el fallo cerrado cuando falta uno (`ko/ko`). Cambios de código en `2/scripts/training-source-coverage.mjs`, `2/scripts/train-neural-character-language-model.mjs` y `2/tests/training-source-coverage.test.mjs`.

**Estado de ejecución:** el commit `759a2dd` activó CI; la ejecución autoregresiva DATA-30 está en curso. El workflow de smoke se ejecuta explícitamente sobre DATA-77 y no constituye una adquisición MOT. Hasta que exista un recibo de una ejecución con `DATA30_INCLUDE_MOT_TRAINING=true`, no se declara MOT entrenado ni consumido.


## Activación desde la ruta DATA-30 Tatoeba (2026-12-13)

El entrenador ahora exige la adquisición MOT SHA-pinned cuando recibe documentos externos Tatoeba train-only: el workflow de Tatoeba no puede declarar éxito silencioso si falla el pin, la licencia, el idioma, la URL o la preparación de cualquiera de los nueve assets. No se modifican workflows fuera de `2/` ni se requieren secretos. Los smokes DATA-77-only siguen sin descargar MOT. El operador puede desactivar explícitamente el intento para diagnósticos controlados con `DATA30_INCLUDE_MOT_TRAINING=false`; `true` también fuerza el intento obligatorio.

La política unitaria ya cubre: activación cuando existe un feed externo, no activación cuando no existe, opt-out explícito y opt-in obligatorio. El resultado de adquisición/entrenamiento no se considera probado hasta que el workflow Tatoeba termine y el informe incluya documentos admitidos y muestras del optimizador por los nueve locales.


La obligatoriedad en la ruta Tatoeba se aplica mediante `requestedMotTraining`: si el operador no fija una opción y el preparado Tatoeba está presente, se resuelve como `true` (política requerida). La ejecución de entrenamiento solo se considerará aprobada si se completa la auditoría y se verifican muestras por locale en los tres optimizadores; el código de comprobación está ya integrado.


## Gates de ejecución Tatoeba/MOT y evidencia del optimizador (2026-12-13)

Se endureció `.github/workflows/area2-external-corpus-intake.yml` para fijar explícitamente `DATA30_INCLUDE_MOT_TRAINING=true` en el paso de entrenamiento. La verificación posterior ahora exige simultáneamente:

- MOT con estado `admitted-to-training-input`, licencia `CC-BY-4.0`, nueve idiomas y al menos 32 documentos train-only admitidos por cada idioma.
- Muestras del optimizador estrictamente positivas en cada uno de los nueve idiomas para LM de caracteres, BPE-MLP y BPE Transformer.
- Evaluación reservada completa en 30 idiomas y 97 variantes, además de los controles previos Tatoeba CC0 e IndicCorpV2.
- Pruebas de `training-source-coverage` ejecutadas en la prevalidación del workflow; la ruta de disparo también incluye el helper y su suite de pruebas.

El cambio de workflow y prevalidación está en el commit `4147c8bf3bca2711e14d3105168a0c3bcc311cfa`. La ejecución nueva `49107671140` está pendiente por la concurrencia del workflow; la ejecución previa `49106877821` aún está entrenando con un commit anterior a la obligatoriedad MOT. Por ello no se atribuyen todavía muestras entrenadas ni mejora al corpus MOT.
