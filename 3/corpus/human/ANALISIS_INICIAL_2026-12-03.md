# Informe inicial de análisis del corpus humano público

> **HISTÓRICO / CUARENTENA — NO REUTILIZAR:** este informe fue generado al analizar textos de terceros que ahora están en cuarentena por `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`. Las cifras, fragmentos, señales y hashes aquí descritos no son métricas vigentes, datos de prueba, evaluación, gold, entrenamiento ni recursos del producto. No volver a ejecutar el análisis ni reutilizar sus resultados. El manifiesto actual marca los 29 archivos como `quarantined-historical-not-for-use`.


**Área:** 3 / COMPRENSIÓN-30  
**Fecha de ejecución:** 2026-12-03 (hora local; el registro CI usa 2026-12-04 UTC)  
**Motor:** `understandMultilingualDocument`  
**Modo:** documentos completos, sin truncamiento  
**Workflow:** [Área 3 CI 47260216316](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216316)  
**Commit evaluado:** `9fe402104a420462cc80a367b02a91796e82ebb0`  
**Estado de ejecución:** 27/27 documentos procesados; 0 errores de análisis.

## Resumen agregado

| Medida | Resultado |
|---|---:|
| Idiomas objetivo | 30 |
| Idiomas con muestra incorporada | 27 |
| Documentos completos procesados | 27 |
| Unidades UTF-16 procesadas | 2.704.266 |
| Unidades de oración detectadas | 64.298 |
| Hipótesis de límite de cláusula | 95.623 |
| Candidatos de conectores | 49.471 |
| Candidatos de negación | 10.886 |
| Candidatos de modalidad | 2.093 |
| Candidatos de formas verbales | 26.606 |
| Candidatos de referencia pronominal | 82.457 |
| Señales narrativas | 48.327 |
| Candidatos de acontecimientos narrativos | 2.735 |
| Candidatos de relaciones temporales | 98 |
| Fragmentos causales candidatos | 2.346 |
| Hallazgos de integridad Unicode | 320 |

Los resultados son conteos de señales/candidatos del motor sobre una obra por idioma. **No son puntuaciones de calidad, precisión, recall, exactitud ni comprensión semántica.** Los tamaños, géneros, épocas y convenciones editoriales difieren entre obras; no comparar los conteos brutos como si fueran un ranking lingüístico.

## Desglose por idioma

| Idioma | Locale de la muestra | UTF-16 | Oraciones | Pronombres candidatos | Señales narrativas | Eventos candidatos | Temporales | Causales | Unicode |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| en | en-IN | 46.436 | 969 | 1.036 | 1.094 | 11 | 0 | 4 | 0 |
| zh | zh-Hans | 32.544 | 2.200 | 47 | 940 | 46 | 0 | 32 | 0 |
| es | es-ES | 106.509 | 1.642 | 4.356 | 2.918 | 110 | 7 | 96 | 0 |
| fr | fr-FR | 115.399 | 1.886 | 4.770 | 1.900 | 76 | 4 | 41 | 0 |
| de | de-AT | 27.134 | 744 | 697 | 208 | 4 | 0 | 32 | 0 |
| ru | ru | 41.785 | 597 | 830 | 521 | 27 | 2 | 0 | 0 |
| pt | pt-PT | 122.673 | 2.472 | 4.409 | 1.971 | 45 | 4 | 20 | 0 |
| it | it | 88.311 | 309 | 3.466 | 590 | 73 | 12 | 11 | 0 |
| ar | ar | 44.923 | 1.549 | 312 | 1.239 | 118 | 9 | 9 | 0 |
| ko | ko | 29.267 | 41 | 258 | 228 | 0 | 0 | 0 | 0 |
| nl | nl | 222.362 | 5.772 | 7.547 | 6.185 | 245 | 7 | 25 | 0 |
| hi | hi | 19.174 | 107 | 357 | 217 | 31 | 7 | 1 | 0 |
| bn | bn | 69.910 | 3.129 | 1.207 | 2.572 | 35 | 1 | 31 | 84 |
| ur | ur | 9.503 | 358 | 341 | 223 | 13 | 0 | 0 | 0 |
| tr | tr | 73.612 | 1.592 | 603 | 1.346 | 81 | 2 | 6 | 0 |
| pl | pl | 25.286 | 644 | 331 | 215 | 2 | 0 | 6 | 0 |
| sv | sv | 420.542 | 9.742 | 20.037 | 7.424 | 310 | 17 | 903 | 0 |
| fa | fa | 26.217 | 897 | 895 | 285 | 63 | 1 | 36 | 236 |
| vi | vi | 17.109 | 387 | 171 | 167 | 22 | 1 | 3 | 0 |
| el | el | 152.033 | 895 | 478 | 906 | 0 | 0 | 28 | 0 |
| he | he | 17.723 | 183 | 207 | 227 | 2 | 0 | 49 | 0 |
| uk | uk | 38.754 | 1.647 | 466 | 355 | 0 | 0 | 0 | 0 |
| cs | cs | 114.107 | 4.079 | 2.691 | 1.640 | 10 | 0 | 44 | 0 |
| th | th | 27.043 | 496 | 195 | 283 | 104 | 9 | 29 | 0 |
| no | no | 644.099 | 16.769 | 24.387 | 12.275 | 1.254 | 11 | 86 | 0 |
| ta | ta | 82.503 | 2.722 | 164 | 402 | 3 | 0 | 1 | 0 |
| ja | ja | 89.308 | 2.470 | 2.199 | 1.996 | 50 | 4 | 853 | 0 |

