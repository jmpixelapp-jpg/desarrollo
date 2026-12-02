# MATRIZ MAESTRA DE COBERTURA LINGÜÍSTICA — 30 IDIOMAS

## 0. Orden de fases vigente y estado honesto

El orden actual del programa es **RUNTIME-30 (Carpeta 1) → DATA-30 (Carpeta 2) → COMPRENSIÓN-30 (Carpeta 3)**. Esta matriz describe capacidades lingüísticas y operaciones; no cambia la propiedad de las fases ni permite saltarse sus puertas.

- Catálogo base: 30/30 códigos declarados.
- Smoke test de recorrido técnico integrado: 30/30 base, aprobado por CI el 2026-12-01.
- Aceptación integral RUNTIME-30: sigue pendiente; el smoke test no equivale a calidad lingüística gold.
- DATA-30 y sus paquetes/corpus: fase posterior a RUNTIME-30; los manifiestos y borradores no son criterio de aceptación de este runtime.
- Comprensión y traducción literaria: no se dan por cubiertas por segmentación ni detección de escritura.

La nueva evidencia técnica se detalla en [RUNTIME30_INTEGRATION_TESTS.md](RUNTIME30_INTEGRATION_TESTS.md) y se mantiene separada de los estados de detección, comprensión, corpus y traducción.

## 1. Catálogo
| Código | Idioma | Escritura de referencia / dirección predeterminada del catálogo | Etiquetas BCP 47 registradas |
| en | Inglés | Latn / LTR (referencia, no detección) | en-US, en-GB, en-CA, en-AU |
| zh | Chino mandarín | Hani / LTR (referencia, no detección) | zh-Hans, zh-Hant, zh-Hans-CN, zh-Hant-TW, zh-Hant-HK, zh-CN, zh-TW, zh-HK |
| es | Español | Latn / LTR (referencia, no detección) | es-ES, es-MX, es-AR, es-419 |
| fr | Francés | Latn / LTR (referencia, no detección) | fr-FR, fr-CA, fr-BE |
| de | Alemán | Latn / LTR (referencia, no detección) | de-DE, de-AT, de-CH |
| ru | Ruso | Cyrl / LTR (referencia, no detección) | ru-RU, ru-UA |
| ja | Japonés | Hani + Hira + Kana / LTR (referencia, no detección) | ja-JP |
| pt | Portugués | Latn / LTR (referencia, no detección) | pt-BR, pt-PT |
| it | Italiano | Latn / LTR (referencia, no detección) | it-IT, it-CH |
| ar | Árabe | Arab / RTL (referencia, no detección) | ar-EG, ar-SA, ar-MA, ar-AE |
| ko | Coreano | Hang + Hani / LTR (referencia, no detección) | ko-KR, ko-KP |
| nl | Neerlandés | Latn / LTR (referencia, no detección) | nl-NL, nl-BE |
| hi | Hindi | Deva / LTR (referencia, no detección) | hi-IN |
| bn | Bengalí | Beng / LTR (referencia, no detección) | bn-BD, bn-IN |
| ur | Urdu | Arab / RTL (referencia, no detección) | ur-PK, ur-IN |
| tr | Turco | Latn / LTR (referencia, no detección) | tr-TR |
| pl | Polaco | Latn / LTR (referencia, no detección) | pl-PL |
| sv | Sueco | Latn / LTR (referencia, no detección) | sv-SE, sv-FI |
| fa | Persa/farsi | Arab / RTL (referencia, no detección) | fa-IR, fa-AF |
| id | Indonesio | Latn / LTR (referencia, no detección) | id-ID |
| vi | Vietnamita | Latn / LTR (referencia, no detección) | vi-VN |
| el | Griego | Grek / LTR (referencia, no detección) | el-GR, el-CY |
| he | Hebreo | Hebr / RTL (referencia, no detección) | he-IL |
| uk | Ucraniano | Cyrl / LTR (referencia, no detección) | uk-UA |
| ro | Rumano | Latn / LTR (referencia, no detección) | ro-RO, ro-MD |
| cs | Checo | Latn / LTR (referencia, no detección) | cs-CZ |
| th | Tailandés | Thai / LTR (referencia, no detección) | th-TH |
| da | Danés | Latn / LTR (referencia, no detección) | da-DK |
| no | Noruego | Latn / LTR (referencia, no detección) | no-NO |
| ta | Tamil | Taml / LTR (referencia, no detección) | ta-IN, ta-LK, ta-SG |

