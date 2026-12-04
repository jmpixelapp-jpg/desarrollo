# Auditoría de procedencia, originalidad y continuidad de candidatos UD — 30 idiomas

> **HISTÓRICO / REFERENCIA-ONLY — NO EJECUTAR:** este documento conserva una búsqueda o solicitud anterior sobre recursos lingüísticos externos. Bajo `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` solo se permite consulta lícita como referencia para desarrollo independiente; no autoriza descargar, importar, copiar, analizar corpus/obras, preparar datasets, entrenar, evaluar, redistribuir ni integrar material de terceros. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha:** 2026-11-30  
**Área:** 3 — evaluación y aceptación de corpus  
**Alcance:** lectura documental de README, metadatos y descripciones de treebanks candidatos. No se descargaron archivos .conllu ni se revisaron originales fuente externos. No constituye dictamen jurídico.

## 1. Resultado ejecutivo

Los 30 candidatos seleccionados declaran `Includes text: yes`; los 30 README y LICENSE se recuperaron. Sin embargo, la inclusión de texto en el paquete no demuestra que los derechos de cada obra estén despejados, ni que el corpus preserve documentos completos, originalidad, variantes o splits disjuntos.

**Estado de aceptación:** 0/30.  
**Derechos de texto fuente revisados y aprobados:** 0/30.  
**Descargas y hashes locales:** 0.  
**Uso en evaluación de contexto largo:** no aprobado para ningún candidato hasta verificar estructura documental, continuidad y particiones.

## 2. Hallazgos concretos por idioma

