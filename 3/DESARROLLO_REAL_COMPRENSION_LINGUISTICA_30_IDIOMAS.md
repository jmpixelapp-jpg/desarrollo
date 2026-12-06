# Desarrollo real de comprensión lingüística en los 30 idiomas

**Mandato prioritario y activo de Área 3 — no es una declaración de capacidad terminada.**

Este documento desarrolla cinco frentes técnicos lingüísticos (morfosintaxis, contexto, relaciones, pragmática y validación). Son líneas de implementación parciales dentro de las siete capacidades obligatorias definidas en `OBJETIVO_FUNCIONAL_COMPRENSION_30.md`; no constituyen por sí solas el alcance completo ni reducen el mandato. Cada incremento debe declarar qué capacidad normativa habilita.

El trabajo de este frente se centra en desarrollar y validar, con código ejecutable y pruebas por idioma, estos cinco frentes:

1. **Comprensión morfológica y sintáctica completa.**
2. **Interpretación de significados según el contexto.**
3. **Relaciones gramaticales y semánticas.**
4. **Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.**
5. **Validación lingüística independiente por hablantes competentes.**

Estos cinco frentes son objetivos técnicos de este documento, no sustitutos de las siete capacidades del producto. No deben sustituirse por más infraestructura general, conteo de archivos, cobertura de Unicode o simples pruebas de que un idioma aparece en un catálogo. Cada incremento debe modificar el procesamiento lingüístico efectivo, conectarlo con evidencia autorizada y declarar qué capacidad normativa habilita; las pruebas sintéticas no acreditan comprensión ni aceptación humana.

## Desarrollo práctico incorporado — 4 de diciembre de 2026

El desarrollo está pasando de detectar señales aisladas a unir análisis de forma, sintaxis, significado contextual y uso pragmático. Se añadieron cuatro analizadores ejecutables y una tubería unificadora; todos mantienen salidas candidatas y puertas de revisión:

- **Morfología/sintaxis/contexto:** `src/multilingual-morphosyntax-candidate-analysis.ts`. Trabaja sobre 120 borradores propios: 2 morfológicos y 2 sintácticos por cada idioma. Verifica spans, identifica formas de superficie, preserva competencia de análisis, conecta conectores con relaciones posibles y combina señales de negación, modalidad, verbos, diálogo y referencia. Los casos ligados/no segmentados quedan marcados como subcadena pendiente, no como palabra confirmada.
- **Actos de habla, registro y lenguaje figurado:** `src/multilingual-pragmatic-figurative-candidate-analysis.ts`. Procesa 240 borradores propios de 30 idiomas: 120 ejemplos de actos de habla, 60 contrastes de registro y 60 símiles/metáforas. Valida los spans del ejemplo de referencia y busca esos marcadores en un texto objetivo distinto. El tenor y el vehículo de una figura deben coincidir en la misma unidad. Esto permite proponer candidatos en escritos reales sin afirmar que la intención o la lectura figurada estén confirmadas.
- **Sentidos léxicos y polisemia contextual:** `src/multilingual-contextual-lexical-sense-analysis.ts`. Usa 180 borradores léxicos contextuales (6 por idioma) y 60 ejemplos de polisemia (dos sentidos por idioma). Compara rasgos distintivos de los contextos de referencia con la oración del documento. Conserva los sentidos competidores, propone una preferencia contextual solo como candidato y se abstiene cuando faltan señales o hay empate. Las coincidencias internas en coreano, árabe y otras lenguas con morfología ligada se etiquetan como subcadena que necesita análisis morfológico.
- **Relaciones semánticas léxicas:** `src/multilingual-lexical-relation-candidate-analysis.ts`. Analiza 60 pares de sinonimia aproximada y 60 pares de antonimia/conversión (dos registros de cada familia por idioma). Solo emite candidatos cuando aparecen ambos miembros en el texto, conserva las evidencias y contextos de cada expresión y evita equiparar sinonimia contextual con identidad o antonimia graduable con contradicción lógica.
- **Orquestación integrada por documento:** `src/multilingual-comprehension-candidate-pipeline.ts`. Ejecuta sobre el mismo snapshot los cuatro analizadores, expone cobertura de módulos ejecutados/omitidos, combina los resultados candidatos y agrupa las colas de revisión. No promueve candidatos a significado confirmado ni a producción.

Los cuatro analizadores y la tubería unificadora están exportados desde `src/index.ts`. Las pruebas incluyen validación de los 120 borradores morfosintácticos, 240 pragmáticos/figurativos, 180 entradas léxicas contextuales, 60 ejemplos polisémicos y 120 pares semánticos (sinonimia/antonimia/conversión). Se añadieron `tests/integration/runtime-30-contextual-lexical-senses.integration.test.mjs` (30 ejemplos léxicos + 60 polisémicos) y `tests/integration/runtime-30-lexical-relations.integration.test.mjs` (60 sinonimias + 60 antonimias/conversos) para pasar primero por RUNTIME-30. Esos tests de integración están presentes, pero sus workflows de integración se cancelaron por commits simultáneos; no se declaran aún aprobados.

