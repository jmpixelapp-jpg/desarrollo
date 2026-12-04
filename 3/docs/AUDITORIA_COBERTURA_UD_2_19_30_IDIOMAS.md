# Auditoría de cobertura de Universal Dependencies 2.19 frente a los 30 idiomas objetivo

> **HISTÓRICO / REFERENCIA-ONLY — NO EJECUTAR:** este documento conserva una búsqueda o solicitud anterior sobre recursos lingüísticos externos. Bajo `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` solo se permite consulta lícita como referencia para desarrollo independiente; no autoriza descargar, importar, copiar, analizar corpus/obras, preparar datasets, entrenar, evaluar, redistribuir ni integrar material de terceros. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha de verificación:** 2026-11-30  
**Recurso:** Universal Dependencies (UD) 2.19, catálogo de treebanks y ficha de familia CLARIN.  
**Estado:** auditoría de índice y candidatos; no es adquisición, aprobación legal ni certificación de cobertura lingüística completa.

## 1. Hallazgo principal

La ficha CLARIN de UD 2.19 enumera explícitamente todos los nombres de los 30 idiomas objetivo: English, Chinese, Spanish, French, German, Russian, Japanese, Portuguese, Italian, Arabic, Korean, Dutch, Hindi, Bengali, Urdu, Turkish, Polish, Swedish, Persian, Indonesian, Vietnamese, Greek, Hebrew, Ukrainian, Romanian, Czech, Thai, Danish, Norwegian y Tamil. La versión UD 2.19 se publicó el 15-11-2026 y contiene 402 treebanks en 226 lenguas, según el índice oficial.

Esto mejora el mapa de búsqueda: existe al menos una entrada de idioma en el catálogo para cada objetivo. **No significa que cada idioma tenga un treebank utilizable, una cantidad mínima de datos, texto original completo, licencia compatible o cobertura de todas las variantes requeridas.** La ficha de familia agrupa también lenguas históricas, variedades y nombres adicionales.

## 2. Matriz de presencia de catálogo y limitaciones

| Código objetivo | Nombre en el catálogo CLARIN UD 2.19 | Presencia nominal | Control pendiente antes de considerar un recurso |
|---|---|---:|---|
| en | English | Sí | Separar treebanks, fuente original, género, derechos del texto y splits |
| zh | Chinese | Sí | No asumir mandarín: separar mandarín/cantonés/Wu y Hans/Hant; identificar variante de cada treebank |
| es | Spanish | Sí | Verificar español original, país/variante, fuente y texto continuo |
| fr | French | Sí | Separar francés moderno, histórico y variedades; revisar derechos de fuente |
| de | German | Sí | Verificar alemán estándar y variantes regionales; separar treebanks y registros |
| ru | Russian | Sí | Confirmar ruso moderno y originalidad; evitar mezclar ruso histórico |
| ja | Japanese | Sí | Confirmar japonés moderno, scripts y fuente; treebank anotado no cubre por sí solo prosa larga |
| pt | Portuguese | Sí | Separar pt-BR/pt-PT y comprobar procedencia |
| it | Italian | Sí | Separar italiano moderno, regional y variedades |
| ar | Arabic | Sí | Separar árabe estándar moderno y dialectos (p. ej. levantino/argelino); no fusionar |
| ko | Korean | Sí | Confirmar coreano moderno y variantes de escritura/registro |
| nl | Dutch | Sí | Distinguir neerlandés de otras variedades germánicas cercanas y registros |
| hi | Hindi | Sí | Confirmar hindi original en Devanagari y no confundir con recursos de aprendices |
| bn | Bengali | Sí | Verificar bengalí y región Bangladesh/India |
| ur | Urdu | Sí | Verificar texto original en escritura Nastaliq/árabe y procedencia |
| tr | Turkish | Sí | Separar turco moderno de Ottoman Turkish histórico |
| pl | Polish | Sí | Confirmar polaco moderno y derechos de texto |
| sv | Swedish | Sí | Distinguir sueco de Suecia y Finlandia-sueco |
| fa | Persian | Sí | Separar persa moderno de otras variedades/etiquetas; confirmar script y región |
| id | Indonesian | Sí | Distinguir indonesio estándar de javanés y otras lenguas de Indonesia |
| vi | Vietnamese | Sí | Confirmar vietnamita moderno, región y fuente |
| el | Greek | Sí | Separar griego moderno de Ancient Greek y variedades históricas |
| he | Hebrew | Sí | Separar hebreo moderno de Ancient Hebrew |
| uk | Ukrainian (la ficha escribe “Ukranian”) | Sí | Verificar que el recurso corresponde a ucraniano moderno y no ruso/mezcla |
| ro | Romanian | Sí | Verificar rumano estándar y variantes regionales; originalidad |
| cs | Czech | Sí | Verificar checo moderno, fuente y géneros |
| th | Thai | Sí | Confirmar tailandés moderno, fuente, segmentación y derechos |
| da | Danish | Sí | Confirmar danés moderno y no texto histórico |
| no | Norwegian | Sí | Exigir etiqueta Bokmål/Nynorsk y metadatos de variante |
| ta | Tamil | Sí | Confirmar tamil moderno y variedad/región; no asumir cobertura literaria amplia |

