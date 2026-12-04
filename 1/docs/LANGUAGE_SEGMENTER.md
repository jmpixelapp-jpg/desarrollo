# LNG-004A — segmentación Unicode y lingüística por locale

Módulo: src/language-segmenter.ts  
API pública: segmentLanguageText(input)  
Versión de esquema: 1.1.0  
Motor LNG-004A 0.4.12: grafemas propios UAX #29 / Unicode 18.0.0, tokenizador ortográfico y límites de oración propios; zh/ja/th exigen léxico propio aprobado para emitir palabras. Si no se aporta, el motor conserva las secuencias sin clasificar como other y devuelve partial, sin invocar Intl.Segmenter ni ICU/CLDR. Sin dependencias de ejecución externas. Las claves de léxico aprobado usan NFC propio y Unicode Full Case Folding 18.0.0 (C/F y overrides Turkic T), sin normalizar el texto fuente ni desplazar offsets.

## Unicode Full Case Folding 18.0.0 — LNG-004B 0.4.6
La comparación del trie se basa en las tablas UCD `CaseFolding.txt` fijadas en `data/reference/ucd/18.0.0`. El generador `scripts/generate-unicode-case-fold-data.mjs` reproduce `src/unicode-case-fold-data.ts` y ofrece `--check`. Usa mapeos completos C/F y los dos overrides T de turco; no delega la equivalencia de claves a `toLocaleLowerCase` ni a ICU/CLDR.

Como el plegado completo puede expandir un grafema (`ß`→`ss`, `ﬃ`→`ffi`), el trie primero pliega el lema completo y segmenta después sus claves. La entrada se pliega por grafema fuente, agrupando todas las claves generadas; una coincidencia solo se confirma al final del grafema original. Los fragmentos emitidos y todos los offsets UTF-16 siguen siendo slices literales de la fuente.

## CI RUNTIME-30 — Unicode full folding, 2026-12-03

