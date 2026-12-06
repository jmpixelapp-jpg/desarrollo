> **Política vigente de evaluación:** no se requiere revisión humana externa. El asistente asume la evaluación lingüística por IA según [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). Este documento contiene requisitos heredados de recursos que exigen dos revisores nativos; son una limitación técnica del contrato de paquete actual, no una obligación de la política del propietario. Antes del cierre del producto, el contrato y los loaders deben admitir procedencia `ai-reviewed` trazable sin inventar revisores humanos; hasta que eso se implemente, esos recursos no deben presentarse como integrados/aceptados por la ruta IA.

# RUNTIME-30 — punto de entrada de procesamiento de documentos

**Módulo:** `src/language-document-runtime.ts`  
**API pública:** `processLanguageDocument(input)` · `processLanguageDocumentBatch(documents, options?)`  
**Versión de contrato:** 1.14.0 · **Motor:** 0.6.41 · **Schema del lote:** según contrato de lote vigente

## Actualización de ejecución lingüística — 2026-12-05

La versión vigente del runtime documental es **schema 1.14.0 / engine 0.6.41**. Este corte añade dos conexiones de análisis real, sujetas a recursos propios verificados:

- **Sintaxis por evidencia morfológica:** sintaxis **schema 1.1.0 / engine 0.4.0** conserva la búsqueda exacta existente y ofrece una modalidad opt-in `same-lemma-upos-sequence`. Una anotación aprobada puede proyectar sus dependencias a una flexión nueva solo si la secuencia de lemas y UPOS coincide, hay cobertura morfológica completa, la puntuación conserva las mismas fronteras y el árbol proyectado sigue siendo válido. La salida incluye spans fuente y procedencia del análisis morfológico.
- **Ambigüedad explícita:** si una forma mantiene varias lecturas, `morphologyAlternatives` conserva todas y las marca como compatibles o incompatibles con el patrón. La oración sigue en estado `ambiguous`; el motor no convierte una compatibilidad estructural en certeza morfológica.
- **Ventana discursiva controlada:** el significado contextual y la pragmática reciben para cada oración un contexto local que incluye la oración anterior, la oración objetivo y la siguiente del mismo bloque. Evita que una pista remota de un párrafo extenso seleccione un sentido o acto de habla. Las capas mantienen sus propios márgenes, contraevidencia, offsets y abstención.

Estos cambios no convierten la capa sintáctica en un parser general, no crean paradigmas morfológicos no anotados, no entrenan un modelo semántico y no validan los recursos por sí solos. La revisión gold sigue siendo independiente.
El runtime calcula el perfil Unicode de cada bloque una sola vez y reutiliza el resultado al recopilar indicios lingüísticos. La reutilización valida identidad del documento, revisión, bloque, offsets y longitudes UTF-16 para impedir reutilizar evidencia de otro texto.  
**Rama:** `main`  
**Estado:** implementación integrada en validación CI; no equivale a cierre total de RUNTIME-30.

La API acepta opcionalmente `approvedLexiconEntries` para cualquiera de los 30 idiomas base. Cada entrada debe pertenecer a una variante exacta declarada en al menos un bloque (incluido el locale predeterminado) y coincidir con su idioma base; en documentos mixtos el motor agrupa el léxico por variante y lo aplica solo a los bloques que declaran ese tag. Cada entrada debe demostrar dos revisores nativos distintos, evidencia, fecha UTC y procedencia propia. La coincidencia máxima evita subcadenas accidentales y compara claves mediante Unicode Full Case Folding 18.0.0 fijado en el repositorio: usa los mapeos completos C/F y los overrides oficiales T para turco, sin depender de ICU/CLDR para la comparación; por ejemplo, Straße/STRASSE, las ligaduras y sigma griega comparten claves cuando corresponde. El plegado puede expandir un grafema a varias unidades internas del trie, pero el motor solo acepta coincidencias en límites de grafemas fuente. Las palabras emitidas conservan la grafía y los offsets originales. Con léxico propio aprobado, en chino/japonés/tailandés resuelve texto sin espacios; en vietnamita permite lemas con espacios internos (por ejemplo, sinh viên); en las demás lenguas reconoce solo palabras ortográficas completas. Las entradas no cubiertas quedan como `other` y se advierten. Sin un léxico propio aprobado, zh/ja/th/vi conservan las corridas léxicas desconocidas como other y devuelven partial; nunca delegan en Intl.Segmenter ni ICU/CLDR. Con un léxico aprobado y revisado para la variante exacta, se aplica la coincidencia máxima del motor propio. En las demás bases se mantiene el tokenizador ortográfico propio.

## Reconciliación de relaciones gramaticales — motor 0.1.0

El runtime conecta `syntaxProfiles` y `morphologyProfiles` mediante `reconcileLanguageMorphosyntax` y devuelve `grammaticalRelationProfiles` por oración. Para cada arco sintáctico, alinea el token dependiente y su cabeza con un token morfológico por coincidencia exacta de `startUtf16`, `endUtf16` y texto fuente; después compara las categorías UPOS anotadas.

Los resultados por extremo y por arco son:

- `consistent`: la categoría sintáctica coincide con todas las lecturas morfológicas disponibles.
- `ambiguous`: hay varias lecturas morfológicas y solo algunas coinciden; no se elige una por mayoría.
- `conflict`: ninguna lectura morfológica coincide con la categoría anotada en sintaxis.
- `unverified`: falta el recurso morfológico, la forma está sin analizar o no existe alineación exacta.

Un conflicto no corrige ni elimina el arco sintáctico original. Las anotaciones de origen se preservan y la evidencia divergente queda expuesta en el perfil. Si falta morfología, la relación no se eleva a hecho gramatical; queda explícitamente no verificada.

Esta capa solo comprueba compatibilidad de UPOS en dependencias revisadas. **No** valida concordancia flexiva, semántica de la relación, selección de argumentos, causalidad, significado contextual, pragmática ni continuidad narrativa. Una salida `consistent` significa compatibilidad formal entre dos anotaciones, no que hablantes competentes hayan certificado la oración.

Especificación: [LANGUAGE_MORPHOSYNTAX_RELATIONS.md](LANGUAGE_MORPHOSYNTAX_RELATIONS.md).

## Capa sintáctica opcional — motor 0.1.0

La API `processLanguageDocument(input)` puede ejecutar `approvedSyntaxEntries` procedentes de `loadApprovedLanguageSyntaxFromPackage`. El cargador verifica manifiesto propio, revisión independiente y bytes reales por longitud/SHA-256. El motor compara cada oración segmentada con plantillas exactas de tres tipos: árboles de dependencias (tokens, lema, UPOS y arcos), spans de constituyentes con roles gramaticales, y relaciones entre cláusulas con conectores. Los offsets relativos se convierten a UTF-16 absolutos. Los spans se ordenan por posición de fuente, permiten jerarquías totalmente anidadas y rechazan cruces parciales no jerárquicos.

Se conservan análisis alternativos como ambiguos y las oraciones no cubiertas quedan `unmatched`. Esta implementación es consulta exacta de plantillas, no parsing general: no infiere estructuras de oraciones nuevas ni determina roles semánticos por contexto.

Se añadió `scripts/prepare-runtime-syntax-candidates.mjs` para convertir las 60 muestras sintácticas base y 67 regionales a un JSONL de candidatos con hashes de fuente y de fila. El comando `npm run prepare:runtime-syntax-candidates --prefix 1` genera el archivo bajo `data/own-language-packs/drafts/`. Las entradas siguen pendientes de revisión nativa y de derechos; no crean ni activan un paquete. Las pruebas sintéticas verifican contratos y cobertura 30/30 + 67 variantes, no corrección gramatical ni aceptación gold. Ver [LANGUAGE_SYNTAX_RUNTIME.md](LANGUAGE_SYNTAX_RUNTIME.md).

## Capa morfológica opcional — motor 0.1.0

La API acepta `approvedMorphologyEntries` para ejecutar búsqueda conservadora de formas flexionadas revisadas por variante exacta. La salida declara lema, UPOS, FEATS, procedencia y spans UTF-16. Las formas homógrafas conservan varios análisis; las desconocidas quedan sin analizar.

En zh/ja/th/vi las entradas aprobadas pueden aportar límites de palabra por coincidencia máxima. Para las demás bases, la capa analiza los tokens ortográficos emitidos por el segmentador. Los recursos exigen dos referencias de revisión distintas, permiso de uso en runtime, licencia/procedencia y evidencia de derechos del texto subyacente. Los bytes del recurso deben verificarse por SHA-256 en el cargador/manifiesto antes de suministrarlos.

Esta función es un primer lookup integrado, no un analizador morfológico productivo completo, no genera paradigmas y no ejecuta dependencias sintácticas. Las pruebas sintéticas 30/30 validan el contrato de ejecución, no la calidad lingüística ni gold. Ver [LANGUAGE_MORPHOLOGY_RUNTIME.md](LANGUAGE_MORPHOLOGY_RUNTIME.md).

## Objetivo

Ofrecer una sola operación pública que procese un archivo TXT/Markdown para cualquiera de los 30 idiomas base o un tag BCP 47 expresamente admitido. Hasta este cambio existían lector, segmentador estructural, modelo canónico, perfil de escritura y segmentador lingüístico como APIs separadas; la aplicación debía ensamblarlas manualmente.

## Puerta de cobertura estricta del lote 30/30 — RUNTIME-30 0.6.18

`processLanguageDocumentBatch(documents, options?)` admite dos políticas:

- `submitted-documents` (predeterminada): permite lotes parciales y repetición de idiomas. `coveragePolicySatisfied` es true cuando ningún documento fue rechazado o quedó no disponible.
- `all-30-base-languages-exactly-once`: exige exactamente 30 documentos procesados, con un documento por cada uno de los 30 idiomas base. El resultado expone `coverage.duplicateBaseLanguages` y `coverage.missingBaseLanguages` para explicar una matriz incompleta.

