# Selección preliminar y auditoría README de treebanks UD para 30 idiomas

> **REGISTRO HISTÓRICO DE CANDIDATOS — NO ES APROBACIÓN NI PROHIBICIÓN GENERAL:** este documento conserva la selección preliminar y la revisión de metadatos de UD realizada el 2026-11-30. La restricción general `reference-only` que se aplicó después fue corregida por la autorización reafirmada el 2026-12-06. Cada treebank/release puede considerarse para adquisición y uso como dato de desarrollo, entrenamiento, calibración, regresión o evaluación únicamente después de revisar licencia de anotaciones, derechos de textos subyacentes, condiciones de acceso, privacidad, procedencia, variantes y finalidad. Esta ficha no aprueba automáticamente ningún candidato. Consultar [política vigente de corpus externos](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md) y [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).


**Fecha:** 2026-11-30  
**Propósito:** pasar del catálogo general a una lista de candidatos concretos por idioma y comprobar los metadatos de licencia publicados en README.  
**Estado global:** 30 README y 30 LICENSE.txt recuperados; ninguna descarga ni admisión jurídica.

## 1. Criterio y alcance

Se seleccionó un treebank que aparece en la columna oficial “Treebanks in UD 2.19” para cada idioma objetivo. Se recuperaron README.md/README.txt de los 30 repositorios oficiales de UniversalDependencies y se leyeron los campos License, Includes text y Genre cuando estaban presentes. Dutch-Alpino se recupera mediante README.txt (no README.md); su licencia CC BY-SA 4.0 y su campo Includes text: yes están verificados.

**Importante:** este trabajo solo verifica los metadatos declarados en README. No sustituye la lectura del LICENSE.txt, las condiciones del release ni los derechos de cada texto fuente. El propio proyecto UD advierte que la licencia puede cubrir anotaciones y no los textos originales; las licencias varían por treebank. No se ha descargado corpus ni se ha comprobado hash de contenido.

## 2. Matriz de candidatos y metadatos observados

