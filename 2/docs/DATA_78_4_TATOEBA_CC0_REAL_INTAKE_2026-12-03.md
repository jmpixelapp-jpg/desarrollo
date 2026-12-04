# DATA-78.4 — descarga real Tatoeba CC0 y evaluación auxiliar

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe una antigua búsqueda, descarga, preflight, importación o preparación de material de terceros. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza adquisición/copia, importación, procesamiento, entrenamiento, evaluación, redistribución ni incorporación al producto. No reutilizar archivos, transcripciones, corpus, perfiles ni recibos aquí descritos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha:** 3 de diciembre de 2026.  
**Ejecución inicial:** [workflow #47043436964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47043436964).  
**Reejecución controlada:** [workflow #47084507789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47084507789), concluido en `success`.  
**Artefacto privado de la reejecución:** [tatoeba-cc0-auxiliary-model-and-report-2026-12-03](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47084507789/artifacts/15707972492) (artifact ID `15707972492`, ZIP SHA-256 `bd16db90e8bff306b8ceb8dde5065a79142ef3e5007e9b960a1020d9572b52d0`, retención hasta 3 de marzo de 2027).

## Descarga y preparación verificadas

Se descargó el export oficial `sentences_CC0.csv` desde `downloads.tatoeba.org`: **41.873.338 bytes**, SHA-256 `57c16a549ae0d3edf9f9adb3a2a45adeb8eb1e9c664f7cfcfd68ea17989d1460`.

| Indicador | Resultado |
|---|---:|
| Filas aceptadas | 86.952 |
| Filas rechazadas | 475.361 |
| Textos duplicados | 0 |
| Idiomas con registros | 20/30 |
| Perfiles provisionales entrenados | 5/30 |
| Bytes del export | 41.873.338 |

La reejecución del 3 de diciembre obtuvo el mismo SHA-256 y los mismos conteos que la descarga inicial. No se detectó un cambio del snapshot procesado.

## Distribución por idioma

| Código | Registros | Código | Registros |
|---|---:|---|---:|
| en | 41.514 | fr | 14.202 |
| ru | 23.126 | bn | 7.151 |
| uk | 393 | sv | 208 |
| pl | 57 | hi | 57 |
| nl | 50 | de | 46 |
| es | 37 | da | 34 |
| he | 27 | it | 19 |
| pt | 17 | no | 5 |
| cs | 4 | ja | 2 |
| ar | 2 | zh | 1 |

Los perfiles entrenados provisionalmente son `bn`, `en`, `fr`, `ru` y `uk`. Quince idiomas tuvieron registros pero no alcanzaron el umbral del entrenador; diez códigos base estuvieron ausentes: `el`, `fa`, `id`, `ko`, `ro`, `ta`, `th`, `tr`, `ur`, `vi`.

## Evaluación holdout

El holdout determinista del 10 % dejó 8.717 documentos elegibles; el clasificador pudo puntuar 8.658 con los perfiles disponibles.

| Indicador | Resultado |
|---|---:|
| Documentos puntuados | 8.658 |
| Aciertos top-1 | 8.492 |
| Precisión top-1 global | 98,0827 % |
| Macro promedio top-1 | 98,5904 % |
| Idiomas comparados | 5 |

La evaluación es **provisional y limitada a cinco perfiles**. Hubo 162 textos del holdout ruso clasificados como ucranianos. El resultado mide separación superficial con frecuencias de n-gramas; no mide comprensión, calidad literaria, fidelidad de significado ni capacidad de interpretación.

## Rechazos y privacidad

De las 475.361 filas rechazadas, 475.350 quedaron fuera del catálogo de 30 idiomas, 7 coincidieron con patrones de posible email/teléfono y 4 eran demasiado cortas o vacías. No se conservaron audio, identificadores de hablantes ni metadatos demográficos.

El artefacto de Actions incluye solo el informe agregado y el perfil n-grama; no incluye export bruto, corpus preparado, texto fuente, IDs de sentencias ni hashes individuales. Los archivos de trabajo permanecen en `2/.private-training-corpus/`, excluido de Git.

## Uso permitido y límites

Tatoeba es una fuente auxiliar de frases CC0 para entrenamiento superficial. Los 86.952 registros **no** se incorporan a DATA-30, al corpus literario propio, a gold, a QA ni al producto. No equivalen a escritos humanos certificados para los 30 idiomas. Los cinco perfiles son prototipos propios de n-gramas y no un modelo externo.

## Siguiente frente: Common Voice v27.0

La descarga de Common Voice se sirve desde Mozilla Data Collective. El catálogo de datasets y las fichas públicas se pueden consultar sin autenticación, mientras que la solicitud de descarga requiere API key y que la cuenta haya aceptado términos y obtenido acceso cuando aplique ([API oficial](https://mozilladatacollective.com/api-reference/docs)). El intake en desarrollo se trata por separado en [PR #101](https://github.com/jmpixelapp-jpg/desarrollo/pull/101): usa `validated_sentences.tsv`, filtra `is_used=true` y `clips_count>=1`, exige una attestation CC0 por locale y no declara ningún paquete descargado.

**Estado:** Tatoeba CC0 descargado y revalidado en CI; 20/30 idiomas con frases, 5/30 perfiles provisionales. Cobertura insuficiente en 10 idiomas base. Ningún gate de DATA-30 cambia.
