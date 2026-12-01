# LNG-011A.2 — Auditoría inicial de licencias y procedencia por idioma

**Fecha de auditoría:** 2026-11-30 (hora local de proyecto)  
**Release fijada:** Universal Dependencies 2.19, tag r2.19  
**Estado:** REVISIÓN DOCUMENTAL PARCIAL; no hay recursos aprobados para incorporación.  
**Datos descargados:** 0 archivos de corpus.  
**Paquetes completos acreditados:** 0/30.

## 1. Qué se revisó y qué significan los hashes

Se leyeron README.md/README.txt y LICENSE.txt de treebanks concretos de UD 2.19 mediante referencias inmutables. Los SHA que siguen identifican los blobs de esos archivos de documentación dentro de los repositorios fuente; **no son hashes de los datos CoNLL-U**. No se descargaron, transformaron ni incorporaron archivos de datos en esta auditoría.

La licencia declarada en el repositorio UD suele cubrir el treebank o su anotación. No demuestra por sí sola que los textos subyacentes se puedan redistribuir. Algunos README citan fuentes externas (LDC, Google, corpus universitarios, libros, portales de noticias, Wikipedia, parlamentos, colecciones históricas) con derechos o condiciones distintas. Cada texto original debe revisarse separadamente.

## 2. Matriz de candidatos y huellas de metadata