| Código | Idioma | Treebank | Repositorio | License declarada en README | Genre declarado | Resultado |
|---|---|---|---|---|---|---|
| en | Inglés | EWT | https://github.com/UniversalDependencies/UD_English-EWT | CC BY-SA 4.0 | No extraído en este resumen | README verificado |
| zh | Chino mandarín | GSD | https://github.com/UniversalDependencies/UD_Chinese-GSD | CC BY-SA 4.0 | wiki | README verificado; verificar mandarín y script |
| es | Español | AnCora | https://github.com/UniversalDependencies/UD_Spanish-AnCora | CC BY 4.0 | news | README verificado |
| fr | Francés | GSD | https://github.com/UniversalDependencies/UD_French-GSD | CC BY-SA 4.0 | blog, news, reviews, wiki | README verificado |
| de | Alemán | GSD | https://github.com/UniversalDependencies/UD_German-GSD | CC BY-SA 4.0 | news, reviews, wiki | README verificado |
| ru | Ruso | SynTagRus | https://github.com/UniversalDependencies/UD_Russian-SynTagRus | CC BY-NC-SA 4.0 | news, nonfiction, fiction | README verificado; NC bloquea uso comercial |
| ja | Japonés | GSD | https://github.com/UniversalDependencies/UD_Japanese-GSD | CC BY-SA 4.0 | news, blog | README verificado |
| pt | Portugués | Bosque | https://github.com/UniversalDependencies/UD_Portuguese-Bosque | CC BY-SA 4.0 | news | README verificado; variante por confirmar |
| it | Italiano | ISDT | https://github.com/UniversalDependencies/UD_Italian-ISDT | CC BY-NC-SA 3.0 | legal, news, wiki | README verificado; NC bloquea uso comercial |
| ar | Árabe | PADT | https://github.com/UniversalDependencies/UD_Arabic-PADT | CC BY-NC-SA 3.0 | news | README verificado; MSA/dialecto y NC |
| ko | Coreano | GSD | https://github.com/UniversalDependencies/UD_Korean-GSD | CC BY-SA 4.0 | news, blog | README verificado |
| nl | Neerlandés | Alpino | https://github.com/UniversalDependencies/UD_Dutch-Alpino | CC BY-SA 4.0 | news | README.txt y LICENSE.txt verificados; Includes text: yes |
| hi | Hindi | HDTB | https://github.com/UniversalDependencies/UD_Hindi-HDTB | CC BY-NC-SA 4.0 | news | README verificado; NC bloquea uso comercial |
| bn | Bengalí | BRU | https://github.com/UniversalDependencies/UD_Bengali-BRU | CC BY-SA 4.0 | grammar-examples | README verificado; no corpus de prosa |
| ur | Urdu | UDTB | https://github.com/UniversalDependencies/UD_Urdu-UDTB | CC BY-NC-SA 4.0 | news | README verificado; NC bloquea uso comercial |
| tr | Turco | IMST | https://github.com/UniversalDependencies/UD_Turkish-IMST | CC BY-NC-SA 4.0 | nonfiction, news | README verificado; NC bloquea uso comercial |
| pl | Polaco | PDB | https://github.com/UniversalDependencies/UD_Polish-PDB | CC BY-NC-SA 4.0 | fiction, nonfiction, news | README verificado; NC bloquea uso comercial |
| sv | Sueco | Talbanken | https://github.com/UniversalDependencies/UD_Swedish-Talbanken | CC BY-SA 4.0 | news, nonfiction | README verificado |
| fa | Persa | PerDT | https://github.com/UniversalDependencies/UD_Persian-PerDT | CC BY-SA 4.0 | news, fiction, nonfiction, academic, web, blog | README verificado; revisar persa/dari/tayiko |
| id | Indonesio | GSD | https://github.com/UniversalDependencies/UD_Indonesian-GSD | CC BY-SA 4.0 | news, blog | README verificado |
| vi | Vietnamita | VTB | https://github.com/UniversalDependencies/UD_Vietnamese-VTB | CC BY-SA 4.0 | news | README verificado |
| el | Griego | GUD | https://github.com/UniversalDependencies/UD_Greek-GUD | CC BY-SA 4.0 | grammar-examples | README verificado; no corpus de prosa |
| he | Hebreo | HTB | https://github.com/UniversalDependencies/UD_Hebrew-HTB | CC BY-NC-SA 4.0 | news | README verificado; NC bloquea uso comercial |
| uk | Ucraniano | IU | https://github.com/UniversalDependencies/UD_Ukrainian-IU | CC BY-NC-SA 4.0 | blog, email, fiction, grammar-examples, legal, news, reviews, social, web, wiki | README verificado; NC bloquea uso comercial |
| ro | Rumano | RRT | https://github.com/UniversalDependencies/UD_Romanian-RRT | CC BY-SA 4.0 | wiki, legal, news, fiction, medical, nonfiction, academic | README verificado |
| cs | Checo | CAC | https://github.com/UniversalDependencies/UD_Czech-CAC | CC BY-SA 4.0 | news, nonfiction, legal, reviews, academic | README verificado |
| th | Tailandés | TUD | https://github.com/UniversalDependencies/UD_Thai-TUD | CC BY-SA 4.0 | wiki, news, fiction, nonfiction, academic, legal | README verificado |
| da | Danés | DDT | https://github.com/UniversalDependencies/UD_Danish-DDT | CC BY-SA 4.0 | news, fiction, spoken, nonfiction | README verificado |
| no | Noruego | Bokmaal | https://github.com/UniversalDependencies/UD_Norwegian-Bokmaal | CC BY-SA 4.0 | news, blog, nonfiction | README verificado; Bokmål |
| ta | Tamil | TTB | https://github.com/UniversalDependencies/UD_Tamil-TTB | CC BY-NC-SA 3.0 | news | README verificado; NC bloquea uso comercial |

**Conteo corregido:** README recuperados 30/30 (29 README.md y 1 README.txt); LICENSE.txt recuperados 30/30. No queda repositorio sin archivos verificados. Los repositorios listados son puntos de partida, no autorización ni evidencia de descarga.

## 3. Hallazgos de licencias