Las escrituras y direcciones anteriores son metadatos base del catálogo LNG-001, no resultados de detectar el contenido. Japonés y coreano declaran varias escrituras; los bloques reales pueden ser mixtos. La lista de etiquetas es curada y no equivale al registro IANA BCP 47. El parser reconoce sintaxis, pero no valida el registro ni convierte tags no catalogados en soporte. El resolver no aplica fallback; LNG-001 1.1.0 no cambia detección de idioma ni cobertura por operación.

## 2. Capacidades por idioma (30 × matriz de operaciones)
Para **cada uno de los 30 idiomas**, crear ficha independiente y registrar: locale BCP 47, script ISO 15924, dirección, variante, detector, confianza, segmentador, normalización reversible, tipografía, puntuación, recursos léxicos/morfológicos/sintácticos, transliteración, corpus, licencia, versión, pruebas y limitaciones.

| ID | Operación a validar para cada idioma | Área principal | Estado inicial |
|---|---|---|---|
| LANG-01 | Decodificación, Unicode, grafemas, combinantes, normalización reversible y offsets UTF-16 | 1 | PENDIENTE |
| LANG-02 | Detección idioma/variante/script/mezcla y abstención | 1 | PENDIENTE |
| LANG-03 | Segmentación editorial, párrafo, oración, cláusula y diálogo | 1 | PENDIENTE |
| LANG-04 | OCR y reconstrucción de formato cuando corresponda | 1 | PENDIENTE |
| LANG-05 | Morfología, flexión, lematización y rasgos gramaticales | 2/3 | PENDIENTE |
| LANG-06 | Sintaxis, dependencias, orden, elipsis y construcciones | 2/3 | PENDIENTE |
| LANG-07 | Menciones, entidades, alias, nombres, transliteración y coreferencia | 2 | PENDIENTE |
| LANG-08 | Diálogo, hablantes, eventos, relaciones, tiempo y conocimiento | 2 | PENDIENTE |
| LANG-09 | Ortografía, puntuación, gramática y redacción | 3 | PENDIENTE |
| LANG-10 | Estilo, registro, pragmática, idiomatismos, humor y metáfora | 3 | PENDIENTE |
| LANG-11 | Análisis de estructura, continuidad y trama | 3 (consume 2) | PENDIENTE |
| LANG-12 | Asistencia de escritura con voz autoral y variante | 3 | PENDIENTE |
| LANG-13 | Traducción como idioma origen | 3 | PENDIENTE |
| LANG-14 | Traducción como idioma destino | 3 | PENDIENTE |
| LANG-15 | Evaluación humana, regresión, cobertura y calibración | 1/2/3 | PENDIENTE |

No extrapolar una operación desde otro idioma. Las reglas compartidas requieren evidencia de compatibilidad. CJK, tailandés, RTL, diacríticos, vocalización, caracteres combinantes y texto mixto necesitan fixtures específicos.

### Estado de subcapacidad de escritura — LNG-007 (área 1)

La primera implementación puede identificar estas escrituras en bloques, pero **LANG-02 sigue PENDIENTE** porque no identifica idiomas ni variantes:

