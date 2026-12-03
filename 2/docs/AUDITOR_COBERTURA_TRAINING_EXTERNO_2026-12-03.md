# Cobertura de fuentes externas — Área 2

**Fecha:** 3 de diciembre de 2026.  
**Comando:** `npm run audit:external-training-coverage`.

## Resultado declarado por el registro de importación

El recibo guardado para el export oficial Tatoeba `sentences_CC0` declara 86.952 frases CC0 aceptadas en 20 de los 30 idiomas base. Cinco perfiles de idioma alcanzaron el umbral provisional, quince idiomas están en volumen bajo y diez no aparecen en ese export. La evidencia de importación está vinculada al workflow 47043436964 y a una huella del export; el auditor no incluye esa huella ni texto/IDs en su propio informe.

Los datos externos son auxiliares para entrenamiento de superficie lingüística; no son escritos literarios DATA-30, no se mezclan con el corpus original y no se habilitan para el runtime del producto.

## Common Voice v27.0

El registro aprueba únicamente texto de frases CC0. No contiene un recibo de importación Common Voice, por lo que el auditor informa **0 frases importadas / 30 idiomas pendientes / 97 tags pendientes** hasta que se aporten los archivos reales.

La descarga oficial se realiza mediante [Mozilla Data Collective](https://commonvoice.mozilla.org/en/datasets). La [documentación oficial de Common Voice](https://common-voice.github.io/common-voice-docs/en/datasets/) indica que desde Common Voice 23.0 los datasets se descargan exclusivamente desde Data Collective y que las colecciones de idiomas usan licencia CC0. No hay descarga automática anónima en este flujo.

Después de descargar los locales requeridos, extrae los archivos `validated.tsv` a un directorio privado con la estructura de carpetas por locale y ejecuta:

```bash
npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root
```

El preparador conserva solo el campo `sentence`; no importa `client_id`, `path`, audio ni metadatos demográficos. No intentes identificar hablantes. No subas archivos de frases sin procesar ni audio al repositorio.

## Auditor y privacidad

`audit-external-training-coverage.mjs` comprueba que las tres categorías Tatoeba (volumen entrenable, volumen bajo y ausentes) formen una partición exacta de los 30 idiomas y que Common Voice no se marque como importado sin recibo. El informe excluye frases fuente, IDs, hashes y metadatos de hablantes.

```bash
npm run audit:external-training-coverage
npm run audit:external-training-coverage -- --no-report
```

Un informe de cobertura incompleta devuelve código de salida 2 deliberadamente. El catálogo de locales, por sí solo, nunca cuenta como frases adquiridas.

**Auditoría automática confirmada en CI:** Área 2→3 [47074465514](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47074465514) y transversal [47074465570](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47074465570), ambos success. El test valida 86.952 Tatoeba CC0, la partición exacta 5/15/10 para 30 idiomas y que Common Voice v27 no se marque como importado sin recibo.