Validación ampliada posterior: [Área 1 #47204515039](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47204515039), commit `80b3d9d821aa4d61b17104b333d334b77a7a39f6`: type-check/build y suite **2.111/2.111 PASS**. La prueba nueva recorre los 30 idiomas base con `Intl.Segmenter` desactivado y un léxico aprobado por idioma, preservando grafía y spans.

Área 1 [workflow #47204086348](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47204086348), revisión `990fc8f722459631a569df8959a294bb2896f930`: type-check/build y suite completa **2.108/2.108 PASS**, incluidos los 1.606 mapeos C/F, dos overrides T, expansiones ß/ss y ﬃ/ffi, los casos de locale mixto y el test de regeneración exacta. Benchmarks y pasos de auditoría/preparación del Área 1 también terminaron correctamente. Esto no certifica precisión gold ni cierra RUNTIME-30.

## Objetivo
Separar texto canónico en grafemas, palabras u oraciones, conservando el texto literal y offsets UTF-16 absolutos. No modifica el manuscrito, normaliza ni translitera.

## Selección de idioma
- grapheme no necesita idioma y usa locale neutral und.
- word y sentence requieren una etiqueta catalogada por LNG-001, declarada por el llamador.
- Texto mixto requiere languageTag mul y languageSpans absolutos contiguos, completos, no solapados y con locales catalogados.
- Variantes no catalogadas se rechazan sin reducir al idioma base.
- Los límites de franjas se validan contra fronteras de grafemas para no cortar combinantes o secuencias emoji.

Sin locale para palabra/oración, con und o con mul sin franjas, se devuelve rejected. Nunca se elige el locale del sistema operativo.

## Salida
Cada unidad incluye índice, texto literal, startUtf16 inclusivo, endUtf16 exclusivo, tipo y locale declarado. El resultado informa el backend project-owned; los fallbacks del host están retirados. En el tokenizador propio, isWordLike marca palabras y números según reglas ortográficas conservadoras; en el fallback se conserva la señal del runtime. Los importes pueden conservar un signo y una divisa iniciales, con un único espacio ordinario, NBSP o NNBSP entre la divisa y la cantidad; también conserva los sufijos monetarios/porcentuales admitidos y el espacio original. Dos espacios consecutivos no se absorben como parte del importe. En partial, los rangos omitidos y nextStartUtf16 permiten reanudar sin perder texto.

Los locales solicitados y resueltos se publican por separado. Si el runtime resuelve una variante a otro locale, el resultado pasa a partial y lo advierte.

## Presupuestos y fallos
Texto: 256 Ki UTF-16 por defecto; máximo 1 Mi. Segmentos: 50.000 por defecto; máximo 100.000. Franjas: 64 por defecto; máximo 512.
UTF-16 aislado, offsets inseguros, rangos fuera de documento, franjas inválidas, límites o tags desconocidos: rejected. Si falta un léxico propio aprobado para zh/ja/th, el motor conserva las corridas léxicas como other, no inventa fronteras y devuelve partial. No consulta supportedLocalesOf, resolvedOptions, Intl.Segmenter, ICU ni CLDR; cualquier combinación sin ruta propia devuelve unavailable con un código explícito. Al alcanzar maxSegments: partial.

## Validación CI terminal — LNG-004A 0.3.9 — 2026-12-03

La implementación y las tres regresiones se integraron en el commit funcional `8359e1fba0bc869f06046323455c63b6d47c8d09`.

- Área 1 [workflow #47175937314](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175937314): type-check/build, suite completa **2.047/2.047 PASS**, benchmarks, auditoría de paquetes y verificaciones de QA: success.
- Integración transversal [workflow #47175937443](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175937443): builds independientes de las tres áreas; Área 1 **2.047/2.047**, Área 2 **1.146/1.146**, Área 3 **2.303/2.303**, integración real **23/23**; workflow success.
- Las regresiones nuevas aprobaron: fallo de `supportedLocalesOf`, fallo de `resolvedOptions`, lista de locales inválida y locale resuelto vacío.
- La auditoría de recursos propios del Área 2 continúa como parcial porque 60 recursos léxicos y 30 ortográficos están pendientes de revisión independiente. Las suites aprobadas no los convierten en gold.
- Cuando no existe léxico propio aprobado, el segmentador zh/ja/th conserva secuencias como other sin adivinar palabras y devuelve partial. RUNTIME-30 continúa abierto.

## Diferencia entre cobertura y calidad
Los grafemas usan un motor propio UAX #29 con tablas Unicode 18.0.0 derivadas del UCD fijado en el repositorio; no consultan ICU/CLDR ni dependen de la versión del host. La batería oficial GraphemeBreakTest.txt (853 casos) se ejecuta como conformidad automatizada. Para palabra, el motor propio recorre grafemas y agrupa letras, marcas, números, espacios y signos en 27 lenguas base; zh, ja y th exigen un léxico propio revisado; sin él, el resultado es partial y las secuencias léxicas no clasificadas se conservan como other, sin fallback del host. Este tokenizador es ortográfico: no lematiza, no analiza morfemas, clíticos ni compuestos, y en vietnamita los espacios entre sílabas no equivalen siempre a límites léxicos. Para oración, las 30 políticas candidatas de puntuación generan límites propios; son candidatos, no un parser certificado. Las palabras CJK/tailandesas no se delegan al host: sin léxico propio aprobado quedan como other y el resultado es partial. Ningún resultado equivale a validación humana, análisis de cláusulas/diálogo o calidad gold.

El módulo no detecta idioma. Que un locale figure en el catálogo o sea aceptado por el runtime no significa que el texto esté en ese idioma ni que la operación esté validada para los 30 idiomas.

## Pruebas
Inglés, chino, japonés, tailandés, árabe con marcas, oraciones, mixed, offsets, franjas inválidas/interiores a grafemas, variantes desconocidas, und/mul, fallos y respuestas inválidas de supportedLocalesOf/resolvedOptions, grafemas/emoji, límites parciales, UTF-16 malformado e inmutabilidad. Casos nuevos: sin ICU ni léxico aprobado, zh/ja/th conservan corridas como other, devuelven partial y reconstruyen exactamente. UAX #29: los 853 casos oficiales Unicode 18.0.0 y regeneración exacta de las tablas desde el UCD local.


## Validación CI — 2026-11-30

CI [#46368141247](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46368141247), commit `58571b9960f345f4256a9fb3065d5cae52112140`: typecheck/build de áreas 1/2/3 aprobados; Área 1 528/528; Área 2 485/485; Área 3 875/875; integración cruzada 20/20.

El resultado valida la API y su comportamiento de integración bajo el runtime de CI. No sustituye un corpus gold revisado por lingüistas ni certifica la precisión de segmentación de cada idioma/variante. La segmentación usa backend project-owned; no depende de la versión ICU/CLDR de Node, navegador, WebView o Electron. El idioma no se detecta: el llamador declara locale o franjas.


## LNG-004B — integración sobre documento canónico

`segmentCanonicalDocumentLanguage` coordina `segmentLanguageText` sobre el modelo canónico: recorre `readingOrder`, expande listas en ítems y conserva offsets UTF-16 absolutos. Los separadores editoriales se informan aparte y no reciben locale.

Para texto mixto, las franjas deben cubrir cada bloque terminal completo; no pueden cruzar nodos ni incluir separadores. El locale sigue siendo declarado por el llamador. La especificación detallada, los presupuestos y los motivos de omisión están en `docs/CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION.md`.

LNG-004B no detecta idioma, no cambia el estado de LANG-03 ni valida cobertura gold de los 30 idiomas/870 pares.


## Validación de integración por documento — LNG-004B

La nueva operación `segmentCanonicalDocumentLanguage` quedó validada por CI integrada #46474538852: typecheck/build de áreas 1/2/3 aprobados, Área 1 560/560, Área 2 495/495, Área 3 908/908 e integración real 20/20.

Esta integración valida recorrido de orden canónico, listas, separadores, offsets y presupuestos bajo el runtime de CI. No añade detección de idioma, evaluación gold ni cobertura productiva de los 30 idiomas/870 pares.


## Prioridad operativa vigente — RUNTIME-30 (2026-12-01)

La versión actual de este módulo no usa `Intl.Segmenter`: todas las rutas de segmentación expuestas usan componentes project-owned. La precisión lingüística de los inventarios y su validación gold siguen pendientes.

La suite integrada `tests/runtime-30-integration.test.mjs` cubre dos muestras sintéticas originales por idioma base (60 muestras en total) en grafema, palabra y oración (180 recorridos), con offsets UTF-16 y reconstrucción exacta. La ejecución [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) aprobó Área 1 1112/1112 y la integración completa.

Esta evidencia valida el recorrido técnico y los contratos, no la precisión gold, la detección de idioma, los 97 tags regionales ni el análisis morfológico/sintáctico. RUNTIME-30 sigue abierto. La adquisición de corpus y escritos pertenece a DATA-30 / Carpeta 2 después de cerrar el runtime; las referencias antiguas a G-DATA-30 como prioridad de Carpeta 1 quedan superadas por `INSTRUCCIONES_IA.md` y la arquitectura maestra.


## Verificación ampliada de variantes — 2026-12-02

La suite integrada de Carpeta 1 recorre los 97 tags del catálogo (30 base + 67 variantes) a través de segmentación canónica de palabra y oración. Para todos exige locale solicitado/resuelto exacto, cero fallback, reconstrucción literal completa y offsets UTF-16 sin huecos.

CI [#46802028793](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46802028793), commit `711df27e8628c8e06c1088b5ca27d846c596a5fe`: typecheck/build y suite de Carpeta 1 **success**.

El test usa una muestra sintética propia por idioma base repetida para sus tags regionales. La prueba valida la resolución exacta del tag y el cableado de reglas base heredadas; no es una prueba de diferencias dialectales ni de precisión de segmentación regional. La variante exacta sigue necesitando texto propio y evaluación específica.


## Motor propio integrado — 2026-12-03

### Actualización numérica 0.3.0
El tokenizador ortográfico conserva como una sola unidad numérica las cifras Unicode de cada escritura, los separadores decimales y de agrupación declarados por el locale, un signo positivo/negativo inicial y un símbolo monetario inicial o final o un sufijo de porcentaje/por mil. La salida conserva literalmente todos los caracteres y los offsets UTF-16. Esto es clasificación ortográfica, no conversión, cálculo, interpretación de magnitud ni validación financiera.


- Word: tokenización ortográfica propia para 27/30 idiomas base; zh, ja y th quedan en partial hasta que reciban un léxico propio aprobado. Los grafemas y la auditoría de fronteras que protegen combinantes, emoji y offsets UTF-16 usan UAX #29 propio con Unicode 18.0.0.
- Sentence: límites candidatos propios para las 30 políticas base, usando terminadores, abreviaturas, decimales, separadores numéricos y delimitadores de cierre; su validación de fronteras de grafema también usa el audit host.
- Grapheme: project-owned UAX #29 con tablas Unicode 18.0.0.
- Texto mixto conserva locales por bloque, pero usa un único backend lingüístico project-owned; las corridas léxicas CJK/Thai no cubiertas se marcan other y pueden dejar el resultado partial.
- Pruebas nuevas: las 27 tokenizaciones con offsets, escrituras árabes/índicas y ZWNJ, cifras nativas Tamil/Urdu/árabe/hindi, signos y sufijos de moneda/porcentaje, decimales/abreviaturas, oraciones CJK, texto mixto y las 30 políticas de puntuación.

CI Área 1 #47059268628: success, type-check/build y 1.912/1.912 pruebas PASS, 0 fallos. Integración cruzada #47059268648: success, Área 1 1.912/1.912, Área 2 1.110/1.110, Área 3 2.303/2.303 e integración 23/23.

La evidencia son pruebas técnicas del motor y fixtures sintéticos. No acredita precisión lingüística gold, segmentación léxica regional, morfología, sintaxis ni paridad multiplataforma; RUNTIME-30 sigue abierto.


## Sufijos monetarios con espacio tipográfico — LNG-004A 0.3.2
El tokenizador mantiene el símbolo monetario o porcentaje final dentro de la unidad `number` aunque vaya precedido por un único espacio ordinario, NBSP (U+00A0) o NNBSP (U+202F). El espacio se conserva literalmente en el span; no se absorbe una separación que no vaya seguida inmediatamente por un sufijo reconocido.

## LNG-004A 0.3.3 — espacio entre divisa inicial y cantidad

El tokenizador numérico conserva como una sola unidad una divisa inicial seguida por un único espacio ordinario (U+0020), NBSP (U+00A0) o NNBSP (U+202F), antes de la cantidad. Se preservan el signo, los dígitos nativos, los separadores de agrupación/decimal, los sufijos porcentuales y los offsets UTF-16. La regla es ortográfica y no interpreta el valor monetario. Las pruebas unitarias y de la API pública ejercitan Urdu, Tamil e idioma francés; los espacios repetidos no se absorben.


## Hebreo: geresh y gershayim en abreviaturas — LNG-004A 0.3.6

El tokenizador ortográfico ahora conserva los signos hebreos geresh (U+05F3, `׳`) y gershayim (U+05F4, `״`) dentro de abreviaturas como `גב׳`, `עמ׳` y `ד״ר`. Gershayim se une cuando aparece entre letras; geresh/gershayim al final de la forma abreviada permanece unido al token. El texto y los offsets UTF-16 siguen siendo literales.

La política de puntuación **0.2.4** inspecciona los marcadores que realmente figuran en el inventario de abreviaturas de cada idioma. En hebreo, las marcas internas declaradas se exponen como `pause-or-abbreviation` con motivo `known-abbreviation`; no generan límites de oración. El punto ASCII opcional al final de una abreviatura continúa reconocido. Una coma posterior conserva su clase `clause-separator`, y los límites de palabra evitan coincidencias dentro de palabras mayores.

La optimización precomputa los marcadores por idioma para que el analizador no recorra inventarios de abreviaturas en comas u otros signos que no se utilizan en sus formas declaradas.

Pruebas: `language-segmenter.test.mjs`, `language-punctuation-policy.test.mjs`, `runtime-word-connectors.test.mjs`, `runtime-abbreviation-regressions.test.mjs` y la regresión completa de `language-document-runtime.test.mjs`. Esto verifica formas candidatas y spans en CI; no implementa morfología ni equivale a revisión lingüística gold.


## LNG-004A 0.3.7 — limitar geresh/gershayim a abreviaturas declaradas

La unión ortográfica de U+05F3 GERESH (`׳`) y U+05F4 GERSHAYIM (`״`) ahora se permite solo cuando la secuencia literal coincide con una forma hebrea del inventario de abreviaturas. El prefijo de una forma declarada se mantiene unido durante la lectura del token; una marca final solo se incorpora cuando completa exactamente una forma conocida.

Una terminación no declarada como `שלום׳` no se absorbe dentro de la palabra: el geresh conserva su clasificación de puntuación y los offsets siguen describiendo el texto original. Se evita así extender la regla hebrea a cualquier palabra que casualmente termine en uno de esos signos.

Las pruebas negativas y positivas se ejecutan tanto en el segmentador como en la API pública `processLanguageDocument`, con reconstrucción literal, cobertura completa y offsets UTF-16 absolutos. Esta restricción no determina la función lingüística de todo uso histórico, numeral o editorial de esos signos; el inventario sigue siendo candidato y requiere revisión competente.

Versión del segmentador: **0.3.7**.


## LNG-004C — grafemas propios UAX #29 / Unicode 18.0.0

La auditoría `auditGraphemeBoundaries` ya no usa `Intl.Segmenter` ni ICU/CLDR. El backend usa las tablas fijadas `GraphemeBreakProperty.txt`, `emoji-data.txt` y `DerivedCoreProperties.txt` (InCB) del UCD Unicode 18.0.0, generadas de manera reproducible por `scripts/generate-unicode-grapheme-data.mjs`. El algoritmo conserva offsets UTF-16 y texto literal, e implementa fronteras extendidas, incluidas marcas, CRLF, Hangul, Prepend, indicadores regionales, secuencias pictográficas ZWJ y la regla GB9c actualizada de UAX #29 revisión 49.

`tests/unicode-grapheme-uax29-conformance.test.mjs` recorre los 853 casos oficiales de `auxiliary/GraphemeBreakTest.txt`. Una prueba adicional vuelve temporalmente no disponible `Intl.Segmenter` y exige que el auditor y el segmentador público continúen funcionando. La ruta de palabra también es project-owned: si falta el léxico CJK/Thai revisado, conserva la secuencia como other y declara partial.

La procedencia, límites y reglas están en `docs/UNICODE_GRAPHEME_UAX29.md`.

## LNG-004A 0.4.3 — fallback léxico parcial CJK/Thai sin ICU — CI 2026-12-03

Cuando el llamador no aporta un inventario aprobado para la variante exacta zh/ja/th, el motor propio conserva las corridas léxicas desconocidas como `other`, respeta el texto y los offsets UTF-16 y devuelve `partial`. No inventa límites ni transforma cada grafema en una palabra. La advertencia de falta de léxico se emite solo si hay realmente una corrida léxica desconocida; una entrada compuesta solo por puntuación o números reconocidos no se degrada innecesariamente.

CI [#47192672607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47192672607): type-check/build y **2.075/2.075 pruebas PASS**. Integración transversal [#47192672503](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47192672503): Área 1 **2.075/2.075**, Área 2 **1.160/1.160**, Área 3 **2.425/2.425**, integración **23/23**; **5.683/5.683** en total, cero fallos. Los builds de las tres áreas y la auditoría de 30 idiomas/97 variantes pasaron.

Este fallback permite continuidad del documento, pero no certifica segmentación léxica gold. Los inventarios propios revisados no están disponibles aún para producción: las 80 entradas candidatas observadas en cada uno de zh/ja/th permanecen en `pending-native-speaker-review`.



## Validación 30 bases + 67 variantes — CI cruzada, 2026-12-03

La revisión `236d54bb3d2341d229c073596f135808999c4cf0` pasó [Área 1 #47205691979](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691979) y [Cross-area #47205691789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691789), ambas en **success**. Área 1: type-check/build y **2.112/2.112 PASS**; Área 2: **1.167/1.167 PASS**; Área 3: **2.487/2.487 PASS**; integración real entre las tres áreas: **23/23 PASS**. Se ejecutó el test `RUNTIME-30 no mezcla las 67 variantes BCP 47 declaradas al usar léxicos exactos sin ICU`: cada tag regional aceptado atraviesa `processLanguageDocument` con su léxico asociado a la variante exacta e `Intl.Segmenter` desactivado.

Esta evidencia comprueba el enrutamiento de locale, el recorrido del runtime propio y la preservación de texto/offsets para los 67 tags catalogados. No valida que esas variantes sean dialectos equivalentes ni constituye revisión nativa/gold, corpus real, ni aprobación lingüística de las muestras. Los paquetes léxicos AI-assisted mantienen su estado `pending-native-speaker-review` y no se promovieron al runtime.

## Regresión de clasificación Unicode — emojis con selectores de variación

El clasificador de grafemas para el tokenizador ortográfico exige ahora que **todo** el grafema esté compuesto por letras o marcas Unicode (`^[\\p{Letter}\\p{Mark}]+$`). La comprobación anterior buscaba cualquier letra/marca dentro del grafema, por lo que un emoji como `❤️` (símbolo + selector de variación) podía entrar erróneamente en la ruta léxica.

La regresión añadida en `tests/language-segmenter.test.mjs` comprueba simultáneamente que `❤️` permanece como `other`, que las palabras ordinarias siguen clasificándose y que una vocal descompuesta (`e + U+0301`) continúa siendo una unidad léxica. Todos los segmentos deben seguir siendo slices exactos con offsets UTF-16 de la fuente.

**Estado de validación:** corrección y prueba incorporadas a `main`; comprobación local del predicado Unicode confirmada. La suite completa y CI de este nuevo commit todavía deben ejecutarse; no se atribuye aprobación de CI a este cambio.


## RUNTIME-30 — preservación ortográfica de ZWNJ persa (2026-12-04)

El tokenizador propio conserva el U+200C (ZERO WIDTH NON-JOINER) como conector ortográfico entre segmentos de letras. La regresión de `fa-IR` comprueba no solo que la reconstrucción del texto y los offsets sean exactos, sino que `می‌خوانم` se emita como una única unidad `word`. Esto acredita el comportamiento del tokenizador para ese caso de prueba; no certifica todas las reglas morfológicas del persa ni sustituye revisión nativa.

## RUNTIME-30 — separadores numéricos por variante regional (2026-12-04)

El segmentador de palabras resuelve ahora primero una política numérica candidata exacta para el tag regional declarado y solo hereda la política base cuando no existe override. Esto alinea la tokenización de números con el analizador de puntuación para de-CH, de-AT, es-419, fr-CA, it-CH y pt-PT; no modifica el texto fuente ni altera offsets UTF-16.

La regresión integrada recorre los 67 tags regionales catalogados y exige que el número construido con los separadores seleccionados se conserve como una sola unidad number, con texto y rango exactos. Son reglas candidatas del proyecto, no una certificación lingüística de todas las variantes.


**CI de la corrección regional:** Área 1 #47290501465 `success` (matriz Node.js 26 en Ubuntu, Windows y macOS, build y suite de runtime). Guard de referencia-only #47290501464 `success`; el workflow de entrenamiento externo #47290501462 quedó `skipped`. La integración transversal posterior sigue en ejecución y se reportará por separado.


## LNG-004C 0.4.8 — conectores ortográficos sin falsos compuestos

El tokenizador de las 26 bases que usan separación ortográfica por espacios une únicamente apóstrofos internos, guion-menos, guion Unicode (U+2010) y guion no separable (U+2011), cuando aparecen entre grafemas de letras. La raya (U+2012), el guion largo/en dash (U+2013) y el guion bajo (U+005F) se conservan como puntuación y no fusionan palabras. El cambio reduce falsos compuestos y mantiene intactos el texto y los offsets UTF-16.

La regresión recorre los 26 códigos base y comprueba las tres clases de guion admitidas, la separación de rayas/guion bajo, la reconstrucción exacta y la continuidad de todos los spans. No añade análisis morfológico ni certifica reglas de composición.


## LNG-004A 0.4.9 — dígitos decimales Unicode exactos

El tokenizador numérico usa ahora la categoría Unicode `Nd` (`Decimal_Number`) en lugar de la categoría general `N` (`Number`). Así admite dígitos decimales de escrituras distintas, incluidos los suplementarios, sin convertir automáticamente numerales tipo letra (`Nl`, por ejemplo números romanos) ni otros números (`No`, por ejemplo superíndices, fracciones y números encerrados) en tokens numéricos. Estos caracteres se conservan en la fuente y en los segmentos, pero quedan como `other` hasta que exista una operación específica que los interprete.

La cobertura incluye pruebas unitarias y end-to-end con 30 idiomas base, nueve series de dígitos decimales (latinos, arábigo-índicos, persas, devanagari, bengalí, tailandeses, tamiles, fullwidth y matemáticos suplementarios), numerales romanos, superíndices, fracciones y números encerrados. Los offsets UTF-16 y la reconstrucción literal se verifican. Esto no añade conversión de números escritos con palabras ni análisis de fórmulas.

Referencias de diseño consultadas (solo estudio, no incorporadas como datos ni fixtures): [Unicode UAX #44, categorías General_Category](https://www.unicode.org/reports/tr44/) y [Unicode CLDR v49, UTS #35 Part 3 — Parsing Numbers](https://www.unicode.org/reports/tr35/tr35-79/tr35-numbers.html). Las pruebas usan únicamente ejemplos sintéticos originales del proyecto.


## LNG-004A 0.4.10 — propiedad Nd fijada a Unicode 18.0.0

La clasificación decimal ya no consulta la versión de propiedades Unicode del motor JavaScript. El proyecto genera una tabla compacta de **72 rangos / 770 code points** desde su propio `data/reference/ucd/18.0.0/UnicodeData.txt`; el runtime hace búsqueda binaria sobre esa tabla. El generador ofrece `--check` para demostrar que la salida coincide exactamente con el UCD fijado.

Las pruebas verifican los 770 puntos de código, los límites de cada rango, diez escrituras decimales y cifras suplementarias, y rechazan Nl/No (numerales romanos, superíndices, fracciones y números encerrados) y secuencias mezcladas. El runtime ya no depende de `\\p{Nd}` ni de la versión Unicode del host para reconocer cifras decimales.


## LNG-004A 0.4.11 — clasificación de texto fijada al UCD Unicode 18.0.0

Los clasificadores de marcas, números, puntuación, símbolos, símbolos monetarios, cierres tipográficos y espacios dejan de depender de expresiones Unicode del motor JavaScript. Las tablas generadas usan **333 rangos de marcas, 148 de números, 200 de puntuación, 245 de símbolos, 21 de divisas, 87 de cierres y 10 de White_Space**, contrastados con `UnicodeData.txt` y `PropList.txt` de Unicode 18.0.0. Las letras reutilizan el perfil Letter ya fijado a UCD 18.0.0.

Los validadores de léxico, la tokenización ortográfica y la extracción de indicios lingüísticos usan búsquedas binarias project-owned. Los separadores decimales y de agrupación solo se activan entre dígitos decimales `Nd`; los caracteres `Nl` y `No` no activan separadores numéricos. Se mantienen intactos texto fuente y offsets UTF-16.


## LNG-004A 0.4.12 / esquema 1.1.0 — cobertura léxica explícita por locale

La salida de `segmentLanguageText` incorpora `lexicalCoverage`, con resumen agregado y desglose `byLocale`. Distingue tres estrategias sin confundirlas:

- `orthographic-candidate`: límites candidatos propios por espacios y signos en los idiomas con separación ortográfica. El estado es `candidate-only`; no declara aceptación léxica nativa.
- `approved-first-party-lexicon`: coincidencia máxima contra entradas propias aprobadas para la variante exacta. Informa palabras reconocidas, entradas utilizadas y corridas léxicas desconocidas. El estado es `covered` si no quedan corridas desconocidas, o `partial` si quedan.
- `no-approved-lexicon`: para zh/ja/th/vi sin inventario aprobado, informa estado `unclassified`, cero palabras reconocidas y el número de corridas que permanecieron como `other`.

En documentos con varias franjas lingüísticas, `byLocale` conserva las métricas por tag y el resumen declara `mixed` cuando corresponde. Para grafemas y oraciones, `lexicalCoverage.status` es `not-applicable`.

El estado general de segmentación sigue midiendo reconstrucción y procesamiento de la fuente; por eso un documento puede tener `status=complete` y a la vez `lexicalCoverage.status=partial`: no se perdió texto, pero parte del contenido no se pudo clasificar con el léxico disponible. Ninguna secuencia desconocida se convierte en palabra por aproximación.

La suite comprueba cobertura candidata inglesa, ausencia de léxico en las cuatro bases que lo requieren, léxico parcial en los 30 idiomas y léxico completo/parcial por muestras CJK/Thai/Vietnamita. El runtime no descarga ni entrena con corpus externos para calcular estas métricas.
