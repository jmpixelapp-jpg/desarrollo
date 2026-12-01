# LNG-011A — inventario inicial de fuentes para los 30 idiomas

**Área:** 1 — adquisición y preparación de datos  
**Fecha de revisión:** 2026-11-30  
**Estado:** reconocimiento de fuentes candidatas; no equivale a adquisición ni aprobación legal.  
**Conteo de paquetes completos:** **0/30**.  
**Gate:** G-DATA-30 permanece BLOQUEADO.

## 1. Resultado del reconocimiento inicial

La revisión de fuentes públicas identificó cinco familias candidatas que pueden cubrir partes diferentes del futuro paquete lingüístico:

1. **Universal Dependencies (UD) 2.19:** candidata fuerte para corpus anotados de POS, rasgos morfológicos y dependencias sintácticas. La versión 2.19 fue publicada el 15 de noviembre de 2026 y declara 402 treebanks en 226 lenguas. La tabla oficial de lenguas de UD 2.19 muestra al menos un treebank para cada uno de los 30 códigos base de este proyecto. La lista concreta se registra en la sección 2.
2. **Unicode CLDR 49:** candidata para convenciones de locale, formatos de fecha/número, calendarios, nombres/localización, colación y otros datos de internacionalización. Publicada el 22 de octubre de 2026; la cobertura se clasifica en Modern, Moderate y Basic y debe verificarse por locale/ruta antes de adoptar un dato. No sustituye diccionarios ni corpus gramaticales.
3. **Open Multilingual Wordnet (OMW):** candidata para redes léxico-semánticas y relaciones entre conceptos. El proyecto informa actualmente 60 wordnets en 49 idiomas; el tamaño, calidad y cobertura de cada componente deben auditarse y debe citarse su proyecto de origen. No equivale a un diccionario completo ni a una gramática.
4. **OPUS-100:** candidata de apoyo para datos paralelos y traducción. Abarca 100 lenguas, pero es inglés-céntrica, concatena recursos de géneros/dominios distintos sin balancearlos y documenta 99 pares supervisados. No cubre por sí sola los 870 pares direccionales del objetivo ni sirve como corpus monolingüe integral.
5. **Mozilla Common Voice:** candidata suplementaria para voz, transcripciones y futura evaluación de reconocimiento del habla. Los datasets de idioma se publican bajo CC0 según la documentación, pero los datasets específicos de dominio pueden tener otras licencias; se exige comprobar la licencia del recurso descargado. No es un corpus de prosa literaria ni reemplaza datos escritos.

**Conclusión:** hay fuentes iniciales para comenzar la matriz 30×familias. Ninguna de estas cinco fuentes, sola o en conjunto sin curación adicional, demuestra que los 30 paquetes estén completos. No se ha descargado ni incorporado ningún dataset en esta etapa; por ello el estado sigue siendo 0/30.

## 2. Cobertura candidata de Universal Dependencies 2.19, por idioma

El sitio oficial de UD presenta una tabla de idiomas con la columna explícita “Treebanks in UD 2.19”. La presencia de un treebank es evidencia de una posible fuente de datos anotados para ese idioma, **no** prueba de que el recurso pueda redistribuirse, entrenarse o incorporarse al producto en las condiciones de este proyecto.

