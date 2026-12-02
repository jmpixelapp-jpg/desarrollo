# DATA-53 — escritos originales y preparación ejecutable en 30 idiomas

**Fecha:** 2026-12-02 · **Área:** 2/ · **Prioridad:** DATA-30 P0.

## Entrega concreta

Se incorporan **60 escritos originales**: 30 piezas narrativas y 30 diálogos, dos por cada idioma base. Cada pieza fue compuesta directamente en su idioma declarado. No se tradujo una semilla común, no se reutilizaron textos entre idiomas y no se incorporó contenido de terceros.

## Archivos

- `data/original-written-corpus-30/written-corpus-30.jsonl`: 60 escritos con identificadores y metadatos.
- `data/original-written-corpus-30/registry.json`: alcance, distribución y procedencia.
- `data/original-written-corpus-30/README.md`: instrucciones y clasificación.
- `scripts/prepare-written-corpus-30.mjs`: validación y preparación mediante el observador de Área 2.
- `tests/written-corpus-30.test.mjs`: pruebas de cobertura, unicidad y adquisición integrada.
- `reports/data30-written-corpus-acquisition.json`: informe que genera el comando al ejecutarse.

## Ejecución

Desde la raíz: `npm --prefix 2 run prepare:written-corpus-30`.

El comando verifica esquema, UTF-8, 30/30 idiomas, dos familias, IDs/fuentes únicos, cuerpos de texto únicos y procedencia. Después llama a `acquireSourceText` para cada escrito. Registra SHA-256, bytes UTF-8, unidades UTF-16, puntos de código, escritura, dirección, grafemas, estructura, unidades textuales, citas, números, puntuación, advertencias y omisiones. El informe no contiene el manuscrito ni spans literales.

La suite `npm --prefix 2 test` incluye el nuevo recorrido.

## Autoría y clasificación

Todo el contenido es **original del proyecto y creado con asistencia de IA**. No se presenta como escritura humana ni gold. Se mantiene `humanAuthored:false`, `goldStatus:not-gold` y `productIntakeEligible:false` para no falsificar esas categorías. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos escritos como datos originales de desarrollo.

## Alcance y siguiente trabajo

Este avance acredita un lote tangible de escritos propios y un recorrido ejecutable sobre cada uno. No acredita dialectos/regiones de los 97 tags ni extracción lingüística integral. El siguiente incremento es ampliar cantidad, longitud, géneros y variación interna por idioma, y especializar el proceso por escritura a partir de estos escritos propios. No bloquear el desarrollo por la ausencia de corpus humano externo ni iniciar interpretación antes de cerrar adquisición.


## Validación ejecutada — CI 2026-12-02

La ejecución [Área 2–3 narrative integration #46822239354](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822239354), asociada al cambio de métricas DATA-30, confirmó:

| Métrica | Resultado |
|---|---:|
| Idiomas procesados | 30/30 |
| Documentos | 60/60 |
| Textos únicos | 60/60 |
| Escritos narrativos | 30 |
| Diálogos | 30 |
| Extracciones completas | 60/60 |
| Extracciones parciales | 0 |
| Unidades de texto procesadas | 12.252 |
| Conflictos de escritura | 0 |
| Conflictos de dirección | 0 |
| Pruebas Área 2 | 1.021/1.021 pass |

El typecheck/build de Área 2 y la auditoría QA 30/97 también terminaron en success. El workflow global quedó en failure porque el paso independiente de typecheck/build de Área 3 falló; esta entrega no modificó archivos de Área 3. El éxito específico de Área 2 y la suite completa de 60 escritos sí está confirmado en ese mismo run.

La prueba invocó `prepareWrittenCorpus30`, que ejecuta `acquireSourceText` para los 60 registros y verifica que el informe no incluya el texto fuente ni sus superficies literales. Las 12.252 unidades son el total sumado de las salidas del observador, no un conteo de palabras validadas.
