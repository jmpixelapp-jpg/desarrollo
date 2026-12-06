> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

# RUNTIME-30 — reconciliación de evidencia entre capas

**Módulo:** `src/language-interpretation-reconciliation.ts`  
**Integración pública:** `processLanguageDocument(input)` → `interpretationProfiles`  
**Contrato:** 1.1.0 · **Motor:** 0.4.0  
**Estado:** primera integración funcional de una lectura común; no equivale a comprensión lingüística completa ni a aceptación gold.

## Objetivo

Las capas RUNTIME-30 ya producen análisis independientes. Este componente crea una lectura consolidada de una oración y comprueba que los seis flujos disponibles se refieran al mismo idioma/variante y al mismo fragmento fuente. Conserva las decisiones, la incertidumbre y las contradicciones en vez de elegir silenciosamente una lectura.

Se concilian:

1. morfología por token;
2. anotación sintáctica (tokens, dependencias y cláusulas);
3. compatibilidad morfosintáctica;
4. desambiguación de sentido contextual;
5. roles y marcos semánticos;
6. expresiones idiomáticas, actos de habla y pragmática.

## Contrato ejecutado

La API pública `reconcileLanguageInterpretationEvidence` recibe un tag BCP 47 exacto, una oración sintáctica y los resultados tipados de las capas disponibles.

Valida:
- idioma y variante exactos;
- ventana contextual opcional (texto original y offset UTF-16) que contenga exactamente la oración conciliada;
- metadatos de ventana semántica/pragmática alineados con el bloque documental suministrado;
- offsets UTF-16 y longitud del fragmento;
- texto literal de cada token sintáctico, sentido, argumento y expresión pragmática;
- que la morfología cubra la oración y alinee sus tokens sin aproximaciones;
- que los perfiles gramaticales, semánticos y pragmáticos pertenezcan a la misma oración;
- que cada relación gramatical pertenezca al candidato sintáctico exacto y reproduzca su arco de dependencia, con token dependiente y cabeza alineados;
- que cada rol semántico apunte a un candidato sintáctico existente y a una dependencia real entre predicado y argumento;
- procedencia, hashes, licencias y referencias de revisión que cada candidato ya trae consigo.

La salida contiene cobertura por dimensión, decisiones de sentido, papeles semánticos, interpretación literal/no literal, nota cultural y registro cuando vienen respaldados por una entrada aprobada, una lista de hallazgos y un inventario único de evidencia.

## Verificación de evidencia contextual — motor 0.4.0

La API de reconciliación acepta opcionalmente `contextText` y `contextStartUtf16`, extraídos del bloque original por el runtime. Cuando las capas de significado contextual o pragmática declaran una ventana ampliada, el reconciliador exige que sus límites coincidan con esa ventana. Cada pista positiva/contradictoria debe señalar un span válido dentro del texto original, fuera del span del término/expresión, y su contenido debe coincidir con la pista tras Unicode Full Case Folding sensible a turco. También se comprueba que los conteos y la puntuación correspondan a las evidencias suministradas. Los spans desplazados, las pistas que no aparecen en la fuente y las ventanas que no contienen la oración se rechazan; no se reparan ni se reinterpretan automáticamente.

Esta verificación no prueba que una pista sea lingüísticamente correcta ni que un sentido sea verdadero; prueba que la evidencia citada realmente existe en la ventana fuente y que los resultados de las capas se refieren al mismo texto. La revisión lingüística independiente sigue siendo obligatoria.

## Cómo trata incertidumbre y conflictos