**CI Área 3:** workflow [#47451460645](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47451460645), SHA `78b28534`, type-check/build/suite aprobados; **2.698/2.698 pruebas PASS**, cero fallos, cancelaciones u omisiones. Incluye la prueba de la tubería que ejecuta los cuatro analizadores en un mismo documento y agrega las tareas de revisión. La integración RUNTIME-30→tubería unificada está añadida en `tests/integration/runtime-30-unified-comprehension-candidate-pipeline.integration.test.mjs`; el workflow global 1→2→3 se canceló y Área 2→3 sigue ejecutándose, así que no se declara todavía validación transversal.

**Límites actuales:** no hay análisis morfológico productivo completo ni parseo sintáctico completo para las 30 lenguas; las relaciones gramaticales/semánticas permanecen en parte como hipótesis; el desambiguador contextual es una heurística candidata basada en rasgos de ejemplos, no comprensión semántica completa; no existe inventario de modismos revisado; pragmática y matices culturales necesitan revisión regional. No se ha ejecutado todavía la revisión humana independiente real. La aceptación se mantiene en **0/30 idiomas y 0/97 variantes**.

## Estado actual honesto

**El desarrollo está en marcha, pero la comprensión completa aún no está lograda en ninguno de los 30 idiomas.** La aceptación lingüística sigue siendo 0/30 idiomas y 0/97 variantes. Los materiales de prueba propios existentes permanecen en estado candidato; no son corpus gold ni validación humana.

### 1. Comprensión morfológica y sintáctica completa

**Implementado como primera capa candidata, no completo:**

- Nuevo módulo `src/multilingual-morphosyntax-candidate-analysis.ts`.
- Extrae coincidencias de formas y rasgos declarados en los borradores morfológicos propios, conserva lemma/base, parte de habla, proceso derivativo, variante y evidencia exacta.
- Agrupa spans con análisis morfológicos en competencia como ambigüedades que requieren revisión.
- Verifica spans de constituyentes, conectores y cláusulas de los borradores sintácticos contra el texto fuente y los conserva como anotaciones candidatas.
- Conecta las hipótesis de conectores y fragmentos con posibles relaciones sintácticas sin presentarlas como un parseo completo.

**Todavía falta:** análisis productivo de raíces y afijos, alomorfía, flexión y derivación contextual, clíticos, concordancia, casos, orden de palabras, segmentación morfológica de escrituras no separadas por espacios, árboles de constituyentes y dependencias, argumentos y estructuras sintácticas propias de cada lengua. Una coincidencia de cadena o un span anotado no equivale a comprender la morfología o la sintaxis.

### 2. Interpretación de significados según el contexto

**Implementado como composición de indicios contextuales:**

- Agrupa por unidad de texto indicios de negación, modalidad, conectores, formas verbales, atribución de diálogo y referencias pronominales.
- Conserva los offsets y extractos del documento exacto.
- Marca coocurrencias y etiquetas competidoras para inspección y genera tareas de revisión contextual.

**Todavía falta:** resolver alcance de negación y modalidad, polisemia, desambiguación de sentido, implicaturas, intención comunicativa, presuposiciones, inferencias y significado discursivo. El informe usa deliberadamente `contextual-hypothesis-not-resolved-meaning`; no afirma que una proposición o intención esté confirmada.

### 3. Relaciones gramaticales y semánticas

**Implementado como hipótesis conectadas a evidencia:**

- Relaciona conectores con posibles tipos causales, temporales, condicionales, concesivos, coordinantes y otros.
- Produce fragmentos de texto a cada lado de posibles disparadores.
- Valida anotaciones candidatas de cláusulas y constituyentes con spans exactos.
- Permite que las capas posteriores reciban señales de negación, modalidad, formas verbales, referencias y diálogo.

**Todavía falta:** parseo completo de cláusulas y dependencias, identificación contextual de sujetos, predicados y argumentos, papeles semánticos, relaciones de alcance, estructuras de evento, concordancia entre marcos y resolución de enlaces semánticos. Conector detectado no significa relación confirmada; fragmento no significa cláusula.

### 4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales

**Implementado como primera barrera y cola de trabajo:**

- Las formas morfológicas que compiten por el mismo span se conservan como ambiguas.
- Se preservan etiquetas conectivas en competencia sin seleccionar una por defecto.
- Se crean tareas de revisión de semántica contextual y de pragmática/matiz regional cuando hay indicios pertinentes.
- El reporte declara expresamente `idiomaticExpressionCoverage: "no-reviewed-idiom-inventory"`.

**Todavía falta:** inventarios de modismos y expresiones pluriverbales originales por idioma/variante, interpretación literal frente a figurada, proverbios, metáforas convencionales, registros, cortesía, ironía, actos de habla, referencias culturales y diferencias pragmáticas regionales. No se inventarán traducciones o equivalencias culturales para llenar huecos; cuando falte evidencia, el motor debe abstenerse.

### 5. Validación lingüística independiente por hablantes competentes

**La infraestructura de revisión está preparada; la validación humana no se ha ejecutado todavía:**

- Cada tarea del nuevo analizador exige dos revisores competentes e independientes para el idioma/variante.
- Los revisores deben ser distintos entre sí y del autor; un desacuerdo exige un tercer adjudicador independiente.
- Se revisan gramática, ajuste léxico, naturalidad, pragmática, adecuación regional, originalidad y privacidad según el tipo de tarea.
- El evaluador de revisiones mantiene `admittedToCorpus: false`; la coincidencia de dos revisores no se convierte automáticamente en admisión.

**Todavía falta:** asignar revisores reales competentes por variante, recibir sus decisiones y evidencias, resolver desacuerdos, hacer adjudicación, ejecutar evaluación gold en partición reservada y demostrar métricas por fenómeno y por idioma. No se deben fabricar identidades, recibos ni decisiones humanas. La aceptación continúa 0/30 y 0/97.

## Trabajo práctico incorporado

- Código: `src/multilingual-morphosyntax-candidate-analysis.ts`.
- Export público: `src/index.ts`.
- Pruebas: `tests/multilingual-morphosyntax-candidate-analysis.test.mjs`.
- Fuente de los borradores: `../1/data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl`.
- Ese registro tiene 120 entradas propias: dos morfológicas y dos sintácticas por cada uno de los 30 idiomas. Todas están marcadas `nativeSpeakerStatus: pending`, `goldStatus: not-gold` y `packageIntegration: false`.
- Los tests previstos ejecutan las entradas por idioma, verifican spans contra el texto, comprueban la composición de indicios contextuales y bloquean datos de otro idioma o revisiones promovidas artificialmente.

**Procedencia:** esta tanda usa borradores sintéticos escritos para el proyecto. No se descargó, incorporó ni utilizó corpus de terceros. Se respeta la política vigente de referencia-only: el material de terceros no se copia, entrena ni incorpora al producto.

## Secuencia obligatoria de desarrollo

1. **Morfología real por lengua:** pasar de búsqueda superficial a análisis de raíces, morfemas, flexión/derivación y rasgos contextuales; cubrir tipologías distintas y mantener abstención donde no haya reglas/evidencia.
2. **Sintaxis real por lengua:** construir análisis de constituyentes y dependencias, orden y concordancia, sujetos/predicados/argumentos y subordinación; preservar análisis paralelos cuando exista ambigüedad.
3. **Semántica contextual:** integrar marcos predicativos, papeles semánticos, alcance de negación/modalidad, temporalidad, causalidad, referencia y discurso.
4. **Fraseología y pragmática:** construir recursos originales contextualizados de modismos, expresiones figuradas, registro, cortesía, ironía y diferencias regionales; revisión nativa antes de aceptar.
5. **Validación independiente:** ejecutar revisión doble y adjudicación por idioma/variante; mantener un conjunto gold reservado y publicar métricas de precisión, recall, F1, cobertura y abstención por fenómeno.

Cada fase debe tener implementación, tests, evidencia de procedencia, resultados por idioma y registro de límites. No se permite marcar una lengua como comprendida por contar con un lexicón, un borrador, un scanner, una compilación o una prueba sintética.

## Criterio de finalización

Este documento, por sí solo, no autoriza declarar comprensión completa. COMPRENSIÓN-30 solo puede declararse terminado cuando las siete capacidades normativas estén implementadas e integradas y la evidencia independiente demuestre calidad para los 30 idiomas y 97 variantes objetivo. Para este frente técnico, además deben implementarse sus cinco líneas, resolverse o abstenerse correctamente ante ambigüedades, revisarse modismos/pragmática cuando corresponda y completarse validación humana independiente y evaluación gold por variante. Hasta entonces, informar estado parcial y límites concretos.

## Registro de cambios

- 2026-12-04: se incorpora el analizador candidato morfosintáctico/contextual, la cola de revisión humana y las pruebas sobre el registro propio de 120 borradores. Implementación técnica inicial; aceptación lingüística no cambia. Ver commits `2e0b96c`, `ee70fa9`, `c7935cd` y `0f05297`; CI de este incremento debe terminar antes de declararlo validado.
