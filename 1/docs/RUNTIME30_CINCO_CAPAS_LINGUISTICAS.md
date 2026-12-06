# RUNTIME-30 — cinco frentes de desarrollo lingüístico

**Fecha de alcance:** 2026-12-05  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Estado global:** desarrollo e integración activos; la evaluación operativa es interna por IA y no requiere validación humana externa. Los resultados por capa deben medirse y registrarse conforme a [la política de evaluación IA](RUNTIME30_AI_EVALUATION_POLICY.md).  
**Propietario del requisito:** directiva del propietario del proyecto, 2026-12-04.

## Mandato

El desarrollo de RUNTIME-30 debe avanzar explícitamente en estos cinco frentes para los 30 idiomas base y, cuando corresponda, para las 67 variantes regionales catalogadas:

1. Comprensión morfológica y sintáctica completa.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Evaluación lingüística interna por IA, a cargo del asistente, con detección de errores, correcciones y regresiones.

Estos cinco frentes forman parte del alcance lingüístico de RUNTIME-30. No se consideran satisfechos por tener un idioma en el catálogo, segmentar grafemas o palabras, contar tokens, generar ejemplos sintéticos, compilar o pasar pruebas estructurales. Deben convertirse en capacidades ejecutadas por el pipeline público, con salidas trazables, pruebas específicas y evaluación interna por IA separada de CI. No se exige revisión humana externa.

## Límite con COMPRENSIÓN-30

En RUNTIME-30 se desarrolla el análisis lingüístico de la lengua: formas, estructuras, relaciones locales, sentidos contextuales, usos idiomáticos, señales pragmáticas, ambigüedad y límites de interpretación.

Esto no sustituye COMPRENSIÓN-30 ni adelanta sus responsabilidades narrativas: reconstrucción de personajes, acontecimientos, cronologías, causalidad, continuidad, perspectivas, tramas o conocimiento de los participantes. RUNTIME-30 debe exponer estructuras lingüísticas y evidencia que las áreas posteriores puedan consumir; no debe inventar conclusiones narrativas ni reescribir el manuscrito.

La salida de estas capas debe conservar el texto fuente y sus offsets UTF-16, declarar el tag de idioma/variante evaluado, adjuntar evidencia y nivel de certeza, y permitir abstención explícita cuando no haya soporte suficiente.

## Estado comprobado al abrir este frente

| Frente | Base existente comprobada | Brecha que sigue abierta |
|---|---|---|
| 1. Morfología y sintaxis | El runtime cruza formas morfológicas verificadas con anotaciones de dependencias, constituyentes y cláusulas. La sintaxis admite generalización opt-in por secuencia idéntica de lemas/UPOS en flexiones nuevas, conserva alternativas morfológicas y marca su compatibilidad con el patrón. | No es un parser general: no resuelve orden nuevo, lemas no vistos ni construcciones nuevas. Los 127 candidatos de morfología/sintaxis siguen sin revisión de derechos/procedencia y evaluación IA por variante; no se activan hasta completar esos controles. No se exige revisión nativa humana. |
| 2. Significado contextual | La API evalúa pistas positivas y contraevidencia con spans de fuente, márgenes configurables y abstención; cada oración usa un contexto limitado a la oración inmediata anterior y posterior del mismo bloque. | El lote original de 180 entradas sigue en `drafts/`, fuera de manifiestos activos. No acredita desambiguación general de sentidos ni cobertura real de polisemia en 30 idiomas. |
| 3. Relaciones gramaticales y semánticas | Hay muestras sintácticas anotadas con cláusulas, nexos, constituyentes y relaciones candidatas; existen pruebas de artefactos de revisión. | Falta demostrar extracción integrada y validada de dependencias, funciones/roles gramaticales y relaciones semánticas en contexto. |
| 4. Ambigüedad, idioms, pragmática y cultura | La sintaxis preserva lecturas morfológicas alternativas y la capa pragmática recibe un contexto de discurso acotado a oraciones vecinas; las salidas mantienen alternativas cuando la evidencia empata. | Los lotes originales siguen siendo candidatos, no reglas activas para todos los locales. Faltan datos revisados y validación de idioms, intención, registro, cortesía, implicaturas y variación cultural/regional. |
| 5. Evaluación lingüística interna por IA | Existe infraestructura técnica de evaluación y trazabilidad; el asistente asume las pasadas de evaluación, revisión adversarial, corrección y regresión. | La cobertura AI-evaluated por idioma/variante debe medirse con el protocolo vigente; no confundir fixtures sintéticos, ejecución técnica o perfil n-grama con evaluación funcional de las cinco capas. No se requiere certificación humana. |