| Código | Treebank/dataset candidato | Licencia declarada | SHA README o tarjeta | SHA LICENSE | Cobertura y bloqueo principal |
|---|---|---|---|---|---|
| en | UD_English-EWT | CC BY-SA 4.0 | e8ef3f8a19d61db31f5a5b523d25d15f7313bac6 | 547fb999d1fc888c7071f50a0cf6b7338eeae2fe | 254.820 palabras/16.622 frases, cinco géneros web. Texto fuente relacionado con LDC2012T13; derechos del texto aún sin confirmar. |
| zh | UD_Chinese-GSDSimp | CC BY-SA 4.0 | 5cb7d4a8446b4a167915225483aa94d187f23798 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | Chino simplificado convertido de GSD tradicional con OpenCC y correcciones manuales. Añadir fuentes separadas para tradicional y variantes regionales. |
| es | UD_Spanish-AnCora | CC BY 4.0 en campo License | 20984b16102e20e8bedd0fb2f0cfe73de399582 | 349a65a17a7259bf4897226bcc11ea74de399582 | News. **Conflicto:** README también afirma que GNU license se hereda del dataset original y remite al proveedor de Barcelona. Derechos no aprobados. |
| fr | UD_French-GSD | CC BY-SA 4.0 | 8149dea3ffa76967bae39da6a8d9357b091224b1 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | 400.399 palabras/16.341 frases, blog/news/reviews/wiki; texto legado y su origen requieren auditoría. |
| de | UD_German-GSD | CC BY-SA 4.0 | 74340b3df8bc0cdf7fd18be4b2c1d2ed7165f18f | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | News/reviews/wiki. El README señala fuentes heterogéneas y origen incompleto de parte del texto. |
| ru | UD_Russian-GSD | CC BY-SA 4.0 para UD | be76e09c992119ceff3b17395d46d5acdda2cc89 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | Wiki. La eliminación de NC se refiere a anotaciones; el README no afirma propiedad de Google sobre el contenido subyacente. Rights review pendiente. |
| ja | UD_Japanese-GSD | CC BY-SA 4.0 | 19eba1740cef9bf200b2f54c3ed537b0cd183a65 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | News/blog; proviene de Google UDT 2.0 y utiliza reglas de segmentación propias. Rights review de las fuentes originales pendiente. |
| pt | UD_Portuguese-Bosque | CC BY-SA 4.0 | 26bcaf5fb579b30f8882fabcd0c356720af63dfa | a95920ada82b1cada4a067ee02d86eb19ba5fe42 | Contiene tanto portugués europeo (CETEMPúblico) como brasileño (CETENFolha). Auditar permisos de ambas fuentes por separado. |
| it | UD_Italian-PUD | CC BY-SA 3.0 | 301b65b2a1f40e93a7fac7e4ff696870b6921190 | a0bd8baeb667daae1407869f3152489fab3001de | Solo 1.000 segmentos news/wiki; test PUD, no corpus grande. |
| ar | UD_Arabic-PUD | CC BY-SA 3.0 | 4ea76ca71d04fe03c7da6a1afa94833d837e89a7 | a0bd8baeb667daae1407869f3152489fab3001de | Solo 1.000 segmentos news/wiki; no acredita dialectos ni cobertura literaria. PADT alternativo declara NC-SA 3.0. |
| ko | UD_Korean-GSD | CC BY-SA 4.0 | 3fa8f4aedf363e4946c5d096d90400cd85ac5e8b | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | News/blog, basado en Google UDT 2.0; rights review del texto base pendiente. |
| nl | UD_Dutch-LassySmall | CC BY-SA 4.0 | 872980ccf89734b026d998bc40dad9c502cff3f6 | ac55f07a4b57a7301af36c6857b9284247eb851d | Solo sección Wikipedia; 6.641 train/350 dev/350 test. El README dice que el resto de Lassy Small no puede hacerse libremente disponible. Alpino alternativo CC BY-SA 4.0 mezcla múltiples fuentes, pendiente de derechos. |
| hi | UD_Hindi-PUD | CC BY-SA 3.0 | bd2111bfcd1163aad62e8f7f9e50d07cd9b87554 | a0bd8baeb667daae1407869f3152489fab3001de | 1.000 segmentos news/wiki; Hindi-HDTB alternativo es NC-SA 4.0 y no se considera apto para uso comercial sin permiso adicional. |
| bn | UD_Bengali-BRU | CC BY-SA 4.0 | 91cb2840efdd9ffad032a2e8e1b48e1b48cbe0103ff | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | Genre grammar-examples; volumen y representatividad no acreditados. Insuficiente como paquete completo. |
| ur | ALIF Urdu Corpus preview; UD_Urdu-UDTB como alternativa anotada | ALIF: CC BY-SA 4.0; UDTB: CC BY-NC-SA 4.0 | ALIF card commit 4b9dd7a9e67f053ca52d7dc17c5a36da1117db4a; UDTB README 7e3ad4a5e08b7800d2e291097fe4331771fa757f | UDTB LICENSE 00924fecc82c52f5eeaa75e195d3f620bf241554 | ALIF preview: 5.000 ejemplos, un solo train y 14.548.389 bytes de dataset. UDTB no se aprueba para uso comercial sin licencia adicional. Makhzan tiene 6,26M palabras y permite análisis/desarrollo, pero prohíbe republicar texto bruto; solo uso local con metadata/licencia por archivo. |
| tr | UD_Turkish-PUD | CC BY-SA 3.0 | 8b0f75dd8037aa2d265ab6618d82a537a4f47aa8 | a0bd8baeb667daae1407869f3152489fab3001de | 1.000 segmentos news/wiki; Turkish-GB alternativo CC BY-SA 4.0, pero solo ejemplos de gramática. |
| pl | UD_Polish-PUD | CC BY-SA 4.0 | 6bf62f9c8dfcdfbbe50c3cec51a09ab81bacb1a4 | 9c38083e89273466e995a1bcdd6d726d246127ec | 1.000 frases/18.384 tokens, nonfiction/news; PDB alternativo es NC-SA 4.0. |
| sv | UD_Swedish-Talbanken | CC BY-SA 4.0 | 9ef16f2d1b9c821a003b45d2a631e91090b02d39 | 4b4c655063f804ef1942ffcc3e6e36b72f6e1f6e | Aproximadamente 6.000 frases/95.000 tokens, textos informativos, libros de texto, folletos y prensa; confirmar derechos del Talbanken original. |
| fa | UD_Persian-Seraji | CC BY-SA 4.0 | a025a81d2ce5163596c3679880b177d58e88c602 | 73378577c22dc79a5e15b743dffb4081e080e233 | Géneros news, ficción, médico, legal, social, hablado y nonfiction; variantes persa iraní/afgano pendientes. |
| id | UD_Indonesian-GSD | CC BY-SA 4.0 | 526cff7f4129f65f67911555345f0788e7201cae | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | 5.598 frases/122.000 palabras, train/dev/test; source original requiere derechos. |
| vi | UD_Vietnamese-VTB | CC BY-SA 4.0 | 5877361def6537bdb9612dfd68d13141a8c348a8 | 410c7bb01820c06bc0d42b04c01687491ce2dc5c | Conversión desde treebank de constituyentes VLSP; rights review y datos de segmentación siguen pendientes. |
| el | UD_Greek-GUD | CC BY-SA 4.0 | 2b455db0fbeaa6dfc5e4118d8e2738c399f69646 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | Anotación manual morfológica/sintáctica, pero genre grammar-examples; GDT alternativo es NC-SA 3.0. Hace falta prosa real adicional. |
| he | UD_Hebrew-IAHLTwiki | CC BY-SA 4.0 | 8ce548543d70bb3b10224ae1a44f9a3a3c5e5282 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | Subconjunto público de 5.000 frases contemporáneas de Wikipedia; HTB alternativo NC-SA 4.0. |
| uk | UD_Ukrainian-ParlaMint | CC BY-SA 4.0 | 718d6b484cdee5cb41e7ebd4948aa9a4f2b73fee | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | Transcripciones parlamentarias de 2003–2022, gobierno/legal/hablado; revisar derechos de fuente oficial. |
| ro | UD_Romanian-RRT | CC BY-SA 4.0 | bf0490b8cd71028bd71e55f94ca860a7b724f8e0 | d039e64ccd10a70e4fe51d3a2007cc628553a009 | RoRefTrees, rumano estándar; literatura 1.818, ley 1.606, médico 1.210, FrameNet 1.092, académico 950, noticias 933 y otros géneros. |
| cs | UD_Czech-PUD | CC BY-SA 4.0 | 396961def6ac5506eab4ed91557b522e4d6b7d1d | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | 1.000 segmentos news/wiki; PDTC alternativo NC-SA 4.0. |
| th | UD_Thai-PUD | CC BY-SA 3.0 | b0d4ef24672a27a3dc5af821f70b608bffc7db68 | a0bd8baeb667daae1407869f3152489fab3001de | 1.000 segmentos news/wiki. TDT alternativo BY-SA 4.0 solo contiene nueve artículos políticos; aun PUD no aporta suficiente segmentación tailandesa. |
| da | UD_Danish-DDT | CC BY-SA 4.0 | a8e2119893e13e530e4593d9828f182d8661a073 | 410c7bb01820c06bc0d42b04c01687491ce2dc5c | 5.512 frases/100.000 palabras; fuente PAROLE-DK/Danish Society for Language and Literature; validar derechos originales. |
| no | UD_Norwegian-Bokmaal + UD_Norwegian-Nynorsk | CC BY-SA 4.0 ambos | Bokmål fd1a089f7635de76b4fd6486dc7a29f43c3d6a; Nynorsk f16f650b520f1e8d47fb39ee0c8813d309208423 | LICENSE Bokmål/Nynorsk 560e718a4ebc6a21bfc256e8aee096c11da7d942 | Mantener ambas variantes separadas; Nynorsk procede de NDT y declara unos 300.000 tokens en el conjunto base; confirmar volumen exacto de release. |
| ta | UD_Tamil-MWTT | CC BY-SA 4.0 | ef07f3d772d43b2a742b0a3b0ffa494d6dc644a8 | 9af2e0b2f73cf29fe1e6d6e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b | 536 frases, todas en test; basadas principalmente en A Grammar of Modern Tamil con permiso indicado en README. Tamil-TTB alternativo NC-SA 3.0. |

