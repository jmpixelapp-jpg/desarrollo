# DATA-78.5 — intake Common Voice v27.0 desde validated_sentences.tsv

> **ACLARACIÓN DE POLÍTICA VIGENTE — 2026-12-06:** esta ficha conserva resultados y decisiones históricas de una ejecución anterior. La prohibición reference-only de 2026-12-03 quedó sustituida para DATA-30 por DATA-159 y PROJECT_PERMISSIONS.md: ahora se pueden adquirir/utilizar corpus externos para desarrollo y entrenamiento cuando la licencia, los términos, la privacidad y los derechos de cada recurso y release cubran la operación concreta. Esta nota no aprueba automáticamente reutilizar el archivo, perfil o artefacto histórico: verificar de nuevo versión, campos, licencia, procedencia, condiciones, retención y permisos; migrar los guards técnicos antes de ejecutar importadores. La allowlist cerrada de RUNTIME-30 no limita DATA-30. Los resultados históricos no equivalen a cobertura 30/97 ni a gold.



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
