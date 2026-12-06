# DATA-147 — informe agregado de calidad de corpus externo

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) del 2026-12-06. Esta ficha y sus comandos siguen siendo un registro histórico; cualquier reejecución debe cumplir la allowlist y controles específicos del pipeline RUNTIME-30. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha:** 2026-12-02  
**Estado inicial:** implementación y pruebas añadidas; CI pendiente.

## Objetivo

Analizar los datos externos que ya superaron el lector de manifiesto, antes de utilizarlos en entrenamiento. DATA-147 no descarga fuentes ni altera registros: genera un diagnóstico por idioma de volumen, duplicados intralingüísticos, distribución de fuentes/licencias, longitud en puntos de código, bandas de longitud, diversidad de caracteres y distribución de escrituras.

## Ejecución

Desde la raíz del repositorio:

```bash
npm run audit:external-corpus-quality --prefix 1 -- --manifest="RUTA_PRIVADA/training-manifests/external-training-input-AAAA-MM-DD.manifest.json"
```

La salida predeterminada se guarda en `quality-reports/` junto al directorio `training-manifests/`. También se puede indicar `--output=RUTA.json`. Las rutas bajo el repositorio solo se admiten dentro de `1/data/external-corpus/acquired/`, excluida de Git; se permiten destinos privados externos al repositorio. Antes de crear el directorio, después de crearlo y justo antes de publicar el informe, se resuelve el destino físico con `realpath`; un symlink externo que redirija a carpetas versionadas se rechaza antes de consumir el manifiesto.

## Puertas e integridad

- El analizador consume exclusivamente `consumeExternalTrainingRecords`, que verifica los hashes de todos los archivos del manifiesto antes de emitir registros.
- El proceso exige que el lector termine con estado `consumed`, que coincida el número exacto de registros y que el SHA-256 del manifiesto sea válido.
- Si la lectura se interrumpe o el total no coincide, no se escribe informe.
- El temporal se crea con `flag: "wx"`, nombre aleatorio y modo POSIX `0600`. Sin `--overwrite`, el archivo completo se publica mediante `link()` atómico en el mismo directorio: si dos procesos compiten, solo uno crea el destino y los demás fallan con `EEXIST` sin reemplazarlo. Con `--overwrite`, se utiliza `rename()` atómico y una ruta de respaldo para la compatibilidad Windows.

## Privacidad

El texto solo se procesa en memoria durante el streaming. El informe persiste agregados: nunca frases, IDs de oración, IDs de hablante, rutas de clips, audio, hashes por oración ni caracteres literales únicos. La deduplicación usa SHA-256 temporal por idioma y descarta ese conjunto al terminar.

## Interpretación y límites

Los recuentos de escrituras son señales descriptivas; un préstamo, nombre propio, número o texto mixto no es por sí solo un error. Los segmentos separados por espacios no equivalen a palabras en escrituras que no usan espacios entre unidades. Longitud, diversidad y distribución de caracteres no validan gramática, fluidez, naturalidad, adecuación cultural, cobertura literaria ni calidad humana.

DATA-147 no crea particiones validation/test, no aprueba datos como gold, no mezcla el corpus externo con borradores propios y no entrena parámetros. La ficha de cada fuente, licencia y procedencia sigue rigiendo la ingestión.

## Pruebas añadidas

`tests/external-corpus-quality-audit.test.mjs` cubre escrituras latinas, cirílicas, griegas, árabes, hebreas, devanagari, bengalí, tamil, tailandés, han, hiragana, katakana y hangul; agrega métricas; verifica la privacidad de la serialización; simula una lectura verificada completa; bloquea el lector incompleto y destinos versionados; además, compite con varias publicaciones concurrentes sin `--overwrite` y verifica que no se reemplaza un informe existente. También comprueba un symlink externo hacia el repositorio, confirma que se bloquea antes de leer corpus y verifica el modo POSIX `0600` del informe.


## Próximo ensayo 30 × hasta 4.000 — activación controlada

El job de CI ejecutará la adquisición real desde Tatoeba, auditoría, manifiesto, lector streaming, DATA-147 y perfil estadístico solo después de superar typecheck/build y la suite completa de Carpeta 1. El runner es temporal: corpus, manifiesto, informe y perfil no se publican como artefactos ni se versionan. El informe del job debe mostrar 30/30 idiomas, cero errores de adquisición/auditoría, recuentos coincidentes y hashes idénticos. Este ensayo sirve como evidencia E2E; la persistencia privada local del propietario sigue requiriendo ejecutar el comando de preparación en su equipo.


## Evidencia CI de integración

- Carpeta 1 en el commit de la revisión actual: [workflow #47031187426](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47031187426), `success`; type-check/build, suite completa **1.778/1.778 PASS**, auditoría de los 30 paquetes propios, muestras originales y preflight aprobados.
- Integración cruzada: [workflow #47031187500](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47031187500), `success`; builds y suites de las tres áreas, auditoría QA 30/97 e integración real completadas.
- El ensayo real 30 × hasta 4.000 sigue siendo una ejecución separada y no se contabiliza hasta que su propio paso de adquisición/auditoría/perfil finalice correctamente. Los datos de CI permanecen en el runner temporal.


## Endurecimiento de directorio físico y publicación concurrente — 2026-12-03

El informe ya no confía únicamente en el nombre/ruta lógica indicado por CLI. Resuelve con realpath la carpeta de salida antes de abrir el manifiesto, después de crear el directorio y antes de publicar el archivo. Se rechaza un symlink que redirija hacia una carpeta versionada; la prueba confirma que el consumidor del manifiesto recibe cero llamadas en ese escenario.

La publicación sin --overwrite usa un enlace duro atómico en el mismo directorio y falla ante un destino ya existente, incluso con procesos concurrentes. Los temporales se crean en modo POSIX 0600. Las pruebas incluyen ocho procesos concurrentes y verifican un único ganador, siete rechazos y ausencia de restos temporales, además de preservación del informe existente sin --overwrite.

### Evidencia CI

- Área 1 [#47081845840](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845840): success, type-check/build, 1.936/1.936 PASS, 0 fallos y benchmarks aprobados. Incluye bloqueo físico por symlink, rechazo antes de leer corpus y verificación de modo 0600.
- Integración cruzada [#47081845882](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845882): success; Área 1 1.936/1.936, Área 2 1.110/1.110, Área 3 2.303/2.303 e integración real 23/23.

Los pasos de adquisición externa real se omitieron; esta CI no descarga Tatoeba/Common Voice ni persiste nuevos datos en el equipo del propietario.