## 3. Lectura de licencias y adecuación

1. CC BY y CC BY-SA no son aprobaciones automáticas. Se deben revisar atribución, compartir adaptaciones, si la incorporación a un producto cerrado sería compatible, la redistribución del dataset y los derechos del texto original. Esta auditoría no da asesoría legal ni aprueba el uso.
2. AnCora tiene una discrepancia interna entre su campo License y el texto del README que hereda GNU del recurso original; queda bloqueado hasta aclararlo con proveedores.
3. Algunos repositorios tienen licencia NC en alternativas (Urdu UDTB, Hindi HDTB, Arabic PADT, Italian ISDT, Russian SynTagRus, Polish PDB, Greek GDT, Hebrew HTB, Ukrainian IU, Czech PDTC, Tamil TTB). No incorporarlos a producto comercial sin permiso adicional por escrito.
4. Los PUD tienen normalmente 1.000 segmentos de prueba, no un paquete amplio train/dev/test; sirven como conjunto de referencia parcial, no como adquisición completa.
5. La licencia de UD puede proteger anotaciones o la distribución del treebank; algunas fuentes citadas son LDC, Google, publicaciones académicas, libros, prensa, parlamento o corpus universitarios. Se debe obtener la prueba de permiso del contenido fuente.
6. ShareAlike puede tener consecuencias para redistribución de datos derivados. Mantener los datasets como paquetes de datos separados del código no elimina sus obligaciones.
7. Los manifiestos y metadatos no substituyen revisión de derechos, calidad de lenguaje, variantes ni representatividad.

