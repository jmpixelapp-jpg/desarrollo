# DATA-171 — adaptación multiescritura y dos fuentes humanas adicionales de prueba

**Corte:** 4 de diciembre de 2026  
**Área:** 2 — corpus, adquisición, calidad y trazabilidad  
**Rama:** `data163-multiscript-bn-pl-20261204`  
**Estado:** cambios y adquisiciones privadas verificadas en CI; PR #343 abierta, sin integrar en `main`. DATA-171 prueba seis idiomas base (6/30) y seis tags (6/97); no acredita todavía cobertura integral ni aceptación lingüística gold.

## Corrección del bloqueo multilingüe

El adaptador anterior exigía `Script=Latin` para cualquier texto. Esto impedía procesar muestras originales de idiomas que usan otras escrituras. La nueva comprobación declara una escritura esperada por cada idioma base:

| Escritura | Idiomas base |
|---|---|
| Latina | en, es, fr, de, pt, it, nl, tr, pl, sv, id, vi, ro, cs, da, no |
| Han | zh |
| Han, hiragana o katakana | ja |
| Cirílica | ru, uk |
| Árabe | ar, ur, fa |
| Hangul | ko |
| Devanagari | hi |
| Bengalí | bn |
| Griega | el |
| Hebrea | he |
| Tailandesa | th |
| Tamil | ta |

Esta condición confirma presencia de caracteres de la escritura declarada; no identifica automáticamente idioma, no revisa dialecto y no prueba calidad nativa. El observador y la revisión competente siguen siendo necesarios.

La comprobación de procedencia coteja ahora `source_note` y `year_note` del manifiesto, para no perder evidencia bibliográfica situada en cualquiera de esos dos campos.

## Registros nuevos de prueba privada

Ambos se fijan al commit upstream `9b46e42725b2a7409d057eed93498682a3801099`. La licencia de contenido de la colección dedica a CC0 1.0 su propia selección, metadatos, notas y rendición Markdown; la obra y la edición se evalúan por separado.

### Bengalí — `bn-kapalkundala-1870-pd-cc0`

