# Informe verificable de corpus externo — 2026-12-03

Este informe separa cuatro estados que no deben sumarse entre sí: disponibilidad temporal, adquisición auditada, entrenamiento estadístico temporal y recursos lingüísticos propios/persistentes.

## 1. Tatoeba: muestra temporal y lote amplio

### Muestra inicial
- Workflow: `47001114883`.
- 30/30 idiomas con una muestra cada uno: 30 registros.
- Licencias declaradas en el resultado: 20 registros CC0 1.0 y 10 CC BY 2.0 FR.
- Auditoría: `pass`, cero incidencias; cero errores de adquisición.
- Retención: runner temporal, sin persistencia en el repositorio.

### Lote amplio verificado
- Workflow: `47020370054`.
- Objetivo: hasta 2.000 registros por idioma, páginas de hasta 500.
- Resultado: **58.574 registros**, con datos en 30/30 idiomas y cero errores de adquisición.
- 29 idiomas alcanzaron 2.000 registros; tamil aportó 574. No se debe llamar a este lote «60.000 registros».
- Se omitieron cuatro registros que activaron la regla de posible información de contacto.
- Auditoría del corpus: `pass`, cero incidencias.
- Manifiesto: 30 archivos, 58.574 registros, estado `ready`.
- Lector streaming: consumió 58.574 registros; SHA-256 del manifiesto y del lector coincidieron: `954352edc73811c0b98aa7e93059e0a00dd5e2e9fe8565e9cb5a6b1d877e9d12`.
- Licencias observadas: 49.617 registros CC BY 2.0 FR y 8.957 CC0 1.0.
- Retención: runner temporal. No se almacenaron datos en Git, no se subió un artefacto y no se consiguió persistencia local.
- **Entrenamiento ejecutado: no.** Este lote demuestra adquisición/auditoría/lectura, no que exista un perfil entrenado de los 30 idiomas.

## 2. Entrenamiento estadístico focalizado

- Workflow: `47051331615`.
- Idiomas solicitados: tamil (`ta`) y urdu (`ur`).
- Registros auditados, leídos y usados en el perfil: 3.414 en total (574 tamil y 2.840 urdu).
- Resultado: `prepared-and-trained-requested-languages`.
- Auditoría: `pass-with-coverage-gaps`, cero incidencias; el manifiesto declara brechas de cobertura.
- Perfil: SHA-256 `f56c90dd45877a708ae7458f8682f900f628f376f2c63a83b40016108f325c0d`.
- El entrenador declara `neuralModelTrained: false`: es un perfil estadístico de n-gramas Unicode, no un modelo neuronal.
- Retención: runner temporal; no se subió artefacto ni se conservó persistencia local.

Este resultado acredita el entrenamiento focalizado de dos idiomas dentro de las condiciones registradas. **No acredita entrenamiento 30/30.**

## 3. Mozilla Common Voice: descubrimiento de catálogo

- Workflow: `47051714428`.
- El catálogo reportó 410 elementos y se leyeron 410 elementos de API.
- Se identificaron 27 paquetes con etiqueta base exacta y 4 candidatos regionales.
- No se descargaron archivos de audio ni paquetes.
- La búsqueda de catálogo quedó sin correspondencia base para noruego (`no`), sueco (`sv`) y chino (`zh`).
- La disponibilidad de catálogo no equivale a datos incorporados ni a corpus lingüístico general: el filtro de búsqueda era ASR, licencia CC0-1.0, release Scripted Speech 27.0 y organización Mozilla Common Voice.

## 4. Ejecución ampliada de 4.000 registros — completada