| N.º | Código | Idioma | Treebanks listados en UD 2.19 | Estado de adquisición |
|---:|---|---|---|---|
| 1 | en | Inglés | Atis, CHILDES, CTeTex, ESL, ESLSpok, EWT, GENTLE, GUM, GUMReddit, LinES, LittlePrince, PUD, ParTUT, Pronouns | CANDIDATOS; licencia/cobertura por treebank pendiente |
| 2 | zh | Chino mandarín | Beginner, CFL, GSD, GSDSimp, HK, PUD, PatentChar | CANDIDATOS; comprobar mandarín vs. cantonés, script y región |
| 3 | es | Español | AnCora, COSER, GSD, PUD | CANDIDATOS; comprobar género y variante regional |
| 4 | fr | Francés | ALTS, FQB, GSD, PUD, ParTUT, ParisStories, PoitevinDIVITAL, Rhapsodie, Sequoia | CANDIDATOS; separar francés estándar y variedades/dialectos |
| 5 | de | Alemán | GSD, HDT, LIT, PUD | CANDIDATOS; revisar alemán estándar, regiones y géneros |
| 6 | ru | Ruso | GSD, PUD, Poetry, SynTagRus, Taiga | CANDIDATOS; comprobar variante, época y fuente textual |
| 7 | ja | Japonés | BCCWJ, BCCWJLUW, GSD, GSDLUW, PUD, PUDLUW | CANDIDATOS; revisar kanji/kana, segmentación y derechos de fuente |
| 8 | pt | Portugués | Alienista, Bosque, CINTIL, DANTEStocks, GSD, PPrincipe, PUD, PetroGold, PortJur, Porttinari | CANDIDATOS; separar Brasil/Portugal y otras variedades |
| 9 | it | Italiano | ISDT, KIParlaForest, MarkIT, Old, PUD, ParTUT, ParlaMint, PoSTWITA, TWITTIRO, VIT, Valico | CANDIDATOS; revisar regiones, registros y licencias |
| 10 | ar | Árabe | NYUAD, PADT, PUD | CANDIDATOS; separar árabe estándar moderno y variantes dialectales |
| 11 | ko | Coreano | GSD, KSL, Kaist, LittlePrince, PUD | CANDIDATOS; comprobar Hangul/Hanja, norte/sur y anotación |
| 12 | nl | Neerlandés (holandés) | Alpino, LassySmall | CANDIDATOS; revisar neerlandés de Países Bajos/Bélgica |
| 13 | hi | Hindi | HDTB, PUD | CANDIDATOS; revisar Devanagari, variantes y mezcla Hindi-English |
| 14 | bn | Bengalí | BRU | CANDIDATO; volumen y representatividad requieren auditoría reforzada |
| 15 | ur | Urdu | UDTB | CANDIDATO; revisar script, vocalización, región y derechos |
| 16 | tr | Turco | Atis, BOUN, FrameNet, GB, IMST, Kenet, PUD, Penn, Tourism, TueCL | CANDIDATOS; revisar variante turca, licencia y dominio de cada corpus |
| 17 | pl | Polaco | LFG, MPDT, PDB, PUD | CANDIDATOS; revisar tamaño, género, calidad y licencia |
| 18 | sv | Sueco | LinES, Modern, Old, PUD, SweLL, Talbanken | CANDIDATOS; separar sueco contemporáneo e histórico/aprendiz |
| 19 | fa | Persa (farsi) | PerDT, Seraji | CANDIDATOS; revisar persa iraní/afgano y escritura |
| 20 | id | Indonesio | CSUI, GSD, PUD | CANDIDATOS; revisar estándares/regiones y variedad del corpus |
| 21 | vi | Vietnamita | TueCL, VTB | CANDIDATOS; revisar tonos, diacríticos, segmentación léxica y licencia |
| 22 | el | Griego | Cretan, Cypriot, GDT, GLCII, GUD, Griko, Lesbian, Messinian | CANDIDATOS; separar griego moderno estándar y dialectos |
| 23 | he | Hebreo | HTB, IAHLTknesset, IAHLTwiki, PostRab | CANDIDATOS; revisar moderno/histórico y fuentes de texto |
| 24 | uk | Ucraniano | IU, ParlaMint, Zhelekhivka | CANDIDATOS; revisar región, época, dominio y política lingüística |
| 25 | ro | Rumano | ArT, MolDoRo, Nonstandard, RRT, SiMoNERo, TueCL | CANDIDATOS; revisar rumano estándar, Moldova y variedades no estándar |
| 26 | cs | Checo | CAC, CLTT, CzeSL, FicTree, PDTC, PUD, Poetry | CANDIDATOS; revisar estándar, aprendices y géneros |
| 27 | th | Tailandés | PUD, TDT, TUD | CANDIDATOS; revisar segmentación sin espacios y tamaño/género |
| 28 | da | Danés | DDT | CANDIDATO; revisar si su tamaño y géneros cubren la meta |
| 29 | no | Noruego | Bokmaal, Nynorsk | CANDIDATOS; mantener Bokmål y Nynorsk separados |
| 30 | ta | Tamil | MWTT, TTB | CANDIDATOS; revisar licencias, script y tamaño de cada corpus |