## Hallazgos Unicode: 320 avisos que no deben “limpiarse” automáticamente

Todos los 320 hallazgos son `invisible-format-character`:

- Bengalí (`bn`): 84 controles de unión: 66 U+200C ZERO WIDTH NON-JOINER y 18 U+200D ZERO WIDTH JOINER.
- Persa (`fa`): 236 U+200C ZERO WIDTH NON-JOINER.
- En los 27 textos: 0 sustitutos UTF-16 sin pareja, 0 controles prohibidos, 0 controles bidireccionales y 0 caracteres de reemplazo U+FFFD.

U+200C y U+200D son controles Unicode de unión. El estándar Unicode documenta que son necesarios en algunas ortografías y que retirarlos puede cambiar la forma o el significado del texto; por ello, estos 320 casos se clasifican como **revisión contextual**, no como corrupción confirmada. No eliminar, normalizar ni sustituir estos caracteres. Consultar [Unicode UTS #39](https://www.unicode.org/reports/tr39/tr39-33.html) y [Unicode, capítulo 9](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-9/).

## Advertencias de edición y selección conservadas de la fuente

El manifiesto conserva `sourceNote` y `selectionNote` por obra. Algunos casos que afectan la interpretación de métricas o la revisión manual:

- **zh-Hans:** el archivo incluye los 81 capítulos con comentario Wang Bi y también aparato editorial, posfacios y glosas fonológicas; una parte importante del texto no es prosa narrativa principal.
- **ko:** se incluye solo la primera parte de `한중록`; conserva ortografía antigua y jamo arcaicos. La fuente justifica su dominio público mediante la excepción de obra manuscrita/autor fallecido antes de 1855; revisar la edición exacta antes de redistribución.
- **vi:** solo se incluye el tramo inicial, aproximadamente 500 de las 3.254 líneas poéticas.
- **it:** el `Decameron` es una selección parcial; el prólogo y algunos pasajes aparecen en párrafos largos porque así se conserva la estructura de la transcripción fuente.
- **fr:** el archivo agrupa tres relatos del volumen de Gutenberg, no únicamente el relato titular.
- **tr:** la fuente es una transliteración en alfabeto latino de originales otomanos en escritura árabe; no es una edición en alfabeto otomano.
- **no:** se conservan 181 espacios no separables de la transcripción fuente; pueden afectar tokenización.
- **bn:** el ledger de calidad registra números de canción duplicados en algunas líneas bajo su encabezado; es una advertencia de formato editorial menor, no una corrección automática.
- **ar:** el ledger documenta que dos bloques duplicados fueron eliminados en la fuente en 2026-07-25; una lectura sospechosa se conserva pendiente de cotejo con edición impresa.
- **hi** y **ur:** la fuente declara dos emendaciones de lectura respecto de errores heredados de la transcripción; están descritas en sus `sourceNote`.
- **el:** se conservó la acentuación politónica y se seleccionaron seis relatos, no toda la obra del autor.
- **ja:** la política de conversión del corpus elimina ruby/furigana; no se debe interpretar la ausencia de esas lecturas auxiliares como error del motor.
- **ta:** se retiró residuo de marcado HTML; la línea de notación se mantuvo.
- **uk:** se conserva la ortografía yaryzhka de la primera edición de 1840.

Estas advertencias no invalidan automáticamente las muestras. Sí impiden tratar las 27 obras como textos homogéneos o como referencia gold sin revisión de hablantes. La fuente canónica de estas advertencias es el [ledger de calidad upstream](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/QUALITY.md), además de los campos por obra en `manifest.json`.

## Qué no ha demostrado este análisis

- No hay anotaciones gold: `annotatedPropositions=0`, `annotatedEntities=0`, `annotatedEventParticipants=0`, `annotatedOperatorPairs=0`.
- No se asignaron enlaces de entidades a acontecimientos ni hablantes: esos conteos siguen en 0 porque los textos no traen esas anotaciones humanas.
- Los candidatos de pronombre, causalidad, temporalidad, eventos y diálogo no se consideran relaciones confirmadas.
- No se calculó precisión, recall, F1, acuerdo interanotador ni exactitud de resolución.
- No se cubren todavía `id`, `ro` ni `da`; tampoco las 97 variantes regionales del proyecto.
- Una sola obra por idioma no permite medir generalización entre autores, épocas, géneros o dialectos.

## Validación técnica

- Área 3 CI: [47260216316](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216316), type-check/build y **2.580/2.580 pruebas aprobadas, 0 fallos**.
- Integración Área 2→3: [47260216358](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216358), type-check/build, 1.262 pruebas de Área 2, 2.580 pruebas de Área 3 y 16 pruebas de integración; todo aprobado.
- El informe se basa en el diagnóstico completo emitido por la prueba `public-domain-human-corpus-full-analysis.test.mjs`. El comando local para generar el JSON detallado está documentado en `README.md`.

## Conclusión

Se ha demostrado que el motor puede procesar los 27 textos completos incorporados y producir candidatos trazables en sus 27 perfiles. **No se ha demostrado todavía que esos candidatos sean correctos ni que el sistema comprenda el contenido.** La siguiente fase es revisión lingüística de fuentes y anotación humana independiente, seguida de métricas por idioma frente a gold.