La puerta verifica **cobertura de ejecución**, no calidad lingüística. Puede devolver `coveragePolicySatisfied: true` y, al mismo tiempo, `status: "partial"` cuando algún documento —por ejemplo, zh/ja/th/vi sin léxico propio aprobado— ha sido procesado con limitaciones lingüísticas explícitas. La política estricta tampoco detecta el idioma: cada documento debe declarar `languageTag`.

```ts
const batch = processLanguageDocumentBatch(thirtyDocuments, {
  coveragePolicy: "all-30-base-languages-exactly-once"
});
// coveragePolicySatisfied: true means one processed document per base language.
// batch.status can still be "partial" because lexical coverage is not gold-approved.
```

Las opciones desconocidas, políticas no admitidas o claves adicionales se rechazan; no se ignoran silenciosamente.

## Evidencia estadística opcional por bloque

Además de los indicios léxicos y de escritura que devuelve el procesamiento documental, el consumidor puede usar `createCharacterNgramProfileJsonScorer` para validar el JSON privado exacto y reutilizar su método `scoreBlock` para puntuar fragmentos sucesivos (o `createCharacterNgramProfileScorer` cuando ya tiene el objeto parseado); para un bloque aislado también puede llamar por separado a `scoreCharacterNgramProfileEvidence`. Esta operación valida el artefacto y su SHA-256, devuelve log-verosimilitudes por idioma y mantiene `language.tag = "und"`. No forma parte del recorrido obligatorio de `processLanguageDocument`, no produce probabilidades ni cambia el locale. Los perfiles parciales y el muestreo se declaran en el resultado. Detalle: [CHARACTER_NGRAM_PROFILE_EVIDENCE.md](CHARACTER_NGRAM_PROFILE_EVIDENCE.md).

## LNG-004B — normalización de mayúsculas para léxicos aprobados y cobertura sin ICU — 2026-12-03

**Versiones:** segmentador 0.4.6 · perfil lingüístico 1.2.0 · segmentación canónica 0.2.6 · runtime público 0.6.6.

El trie de lemas aprobados usa Unicode Full Case Folding 18.0.0, con mapeos C/F completos y overrides T para turco. Se rechazan lemas duplicados equivalentes tras el plegado, incluidos Straße/STRASSE. La expansión de un grafema (como ß→ss o ﬃ→ffi) se recorre internamente como varias claves, pero los terminales solo se aceptan al final del grafema fuente. La comparación ya no depende de toLocaleLowerCase ni de la versión ICU/CLDR del host. El texto fuente, la grafía emitida y los offsets UTF-16 permanecen intactos.

Regresiones añadidas:
- Sin depender de Intl.Segmenter, los léxicos propios aprobados se aplican a chino, japonés, tailandés y vietnamita; lo no cubierto se conserva como other.
- Documento canónico mixto de cinco variantes exactas (en-US, zh-Hans, ja-JP, th-TH, vi-VN) con ICU deshabilitado y aislamiento de léxicos.
- Conformidad exhaustiva con los 1.606 mapeos completos C/F y los 2 overrides T del UCD Unicode 18.0.0.
- Integración del trie: ß/ss en ambos sentidos, ẞ, ligaduras ﬃ, equivalencia canónica, sigma griega, I/ı e İ/i turcas y rechazo de duplicados plegados.
- Perfil estadístico sintético con cobertura técnica de 30/30 que puede devolver complete sin producir detección, confianza ni asignación.