- Workflow: [47147924209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47147924209), concluido con éxito.
- Resultado: `prepared-and-trained`, 30/30 idiomas con registros y perfil estadístico entrenado.
- Registros adquiridos, auditados, leídos y usados en entrenamiento: **115.414**.
- Distribución: 28 idiomas con 4.000 cada uno; urdu 2.840; tamil 574. Mínimo 574, mediana 4.000 y media 3.847,13.
- Auditoría: `pass`, cero incidencias; cero errores de adquisición.
- Manifiesto: 30 archivos; 115.414 registros; estado `ready`.
- Lector streaming: 115.414 registros, 128.278.779 bytes verificados; SHA-256 del manifiesto y del lector coincidentes: `848d5b25f7e8a112a2e887646fa03a94f12a6c73d25f728899f0d78ec8afbe9f`.
- Auditoría de calidad: `analyzed`, evaluó los 115.414 registros contra el mismo hash del manifiesto. El informe declara `rawTextStored: false` y `rawTextPrinted: false`.
- Perfil entrenado: `hashed-unicode-character-ngram-frequency-profile`; 30 idiomas; 115.414 registros.
- SHA-256 del perfil: `37355f981d22afbbee517f7f97bd95ef5bf03398d4d0854f1e4567cc8cdb9c17`; se recalculó independientemente y coincidió exactamente.
- `rawSentencesStored: false`, `ngramStringsStored: false`, `neuralModelTrained: false`.
- Privacidad/retención: la adquisición y el archivo del perfil existieron solo en `RUNNER_TEMP`. No se guardaron los datos ni el perfil en Git, no se subió artefacto y no se conservó persistencia local. El repositorio conserva solo métricas, procedencia y hashes.

Este es un avance real de entrenamiento estadístico 30/30. **No es un modelo neuronal**, ni un modelo semántico o de traducción. Tampoco convierte automáticamente los 30 idiomas en lingüísticamente validados: los tamaños son desiguales (especialmente ta/ur), la fuente es Tatoeba y sigue pendiente evaluación gold por género, variante y familia lingüística.

El informe de ejecución está referenciado también en `1/data/external-corpus/language-source-signals-2026-12-03.json` como `evidence.tatoeba.expandedScaleEndToEnd`.

## 5. Validación de código e integración

En el snapshot de código `5465c7f35edca362ddadbb8e075eba2a51113b81`:
- Área 1: [workflow 47151027372](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47151027372) aprobado; type-check, build, suite completa y auditorías aprobadas. La suite registró 1.956 pruebas, 0 fallos.
- Integración cruzada de Áreas 1–3: [workflow 47151027603](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47151027603) aprobado; builds independientes y suites de Área 1, Área 2, Área 3 e integración con 5.423 pruebas, 0 fallos.
- La ejecución de adquisición/entrenamiento [47147924209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47147924209) terminó con éxito y pasó sus verificaciones de cobertura, manifiesto, lector, auditoría de calidad, hash reproducido y privacidad.

Los commits posteriores de esta tanda solo ajustaron documentación de la matriz principal; no cambiaron el código ni los datos que se validaron en ese snapshot.

## 6. Contadores y reglas de interpretación

| Indicador | Estado acreditado |
|---|---|
| Muestra Tatoeba temporal | 30/30 idiomas, 30 registros |
| Lote Tatoeba temporal auditado/lector verificado | 30/30 idiomas, 58.574 registros |
| Perfil n-gramas entrenado en lote ampliado | 30/30 idiomas, 115.414 registros; temporal y no neuronal |
| Persistencia del perfil entrenado | 0: perfil y datos solo existieron en runner temporal |
| Perfil n-gramas entrenado focalizado anterior | 2/30 idiomas (ta, ur), 3.414 registros |
| Common Voice: catálogo base exacto | 27 candidatos; archivos no descargados |
| Common Voice: candidatos regionales | 4; no equivalen a paquete validado |
| G-DATA-30: paquetes propios completos aceptados | 0/30 en el corte de la matriz |
| G-EXTRACT-30: corpus gold y extracción integral adjudicada | 0/30 en el corte de la matriz |
| Aceptación lingüística integral | 0/30 en el corte de la matriz |

Los indicadores de las distintas filas no se suman. La retención temporal no constituye una biblioteca persistente del proyecto. Los perfiles estadísticos no sustituyen léxico, morfología, sintaxis, segmentación revisada, traducción o evaluación de comprensión. Para datos CC BY se debe conservar la atribución y demás condiciones aplicables en todo uso posterior; cada recurso nuevo debe pasar la auditoría de licencia, privacidad e integridad antes de incorporarse a cualquier paquete del proyecto.

## Evidencias fuente

- `1/data/external-corpus/language-source-signals-2026-12-03.json`: métricas resumidas y referencias de las ejecuciones anteriores.
- `.github/workflows/area-1-runtime-and-corpus.yml`: pasos automatizados y condiciones de aceptación de las ejecuciones privadas.
- `1/LIVE_CORPUS_4000_EXECUTION_PROTOCOL.md`: protocolo de ejecución ampliada.
