# Corte integrado de cobertura de corpus externos — 2026-12-02

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) del 2026-12-06. Este snapshot conserva los estados de su fecha; no habilita automáticamente fuentes ni modifica las restricciones específicas de entrenamiento RUNTIME-30. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> Matriz detallada por idioma y fuente: [`language-source-signals-2026-12-02.json`](../data/external-corpus/language-source-signals-2026-12-02.json). Pruebas: `tests/external-corpus-language-source-signals.test.mjs`.

## Resumen verificable

| Evidencia | Resultado | Qué significa |
|---|---:|---|
| Tatoeba, muestra temporal real, límite de 1 registro por idioma | **30 de 30 idiomas** | 30 frases recibidas y auditadas en el runner temporal; no es corpus completo ni entrenamiento |
| Common Voice Scripted Speech 27.0 | 27 de 30 locales base exactos | 410 entradas públicas examinadas; son fichas de metadatos, no descargas |
| Common Voice, variantes regionales | 4 (`sv-SE`, `zh-CN`, `zh-HK`, `zh-TW`) | Candidatos separados; no se suman a las coincidencias base exactas |
| Señal positiva combinada | **30 de 30 idiomas objetivo** | Tatoeba ya tiene una muestra por idioma; Common Voice añade metadatos para 27 locales base exactos |
| Common Voice descargado / importado | 0 / 0 | El catálogo se consultó sin descargar archivos |
| Entrenamiento de modelo ejecutado | 0 | Se preparan y verifican datos; todavía no se han entrenado parámetros |

**Importante:** 30/30 en Tatoeba significa exactamente una muestra aceptada por idioma en esta prueba. No significa 30 corpus completos, equilibrados, persistidos ni revisados por hablantes nativos. Los contadores de descarga, importación y entrenamiento siguen separados.

## Resultado real de Tatoeba — revalidación DATA-129

