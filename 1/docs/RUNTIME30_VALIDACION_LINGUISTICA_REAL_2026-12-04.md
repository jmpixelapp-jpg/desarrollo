> **AVISO DE VIGENCIA — 2026-12-06:** este documento conserva resultados y requisitos históricos del 4–5 de diciembre. Las referencias a validación humana obligatoria, doble revisión, adjudicación externa, autenticación de hablantes y aceptación 0/30 o 0/97 pertenecen a la política anterior y quedan sustituidas. RUNTIME-30 no requiere validación humana externa; el asistente asume la evaluación lingüística interna por IA conforme a [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). La política vigente de corpus es `OWNER-CC0-PD-TRAINING-2026-12-05`, no la política test-only descrita en el registro histórico.

# RUNTIME-30 — desarrollo práctico y aceptación lingüística

**Fecha de actualización:** 2026-12-05 (America/Sao_Paulo) — verificación técnica CI cerrada  
**Rama:** \`main\`  
**Ámbito:** \`1/\` — runtime lingüístico TypeScript  
**Política de datos vigente:** `OWNER-CC0-PD-TEST-VALIDATION-2026-12-05`; solo adquisición temporal de la allowlist cerrada CC0/dominio público para pruebas funcionales y validación técnica de RUNTIME-30. Sin entrenamiento, modelos/perfiles/n-gramas, datasets derivados ni incorporación al producto.

## Actualización 2026-12-05 — reporte real de cobertura por capa

El ensayo con literatura autorizada informa ahora qué capas se ejecutan realmente. La lectura y reconstrucción exacta no implican análisis morfológico, sintáctico, semántico o pragmático si no se suministran recursos lingüísticos revisados. Véase [reporte por capa](RUNTIME30_REAL_TEXT_LAYER_COVERAGE_2026-12-05.md). La aceptación independiente se mantiene en 0/30 idiomas y 0/97 variantes.

## Estado de aceptación — no confundir ejecución con comprensión validada

La aceptación lingüística acreditada sigue en **0/30 idiomas** y **0/97 variantes regionales**. Este número no cambia por compilar, ejecutar fixtures sintéticos, cargar recursos marcados como aprobados en pruebas ni por la existencia de interfaces de paquete. Para cambiarlo se necesitan casos gold por idioma y variante, revisión independiente por hablantes competentes, adjudicación de desacuerdos, métricas y evidencia verificable.

Las pruebas nuevas de esta entrega verifican contratos de ejecución con material sintético. No son muestras de corpus real, no prueban comprensión general y no cuentan como validación nativa.

## Trabajo implementado en esta entrega

### 1. Comprensión morfológica y sintáctica

Se conserva y conecta el trabajo preexistente:
- \`language-morphology.ts\`: búsqueda morfológica revisada con Unicode Full Case Folding; preserva el texto y sus offsets, aplica el modo turco y mantiene todas las homografías y formas desconocidas.
- \`language-morphology-paradigms.ts\` (motor `0.3.0`): loader de reglas productivas opcionales, propias, revisadas y exactas por variante BCP 47. Las reglas declaran UPOS, rasgos UD de entrada/salida y operaciones explícitas de prefijo/sufijo; soportan prefijación, sufijación y circunfijos en una derivación. Para formas irregulares, admiten el par `sourceLemma`/`replaceStem`, que exige coincidencia exacta del lema fuente tras NFC y nunca se generaliza a otros lexemas con el mismo UPOS/FEATS.
- El runtime acepta \`approvedMorphologyParadigmRules\`; una forma generada conserva la entrada base y la procedencia completa de la regla (recurso, SHA-256, derechos, evidencia, revisores, fecha y transformación).
- Se implementaron \`combineApprovedLanguageMorphologyEntryCollections\` y \`combineApprovedLanguageMorphologyParadigmRuleCollections\`. Solo combinan arrays producidos por loaders verificados, validan variantes, hashes e identidades, y permiten usar recursos distintos en los bloques de un documento multilingüe.
- \`language-syntax.ts\`: consulta anotaciones de oración completa con Unicode Full Case Folding; remapea tokens, constituyentes, cláusulas y conectores a offsets UTF-16 originales. Si un límite cae dentro de un grafema expandido, descarta esa anotación.
- \`language-morphosyntax-relations.ts\`: cruza evidencia morfológica y sintáctica sin inventar etiquetas.

**Límite vigente:** la generación ejecuta reescrituras explícitas de prefijos/sufijos —incluidos circunfijos— y sustituciones irregulares de raíz limitadas por `sourceLemma`, siempre desde paquetes revisados para la variante exacta. Cada regla aplica una sola derivación desde la entrada base y nunca encadena formas generadas. Esto no es todavía un generador completo de flexión para los 30 idiomas: no deduce paradigmas, no cubre automáticamente infijos, reduplicación, morfología templática/no concatenativa ni lemas sin regla explícita. La sintaxis sigue necesitando una anotación estructural revisada para la oración. La aceptación morfosintáctica general sigue pendiente.

### 2. Interpretación contextual real

Nuevo módulo: \`language-semantic-context.ts\`.

Capacidades:
- recibe sentidos alternativos explícitos para una forma;
- contrasta pistas positivas y contradictorias presentes en la misma oración;
- conserva la evidencia y sus offsets UTF-16 contra el texto original;
- selecciona un sentido solo cuando supera el umbral configurado;
- devuelve \`ambiguous\` o \`abstained\` cuando la evidencia no permite elegir;
- carga recursos solo desde paquetes propios con manifiesto, revisión, procedencia y SHA-256 verificados;
- usa normalización canónica y Unicode Full Case Folding del proyecto, no las APIs de normalización del host;
- busca tanto las formas como las pistas contextuales sobre una proyección plegada por grafema y conserva un mapa a los offsets UTF-16 del original;
- reconoce expansiones de plegado como `ß → ss` sin modificar el manuscrito ni los spans públicos;
- exige límites de palabra para formas y pistas en idiomas segmentados por espacios, evitando falsos positivos dentro de palabras mayores.
- aplica el plegado Turkic para las variantes turcas y conserva los offsets de las formas `I/İ/ı/i` en el texto original.
- exige que cada coincidencia plegada empiece y termine en límites de grafema; prohíbe tomar solo una parte de una expansión como `ss` procedente de `ß`.

**Corrección de ejecución:** el motor contextual se actualizó a la versión `0.2.0`. Antes de esta corrección, el validador aceptaba entradas con equivalencia de case folding, pero la búsqueda en texto seguía siendo literal y sensible a mayúsculas. Esa inconsistencia quedó corregida en el runtime.

Está conectado a \`processLanguageDocument\` mediante \`approvedSemanticContextEntries\` y \`semanticContextProfiles\`.

**Límite vigente:** es una capa conservadora basada en pistas declaradas. No equivale a comprensión semántica abierta, razonamiento sobre discurso, ironía o implicaturas generales. Su cobertura de datos por idioma sigue pendiente.

### 3. Relaciones semánticas completas

Nuevo módulo: \`language-semantic-relations.ts\`.

Capacidades:
- carga marcos semánticos propios, revisados y con integridad verificada;
- localiza el predicado por lema en una anotación sintáctica;
- transforma únicamente dependencias explícitas (por ejemplo, \`nsubj\` y \`obj\`) en roles declarados por el marco;
- registra UPOS esperados para los argumentos;
- cruza, cuando se suministra, morfología para distinguir confirmación, ambigüedad, ausencia y conflicto;
- conserva procedencia, hash, revisores y spans absolutos;
- no inventa participantes, causalidad ni dependencias que no estén en el análisis sintáctico.

Está conectado al procesador público mediante \`approvedSemanticRelationEntries\` y \`semanticRelationProfiles\`.

**Límite vigente:** esta implementación es una reconciliación marco-dependencia conservadora, no una extracción semántica completa. Requiere cobertura de marcos por lema, construcciones y variante regional; los conflictos y estructuras no cubiertas quedan pendientes.

### 4. Expresiones idiomáticas, pragmática y matices culturales

Nuevo módulo funcional: \`language-pragmatics.ts\`.

El mapeo Unicode de esta capa también rechaza coincidencias que comiencen o terminen en medio de un grafema expandido por Full Case Folding; conserva los spans UTF-16 del manuscrito.

Capacidades implementadas:
- carga de patrones desde paquetes propios con revisión e integridad SHA-256;
- reconocimiento de expresiones multipalabra con límites específicos del sistema de escritura;
- full case folding Unicode propio con mapa de offsets por grafema, preservando los tramos originales incluso con expansiones como \`ß → ss\`;
- patrones tipados para idiom, expresión figurada, acto de habla, marcador discursivo, cortesía e indicio de ironía;
- separación de lectura literal y figurada;
- contraste de pistas positivas y contradictorias;
- resultados \`recognized\`, \`ambiguous\` o \`candidate\`; la ausencia de evidencia no fuerza una intención;
- registro y nota cultural con procedencia versionada; no se elevan a reglas universales;
- integración pública por \`approvedPragmaticsEntries\` y \`pragmaticsProfiles\`.

Nuevo test: \`tests/language-pragmatics.test.mjs\`. Comprueba modismo con lectura literal/figurada, acto de habla indirecto, candidato sin contexto, empate, límites de palabra, integridad, locale exacto, integración pública, contratos sintéticos para los 30 idiomas y offsets tras expansión de case folding.

**Límite vigente:** reconoce patrones que existan en recursos revisados. No ejecuta inferencia pragmática abierta, ni entiende automáticamente sarcasmo, ironía, implicaturas o intención privada. Sin patrones regionales revisados, el sistema se abstiene o deja la expresión como candidata.

### 5. Validación independiente por hablantes competentes

**El evaluador técnico ya está implementado; la acreditación humana sigue pendiente y no hay aceptación nativa contabilizable.**

Nuevo módulo: \`language-independent-validation.ts\`.

Capacidades:
- carga de recursos \`gold-evaluation\` por tag BCP-47 exacto;
- exige que cada caso declare \`independent-human-adjudicated\`, dos referencias distintas de revisores, referencia de adjudicación, referencia de evidencia y fecha;
- verifica bytes, tamaño y SHA-256 antes de aceptar los casos gold;
- separa seis dimensiones: morfología, sintaxis, sentido contextual, relaciones semánticas, idiomático y pragmática;
- compara valores JSON canónicos y calcula exactitud, cobertura, acuerdos, faltantes, extras y casos discordantes;
- aplica umbrales técnicos configurables (por defecto, 50 casos y 0,95 de exactitud);
- bloquea colecciones no verificadas y mezcla de variantes.

El campo \`humanValidation.status\` permanece siempre \`not-certified\`: el código no autentica identidades, no prueba la competencia lingüística de los revisores y no verifica por sí mismo las referencias de adjudicación. Superar el umbral de métricas no cambia la aceptación acreditada.

Nuevo test: \`tests/language-independent-validation.test.mjs\`. Comprueba métricas exactas, casos incorrectos/faltantes/extras, paquetes pendientes o alterados, colecciones sin verificación, restricción de locale y contratos sintéticos para los 30 idiomas.

Para cada variante que solicite aceptación:
- conjunto gold separado de los recursos funcionales;
- mínimo dos revisores competentes identificados por referencia no pública;
- revisión ciega, registro de desacuerdos y adjudicación;
- métricas separadas para morfología, sintaxis, sentido contextual, relaciones semánticas, idiomatismos y pragmática;
- errores por género textual, registro, región y sistema de escritura;
- resultado versionado con muestras, hashes, cobertura y límites de confianza;
- autenticación humana y auditoría de la competencia por un procedimiento independiente;
- prohibido convertir una prueba sintética o una traducción automática en evidencia de hablante nativo.

## Pruebas incorporadas en esta entrega

Nuevo archivo \`tests/language-semantic-context.test.mjs\`:
- elección del sentido financiero de *bank* frente al sentido geográfico;
- elección del sentido geográfico con pistas de río;
- empate conservado como ambiguo;
- abstención por falta de evidencia;
- no coincidencia de superficies ni pistas dentro de palabras más largas;
- coincidencia de superficies/pistas en mayúsculas conservando spans originales (`BANK/CASH`);
- expansión Unicode `Straße → strasse` y pista `groß → GROSS` con offsets UTF-16 fieles al origen;
- rechazo de coincidencias de superficie y pistas que cubran solo la mitad de `ß → ss` en las capas semántica y pragmática;
- coincidencia turca `IŞIK/PARA` con plegado Turkic y offsets originales;
- restricción de locale exacto;
- rechazo de paquete pendiente y bytes alterados;
- rechazo de entradas que no vengan de un paquete verificado;
- integración con \`processLanguageDocument\`;
- contratos sintéticos de carga y ejecución para los 30 tags base.

Nuevo archivo \`tests/language-pragmatics.test.mjs\`:
- lectura literal y figurada separadas para expresiones idiomáticas;
- identificación de una petición indirecta con pistas del contexto;
- candidato sin contexto suficiente y ambigüedad por empate;
- validación de integridad, locale exacto e integración con el procesador;
- contratos sintéticos de ejecución para los 30 tags base;
- mapeo de offsets originales después de expansión Unicode de case folding.
- rechazo de expresiones y pistas que coincidan solo con una parte de una expansión de grafema (`ß → ss`).
- coincidencia turca `IŞIK/PARA` con plegado Turkic y offsets originales.

Nuevo archivo \`tests/language-semantic-relations.test.mjs\`:
- asignación de roles \`agent\` y \`patient\` solo desde dependencias explícitas;
- rechazo de herencia a otro idioma;
- bloqueo de paquetes pendientes y bytes alterados;
- rechazo de combinaciones de colecciones no verificadas;
- no inventar argumentos ausentes;
- integración con el procesador público;
- contrato sintético de paquetes y mapeos para los 30 tags base.

**Regresiones nuevas de morfología productiva y documentos mixtos** en \`tests/language-morphology.test.mjs\` y \`tests/language-data-package.test.mjs\`:
- recurso \`morphology-paradigms\` opcional, sin alterar las familias obligatorias;
- adición y sustitución de sufijos, y sustitución explícita de lema para una forma irregular;
- aplicación condicionada por UPOS, rasgos de origen y variante exacta;
- prohibición de encadenar formas generadas, rechazo de revisión pendiente, bytes alterados, origen externo y arrays copiados;
- trazabilidad de la regla desde el paquete hasta el candidato generado;
- generación mediante prefijo, sufijo y circunfijo en una derivación; compatibilidad de reglas suffix-only antiguas; rechazo de reglas sin operación.
- combinación verificada de recursos inglés/español en un mismo documento, con generación aislada por bloque y rechazo de colecciones copiadas o duplicadas.

Las pruebas de contrato por los 30 tags acreditan que el cargador y el runtime pueden ejecutarse para cada código base con fixtures sintéticos. **No acreditan que los patrones sean lingüísticamente correctos ni que los 30 idiomas estén aceptados.**

## Verificación de compilación y CI

**Verificación cerrada sobre el commit \`d2de4e94db6d4a6230f4d99ee4f8e48b559a38ac\` en \`main\`.**

- TypeScript typecheck y build: correcto.
- Auditoría de normalización Unicode dependiente del host: correcta; no quedan llamadas prohibidas a APIs de normalización del host.
- Verificación de tablas propias Unicode y full case folding: correcta.
- Matriz Node.js 26 en Linux, macOS y Windows: los tres sistemas aprobaron typecheck/build, auditorías Unicode y pruebas multilingües.
- Suite completa de Área 1: **2.210 pruebas aprobadas, 0 fallidas**; incluye pruebas de paradigmas, procedencia, variantes exactas, combinadores multilingües y ejecución de morfología productiva en bloques inglés/español, además de las regresiones Unicode morfológicas y sintácticas.
- Benchmark de flujo de documentos: aprobado; escenarios de 16 MiB y 64 MiB reconstruyeron todo el texto con offsets contiguos y máximo de un fragmento de entrada pendiente.
- Auditoría de los 30 paquetes lingüísticos propios: correcta.
- Verificación de las muestras originales de los 30 idiomas: correcta.
- Verificaciones de política que inspeccionan los flujos externos sin ejecutar descargas ni entrenamiento: correctas.

Los pasos de descarga, importación y entrenamiento sobre Tatoeba, Common Voice o UD quedaron omitidos. La política vigente permite consultar derechos/procedencia como referencia, pero no descargar, importar, guardar ni entrenar con esos corpus para este producto. No se alteró esa restricción.

**Validación de RUNTIME-30 y plantillas explícitas de raíz (5 de diciembre de 2026): la compilación TypeScript y la suite completa del Área 1 aprobaron **2.233 pruebas, 0 fallidas** en [run 47479492539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47479492539), commit probado `31f64d22e4995c50fd9c526b849cfbc20476b3f8`. Se verificaron `go → went` con lema exacto, `Maus → Mäuse` con alternancia y sufijo, prefijo, circunfijo, rechazo de sustituciones irregulares ausentes/vacías y la regresión Markdown U+2029. También pasó la prueba de consistencia del índice y el estado operativo, que antes conservaba fecha e IDs históricos.

El motor morfológico ahora expone `0.7.0` y el motor de paradigmas `0.4.0`. Se añadió `radicalTemplate`: los marcadores `{1}`…`{5}` sustituyen clusters de grafema Unicode tomados de una raíz explícita; las primeras apariciones deben ser contiguas y ordenadas, se permiten repeticiones posteriores y el tamaño de la raíz debe coincidir exactamente. Las pruebas sintéticas cubren la raíz árabe `كتب` → `كَتَبَ`, el patrón con radical duplicado desde `درس` → `دَرَّسَ`, el rechazo de plantillas mal formadas y la no aplicación de una plantilla trilítera a una raíz cuadrilítera. Esto ejecuta patrones declarados; **no** extrae raíces desde palabras flexionadas ni infiere automáticamente patrones árabes.

Los **16/16 controles de política** y **151/151 regresiones sintéticas** pasaron en [run 47479492563](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47479492563). La matriz Node.js 26 aprobó build, normalización, case folding y conformidad Unicode/multilingüe en **Ubuntu, Windows y macOS**, dentro de [run 47479492539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47479492539). La comprobación separada de permisos, bloqueos y entrypoints externos también terminó en `success` en ese workflow sintético.

La integración cruzada **anterior a las plantillas árabes** ([run 47478381159](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478381159), commit `c619aa74a303b679a4b8b3edbd9659e5f6440a4d`) completó sus suites e integración: Área 3 **2.724/2.724** y contratos reales entre áreas **31/31**, con cero fallos en esos pasos sustantivos; el estado global quedó `cancelled` durante limpieza concurrente. Ese resultado histórico no se presenta como validación transversal de la nueva operación `radicalTemplate`; esa integración sigue pendiente para el cambio árabe.

Los pasos de adquisición, descarga, importación y entrenamiento externo del workflow de Área 1 quedaron `skipped`; no se descargó ni entrenó con corpus externo. La aceptación lingüística independiente permanece en **0/30 idiomas y 0/97 variantes regionales**. Las fixtures de patrones árabes son sintéticas y no equivalen a corrección lingüística gold ni a revisión por hablantes competentes.

**Alcance de lo que demuestra CI:** estos tests prueban contratos, regresiones, fixtures sintéticos propios y rutas técnicas de ejecución. No demuestran precisión lingüística general, no son corpus empírico y no representan evaluación por hablantes competentes.

## Riesgos y decisiones de calidad

1. Un recurso con estado de revisión \`approved\` en un manifiesto de prueba demuestra admisión del contrato técnico; no constituye por sí solo una certificación real de calidad ni una prueba de que existan revisores humanos.
2. Los recursos funcionales de producción deben guardar referencias a evidencia y revisores verificables. Nunca inventar identidad, competencia ni adjudicación.
3. Los offsets son UTF-16 absolutos y deben seguir apuntando al fragmento exacto del manuscrito.
4. En casos de empate, ausencia de patrón o conflicto morfológico/sintáctico, el resultado debe seguir siendo parcial, ambiguo o abstenerse.
5. La herencia del idioma base a variantes no debe considerarse aceptación regional; los paquetes productivos deben cubrir el tag exacto.

## Próximos pasos, en orden de ejecución

1. Cerrar la suite de regresiones y las matrices de plataforma; corregir todo fallo introducido por esta entrega.
2. Ampliar los recursos propios por idioma y variante para morfología, sentidos, marcos semánticos, modismos y actos pragmáticos, sin convertir borradores sintéticos en gold.
3. Ampliar los paradigmas propios por variante para cubrir prefijos, sufijos y circunfijos con ejemplos lingüísticos revisados; investigar por separado infijos, reduplicación y morfología templática/no concatenativa. Ampliar a la vez la sintaxis revisada para estructuras no anotadas.
4. Crear conjuntos gold lingüísticos independientes por variante y preparar el proceso de revisión/adjudicación externa.
5. Solo entonces recalcular y publicar el contador de aceptación; la cifra permanece **0/30 y 0/97** hasta que exista evidencia humana real.

## Declaración honesta de estado

Esta entrega agrega reglas morfológicas productivas explícitas y combinadores de colecciones verificadas por variante, además de los módulos de sentido contextual, relaciones semánticas, pragmática/idiomas y evaluación gold ya implementados. También corrige el matching contextual Unicode para usar Full Case Folding con mapeo por grafema y agrega regresiones de mayúsculas, expansión `ß → ss` y límites de palabra. También exige límites de grafema completos para evitar coincidencias parciales dentro de expansiones en las capas contextual y pragmática. El runtime procesa recursos separados de inglés y español en el mismo documento sin cruzar reglas entre bloques. No termina los cinco frentes solicitados: falta una cobertura morfológica general, sintaxis generalizadora, amplitud semántica/pragmática, datos regionales revisados y validación humana independiente. La aceptación acreditada permanece en 0/30 y 0/97.