**Limitación central de UD:** los treebanks se distribuyen como repositorios independientes. Cada uno debe tener su propio `README`, `LICENSE` y ficheros CoNLL-U; los pequeños pueden ofrecer solo test y no train/dev. Las anotaciones cubren POS/morfología/dependencias, pero el contenido textual subyacente puede seguir sujeto a copyright. No se puede concluir que la licencia del paquete cubre el texto fuente. La política de UD advierte que la colección mezcla licencias y que algunos recursos son exclusivamente NonCommercial; se debe auditar `LICENSE.txt`, metadatos `License:`, origen del texto y condiciones de uso del repositorio concreto antes de aceptar cualquier treebank.

## 3. Matriz de fuentes por familia de datos

| Fuente | Familia principal candidata | Valor | Brecha / condición previa | Estado |
|---|---|---|---|---|
| UD 2.19 | POS, morfología, sintaxis, corpus anotados | Treebanks en los 30 idiomas del objetivo según tabla oficial v2.19 | Licencia por treebank; derechos sobre texto fuente; algunos conjuntos muy pequeños o con solo test; cobertura de género/variante desigual | CANDIDATA; sin descargar |
| CLDR 49 | Locale, formatos, números, fechas, calendarios, colación y convenciones regionales | Datos estructurados internacionales, versión estable identificable | Verificar cada locale y cada ruta; niveles Modern/Moderate/Basic; no proporciona lexicón ni análisis sintáctico | CANDIDATA; sin descargar |
| OMW/Cygnet | Lexicón semántico, synsets y relaciones conceptuales | Red multilingüe común | Identificar los wordnets concretos disponibles para cada uno de los 30 idiomas; licencias, tamaño, calidad y proyecto original | CANDIDATA; cobertura individual pendiente |
| OPUS-100 | Corpus paralelo de traducción | Paralelismo con inglés, train/dev/test y múltiples dominios | Inglés-céntrico; fuentes mezcladas y no balanceadas; revisar licencia de cada corpus de origen; 99 pares descritos, no 870 | CANDIDATA; matriz de pares pendiente |
| Common Voice | Voz, transcripción y datos auxiliares para ASR | Puede aportar audio/transcripción para locales con datos | No es prosa literaria; elegir idioma/versión; licencia del dataset específico; no identificar hablantes | SUPLEMENTARIA; sin descargar |
| Datos de creación propia/encargada | Ortografía, léxico, morfología, sintaxis, diálogos, prosa y gold | Permite controlar procedencia, variantes, anotación y licencia | Requiere autoría/contratos claros, lingüistas/revisores y auditoría de calidad; no se declara existente hasta crear/recibir material | RUTA PREFERENTE si no se aprueba data externa |

## 4. Reglas de licencia y admisión