| Código | Candidato | Evidencia documental observada | Riesgo / decisión provisional |
|---|---|---|---|
| en | English-EWT | 254,820 palabras/16,622 oraciones, cinco géneros web. Anotaciones/database rights CC BY-SA 4.0; textos proceden de LDC2012T13 y el README identifica porciones potencialmente © Google, Yahoo!, UPenn y autores. | **blocked-source-rights-until-audit**: revisar derechos de cada fuente; licencia de anotación no cubre automáticamente el texto. |
| zh | Chinese-GSD | README lo describe como Traditional Chinese. Google permitió retirar NC de las anotaciones, no del contenido subyacente, del que declara no ser titular. | **blocked-source-rights / variant-limited**: fuente original tradicional; no representa por sí sola chino simplificado. |
| es | Spanish-AnCora | Procede del corpus AnCora de la Universidad de Barcelona; README indica que la licencia GNU se hereda del dataset original, mientras metadatos UD declaran CC BY 4.0. | **blocked-license-provenance**: aclarar alcance de licencia original y licencia de anotaciones/textos con el proveedor. |
| fr | French-GSD | 400,399 palabras/16,341 oraciones en versión descrita. README dice que las oraciones están barajadas y no es posible conocer fuente o género por oración; parte de dev fue movida a test. | **unsuitable-for-long-context** y **blocked-split-audit**: no reconstruir continuidad ni independencia documental desde el split actual. |
| de | German-GSD | Conversión del treebank legacy de Google; parte de datos Tiger tiene permiso explícito para uso de las oraciones. README incluye también aviso general de Google sobre contenido subyacente. | **blocked-source-rights-until-audit**: separar subset Tiger con evidencia de permiso del resto y documentar titulares por texto. |
| ru | Russian-SynTagRus | Procede de SynTagRus; README distingue textos fuente anteriores a 2015 y un lote nuevo 2015–2020 revisado por el equipo RNC. Licencia declarada NC-SA 4.0. | **blocked-commercial / provenance-review**: NC y titularidad por lote deben verificarse. |
| ja | Japanese-GSD | Procede de Google Universal Dependency Treebanks v2.0; incluye aviso de que la licencia de anotación no resuelve derechos del contenido subyacente. | **blocked-source-rights-until-audit**. |
| pt | Portuguese-Bosque | Bosque/Floresta Sintá(c)tica; contiene variante europea CETEMPúblico y brasileña CETENFolha. | **split-by-variant-and-source**: no mezclar pt-PT y pt-BR en una misma cobertura gold; verificar derechos por subconjunto. |
| it | Italian-ISDT | Conversión semi-automática desde ISDT/MIDT; licencia NC-SA 3.0 declarada, pero LICENSE tiene inconsistencia interna ya registrada. | **blocked-license-conflict** hasta aclaración escrita. |
| ar | Arabic-PADT | 7,664 oraciones y 282,384 tokens; dominio principalmente newswire. Licencia de anotación CC BY-NC-SA 3.0. | **blocked-commercial / source-rights-pending**; precisar MSA/dialecto y titular del texto subyacente. |
| ko | Korean-GSD | Treebank Google Korean convertido desde colección legacy; README contiene el aviso de Google sobre derechos del texto subyacente. | **blocked-source-rights-until-audit**. |
| nl | Dutch-Alpino | Muestras de varios treebanks de Groningen. Train, dev y test incluyen material de secciones WR-P-P-H de Lassy Small. | **blocked-document-split-audit**: revisar IDs de documento; mismo conjunto de secciones aparece en varios splits. README.txt/License recuperados. |
| hi | Hindi-HDTB | Conversión automática desde Hindi Dependency Treebank; Genre news; licencia NC-SA 4.0. | **blocked-commercial / source-rights-pending**; noticias no representan diversidad literaria. |
| bn | Bengali-BRU | Genre grammar-examples. | **limited-grammar-resource**; no contar como corpus de prosa/narrativa. |
| ur | Urdu-UDTB | Conversión automática desde Urdu Dependency Treebank; Genre news; licencia NC-SA 4.0. | **blocked-commercial / source-rights-pending**; verificar escritura Nastaliq y procedencia. |
| tr | Turkish-IMST | Conversión semi-automática desde IMST; Genre nonfiction/news; conflicto README NC-SA 4.0 frente a LICENSE NC-SA 3.0. | **blocked-license-conflict** y revisar derechos del treebank base. |
| pl | Polish-PDB | 22,152 oraciones/350K tokens; mezcla Polish National Corpus, Europarl, DGT Translation Memory, OPUS y Pelcra, entre otras fuentes. División descrita como generalmente aleatoria, con alineación de frases/splits respecto a LFG-UD. | **blocked-source-origin-and-split-audit**: identificar fuente, original/traducción y derechos por documento; no asumir split documental disjunto. |
| sv | Swedish-Talbanken | Basado en Talbanken de Lund, década de 1970; aprox. 95K tokens en textos informativos como manuales, folletos y prensa. | **historical-register-review**: validar vigencia/representatividad y derechos de texto. |
| fa | Persian-PerDT | PerUDT convertido desde Persian Dependency Treebank; README agradece ayuda con copyright del material. | **rights-evidence-pending**: obtener y archivar la autorización concreta, no inferirla del agradecimiento. |
| id | Indonesian-GSD | Procede del treebank Google legacy; README incluye campo adicional `text_en` generado con Google Translate para oraciones indonesias. | **blocked-source-rights-until-audit**; `text_en` no es texto original inglés ni evidencia de corpus monolingüe inglés. |
| vi | Vietnamese-VTB | Conversión de treebank constituyente del proyecto VLSP. | **source-rights-pending**: localizar condiciones del proyecto y titulares de textos. |
| el | Greek-GUD | Genre grammar-examples; recurso de anotación morfológica y sintáctica. | **limited-grammar-resource**; no corpus literario amplio. |
| he | Hebrew-HTB | 6,216 oraciones, 115,535 tokens; tomadas del periódico Ha'aretz; licencia NC-SA 4.0. | **blocked-commercial / source-rights-pending**; periódico y derechos del texto deben verificarse. |
| uk | Ukrainian-IU | Licencia NC-SA 4.0; README dice que algunos documentos grandes se dividen entre datasets/splits. | **blocked-document-split-audit**: no usar para test gold hasta demostrar separación por documento fuente. |
| ro | Romanian-RRT | Basado en RoTb y UAIC-RoTb; incluye FrameNet translations; split aleatorio y pseudo-documentos distribuidos entre train/dev/test. | **blocked-split-and-origin-audit**: traducciones deben etiquetarse; reconstruir identidad de documento y descartar fuga entre splits. |
| cs | Czech-CAC | Artículos mayormente íntegros de prensa, revistas y otras fuentes administrativas, periodísticas y científicas; corpus base distribuido por LDC. | **candidate-for-deeper-rights-review**: potencialmente útil para documento completo; verificar permisos LDC/titulares y splits por ID de documento. |
| th | Thai-TUD | Texto aleatoriamente muestreado de Thai National Corpus y Wikipedia; README dice que son oraciones barajadas, no documentos completos. | **unsuitable-for-long-context**; útil solo para evaluación sintáctica acotada, sujeto a derechos y splits. |
| da | Danish-DDT | Conversión de Danish Dependency Treebank/PAROLE-DK; README declara GPL v2 OR CC BY-SA 4.0 y archiva permiso de doble licencia del autor. | **rights-evidence-to-archive**: conservar permiso original y revisar alcance de licencia por contenido. |
| no | Norwegian-Bokmaal | Basado en Bokmål del Norwegian Dependency Treebank; README indica que los splits preservan textos contiguos y equilibran géneros; alineado a originales. | **candidate-for-deeper-document-review**: buen indicio estructural, pero faltan derechos, tamaños por documento y verificación de fuente. |
| ta | Tamil-TTB | Genre news; licencia NC-SA 3.0; conversión de Tamil Dependency Treebank. | **blocked-commercial / limited-genre**; derechos del texto base y representatividad pendientes. |