### Referencias de trabajo ya existentes

- [Morfología y sintaxis: intake de revisión](MORPHOLOGY_SYNTAX_REVIEW_INTAKE.md)
- [Borradores originales de morfología y sintaxis — 120](OWN_ORIGINAL_MORPHOLOGY_SYNTAX_120.md)
- [Morfología y sintaxis candidatas para 67 variantes — 134](OWN_REGIONAL_MORPHOLOGY_SYNTAX_134.md)
- [Léxico contextual original — 180](OWN_ORIGINAL_CONTEXTUAL_LEXICON_180.md)
- [Pragmática: aceptación y rechazo — 60](OWN_ORIGINAL_PRAGMATICS_ACCEPTANCE_REFUSAL_60.md)
- [Pragmática: advertencia y tranquilización — 60](OWN_ORIGINAL_PRAGMATICS_WARNING_REASSURANCE_60.md)
- [Runtime público de documentos](LANGUAGE_DOCUMENT_RUNTIME.md)
- [Lookup morfológico de formas revisadas](LANGUAGE_MORPHOLOGY_RUNTIME.md)
- [Plantillas sintácticas exactas con dependencias](LANGUAGE_SYNTAX_RUNTIME.md)
- [Importación de candidatos sintácticos con trazabilidad](../scripts/prepare-runtime-syntax-candidates.mjs)
- [Estado maestro por idioma](../ESTADO_FASE_1_30_IDIOMAS.md)

## Plan de desarrollo práctico por frente

### 1. Morfología y sintaxis

Implementar análisis que respete la tipología de cada idioma, sin imponer paradigmas de flexión que no existan. Debe reconocer, según corresponda, lemas, categorías, rasgos morfológicos, flexión, derivación, composición, partículas, auxiliares, constituyentes, cláusulas, subordinación y dependencias.

**Salida mínima:** formas y rasgos vinculados al span original; estructura sintáctica jerárquica; relaciones entre constituyentes; evidencia; incertidumbre; y abstención ante análisis alternativos no resueltos.

**Pruebas:** casos afirmativos y negativos por idioma, formas productivas e irregulares, orden de palabras, escrituras sin espacios, morfología no concatenativa cuando corresponda, cláusulas simples/compuestas y reconstrucción UTF-16.

### 2. Significado según el contexto

Desarrollar desambiguación de sentidos considerando el contexto local y documental, categoría gramatical, colocaciones, dominio, registro y variante declarada. El léxico contextual original sirve como material candidato para diseñar y probar la estructura; no sustituye al analizador.

**Salida mínima:** lema/sentido candidato, alternativas consideradas, fragmento contextual que respalda la decisión, puntuación o nivel de evidencia, y abstención cuando los datos no permitan elegir.

**Pruebas:** misma forma con sentidos distintos, cambios de sentido por contexto, homógrafos, polisemia, cambio de categoría y contextos insuficientes.

### 3. Relaciones gramaticales y semánticas

Desarrollar la representación explícita de relaciones entre palabras, grupos, cláusulas y predicados: sujeto/agente, objeto/paciente, modificadores, posesión, negación, tiempo/aspecto/modalidad, causa, condición, concesión, finalidad, comparación y otras relaciones pertinentes a cada lengua.

**Salida mínima:** nodos y aristas tipadas, spans de cada extremo y del nexo, evidencia textual, locale, versión de reglas y estado de certeza. No convertir automáticamente una relación local en una conclusión sobre hechos narrativos.

**Pruebas:** orden variable, argumentos omitidos, marcadores discontinuos, subordinación, coordinación, alcance de negación, relaciones reversibles y casos de análisis competidores.

### 4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales

Construir mecanismos para detectar y representar ambigüedad léxica, morfológica, sintáctica y referencial; distinguir usos literales e idiomáticos; y analizar actos de habla, intención comunicativa, cortesía, registro, implicaturas, ironía, preguntas retóricas, mitigación y señales socioculturales.

Las señales culturales siempre deben expresarse como interpretaciones condicionadas por idioma, región, registro y contexto. No se deben convertir observaciones de una comunidad en reglas universales ni atribuir intención con evidencia insuficiente.