## 4. Fuentes complementarias y brechas concretas

- CLDR 49: formatos/locales, no léxico ni sintaxis; revisar cada locale y ruta de datos.
- OMW/Cygnet: redes léxicas semánticas; revisar cada wordnet individualmente y su licencia original.
- OPUS-100: corpus paralelo inglés-céntrico y no balanceado; no cubre por sí solo todos los 870 pares ni escritura literaria representativa.
- Common Voice: audio/transcripción, no corpus literario; licencia concreta por dataset.
- Urdu ALIF preview: CC BY-SA 4.0, 5.000 registros de train; es pequeño y carece de valid/test declarados.
- Maḵẖzan Urdu: 6,26 millones de palabras; permite análisis y desarrollo, pero prohíbe republicar el texto bruto. Solo posible uso local tras revisar permisos de cada archivo; no copiar ni empaquetar los textos.
- Bengali, Thai y Tamil requieren completar cobertura de prosa/variantes y segmentación; sus candidatos UD más accesibles son pequeños o de un solo género.
- Greek GUD y Turkish GB son principalmente ejemplos de gramática, no corpus literarios extensos.
- Para todos los idiomas faltan diccionarios/lexicones con licencia aprobada, cobertura de expresiones, corpus representativos de narrativa/diálogo/poesía y conjuntos gold con revisión humana, en distinto grado.

## 5. Estado de LNG-011A.2 y próxima acción

**Lo que sí se hizo:** revisión de metadatos README/LICENCE para treebanks candidatos de los 30 códigos, identificación de licencias declaradas, variantes, tamaños y limitaciones visibles, y fijación de huellas de metadata para reproducibilidad.

**Lo que no se hizo:** no se descargaron archivos CoNLL-U, lexicones, corpus textuales ni audio; no se calcularon hashes de datos; no se validaron los derechos de los textos de origen; no se aprobó la compatibilidad ShareAlike con la distribución final; no hay recursos incorporados.

**Conteos:** candidatos identificados 30/30; licencias revisadas documentalmente parcialmente; recursos con permiso final aprobado 0 acreditados; archivos de datos adquiridos 0; paquetes completos 0/30; corpus/gold reales autorizados no incorporados.

**Siguiente paso obligatorio:** LNG-011A.3 — cerrar derechos de los textos originales, licencias ShareAlike y política del proyecto (uso local vs redistribución). Resolver la discrepancia AnCora, revisar fuentes LDC/Google/Talbanken/ParlaMint/Alpino y las licencias por archivo de Maḵẖzan. Luego elegir los recursos autorizados y empezar LNG-011B descargando solo datos admitidos, fijando versión y SHA-256 sobre sus bytes. No comenzar interpretación LNG-012 hasta G-DATA-30.
