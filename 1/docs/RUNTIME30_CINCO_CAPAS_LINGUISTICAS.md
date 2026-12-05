# RUNTIME-30 — cinco frentes de desarrollo lingüístico

**Fecha de alcance:** 2026-12-05  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Estado global:** trabajo activo definido; implementación integrada y aceptación lingüística todavía pendientes.  
**Propietario del requisito:** directiva del propietario del proyecto, 2026-12-04.

## Mandato

El desarrollo de RUNTIME-30 debe avanzar explícitamente en estos cinco frentes para los 30 idiomas base y, cuando corresponda, para las 67 variantes regionales catalogadas:

1. Comprensión morfológica y sintáctica completa.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Validación lingüística independiente por hablantes competentes.

Estos cinco frentes forman parte del alcance lingüístico de RUNTIME-30. No se consideran satisfechos por tener un idioma en el catálogo, segmentar grafemas o palabras, contar tokens, generar ejemplos sintéticos, compilar o pasar pruebas estructurales. Deben convertirse en capacidades ejecutadas por el pipeline público, con salidas trazables, pruebas específicas y validación lingüística separada.

## Límite con COMPRENSIÓN-30

En RUNTIME-30 se desarrolla el análisis lingüístico de la lengua: formas, estructuras, relaciones locales, sentidos contextuales, usos idiomáticos, señales pragmáticas, ambigüedad y límites de interpretación.

Esto no sustituye COMPRENSIÓN-30 ni adelanta sus responsabilidades narrativas: reconstrucción de personajes, acontecimientos, cronologías, causalidad, continuidad, perspectivas, tramas o conocimiento de los participantes. RUNTIME-30 debe exponer estructuras lingüísticas y evidencia que las áreas posteriores puedan consumir; no debe inventar conclusiones narrativas ni reescribir el manuscrito.

La salida de estas capas debe conservar el texto fuente y sus offsets UTF-16, declarar el tag de idioma/variante evaluado, adjuntar evidencia y nivel de certeza, y permitir abstención explícita cuando no haya soporte suficiente.

## Estado comprobado al abrir este frente

| Frente | Base existente comprobada | Brecha que sigue abierta |
|---|---|---|
| 1. Morfología y sintaxis | Se integraron lookup morfológico exacto y tres tipos de anotación sintáctica por oración: dependencias, constituyentes y relaciones entre cláusulas. Un importador transforma 60 muestras base y 67 regionales a candidatos con trazabilidad. | El runtime aún usa plantillas exactas, no parsing general. Los 127 candidatos siguen sin revisión nativa/derechos y no se activan; faltan aceptación lingüística independiente, parsing productivo y adjudicación. |
| 2. Significado contextual | Existe un lote de 180 entradas contextuales originales, seis por idioma base. | Las entradas están en `drafts/`, fuera de manifiestos activos. No acreditan desambiguación automática de sentidos ni interpretación contextual end-to-end. |
| 3. Relaciones gramaticales y semánticas | Hay muestras sintácticas anotadas con cláusulas, nexos, constituyentes y relaciones candidatas; existen pruebas de artefactos de revisión. | Falta demostrar extracción integrada y validada de dependencias, funciones/roles gramaticales y relaciones semánticas en contexto. |
| 4. Ambigüedad, idioms, pragmática y cultura | Existen borradores originales de actos pragmáticos (aceptación/rechazo y advertencia/tranquilización, entre otros) con anotaciones y spans. | Los lotes son candidatos, no reglas del runtime. Falta cobertura probada de ambigüedad léxica/estructural, expresiones idiomáticas, intención, registro, cortesía, implicaturas y variación cultural/regional. |
| 5. Validación independiente | Existe infraestructura de intake y auditoría de revisiones morfosintácticas. Los criterios distinguen revisión nativa, revisión regional, derechos y adjudicación. | No hay aceptación lingüística gold acreditada: el corte vigente registra 0/30 idiomas y 0/97 variantes aceptados. No inventar revisores, credenciales, revisiones ni consenso. |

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

### 5. Validación lingüística independiente

La calidad lingüística se validará por separado de CI y de los verificadores estructurales. La revisión debe ser realizada por hablantes competentes del idioma objetivo; para afirmaciones regionales, por revisores con competencia demostrable en la variante exacta. Las revisiones serán independientes, trazables y adjudicables.

