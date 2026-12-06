# DATA-188 — estado ejecutable de corpus externos autorizados y plan paralelo (2026-12-06)

**Área:** DATA-30 (carpeta 2)  
**Autoridad:** `PROJECT_PERMISSIONS.md`, `DATA-159` y `data/external-training-sources/registry.json`.  
**Objetivo:** usar corpus externos reales para adquisición, preparación, entrenamiento y evaluación, sin confundirlos con los escritos originales propios ni con gold.

## 1. Política vigente

La autorización transversal del propietario permite usar materiales lingüísticos externos para desarrollo, adquisición, preparación, entrenamiento/ajuste, calibración, pruebas y evaluación cuando los derechos y términos de la obra/release concreta permitan la operación. Esta autorización no sustituye la comprobación de derechos por obra, edición, traducción, transcripción, base de datos o anotación.

Las allowlists específicas de RUNTIME-30 siguen limitando únicamente sus pipelines. No se trasladan automáticamente a DATA-30 ni se usan como prohibición general para el área 2.

## 2. Fuentes DATA-30 actualmente admitidas

| Fuente | Estado de registro | Uso permitido y límites |
|---|---|---|
| Mozilla Common Voice Scripted Speech v27.0 | `approved-text-only-bulk-directory-import` | Solo `validated_sentences.tsv`, campo `sentence`, licencia CC0-1.0 por locale; excluir audio, IDs de hablante y metadatos demográficos. Requiere manifiesto exacto por locale. |
| Wikimedia Wikisource | `approved-with-per-work-license-review` | Solo páginas/obras con revisión de derechos por obra y jurisdicción; fijar page ID, revision ID, licencia de transcripción y tag exacto. Por defecto PD/CC0; atribución/ShareAlike solo si el expediente y el uso cumplen sus obligaciones. |
| PleIAs Common Corpus | Texto completo bloqueado | El visor de dataset no permite el row-group requerido; la inspección actual es metadata/footer solamente. No afirmar adquisición de filas. |
| Tatoeba CC0-only export | `imported-and-trained-provisional-2026-12-03` en el registro DATA-30 | Uso auxiliar de entrenamiento de superficie lingüística; solo el archivo oficial `sentences_CC0.csv`, sin audio/usuarios/demografía. 86.952 registros aceptados en 20 idiomas; modelo auxiliar entrenado en 5 idiomas con volumen suficiente. No es corpus literario, no acredita 97 variantes ni se suma a los escritos originales propios. |

### Tatoeba CC0-only — estado confirmado por el registro canónico

El registro vigente confirma una importación provisional previa (2026-12-03) del export oficial CC0-only: 86.952 documentos aceptados, 20 idiomas presentes, 5 idiomas entrenados con volumen suficiente y 15 de bajo volumen; 10 idiomas base ausentes. La evaluación auxiliar registró top-1 98,08% y macro 98,59% en cinco idiomas, pero corresponde a identificación de idioma/superficie, no a generación neuronal ni comprensión. El modelo es auxiliar y privado, no añade documentos al inventario DATA-30 propio ni acredita variantes regionales. Solo se reutiliza el export CC0-only oficial y sus condiciones registradas; no sustituirlo por el export general CC-BY ni incorporar audio, usernames o datos demográficos.

## 3. Evidencia externa ya obtenida en RUNTIME-30 (contabilidad separada)

