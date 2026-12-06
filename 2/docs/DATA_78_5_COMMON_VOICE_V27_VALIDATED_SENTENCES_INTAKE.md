# DATA-78.5 — intake Common Voice v27.0 desde validated_sentences.tsv

> **Actualización de política — 2026-12-06 (este aviso prevalece):** esta ficha conserva el estado normativo anterior al permiso transversal actualizado. La afirmación histórica de que Common Voice solo podía consultarse como referencia y no podía descargarse/importarse/entrenarse ya no es la política vigente. Ahora DATA-30 puede utilizar exclusivamente `validated_sentences.tsv` de Common Voice Scripted Speech v27.0, texto CC0-1.0 con attestation y revisión por locale, según [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) y [DATA-188](DATA_188_CURRENT_EXTERNAL_CORPUS_EXECUTION_PLAN_2026-12-06.md). Audio, `client_id`, metadatos de hablantes y datos demográficos siguen excluidos. Esta actualización de política no significa que se hayan descargado archivos: el estado de adquisición Common Voice en DATA-30 sigue siendo cero hasta recibir y verificar paquetes reales.


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe una antigua búsqueda, descarga, preflight, importación o preparación de material de terceros. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza adquisición/copia, importación, procesamiento, entrenamiento, evaluación, redistribución ni incorporación al producto. No reutilizar archivos, transcripciones, corpus, perfiles ni recibos aquí descritos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha de implementación:** 3 de diciembre de 2026. **Área:** 2.  
**Alcance:** corrección del parser, selección segura de archivos, attestation local por locale y pruebas. No equivale a descargar ni a importar un dataset real.

## Formato admitido

El importador v27.0 localiza exclusivamente archivos llamados `validated_sentences.tsv` dentro de carpetas de locale reconocidas por el catálogo de Área 2. Requiere estas columnas:

`sentence_id`, `sentence`, `variant`, `sentence_domain`, `source`, `is_used`, `clips_count`.

Las columnas de control se usan solo para decidir elegibilidad. El registro preparado conserva únicamente el texto de `sentence` más metadatos mínimos de procedencia/licencia generados por el importador. Se importa una fila solo cuando `is_used=true`, `clips_count` es entero y mayor o igual a 1, y `sentence` no está vacío. IDs de sentencia duplicados y filas estructuralmente mal formadas producen error. Las filas no usadas o sin clips se excluyen.

El parser ya no acepta la estructura anterior `validated.tsv` de clips con `client_id`, `path` y metadatos de participantes para el flujo v27.0.

## Attestation CC0 por locale

Cada dataset debe revisarse individualmente en Mozilla Data Collective. El usuario crea un manifiesto JSON local, fuera del repositorio, con este formato:

```json
{
  "schemaVersion": "1.0.0",
  "provider": "Mozilla Data Collective",
  "release": "v27.0",
  "datasets": [
    {
      "languageTag": "en",
      "datasetUrl": "https://mozilladatacollective.com/datasets/IDENTIFICADOR_DEL_DATASET",
      "license": "CC0-1.0",
      "verifiedAt": "2026-12-03"
    }
  ]
}
```

Debe haber una entrada para cada locale que se va a importar. El programa comprueba la versión, el tag del catálogo, la URL HTTPS de Mozilla Data Collective y la declaración exacta `CC0-1.0`. Esta validación comprueba la estructura de la attestation proporcionada; no sustituye la revisión humana del registro oficial ni demuestra por sí sola los derechos del dataset.

## Ejecución

Tras descargar desde la cuenta autorizada de Mozilla Data Collective y extraer los paquetes localmente:

```bash
npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root --license-manifest ./cv-v27-licenses.json
```

Estructura esperada:

```text
cv-corpus-root/
  en/
    validated_sentences.tsv
  pt-BR/
    validated_sentences.tsv
```

El informe privado registra por archivo los candidatos, las frases elegibles, las filas filtradas, el hash del archivo y la attestation asociada; no contiene texto fuente. Se rechaza la creación de un modelo cuando no queda ninguna frase elegible.

## Privacidad, separación y estado

- No se lee ni copia audio, `client_id`, edad, género, acentos ni otros datos de participantes.
- No se intenta identificar hablantes ni re-alojar paquetes.
- La salida queda en `2/.private-training-corpus/mozilla-common-voice/`, excluida de Git.
- Los registros y perfiles son únicamente para entrenamiento auxiliar de superficie lingüística; no entran a DATA-30, gold, QA ni producto.
- No se infieren variantes regionales a partir del texto ni de campos ajenos al catálogo.
- El cambio de código y sus tests no descargan Common Voice: el estado real continúa siendo 0 paquetes/archivos/frases/modelos hasta una ejecución con datasets autorizados. Tampoco acredita cobertura de 30/30 idiomas; los locales ausentes siguen pendientes.

## Fuentes oficiales

- [Common Voice — datasets y descarga por Mozilla Data Collective](https://common-voice.github.io/common-voice-docs/en/datasets/)
- [Mozilla Data Collective — API reference](https://mozilladatacollective.com/api-reference/docs)
- [Common Voice Scripted Speech v27.0 release](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490)

## Validación añadida

Las pruebas cubren selección del nombre de archivo correcto, rechazo del esquema antiguo, filtros `is_used`/`clips_count`, descarte de metadatos, duplicados, esquema incompleto y attestation por locale. La suite de CI debe ejecutarse sobre el commit de esta entrega antes de considerar validado el cambio.