- Obra: `কপালকুণ্ডলা`, de Bankim Chandra Chattopadhyay; primera publicación 1866.
- Edición: segunda edición bengalí, Kolkata, 1870; el manifiesto lo declara y la ficha del facsímil lo identifica como segunda edición digitalizada de la British Library.
- Autor fallecido en 1894; según art. 41 de la Lei brasileña 9.610/1998, plazo patrimonial hasta el 31-12-1964.
- Edición/facsímil: [Wikimedia Commons — copia digitalizada de British Library](https://commons.wikimedia.org/wiki/File:কপালকুণ্ডলা_(দ্বিতীয়_সংস্করণ).pdf).
- Autoría/fechas: [Museums of India](https://museumsofindia.gov.in/repository/record/vmh_kol-R2824-17621) y [West Bengal Tourism](https://www.wbtourism.gov.in/legends-view-byId/63e0a8e750952a1a1b0e95ed/tsp.html).
- Cuenta como idioma base `bn` solamente; sin variante regional inferida.
- Calidad: edición antigua identificada, pero no hay revisión nativa ni corrección independiente acreditada en esta tanda.

### Polaco — `pl-pan-tadeusz-1834-pd-cc0`

- Obra: `Pan Tadeusz`, de Adam Mickiewicz.
- Edición: primera edición, París, 1834. El recurso incluido contiene los dos primeros libros completos de doce; no es la obra íntegra.
- Autor fallecido en 1855; según art. 41 de la Lei brasileña 9.610/1998, plazo patrimonial hasta el 31-12-1925.
- Edición y autoría: [Biblioteca de Kórnik / Academia Polaca de Ciencias](https://platforma.bk.pan.pl/en/search_results/210670).
- Registro del primer volumen: [Biblioteca de la Universidad de Łódź](https://www.bcul.lib.uni.lodz.pl/dlibra/publication/83802).
- Cuenta como idioma base `pl` solamente; sin variante regional inferida.
- Calidad: la fuente identifica la primera edición y conserva la ortografía histórica; excerpto explícito, no obra completa y sin revisión nativa independiente.

## Licencia y límites

- [Lei 9.610/1998, art. 41 — Planalto](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm): 70 años desde el 1 de enero siguiente al fallecimiento.
- [Licencia de contenido upstream, commit fijado](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md): la dedicación CC0 se limita a los aportes de esa colección, incluida su rendición Markdown.
- Revisión de trabajo para pruebas privadas BR; no es dictamen legal ni cubre traducciones, contribuciones o variantes no identificadas.

## Resultados de ejecución real — 4 de diciembre de 2026

### CI del adaptador y adquisición privada

- Workflow: [DATA-163 run #47438103584](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47438103584), commit `66e3d75f33957a7bd89c0d9e3671a1ab9537c28b`.
- Resultado: **success, 17/17 pasos**. Build de Área 2 correcto; suite del auditor y guards **26/26 PASS**; seis adquisiciones individuales correctas; resumen agregado publicado; limpieza de los seis workspaces temporales correcta.
- Integridad: `sha256Verified=true` en los seis informes; `cc0EvidenceMatched=true` en las cinco muestras GitHub y `rightsEvidenceMatched=true` para Tamil. Cada auditoría individual indica `auditStatus=passed`, un documento completo y cero documentos parciales.
- Contabilidad del lote: seis idiomas base y seis tags representados (ta, es, en, fr, bn, pl); **seis de treinta bases y seis de noventa y siete tags**, no 30/30 ni 97/97.

| Base | ID de muestra | Bytes de fuente | Code points procesados | Advertencias | Señal automática |
|---|---|---:|---:|---:|---|
| ta | `ta-arignan-cc0` | 242.149 | 90.253 | 33 | `language-fit-mixed` |
| es | `es-tomochic-1911-pd-cc0` | 398.336 | 387.660 | 54 | `language-fit-mixed` |
| en | `en-leaves-grass-1855-pd-cc0` | 169.479 | 169.137 | 26 | sin señal mixta observada |
| fr | `fr-candide-beuchot-1829-pd-cc0` | 207.502 | 198.439 | 27 | sin señal mixta observada |
| bn | `bn-kapalkundala-1870-pd-cc0` | 403.287 | 151.920 | 32 | `language-fit-mixed` |
| pl | `pl-pan-tadeusz-1834-pd-cc0` | 89.700 | 83.181 | 26 | sin señal mixta observada |
| **Total** | **6 muestras** | **1.510.453** | **1.080.590** | **198** | **3 requieren revisión prioritaria** |

La ausencia de una alerta `language-fit-mixed` no equivale a validación nativa. Los conteos son telemetría del auditor; no son métricas de precisión, naturalidad, semántica ni fidelidad editorial.

### Calidad y límites detectados

- Tamil, español y bengalí tienen una alerta automática de mezcla de idioma. Deben retenerse para revisión; no se eliminan caracteres ni se corrigen automáticamente.
- La fuente española declara transcripción OCR con divergencias de línea y correcciones manuales conocidas; por tanto, no debe considerarse texto editorialmente limpio.
- La muestra bengalí proviene de la segunda edición de 1870; su transcripción no tiene corrección independiente ni revisión nativa acreditada.
- La muestra polaca conserva ortografía histórica de la primera edición de 1834 y contiene los libros I–II de una obra de doce libros. El documento de muestra es procesable; no representa la obra íntegra.
- Las seis fuentes se evalúan por separado; `coverageStatus=incomplete` en cada auditoría porque cada ejecución representa un recurso/idioma, no toda la matriz de 30 bases y 97 tags.
- La garantía de derechos se registra como revisión por recurso declarada, no como autenticación criptográfica independiente. Las evidencias de obra, edición, transcripción, jurisdicción y licencia permanecen referenciadas en el catálogo.

### Privacidad y separación de datos

- En los seis informes: `sourceTextIncluded=false`, `trainingUse=false`, `goldUse=false`, `redistribution=false` y `data30Admission=false`.
- Los originales se mantuvieron en workspaces temporales separados del runner; el paso final `Remove private source texts from the ephemeral runner` terminó en success.
- El resumen de CI contiene métricas agregadas, no pasajes, hashes publicados ni archivos de fuente.
- DATA-30, `G-DATA-30`, `G-EXTRACT-30` y `COMPRENSIÓN-30` no cambian; el informe conserva `COMPRENSIÓN-30=BLOCKED`.

### Corrección de la primera ejecución

La primera ejecución, [#47437985199](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47437985199), pasó el build, pero falló una prueba del fixture polaco porque el test sustituía `source_note` y contradecía el manifiesto fijado. También había continuaciones de shell mal escapadas en resumen y limpieza. Se corrigió el fixture para preservar la nota original y se normalizaron las barras de continuación. La repetición #47438103584 pasó completa.

## Próximos pasos

1. **P1 — revisión lingüística:** revisar primero ta/es/bn por las señales `language-fit-mixed`; después comprobar la calidad de en/fr/pl. Registrar revisores, método y decisiones sin publicar los textos externos.
2. **P1 — cobertura:** localizar y revisar por separado recursos PD/CC0 para las otras 24 bases restantes, sin inferir idioma, dialecto ni variante desde la escritura o la geografía.
3. **P1 — integración:** cerrar las ejecuciones Área 2→3 y transversal de la PR #343; resolver cualquier fallo antes de integrar.
4. **P2 — familias de texto:** ampliar narración dialogal, prosa no literaria y textos contemporáneos que estén inequívocamente en dominio público/CC0; no contar excerptos como obras completas.
5. **P2 — aceptación:** solo después de demostrar adquisición suficiente en las 30 bases, diseñar el gate de calidad por idioma/tag y continuar con la validación de COMPRENSIÓN-30. Ninguna de estas muestras privadas es gold ni entra en DATA-30.

**Estado de integración:** PR [#343](https://github.com/jmpixelapp-jpg/desarrollo/pull/343) abierta en la rama `data163-multiscript-bn-pl-20261204`; `main` no se modificó. La CI específica DATA-163 está verde. Las integraciones de Área 2→3 y transversal se registran por separado y no se presumen aprobadas por el éxito del workflow privado.


## DATA-172 — resultado de la siguiente criba bibliográfica

La inspección de otros registros del mismo manifiesto identificó recursos en `ru`, `hi`, `ar` y `ja`, pero ninguno queda autorizado todavía: el ruso apunta a una edición crítica de 1978; el hindi requiere resolver una reimpresión de 1938 frente a la primera de 1917; el árabe no declara ejemplar base; y el Aozora japonés deriva de una base editorial de 1992/1987. Además, el manifiesto no presenta `id`, `ro` ni `da`. No se descargaron ni añadieron estas obras. Evidencias y plan: [DATA-172](DATA_172_SOURCE_REVIEW_QUEUE_2026-12-04.md).


## DATA-173 — ampliación a portugués, italiano, checo y ucraniano

Se revisaron y añadieron al allowlist privado cuatro recursos adicionales, fijados al mismo commit upstream: primera edición de `A Escrava Isaura` (1875), edición Bemporad de `Pinocchio` (1902), séptima impresión de `Babička` (1924) y primera edición de `Кобзарь` (1840). La tabla de derechos BR, evidencias de edición, calidad y límites está en [DATA-173](DATA_173_FOUR_MORE_PD_CC0_LANGUAGES.md). Los cuatro pasan al estado **registrados, pendientes de adquisición** hasta que CI termine; la muestra ucraniana es poesía y no se contabiliza como prosa/dialogo.


## DATA-174 — fuente noruega registrada

Se añade `no-markens-grode-1917-pd-cc0`: *Markens grøde*, primera edición noruega de 1917, dos partes completas y 31 capítulos. La fuente upstream identifica la edición y declara la conservación de 181 NBSP; Hamsun falleció en 1952 y el plazo patrimonial BR terminó en 2022. La ficha completa está en [DATA-174](DATA_174_NORWEGIAN_HUMAN_PD_CC0_SOURCE.md). El registro está en allowlist, pero la adquisición no se cuenta hasta CI.


## Ejecución consolidada después de DATA-174

- [DATA-163 #47440264745](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47440264745): build Área 2 PASS, suite 31/31 PASS, once adquisiciones privadas, informe agregado y eliminación de workspaces PASS.
- Once bases/tag en pruebas privadas: ta/es/en/fr/bn/pl/pt/it/cs/uk/no (11/30 bases, 11/97 tags). Total medido: 2.738.364 code points, 435 warnings. Cinco señales `language-fit-mixed` (ta/es/bn/pt/uk); revisión competente pendiente.
- Noruego: 643.966 code points, 78 warnings, SHA-256/CC0 PASS y auditoría individual PASS. La ficha editorial y los NBSP están en [DATA-174](DATA_174_NORWEGIAN_HUMAN_PD_CC0_SOURCE.md).
- Sin admisión DATA-30 ni cambio en gates; todos los informes privados conservan sourceTextIncluded=false y data30Admission=false.


## DATA-175 — evidencia impresa de edición en el adaptador

Se habilita `sourceTextIncludes` como alternativa a `sourceNoteIncludes` cuando el manifiesto no declara `source_note`/ `year_note`. El adaptador valida cada frase exacta contra los bytes del archivo fijado antes de preparar el texto; las ausencias bloquean la adquisición. Esto permite revisar el Swedish `Bannlyst` (1918) por sus dos líneas impresas de imprenta, sin relajar la exigencia de evidencia de edición. Tests de positivo/negativo y muestra sintética incorporados; el workflow añade staging separado y cleanup. [DATA-175](DATA_175_SWEDISH_HUMAN_PD_CC0_SOURCE.md). Adquisición sueca pendiente de CI.


## Resultado consolidado DATA-175

- [DATA-163 #47440935071](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47440935071): success; build Área 2 y suite 33/33; doce adquisiciones; resumen agregado y cleanup de workspaces PASS.
- Se representa 12/30 bases y 12/97 tags (ta/es/en/fr/bn/pl/pt/it/cs/uk/no/sv). Totales: 3.158.685 code points, 487 warnings. Cinco señales `language-fit-mixed` (ta/es/bn/pt/uk) requieren revisión competente.
- Sueco `Bannlyst`: 420.321 code points, 52 warnings, SHA-256/CC0/auditoría PASS. El adapter comprobó las dos frases de imprint declaradas en `sourceTextIncludes` contra los bytes fijados; tests positivos/negativos en la suite.
- Las doce adquisiciones siguen siendo exclusivamente pruebas técnicas privadas; no entran en DATA-30/gold/runtime/entrenamiento/producto/distribución. [DATA-175](DATA_175_SWEDISH_HUMAN_PD_CC0_SOURCE.md).