1. **No existe una licencia común para toda una colección** si los componentes se distribuyen individualmente. UD es expresamente una colección de licencias variadas; cada treebank tiene su licencia y puede contener texto subyacente con derechos distintos.
2. **No incorporar licencias NC** si el uso comercial presente o futuro del proyecto no está autorizado. La decisión de uso comercial/no comercial aún debe quedar reflejada en la ficha de recurso y aprobada antes de descargar o empaquetar.
3. **No aceptar ND** para datos que el motor necesita transformar, normalizar, segmentar o adaptar sin una revisión legal que confirme el permiso.
4. **No asumir que “Open”, “free” o descarga pública equivale a permiso para cualquier uso**. Guardar licencia/version exacta y atribución por dataset.
5. Si la política del proyecto exige que todos los datos sean propios, los recursos externos sirven solo como mapa de brechas y referencia hasta recibir aprobación explícita; la vía de adquisición será material escrito/anotado por el equipo o encargado con derechos transferidos/licenciados al proyecto.
6. No incorporar ejecutables, paquetes o código de los repositorios de datos. Descargar únicamente datos expresamente admitidos, después de revisión, a un paquete de datos separado del runtime.
7. Ningún archivo de manuscrito del usuario se convierte en corpus de entrenamiento o evaluación por el solo hecho de ser procesado por el motor.

## 5. Qué sigue sin resolverse

Este primer reconocimiento confirma la existencia de fuentes posibles, no la aceptación de sus contenidos. Continúa pendiente:
- leer el `README` y `LICENSE` de cada treebank candidato de UD 2.19 y registrar por separado la licencia de anotaciones y la del texto fuente;
- revisar el tamaño, número de frases/tokens, split, género, fechas y variedad por cada uno de los 30 idiomas;
- comprobar por locale la cobertura CLDR 49 y sus niveles para las variantes registradas en `MATRIZ_COBERTURA_30_IDIOMAS.md`;
- cotejar, idioma por idioma, los 60 wordnets de OMW/Cygnet contra los 30 códigos y las variantes, con versión/licencia/atribución originales;
- extraer de OPUS-100 los pares disponibles para cada idioma de origen y destino, y revisar los permisos de cada corpus constituyente;
- comprobar presencia, tamaño, licencia y contenido de cada locale de Common Voice solo si se necesita la rama de voz/OCR/ASR;
- cubrir brechas con recursos propios/encargados, especialmente cuando el material externo sea NC, no redistribuible, de bajo volumen o no represente la variante.

## 6. Siguiente paso LNG-011A.2 y criterio de cierre

Crear una fila de auditoría por cada `resourceId` concreto y un resumen por idioma, con estados separados:
`LOCALIZADO` → `LICENCIA_REVISADA` → `PERMISO_APROBADO` → `ADQUIRIDO` → `HASH_VERIFICADO` → `ESTRUCTURA_VALIDADA` → `NORMALIZADO` → `REVISADO` → `LISTO_OFFLINE`.

La tarea de mapeo de candidatos está completada parcialmente para UD 2.19 (30 idiomas listados). No se ha demostrado una sola licencia final para la cartera completa, no se ha descargado el archivo de release, ni se ha verificado checksum de datos locales. Por eso LNG-011A continúa PARCIAL y 0/30 paquetes siguen completos.

**No empezar LNG-011B con treebanks reales hasta terminar su revisión por repositorio y licencia.** Una vez aprobado el inventario detallado, descargar únicamente los componentes autorizados, calcular SHA-256 de los bytes exactos y registrar archivos/splits en el manifiesto. La interpretación LNG-012 sigue bloqueada por G-DATA-30.

## 7. Fuentes oficiales consultadas

- Universal Dependencies 2.19 — release y descarga: https://universaldependencies.org/download.html
- Universal Dependencies — lenguas y treebanks enumerados para la release 2.19: https://universaldependencies.org/languages.html
- Universal Dependencies — requisitos de archivos por treebank: https://universaldependencies.org/contributing/repository_files.html
- Universal Dependencies — política de licencias por treebank: https://universaldependencies.org/contributing/licensing.html
- Unicode CLDR 49 — release note/datos/cobertura locale: https://cldr.unicode.org/downloads/cldr-49
- Unicode CLDR — descargas: https://cldr.unicode.org/index/downloads
- Open Multilingual Wordnet — overview y estado de wordnets: https://omwn.org/
- OPUS-100 — descripción, límites y archivos: https://opus.nlpl.eu/opus-100.php
- Mozilla Common Voice — datasets, licencias y condiciones de uso: https://common-voice.github.io/common-voice-docs/en/datasets/

