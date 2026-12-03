# DATA-78.4 — descarga real Tatoeba CC0 y evaluación auxiliar

**Fecha:** 3 de diciembre de 2026. **Workflow:** [47043436964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47043436964), concluido en success.

## Intake ejecutado

La ejecución descargó el export oficial sentences_CC0.csv desde downloads.tatoeba.org: 41.873.338 bytes, SHA-256 57c16a549ae0d3edf9f9adb3a2a45adeb8eb1e9c664f7cfcfd68ea17989d1460. Se aceptaron 86.952 registros CC0-1.0 y se rechazaron 475.361; no hubo duplicados de texto. Se encontraron registros en 20 de los 30 idiomas base y cinco perfiles alcanzaron el umbral del entrenador: bn, en, fr, ru y uk.

| Indicador | Resultado |
|---|---:|
| Registros aceptados | 86.952 |
| Registros rechazados | 475.361 |
| Idiomas con registros | 20/30 |
| Perfiles entrenados | 5/30 |
| Holdout elegible | 8.717 |
| Documentos evaluados | 8.658 |
| Aciertos top-1 | 8.492 |
| Precisión top-1 | 98,0827 % |
| Promedio macro top-1 | 98,5904 % |

## Cobertura medida

| Idioma | Registros |
|---|---:|
| en | 41.514 | fr | 14.202 | ru | 23.126 |
| bn | 7.151 | uk | 393 | sv | 208 |
| pl | 57 | hi | 57 | nl | 50 |
| de | 46 | es | 37 | he | 27 |
| it | 19 | pt | 17 | da | 34 |
| no | 5 | cs | 4 | ja | 2 |
| ar | 2 | zh | 1 |

Quince idiomas tuvieron volumen insuficiente; diez códigos base no aparecieron en el intake aceptado. El modelo evaluado solo compara los cinco perfiles con volumen suficiente. Hubo confusión entre ruso y ucraniano (162 registros rusos clasificados como ucranianos), por lo que la precisión no debe generalizarse al resto del proyecto.

## Separación y uso correcto

El export CC0, los textos preparados y los modelos se guardan en 2/.private-training-corpus/, excluido de Git. No se incorporan a DATA-30, a los suplementos originales, a QA, al producto ni a gold. El informe no incluye texto fuente, IDs de sentencias ni hashes individuales. El entrenador es un perfil propio de frecuencias de n-gramas, no un modelo de comprensión.

## Siguiente frente

Ampliar el intake auxiliar con Common Voice Scripted Speech v27.0 descargado desde Mozilla Data Collective; extraer solo sentence de validated.tsv y descartar audio y datos de participantes. La documentación oficial señala que desde Common Voice 23.0 los datasets se descargan desde Mozilla Data Collective y que los datasets de idioma se publican bajo CC0 ([datasets](https://common-voice.github.io/common-voice-docs/en/datasets/), [derechos](https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/)). El lanzamiento v27.0 anunció 295 idiomas el 18 de septiembre de 2026 ([anuncio](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490)); la cobertura real de los 30 idiomas del proyecto debe medirse desde los archivos descargados.

**Estado:** intake CC0 externo real y evaluación de cinco perfiles confirmados. Cobertura externa: 20/30 con registros y 5/30 con perfil entrenado. No altera gates DATA-30## Distribución por idioma

| Código | Registros | Código | Registros | Código | Registros |
|---|---:|---|---:|---|---:|
| en | 41.514 | fr | 14.202 | ru | 23.126 |
| bn | 7.151 | uk | 393 | sv | 208 |
| pl | 57 | hi | 57 | nl | 50 |
| de | 46 | es | 37 | he | 27 |
| it | 19 | pt | 17 | da | 34 |
| no | 5 | cs | 4 | ja | 2 |
| ar | 2 | zh | 1 | — | — |

# DATA-78.4 — descarga real Tatoeba CC0 y evaluación auxiliar

**Fecha:** 3 de diciembre de 2026. **Workflow:** [47043436964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47043436964), concluido en success.

## Intake ejecutado

La ejecución descargó el export oficial sentences_CC0.csv desde downloads.tatoeba.org: 41.873.338 bytes, SHA-256 57c16a549ae0d3edf9f9adb3a2a45adeb8eb1e9c664f7cfcfd68ea17989d1460. Se aceptaron 86.952 registros CC0-1.0 y se rechazaron 475.361; no hubo duplicados de texto. Se encontraron registros en 20 de los 30 idiomas base y cinco perfiles alcanzaron el umbral del entrenador: bn, en, fr, ru y uk.

| Indicador | Resultado |
|---|---:|
| Registros aceptados | 86.952 |
| Registros rechazados | 475.361 |
| Idiomas con registros | 20/30 |
| Perfiles entrenados | 5/30 |
| Holdout elegible | 8.717 |
| Documentos evaluados | 8.658 |
| Aciertos top-1 | 8.492 |
| Precisión top-1 | 98,0827 % |
| Promedio macro top-1 | 98,5904 % |

## Cobertura medida

| Idioma | Registros |
|---|---:|
| en | 41.514 | fr | 14.202 | ru | 23.126 |
| bn | 7.151 | uk | 393 | sv | 208 |
| pl | 57 | hi | 57 | nl | 50 |
| de | 46 | es | 37 | he | 27 |
| it | 19 | pt | 17 | da | 34 |
| no | 5 | cs | 4 | ja | 2 |
| ar | 2 | zh | 1 |

Quince idiomas tuvieron volumen insuficiente; diez códigos base no aparecieron en el intake aceptado. El modelo evaluado solo compara los cinco perfiles con volumen suficiente. Hubo confusión entre ruso y ucraniano (162 registros rusos clasificados como ucranianos), por lo que la precisión no debe generalizarse al resto del proyecto.

## Separación y uso correcto

El export CC0, los textos preparados y los modelos se guardan en 2/.private-training-corpus/, excluido de Git. No se incorporan a DATA-30, a los suplementos originales, a QA, al producto ni a gold. El informe no incluye texto fuente, IDs de sentencias ni hashes individuales. El entrenador es un perfil propio de frecuencias de n-gramas, no un modelo de comprensión.

## Siguiente frente

Ampliar el intake auxiliar con Common Voice Scripted Speech v27.0 descargado desde Mozilla Data Collective; extraer solo sentence de validated.tsv y descartar audio y datos de participantes. La documentación oficial señala que desde Common Voice 23.0 los datasets se descargan desde Mozilla Data Collective y que los datasets de idioma se publican bajo CC0 ([datasets](https://common-voice.github.io/common-voice-docs/en/datasets/), [derechos](https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/)). El lanzamiento v27.0 anunció 295 idiomas el 18 de septiembre de 2026 ([anuncio](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490)); la cobertura real de los 30 idiomas del proyecto debe medirse desde los archivos descargados.

**Estado:** intake CC0 externo real y evaluación de cinco perfiles confirmados. Cobertura externa: 20/30 con registros y 5/30 con perfil entrenado. No altera gates DATA-30.