## 3. Hallazgos transversales que bloquean la adquisición

### 3.1 Inclusión del texto no equivale a derechos

Aunque los 30 README declaran `Includes text: yes`, algunos documentos describen expresamente que la licencia abierta se aplica a anotaciones/database rights y no al contenido original. El caso de English-EWT detalla posibles titulares de copyright de las fuentes. Las colecciones derivadas de Google contienen un aviso similar: Google declara no poseer el contenido subyacente y reconoce que parte podría estar protegida por copyright.

### 3.2 Los splits UD no garantizan separación documental

- French-GSD y Thai-TUD declaran oraciones barajadas; no preservan documentos completos.
- Ukrainian-IU indica que algunos documentos grandes se dividen entre datasets.
- Romanian-RRT describe pseudo-documentos distribuidos entre splits.
- Dutch-Alpino reutiliza material de secciones Lassy Small en train/dev/test; comprobar IDs originales.
- Polish-PDB tiene partición aleatoria y coordinación con LFG-UD; comprobar duplicados y documento fuente.

Estos recursos no pueden alimentar evaluación de continuidad o interpretación de largo alcance hasta demostrar separación por documento y ausencia de fuga.

### 3.3 Traducciones y transformaciones

- Chinese-GSDSimp se deriva automáticamente del Chinese-GSD tradicional: no es una fuente independiente originalmente escrita en simplificado.
- Portuguese-Bosque mezcla dos variantes; deben crearse subinventarios pt-PT y pt-BR.
- Polish-PDB y Romanian-RRT incluyen fuentes paralelas/traducidas; cada documento debe llevar `sourceOrigin` (original, traducción humana, traducción automática, adaptación o desconocido).
- Indonesian-GSD contiene un campo `text_en` generado por Google Translate; no usarlo como inglés original.

## 4. Reglas de decisión

1. No descargar ni integrar un candidato si la licencia de anotación y los derechos del texto fuente no están separados y resueltos.
2. Para uso comercial, excluir provisionalmente las licencias NC salvo permiso comercial alternativo documentado.
3. Para interpretación de contexto largo, exigir documentos completos, identidad de fuente y splits disjuntos por documento; frases barajadas solo sirven para tareas locales.
4. Para evaluación de idioma/variante, no aceptar traducciones ni conversiones de script como evidencia de texto originalmente producido en esa variante.
5. Guardar evidencia de permiso, atribución, licencias, origen y retención fuera de repositorios públicos cuando corresponda.
6. Los treebanks externos solo pueden ser candidatos a evaluación aislada. No reemplazan paquetes propios creados por el equipo o encargados con derechos a favor del proyecto exigidos por Área 1.

## 5. Próxima secuencia

1. Priorizar candidatos con mejor integridad documental: Norwegian-Bokmaal, Czech-CAC, Portuguese-Bosque (subconjuntos), Spanish-AnCora y Swedish-Talbanken; esto solo establece orden de revisión, no aprobación.
2. Solicitar/recuperar evidencia legal original de English-EWT, AnCora, fuentes Google legacy, Bosque, CAC, VLSP, NDT y otros proveedores.
3. Resolver conflictos Italian-ISDT y Turkish-IMST.
4. Reconstituir identidad documental y splits de Dutch-Alpino, Polish-PDB, Romanian-RRT y Ukrainian-IU.
5. Excluir French-GSD y Thai-TUD de pruebas de continuidad/contexto largo mientras sigan sentence-shuffled.
6. Acordar con Área 1 los campos `sourceOrigin`, titular vs proveedor, custodia, adjudicación y estado de extracción.
7. Mantener el piloto de corpus propios en 0/30 hasta recibir paquetes locales con derechos documentados.

## 6. Referencias primarias

- UD Languages/treebanks 2.19: https://universaldependencies.org/languages.html
- UD repository files y significado de Includes text: https://universaldependencies.org/contributing/repository_files.html
- UD licensing: https://universaldependencies.org/contributing/licensing.html
- English-EWT README: https://github.com/UniversalDependencies/UD_English-EWT
- Chinese-GSD README: https://github.com/UniversalDependencies/UD_Chinese-GSD
- French-GSD README (sentence shuffle): https://github.com/UniversalDependencies/UD_French-GSD
- Chinese-GSDSimp (conversión de tradicional): https://universaldependencies.org/treebanks/zh_gsdsimp/
- Dutch-Alpino README.txt: https://github.com/UniversalDependencies/UD_Dutch-Alpino
- Thai-TUD README: https://github.com/UniversalDependencies/UD_Thai-TUD
- Ukrainian-IU README: https://github.com/UniversalDependencies/UD_Ukrainian-IU
- Romanian-RRT README: https://github.com/UniversalDependencies/UD_Romanian-RRT
- Spanish-AnCora README: https://github.com/UniversalDependencies/UD_Spanish-AnCora
