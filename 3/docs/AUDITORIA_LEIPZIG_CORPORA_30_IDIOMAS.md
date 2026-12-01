# Auditoría de Leipzig Corpora Collection para los 30 idiomas — LNG-011A.3

**Fecha de consulta:** 2026-11-30  
**Área:** 3 — evaluación de fuentes y evidencia  
**Estado:** candidato externo para evaluación de oración/forma léxica; no adquisición.  
**Fuentes consultadas:** catálogo oficial de Leipzig Corpora Collection, FAQ oficial de Deutscher Wortschatz y metadatos de catálogo de datos danés.

## 1. Cobertura catalográfica

La lista oficial de idiomas de Leipzig Corpora Collection contiene entradas correspondientes a los 30 idiomas objetivo del proyecto:

en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta.

Esto es presencia en el selector/listado de idiomas, no confirmación de que exista para cada código una descarga concreta, versión actual, género, tamaño o variante adecuada. Para cada idioma hay que seleccionar el corpus exacto y revisar el nombre codificado, locale/región, género, período, volumen y formato antes de considerarlo candidato específico.

## 2. Naturaleza de los datos y límite estructural

La FAQ oficial explica que la colección recoge documentos disponibles en Internet, los procesa y divide los textos en oraciones, que luego se ordenan aleatoriamente. La colección indica que no conserva ni distribuye los documentos completos subyacentes. Los nombres de corpus codifican idioma, género y período, con ejemplos como news, web y Wikipedia.

**Consecuencia:** Leipzig puede ser candidato para:
- ejemplos de oraciones auténticas;
- frecuencias y coocurrencias léxicas;
- muestras por género/periodo cuando la ficha lo indique;
- evaluación externa de fenómenos locales de oración, bajo licencia confirmada.

No es adecuado por sí solo para:
- narrativa o libros completos;
- continuidad entre párrafos/capítulos;
- estructura documental y splits independientes por documento;
- gold morfosintáctico adjudicado, salvo que una descarga concreta aporte anotación explícita;
- inferir representatividad de variantes regionales por el mero código de idioma.

No reconstruir documentos originales a partir de oraciones barajadas ni atribuir autoría/contexto que la colección no exponga.

## 3. Derechos y licencias: pendiente de aclaración por recurso

La FAQ oficial declara que el material subyacente procede de fuentes web sujetas a copyright y que la estructura documental se destruye precisamente para evitar distribuir textos completos. Un catálogo de datos público danés registra CC BY-NC 4.0 para la colección, pero el propio registro remite a los términos del proveedor y distingue el uso por interfaz de las descargas. La página oficial de uso no pudo consultarse directamente en esta auditoría por protección anti-bot.

Por ello **no se declara una licencia única confirmada para todos los corpus ni se aprueba incorporación**. Para cada descarga se debe archivar:
1. ficha oficial exacta y corpus name;
2. versión/fecha de descarga y formato;
3. licencia y términos vigentes aplicables a esa descarga;
4. confirmación de uso comercial/no comercial y de redistribución/almacenamiento;
5. procedencia y condiciones del material fuente;
6. finalidad de evaluación y política de retención.

Hasta resolver los términos por descarga, estado `blocked-terms-review`. No descargar ni copiar a `own-language-packs`.

## 4. Decisión por idioma

| Código | Idioma | Presencia en listado | Decisión provisional |
|---|---|---|---|
| en | Inglés | Sí | Candidato de oración; seleccionar corpus/variante/género |
| zh | Chino | Sí | Separar mandarín, cantonés y scripts; no asumir zh-Hans/zh-Hant |
| es | Español | Sí | Separar regiones y género |
| fr | Francés | Sí | Separar regiones y género |
| de | Alemán | Sí | Revisar Alemania/Austria/Suiza |
| ru | Ruso | Sí | Revisar región y período |
| ja | Japonés | Sí | Revisar género, mezcla de scripts y periodo |
| pt | Portugués | Sí | Separar pt-BR/pt-PT |
| it | Italiano | Sí | Revisar región y género |
| ar | Árabe | Sí | Separar MSA y dialectos |
| ko | Coreano | Sí | Revisar región y registro |
| nl | Neerlandés | Sí | Distinguir nl-NL/nl-BE |
| hi | Hindi | Sí | Revisar India/región y escritura |
| bn | Bengalí | Sí | Distinguir Bangladesh/India |
| ur | Urdu | Sí | Revisar región, script y registro |
| tr | Turco | Sí | Revisar región y género |
| pl | Polaco | Sí | Revisar periodo y género |
| sv | Sueco | Sí | Distinguir Suecia/Finlandia |
| fa | Persa | Sí | Distinguir Irán/Dari/Tayiko; el listado incluye persa/iranian Persian |
| id | Indonesio | Sí | Revisar región y género |
| vi | Vietnamita | Sí | Revisar región y género |
| el | Griego moderno | Sí | Revisar Grecia/Chipre |
| he | Hebreo | Sí | Revisar región y período |
| uk | Ucraniano | Sí | Revisar región y período |
| ro | Rumano | Sí | Revisar Rumanía/Moldavia |
| cs | Checo | Sí | Revisar región y género |
| th | Tailandés | Sí | Revisar fuente y período |
| da | Danés | Sí | Revisar región y género |
| no | Noruego | Sí | Separar Bokmål/Nynorsk |
| ta | Tamil | Sí | Distinguir India/Sri Lanka/Singapur |