**Puertas mínimas:**
- Dos revisiones independientes por unidad lingüística candidata, sin que una revisión sustituya a la otra.
- Para unidades regionales: dos revisiones competentes de la variante exacta, además de la revisión lingüística base cuando aplique.
- Registro de locale, competencia declarada, versión, fecha, decisión `accept/revise/reject`, evidencia y observaciones.
- Desacuerdos en estado `adjudication-required`; no promoverlos automáticamente.
- Revisión separada de derechos/procedencia y privacidad.
- Conjuntos gold originales solo después de revisión, adjudicación y aprobación explícita.

La identidad personal de los revisores no debe exponerse en los informes públicos: utilizar identificadores de revisión controlados y conservar únicamente la evidencia necesaria.

## Integración técnica obligatoria

La implementación debe conectarse al recorrido público `processLanguageDocument(input)`; no basta con scripts aislados o generadores de datos. Las nuevas capas deben:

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
5. Revisión independiente y adjudicación registradas.
6. Regresión automatizada reproducible y CI aprobada para el commit exacto.
7. Límites y omisiones declarados sin exagerar cobertura.

La aceptación gold es un contador separado. Una suite verde, 30/30 rutas técnicas, borradores generados o paquetes en staging no elevan el contador gold.

## Permisos, procedencia y datos

**Política vigente:** `OWNER-CC0-PD-TRAINING-2026-12-05`. El propietario autoriza entrenamiento estadístico privado exclusivamente con las 30 fuentes exactas de `1/data/external-corpus/authorized-literature-sources-v1.json`: 27 obras CC0 1.0 con dominio público estadounidense verificado por obra, dos títulos concretos de Project Gutenberg en dominio público estadounidense y un escaneo indonesio de 1918 con evidencia territorial. No es una autorización general para descargar textos de Internet.

El pipeline `scripts/acquire-train-approved-literature-runtime30.mjs` valida derechos, identidad, idioma, procedencia y reconstrucción con texto temporal real. El pipeline `scripts/train-approved-literature-runtime30.mjs` usa una muestra acotada por fuente para entrenar un perfil privado de n-gramas de caracteres Unicode (órdenes 1–3), cuyas claves se almacenan como hashes; después verifica el consumo del perfil por el runtime en los 30 idiomas. Esta salida es evidencia ortográfica estadística: **no** es un modelo neuronal ni entrena por sí sola morfología, sintaxis, semántica, idiomatismos o pragmática.

El texto fuente solo permanece temporalmente en memoria; el PDF/OCR indonesio usa temporales privados eliminados al terminar. No se versionan ni se publican textos, extractos, OCR, anotaciones, perfiles ni informes detallados. El perfil y el informe se escriben fuera del repositorio y se eliminan al terminar el runner. No incorporar el perfil al producto ni a la biblioteca automáticamente.

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus, CC BY/SA/NC/ND y cualquier fuente fuera de la lista cerrada siguen bloqueados. Una fuente nueva requiere su propia verificación de derechos y autorización explícita. No copiar código de terceros.

La prueba con literatura real no anotada sirve para medir ingestión, integridad, reconstrucción y la evidencia que realmente ejecuta el runtime; no equivale a gold ni a comprensión correcta. La aceptación sigue en 0/30 idiomas y 0/97 variantes hasta completar revisión independiente, adjudicación y autenticación externa de credenciales. La política completa y los comandos están en [EXTERNAL_CORPUS_TRAINING_POLICY.md](EXTERNAL_CORPUS_TRAINING_POLICY.md); prevalecen [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).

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
- **Pendiente:** falta integración, evidencia, revisión humana, variante, gold o validación multiplataforma.

Estado operativo al 2026-12-05: morfología tiene lookup de superficie y paradigmas/patrones explícitos, pero no análisis morfológico completo y general; la sintaxis ejecuta anotaciones y plantillas exactas, no un parser generalizador. Las capas de significado contextual y pragmática están conectadas a la API pública y usan pistas con abstención; dependen de recursos por locale y no constituyen comprensión abierta. Las relaciones gramaticales y semánticas tienen estructuras trazables, limitadas todavía por las anotaciones y recursos disponibles. La validación independiente cuenta con contratos y herramientas de intake, pero no hay revisiones humanas acreditadas: aceptación gold 0/30 idiomas y 0/97 variantes. CI sintética no sustituye precisión lingüística ni revisión por hablantes. No publicar un porcentaje global sin una matriz por fenómeno e idioma.