**Salida mínima:** lectura literal y lectura idiomática candidata cuando proceda; alternativas; tipo de ambigüedad; función pragmática candidata; señales contextuales/culturales observadas; nivel de confianza; y abstención.

**Pruebas:** expresiones equivalentes y no equivalentes, usos literales frente a figurados, ironía y preguntas retóricas, cortesía directa/indirecta, diferencias regionales, diálogo breve y contexto insuficiente.

### 5. Evaluación lingüística interna por IA

El asistente de IA asume esta responsabilidad para los 30 idiomas y las 97 variantes catalogadas. No se contratarán ni esperarán hablantes, revisores nativos o adjudicadores externos como requisito del producto.

**Protocolo:** evaluación principal y pasada adversarial; casos positivos, negativos, ambiguos y de abstención; contraste con referencias lingüísticas y corpus permitidos; métricas solo cuando haya etiquetas de referencia adecuadas; resultados separados por idioma, variante, fenómeno y capa; registro de errores, incertidumbre, correcciones y regresiones. Los casos generados/anotados por IA se etiquetan `ai-reference` o `internal-evaluation`, nunca `human-gold` ni `independent-gold`.

**Puertas mínimas de aceptación interna:**
- La capacidad se ejecuta realmente por la API pública para el locale evaluado.
- Hay casos ordinarios, negativos, ambiguos y adversariales pertinentes al fenómeno.
- Se conservan evidencia, offsets UTF-16, alternativas y abstención cuando corresponda.
- Se documentan errores, cobertura, límites y resultados de ambas pasadas IA.
- Las regresiones pertinentes y CI pasan en el commit identificado.
- La certificación humana externa permanece `not-required` / `not-in-scope`; no es un bloqueo.

El módulo histórico `language-independent-validation.ts` y sus expedientes `independent-human-adjudicated` describen una ruta de importación de gold humano. Se conservan por compatibilidad documental, pero no constituyen la ruta de aceptación de RUNTIME-30 ni deben exigirse a recursos evaluados por IA. La ruta de recursos AI-reviewed debe quedar explícita y trazable, sin simular revisores humanos.

## Integración técnica obligatoria

La implementación debe conectarse al recorrido público `processLanguageDocument(input)`; no basta con scripts aislados o generadores de datos. Los recursos deben admitir trazabilidad de revisión IA (`ai-reviewed`) sin exigir referencias ficticias a revisores humanos. Las nuevas capas deben:

- recibir el texto y el locale/variante explícitos;
- ejecutarse por bloque y aprovechar contexto suficiente sin perder localizadores;
- conservar el texto de entrada sin reescritura;
- emitir estructuras versionadas y serializables;
- conservar offsets UTF-16 absolutos;
- declarar soporte, cobertura parcial, omisiones y causas de abstención;
- evitar dependencia silenciosa del host o de recursos de terceros;
- tener pruebas unitarias, de integración pública, regresiones por idioma y pruebas negativas;
- mantener el aislamiento entre documentos y no mezclar variantes regionales por herencia implícita.

No declarar una capacidad funcional hasta que la API pública la ejecute y una prueba de integración la compruebe.

## Criterios de aceptación por idioma y variante

Cada uno de los 30 idiomas debe contar con una matriz explícita de fenómenos aplicables. Los 67 tags regionales deben evaluarse de manera diferenciada cuando se afirme comportamiento regional. Para aceptar una unidad se exige:

1. Ejemplos originales de cobertura y casos negativos, no solo fixtures de una ruta.
2. Ejecución por la API pública con estructura de salida no vacía y spans correctos.
3. Cobertura de los fenómenos propios de la lengua, sin forzar categorías tipológicas improcedentes.
4. Casos ambiguos, alternativos y de abstención.
5. Evaluación IA documentada, con casos ordinarios/adversariales, errores, abstenciones y regresiones registradas.
6. Regresión automatizada reproducible y CI aprobada para el commit exacto.
7. Límites y omisiones declarados sin exagerar cobertura.

La aceptación operativa AI-evaluated es un contador separado. Una suite verde, 30/30 rutas técnicas, borradores generados o paquetes en staging no bastan: debe constar la evaluación funcional de las cinco capas. No se exige contador de aceptación humana.

## Permisos, procedencia y datos