- Varias lecturas de igual evidencia siguen marcadas como ambiguas.
- La ausencia de señales suficientes se conserva como abstención.
- Las relaciones gramaticales se separan en consistentes, ambiguas, no verificadas y conflictivas; los chequeos explícitos de rasgos llevan los mismos estados.
- Los roles semánticos se separan en soportados, ambiguos, no verificados y conflictivos. Cuando un mismo arco sintáctico admite más de un mapeo de rol compatible por UPOS, se conservan todas las lecturas como `mapping-ambiguous`; la capa informa `ambiguousRelationCount` y no selecciona la primera regla.
- La búsqueda de expresiones pragmáticas agrupa formas equivalentes por plegado Unicode sensible al locale antes de elegir coincidencias. Dos entradas con la misma expresión plegada permanecen juntas y pueden producir una ambigüedad explícita; el orden del recurso no elimina una lectura rival.
- Las pistas contextuales positivas y negativas de cada patrón también se validan por su clave plegada. Una repetición que solo cambia mayúsculas/minúsculas se rechaza al cargar el paquete y no puede inflar el número de aciertos ni superar artificialmente el mínimo de evidencia.
- La resolución de sentidos contextuales y patrones pragmáticos admite `minimumScoreMargin` (1–8, por defecto 1). El mejor candidato solo se resuelve/reconoce cuando supera al siguiente por el margen exigido; si no, sigue ambiguo en lugar de forzar la lectura con mayor puntuación por una diferencia pequeña.
- Los lemas predicativos de los marcos semánticos se comparan con Unicode full case folding sensible al locale (incluido turco), sin cambiar los spans ni la grafía original del árbol sintáctico.
- Una expresión pragmática sin contexto suficiente permanece como candidata; no se le atribuye intención al hablante.
- Si una relación o rasgo es ambiguo/no verificable, la dimensión se marca parcial aunque el módulo de origen haya completado su recorrido técnico.
- Un span o locale desalineado rechaza la reconciliación en vez de unir fragmentos distintos.

El resultado `complete` solo significa que las dimensiones suministradas para esa oración quedaron completas según sus contratos. Si falta una capa o hay hallazgos, el resultado queda `partial`. El estado no declara que el idioma esté aceptado.

## Conexión al runtime documental

El runtime público añade `interpretationProfiles`, agrupados por bloque y número de oración. Los perfiles se reúnen usando el mismo `nodeId` y el mismo `sentenceIndex`. Si existe un perfil de sintaxis pero no una anotación para la oración, se genera un registro `unmatched` que deja visible la carencia de evidencia; no se construye un árbol nuevo.

La API declara la capacidad `interpretationReconciliation` como `same-sentence-six-layer-evidence-ledger-with-exact-dependency-cross-checks-and-explicit-abstention`. La limitación correspondiente aclara que no es un parser general ni validación humana gold.

Las capas de una oración no se cruzan por proximidad, lema aproximado ni coincidencia parcial de texto. La salida conserva los perfiles originales de cada módulo además del informe consolidado.

## Integración en la API documental

`processLanguageDocument` entrega `interpretationProfiles` con un perfil por oración, reunido por `nodeId` y `sentenceIndex`. El perfil no sustituye a las salidas originales: consolida la cobertura, decisiones y referencias de evidencia. El motor documental subió a 0.6.36 para reflejar tokenización morfológica automática, normalización de separadores sintácticos y márgenes de evidencia contextual/pragmática.

## Pruebas

`tests/language-interpretation-reconciliation.test.mjs` cubre:
- reconciliación de las seis dimensiones para los 30 códigos base;
- preservación de ambigüedad, abstención, candidato pragmático, estados gramaticales/semánticos conflictivos, ambiguos o no verificables y mapeos semánticos competidores;
- rechazo de una fuente desplazada;
- informe explícito cuando no se suministra una capa.

`tests/language-document-multilayer-30-integration.test.mjs` también pasa por la API pública del runtime para cada uno de los 30 códigos base y verifica el nuevo perfil unificado, alineación morfológica/sintáctica, flujo de significado contextual/roles/pragmática y conservación de procedencia.

