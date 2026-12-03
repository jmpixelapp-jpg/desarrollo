# Avance real de Área 1 — 3 de diciembre de 2026

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Corte de código:** `db080e1c8ab9055bae430d3135b40778be7d591d`  
**Directiva:** `DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md`

## Cambios implementados

El commit `db080e1` modifica el importador Common Voice y añade dos regresiones específicas:

1. `scripts/import-common-voice-transcripts.mjs`
   - Elimina el BOM UTF-8 inicial de la primera línea del TSV mediante su code point real (`U+FEFF`) antes de leer los encabezados.
   - Mantiene separado el contador de registros de entrenamiento del contador de líneas físicas del archivo.
   - `sourceRowNumber` conserva la línea física original, incluso cuando el archivo contiene filas vacías o rechazadas.
   - No añade columnas privadas al registro ni conserva identificadores de hablantes, rutas de clips o audio.

2. `tests/common-voice-transcript-import.test.mjs`
   - Nueva regresión con BOM UTF-8, línea vacía y frase en Unicode.
   - Comprueba que la fila de origen reportada es la línea física 3 y que el ID del hablante y la ruta del clip no aparecen en la salida.

3. `tests/tatoeba-corpus-acquisition.test.mjs`
   - Nueva regresión de interrupción después de guardar un checkpoint.
   - Comprueba que `--resume` rechaza cambios al contrato de adquisición.
   - Comprueba que la reanudación evita duplicar la primera página, conserva los registros del checkpoint y elimina los archivos parciales/estado al terminar correctamente.

## Validación observada

- Workflow [Area 1 runtime and corpus preparation #47045125135](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125135): **success**.
  - Type-check y build de Área 1: success.
  - Suite completa y benchmarks: success.
  - Resultado Node test: **1.880 pruebas**, sin fallo de workflow.
  - Regresión Common Voice: test 346, `ok`.
  - Regresión de reanudación Tatoeba: test 1725, `ok`.
  - Auditoría de paquetes lingüísticos propios: success.
  - Verificación de muestras originales: success.
  - Preflight de consultas Tatoeba: success (sin descarga).
- Workflow [Area 1 Common Voice batch intake #47045125236](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125236): **success**. Incluye regresiones de importación, privacidad y procedencia de Common Voice.
- Workflow [Cross-area contract integration #47045125222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47045125222): todavía en ejecución al momento de este corte; no se declara aprobado en este documento.

## Datos y persistencia: estados que no se deben mezclar

- La adquisición Tatoeba de gran volumen ya documentada por DATA-155 alcanzó 115.414 registros en una ejecución temporal privada de CI y perfiles estadísticos n-grama. El reparto comunicado fue 28 idiomas con 4.000, Urdu (ur) con 2.840 y Tamil (ta) con 574.
- Esos archivos y perfiles residieron en `RUNNER_TEMP`; no quedaron en Git ni en el equipo del propietario.
- El catálogo Common Voice 27.0 tiene 27 coincidencias exactas de locale base, pero los paquetes oficiales aún no han sido descargados/importados por el propietario. El contador Common Voice importado sigue en cero.
- Un perfil estadístico n-grama no equivale a un LLM, no prueba comprensión semántica y no sustituye la revisión lingüística humana.
- Los fixtures y borradores asistidos por IA siguen separados del corpus externo y no se cuentan como registros adquiridos o aprobados.

## Siguiente ejecución de adquisición

Este commit activa el workflow de expansión Tatoeba con límite de hasta 4.000 registros por idioma y entrenamiento del perfil estadístico existente. El informe de la ejecución debe identificar por separado:

- registros adquiridos, auditados y realmente consumidos por el lector;
- conteo real por idioma y licencia;
- resultados de calidad y SHA-256 del manifiesto/modelo;
- disponibilidad efectiva de Tamil y Urdu;
- límites de persistencia y tipo de perfil producido.

La ejecución se aloja únicamente en almacenamiento temporal privado de GitHub Actions. No es persistencia local y no se suben las transcripciones a Git o a artefactos públicos. Para conservar datos en el equipo del propietario debe ejecutarse el orquestador local de preparación privada con `npm run prepare:external-training-data --prefix 1`.

## Límites de cierre

Este avance valida el importador, el reanudado de adquisiciones y las pruebas técnicas ejecutadas en CI. No declara terminada la cobertura empírica de 30 idiomas, no convierte la falta de corpus de Tamil/Urdu en cobertura completa, no acredita Common Voice descargado, no produce validación humana y no declara entrenado un modelo neuronal.