| Idiomas del catálogo | Escritura(s) observables por el perfil | Lo que el perfil NO distingue |
|---|---|---|
| en, es, fr, de, pt, it, nl, tr, pl, sv, id, vi, ro, cs, da, no | Latn | Idioma, región o variante |
| ru, uk | Cyrl | Idioma ni variedad regional |
| el | Grek | Variantes del griego |
| ar, ur, fa | Arab | Árabe, urdu, persa y variantes |
| he | Hebr | Variantes del hebreo |
| zh | Hani | Chino simplificado/tradicional, idioma japonés cuando solo aparece Han |
| ja | Hani, Hira, Kana | Variante/idioma de una cita o bloque mixto sin análisis lingüístico |
| ko | Hang, Hani (si hay Hanja) | Coreano frente a otros usos de Hangul/Han |
| hi | Deva | Idioma/variante a partir de escritura sola |
| bn | Beng | Variante regional |
| th | Thai | Variante regional |
| ta | Taml | Variante regional |

El módulo usa 13 valores ISO 15924 y devuelve siempre idioma `und`. La dirección LTR/RTL se calcula como perfil de letras fuertes y primera letra clasificada; cuando aparecen letras de escrituras no soportadas, el flujo se marca `unclassified` o `partially-determined` en vez de forzar LTR/RTL. No implementa el algoritmo bidi Unicode completo ni decide maquetación vertical. Los 17 tests focalizados no cuentan como validación de idioma para las 30 fichas.

### Estado de integración documental — LNG-008 (área 1)

Se implementó `profileCanonicalDocumentScripts` para consumir `CanonicalTextDocumentModel` TXT/Markdown y recorrer sus nodos terminales por `readingOrder`. Se perfila cada `list-item` una vez, sin volver a analizar el contenedor padre. Cada resultado conserva nodeId, proyecto/documento/revisión y rango UTF-16 literal. Se agregan escrituras y señales LTR/RTL, cobertura y razones de omisión. LNG-008 es **parcial**: no detecta idioma y no se ha ejecutado aún el paquete completo. La API actual recibe el modelo canónico que hoy producen los lectores TXT/Markdown; EPUB/DOCX/PDF/OCR requieren adaptadores compatibles antes de declarar cobertura de formatos.

Se definieron 25 pruebas focalizadas para LNG-008, pero están pendientes de ejecución. La detección real de idioma/variante/mezcla (LANG-02) sigue PENDIENTE; no cambia la validación de ningún idioma del catálogo.

### Estado de perfil de escritura a nivel de libro — LNG-009

Se incorporó `profileCanonicalBookScripts` para recorrer los documentos hoja de `CanonicalBookModel.structure.readingOrder` y agregar los perfiles LNG-008. El input acepta directamente `{book, documents}` de EPUB y libros compuestos o `{book, document}` de DOCX/PDF digital. Se validan ID/revisión/raíz/estado del documento contra `documentRef`, y se comparten presupuestos de documentos, bloques y unidades UTF-16 a nivel de libro. Los perfiles conservan nodo de libro y orden editorial. El idioma sigue siendo `und`.

La salida usa los snapshots de texto canónicos derivados (TXT/Markdown); no sustituye las referencias de página/coordenadas/markup de cada adaptador. No hay perfil por página, región OCR ni palabra. Se definieron 27 pruebas focalizadas para LNG-009; están pendientes de ejecución. LNG-009 es parcial y no modifica LANG-02 ni el estado de validación de ninguno de los 30 idiomas.

## 3. Matriz de 870 pares direccionales
Cada idioma de origen se combina con cada uno de los otros 29 como destino: 30 × 29 = **870 pares**. Se deben generar registros con ID `PAIR-{origen}-{destino}` para todos los pares ordenados distintos. La tabla compacta siguiente define el conjunto por origen; el registro de ejecución debe materializar cada destino por separado.