- Se recuperaron 29 LICENSE.txt. Sus textos respaldan en general las declaraciones de README, pero se detectaron discrepancias importantes en Italian-ISDT y Turkish-IMST que impiden aprobarlos hasta aclaración escrita de los titulares.
- Candidatos con cláusula NC declarada en README: ru, it, ar, hi, ur, tr, pl, he, uk y ta. Italian-ISDT y Turkish-IMST quedan además bloqueados por conflicto de licencia entre README y LICENSE.txt. Estos quedan bloqueados para cualquier uso comercial bajo esa licencia, salvo autorización alternativa válida del titular. No son automáticamente rechazados para investigación no comercial; deben verificarse finalidad, atribución y ShareAlike.
- Italian-ISDT: README declara CC BY-NC-SA 3.0 y la cabecera de LICENSE.txt también lo anuncia, pero el mismo archivo incorpora después el texto legal CC BY-SA 3.0 sin NC. Esta inconsistencia interna requiere aclaración; estado blocked-license-conflict.
- Turkish-IMST: README declara CC BY-NC-SA 4.0, mientras LICENSE.txt dice expresamente CC BY-NC-SA 3.0. No asumir que una versión reemplaza a la otra; estado blocked-license-conflict.
- Turkish-IMST LICENSE identifica una derivación de IMST/MST y pide citar los trabajos académicos; la cadena de derechos del corpus base aún debe revisarse.
- Italian-ISDT LICENSE declara uso para fines de investigación; no asumir que investigación equivale a cualquier uso no comercial o que permite redistribución en el producto.
- La licencia CC BY-SA o CC BY de anotaciones no acredita por sí misma que el treebank incluya derechos de reproducción sobre los textos fuente.
- Bengali-BRU y Greek-GUD declaran género grammar-examples; son recursos útiles para fenómenos acotados, pero no representan por sí solos prosa literaria o narrativa.
- Tamil-TTB declara solo news en la ficha README consultada; no acredita diversidad de géneros.
- Russian-SynTagRus, Italian-ISDT, Arabic-PADT, Hindi-HDTB, Urdu-UDTB, Turkish-IMST, Polish-PDB, Hebrew-HTB, Ukrainian-IU y Tamil-TTB presentan NC en su campo License.
- La existencia de un treebank no certifica variantes: zh requiere revisar Mandarin/Hans/Hant frente a Cantonese/Yue; ar MSA frente a dialectos; fa Persian/Dari/Tajik; pt-BR/pt-PT; no Bokmål/Nynorsk.

## 4. Adecuación al objetivo del Motor Literario

UD es un recurso anotado para morfología y sintaxis. Puede ser útil para evaluación lingüística delimitada, pero no sustituye corpus originales completos de narrativa, diálogo, poesía, ensayo y no ficción. Si las frases están muestreadas/barajadas, no son válidas para evaluar continuidad, voz autoral, trama o correferencia de largo alcance. La etiqueta Genre se registra como declaración del README, no como verificación independiente.

Los candidatos de esta tabla no se integran a los paquetes funcionales propios. El intake de Área 1 exige material creado por el equipo o encargado con derechos documentados a favor del proyecto.

## 5. Próximos controles por repositorio

Para cada candidato:
1. Confirmar consistencia entre README y LICENSE.txt (30/30 recuperados). Resolver los conflictos de Italian-ISDT y Turkish-IMST con sus titulares.
2. Revisar Summary/Introduction/Structure/Data Split/Source/Copyright del README completo.
3. Identificar quién tiene derechos sobre anotaciones y quién sobre el texto original.
4. Confirmar si los documentos son completos, fragmentos o frases barajadas.
5. Confirmar origen, periodo, idioma original, variante, script, género, tamaño y particiones.
6. Comprobar si test está separado por documento y si hay duplicados entre splits.
7. Resolver uso comercial/no comercial, atribución, ShareAlike, privacidad y retirada.
8. Asignar decisión por recurso: external-evaluation-eligible, blocked-rights, blocked-provenance, unsuitable-for-long-context o rejected.
9. Solo tras autorización del uso concreto, descargar un recurso aislado y registrar release, URL, fecha, tamaño y SHA-256.

## 6. Decisión y estado real

- Candidatos treebank seleccionados nominalmente: 30.
- README con License recuperado: 30/30.
- README/License no verificado: 0.
- Candidatos con NC detectados en README: 10.
- LICENSE.txt recuperados/revisados: 30/30.
- Derechos de texto subyacente acreditados: 0.
- Descargas realizadas: 0.
- Hashes locales: 0.
- Treebanks admitidos para evaluación: 0.
- Paquetes propios READY_OFFLINE Área 1: 0/30.
- Corpus reales completos acreditados Área 3: 0/30.

## 7. Fuentes y referencias

- Índice UD 2.19 con treebanks por idioma: https://universaldependencies.org/languages.html
- Descarga y versión UD 2.19: https://universaldependencies.org/download.html
- Política oficial de licencias: https://universaldependencies.org/contributing/licensing.html
- Repositorios de datos oficiales: https://github.com/UniversalDependencies
- Intake propio Área 1: 1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md
- Puente de evidencia Área 1 → Área 3: 3/docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md


## 8. Addendum: campo oficial Includes text y corrección Dutch-Alpino — 2026-11-30

Se volvió a consultar directamente cada repositorio seleccionado, probando README.md y, cuando no existe, README.txt; también se recuperó LICENSE.txt (o el archivo LICENSE si correspondía). **Resultado: 30/30 README y 30/30 archivos de licencia recuperados.** Dutch-Alpino sí existe y su README es README.txt; la anotación anterior de 29/30 era un falso negativo causado por asumir el nombre README.md.

