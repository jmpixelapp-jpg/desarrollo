# Selección preliminar y auditoría README de treebanks UD para 30 idiomas

**Fecha:** 2026-11-30  
**Propósito:** pasar del catálogo general a una lista de candidatos concretos por idioma y comprobar los metadatos de licencia publicados en README.  
**Estado global:** 29 README y 29 LICENSE.txt recuperados; 1 repositorio con recuperación pendiente; ninguna descarga ni admisión jurídica.

## 1. Criterio y alcance

Se seleccionó un treebank que aparece en la columna oficial “Treebanks in UD 2.19” para cada idioma objetivo. Se recuperó README.md directamente de 29 repositorios oficiales de UniversalDependencies y se leyó el campo License y, cuando estaba presente, Genre. Para Dutch-Alpino el repositorio aparece en el índice oficial, pero la recuperación del README falló; no se infiere licencia.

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
| nl | Neerlandés | Alpino | https://github.com/UniversalDependencies/UD_Dutch-Alpino | No verificado | No verificado | Repo localizado; README no recuperado; bloqueado |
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

**Conteo:** README recuperados 29/30; LICENSE.txt recuperados 29/30. **Sin archivos verificados:** Dutch-Alpino (repo localizado, pero lectura de README/LICENSE devolvió 404). Los repositorios listados son puntos de partida, no autorización ni evidencia de descarga.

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
1. Confirmar consistencia entre README y LICENSE.txt (29/30 ya recuperados; Dutch-Alpino pendiente). Resolver los conflictos de Italian-ISDT y Turkish-IMST con sus titulares.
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
- README con License recuperado: 29/30.
- README/License no verificado: 1 (Dutch-Alpino).
- Candidatos con NC detectados en README: 10.
- LICENSE.txt recuperados/revisados: 29/30.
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
