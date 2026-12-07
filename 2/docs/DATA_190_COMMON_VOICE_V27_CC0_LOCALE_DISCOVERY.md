# DATA-190 — ampliación de locales oficiales Common Voice v27.0 CC0

**Fecha de verificación:** 2026-12-07  
**Estado:** metadatos oficiales verificados; paquetes no descargados por este cambio.  
**Finalidad:** acelerar la adquisición de texto externo autorizado y la alimentación del entrenamiento neuronal de DATA-189.

## Locales verificados

Se comprobaron páginas de detalle de Mozilla Data Collective para catorce locales de Common Voice Scripted Speech v27.0. Todas declaran CC0-1.0 y tienen un identificador y URL de dataset exactos:

| Tag exacto | Idioma base | Dataset ID | Tamaño del paquete |
|---|---|---|---:|
| ar | ar | cmu5wom3z00ceo107guxtg4xa | 3.30 GB |
| cs | cs | cmu5wz04e00eenq07xy4d6rhz | 5.57 GB |
| fa | fa | cmu5xazgy00finq074vaqo1b3 | 10.46 GB |\n| he | he | cmu5pryjm010xmi07rcfd1gs1 | 143.78 MB |
| it | it | cmu5xagm300dyo1075qdhf20m | 9.82 GB |
| ja | ja | cmu5xbhnf00fmnq07z9p3aa70 | 14.36 GB |\n| nb-NO | no | cmu5p575y00zkmi07xsde3jep | 52.40 MB |
| nl | nl | cmu62gjbl00nso107n7ct8dyl | 3.17 GB |\n| nn-NO | no | cmu5ox9rt00ylmh073m7dl7ij | 38.95 MB |
| pt | pt | cmu5wui2w00e8nq07idithpm6 | 4.85 GB |
| ru | ru | cmu5x45pn00dao107j4o9w2yv | 6.61 GB |
| ta | ta | cmu5x7cbc00dqo1071wdidlpf | 8.58 GB |
| th | th | cmu5x5tj000f2nq0755h8qcy5 | 8.38 GB |
| ur | ur | cmu5x1w3400cyo107st8cgsoq | 5.79 GB |

Fuentes oficiales por locale:
- https://mozilladatacollective.com/datasets/cmu5wom3z00ceo107guxtg4xa
- https://mozilladatacollective.com/datasets/cmu5wz04e00eenq07xy4d6rhz
- https://mozilladatacollective.com/datasets/cmu5xazgy00finq074vaqo1b3\n- https://mozilladatacollective.com/datasets/cmu5pryjm010xmi07rcfd1gs1
- https://mozilladatacollective.com/datasets/cmu5xagm300dyo1075qdhf20m
- https://mozilladatacollective.com/datasets/cmu5xbhnf00fmnq07z9p3aa70\n- https://mozilladatacollective.com/datasets/cmu5p575y00zkmi07xsde3jep
- https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl\n- https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij
- https://mozilladatacollective.com/datasets/cmu5wui2w00e8nq07idithpm6
- https://mozilladatacollective.com/datasets/cmu5x45pn00dao107j4o9w2yv
- https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf
- https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5
- https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq

## Artefactos versionados

- `data/external-training-sources/registry.json`: amplía `verifiedPublishedLocales`; la evidencia de catálogo no equivale a importación.
- `data/external-training-sources/common-voice-v27-cc0-manifest.json`: manifiesto de licencia exacta por locale para el importador.
- `scripts/prepare-external-training-corpus.mjs`: lee solo `sentence` de `validated_sentences.tsv` con `is_used=true` y `clips_count>=1`.
- `scripts/train-neural-external-corpus.mjs`: entrena modelos por tag exacto desde JSONL preparado y privado.

## Límites y privacidad

Los paquetes oficiales contienen audio y campos auxiliares; el pipeline del proyecto solo utiliza el campo textual de frases validadas. No procesa ni conserva audio, client IDs, edad, género, acentos ni identidades. Está prohibido intentar identificar hablantes y redistribuir/re-alojar los paquetes. Los datos se conservan en staging privado y nunca se suben al repositorio.

No se infieren variantes a partir del idioma base. Aunque una ficha describa variaciones o acentos, un tag regional solo puede utilizarse si figura exactamente en el catálogo 30/97 y tiene evidencia y revisión propias.

## Estado real

- 14 locales con páginas oficiales CC0 y manifiesto registrado.
- 0 paquetes descargados por este cambio.
- 0 nuevas frases importadas por este cambio.
- 0 modelos entrenados con estos nuevos paquetes por este cambio.
- DATA-30 propio, inventario humano y gold no se incrementan.
- La siguiente ejecución local de adquisición/importación y la ejecución neuronal deben generar informes privados medibles antes de declarar aprendizaje de esos locales.


## Orden de adquisición para empezar rápido

Los tres paquetes de menor tamaño entre los locales exactos verificados permiten una primera ejecución controlada:

| Tag | Paquete |
|---|---:|
| he | 143.78 MB |
| nb-NO | 52.40 MB |
| nn-NO | 38.95 MB |
| **Total** | **235.13 MB** |

Desde `2/`, descargar primero estos tres paquetes mediante `npm run download:common-voice-27 -- --tags he,nb-NO,nn-NO --run-id cv27-pilot-01 --max-total-bytes 1000000000`. El downloader requiere `MDC_API_KEY` definido localmente y que el titular haya aceptado los términos en Mozilla Data Collective. Después extraer únicamente `validated_sentences.tsv` de cada paquete dentro de `.private-downloads/cv27/<tag>/`, conservando las carpetas `he`, `nb-NO` y `nn-NO`; no extraer ni conservar audio, clips ni archivos auxiliares. Luego ejecutar la preparación/entrenamiento. El importador solo lee `validated_sentences.tsv`; no usa audio ni metadatos de hablantes. El resultado inicial será una prueba real de tres tags, no cobertura de 30 idiomas/97 variantes. Después se amplía por lotes a los otros once locales del manifiesto.


## Cobertura de descubrimiento frente al objetivo 30/97

- 14 tags exactos con ficha CC0 v27.0 verificada.
- Esos 14 tags representan 13 idiomas base distintos (nb-NO y nn-NO comparten base `no`).
- Comparado con el catálogo del proyecto: 13/30 idiomas base y 14/97 tags regionales con ficha exacta. Esto es solo cobertura de descubrimiento/licencia, no adquisición ni corpus preparado.
- Paquetes descargados en esta tanda: 0/14. Registros importados nuevos: 0. Modelos entrenados con esta ampliación: 0.
- La siguiente adquisición empieza por he, nb-NO y nn-NO (235.13 MB publicados), después amplía en lotes respetando la cuota de MDC.