La ejecución [#47621199460](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47621199460) adquirió y validó las 30 obras exactas de la allowlist RUNTIME-30, muestreó 180.000 puntos de código y entrenó un perfil estadístico y un predictor neuronal propio. Entrenamiento neuronal: 134.970 ejemplos; holdout interno: 44.970; pérdida train 2,570987; NLL holdout 3,050505. El bundle de los tres motores se verificó en 30/30 idiomas. El checkpoint y los textos temporales se eliminaron al terminar.

Este resultado demuestra uso real de corpus externos en RUNTIME-30; **no** acredita adquisición Common Voice/Wikisource en DATA-30, cobertura de las 97 variantes ni aceptación lingüística.

## 4. Common Voice v27.0 — ruta operativa

La documentación oficial de Common Voice indica que las descargas se realizan desde Mozilla Data Collective y que los datasets de idioma son CC0; también indica que se requiere proporcionar un email para descargar. La licencia debe comprobarse en la ficha exacta del dataset/locale y no se hereda desde un catálogo general.

La implementación DATA-30 existente:
- selecciona exclusivamente `validated_sentences.tsv`;
- exige las columnas de control documentadas y filtra por `is_used=true`, `clips_count>=1` y texto no vacío;
- conserva únicamente el texto de la oración y metadatos mínimos de procedencia;
- excluye audio, `client_id`, edad, género, acentos y otros datos de hablantes;
- exige attestation exacta `CC0-1.0`, release `v27.0` y URL oficial Mozilla Data Collective por locale;
- rechaza duplicados y estructuras TSV inválidas;
- escribe preparación e informes en el espacio privado ignorado por Git.

La descarga requiere que un operador autorizado acceda a Mozilla Data Collective y aporte los archivos descargados y el manifiesto de licencias por locale. No se automatizará login, no se almacenarán credenciales y no se afirmará adquisición mientras no existan los archivos, sus hashes y el informe de importación.

## 5. Wikisource — ruta operativa

Usar el adaptador existente solo con un manifiesto revisado por obra que incluya título, autor, idioma/tag exacto, jurisdicción, evidencia de derechos, licencia de la obra, licencia de transcripción, page ID y revision ID fijados. La API debe devolver los mismos IDs/licencias antes de recuperar el texto. Un tag regional exige revisión específica; no se infiere de una etiqueta de idioma base. Cada registro externo permanece fuera del inventario de escritos originales propios.

## 6. Próximas tareas simultáneas

1. **Adquisición Common Voice:** preparar el manifiesto exacto de locales del catálogo 30/97, contrastar qué locales v27 existen, descargar únicamente paquetes CC0 seleccionados y calcular SHA-256 antes de importar.
2. **Adquisición Wikisource:** ampliar el manifiesto privado de obras PD/CC0 por idioma base; fijar revisión/licencia por página y no asignar variantes regionales sin evidencia.
3. **Preparación:** ejecutar UTF-8/Unicode, normalización reversible, segmentación, puntuación, párrafos, deduplicación y reconstrucción literal; separar métricas por fuente/tag/escritura.
4. **Entrenamiento:** conservar un pipeline separado por fuente/licencia; usar texto Common Voice solo para tareas de superficie lingüística que la licencia permita; usar obras literarias externas para objetivos de contexto y generación. No mezclar contadores de procedencia.
5. **Evaluación:** crear splits por fuente/documento, evitar que fragmentos del mismo documento crucen train/holdout, medir por idioma y tag, y mantener `ai-reference`/evaluación interna separado de gold humano.
6. **Integración:** conectar DATA-30 con los tres motores solo cuando cada artefacto tenga procedencia, licencia, hashes, versión y resultados reproducibles.

## 7. Fuentes oficiales consultadas

- Common Voice — datasets, licencia CC0 por dataset de idioma y descarga vía Mozilla Data Collective: https://common-voice.github.io/common-voice-docs/en/datasets/
- Mozilla Common Voice — release Scripted Speech v27.0, publicado el 18-09-2026: https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490
- Ejemplo de ficha oficial MDC con esquema de `validated_sentences.tsv` y licencia CC0: https://mozilladatacollective.com/datasets/cmu61f7ki00k0o107hb8spwbv

## 8. Límites de esta ficha

Esta ficha alinea el estado operativo y no es un recibo de adquisición. No se descargaron archivos Common Voice en esta entrega; no se cuenta ninguna oración, locale o variante nueva. Los corpus externos ya entrenados en RUNTIME-30 se mantienen en su contabilidad independiente. No se declara comprensión, calidad nativa ni gold por disponer de texto externo.