Las regresiones de `language-pragmatics.test.mjs` cubren expresiones con diferencia solo de mayúsculas/minúsculas, rechazo de pistas positivas duplicadas y margen mínimo de evidencia. Las de `language-semantic-context.test.mjs` cubren márgenes insuficientes (ambigüedad) y suficientes (resolución); las de `language-semantic-relations.test.mjs` cubren roles competidores y comparación de predicados con case folding; las suites de morfología y sintaxis cubren tokenización automática y espacios Unicode. El contrato de resultados semánticos es 1.1.0 (entradas JSONL 1.0.0), motor de relaciones semánticas 0.3.0, motor de contexto 0.3.0, pragmática 0.4.0, morfología 0.8.0, sintaxis 0.3.0 y runtime documental 0.6.36.

Los registros usados por estas suites son **fixtures sintéticos propios**. Demuestran el contrato, los spans y el transporte entre capas; no demuestran que las expresiones sean idiomáticas ni que los análisis sean correctos en cualquiera de los 30 idiomas.

## Textos externos autorizados

La autorización `OWNER-CC0-PD-TRAINING-2026-12-05` permite entrenamiento estadístico privado solo con las 30 obras exactas de `data/external-corpus/authorized-literature-sources-v1.json`. El perfil estadístico permitido contiene hashes de n-gramas Unicode 1–3 y frecuencias, no texto fuente ni n-gramas literales; se genera fuera del repositorio, se verifica como evidencia ortográfica candidata y se elimina al finalizar el runner. No es un modelo neuronal ni produce etiquetas gold o comprensión lingüística profunda. Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus y cualquier fuente fuera de la allowlist siguen bloqueados.

**Primera validación temporal completada:** el run `47494645020` (commit `ba161c6586b89e710a3973f53a6370a98e728497`) adquirió las 30 fuentes allowlisted y ejecutó una prueba de ingestión/reconstrucción del runtime documental. El informe final registró 30/30 idiomas con texto temporal, 479.970 puntos de código muestreados, 60 segmentos y reconstrucción exacta en los 30 idiomas. La fuente sumó 16.308.369 bytes: 27 obras CC0-1.0, 2 obras de dominio público en EE. UU. y 1 escaneo indonesio de dominio público.

El runtime devolvió estado `complete` en 26 idiomas y `partial` en zh, ja, vi y th; esos cuatro parciales reflejan la cobertura léxica/segmentación limitada. Los parciales no son fallos de reconstrucción: los 30 conservaron `reconstructionExact=true`. Se reportó expresamente `trainingPerformed=false`, sin modelos, perfiles, datos derivados, persistencia, impresión, subida ni incorporación al producto. El OCR indonesio quedó declarado no revisado.

**Límite crucial de la prueba:** el script invocó `processLanguageDocument` con texto y tag de idioma, sin paquetes gold de morfología, sintaxis, sentidos, marcos semánticos ni pragmática. Por tanto, acredita descarga temporal autorizada, lectura y reconstrucción exacta del texto real; **no acredita** análisis morfológico/sintáctico, interpretación contextual, relaciones semánticas, idiomatismos ni competencia cultural. Tampoco es evaluación gold ni revisión humana independiente. La ejecución posterior sobre el runtime más reciente (run `47495565675`) permanece separada y debe leerse cuando termine, sin atribuirle todavía un resultado.

## Pendientes reales

1. Completar análisis morfológico productivo de formas no vistas; actualmente la morfología es lookup y derivación limitada por reglas aprobadas.
2. Sustituir/expandir plantillas sintácticas exactas con parsing productivo contrastado por idioma y variante.
3. Aumentar y revisar los léxicos contextuales, marcos semánticos, idioms y patrones pragmáticos propios.
4. Crear conjuntos gold independientes por base y variante y ejecutar dos revisiones competentes independientes con adjudicación de tercera persona.
5. Medir precisión, recall, cobertura, calibración de abstención, falsos positivos y paridad por idioma y variante.
6. Ejecutar la validación temporal sobre las 30 obras allowlisted, sin convertir textos no anotados en gold.

**Aceptación lingüística acreditada al inicio de esta integración:** sigue siendo 0/30 bases y 0/97 variantes. No modificar ese contador con pruebas sintéticas o con procesamiento de texto sin anotación gold.