## 5. Resultado cuantitativo

- Presencia en listado: 30/30.
- Fichas de corpus concretas seleccionadas y archivadas: 0/30 en esta tanda.
- Descargas efectuadas: 0.
- Archivos inspeccionados y hashes calculados: 0.
- Derechos aprobados para el proyecto: 0.
- Paquetes propios completos: 0/30.
- G-DATA-30: BLOQUEADA.

## 6. Fuentes

- Leipzig Corpora Collection, catálogo de idiomas y estadísticas: https://cls.wortschatz-leipzig.de/en
- FAQ oficial, naturaleza de los corpus, fuentes, orden aleatorio de oraciones y ausencia de documentos completos: https://wortschatz.uni-leipzig.de/de/documentation/faq
- Registro de metadatos de datos danés, licencia declarada y remisión a términos del proveedor: https://sprogteknologi.dk/dataset/leipzig-corpora-collection

La presencia de una lengua en el catálogo no sustituye la ficha de descarga concreta ni la revisión de derechos.

## Addendum de licencia y disponibilidad — consulta 2026-11-30

La revisión ampliada del portal de estadísticas y del registro de catálogo encontró una **ambigüedad material de licencia** que obliga a no resumir todos los accesos como si tuvieran una única licencia:

- El catálogo público danés muestra CC BY-NC 4.0 para el registro del conjunto, pero su descripción cita términos del proveedor que diferencian la consulta/interfaz (CC BY-NC, con restricciones de uso automatizado/comercial) de los corpus descargables (declara CC BY).
- La página oficial de uso del proveedor no pudo leerse directamente por el desafío anti-bot; por tanto, esta auditoría no puede validar desde el texto primario actual cuál licencia acompaña a cada archivo de descarga.
- Una ficha/copia de terceros en Hugging Face declara CC BY-NC 4.0; no se usa como fuente de autoridad para resolver la discrepancia ni como canal de descarga.
- La página oficial de corpus y estadísticas sí documenta tipos de fuente y cobertura temporal: News (RSS), Newscrawl (rastreo de noticias), Web (sitios elegidos aleatoriamente) y Wikipedia (dumps). Esto permite seleccionar candidatos de género/fecha, pero no confirma una variante regional por sí sola.

**Decisión actualizada:** Leipzig permanece `candidate-external-sentence-evaluation` y `blocked-license-confirmation` hasta obtener para el archivo exacto la licencia adjunta y confirmación escrita del proveedor cuando la licencia/uso no cubra el objetivo del proyecto. No asumir CC BY ni CC BY-NC de forma global. No descargar ni redistribuir mientras el permiso aplicable no esté verificado.

Fuentes consultadas:
- Portal oficial de corpus/estadísticas: https://cls.wortschatz-leipzig.de/en?corpusLanguage=deu
- Registro de catálogo con licencia y descripción de términos: https://sprogteknologi.dk/dataset/leipzig-corpora-collection
- Formato de descarga oficial (UTF-8, archivos de oraciones, palabras, fuentes y POS opcional): https://wortschatz.informatik.uni-leipzig.de/public/documents/Format_Download_File-eng.pdf
- FAQ oficial sobre documentos completos y estructura aleatoria: https://wortschatz.uni-leipzig.de/de/documentation/faq

El formato de descarga permite listas de palabras, oraciones, fuentes y POS opcional (incluido UD17 en algunos corpus); esto no equivale a gold adjudicado ni a documentos completos.