El workflow de GitHub Actions [#47001114883](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001114883) consultó los 30 idiomas con `--max-per-language=1` y las licencias admitidas CC0 1.0 y CC BY 2.0 FR. Obtuvo **30 registros temporales en 30 idiomas**, sin errores de adquisición.

Distribución de licencias:

- CC0 1.0: **20 muestras**.
- CC BY 2.0 FR: **10 muestras**. La adquisición conserva los campos de colaborador y atribución exigidos por esta licencia.

La muestra de persa (`fa`) se consultó con el código individual de Tatoeba `pes` (Persian/Western Farsi), no con `fas`, que es el código macro ISO del registro del proyecto. En esta ejecución `fa` aportó una muestra con licencia CC BY 2.0 FR. La correspondencia `fa → pes` es específica de Persian/Farsi occidental; no debe presentarse como cobertura automática de Dari u otras variedades persas. El catálogo oficial de Tatoeba lista `pes` como Persian ([estadística por idioma](https://tatoeba.org/en/stats/sentences_by_language)); su guía de incorporación exige códigos ISO de idiomas individuales ([requisitos de idioma](https://en.wiki.tatoeba.org/articles/show/new-language-request)).

El workflow anterior [#46880416161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46880416161) utilizó el código macro `fas` y obtuvo HTTP 400 para las dos consultas. DATA-129 corrigió el selector de código del importador para que use el campo `tatoebaCode` cuando está declarado y añadió una regresión que comprueba la función de producción, no una copia de la expresión.

La auditoría de la muestra actual devolvió `pass` y **0 problemas de integridad**. Esto comprueba estructura, licencia, procedencia, atribución e integridad de los 30 registros; no confirma revisión humana, calidad nativa, representatividad ni suficiencia estadística.

**Retención:** los 30 registros y manifiestos existieron solo en almacenamiento temporal del runner. El workflow registró `storedInRepository: false`, `uploadedAsArtifact: false` y `runnerTempOnly: true`. No se subió texto de Tatoeba a Git y el runner eliminó su almacenamiento temporal al finalizar.

## Resultado real de Common Voice Scripted Speech 27.0

La consulta pública sin filtro de texto reportó y leyó **410 entradas**. Después de filtrar por tarea ASR, licencia CC0-1.0, release Scripted Speech 27.0 y organización oficial, encontró **27 locales base exactos**:

`ar, bn, cs, da, de, el, en, es, fa, fr, he, hi, id, it, ja, ko, nl, pl, pt, ro, ru, ta, th, tr, uk, ur, vi`.

También encontró cuatro variantes regionales que se conservan por separado: `sv-SE`, `zh-CN`, `zh-HK` y `zh-TW`. No se cuentan como coincidencias base de `sv` o `zh`. Los tres códigos sin coincidencia exacta base en la consulta son `no`, `sv` y `zh`; `sv` y `zh` tienen los candidatos regionales señalados.

**Descargas e importación:** `downloadedPackageCount: 0`. La consulta del catálogo no descargó paquetes Common Voice. La descarga requiere acceso autenticado y aceptación de términos en el portal. El importador local solo admite `train.tsv` o `train.tsv.gz`, requiere confirmar release/licencia/locale y descarta IDs de hablantes, rutas, audio y datos demográficos.

## Cobertura combinada de los 30 objetivos

Tatoeba aportó una muestra de licencia admitida en **30/30 idiomas** en esta revalidación. Common Voice añade 27 coincidencias exactas de locale base y cuatro candidatos regionales mantenidos separados. Esto es evidencia de disponibilidad de al menos un registro Tatoeba por idioma en este corte, no un corpus suficiente ni persistido. No eleva los contadores de descargas, importación o entrenamiento, y no valida las variantes regionales.

## Siguiente trabajo prioritario

1. Ejecutar la prueba end-to-end acotada en CI (`[live-tatoeba-e2e]`): hasta 100 registros por idioma en almacenamiento temporal, auditoría, manifiesto privado y lectura streaming verificada; no publicar corpus ni entrenar el modelo.
2. Descargar Common Voice únicamente desde una cuenta autorizada y en almacenamiento privado; verificar cada TSV, hash, release, tarea, locale y licencia antes de importar.
3. Decidir explícitamente si se admiten las variantes `sv-SE`, `zh-CN`, `zh-HK` y `zh-TW`, conservando su etiqueta regional.
4. Implementar y probar el circuito de entrenamiento propio una vez que exista una cantidad suficiente de datos auditados. La adquisición y el lector actuales no entrenan parámetros.
5. Mantener HPLT v2 y MaCoCu-Genre bloqueados hasta revisar derechos del texto subyacente por documento; una licencia CC0 del empaquetado no autoriza automáticamente cada texto web.

## Reglas de conteo

- Catálogo/listado no equivale a descarga.
- Una muestra temporal de una frase no equivale a corpus suficiente ni persistido.
- Corpus descargado no equivale a importación auditada.
- Manifiesto verificado/lector en streaming no equivale a entrenamiento ejecutado.
- Corpus externo CC0 o CC BY no equivale a datos originales propios ni a validación lingüística humana.
- No publicar en Git corpus, audio, TSV, JSONL de entrenamiento, manifiestos privados, claves API ni pesos resultantes.


## Validación end-to-end de adquisición y lector — DATA-130

El workflow [#47001787296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001787296), sobre el commit que activó `[live-tatoeba-e2e]`, ejecutó adquisición, auditoría, creación del manifiesto privado y lectura streaming con un máximo de 100 registros por idioma.

| Etapa | Resultado |
|---|---:|
| Adquisición Tatoeba | 3.000 registros, 30/30 idiomas, cero errores |
| Auditoría de corpus | PASS, 3.000 registros, 0 incidencias |
| Manifiesto externo | `ready`, 30 archivos, 3.000 registros, 30/30 |
| Lector streaming | `consumed`, 3.000 registros, 30 archivos |
| Bytes verificados en lectura | 3.272.900 |
| CC0 1.0 / CC BY 2.0 FR | 956 / 2.044 |
| Recuento por idioma | 100 registros por cada idioma |
| SHA-256 manifiesto / lector | `c4ddb3c766dc4b77bb5b2656ddddcfa2afab7d86774263adc92ac074e1e55a9e` en ambos |

La ejecución terminó con workflow Area 1 **success** y cross-area contract integration **success**. El código verificó igualdad entre el total adquirido, auditado, manifestado y leído; rechazó continuar si el lector no consumía los 3.000 registros o si el hash del manifiesto no coincidía.

**Retención y límites:** todo el lote, sus JSONL y el manifiesto se mantuvieron únicamente en almacenamiento temporal privado del runner. `storedInRepository: false`, `uploadedAsArtifact: false`, `runnerTemporaryStorageOnly: true`. No se conserva una copia descargable ni se afirma que este ensayo sea todavía el corpus persistente final. El modelo no fue entrenado (`trainingExecuted: false`). La revisión humana/nativa y la evaluación de representatividad siguen pendientes; 100 registros por idioma es una prueba de volumen y trazabilidad, no un conjunto gold ni una garantía de suficiencia lingüística.



## Adquisición de gran volumen auditada — DATA-137

El workflow [#47020370054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020370054) completó el orquestador privado con un máximo de 2.000 registros por idioma y 500 por página:

| Medida | Resultado |
|---|---:|
| Idiomas con datos | 30/30 |
| Registros adquiridos | **58.574** |
| Registros auditados | **58.574** |
| Manifiesto | `ready`, 30 archivos, 58.574 registros |
| Lector streaming | `consumed`, 58.574 registros, 30 archivos |
| Bytes comprobados | 65.007.922 |
| CC0 1.0 | 8.957 |
| CC BY 2.0 FR | 49.617 |
| Incidencias de adquisición/auditoría | 0 / 0 |
| Registros filtrados por patrón de dato de contacto | 4 (2 ruso, 2 vietnamita) |
| SHA-256 manifiesto / lector | `954352edc73811c0b98aa7e93059e0a00dd5e2e9fe8565e9cb5a6b1d877e9d12` |

La distribución fue de 2.000 registros en 29 idiomas y 574 en tamil. El objetivo de 2.000 no pudo completarse en tamil porque la fuente solo devolvió 574 registros aceptables para la combinación consultada. El persa (`fa`) aportó 2.000 registros mediante el código individual Tatoeba `pes`; no se mezcló con Dari u otras variedades.

**Retención:** adquisición, JSONL y manifiesto estuvieron solo en `RUNNER_TEMP`; `storedInRepository: false`, `uploadedAsArtifact: false`. El modelo no fue entrenado. La revalidación confirma la cadena de preparación con volumen real, no una copia persistente en el equipo del propietario. Para crear esa copia privada debe ejecutarse localmente el comando documentado en DATA-131.