El campo de metadatos `Includes text` declara `yes` en los 30 candidatos seleccionados. Esto significa que el paquete declara incluir texto además de anotaciones; **no** significa que el distribuidor tenga derechos para cualquier reutilización, que el texto fuente esté bajo la misma licencia que las anotaciones, que todos los documentos estén completos, ni que el corpus sea apto para uso comercial o para el Motor Literario.

### Hallazgos de procedencia/variante que cambian la selección

- **zh — Chinese-GSD:** el README describe el recurso como Traditional Chinese. No cubre por sí solo la variante simplificada.
- **zh — Chinese-GSDSimp (candidato adicional, no sustituto de GSD):** la ficha oficial lo describe como versión simplificada derivada automáticamente del conjunto GSD tradicional mediante OpenCC y correcciones manuales. Por tanto, no cuenta como muestra originalmente redactada en chino simplificado. Debe tratarse como transformación de script de un mismo origen, no como segunda fuente independiente. Ficha: https://universaldependencies.org/treebanks/zh_gsdsimp/
- **pt — Portuguese-Bosque:** el README indica que combina variantes europea (CETEMPúblico) y brasileña (CETENFolha). Deben separarse los subconjuntos y registrar la variante por documento; no sumar todo como una sola variante homogénea.
- **en — English-EWT:** el README señala que las anotaciones/database rights tienen CC BY-SA 4.0, pero los textos subyacentes provienen de LDC2012T13 y pueden incluir porciones © Google, Yahoo!, University of Pennsylvania y autores originales. El campo Includes text: yes no resuelve los permisos de cada texto. Estado: blocked-source-rights-until-audit.
- **nl — Dutch-Alpino:** README.txt y LICENSE.txt verificados; CC BY-SA 4.0; Includes text: yes; Genre: news. El material procede de muestras de distintos treebanks de Groningen y se distribuye por train/dev/test. Ya no queda como archivo faltante.
- **bn — Bengali-BRU** y **el — Greek-GUD:** Genre grammar-examples; sirven para ejemplos gramaticales acotados, no como corpus amplio de prosa.
- **ar — Arabic-PADT:** Genre news; se necesita confirmar el alcance dialectal antes de tratarlo como representación del árabe en general.
- **ja — Japanese-GSD:** su campo Parallel no es `no` (README declara `jagsd`); mantenerlo como bandera para investigar relación con recursos paralelos antes de admitirlo como texto original independiente.
- **zh — Chinese-GSD:** su campo Parallel no es `no` (README declara `zhgsd`); mantenerlo como bandera pendiente, sin inferir la semántica del valor sin documentación del mantenedor.

### Conteo actualizado y significado

- README/README.txt recuperados: 30/30.
- LICENSE.txt recuperados: 30/30.
- Includes text declarado yes: 30/30.
- Conflictos de licencia pendientes: Italian-ISDT y Turkish-IMST (2).
- Declaración de derechos de textos subyacentes revisada y aprobada por titular: 0/30.
- Descargas: 0; hashes locales de corpus: 0; corpus admitidos: 0.
- READY_OFFLINE de paquetes propios Área 1: 0/30.

### Fuentes primarias consultadas

- UD Dutch-Alpino, README y archivos del repositorio: https://github.com/UniversalDependencies/UD_Dutch-Alpino
- UD English-EWT, resumen, copyright y procedencia: https://github.com/UniversalDependencies/UD_English-EWT
- UD Chinese-GSDSimp, conversión desde GSD tradicional: https://universaldependencies.org/treebanks/zh_gsdsimp/
- UD Languages, árbol de idiomas/treebanks 2.19: https://universaldependencies.org/languages.html
- UD Repository and Files, metadatos Includes text y licencia por treebank: https://universaldependencies.org/contributing/repository_files.html

## 9. Auditoría posterior de procedencia y continuidad

Se añadió el informe complementario `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md`. Revisa los README de los 30 candidatos para identificar fuente textual, derechos subyacentes, transformaciones, variantes y estructura de particiones.

Hallazgos bloqueantes destacados: English-EWT tiene copyright mixto de fuentes LDC; Chinese-GSD es tradicional y GSDSimp se deriva del tradicional; Spanish-AnCora remite a licencia GNU heredada del dataset original pese al metadato CC BY 4.0; French-GSD y Thai-TUD usan oraciones barajadas; Ukrainian-IU divide algunos documentos entre splits; Romanian-RRT reparte pseudo-documentos entre splits; Dutch-Alpino reutiliza material de una misma sección de fuente en varios splits; Polish-PDB combina fuentes paralelas/traducidas. Ninguno se admite hasta resolver su caso.

El campo `Includes text: yes` está presente en 30/30, pero no resuelve derechos ni continuidad. Resultado: 0 candidatos aprobados, 0 descargas, 0/30 corpus propios completos.