- [ ] **Origen en (Inglés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-en-XX, sin incluir en→en.
- [ ] **Origen zh (Chino mandarín):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-zh-XX, sin incluir zh→zh.
- [ ] **Origen es (Español):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-es-XX, sin incluir es→es.
- [ ] **Origen fr (Francés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-fr-XX, sin incluir fr→fr.
- [ ] **Origen de (Alemán):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-de-XX, sin incluir de→de.
- [ ] **Origen ru (Ruso):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ru-XX, sin incluir ru→ru.
- [ ] **Origen ja (Japonés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ja-XX, sin incluir ja→ja.
- [ ] **Origen pt (Portugués):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-pt-XX, sin incluir pt→pt.
- [ ] **Origen it (Italiano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-it-XX, sin incluir it→it.
- [ ] **Origen ar (Árabe):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ar-XX, sin incluir ar→ar.
- [ ] **Origen ko (Coreano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ko-XX, sin incluir ko→ko.
- [ ] **Origen nl (Neerlandés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-nl-XX, sin incluir nl→nl.
- [ ] **Origen hi (Hindi):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-hi-XX, sin incluir hi→hi.
- [ ] **Origen bn (Bengalí):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-bn-XX, sin incluir bn→bn.
- [ ] **Origen ur (Urdu):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ur-XX, sin incluir ur→ur.
- [ ] **Origen tr (Turco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-tr-XX, sin incluir tr→tr.
- [ ] **Origen pl (Polaco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-pl-XX, sin incluir pl→pl.
- [ ] **Origen sv (Sueco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-sv-XX, sin incluir sv→sv.
- [ ] **Origen fa (Persa/farsi):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-fa-XX, sin incluir fa→fa.
- [ ] **Origen id (Indonesio):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-id-XX, sin incluir id→id.
- [ ] **Origen vi (Vietnamita):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-vi-XX, sin incluir vi→vi.
- [ ] **Origen el (Griego):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-el-XX, sin incluir el→el.
- [ ] **Origen he (Hebreo):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-he-XX, sin incluir he→he.
- [ ] **Origen uk (Ucraniano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-uk-XX, sin incluir uk→uk.
- [ ] **Origen ro (Rumano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ro-XX, sin incluir ro→ro.
- [ ] **Origen cs (Checo):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-cs-XX, sin incluir cs→cs.
- [ ] **Origen th (Tailandés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-th-XX, sin incluir th→th.
- [ ] **Origen da (Danés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-da-XX, sin incluir da→da.
- [ ] **Origen no (Noruego):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-no-XX, sin incluir no→no.
- [ ] **Origen ta (Tamil):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ta-XX, sin incluir ta→ta.

Cada registro de par debe incluir:
- idioma/variante fuente y destino, escritura, dirección y corpus;
- modelo/motor, versión, cuantización/configuración, prompt/política, recursos y licencias;
- cobertura del libro, segmentos alineados y porcentaje sin traducir;
- evaluación semántica, omisiones/adiciones, nombres, glosario, voz, tono, ritmo, naturalidad, formato;
- evaluación automática y revisión humana bilingüe, desacuerdos, errores críticos y ejemplos;
- resultados de regresión, limitaciones, umbral de aceptación y decisión final.

**No declarar un par validado** por probar solo frases cortas, por traducción indirecta o por compartir familia lingüística. Probar dirección real, libros extensos, diálogos, poesía, humor, metáforas, nombres propios, dialectos, ambigüedades y texto mixto.

## 4. Requisitos transversales de traducción
- solicitud expresa; origen detectado y confirmado o seleccionado; destino/variante y preferencias.
- procesar el libro completo y verificar capítulos, párrafos, notas, tablas y demás bloques traducibles.
- utilizar contexto de 2 y estructura de 1; mantener glosario/memoria terminológica.
- conservar sentido, intención, voz, tono, ritmo, humor, metáforas, referencias y hechos.
- preservar estructura editorial y alineación fuente/destino.
- detectar omisiones, adiciones, alucinaciones, segmentos sin traducir, inconsistencias, alteraciones semánticas y pérdida de formato.
- entregar artefacto separado, informe y revisión humana; nunca sobrescribir original.
- motor generativo real con evaluación de hardware, licencia, seguridad, ejecución local/instalable y límites; reglas deterministas no son traductor literario.

## 5. Criterios de soporte
Niveles independientes por idioma y operación: **no evaluado**, **investigación**, **prototipo**, **parcial**, **validado**, **bloqueado**. «Validado» exige corpus legal, pruebas positivas/negativas/ambiguas, evaluación humana competente, regresión y documentación de límites. El soporte general de un idioma se deriva del conjunto de operaciones validadas, nunca del máximo nivel de una sola operación.

## 6. Ficha obligatoria por idioma
Para cada código base y cada variante implementada, crear `docs/languages/{code}.md` dentro del área propietaria con: perfil, scripts/dirección, segmentación, gramática/morfología, recursos/licencias, dialectos, casos difíciles, pruebas, métricas, falsos positivos/negativos, calibración, compatibilidad de módulos y limitaciones. No inventar recursos o cobertura.

## 7. Gobierno de la matriz
Mantener copias idénticas en las tres áreas. La actualización de estado exige enlace a commit, prueba y corpus/versiones. Los 870 pares son registros direccionales independientes; no se permite extrapolar. La lista de 30 idiomas es alcance aprobado; el diseño debe admitir ampliaciones futuras.


La compatibilidad incluye una promoción controlada de estado parcial del adaptador PDF: solo se acepta cuando el import result externo también declara `partial`; sin esa señal, una discrepancia de estado entre documentRef y el documento se rechaza. Esta excepción no relaja identidad, revisión, raíz, formato ni longitud.


El agregado LNG-009 diferencia mezcla de escrituras reconocidas de letras de escritura no clasificada: una muestra con Latn + escritura no incluida debe informar `mixed-script` y dirección `partially-determined`, sin convertir la escritura en etiqueta de idioma. La nueva regresión está definida, pendiente de ejecución.


### Perfil de páginas y texto espacial PDF — LNG-010

Se agregó un perfil por página digital y por referencia espacial que el lector PDF ya proporciona. El perfil de página trabaja sobre el rango UTF-16 absoluto del snapshot canónico; el perfil espacial conserva página, línea, objeto, excerpt y geometría PDF. Los conteos agregados de escritura se calculan solo sobre páginas para evitar contar dos veces los mismos caracteres presentes en las referencias de línea.

LNG-010 usa la evidencia disponible del PDF digital; no crea geometría ausente, no resuelve visualmente columnas y no reemplaza OCR. Anotaciones y campos AcroForm se conservan en su ámbito local y se reportan como auxiliares no perfilados. El idioma sigue en `und`; no se altera la cobertura validada de ninguno de los 30 idiomas. Se definieron 31 pruebas de regresión, pendientes de ejecución integrada.

La validación LNG-010 restringe la entrada a la forma de libro PDF de un único documento: raíz inicial, un hijo documental, orden de lectura único y métricas de contenedores/documentos coherentes. Se añadió una regresión para nodo hijo adicional y métricas manipuladas; 31 casos definidos, no ejecutados.


El resultado LNG-010 ahora expone `layoutInterpretationComplete` y `auxiliaryContentCoverageComplete`. Una página rotada o multicolumna deja la interpretación del layout como pendiente; las anotaciones/AcroForm que se conservan pero no se perfilan dejan la cobertura auxiliar incompleta. En ambos casos el estado global es `partial`, aunque el texto del cuerpo se haya perfilado. Antes de leer páginas se ejecuta la validación profunda del árbol y las métricas del modelo canónico de documento; también se verifican las referencias auxiliares locales y su geometría. La suite asciende a 31 casos definidos, pendientes de ejecución.


### Estado de ING-016 — perfil granular de escritura en OCR

Se implementa una primera capa de perfil Unicode por bloque, línea y token de evidencia OCR local. Puede observar los scripts disponibles en LNG-007, conservar offsets UTF-16 absolutos y evaluar claims de escritura/dirección del backend. **No detecta idioma/variante, no valida LANG-02 y no promueve el estado de ninguna de las 30 fichas lingüísticas ni de los 870 pares direccionales.** La suite integrada quedó aprobada en CI cruzada (área 1: 386/386, run 46348822073); sin embargo, la cobertura lingüística real de OCR permanece parcial hasta integrar un backend/rasterizador local y validar corpus específico por escritura. ING-016 no identifica idioma ni valida LANG-02.


## Validación de LNG-003A — 2026-11-30

El preclasificador de evidencia por bloque pasó CI #46361396493 (Área 1 477/477, build/typecheck 1/2/3 e integración 18/18). Solo valida la recolección de candidatos mediante escritura/marcadores, sus evidencias y offsets UTF-16. El idioma de salida sigue siendo und; por tanto, **ningún idioma ni operación de la matriz asciende a validado por esta capacidad**. La cobertura de detección queda pendiente de LNG-003B y su corpus/calibración.


### Segmentación nativa por locale — LNG-004A (Área 1)

Se implementa `segmentLanguageText` para grafemas, palabras y oraciones mediante `Intl.Segmenter`, con locale explícito del catálogo LNG-001. Los bloques mixed requieren franjas completas, contiguas y declaradas por el llamador. Los offsets permanecen absolutos UTF-16 y ninguna franja puede cortar un grafema. CI #46368141247 aprobó typecheck/build 1/2/3, Área 1 528/528, Área 2 485/485, Área 3 875/875 e integración 20/20.

Esta validación cubre el contrato técnico en el runtime de CI, no LANG-03 para los 30 idiomas: no hay corpus gold ni evaluación humana por idioma/variante, no se detecta idioma y ICU/CLDR puede variar entre runtimes. LANG-03 permanece PENDIENTE/PARCIAL hasta evaluación lingüística específica.

### LNG-004B — segmentación por documento canónico

La orquestación recorre los bloques terminales del documento por orden editorial, mantiene offsets UTF-16 absolutos y conserva los separadores fuera del mapa lingüístico. Los locales los declara el llamador; las franjas mixed cubren cada bloque completamente y no pueden cruzar nodos ni separadores.

**Alcance de validación:** contrato técnico de orquestación validado en CI #46474538852: Área 1 560/560, Áreas 2/3 495/495 y 908/908, integración 20/20; typecheck/build aprobados. No añade detector, corpus gold ni revisión lingüística. No cambia el estado de LANG-03, de las 30 fichas ni de los 870 pares direccionales.


### LNG-003E — evidencia candidata por oración (Área 1)

La extensión devuelve spans de evidencia candidata por oración y perfiles de escritura/dirección, con offsets UTF-16 absolutos y presupuestos agregados. Mantiene `und` incluso cuando un candidato parece dominante; si el locale neutral solicitado es sustituido por el predeterminado del runtime, la salida queda `partial`.

**Efecto sobre la matriz:** ninguno. No valida LANG-02 (detección de idioma/variante), no acredita LANG-03 por idioma, no añade corpus gold ni revisión humana y no cambia el estado de ninguna ficha de los 30 idiomas ni de los 870 pares direccionales.



### LNG-003E — cierre de validación técnica

CI integrada #46479959504 aprobó typecheck/build de las tres áreas, Área 1 571/571, Área 2 502/502, Área 3 941/941 e integración 20/20. Esto valida el contrato técnico de los candidatos por oración y offsets/evidencia, pero **no cambia el estado de cobertura lingüística**: LANG-02 y LANG-03 continúan pendientes/parciales, no hay detección calibrada ni evaluación humana por idioma/variante y no se promueve ninguna de las 30 fichas ni los 870 pares direccionales.



## LNG-003G — evaluación de evidencia regional (2026-11-30)

Se incorpora un arnés para medir recuperación de evidencia candidata contra gold regional de corpus revisado, limitado a en-US/en-GB, es-ES/es-MX y pt-BR/pt-PT. Los resultados se mantienen separados por ejemplos completos, parciales y no evaluados; sin gold no hay recall (null). No produce detección/asignación, no modifica el estado de LANG-02/LANG-03 y **no promueve ninguna ficha de idioma ni ninguno de los 870 pares direccionales**. La validación técnica de la implementación debe registrarse por CI del snapshot exacto; la calidad regional requiere corpus autorizado y adjudicación humana.


### Validación técnica LNG-003G — CI #46516144262

Snapshot `8288e839283a0f8834b3a77f3d92ba1999365e71`: typecheck/build 1/2/3 aprobados; Área 1 695/695, Área 2 587/587, Área 3 1033/1033 e integración 21/21; fallos 0. Se valida el arnés de recuperación candidata, no la detección regional ni la cobertura operativa de idiomas o pares de traducción.


## ING-003 — UTF-32LE/BE (2026-11-30)

El lector TXT/Markdown y el lector incremental amplían sus codificaciones a UTF-32LE/BE. La cobertura se limita a decodificación de texto plano con BOM de cuatro bytes o encoding explícito sin BOM, scalar Unicode válido, offsets byte↔UTF-16 y cursor streaming 1.1.0. No se valida aún UTF-32 dentro de EPUB/DOCX/PDF, heurística de codificación, ni soporte operativo adicional de los 30 idiomas o los 870 pares.


### Validación de implementación UTF-32LE/BE

CI 46518962044, commit b18b9255: typecheck/build aprobados; Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración 21/21; fallos 0. Esta verificación cubre el mecanismo técnico de lectura TXT/Markdown y offsets, no promueve idiomas ni pares adicionales.


## Inventario de fuentes candidatas — LNG-011A

Para la primera capa de datos anotados, UD 2.19 lista al menos un treebank para cada uno de los 30 códigos base. La relación por idioma está en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`. La presencia de treebank no equivale a cobertura operativa ni permiso de uso: las licencias son por repositorio, algunas son NC y el texto subyacente puede tener otros derechos. CLDR/OMW/OPUS/Common Voice aportan familias separadas y no sustituyen el paquete integral.

**Estado:** datos locales completos 0/30; auditoría individual de licencias pendiente; G-DATA-30 bloqueada. No se marca ningún idioma como interpretado ni validado.


## Auditoría de licencias y brechas

La auditoría por treebank está en `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`. La lista cubre candidatos para 30/30 códigos; no son 30/30 paquetes. PUD (normalmente 1.000 segmentos/test), Bengali BRU, Thai TDT, Tamil MWTT y Greek/Turkish grammar examples no son corpus completos. Urdu dispone de ALIF preview y Maḵẖzan con restricciones de redistribución; UDTB UD es NC-SA. Los datos anotados no sustituyen corpus literarios, lexicones, morfología completa ni variantes regionales. Mantener G-DATA-30 bloqueada.


## Referencia CLDR 49 — dato existente sin promoción de idioma

Se conservan archivos locale externos de CLDR 49 para 30/30 códigos base y `root.xml` en `data/reference/cldr/49/`. Esta subcapa ayuda a documentar convenciones de locale; se mantiene fuera del runtime y no se considera un recurso funcional propio. No sustituye lexicones, corpus, anotaciones, gold ni variantes regionales probadas. **El estado de paquetes lingüísticos completos permanece 0/30; G-DATA-30 continúa bloqueada.** Consultar la procedencia, licencia, SHA-256 y limitaciones en `docs/CLDR49_DATOS_REFERENCIA_30_IDIOMAS.md`.


## Recuento de alcance después de LNG-011B.3

Los 30 manifiestos declaran ahora **97 variantes objetivo** (antes 93). La diferencia son las cuatro etiquetas explícitas añadidas al paquete noruego para Bokmål (`nb`, `nb-NO`) y Nynorsk (`nn`, `nn-NO`). Estado real sigue 0/97 variantes cubiertas por recursos aceptados, y 0/30 paquetes completos. No interpretar el aumento de alcance como avance de adquisición.


## 8. RUNTIME-30 — recorrido técnico de 30 idiomas (2026-12-01)

CI [Cross-area contract integration #4279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772163478), commit [`d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949`](https://github.com/jmpixelapp-jpg/desarrollo/commit/d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949): typecheck/build de Área 1 y `npm test --prefix 1` aprobados; workflow cruzado completo `success`.

La prueba `tests/runtime-30-integration.test.mjs` recorre 30 muestras sintéticas originales, una por idioma base, a través de la API pública y documento canónico. Se ejecutan grafema, palabra y oración (90 recorridos), con verificación de escritura/dirección esperada, reconstrucción literal, spans contiguos y offsets UTF-16 exactos. La tabla individual y los límites están en `ESTADO_FASE_1_30_IDIOMAS.md` y `docs/RUNTIME30_INTEGRATION_TESTS.md`.

**No promociona LANG-02/03 ni la aceptación integral RUNTIME-30:** no hay detección de idioma en esta prueba, las muestras son sintéticas, la segmentación usa ICU/CLDR del host, las variantes no se probaron de forma individual y no existe gold humano para esta ejecución. Mantener explícitos esos pendientes.


## 9. RUNTIME-30 — segunda cohorte de casos Unicode complejos (2026-12-01)

La suite `1/tests/runtime-30-integration.test.mjs` se amplió con una segunda muestra sintética original por cada idioma base. El nuevo lote cubre marcas combinantes y diacríticos, Han tradicional y puntuación CJK, vocalización árabe y hebrea, jamo coreano, scripts mezclados en japonés, escrituras índicas, ZWNJ persa, tonos vietnamitas y tailandés sin espacios. Las dos cohortes se ejecutan por el mismo pipeline público/canónico en grafema, palabra y oración: **60 muestras × 3 = 180 recorridos**.

**CI final:** [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564), commit [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f090ab1db59556424e55fa9f650c54fcc8a658ce), `success`. Área 1 1112/1112, Área 2 932/932, Área 3 1372/1372, integración 22/22. La prueba japonesa mixta Han/Hiragana/Katakana acepta `partially-determined` en vez de forzar dirección LTR.

**Estado:** 30/30 idiomas base pasan dos muestras técnicas en Node 22 CI. Esto no convierte LANG-02/03 ni RUNTIME-30 completa en aceptadas: no hay detección de idioma en la API, las muestras son sintéticas, las 97 variantes no se probaron individualmente, la segmentación depende de ICU/CLDR y no se aporta gold humano. Ver [detalle de casos y límites](RUNTIME30_INTEGRATION_TESTS.md) y [estado por idioma](../ESTADO_FASE_1_30_IDIOMAS.md).


## Evidencia de variante china — LNG-003F.1

La operación de evidencia candidata regional dispone ahora de 8/67 tags evaluados: seis tags latinos previos más `zh-Hans` y `zh-Hant`. La nueva subcapacidad reconoce caracteres ortográficos contrastivos en escritura Han y preserva offsets UTF-16; no detecta una región. Los tags territoriales chinos siguen no evaluados. Esta mejora no cambia el estado de LANG-02 (detección automática), ni promueve ningún idioma a validado. CI de esta extensión pendiente.


### Regresión de escrituras compartidas

La evidencia regional `zh-Hans/zh-Hant` se inhibe en bloques con escritura Hira, Kana o Hang, aunque también contengan caracteres Hani. Se añaden regresiones específicas de japonés y coreano para evitar que el uso de kanji/hanja se convierta en un falso indicio chino. Los bloques Han sin esas escrituras siguen siendo candidatos ambiguos, no detecciones.