**Fuentes revisadas el 2026-11-30.** Los releases, los treebanks, las licencias y la disponibilidad pueden cambiar; cualquier incorporación debe fijar commit/versión inmutable, fecha y checksum antes de declararse reproducible.


## Auditoría por repositorio

La auditoría de licencias por treebank, con README/LICENSE blob SHAs, límites por idioma y derechos de fuente pendientes, está en `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`. El reconocimiento general de UD 2.19 es solo una lista de candidatos; no equivale a aprobación, descarga o paquete completo.

## 8. LNG-011B — snapshot CLDR 49 adquirido como referencia aislada (2026-11-30)

Se incorpora el contenido XML de datos CLDR 49 para los 30 códigos base de la lista y el fallback `root.xml`, con el texto completo `LICENSE`. La fuente queda fijada al commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588` del repositorio Unicode CLDR. Los 30 XML declaran `SPDX-License-Identifier: Unicode-3.0`; el archivo de licencia contiene los términos Unicode License V3 aplicables a los archivos de datos. El snapshot se ubica en `data/reference/cldr/49/`, con tamaños y SHA-256 en `MANIFEST.json`.

**Resultado:** 30/30 locales base adquiridos como datos externos de referencia; 1 fallback root; 1 licencia preservada; 32 archivos en total y 18.905.899 bytes. La verificación incluye identity del idioma, aviso SPDX, longitud exacta en UTF-8 y digest SHA-256. El script propio de repetición/verificación está en `scripts/acquire-cldr-reference-data.mjs`; usa módulos incorporados de Node, no paquetes ni programas externos.

**Clasificación obligatoria PROPIO-01:** CLDR no es software, pero los datos no fueron creados por el proyecto. Se conservan como material externo de referencia/evaluación, separados de `src/` y prohibidos en runtime. No son un recurso funcional propio, no reemplazan diccionarios/corpus/gold ni cubren todas las variantes. No contar estos 30 archivos como 30 paquetes lingüísticos completos.

**Conteo global sin cambios:** paquetes completos propios/aprobados 0/30; corpus gold propios incorporados 0; G-DATA-30 BLOQUEADA. El próximo trabajo es crear/encargar corpus y recursos originales con derechos del proyecto, anotación revisada y verificación, idioma por idioma.

Detalle técnico y manifiesto: `docs/CLDR49_DATOS_REFERENCIA_30_IDIOMAS.md` y `data/reference/cldr/49/MANIFEST.json`.

## 9. LNG-011B.6 — archivos regionales CLDR 49 adquiridos

Además de los 30 XML base registrados en la sección 8, se incorporaron 29 archivos regionales/script con contenido propio para 18 grupos del catálogo, 6.140.835 bytes. Se mantienen bajo `data/reference/cldr/49/common/main/`, con metadatos por archivo en `VARIANT_MANIFEST.json`, hashes SHA-256 y verificación en `npm --prefix 1 run verify:cldr-variant-reference`.

El árbol de la fuente fijada contiene 59 etiquetas con XML de contenido (30 bases +29 regionales), 34 XML de identidad solamente y 4 tags sin archivo directo. Las 34 plantillas y los 4 alias no se computan como datos regionales adquiridos. Ver el análisis y el listado por idioma en `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`.

Esta subcapa sigue siendo CLDR externo autorizado para referencia/evaluación. No equivale a recursos propios ni añade léxicos, corpus, gramáticas, treebanks o gold. El contador de paquetes funcionales propios se mantiene en 0/30 y G-DATA-30 sigue BLOQUEADA.

## 10. LNG-011B.7 — datos suplementarios CLDR 49

Se adquirieron 7 recursos XML oficiales de `common/supplemental/` desde el commit fijado: `likelySubtags.xml`, `supplementalMetadata.xml`, `dayPeriods.xml`, `grammaticalFeatures.xml`, `numberingSystems.xml`, `ordinals.xml` y `plurals.xml`. Tamaño total 1.244.989 bytes; licencia global Unicode-3.0 preservada. Manifiesto y SHA-256: `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`; comando de comprobación offline: `npm --prefix 1 run verify:cldr-supplemental-reference`.

Estos datos ayudan a resolver aliases, likely-subtags y convenciones de locale. No equivalen a corpora, diccionarios, paradigmas, treebanks o gold, ni cambian el conteo de paquetes propios completos.

## 11. LNG-011B.8 — resolución de aliases e herencia de cuatro locales

Se inspeccionaron likelySubtags.xml y supplementalMetadata.xml del commit fijado para los cuatro tags sin archivo directo. Mapeos: zh-CN → zh_Hans_CN; zh-TW → zh_Hant_TW; zh-HK → zh_Hant_HK; no-NO → no_Latn_NO. Los XML de zh_Hans_CN, zh_Hans, zh_Hant_TW, nb_NO y nn_NO solo declaran identidad; zh.xml, zh_Hant.xml, zh_Hant_HK.xml y no.xml contienen datos de locale. No se crea contenido regional ficticio.

Auditoría: `npm --prefix 1 run audit:cldr-locale-aliases`; prueba `tests/cldr-locale-aliases.test.mjs`; detalle `docs/CLDR49_ALIAS_HERENCIA_4_ETIQUETAS.md`. La ejecución CI sigue pendiente de confirmación; la clasificación no cambia los paquetes propios aprobados.

## 12. LNG-011B.9 — conjunto suplementario CLDR 49 completo

La carpeta de datos de referencia conserva ahora los 20 XML suplementarios del release fijado (2.231.696 bytes), no solo la selección inicial de 7. El manifiesto individualiza cada archivo y su SHA-256; el comando offline `npm --prefix 1 run verify:cldr-supplemental-reference` valida 20/20, la estructura y la licencia global Unicode-3.0. Las familias incluyen alias y probable subtags, reglas de plural/ordinal, idioma matching/grupos, character fallback, unidades, subdivisiones, calendarios/semana/moneda/territorio y zonas horarias.

Es referencia externa, no recursos funcionales propios ni corpus literarios. No cambia 0/30.

## 13. LNG-011B.10 — Unicode Character Database 18.0.0

Se incorporó un subconjunto curado de 28 archivos UCD 18.0.0, 10.214.045 bytes, fijado al commit `013a5971c6dd7b2129a4048a58a0db38d289f2dd` de `unicode-org/unicodetools`. Manifiesto y hashes: `data/reference/ucd/18.0.0/MANIFEST.json`; licencia Unicode License V3 preservada; verificación offline `npm --prefix 1 run verify:ucd-reference`; detalle `docs/UCD18_REFERENCIA_ADQUIRIDA.md`.

Aporta propiedades Unicode de escrituras, caracteres, normalización, widths, bidi, shaping árabe, break properties y conformidad de grafemas/palabras/oraciones. No es un conjunto de diccionarios ni corpus lingüísticos y no permite identificar automáticamente un idioma natural. No cuenta como paquete propio ni como sustituto de las 14 familias de adquisición.

## 14. Actualización UCD 18.0 — LineBreakTest

Se añadió `auxiliary/LineBreakTest.txt` al snapshot fijado. El total sube a 29 archivos / 13.392.795 bytes. La muestra cubre las pruebas de conformance de grafemas, palabras, oraciones y saltos de línea. `BidiTest.txt` sigue pendiente y no se cuenta; las tablas bidi de propiedades sí están en la selección. Todo el snapshot UCD permanece externo/reference-only.
