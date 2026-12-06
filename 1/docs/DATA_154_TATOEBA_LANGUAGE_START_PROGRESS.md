# DATA-154 — progreso al inicio de cada idioma en la adquisición Tatoeba

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) del 2026-12-06. Esta ficha registra una ejecución anterior; no reactiva su pipeline ni amplía la allowlist específica de entrenamiento RUNTIME-30. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y pruebas añadidas; CI pendiente.

## Cambio

La adquisición ahora ofrece el callback `onLanguageStart` justo antes de procesar cada idioma. Emite un evento inmutable con:

- `event: tatoeba-language-started`;
- `languageBase` y `sourceLanguageCode`;
- `languagesStarted` y `targetLanguages`;
- `targetRecordsPerLanguage`.

Se propaga por la preparación privada, el pipeline de perfil estadístico, el CLI y el job live de GitHub Actions. Así, el log no queda silencioso mientras espera la primera página de la primera lengua.

## Privacidad

El evento contiene únicamente códigos de idioma y contadores. No incluye textos, IDs Tatoeba, contributor, licencias por oración, URL, hashes de filas ni contenido de manuscritos.

## Prueba

El test de adquisición con dos idiomas comprueba orden, contadores 1/2 y 2/2, objetivo, tipo de evento y ausencia del texto de fixture. CI Área 1 [#47033887530](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033887530) pasó con 1.779/1.779; la suite posterior [#47035668966](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035668966) pasó con 1.782/1.782.

## Alcance

Este cambio mejora la observabilidad; no cambia orden, licencias, límites, reintentos, datos ni resultados del entrenamiento. La adquisición existente en ejecución antes de este commit no recibe retroactivamente el nuevo callback.


## Evidencia CI

- Carpeta 1 [#47033887530](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033887530): `success`, **1.779/1.779 PASS**, incluida la prueba `emite progreso por idioma con metadatos y sin revelar transcripciones`.
- Windows PowerShell dry-run [#47033887423](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033887423): `success`.
- Integración cruzada [#47033481117](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033481117): `success`, suites de las tres áreas y pruebas reales de integración.