**Política vigente:** `OWNER-CC0-PD-TRAINING-2026-12-05`. El propietario autoriza entrenamiento estadístico privado exclusivamente con las 30 fuentes exactas de `1/data/external-corpus/authorized-literature-sources-v1.json`: 27 obras CC0 1.0 con dominio público estadounidense verificado por obra, dos títulos concretos de Project Gutenberg en dominio público estadounidense y un escaneo indonesio de 1918 con evidencia territorial. No es una autorización general para descargar textos de Internet.

El pipeline `scripts/acquire-train-approved-literature-runtime30.mjs` valida derechos, identidad, idioma, procedencia y reconstrucción con texto temporal real. El pipeline `scripts/train-approved-literature-runtime30.mjs` usa una muestra acotada por fuente para entrenar un perfil privado de n-gramas de caracteres Unicode (órdenes 1–3), cuyas claves se almacenan como hashes; después verifica el consumo del perfil por el runtime en los 30 idiomas. Esta salida es evidencia ortográfica estadística: **no** es un modelo neuronal ni entrena por sí sola morfología, sintaxis, semántica, idiomatismos o pragmática.

El texto fuente solo permanece temporalmente en memoria; el PDF/OCR indonesio usa temporales privados eliminados al terminar. No se versionan ni se publican textos, extractos, OCR, anotaciones, perfiles ni informes detallados. El perfil y el informe se escriben fuera del repositorio y se eliminan al terminar el runner. No incorporar el perfil al producto ni a la biblioteca automáticamente.

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus, CC BY/SA/NC/ND y cualquier fuente fuera de la lista cerrada siguen bloqueados. Una fuente nueva requiere su propia verificación de derechos y autorización explícita. No copiar código de terceros.

La prueba con literatura real no anotada sirve para medir ingestión, integridad, reconstrucción y la evidencia que realmente ejecuta el runtime; no equivale por sí sola a comprensión correcta. La evaluación IA debe medir la salida de cada capa y sus errores. La política completa está en [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md); para permisos de corpus prevalecen [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).

## Próximos pasos prioritarios

1. Definir contratos TypeScript y esquema versionado para análisis morfológico, sintáctico, contextual, relacional, pragmático y abstención.
2. Implementar primero un recorrido vertical mínimo integrado por `processLanguageDocument`, con evidencia y offsets; no limitarse a crear interfaces o catálogos.
3. Añadir pruebas end-to-end y negativas para los 30 idiomas, marcando como parcial aquello que todavía no tenga evidencia suficiente.
4. Completar matriz de fenómenos por idioma y variante, con revisión tipológica para no imponer categorías improcedentes.
5. Preparar y recibir revisiones independientes; adjudicar discrepancias antes de promover cualquier resultado a gold.
6. Actualizar este documento, el estado maestro y la bitácora en cada tanda, con archivos/commits/CI/limitaciones reales.

## Regla de comunicación de avance

El estado debe expresarse en tres niveles separados:

- **Implementado y probado:** existe código ejecutado por la API pública, pruebas reproducibles y CI aprobada en el commit indicado.
- **Candidato/documentado:** existen borradores, anotaciones, contratos o herramientas de revisión, pero todavía no capacidad aceptada del runtime.
- **Pendiente:** falta integración, evidencia, cobertura de variante, evaluación IA, regresiones o validación multiplataforma.

Estado operativo al 2026-12-05: el runtime documental está en schema 1.14.0 / engine 0.6.41; sintaxis en schema 1.1.0 / engine 0.4.0. La sintaxis sigue siendo por anotaciones revisadas, pero ahora puede reutilizar con límites explícitos una secuencia de lemas/UPOS en flexiones nuevas cuando el recurso habilita la modalidad; las lecturas morfológicas múltiples permanecen visibles y la oración continúa ambigua. Las capas contextual y pragmática reciben solo la oración y sus vecinas inmediatas, limitando contaminación por pistas remotas. La morfología continúa basada en recursos aprobados, no es completa ni productiva para todas las lenguas; tampoco hay parser abierto ni interpretación semántica general. Las relaciones gramaticales/semánticas dependen de las anotaciones y marcos revisados presentes. La evaluación IA por idioma/variante debe registrarse conforme al protocolo vigente. La certificación humana externa no es requisito. CI sintética y entrenamiento estadístico no sustituyen la evaluación funcional de las cinco capas.
