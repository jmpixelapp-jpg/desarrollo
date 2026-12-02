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