**CI Área 1 — 2026-12-03:** workflow [#47204086348](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47204086348) completó type-check/build, suite **2.108/2.108 PASS**, benchmarks y los pasos de auditoría/preparación del Área 1. Esta validación corresponde a la revisión `990fc8f722459631a569df8959a294bb2896f930`; la integración cruzada se mantiene como validación separada.

**Regresión adicional 30/30:** [workflow Área 1 #47204515039](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47204515039), commit `80b3d9d821aa4d61b17104b333d334b77a7a39f6`, aprobó type-check/build y **2.111/2.111 pruebas**. Un caso por idioma base ejecuta el léxico aprobado con `Intl.Segmenter` desactivado; la prueba no atribuye aceptación gold ni variantes regionales.

## Flujo ejecutado

1. Valida identidad del proyecto/documento/revisión, bytes, archivo, locale predeterminado explícito, overrides por bloque y límites.
2. Resuelve el locale predeterminado y cada override mediante el catálogo del proyecto; no acepta `und`, `mul`, idiomas externos ni variantes no registradas como declaraciones directas.
3. Lee bytes con el lector estricto TXT/Markdown y construye el mapa byte↔UTF-16. No corrige bytes ni sustituye caracteres inválidos.
4. Segmenta la estructura documental (párrafos, encabezados, listas, bloques y separadores).
5. Construye el modelo canónico con texto fuente inmutable, orden de lectura, integridad y rangos.
6. Perfila escritura, señales de dirección y controles bidi por bloque terminal con el locale declarado para ese bloque.
7. Recopila por separado indicios léxicos y de escritura entre los 30 idiomas para cada bloque terminal. Es evidencia revisable; no asigna un idioma ni cambia el locale declarado.
8. Ejecuta segmentación de grafema, palabra y oración; en documentos mixtos entrega franjas completas por bloque al segmentador canónico y conserva los offsets UTF-16 absolutos.
9. Devuelve las tres segmentaciones, perfiles de escritura/puntuación, mapa de locales por bloque, indicios multilingües, reconstrucción, advertencias y límites.

## Contrato de entrada

```ts
processLanguageDocument({
  projectId: "project-1",
  documentId: "book-1",
  revision: 1,
  fileName: "chapter.txt",
  bytes: new TextEncoder().encode("Texto del documento"),
  languageTag: "es",
  // blockLanguageOverrides: [
  //   { blockIndex: 1, languageTag: "ar" },
  //   { blockIndex: 2, languageTag: "fr" }
  // ],
  // approvedLexiconEntries: [ ... entradas nativas aprobadas de las variantes declaradas ... ]
});
```

Se admiten `.txt`, `.md` y `.markdown`. `languageTag` declara el locale predeterminado para los bloques sin override. `blockLanguageOverrides` es opcional: cada elemento contiene un `blockIndex` entero, base cero, sobre los bloques terminales de texto en orden de lectura, y un `languageTag` catalogado. Los bloques no incluidos heredan el locale predeterminado. Índices inexistentes, tags no admitidos e índices repetidos se rechazan; no se infiere el idioma desde el texto. La codificación puede declararse; de lo contrario, el lector aplica su contrato UTF-8/BOM y no adivina codificaciones heredadas.

## Salida y puertas

Un resultado `complete` contiene:
- documento canónico y estado de reconstrucción exacta;
- locale predeterminado solicitado/canónico y base de idioma, marcado como declaración del llamador;
- `language.scope` (`single-locale` o `multiple-locales`) y `language.blockLanguages[]`, con el tag canónico y el rango UTF-16 absoluto de cada bloque terminal;
- identidad del perfil runtime aplicado (profileId y versión), con indicador explícito de si la variante usa el perfil exacto base o hereda las políticas del idioma base;
- perfil de escritura/dirección por bloque;
- segmentación de grafemas, palabras y oraciones;
- segmentos con offsets UTF-16, etiquetas de locale y cobertura;
- matriz explícita de capacidades y limitaciones.

Un resultado `partial` conserva las salidas disponibles y las advertencias de límites. También queda como `partial` cuando la recopilación de indicios lingüísticos por bloque agota el presupuesto, omite evidencia o no puede ejecutarse; la selección provisional se abstiene en esos casos y no se eleva a detección. Un resultado `rejected`/`unavailable` identifica etapa y código de error, sin fingir procesamiento completo.

## Capacidades reales declaradas

| Operación | Estado en esta versión |
|---|---|
| Lectura TXT/Markdown, decodificación estricta y mapa byte↔UTF-16 | Implementada |
| Estructura documental y modelo canónico | Implementada |
| Perfil genérico de scripts y auditoría estructural bidi | Implementada parcialmente |
| Grafemas | Motor propio UAX #29 con datos Unicode 18.0.0; independiente de ICU/CLDR |
| Palabras | Tokenizador ortográfico por espacios en 26/30 bases; zh/ja/th/vi exigen léxico propio aprobado para clasificar palabras y, sin él, conservan secuencias como other y devuelven partial; léxico revisado opcional en las 30 bases, con términos multisilábicos para vi |
| Oraciones | Límites candidatos propios basados en las 30 políticas de puntuación |
| Documento con varios idiomas | Overrides explícitos por bloque, perfiles/puntuación por locale y franjas lingüísticas completas para palabra/oración |
| Lote de ejecución | Política predeterminada de documentos enviados o puerta estricta de 30 idiomas base exactamente una vez; no equivale a aceptación gold |
| Morfología, clíticos y compuestos | No implementados por el tokenizador ortográfico |
| Señales candidatas de puntuación por idioma base | Implementadas; aún pendientes de revisión competente por variante |
| Indicios de idioma por bloque (léxico + escritura, 30 bases) | Implementados como candidatos no calibrados; siempre conservan `und` |
| Detección automática de idioma/variante | No implementada; no se asignan candidatos sin calibración/revisión |
| Morfología, sintaxis, cláusulas, diálogo | No implementadas |
| UBA visual, transliteración, traducción | No implementadas |

El runtime ejecuta el flujo técnico para los 30 idiomas base. Los grafemas usan UAX #29 propio con tablas Unicode 18.0.0 y GB9c conforme a la revisión 49, por lo que sus límites no dependen de ICU/CLDR del host. Las palabras usan tokenización ortográfica propia en 26 bases; zh/ja/th/vi requieren un diccionario propio aprobado para emitir límites léxicos, y sin él conservan el texto como other y devuelven partial. En vietnamita, los espacios delimitan sílabas ortográficas, no siempre palabras léxicas compuestas; sin léxico propio aprobado, el runtime preserva esas secuencias como other y devuelve partial, sin etiquetarlas como palabras. Un inventario revisado se puede aplicar opcionalmente a cualquiera de las 30 bases: resuelve CJK sin espacios, términos multisilábicos vietnamitas y palabras completas en los demás idiomas. Las oraciones usan límites candidatos de puntuación propios para las 30 bases. El backend lingüístico es project-owned en todas las rutas; no hay dependencia de ICU/CLDR. Esto no equivale a morfología, revisión de calidad léxica gold ni paridad integral entre Node, navegador, Android WebView y Electron.

## Fallback parcial CJK/Thai/Vietnamita sin ICU — LNG-004A 0.4.3 / RUNTIME-30 0.5.0 — 2026-12-03

Si el llamador no aporta un léxico propio aprobado para chino, japonés, tailandés o vietnamita, el pipeline público no falla ni adivina palabras. Conserva cada corrida léxica sin clasificación como `other`, mantiene puntuación y espacios, preserva offsets UTF-16 y devuelve `partial`; no consulta `Intl.Segmenter` ni ICU/CLDR. Las granularidades de grafema y oración siguen ejecutándose con los motores propios. El consumidor puede seguir procesando y mostrando el documento, pero debe respetar que no hay límites léxicos validados.

Los registros léxicos para zh/ja/th/vi todavía requieren revisión nativa; las entradas borrador no se promueven a producción. La nueva regresión cubre tanto `segmentLanguageText` como `processLanguageDocument` sin ICU y comprueba reconstrucción exacta, spans y ausencia de falsos tokens de palabra.

## Coherencia del estado ante evidencia lingüística truncada — 2026-12-03

El estado global ahora se degrada a `partial` cuando cualquier bloque no completa la recopilación de indicios lingüísticos o cuando falla la selección provisional. Antes, un bloque podía agotar el presupuesto de tokens, abstenerse por `partial-evidence` y aun así dejar el documento en `complete` si las otras granularidades terminaban correctamente. La regresión `tests/runtime-evidence-budget.test.mjs` fuerza el límite de 16.384 tokens y comprueba que las segmentaciones y puntuación sigan completas mientras el documento se declara `partial`, mantiene `und` y conserva el texto original.

## Conectores ortográficos internos en la API pública — 2026-12-03

Se añadió `tests/runtime-word-connectors.test.mjs` para comprobar desde `processLanguageDocument` tres familias de conectores que el tokenizador ortográfico propio ya admite: apóstrofo y guion interno en inglés, apóstrofo tipográfico y guion en francés, y ZWNJ en persa. Las pruebas verifican candidatos de palabra exactos, reconstrucción literal, locale declarado y spans UTF-16 contiguos sobre el texto fuente.

El resultado acredita el comportamiento implementado de estos conectores en los ejemplos de regresión; no constituye una regla morfológica universal, una validación gold ni una adjudicación humana de todas las convenciones ortográficas. El tokenizador continúa siendo una segmentación ortográfica candidata y no analiza morfemas, clíticos ni composición léxica.

CI Área 1 [#47160721685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47160721685): type-check/build y **1.965/1.965 pruebas**, 0 fallos. Integración cruzada [#47160721620](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47160721620): Área 1 **1.965/1.965**, Área 2 **1.142/1.142**, Área 3 **2.303/2.303** e integración real **23/23**; total **5.433/5.433**, 0 fallos.

## Trazabilidad de perfiles regionales — actualización RUNTIME-97

La API pública incluye en `language.runtimeProfile` el identificador estable del perfil y su versión. Para un tag base informa `policyInheritance: "base-language-exact"`; para una variante catalogada informa `"inherited-from-base-language"`. Esto hace visible que una variante como `pt-BR` conserva el tag solicitado/resuelto, pero todavía ejecuta el perfil base `pt`: no se inventan reglas regionales que aún no existen.

La integración de regresión `tests/runtime-97-public-api-integration.test.mjs` procesa por la API pública una muestra de palabra y otra de oración para cada uno de los 97 tags catalogados (194 documentos), y comprueba la identidad del perfil, herencia, locale exacto, reconstrucción y cobertura de spans UTF-16. Los textos regionales siguen siendo borradores originales sintéticos pendientes de revisión humana; esta prueba demuestra recorrido técnico, no calidad regional, corpus empírico ni aceptación de las 97 variantes.

## Puntuación candidata por locale — actualización RUNTIME-30

El runtime ahora ejecuta `analyzeLanguagePunctuation` en cada bloque terminal. Hay políticas candidatas explícitas para las 30 lenguas base, con clases de terminación, interrogación, exclamación, delimitadores, separadores de cláusula y algunas señales de pausa/abreviatura. La salida conserva el texto y aporta spans UTF-16 absolutos por señal. También audita de forma conservadora el balance de pares direccionales de delimitadores declarados por cada política; publica aperturas/cierres sin pareja y sus offsets UTF-16. El runtime propaga `unbalanced-punctuation-delimiters:<blockId>` cuando el bloque no está equilibrado. No adivina comillas simétricas, no interpreta el significado de las citas y no implementa UAX #9.

No es un formateador ni un parser completo de oraciones. Las señales son reglas internas candidatas, no normas certificadas; requieren revisión por idioma y variante, sobre todo donde una grafía se usa con funciones distintas o la puntuación depende del registro. La segmentación de oraciones ahora usa el motor propio de límites candidatos; no es un parser completo ni una norma lingüística certificada.

Ver `src/language-punctuation-policy.ts`, prueba `tests/language-punctuation-policy.test.mjs` y comando `npm run verify:language-punctuation`.

## Límites y seguridad

- No altera ni normaliza el texto fuente.
- No infiere idioma a partir de scripts; por ejemplo, Arabic no distingue árabe, urdu o persa.
- Un script ajeno al perfil esperado se reporta como mezcla/evidencia inesperada; no se cambia el locale declarado ni se rechaza automáticamente un nombre extranjero.
- No implementa Unicode UAX #9 ni reordena el texto visualmente.
- Límites predeterminados: 8 Mi unidades UTF-16, 100.000 segmentos, 25.000 bloques y 256 Ki unidades por bloque. El llamador puede elevar `maxTextUnitsPerBlock` hasta 1 Mi unidad UTF-16; el límite máximo por bloque está armonizado con los presupuestos del perfil Unicode, la evidencia lingüística y la puntuación.
- No adquiere corpus, no usa servicios externos y no añade bibliotecas de terceros.

## Pruebas

- Suite: `tests/language-document-runtime.test.mjs`
- Comando focalizado: `npm run verify:runtime-30-document`
- Comprueba un documento real de bytes UTF-8 por cada idioma base, las tres granularidades, script esperado, locale exacto, reconstrucción y offsets UTF-16.
- Incluye rechazo de locales no catalogados, UTF-8 inválido, formato/limites incorrectos, offsets con emoji/combining marks, escritura mixta y Markdown estructurado.

La aceptación integral RUNTIME-30 seguirá pendiente hasta incorporar y validar reglas lingüísticas propias, casos adversos y variantes regionales individualmente, y verificar la operación en los hosts/plataformas objetivo.

## Validación CI — procesamiento integrado y puntuación candidata (2026-12-03)

Workflow Área 1 [#47039021382](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021382), commit `0a0298b3a63ee93c3391644cd096205fccea5adb`: **success**.

- Typecheck/build Área 1: PASS.
- Suite completa Área 1: **1.852/1.852 PASS**, 0 fallos.
- API pública `processLanguageDocument`: un caso de entrada por cada uno de los 30 idiomas base (30/30), con 90 recorridos de segmentación (grafema, palabra, oración).
- Cada caso comprueba locale solicitado/resuelto exacto, evidencia del script, offsets UTF-16, reconstrucción del texto, cobertura y salida de escritura/puntuación.
- Puntuación: 30 políticas candidatas, una por idioma base; 10 pruebas focalizadas para el inventario, chino/japonés, árabe/urdu/persa, hindi/bengalí, griego, español, tailandés, offsets, no mutación y rechazos.

Los documentos de CI son fixtures sintéticos creados para probar el código; demuestran ejecución técnica del pipeline y no validación con manuscritos humanos, representatividad ni calidad lingüística gold. La puntuación está etiquetada como regla candidata y requiere revisión por idioma/variante.

## Integración cruzada — resultado final

El mismo commit del runtime `0a0298b3a63ee93c3391644cd096205fccea5adb` pasó [Cross-area contract integration #47039021369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021369): build/typecheck de las tres áreas, Área 1 1.852/1.852, Área 2 1.090/1.090, Área 3 2.303/2.303 e integración 23/23; resultado global **success**.



## Cobertura adicional de tags y auditoría bidi — 2026-12-03

La API pública `processLanguageDocument(input)` se ejecutó con los **97 tags** aceptados por el catálogo (30 bases + 67 variantes): tres granularidades por tag, **291 recorridos** en total. La prueba exige locale exacto en palabra/oración, cero bloques omitidos, cero huecos, reconstrucción literal, spans UTF-16 contiguos y política de puntuación identificada como nativa para base o heredada para variante.

**Límite de la cobertura regional:** para cada variante se reutiliza el texto de QA sintético del idioma base. La prueba acredita que el pipeline público acepta el tag exacto y mantiene trazabilidad; no acredita dialecto, gramática, léxico ni puntuación regional. Las variantes siguen heredando la política candidata de la lengua base (`regionalVariantRulesApplied=false`).

El runtime propaga ahora la advertencia `unbalanced-bidi-controls:<nodeId>` al nivel del documento cuando la auditoría estructural encuentra controles bidi sin pareja. La prueba pública comprueba en Urdu un par LRI/PDI equilibrado y un RLI no cerrado, conservando el offset UTF-16 absoluto después de un emoji.

En la actualización de seguridad posterior, el perfil también expone `overrideControlCount`, `overrideControls` y `omittedOverrideControls` para LRO/RLO. Así distingue un par estructuralmente equilibrado de una sobreescritura direccional explícita. La API pública preserva el span original; no calcula reordenación UBA.


**CI Área 1:** [workflow #47056497086](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47056497086), commit `2e69426a653867a2fb6183788b0e12caa71c8672`: **success**, type-check/build PASS y **1.904/1.904 pruebas PASS**, 0 fallos. Incluye los tests 699 (97 tags) y 700 (bidi).

Esta mejora no cierra RUNTIME-30. La segmentación de palabras es project-owned y no usa ICU/CLDR; detección automática, reglas propias de palabra/oración/abreviaturas, morfología, sintaxis, UAX #9 visual, validación regional competente y paridad Android WebView/Electron/macOS/Windows continúan pendientes.


## Extensión de auditoría bidi a las cuatro lenguas RTL — 2026-12-03

La prueba pública ahora recorre las cuatro lenguas base RTL del catálogo: **árabe (`ar`), urdu (`ur`), persa (`fa`) y hebreo (`he`)**. Para cada una, ejecuta un documento Markdown con un encabezado y un bloque posterior; comprueba un par LRI/PDI equilibrado y un RLI sin cierre, no muta el documento, preserva la reconstrucción y verifica el span UTF-16 absoluto del control después del encabezado. El documento sigue siendo analizable y expone `unbalanced-bidi-controls:<nodeId>` solo en el caso desequilibrado.

CI Área 1 [#47057126630](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47057126630), commit `a88825eca1a6d51821f0db5e0dc64dcd6512f510`: build/type-check PASS; prueba 700 PASS; suite completa **1.904/1.904**, 0 fallos.

Esto valida únicamente la auditoría estructural de controles explícitos. No implementa ni certifica UAX #9, dirección visual, selección de idioma a partir de escritura, renderizado RTL ni paridad tipográfica entre plataformas.


## Motores de segmentación propios — 2026-12-03

- processLanguageDocument conserva su flujo de lectura, modelo canónico, escritura, puntuación y segmentación integrado.
- Word: tokenizador ortográfico propio en 27 idiomas base; zh, ja y th exigen léxico propio aprobado y devuelven partial si no está disponible.
- Sentence: motor propio basado en candidatos de las 30 políticas de puntuación; pruebas sistemáticas con una secuencia de dos oraciones por política.
- Grapheme: UAX #29 project-owned con Unicode 18.0.0. La auditoría de límites y la protección de offsets UTF-16 tampoco dependen de ICU/CLDR; el backend público declara project-owned.

CI Área 1 #47059268628: success, type-check/build y 1.912/1.912. Integración cruzada #47059268648: success; Área 1 1.912/1.912, Área 2 1.110/1.110, Área 3 2.303/2.303 e integración real 23/23.

El resultado valida comportamiento técnico en CI con fixtures; no valida dialectos regionales, morfología, sintaxis, semántica, calidad gold ni hosts Android/Electron/macOS/Windows. RUNTIME-30 permanece en progreso.


## Validación end-to-end de importes Unicode — 2026-12-03

Se añadió una prueba que atraviesa `processLanguageDocument` para seis escrituras/locales: Tamil, Urdu, árabe, inglés, francés e hindi. Cada documento sintético contiene un importe con signo, dígitos nativos según corresponda, agrupador/decimal y sufijo monetario, porcentual o por mil. El pipeline debe reconstruir el manuscrito, exponer el importe como una única unidad `number`, conservar offsets UTF-16 absolutos y publicar las señales de agrupación/decimal en el perfil de puntuación. Esto valida la integración del tokenizador 0.3.0 con el runtime público; no implica comprensión del valor ni certificación lingüística humana.


### Sufijo monetario separado tipográficamente — 2026-12-03
El caso francés end-to-end usa ahora `1 234,56 €`: un NNBSP para miles y un NBSP entre el importe y el símbolo euro. El pipeline conserva ambos caracteres dentro del único token numérico, además de mantener los offsets absolutos y las señales decimal/agrupación. La mejora no reescribe el texto ni normaliza los espacios.


**Corrección de implementación 0.3.2:** las variantes NBSP/NNBSP se almacenan ahora como los caracteres Unicode reales en la tabla de sufijos, no como barras invertidas literales. El test de runtime mantiene el caso francés `1 234,56 €` como regresión de extremo a extremo.

## Corrección de secuencias de puntuación terminal — 2026-12-03

El segmentador de oraciones agrupa ahora señales terminales consecutivas antes de cerrar el segmento. Esto evita que signos adyacentes como `？！` o `……` en chino/japonés se conviertan en fronteras separadas y dejen el signo siguiente pegado al comienzo de la oración posterior. La misma regla cubre secuencias sin espacio en tailandés.

- Pruebas focalizadas en chino simplificado, japonés, chino con elipsis y tailandés.
- Se comprueba reconstrucción exacta y offsets UTF-16 absolutos con un carácter astral delante del contenido.
- No se normaliza ni modifica el texto original.
- Segmentador de idioma: 0.3.4; adaptador canónico y runtime público: 0.2.1.

### Validación CI final — 2026-12-03

- Área 1 [workflow #47083320510](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47083320510): type-check/build y **1.937/1.937 pruebas PASS**, 0 fallos; benchmarks y auditoría de paquetes propios aprobados.
- Integración cruzada [workflow #47083385744](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47083385744): **success**, builds de las tres áreas; Área 1 **1.937/1.937**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303** e integración real **23/23**.

Esta corrección mejora la agrupación de signos candidatos; no certifica las convenciones editoriales o literarias de cada idioma ni convierte las políticas candidatas en reglas gold. Los pasos live Tatoeba/Common Voice se omitieron: estas ejecuciones no incorporaron ni persistieron nuevos registros en el corpus privado del propietario.


## Evidencia multilingüe por bloque — motor 0.3.0

La API pública integra `collectLanguageEvidenceCandidates` y `selectProvisionalLanguageCandidate` dentro del mismo recorrido documental. Para cada párrafo/bloque terminal devuelve `languageEvidenceProfiles[]` con:
- candidatos entre las 30 lenguas base según compatibilidad de escritura y marcadores léxicos propios;
- fragmentos fuente literales con offsets UTF-16 absolutos;
- estado completo/parcial y métricas del recolector;
- una sugerencia provisional con evidencia y umbrales, o un motivo explícito de abstención;
- etiqueta oficial siempre `und`: la sugerencia nunca sustituye el idioma declarado ni elige automáticamente una lengua.

Esto permite comparar bloques de un mismo documento y localizar posibles cambios de idioma sin forzar una decisión. Los indicios son heurísticos, no probabilidades ni detección calibrada; nombres, citas, textos breves y lenguas con escritura compartida pueden producir ambigüedad. La asignación automática sigue pendiente.

La suite pública ahora comprueba la presencia de evidencia por bloque para los 30 idiomas y un documento Markdown con párrafos en español e inglés, verificando que cada candidato conserva su fragmento original y sus offsets y que ambos permanecen sin asignación automática.


### Selección provisional integrada por bloque — motor 0.4.0

El runtime ejecuta ahora `selectProvisionalLanguageCandidate` sobre la evidencia recogida para cada bloque. La salida expone `selection.status = candidate|abstained`, el candidato provisional y sus spans cuando se superan los umbrales conservadores, o el motivo de abstención. En ambos casos `selection.language.tag` permanece `und`. La API pública también exporta el selector, sus umbrales y los tipos de resultado.

La suite comprueba que los 30 idiomas devuelven candidato o abstención sin asignación automática, y que un documento con párrafos españoles e ingleses produce pistas provisionales separadas para ambos bloques.


## Validación integrada de ejecución multilingüe — 3 de diciembre de 2026

### Cambios funcionales 0.3.0–0.4.0

- El runtime ejecuta `collectLanguageEvidenceCandidates` por bloque terminal y conserva los candidatos y sus spans UTF-16 absolutos.
- Ejecuta también `selectProvisionalLanguageCandidate` por bloque: devuelve una pista provisional revisable o abstención explícita. El resultado oficial sigue siendo `und`; no se detecta ni reasigna automáticamente la lengua del manuscrito.
- La API pública exporta el selector, sus umbrales y tipos.
- La suite del runtime recorre 30 locales a través de la API pública para validar separadores decimales, agrupadores numéricos, terminadores, reconstrucción literal y offsets UTF-16.
- El documento mixto de prueba contiene párrafos en español e inglés; cada bloque obtiene su candidato provisional correspondiente sin cambiar el locale declarado.

### Evidencia CI terminal

- Área 1 [#47126217970](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126217970): **success**, type-check/build, suite completa **1.940/1.940 PASS**, 0 fallos; auditoría de paquetes base, muestras originales y preflight completados.
- Integración cruzada [#47126218115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126218115): **success**; builds independientes de las áreas 1/2/3, suites Área 1 **1.940/1.940**, Área 2 **1.117/1.117**, Área 3 **2.303/2.303**, auditoría QA y contratos **23/23**, todo sin fallos.
- Regresión numérica previa del mismo frente [#47125437821](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47125437821) y su integración [#47125437706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47125437706): confirmaron ejecución end-to-end de separadores y puntuación para los 30 idiomas; integración cruzada Área 1 **1.940**, Área 2 **1.110**, Área 3 **2.303** y contratos **23/23**, todo PASS.

### Límites que permanecen abiertos

Estos resultados prueban ejecución técnica con fixtures y muestras sintéticas. No certifican calidad lingüística humana ni gold. La detección automática final del idioma sigue deshabilitada: la API solicita un tag explícito y muestra solo candidatos provisionales o abstenciones. Morfología completa, sintaxis general, dialectos/reglas de variantes, UBA visual, métricas de fuentes y paridad de renderizado entre navegador, Windows, Android WebView y Electron siguen siendo trabajo pendiente. No se debe declarar RUNTIME-30 gold/lingüísticamente cerrado por el solo hecho de que estas suites pasen.


## Aviso de posible cambio de idioma por bloque — motor 0.4.1

Cuando la selección provisional supera sus umbrales y el candidato difiere del tag declarado para el documento, el runtime añade una advertencia estructurada con el ID de bloque y el candidato. La advertencia es una pista para revisar texto multilingüe; no modifica el idioma declarado, no traduce ni altera el manuscrito y no se genera cuando el selector se abstiene.


## Validación terminal del aviso de idioma mixto — motor 0.4.1

El runtime emite una advertencia por bloque cuando la selección provisional supera los umbrales y difiere del locale explícito del documento. El aviso incluye ID del bloque y código candidato; no reasigna idioma ni modifica el manuscrito.

- Área 1 [#47126900704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126900704): **success**, type-check/build, suite completa **1.940/1.940 PASS**, cero fallos; auditoría de los 30 paquetes propios, verificación de muestras originales y preflight aprobados.
- Integración cruzada [#47126900221](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126900221): **success**; Área 1 **1.940/1.940**, Área 2 **1.117/1.117**, Área 3 **2.303/2.303**, auditoría QA y contratos **23/23**, todo sin fallos.

La regresión usa un documento con párrafos españoles e ingleses y comprueba una sola advertencia para el bloque inglés, con etiqueta oficial `und` en ambas selecciones. Es una sugerencia heurística revisable, no un detector lingüístico gold.


## Corrección de abreviaturas multilingües — política 0.2.1 / runtime 0.4.1

La detección de abreviaturas ahora compara formas explícitas del catálogo de cada idioma, en vez de asumir que un token solo contiene letras, marcas y puntos. Esto permite reconocer signos internos declarados (por ejemplo, gershayim hebreo) y marcadores numéricos (como el ordinal de «nº»), manteniendo los límites del token y sin alterar el texto original.

- Se recorren todas las entradas de abreviaturas disponibles en las 27 políticas que actualmente las declaran; las otras 3 políticas no tienen una lista de abreviaturas configurada.
- Se añaden regresiones exhaustivas por entrada a la API de puntuación y una segunda pasada por la API pública de documento para las 27 bases.
- Cada punto interno o final de la abreviatura se mantiene como pausa suprimida y el terminador final de la frase continúa activo.
- Se validan reconstrucción literal y spans UTF-16 absolutos.

La lista sigue siendo un inventario candidato, no exhaustivo ni gold. Las convenciones y excepciones editoriales por variante requieren revisión lingüística humana.


## CI terminal — corrección multilingüe de abreviaturas (3 de diciembre de 2026)

Commit probado: [3e88ad5](https://github.com/jmpixelapp-jpg/desarrollo/commit/3e88ad5ede49ce4f4aac7e1cf4250343ca5ec3a3).

- Área 1 [workflow #47129372539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47129372539): **success**, build/type-check y **1.942/1.942 pruebas**, cero fallos; auditoría de los 30 paquetes lingüísticos, muestras originales y preflight completados.
- Integración transversal [workflow #47129372576](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47129372576): **success**; builds de Áreas 1/2/3, suites Área 1 **1.942/1.942**, Área 2 **1.135/1.135**, Área 3 **2.303/2.303** y contratos **23/23**, todo PASS.
- La suite prueba las 156 entradas de abreviaturas distribuidas en 27 políticas. Las tres políticas restantes aún no declaran inventario.
- Los pasos live de adquisición Tatoeba/Common Voice se omitieron; esta ejecución no descarga ni añade corpus externos.

El CI confirma ejecución técnica y compatibilidad de integración. No transforma el inventario en corpus gold ni certifica convenciones regionales; la revisión lingüística humana sigue pendiente.


### Regresión negativa de límites de token

La suite también prueba cada forma de abreviatura dos veces dentro de una palabra más larga: con un carácter alfanumérico inmediatamente antes y con uno inmediatamente después. En ambos casos se exige que no se emita una supresión por abreviatura. Así se comprueba que la lista explícita no produce coincidencias por subcadena.


## Corrección de límites en abreviaturas punteadas — política 0.2.2 / runtime 0.4.2

La regresión negativa detectó un caso real de subtoken: en abreviaturas punteadas como la forma rusa «т.д.», la letra final podía coincidir con otra abreviatura más corta a causa del punto interno. La detección ahora considera que un punto unido a letras por ambos lados pertenece al mismo token, y no funciona como límite para reconocer un fragmento.

- Se bloquean coincidencias parciales antes y después de puntos internos.
- Se conserva el reconocimiento completo de las formas abreviadas declaradas.
- Los casos de prefijo/sufijo alfanumérico recorren las 156 entradas; se mantiene la verificación de spans UTF-16.
- Runtime: 0.4.2. Política de puntuación: 0.2.2.

La corrección no amplía el catálogo lingüístico ni convierte sus reglas candidatas en normas gold.


## CI terminal — corrección de límites en abreviaturas punteadas 0.2.2 / runtime 0.4.2

Código probado: [commit 62d8b80](https://github.com/jmpixelapp-jpg/desarrollo/commit/62d8b80b9c4225d5ea9f507a3f4995eee8d32f66).

- Área 1 [workflow #47130670610](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47130670610): **success**, build/type-check y **1.943/1.943 pruebas**, cero fallos; auditoría de paquetes lingüísticos, muestras de los 30 idiomas y preflight completados.
- Integración transversal [workflow #47130670667](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47130670667): **success**; builds de Áreas 1/2/3, suites Área 1 **1.943/1.943**, Área 2 **1.135/1.135**, Área 3 **2.303/2.303**, contratos **23/23**, auditoría QA y revisión de integración completadas.
- El control positivo ejercita las **156 abreviaturas** configuradas en 27 políticas; el control negativo agrega **312 contextos** (prefijo/sufijo alfanumérico), sin coincidencias parciales.
- Los pasos de adquisición externa en vivo quedaron omitidos: esta ejecución no descargó ni importó nuevos registros Tatoeba/Common Voice.

La corrección queda validada por CI propio y transversal. Las abreviaturas son reglas candidatas no gold; quedan pendientes las tres políticas sin inventario, la revisión lingüística humana y la validación por variantes.


## Segmentación de oraciones con comillas rectas — runtime 0.4.3

Se detectó que las comillas ASCII rectas simples y dobles no pertenecen a las categorías Unicode de cierre Pe/Pf. Por eso un punto, interrogación o exclamación seguido inmediatamente por una comilla recta podía quedarse sin límite de oración, aunque la puntuación estuviera bien formada. El análisis de puntuación y el ensamblador de segmentos comparten ahora una lista pequeña de comillas rectas que se aceptan solo como sufijo inmediato de un terminador.

- Se cubren comillas dobles y simples en inglés, comillas dobles en francés y texto chino sin espacio tras la comilla de cierre.
- Las pruebas exigen que la comilla de cierre quede en la oración anterior, con el espacio posterior, sin perder texto ni alterar offsets UTF-16.
- Versiones: segmentador 0.3.5 y runtime público 0.4.3.

La regla no intenta resolver diálogo ni pares tipográficos completos: solo conserva comillas rectas inmediatamente posteriores a un terminador candidato.


### Distinción entre comilla recta de cierre y apertura

La comilla recta solo se incorpora a la oración previa si está directamente adyacente al terminal. Si hay espacio entre el terminal y la comilla, el espacio se conserva en la oración anterior y la comilla queda al inicio de la siguiente; así se evita absorber la apertura de una cita.


## CI terminal — comillas rectas de cierre/apertura (3 de diciembre de 2026)

Código aceptado: commit b851d04 (https://github.com/jmpixelapp-jpg/desarrollo/commit/b851d047fbd17445c8c16eeaa0fc27b87536ce6f).

- Área 1 workflow #47132485917 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47132485917): success, build/type-check y 1.945/1.945 pruebas, cero fallos; auditoría de paquetes, muestras originales de 30 idiomas y preflight completados.
- Integración transversal workflow #47132486105 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47132486105): success; builds Áreas 1/2/3, Área 1 1.945/1.945, Área 2 1.135/1.135, Área 3 2.303/2.303, contratos 23/23, auditoría QA y tests de integración completados.
- La primera iteración a91b7ea falló dos regresiones nuevas porque absorbía una comilla de apertura tras espacio. b851d04 corrigió el orden: cierres rectos adyacentes primero; espacios después. Las mismas regresiones pasan ahora.
- Los pasos de adquisición externa en vivo quedaron omitidos; este CI no descargó ni importó nuevos registros de corpus.

La corrección aceptada distingue comillas rectas de cierre pegadas al terminal de las comillas de apertura tras espacio. Mantiene reconstrucción literal y offsets UTF-16; no implementa análisis de diálogo.


### Matriz de cierre para las 30 políticas base

Las regresiones se extendieron a las 30 políticas: comilla recta doble y simple inmediatamente detrás del primer terminador declarado por cada idioma. Son 60 combinaciones del segmentador local y 60 recorridos adicionales por la API pública. Cada caso comprueba el particionado exacto, reconstrucción del texto y spans UTF-16 absolutos. No se infiere comportamiento de citas que empiezan tras un espacio; esas permanecen al inicio de la siguiente oración.


## CI terminal — matriz de comillas rectas en 30 idiomas (3 de diciembre de 2026)

Código de cobertura: commit 15d7babdb7d9d2a8bcc131ade1ed681d1cae53d0. El HEAD actual de main incluye también DATA-111 de Área 2.

- Área 1 [workflow #47133324009](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47133324009): success, **1.947/1.947 pruebas**, cero fallos; build, auditoría de los 30 paquetes, muestras y preflight completados.
- Integración transversal sobre el main actualizado [workflow #47133336874](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47133336874): success; Área 1 **1.947/1.947**, Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos **23/23**, cero fallos.
- Integración Área 2→Área 3 [workflow #47133336759](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47133336759): success; Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos consumidores/productores **16/16**.
- Cobertura nueva: 30 políticas × dos comillas rectas (simple/doble), directamente en el segmentador y a través de `processLanguageDocument`: **120 contextos**. Todos verifican particionado, reconstrucción del texto y offsets UTF-16 absolutos.
- La integración actual incluye DATA-111, que prepara una cola CJK reproducible, conserva separados los canales n-grama/ICU y bloquea promoción automática. CI de Área 2→3 demuestra compatibilidad, no revisión humana de candidatos.
- No hubo adquisición live de corpus en el workflow propio de Área 1; Tatoeba y Common Voice no se importaron por estos pasos.

Versión validada en esta línea: runtime público **0.4.3**, segmentador **0.3.5**. La matriz comprueba un caso de comilla recta adjunta por idioma base; no certifica reglas dialogales ni variantes regionales.


## Selección provisional en fixtures controlados — cobertura sintética 30/30

La suite de selección añade un fixture léxico controlado para cada uno de los 30 idiomas base. Cada fixture presenta cuatro marcadores curados, repite el patrón hasta superar el mínimo de longitud, y exige que el candidato esperado alcance el umbral de marcadores y una ventaja de separación de al menos dos señales. Se comprueba que la etiqueta oficial siga en und, que el resultado requiera revisión independiente, que las variantes sigan como no evaluadas y que los spans UTF-16 correspondan al texto literal.

Límite: estos casos verifican el contrato del selector frente a señales sintéticas construidas con su propio catálogo. No son textos naturales independientes, no miden precisión/recall y no calibran un detector real. La aceptación de producto sigue necesitando corpora externos representativos, holdout por documento, revisión humana nativa y métricas por género/variante.


## CI terminal — selección provisional 30/30 en fixtures controlados (3 de diciembre de 2026)

Código de prueba: commit 966686f86294787bcf39f378196c76ae36d6a87d.

- Área 1 [workflow #47134565926](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47134565926): success, build/type-check y **1.948/1.948 pruebas**, cero fallos; auditoría de los 30 paquetes lingüísticos, muestras originales y preflight completados.
- Integración transversal [workflow #47134565907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47134565907): success; builds de las tres áreas, Área 1 **1.948/1.948**, Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos compartidos **23/23**, cero fallos.
- Se añadieron cuatro marcadores controlados por idioma para los 30 idiomas base. Los 30 casos devolvieron el candidato de fixture, cumplieron separación mínima, preservaron language.tag = und, requirieron revisión y mantuvieron las variantes sin evaluar.
- Se comprueban también spans UTF-16 exactos y que la salida no se transforme en asignación oficial.

Límite: los marcadores de test salen del catálogo que usa el propio selector; son fixtures sintéticos de contrato, no evaluación independiente. No miden precisión/recall, no calibran un detector ni autorizan asignación automática. La evaluación nativa y gold por variante sigue pendiente. En esta ejecución no se descargó corpus Tatoeba/Common Voice (pasos live omitidos).


### Abstención en texto mixto y escrituras compartidas

Se añaden dos regresiones negativas para el selector: (1) un único bloque con marcadores equilibrados de inglés y español debe abstenerse por separación insuficiente; (2) texto árabe con escritura compatible entre árabe/persa/urdu y señales léxicas débiles debe abstenerse por evidencia insuficiente. Ambos casos mantienen language = und y no producen candidato provisional. Son controles sintéticos de ambigüedad, no una medición de detección de idioma mixto en documentos naturales.


## CI terminal — abstención de selector en mezcla/escritura compartida (3 de diciembre de 2026)

Código probado: commit fffbdda0c30ad5e07c68673455b332cd583394bb.

- Área 1 [workflow #47135354453](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47135354453): success, build/type-check y **1.950/1.950 pruebas**, cero fallos; auditoría de paquetes, muestras originales y preflight completados.
- Integración transversal [workflow #47135354449](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47135354449): success; builds de Áreas 1/2/3, Área 1 **1.950/1.950**, Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos **23/23**, cero fallos.
- Los 30 fixtures controlados de selección continúan pasando; se suman dos negativos: señales equilibradas de inglés/español (abstención por separación insuficiente) y escritura árabe compartida entre árabe/persa/urdu con marcadores débiles (abstención por evidencia insuficiente).
- Ambos negativos requieren salida oficial und y ningún candidato provisional. El selector sigue requiriendo revisión independiente en los casos positivos.
- Live Tatoeba/Common Voice y preparación externa quedaron omitidos; no se añadió corpus en esta ejecución.

Límite: los casos negativos son sintéticos. No acreditan una tasa de error para mezcla natural ni una detección automática calibrada; la etiqueta oficial sigue sin asignarse.


## CI terminal — puntuación base 30/30, variantes 67/67 y seis codificaciones públicas — 3 de diciembre de 2026

Se cerró una tanda de regresiones ejecutadas mediante `processLanguageDocument`, no solo desde módulos aislados:

- `tests/runtime-30-punctuation-integration.test.mjs`: recorre las 30 políticas base; verifica señal de puntuación terminal cuando la muestra la contiene, segmentación de oración, reconstrucción literal y spans UTF-16. El tailandés conserva deliberadamente una muestra sin signo terminal final; no se inventa puntuación.
- `tests/runtime-abbreviation-regressions.test.mjs`: las 27 políticas con abreviaturas declaradas se prueban en el runtime público; el punto de abreviatura se registra como `pause-or-abbreviation`/`known-abbreviation` y no divide falsamente la oración.
- `tests/regional-punctuation-runtime-coverage.test.mjs`: recorre las 67 etiquetas regionales no-base registradas y confirma que la política heredada del idioma base se declara explícitamente (`base-language-inherited`, `regionalVariantRulesApplied=false`), con spans numéricos UTF-16 exactos. No afirma reglas regionales propias.
- `tests/runtime-document-encoding-integration.test.mjs`: procesa UTF-8, UTF-16LE/BE, UTF-32LE/BE y Windows-1252 por la API pública; comprueba BOM/codificación, bytes, longitud UTF-16, reconstrucción y los tres recorridos de segmentación. Las muestras UTF-32 incluyen caracteres suplementarios.
- `tests/runtime-word-connectors.test.mjs`: amplía el caso francés para comprobar el guion de no separación U+2011 (`arc‑en‑ciel`) como conector interno, además de apóstrofos y ZWNJ en los otros ejemplos.

**Defecto real corregido:** el lector binario y el mapa byte↔UTF-16 ya aceptaban UTF-32, pero el modelo canónico rechazaba sus snapshots: la validación calculaba un BOM de dos bytes y omitía UTF-32LE/BE de las listas permitidas de codificación y BOM. `src/canonical-document-model.ts` ahora reconoce ambos encodings, sus BOM de cuatro bytes y el tamaño esperado del mapa. No se relajó la validación de bytes, puntos de código ni offsets.

**CI final sobre `main`**: Área 1 [#47163141895](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47163141895) — build/type-check y **2.031/2.031 pruebas**, 0 fallos. Integración transversal [#47163141152](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47163141152) — Área 1 **2.031/2.031**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, contratos reales **23/23**; total **5.500/5.500**, `success`.

Los casos nuevos validan recorridos técnicos y contratos de candidatos. No equivalen a revisión lingüística nativa, evaluación gold, normas tipográficas aprobadas ni reglas propias para cada variante. La detección automática calibrada, morfología, sintaxis y paridad Android/Electron/macOS/Windows siguen pendientes.


## Abreviaturas hebreas con geresh/gershayim — 2026-12-03

La ruta pública `processLanguageDocument(input)` reconoce ahora las marcas internas de las abreviaturas hebreas declaradas (`ד״ר`, `גב׳`, `עמ׳`). El perfil de puntuación registra U+05F3/U+05F4 como `pause-or-abbreviation` y conserva la clasificación de comas y terminadores reales. El segmentador ortográfico mantiene la marca dentro de la palabra cuando corresponde, sin normalizar ni editar el manuscrito.

Versiones: runtime **0.4.4**, segmentación **0.3.6**, puntuación **0.2.5**. La optimización usa un inventario precomputado de marcadores por idioma y evita comprobar todas las abreviaturas contra cada signo de puntuación.

Regresión pública: `tests/runtime-abbreviation-regressions.test.mjs` procesa un documento hebreo con prefijo emoji, comprueba geresh/gershayim, offsets UTF-16, coma y dos oraciones reconstruidas literalmente. `tests/runtime-word-connectors.test.mjs` verifica además las palabras candidatas y la suite de documento actualiza la expectativa para contar las marcas internas más el punto opcional.

Validación final en el commit `940d90196f31508beb96e5d1c5a58fbb703ae24a`:
- Área 1 [#47167599221](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47167599221): type-check/build, **2.037/2.037 pruebas**, benchmarks, auditoría de paquetes y verificación de muestras: **success**.
- Integración cruzada [#47167599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47167599466): builds y suites Área 1 **2.037/2.037**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración real **23/23**; workflow **success**.

El alcance sigue siendo una regla ortográfica/puntuación candidata para abreviaturas conocidas. No se certifica toda la ortografía hebrea, no se añade análisis morfológico y RUNTIME-30 continúa abierto a revisión competente y cobertura de los otros casos/variantes.


## Límites estrictos de abreviaturas hebreas — 2026-12-03

La unión de geresh/gershayim se restringió al inventario explícito de abreviaturas hebreas del proyecto. Formas declaradas como `ד״ר` y `גב׳` permanecen como palabras candidatas; una secuencia final no declarada como `שלום׳` mantiene el geresh como puntuación separada. El cambio evita que una regla ortográfica candidata se aplique por semejanza superficial a cualquier palabra hebrea.

La regresión `runtime-word-connectors.test.mjs` comprueba el caso positivo y negativo por `processLanguageDocument`, con emoji inicial y reconstrucción exacta; `language-segmenter.test.mjs` repite ambos contratos en la API de segmentación. La versión de segmentación es **0.3.7**; el runtime público permanece en **0.4.4**.


## Grafemas UAX #29 propios — RUNTIME-30 0.4.6

La capacidad `graphemeSegmentation` cambia a `project-owned-uax29-unicode-18.0.0`. El auditor de límites usa el algoritmo propio `segmentExtendedGraphemes` y tablas UCD 18.0.0; no requiere `Intl.Segmenter`. Se conservan rangos UTF-16 absolutos, reconstrucción literal y rechazos para UTF-16 malformado/presupuestos excedidos.

La suite prueba los 853 casos oficiales de `GraphemeBreakTest.txt`, generación determinista de tablas y operación de la API pública con `Intl.Segmenter` temporalmente deshabilitado. La antigua dependencia de `Intl.Segmenter` en la segmentación léxica de chino, japonés y tailandés fue retirada; todas las rutas actuales usan backend project-owned. El resto de la aceptación lingüística RUNTIME-30 (revisión gold, variantes y análisis morfosintáctico) sigue abierto.

## CI terminal RUNTIME-30 0.5.0 — 2026-12-03

La suite pública cubre el procesamiento de documento con ICU desactivado para los 30 idiomas base con fixtures contractuales de léxico propio, y 27 idiomas adicionales sin léxico mediante el tokenizador ortográfico propio. Para zh/ja/th sin léxico aprobado se verifica el estado global `partial`, texto fuente intacto, salida léxica `other` sin palabras inventadas y offsets UTF-16 válidos. Puntuación aislada y cifras tailandesas reconocidas no generan un falso parcial.

CI Área 1 [#47192672607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47192672607): **2.075/2.075 PASS**, cero fallos; type-check/build, auditoría y muestras base aprobadas. CI transversal [#47192672503](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47192672503): Área 1 **2.075/2.075**, Área 2 **1.160/1.160**, Área 3 **2.425/2.425** e integración real **23/23**; **5.683/5.683 PASS**.

Los fixtures de API son sintéticos/contractuales, no aprobaciones de hablantes nativos ni gold. Los 80 candidatos por idioma zh/ja/th siguen pendientes de revisión nativa. El runtime puede conservar documentos en estado parcial, pero RUNTIME-30 continúa abierto para certificación lingüística, variantes, morfología/sintaxis y paridad multiplataforma.



## Validación 30 bases + 67 variantes — CI cruzada, 2026-12-03

La revisión `236d54bb3d2341d229c073596f135808999c4cf0` pasó [Área 1 #47205691979](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691979) y [Cross-area #47205691789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691789), ambas en **success**. Área 1: type-check/build y **2.112/2.112 PASS**; Área 2: **1.167/1.167 PASS**; Área 3: **2.487/2.487 PASS**; integración real entre las tres áreas: **23/23 PASS**. Se ejecutó el test `RUNTIME-30 no mezcla las 67 variantes BCP 47 declaradas al usar léxicos exactos sin ICU`: cada tag regional aceptado atraviesa `processLanguageDocument` con su léxico asociado a la variante exacta e `Intl.Segmenter` desactivado.

Esta evidencia comprueba el enrutamiento de locale, el recorrido del runtime propio y la preservación de texto/offsets para los 67 tags catalogados. No valida que esas variantes sean dialectos equivalentes ni constituye revisión nativa/gold, corpus real, ni aprobación lingüística de las muestras. Los paquetes léxicos AI-assisted mantienen su estado `pending-native-speaker-review` y no se promovieron al runtime.


## Seguridad de offsets y controles direccionales — 2026-12-03

- `analyzeLanguagePunctuation` rechaza `startUtf16 + text.length` cuando supera `Number.MAX_SAFE_INTEGER`, con `source-offset-overflow`; el bloque vacío en el extremo seguro sigue siendo válido.
- `profileUnicodeScriptAndDirection` avanza a motor **0.2.1** y distingue LRO/RLO de los errores de balance. Se retienen hasta 256 spans de sobreescritura; además, la lista de incidencias estructurales conserva como máximo 1.024 ubicaciones. `issueCount` y `omittedIssueCount` mantienen la trazabilidad total, y `balanced` usa el recuento completo.
- Las pruebas unitarias verifican overflow, RTL/LTR override, offsets absolutos y límite de memoria; una prueba del runtime público y otra de integración comprueban propagación en documentos.
- Esta auditoría es una señal de seguridad estructural, no una implementación UBA ni un veredicto de contenido malicioso.


### Hardening de offsets y controles de sobreescritura bidi — CI 2026-12-03

El runtime y sus adaptadores ahora reportan `source-offset-overflow` si la suma de un offset UTF-16 absoluto y el tamaño del bloque supera `Number.MAX_SAFE_INTEGER`. No se producen spans aproximados. El cambio abarca puntuación (policy 0.2.5), perfil Unicode, candidatos lingüísticos y evidencia segmentada por oración.

El motor público avanza a **0.6.4** por la nueva advertencia de documento `bidi-directional-overrides:<nodeId>`. El perfil Unicode es **0.2.1** y la política de puntuación es **0.2.5**. Los controles se reportan sin reordenar ni modificar el texto; no se afirma implementar UAX #9 visual.

Para RTL/LTR mixto, `controlAudit` informa LRO/RLO y el motor público añade `bidi-directional-overrides:<nodeId>`. Se retienen como máximo 256 ubicaciones y se declara el resto. `balanced` conserva su significado estructural; esto no implementa UBA/UAX #9 visual.

[CI cruzada #47207828220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828220), `af1e0f65dabc5beee87cec9e3923051a6ef97331`: Área 1 2.119/2.119; Área 2 1.167/1.167; Área 3 2.498/2.498; integración real 23/23; type-check/build y benchmarks en success.


## Validación terminal runtime 0.6.4 / bidi 0.2.1 — 2026-12-03

[Área 1 #47208706712](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706712) y [integración cruzada #47208706693](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706693), commit `68e359c0f7c31654a8812d828943b81b0a71f05e`: ambas en **success**. Type-check/build y benchmarks aprobados; Área 1 **2.120/2.120**, Área 2 **1.172/1.172**, Área 3 **2.499/2.499**, contratos reales **23/23**, cero fallos.


## Normalización canónica propia — Unicode 18.0.0

El runtime utiliza ahora `normalizeUnicodeCanonical` para las formas NFC/NFD y `foldUnicodeCase` para las claves de comparación. Ambos usan tablas propias UCD 18.0.0, sin delegar esas operaciones a `String.prototype.normalize`, `toLocaleLowerCase`, ICU o CLDR. El normalizador se exporta desde `src/index.ts`; el generador `scripts/generate-unicode-normalization-data.mjs` reproduce descomposiciones, CCC y composiciones y `verify:unicode-normalization` comprueba tablas, build, auditoría estática y tests.

La batería `NormalizationTest.txt` recorre sus 20.171 filas con diez comprobaciones NFC/NFD por fila (**201.710 aserciones normativas**). El motor reversible avanza a **0.3.0** y sus offsets se siguen calculando por grafema. Los mapas históricos 0.1.0/0.2.0 solo se restauran tras cotejar el texto y los límites con el normalizador actual; cualquier discrepancia se rechaza.

El entrenador y el scorer de n-grama comparten el plegado Unicode 18.0.0 y el esquema de perfil **1.1.0**; los artefactos 1.0.0 no se tratan como equivalentes. Esto fija normalización y plegado, no toda la paridad de hosts ni la aceptación lingüística gold.


## Runtime público 0.6.6 — motor lingüístico determinista y fronteras de entrada seguras

El motor público pasa a **0.6.6** porque ahora declara y aplica una política determinista project-owned para CJK/Thai, además de encapsular excepciones inesperadas de los objetos de entrada dentro de los contratos de resultado. Se conserva el esquema de respuesta 1.0.0 y los errores públicos usan mensajes genéricos; nunca se devuelve el texto original de una excepción.

Las fronteras protegidas son:
- `processLanguageDocument`: devuelve un rechazo `runtime-processing-failed` con etapa `internal`.
- `readTextDocument`: devuelve `invalid-input` si un getter/proxy impide inspeccionar el documento.
- `loadApprovedLanguageLexiconFromPackage`: la API asíncrona devuelve `rejected` y no deja escapar una promesa rechazada inesperadamente.
- `segmentLanguageText` y `analyzeLanguagePunctuation`: devuelven fallos tipados `invalid-input`.
- `scoreCharacterNgramProfileEvidence` y `scoreCharacterNgramProfileJsonEvidence`: contienen excepciones en la entrada de los perfiles estadísticos privados.

La evidencia estadística n-grama sigue siendo opcional y separada del flujo obligatorio del documento. Sus puntajes son log-verosimilitudes ortográficas: no son probabilidades, no están calibrados, no producen asignación lingüística y mantienen `language.tag = und`. El normalizador del scorer usa NFC y Full Case Folding propios de Unicode 18.0.0; la advertencia del resultado ya no lo atribuye incorrectamente a los datos del host. La paridad entre Node, navegador, WebView y Electron aún requiere validación independiente.

### Pruebas

Se añadieron regresiones con getters, proxies y accesores anidados que lanzan excepciones en cada frontera. Las pruebas verifican el rechazo tipado y que los mensajes privados de las excepciones no se filtren.

**Versión de motor:** `0.6.6` · **Esquema:** `1.0.0`. Esta versión no declara completada la detección automática ni la aceptación lingüística gold de los 30 idiomas.


## Runtime público 0.6.7 — contrato explícito para CJK/Thai — 2026-12-03

Se corrige la declaración pública `capabilities.wordSegmentation`: ahora identifica la ruta como `project-owned-whitespace-or-reviewed-lexicon-with-explicit-partial-for-zh-ja-th`. El motor nunca utiliza ICU/CLDR ni `Intl.Segmenter` como fallback de segmentación léxica. En chino, japonés y tailandés, la ausencia de un léxico propio aprobado produce `partial`, preserva las secuencias no clasificadas como `other` y no inventa fronteras de palabra; con un léxico aprobado para la variante exacta aplica la coincidencia máxima del motor propio.

El cambio alinea el contrato observable con el comportamiento ya implementado, incrementa la versión pública a **0.6.7** y añade aserciones para los tres idiomas que comprueban explícitamente que la capacidad declarada no promete fallback del host. No introduce nuevas afirmaciones de precisión lingüística ni cambia el requisito de revisión nativa del léxico.


## LNG — prudencia léxica para vietnamita — 2026-12-03

Los espacios vietnamitas separan sílabas ortográficas y no garantizan palabras compuestas. El segmentador **0.4.7** deja de presentar automáticamente cada sílaba como `word`: sin léxico propio aprobado para la variante exacta, preserva la entrada como `other`, conserva todos los offsets y devuelve `partial`. Con términos revisados, como `sinh viên`, el trie propio puede unir las sílabas; el procesamiento solo emite las entradas aprobadas.

El runtime público **0.6.8** y el perfil declarativo **1.3.0** exponen la misma limitación. Las pruebas cubren la ruta parcial sin `Intl.Segmenter`, la reconstrucción exacta y la ruta con léxico aprobado. La cobertura de textos gold y revisión nativa sigue pendiente.


## RUNTIME-30 0.6.10 — conectores léxicos ortográficos más conservadores

La API pública aplica el mismo criterio actualizado del segmentador: los conectores internos de palabra admitidos son apóstrofos y los tres guiones ortográficos definidos por el motor. Las rayas U+2012/U+2013 y el guion bajo U+005F quedan como separadores de puntuación, no como parte de una palabra. La prueba de segmentación recorre las 26 bases con espacios; el documento mantiene su grafía original, spans UTF-16 contiguos y reconstrucción exacta.


## RUNTIME-30 0.6.11 — auditoría estructural de delimitadores por locale

La API de puntuación expone `delimiterAudit` (schema 1.1.0, política 0.2.7): cantidad de tipos de pares admitidos por la política, pares coincidentes, aperturas sin cierre, cierres sin apertura y `balanced`. El mapeo es propio y solo se activa cuando el locale declara ambos extremos; incluye `¿…?` y `¡…!` donde corresponda. U+2019 se ignora como cierre cuando funciona como apóstrofo ortográfico (por ejemplo, en francés).

La integración pública ejecuta un caso equilibrado y otro desequilibrado para cada una de las 30 lenguas base. Las pruebas verifican offsets absolutos y la advertencia por bloque; no modifican el texto ni convierten una advertencia estructural en un error de segmentación. Esta función no es análisis gramatical ni resolución bidi visual.


## RUNTIME-30 0.6.12 — tokens numéricos basados en Unicode Nd

El runtime hereda de LNG-004A 0.4.9 una clasificación más estricta: solo los dígitos decimales Unicode `Nd` forman tokens `number`. Las categorías `Nl` y `No` ya no entran por error en esos tokens; siguen en el documento original y se representan conservadoramente como `other`. Se validó el recorrido público en las 30 lenguas base con dígitos de nueve escrituras y con numerales romanos, superíndices, fracciones y números encerrados. El ajuste preserva la reconstrucción exacta y los offsets UTF-16; no implementa conversión de numerales, parsing de fórmulas, morfología ni semántica numérica.


## RUNTIME-30 0.6.13 — cifras decimales con tabla Unicode propia y fijada

El segmentador aplica una tabla generada desde el UCD Unicode 18.0.0 del repositorio: 770 code points `Nd` en 72 rangos, con búsqueda binaria project-owned y sin dependencia de la versión Unicode de Node, navegador, WebView o Electron para esta propiedad. Se verifican todos los puntos de código y la salida reproducible del generador; la prueba end-to-end recorre las 30 lenguas base. No supone parsing de numerales escritos, fórmulas, morfología ni certificación gold.


## RUNTIME-30 0.6.14 — perfil de escritura reproducible, Unicode 18.0.0

El perfil de escritura deja de depender de las expresiones regulares Unicode de Node/ICU para reconocer letras y escrituras. El proyecto genera y versiona rangos desde `UnicodeData.txt` y `Scripts.txt` de Unicode 18.0.0: **158.172 code points Letter en 694 rangos** y **249 rangos Script** para las 13 escrituras usadas en el catálogo (latina, cirílica, griega, árabe, hebrea, han, hiragana, katakana, hangul, devanagari, bengalí, tailandesa y tamil). Las tablas expanden correctamente los pares `First`/`Last` de UnicodeData y el generador valida orden y ausencia de solapamientos.

La clasificación usa búsqueda binaria project-owned. Las letras de scripts no incluidos no se pierden: cuentan como letras no clasificadas, y el idioma permanece `und`. El cambio elimina la dependencia de la versión Unicode del host para este perfil de escritura; no es detección automática de idioma ni resolución visual UAX #9.


## Ejecución multilingüe por lotes — API pública

La función `processLanguageDocumentBatch(documents)` ejecuta entre 1 y 30 documentos (se permiten varios documentos del mismo idioma) mediante el mismo pipeline público `processLanguageDocument`. Conserva el orden de entrada, procesa cada documento de forma aislada y devuelve un resultado independiente por índice; un locale no admitido o un documento parcial no cancela el resto del lote.

La salida contiene contadores separados para documentos procesados (solo resultados `complete`/`partial`), y resultados `rejected` y `unavailable`, además de `coverage.processedBaseLanguages` y `coverage.missingBaseLanguages`. La cobertura se calcula solo a partir de documentos que devolvieron una estructura completa o parcial. Un lote puede demostrar que sus 30 rutas base se ejecutaron y aun así quedar `partial` cuando un idioma necesita recursos propios pendientes de aprobación (actualmente, sin léxico revisado, zh/ja/th/vi siguen parciales).

El límite de 30 documentos permite una pasada de validación de las 30 bases sin convertir el número de fixtures en aceptación lingüística. La ejecución es secuencial y determinista; los límites de bytes, texto, bloques y segmentos de `processLanguageDocument` continúan aplicándose a cada documento. La API no detecta automáticamente el idioma, no traduce, no entrena modelos y no convierte las salidas en gold.

Exportaciones: `processLanguageDocumentBatch`, `LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION` y `MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS`. La suite añade una ejecución 30/30 en una sola llamada, reconstrucción y orden por documento, aislamiento de un locale rechazado y límites de lote.


## RUNTIME-30 0.6.15 — clasificación ortográfica y de puntuación Unicode 18.0.0

Se fijan a UCD 18.0.0 las categorías Unicode que utiliza el segmentador y el extractor de indicios: Letter/Mark, Number, Punctuation, Symbol, Currency Symbol, Pe/Pf y White_Space. Las marcas, números, puntuación, símbolos y divisas se resuelven desde rangos propios; White_Space procede de `PropList.txt`. La extracción de palabras candidatas usa el mismo clasificador y conserva los rangos literales del original. El comportamiento ya no depende de la versión Unicode del host para estas categorías.


## RUNTIME-30 0.6.16 — controles bidi versionados con Unicode 18.0.0

El perfil estructural bidi consulta la propiedad `Bidi_Control` desde la tabla propia UCD 18.0.0 (12 puntos de código en 4 rangos), no desde propiedades Unicode del host. Se mantienen la auditoría estructural de embeddings/overrides/isolates, los offsets UTF-16 y la limitación explícita: no implementa UAX #9 ni reordenamiento visual.


## RUNTIME-30 0.6.17 / batch schema 1.1.0 — cobertura léxica agregada por lote

`processLanguageDocumentBatch` devuelve ahora `lexicalCoverage` junto a la cobertura de documentos. El informe ofrece un estado global y un detalle `byBaseLanguage` para todos los idiomas que aportaron métricas léxicas. Cuenta documentos distintos, combinaciones documento-bloque-locale, candidatos de palabra y corridas léxicas no clasificadas.

La estrategia separa:
- `orthographic-candidate / candidate-only`: 26 bases con división ortográfica propia por espacios y signos. Es un límite candidato, no una validación lexical gold.
- `no-approved-lexicon / unclassified`: zh, ja, th y vi cuando no hay léxico propio aprobado para la variante declarada. Conserva las secuencias como `other` y no inventa palabras.
- `approved-first-party-lexicon / covered|partial`: cuando se suministra un inventario aprobado para el locale exacto, informa cuántas entradas se utilizaron y cuántas corridas quedan sin clasificar.

Cuando la mezcla de idiomas o documentos produce estrategias/estados distintos, los agregados globales son `mixed`; el desglose por base evita perder la diferencia. `approvedLexiconEntryUses` suma usos por bloque, no entradas únicas del repositorio. Para lotes vacíos/rechazados, la cobertura léxica es `not-applicable`.

La prueba de integración ejecuta las 30 bases en un lote, espera 26 estados `candidate-only`, cuatro `unclassified` y un agregado `mixed`; también valida que un documento rechazado no detenga los demás. Esta métrica describe la ejecución del runtime, no certifica revisión nativa/gold, ni activa descarga o entrenamiento con corpus externos.