La presencia nominal se extrajo de la lista de lenguas de la ficha CLARIN UD 2.19. No se asigna el estado candidate-ready a ningún idioma por esta tabla.

## 3. Control de licencia y texto fuente

La documentación oficial de UD establece que:
- UD se distribuye con licencias mixtas: cada treebank tiene sus propios términos.
- Deben revisarse tanto LICENSE.txt como el campo License: del README de cada repositorio/treebank.
- Algunas colecciones permiten solo uso no comercial.
- La licencia de anotaciones puede no cubrir los textos subyacentes. En ciertos treebanks los autores declaran que no poseen los textos originales.
- Algunos recursos contienen oraciones web muestreadas y barajadas; eso reduce la utilidad para estudios que necesitan continuidad documental.
- En casos extremos se distribuyen anotaciones sin las palabras, que deben recuperarse desde otra fuente.

Por tanto, la unidad de auditoría es cada treebank y, cuando sea necesario, cada fuente/documento subyacente. No se puede aceptar la licencia general del release como autorización uniforme para todos los textos.

## 4. Uso que sí puede tener UD para el proyecto

Tras auditoría individual de licencia y fuente, un treebank adecuado podría aportar:
- ejemplos anotados de POS, rasgos morfológicos y dependencias;
- convenciones de anotación y casos de sintaxis;
- particiones de entrenamiento/validación/test ya publicadas, cuando existan y sean compatibles;
- un conjunto de referencia de evaluación para un fenómeno limitado.

UD no cubre por sí solo:
- corpus literarios completos y representativos;
- diversidad de narrativa, poesía, diálogo y no ficción;
- continuidad entre capítulos, correferencia de largo alcance o voz autoral;
- todas las variantes regionales o scripts;
- la cadena de derechos de las obras fuente cuando no está documentada.

No reemplaza la adquisición de documentos originales autorizados, ni los recursos propios encargados para el producto.

## 5. Decisión de adquisición

**Estado de UD 2.19:** catalogue-present / per-treebank-audit-required.

- Idiomas objetivo con presencia nominal en el catálogo CLARIN: 30/30.
- Treebanks concretos aprobados en esta tarea: 0.
- Descargas realizadas: 0.
- Hashes locales: 0.
- Recursos propios incorporados: 0.
- Corpus reales completos acreditados: 0/30.

No se descarga el paquete completo: sería una colección heterogénea con licencias distintas, y la descarga no demostraría derechos sobre los textos. Próxima acción permitida: seleccionar por idioma los treebanks exactos que mejor cubran las variantes/registros y auditar README, LICENSE, fuente textual, tamaño, splits y continuidad. Solo después podrá decidirse si un subconjunto puede usarse para evaluación aislada. Los paquetes funcionales propios siguen sujetos al intake de Área 1 y a derechos concedidos al proyecto.

## 6. Referencias oficiales

- UD 2.19 — descarga y versión: https://universaldependencies.org/download.html
- CLARIN — ficha y lista de lenguas de UD 2.19: https://www.clarin.eu/resource-families/universal-dependencies-219
- UD — política de licencias por treebank: https://universaldependencies.org/contributing/licensing.html
- LINDAT — identificador del release 2.19: http://hdl.handle.net/11234/1-6316
