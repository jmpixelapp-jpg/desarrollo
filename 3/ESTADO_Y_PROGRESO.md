# Corrección de estado — COMPRENSIÓN-30 sí puede desarrollarse en paralelo (2026-12-01)

El bloqueo de RUNTIME-30 y DATA-30 afecta la **validación integrada con entradas reales**, no impide construir los analizadores de Área 3. Se corrige la interpretación anterior: Carpeta 3 desarrolla ahora el motor de interpretación con contratos/snapshots propios; no desarrolla runtime ni adquisición. Los fixtures originales solo prueban el comportamiento del código y no cuentan como corpus real ni como aceptación lingüística.

**Primer incremento de código:** `src/narrative-signal-analysis.ts` implementa señales narrativas léxicas conservadoras para los 30 códigos objetivo, evidencia UTF-16, segmentos de diálogo citado y clasificación de oraciones como candidatas. La API se exporta desde `src/index.ts`; pruebas originales en `tests/narrative-signal-analysis.test.mjs`.

**Límites explícitos:** este primer incremento no resuelve identidades de personajes, correferencia, morfología, sintaxis, causalidad ni contradicciones semánticas. No acredita comprensión completa ni corpus real. Las pruebas aún deben ejecutarse en CI.

## REGISTRO HISTÓRICO — decisión de bloqueo corregida (2026-12-01; no vigente)

Se revisaron los estados versionados de Áreas 1 y 2 y la arquitectura maestra. Área 1 declara catálogo y recorrido smoke 30/30, pero aceptación integral RUNTIME-30 pendiente; Área 2 declara G-EXTRACT-30 0/30, corpus literario/dialogal humano recibido 0 e interpretación bloqueada. Los contadores de ambas áreas no se armonizan por inferencia. Por tanto, **Área 3 no puede declarar COMPRENSIÓN-30 iniciada/validada ni sumar idiomas**.

Se creó `docs/BLOQUEO_COMPRENSION_30_PUERTAS_PREVIAS.md` con evidencias, límites y criterios verificables de desbloqueo. Hasta que Área 1 y Área 2 publiquen las puertas previas superadas y entreguen snapshots/DTOs versionados, no se ampliarán auditorías secundarias ni se fabricarán entradas narrativas. Las demos y fixtures sintéticos existentes siguen siendo QA de integración exclusivamente.


## Integración editorial → coherencia global — 2026-12-01

Se amplió la demo ejecutable para probar el puente público entre hallazgos editoriales y auditoría global, en vez de construir observaciones narrativas directamente en el script.

- `scripts/run-global-coherence-demo.mjs` ahora crea dos hallazgos tipados mediante `createEditorialFinding`, con evidencia exacta, categoría de continuidad, sujeto y cronología.
- Los hallazgos pasan por `adaptEditorialFindingsForGlobalCoherence`; el script exige dos observaciones y cero omisiones antes de construir el DTO de transporte.
- La operación sigue ejecutándose mediante `LiteraryOperationExecutor`, resolución documental y `createSnapshotLiteraryHandlerRegistry()`.
- La prueba ahora comprueba el identificador del productor del adaptador y conserva las aserciones sobre 2 observaciones, 2 auditorías, 1 vínculo y la señal de contradicción.
- Documentación actualizada en `docs/DEMO_EJECUTABLE_COHERENCIA_GLOBAL.md`.

Commits: `2eaf73f2af790bd3af9cd59ea9fda8bccc0f05ef` (script), `b7548c4f2bbc6444ed7175977ad2acd352f9f456` (test), `6dcd862d8bf0f308d3618f27667ac21c88fa9891` (documentación).

**Límite:** esta demo consume hallazgos ya anotados; no extrae entidades ni descubre contradicciones desde el texto. El escenario sigue siendo sintético y español. No acredita comprensión multilingüe, corpus humano, creación de mundo/idioma ficticio ni render cartográfico. Los cambios están publicados, pero no se ejecutó npm/CI en esta sesión; no marcar como validado.

## Corrección estática del escáner de delimitadores — 2026-12-01

En revisión del propio cambio se detectó que el helper `add()` aplica `baseOffset` internamente. El escáner ahora le pasa offsets relativos para evitar doble suma; además, el mapa inverso de delimitadores usa tuplas readonly explícitas para TypeScript estricto. Corrección publicada en `2ee65f73` y `ef44c36c`. La prueba de offset con emoji está diseñada para detectar la regresión. CI sigue sin resultado observable; no declarar validado.

## Calidad textual — delimitadores multilingües 2026-12-01

Se añadieron dos reglas estructurales genéricas a `analyzeTextQuality`: `unmatched-closing-delimiter` y `unclosed-opening-delimiter`. Reconocen pares ASCII, full-width, CJK y árabes, anidamiento y desajustes. Conservan evidencia UTF-16 exacta, aceptan los 30 códigos declarados y no proponen ni aplican correcciones. Se excluyen comillas ambiguas y signos angulares ASCII para evitar falsos positivos.

- Versión de `LITERARY_QUALITY_VERSION`: 0.3.0.
- Pruebas añadidas para offsets con caracteres suplementarios, anidamiento, CJK/full-width, árabe, desajustes y los 30 códigos.
- Especificación: `docs/INTEGRIDAD_DELIMITADORES_MULTILINGUE.md`.
- Publicado en commits `8f44263` (código), `4ec63e2` (tests), `bcec15a` (versión) y documentación posterior.

**Estado:** implementación publicada, no validada aún por ejecución local ni CI en esta sesión. Esta regla es una comprobación estructural compartida, no demuestra análisis gramatical/semántico ni calidad humana en los 30 idiomas.

## Demo ejecutable de coherencia narrativa global — 2026-12-01

Se incorporó un recorrido ejecutable de Área 3 para una operación narrativa integrada:
- `scripts/run-global-coherence-demo.mjs` construye un snapshot sintético original, dos observaciones anotadas por auditorías distintas y un vínculo explícito `contradicts`.
- El escenario ejecuta el proveedor documental, `LiteraryOperationExecutor` y el registro real `createSnapshotLiteraryHandlerRegistry()`; no llama directamente al auditor para simular el pipeline.
- `tests/literary-global-coherence-demo.test.mjs` verifica el estado de ejecución, 2 observaciones, 2 auditorías, 1 vínculo y la señal `explicit-observation-contradiction`.
- `docs/DEMO_EJECUTABLE_COHERENCIA_GLOBAL.md` documenta alcance, ejecución, evidencia y límites.
- `package.json` expone `npm run demo:coherence`.

**Límite de validación:** el cambio se publicó en GitHub, pero no se ejecutó Node/npm en un checkout local de esta sesión ni se recibió aún resultado CI del commit de la demo. No declarar la prueba aprobada hasta que Actions confirme. El texto y las anotaciones son sintéticos; no cuentan como corpus humano, gold ni cobertura lingüística. La demo no prueba extracción automática ni comprensión de los 30 idiomas.

## Prioridad P0 permanente — inclusión efectiva de los 30 idiomas (2026-12-01)

La prioridad operativa vigente está definida en `docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md`. Debe leerse al inicio de cada sesión. Primero producir contenido original en los 30 idiomas en cada lote; después desarrollar contenido específico para las 97 variantes regionales; mantener separados los datos sintéticos de la adquisición humana auténtica. No dedicar sesiones a infraestructura secundaria mientras falte contenido multilingüe que pueda producirse.

**Estado verificable de partida:**
- 30 idiomas base en el catálogo.
- 97 variantes BCP-47 en el catálogo.
- 60 textos sintéticos originales nuevos en el lote `data/synthetic-expansion-30/batch-001.jsonl` (2 por cada idioma base).
- 97 tareas regionales existentes son una cola de trabajo, no 97 textos regionales producidos.
- Corpus humano auténtico verificado/admitido: 0; no se cuenta material sintético como humano.
- La CI del commit correctivo `61083546` debe comprobarse antes de marcar el lote como validado; la ejecución inicial falló por una aserción de longitud CJK y se corrigió para contar puntos de código Unicode.

No publicar solo un total global: informar recuentos por idioma y por variante, con estado sintético/revisado/humano separado.

## Integración cruzada — resultados observados 2026-11-30

- Área 3 SUCCESS: [#46550716112](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550716112), commit `f8619e3e42dfdfb34739061f2ee4efb251831f17`.
- Integración real Área 2→3 y suite Área 3 pasaron, pero workflow [#46550716119](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550716119) terminó FAILURE por test unitario de Área 2: el escáner de imports interpretó `], key:` en `2/src/verbal-ellipsis-candidates.ts` como dependencia externa. No se modificó Área 2.
- Integración global [#46550627567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627567): build/typecheck, Área 1, Área 3 e integración real pasaron; falla suite unitaria de Área 2 por el mismo motivo.
- El bloqueo no está en el nuevo código de Área 3; queda documentado para el responsable de Área 2.

## Fuentes adicionales y CI — 2026-11-30

- Se añadió United Nations Parallel Corpus como candidato para evaluación paralela en ar/zh/en/fr/ru/es. Sus textos son registros oficiales y traducciones humanas alineadas; las traducciones no cuentan como corpus monolingüe original. No descargado ni incorporado.
- Common Corpus sigue como candidato para 12 de los 30 códigos visibles en su ficha; idioma automático no es gold. No descargado ni incorporado.
- Área 3 SUCCESS para commit `2d7b8d14cb870ffd7bd9619597f9f862db8394ff`: [#46550627608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627608). Integraciones global/Área 2→3 aún pendientes en última consulta.
- Datos reales recibidos/verificados: 0/30. Las fuentes candidatas no cambian el estado de adquisición hasta recibir originales y pasar el puente de evidencia.

## Resultado CI más reciente — 2026-11-30

- Área 3 SUCCESS: [#46550535186](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550535186), commit `b1a4151dd3ba30805f4133546d16ec975e4a94cf`; typecheck y build/tests aprobados para los dos evaluadores nuevos y suite existente.
- Integraciones global y Área 2→3 de ese commit aún en ejecución en última consulta.
- CI no sustituye datos originales: 0/30 corpus reales acreditados en esta entrega.

## CI de la evaluación gold multilingüe — 2026-11-30

- Área 3 SUCCESS: [workflow #46550447294](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550447294), commit `8474691b916513b2aeb84cdf8b78070f6a4f920e`; typecheck y build/tests aprobados.
- Los nuevos evaluadores de readiness y de interpretación gold están compilados y probados con fixtures sintéticos. Integraciones cruzadas seguían pendientes en la última consulta.
- No hay evidencia de corpus real incorporado ni resultados de precisión/recall lingüísticos en esta tanda.

## Evaluación gold de interpretación — implementación 2026-11-30

- Nuevo `src/multilingual-interpretation-evaluation.ts`, exportado desde `src/index.ts`. Compara hallazgos propios contra gold adjudicado en documentos originales de test; empareja exactamente documento/idioma/fenómeno/etiqueta/span UTF-16.
- Métricas por idioma/fenómeno: TP/FP/FN, precision, recall, F1, cobertura, abstenciones, candidatos, ambiguos e insuficiencia de evidencia. No calcula cero cuando falta denominador; devuelve null y estado not-evaluated/partial según corresponda.
- Requiere test aislado, integridad original/canónica, originalidad del texto, derechos/privacidad, gold con dos revisores distintos y adjudicación. No acepta predicciones sobre unidades abstendidas.
- Pruebas: `tests/multilingual-interpretation-evaluation.test.mjs`, fixtures sintéticos para cálculo exacto, candidatos, abstención, ambigüedad, mismatch de span, separación de idiomas y rechazos.
- Documentación: `docs/EVALUACION_INTERPRETACION_MULTILINGUE_GOLD.md`.
- Estado: infraestructura de medición; no implica que estén implementados todos los fenómenos ni que haya corpus real. Datos auténticos verificados 0/30; métricas lingüísticas reales todavía no disponibles.

## Puerta de evidencia de corpus real — implementación 2026-11-30

- Nuevo `src/multilingual-corpus-readiness.ts`, exportado en `src/index.ts`: evalúa DTO serializable del productor y aplica el umbral inicial por idioma: 3 documentos fuente independientes, 2 fuentes/titulares independientes, 2 géneros, development/validation/test disjuntos, original no traducido, disponibilidad del original, derechos y privacidad aprobados, dos revisores gold distintos con adjudicación, digest original/canónico verificado, extracción completa y referencia de snapshot.
- Nuevo test `tests/multilingual-corpus-readiness.test.mjs`: fixtures sintéticos exclusivamente para probar reglas y rechazos; no son corpus ni evidencias de adquisición.
- Nuevo contrato `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`: mapea LNG-003D 1.1.0 y documenta gaps de productor (originalidad vs traducción, proveedor/titular, custodia, adjudicación y estado de extracción/snapshot). No se editó Área 1.
- Nuevo análisis `docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md`: la ficha pública Common Corpus declara 12 códigos de nuestro objetivo en su lista YAML visible; la afirmación de 33 idiomas >1B tokens no viene acompañada por esa lista completa en la versión visible. No descargado, no incorporado, idioma automático no es gold y cada licencia/documento requiere revisión.
- El estado `candidate-ready` significa solo estructura lista para revisión independiente. El evaluador no lee originales, no recalcula hash, no certifica licencias ni autentica revisores. No puede declarar VALIDATED-ACQUISITION.
- Corpus reales incorporados/verificados en Área 3: 0/30. La adquisición completa y la Puerta A siguen pendientes; interpretación profunda sigue bloqueada.

## CI del analizador superficial multilingüe — 2026-11-30

- Área 3 typecheck/build/tests: **SUCCESS** en commit `4d2e364a5cd61a64b770157f9e5bfca11478df7b` — https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46549162996.
- La suite incluye los tests nuevos de 30 perfiles y abstención. Integraciones cruzadas para ese commit aún pendientes en última consulta.
- La aprobación de CI valida el código de superficie, no adquisición real ni interpretación morfosintáctica/semántica 30/30.

## Adquisición e interpretación real 30 idiomas — avance 2026-11-30

- Investigación documental: fuentes candidatas identificadas en UD, Leipzig y OPUS. Registro en `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`. Se localizaron treebanks UD concretos para es, zh, ar, hi, ur, fa, ta y th; varios son paralelos, datos L2 o conjuntos de frases, por lo que no sirven indistintamente como corpus nativo general/literario. No se ha aprobado ni descargado ningún corpus: licencias y condiciones deben revisarse por colección.
- Implementación propia nueva: `src/multilingual-surface-analysis.ts`, exportada por `src/index.ts`. Perfiles iniciales para 30 códigos, scripts, dirección, modelo de tokenización, terminadores, conteo de párrafos y evaluación de compatibilidad/mix de escrituras con abstención.
- Pruebas añadidas: `tests/multilingual-surface-analysis.test.mjs`, incluye 30 muestras de humo sintéticas, RTL, escritura compartida, mezcla, mismatch, tokenización no basada en espacios y límites. Estas pruebas **no** son corpus real ni validación lingüística de producción.
- Documentación: `docs/INTERPRETACION_SUPERFICIAL_MULTILINGUE.md` y `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`.
- Límites: no detecta lengua ni variante, no interpreta morfología/sintaxis/semántica, no segmenta CJK/Thai, no determina Hans/Hant desde script Unicode ni calibra calidad. Es auditoría superficial inicial.
- Adquisición acreditada completa: **0/30**; corpus descargados y verificados en esta tanda: **0**. Puerta A permanece abierta; interpretación profunda no validada.
- Próximo paso: revisar CI, después conseguir aprobación de licencia y paquetes originales para piloto es/zh/ar, con Área 1 como productor de extracción y snapshots. No se modifica ninguna otra carpeta.

## Adquisición de datos reales — 30 idiomas — auditoría 2026-11-30

- Se creó `docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md` con definición de dato auténtico, custodia, revisión de derechos/privacidad, gold de dos revisores, hashes, particiones, umbral mínimo y catálogo individual de 30 idiomas.
- En el árbol público de Área 1 se identificaron `language-corpus-manifest.ts` y `language-corpus-evaluation.ts`; sus pruebas examinadas usan textos sintéticos. El manifiesto es metadatos y el evaluador valida texto entregado: ninguno obtiene por sí mismo corpus real.
- No se localizó colección pública de corpus auténticos por idioma. Estado acreditado en esta revisión: **0/30 completos; 30/30 pendientes**. No se inspeccionó almacenamiento privado externo al árbol; no se afirma que allí no existan datos.
- Próximo paso: conseguir acceso a las fuentes/corpus autorizados y solicitar a Área 1 snapshots/manifest/digests verificables. Piloto propuesto: es, zh, ar.
- Puerta A abierta; Fase B bloqueada. No se altera ningún archivo fuera de `3/`.

## Avance de desarrollo propio — 2026-11-30

- Se añadió `tests/own-code-dependency-policy.test.mjs` para recorrer `src/` y rechazar imports de paquetes/módulos funcionales externos. Se permiten módulos relativos propios y módulos nativos de Node.js con prefijo `node:`.
- Se añadió `docs/AUDITORIA_DEPENDENCIAS_PROPIAS.md` con el alcance, límites y criterios de aceptación.
- El control queda **pendiente de validación CI** hasta que termine el workflow del commit correspondiente.
- Revisión estática de integración: el dispatcher declara 32 operaciones y el registro snapshot-first directo conecta 9. No se debe confundir catálogo con cobertura funcional completa; falta una matriz operación/handler/contrato/pruebas.
- No se ha auditado aún el árbol transitivo de TypeScript ni todos los workflows; la política no afirma toolchain propio.

## Directriz del propietario: desarrollo propio sin programas de terceros

El proyecto completo es desarrollo propio. Las capacidades funcionales deben implementarse con código, algoritmos, motores y recursos internos; no se permite sustituirlas por software, bibliotecas, servicios, APIs, SDK o modelos preentrenados de terceros. La traducción y el soporte de los 30 idiomas también se construirán internamente. La política detallada y el inventario honesto de infraestructura actual están en `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. Estado de auditoría: pendiente de revisar exhaustivamente dependencias, imports, lockfiles y workflows de las tres áreas; Área 3 declara TypeScript como herramienta de desarrollo y Node.js como runtime, además de GitHub/Actions como plataforma. No afirmar independencia absoluta del toolchain.

# Estado y progreso — CARPETA 3 — ANÁLISIS LITERARIO, CONTINUIDAD Y EVALUACIÓN

**Estado inicial:** área preparada para desarrollo independiente.  
**Identificador:** `literary-quality`  
**Versión del contrato de integración:** `1.0.0`

## Alcance
## Misión exclusiva
Construir los analizadores que **evalúan, revisan y explican la obra** utilizando el texto de Carpeta 1 y, cuando la operación lo requiera, el conocimiento narrativo de Carpeta 2. Debe detectar problemas reales, explicar por qué importan y mostrar exactamente dónde aparece la evidencia.

### Incluye
- Ortografía, puntuación, gramática, concordancia, sintaxis y problemas de redacción, con alcance multilingüe explícito.
- Detección de frases confusas, ambigüedades, repeticiones, redundancias, muletillas y cambios involuntarios de registro.
- Estilo, voz, tono, ritmo, cadencia, longitud de oraciones, densidad de diálogo, exposición y equilibrio narrativo.
- Estructura literaria, capítulos, escenas, transiciones, ritmo de tensión, progresión y distribución de información.
- Auditoría de trama: objetivos, conflictos, obstáculos, promesas narrativas, preparación y resolución de acontecimientos.
- Detección de tramas, subtramas, preguntas, misterios, objetos o personajes introducidos y aparentemente abandonados.
- Cabos sueltos y arcos no cerrados; distinguir intencionalmente abierto, pendiente, no verificable y probable omisión.
- Continuidad de personajes, edades, atributos, vestuario, posesiones, lugares, objetos, relaciones, estados y cronología.
- Contradicciones entre pasajes, inconsistencias internas, saltos temporales y problemas de causalidad.
- Detección de información que falta para comprender una escena, motivación o transición; ejemplos o explicaciones que parecen prometidos y no aparecen.
- Informes priorizados por gravedad, recurrencia, alcance, confianza explicada y evidencia navegable.
- Sugerencias de mejora opcionales, siempre separadas del diagnóstico y nunca aplicadas automáticamente.
- Coordinación interna de analizadores solo cuando se invoque una operación explícita del usuario; diseñar un catálogo de capacidades y plan de ejecución bajo solicitud.
 
### No incluye
- Ingesta binaria, OCR, reconstrucción de páginas o segmentación primaria: consume Carpeta 1.
- Ser dueño del grafo/canon narrativo: consume los candidatos y afirmaciones de Carpeta 2.
- Reescribir o guardar cambios en el manuscrito.
- Interfaz gráfica, botones o acciones autónomas.


## Estado de capacidades
| Capacidad | Estado | Evidencia / ubicación | Pendiente |
|---|---|---|---|
| Instrucciones y límites de trabajo | Implementado | `INSTRUCCIONES_IA.md` | Revisar en cada sesión |
| Contrato común | Definido | `CONTRATO_INTEGRACION.md` | Mantener compatibilidad |
| Arquitectura interna del paquete | Primera versión implementada | `package.json`, `tsconfig.json`, `src/` | Completar adaptadores y revisar configuración en CI |
| Implementación funcional | Parcial: dos capacidades iniciales | `src/text-quality.ts`, `src/style-metrics.ts` | Ampliar revisión lingüística, estilo, continuidad y análisis narrativo |
| Pruebas automatizadas propias | 61 pruebas definidas; ejecución pendiente | `tests/` | Ejecutar typecheck, build y tests en entorno Node compatible |
| Adaptador público integrable | Dos operaciones anunciadas | `src/index.ts` | Mantener capacidades y validación sincronizadas con implementaciones reales |
| Documentación técnica de algoritmos | Parcial | `docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md`, `docs/ANALISIS_TEXT_QUALITY.md`, `docs/ANALISIS_STYLE_METRICS.md` | Completar auditoría de módulos y documentar cada nueva capacidad |

**Importante:** «Pendiente de auditoría» no significa que no exista trabajo previo en el repositorio principal. Significa que esta carpeta todavía no ha demostrado que lo contenga o lo integre.

## Límites y riesgos conocidos
- El motor no hace nada por iniciativa propia. Toda revisión, diagnóstico, comparación o informe se ejecuta únicamente por una solicitud explícita del usuario desde el programa anfitrión.
- La única excepción es la preparación indispensable al cargar un libro, responsabilidad de Carpeta 1.
- Detectar un cabo aparentemente abierto no demuestra que sea un error: puede ser un final abierto intencional.
- Separar diagnóstico de sugerencia. Nunca modificar el manuscrito automáticamente.
- Cada hallazgo debe señalar fragmentos exactos y, si compara pasajes, incluir todas las evidencias relevantes.
- No dar por faltante un ejemplo, explicación o resolución sin comprobar el alcance del documento completo y los límites de extracción.


## Última validación
- Typecheck: no ejecutado.
- Build: no ejecutado.
- Tests: no ejecutados.
- Integración cruzada: no ejecutada.

## Próxima acción
Auditar el dominio correspondiente en el motor existente, registrar inventario con rutas y estado real, y comenzar la primera implementación autónoma dentro de esta carpeta.


## Primera entrega funcional — 2026-11-29

- Paquete TypeScript autónomo inicial creado con `package.json` y `tsconfig.json`.
- Contratos locales alineados semánticamente con la versión común 1.0.0.
- Adaptador `literaryQualityAdapter` que anuncia `text-quality` y `style-metrics`.
- Operación explícita `analyzeTextQuality`: detecta repetición consecutiva de palabras, espacios antes de puntuación, falta de espacio tras coma/punto y coma/dos puntos, espacios horizontales múltiples e inicio de oración en minúscula.
- Evidencias literales con offsets UTF-16 absolutos y revisión exacta; las inserciones propuestas tienen un ancla separada de la evidencia del signo.
- Presupuesto de 2.000.000 unidades UTF-16 y máximo de 5.000 hallazgos; informa truncamiento y omisiones.
- Sugerencias separadas del diagnóstico; no modifica ni persiste el texto.
- Auditoría inicial de siete módulos anfitriones documentada; no es todavía un inventario exhaustivo. La auditoría del dominio sigue abierta: el inventario no debe considerarse exhaustivo.
- Se añadieron trece pruebas automatizadas (nueve iniciales y cuatro de regresión). **No ejecutadas todavía** porque esta sesión trabajó mediante operaciones remotas de repositorio y no dispuso de un checkout/entorno Node del proyecto.
- Typecheck, build y CI: pendientes de ejecución; no se declaran superados.


## Segunda tanda — robustez de text-quality

- Repetición de palabras: ahora admite separadores de coma, punto y coma y dos puntos, manteniendo el resultado como candidato.
- Espaciado tras puntuación: excluye separadores numéricos entre dígitos para no marcar decimales ni horas.
- Pruebas añadidas: repetición con puntuación, decimales y horas, offsets UTF-16 tras emoji y evidencia no vacía.
- Total actual: 13 pruebas definidas.
- **Validación:** no ejecutada; el repositorio no tiene workflow de GitHub Actions asociado a estos commits y esta sesión no pudo obtener un checkout local: el intento de clonar el repositorio falló por falta de resolución DNS de `github.com`. Aunque el contenedor dispone de Node 22.16.0 y TypeScript global 5.8.3, no se pudo preparar el paquete ni instalar la versión de TypeScript declarada. Typecheck, build y tests siguen sin estar acreditados.
- **Pendiente inmediato:** ejecutar los comandos de validación en un entorno Node compatible y corregir cualquier fallo detectado.


## Tercera tanda — métricas descriptivas de estilo

- Paquete actualizado a versión `0.2.0`.
- Nueva operación explícita `style-metrics`, exportada desde la entrada pública y anunciada por el adaptador.
- Métricas implementadas: unidades UTF-16, palabras Unicode, párrafos estimados por líneas vacías, segmentos de oración y distribución de palabras por oración (mínimo, máximo, media, mediana y cantidad superior a 30 palabras).
- La capacidad documenta expresamente que las métricas no son juicios literarios ni determinan ritmo, voz o calidad.
- Se añadieron seis pruebas para distribución, Unicode/apóstrofos, entradas vacías, oraciones largas, no mutación y límites.
- Total actual: 24 pruebas definidas: 16 de text-quality y 8 de style-metrics.
- Typecheck, build y tests: **no ejecutados**; continúa pendiente conseguir un checkout y dependencias Node compatibles. No se declara validación satisfactoria.
- La auditoría del motor anfitrión continúa parcial; no se considera cerrada.


## Cuarta tanda — límites entre párrafos y validación de entrada

- Se endureció `repeated-word`: los tokens repetidos solo se consideran consecutivos si están separados por espacios horizontales, tabulaciones o puntuación débil. Un salto de línea ya no une artificialmente dos palabras al inicio de párrafos distintos.
- Se añadió validación runtime de `sourceFormat` en `text-quality`, consistente con la validación ya presente en `style-metrics`.
- Se añadieron dos pruebas: no marcar repetición a través de salto de línea y rechazar formatos de origen no admitidos.
- Total actualizado: 23 pruebas definidas (15 de calidad textual y 8 de métricas de estilo). Ninguna ejecutada.
- Se mantiene pendiente typecheck/build/tests; no hay ejecución CI que acredite el resultado.


## Quinta tanda — presupuesto de memoria en text-quality

- El analizador ya no materializa en un array todas las coincidencias léxicas antes de revisar palabras repetidas: recorre el iterador de tokens de forma secuencial.
- La retención de candidatos se limita por regla al máximo solicitado. Como cada regla recorre el texto de izquierda a derecha, conservar sus primeros N candidatos permite obtener los N primeros globales después de ordenar, sin retener todos los candidatos.
- Se siguen contando exactamente todos los candidatos y sus frecuencias por regla, incluso los no retenidos. El informe conserva totalCandidates, ruleCounts, truncamiento y cantidad omitida.
- Se añadió una prueba de estrés con 12.000 coincidencias y maxFindings: 1; verifica el límite de salida y los conteos agregados exactos.
- Total actualizado: 27 pruebas definidas (19 text-quality, 8 style-metrics). No se ejecutaron.
- Límite de la mejora: las expresiones regulares siguen recorriendo el texto completo para obtener conteos exactos; el cambio limita la memoria de tokens/candidatos retenidos, no el tiempo de análisis ni las estructuras internas del motor JavaScript.


## Sexta tanda — concordancia nominal experimental

- Se añadieron dos reglas lingüísticas independientes por idioma: `es-article-number-agreement` y `pt-article-number-agreement`.
- Detectan únicamente determinantes plurales frecuentes seguidos inmediatamente por una forma léxica terminada en vocal, como candidato de posible discordancia de número. La evidencia abarca ambas formas y conserva offsets UTF-16 del snapshot.
- Las reglas solo se ejecutan cuando el idioma declarado es español o portugués; no se activan para inglés ni idioma desconocido. No infieren género ni pretenden analizar sintaxis.
- Se añadieron tres pruebas: candidato en español, candidato en portugués y exclusión de plurales concordantes/inglés.
- Total: 29 pruebas definidas (21 text-quality y 8 style-metrics). No ejecutadas.
- Riesgo explícito: heurística morfológica superficial; puede señalar nombres propios, títulos, elipsis o palabras que no funcionen como sustantivos. No detectar un caso no significa que sea correcto.
- Typecheck, build, tests y rendimiento real continúan pendientes.


## Séptima tanda — reducción de falsos positivos gramaticales

- Revisión crítica de la regla de concordancia: una terminación vocálica no demuestra que la palabra siguiente sea un sustantivo; podía señalar verbos como en «los quiero».
- Sustituida la condición morfológica genérica por vocabularios explícitos y limitados de sustantivos singulares frecuentes en español y portugués.
- Se conserva la evidencia literal, el estado candidate, el aislamiento por idioma y el presupuesto de candidatos.
- Añadidas dos pruebas negativas: secuencias verbales en ambos idiomas y palabras arbitrarias no incluidas en el vocabulario.
- Total: 29 pruebas definidas (21 text-quality y 8 style-metrics). No ejecutadas.
- La regla ahora tiene cobertura menor, pero su criterio es explícito y auditable. El vocabulario es parcial y puede omitir errores reales; todavía puede señalar usos especiales de palabras listadas.
- Typecheck, build, tests y mediciones de rendimiento continúan pendientes.


## Octava tanda — concordancia sujeto-verbo con pronombre explícito

- Se añadieron las reglas `es-subject-verb-agreement` y `pt-subject-verb-agreement`.
- Reconocen solo pronombres sujeto explícitos seguidos inmediatamente por formas finitas presentes en inventarios cerrados. Comparan persona/número declarados por ambos tokens.
- Se excluyen sujetos tácitos, sujetos nominales/compuestos, verbos no inventariados, perífrasis, tiempos fuera del inventario y casos con palabras intermedias. No se presenta como análisis sintáctico.
- La evidencia abarca el pronombre y la forma verbal, con offsets UTF-16. Los resultados son candidatos sin corrección automática.
- Se añadieron cinco pruebas: discordancia española, concordancia española, discordancia portuguesa, concordancia portuguesa y exclusión de palabra intermedia/inglés.
- Total: 38 pruebas definidas (30 text-quality y 8 style-metrics). No ejecutadas.
- La regla es una primera capa léxica limitada. Los inventarios deben validarse con variantes regionales y corpus antes de ampliarse.
- Typecheck, build, tests y mediciones reales siguen pendientes; no se afirma que el código compile.

- Corrección adicional: los límites de token de la regla sujeto-verbo usan clases Unicode y no `\\b` ASCII, para reconocer pronombres y formas acentuadas como «Você são». Se añadieron dos pruebas para límites Unicode.
- Revisión dialectal conservadora: se excluyeron «vos» español y «tu» portugués del mapa automático por variación de conjugación regional; se excluyó «nos» portugués por su uso clítico frecuente. Dos pruebas cubren estas exclusiones.

## Novena tanda — corrección del inventario portugués y fidelidad de explicaciones — 2026-11-29

- **Hallazgo:** el mapa de pronombres sujeto portugués todavía incluía `tu` aunque la decisión documentada era excluirlo por variación regional no cubierta. La prueba existente con «Tu fala comigo» debía permanecer fuera del diagnóstico automático; el código podía producir un candidato por comparar `tu` (2.ª persona) con `fala` (3.ª persona).
- **Corrección:** se retiró `tu` del mapa `SUBJECT_PERSON.pt`. La regla deja de considerar esa forma como pronombre admitido y la prueba de exclusión ya definida cubre esta regresión junto con «Vos comes temprano» y «Nos vemos amanhã».
- **Fidelidad explicativa:** se actualizaron las explicaciones de las reglas nominales para describir el criterio real —pertenencia a un vocabulario limitado de sustantivos singulares frecuentes— y no la antigua terminación vocálica.
- **Pruebas:** no se añadieron nuevas; se reutiliza la regresión ya existente que exige excluir `tu` portugués. Total: 38 definidas (30 `text-quality`, 8 `style-metrics`). No ejecutadas.
- **Validación real:** no se ejecutaron typecheck, build ni tests del paquete `3/`. El workflow anfitrión existente no cubre esta carpeta. En una ejecución reciente del workflow anfitrión, el type-check falló fuera del área `3/`: `base de datos/Motor-Literario/typescript/src/narrative-pronoun-syntactic-context.ts(167,25)`, TS7006 (`candidate` implícitamente `any`). No se modifica ese archivo por la restricción de propiedad de carpeta.
- **Pendiente:** conseguir una ejecución independiente del paquete `3/` con las dependencias declaradas; comprobar además los inventarios lingüísticos con corpus regionales antes de ampliar reglas.


## Décima tanda — límites Unicode en concordancia nominal — 2026-11-29

- **Problema:** la regla nominal utilizaba `\\b`, que en JavaScript no trata todas las letras acentuadas como caracteres de palabra. Por eso, tokens como `árbol` y `árvore` podían no coincidir con vocabularios que sí los contienen.
- **Corrección:** sustituidos los límites `\\b` por lookbehind/lookahead Unicode basados en `\\p{L}`, `\\p{M}`, `\\p{N}` y guion bajo, alineados con el criterio ya aplicado a la regla sujeto-verbo.
- **Regresión:** una prueba nueva verifica el reconocimiento de «Los árbol» y «As árvore», los conteos y los extractos literales en español y portugués.
- **Total definido:** 39 pruebas (31 `text-quality`, 8 `style-metrics`). No ejecutadas.
- **Validación:** typecheck, build y tests de `3/` continúan sin ejecutarse; la sesión no dispone de checkout Node ejecutable ni de instalación de dependencias. No se declara compilación ni éxito de pruebas.
- **Límites:** se corrige la segmentación de tokens acentuados, no se amplían vocabularios ni se afirma análisis sintáctico o concordancia completa.


## Undécima tanda — equivalencia Unicode canónica sin alterar evidencia — 2026-11-29

- **Problema:** dos secuencias Unicode visualmente equivalentes pueden codificarse como carácter acentuado precompuesto o letra base más marca combinante. El límite Unicode ya permitía capturar ambas, pero la comparación directa con el vocabulario NFC podía omitir la forma descompuesta.
- **Corrección:** la regla nominal normaliza a NFC solo el token temporal usado para la consulta del vocabulario y después aplica minúsculas por idioma. No modifica `input.text`, no recalcula offsets y no altera el `excerpt`.
- **Regresión:** una prueba nueva para español y portugués usa acentos descompuestos, exige encontrar los dos candidatos y comprueba que el fragmento literal coincide con `String.slice(start, end)`.
- **Comprobación ejecutada:** Node 22 ejecutó un script aislado de la expresión regular y la normalización. Resultado: reconoció `Los árbol`, la clave normalizada fue `árbol`, conservó el extracto descompuesto y rechazó el determinante incrustado en `xlos`. Esto no equivale a ejecutar el paquete completo ni su batería.
- **Total definido:** 40 pruebas (32 `text-quality`, 8 `style-metrics`). La batería completa, typecheck y build siguen pendientes.
- **Límites:** solo se normaliza la clave interna de consulta léxica; el texto original y su procedencia permanecen intactos. No se amplía la cobertura gramatical.


## Duodécima tanda — normalización Unicode canónica en concordancia sujeto-verbo — 2026-11-29

- **Problema:** los mapas de pronombres y formas verbales están en NFC; la regla podía omitir tokens acentuados codificados con marcas combinantes aunque sus límites Unicode fueran reconocidos.
- **Corrección:** la regla captura pares de palabras Unicode y normaliza a NFC únicamente las claves temporales de consulta de pronombre y verbo, antes de aplicar minúsculas por idioma. La evidencia usa el rango del texto original.
- **Regresión:** nuevo caso portugués `Você são` con ambos acentos descompuestos; comprueba detección y que `excerpt` coincide con `text.slice(start, end)`.
- **Comprobación ejecutada:** script aislado Node 22 confirmó que los tokens se normalizan a `você` y `são`, detecta el desajuste 3.ª singular/3.ª plural y conserva literalmente `Você são`. No ejecuta la implementación compilada ni la suite.
- **Total definido:** 41 pruebas (33 `text-quality`, 8 `style-metrics`); typecheck, build y batería completa pendientes.
- **Riesgos:** el patrón examina pares adyacentes de tokens, pero solo genera candidato cuando ambos están en los inventarios cerrados. No amplía tiempos verbales, sujetos nominales ni variantes regionales.


## Decimotercera tanda — auditoría de límites de línea y corrección de regex — 2026-11-29

- **Defecto real encontrado:** la regex sujeto-verbo tenía barras inversas duplicadas en un literal regex. Por tanto, `\\p` y `\\s` no se interpretaban como propiedades Unicode y espacio, sino como secuencias literales; la regla podía no detectar los casos esperados. Se corrigió la expresión a escapes simples.
- **Segundo problema:** las reglas nominal y sujeto-verbo utilizaban `\\s+`, capaz de unir tokens separados por LF, CRLF o separadores Unicode de línea/párrafo. En narrativa, poesía y documentos segmentados eso puede producir falsos positivos. Se sustituyó por espacio horizontal Unicode, excluyendo CR/LF, U+2028/U+2029, VT y FF; tabuladores horizontales siguen admitidos.
- **Prueba añadida:** cuatro casos negativos de separación de línea/párrafo (español y portugués) y un caso positivo con tabulador horizontal.
- **Validación ejecutada:** inspección de la fuente publicada y script aislado Node 22 con las expresiones corregidas; la suite del paquete, typecheck y build no se ejecutaron.
- **Total definido:** 42 pruebas (34 `text-quality`, 8 `style-metrics`).
- **Advertencia de calidad:** los tests sujeto-verbo previos estaban definidos pero no ejecutados; no debe interpretarse su existencia como validación de la implementación defectuosa anterior. La corrección se incorpora antes de cualquier afirmación de que la regla está validada.
- **Contrato:** sin cambios. Evidencias continúan en offsets UTF-16 del texto exacto.


## Decimocuarta tanda — regresiones de ambigüedad sujeto-verbo — 2026-11-29

- **Objetivo:** endurecer la regla frente a nombres propios/sujetos nominales y puntuación interpuesta, sin expandir los inventarios.
- **Pruebas añadidas:** `María comen temprano`, `Maria falam cedo`, `Yo, comen temprano` y `Yo—comen temprano` no deben activar concordancia sujeto-verbo: los nombres no pertenecen al mapa de pronombres y la puntuación impide formar el par esperado.
- **Comprobación ejecutada:** script aislado Node 22 confirmó el comportamiento de las expresiones de tokenización y límites horizontales para esos casos y los casos de salto de línea/tabulación ya registrados. No ejecuta `analyzeTextQuality` compilado.
- **Total definido:** 43 pruebas (35 `text-quality`, 8 `style-metrics`).
- **Validación pendiente:** suite, typecheck y build del paquete siguen sin ejecutarse.
- **Contrato:** sin cambios.


## Decimoquinta tanda — abstención ante homógrafos nominales/verbales — 2026-11-29

- **Hallazgo:** `casa` es sustantivo singular, pero también forma verbal finita de tercera persona. En `Las casa el juez` y `As casa o padre`, el primer token puede ser clítico y el segundo verbo; no hay evidencia suficiente para afirmar que se trata de artículo + sustantivo.
- **Cambio:** se añadió `AMBIGUOUS_NOUN_VERB_FORMS` para español y portugués, con `casa` como caso documentado. La regla nominal se abstiene cuando el token coincide con ese conjunto, aunque aparezca en `SINGULAR_NOUNS`.
- **Prueba:** un caso bilingüe exige cero candidatos nominales para ambas construcciones.
- **Trade-off:** reduce falsos positivos, pero puede omitir errores reales donde `casa` sí sea sustantivo singular. Es una abstención explícita por falta de análisis sintáctico, no una afirmación de corrección.
- **Total definido:** 44 pruebas (36 `text-quality`, 8 `style-metrics`).
- **Validación:** pendiente suite, typecheck y build; el cambio de lógica no se ha ejecutado dentro del paquete compilado.
- **Contrato:** sin cambios.


## Decimosexta tanda — homógrafos frecuentes camino/caminho — 2026-11-29

- **Hallazgo español:** `camino` es sustantivo singular y primera persona singular del presente de `caminar`.
- **Hallazgo portugués:** `caminho` es sustantivo singular y primera persona singular del presente de `caminhar`.
- **Riesgo:** la regla nominal podía marcar como artículo + sustantivo secuencias con clítico de objeto antepuesto: `Cuando los camino...` y `Quando os caminho...`.
- **Cambio:** ambas formas se agregaron a `AMBIGUOUS_NOUN_VERB_FORMS`; se conserva abstención conservadora.
- **Prueba:** una regresión bilingüe exige cero hallazgos nominales en esas secuencias.
- **Coste:** puede omitir errores reales si esas palabras se usan como sustantivos en concordancia incorrecta. La regla no dispone de análisis sintáctico para resolver cada caso.
- **Total definido:** 45 pruebas (37 `text-quality`, 8 `style-metrics`).
- **Validación:** suite, typecheck y build del paquete pendientes.
- **Contrato:** sin cambios.


## Objetivo multilingüe oficial — 30 idiomas, traducción y escritura

Meta adoptada: análisis literario, asistencia de escritura y traducción entre los 30 idiomas definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md, con 870 pares direccionales. **Estado actual: no implementado ni validado para los 30 idiomas.** El paquete solo acredita código inicial experimental de calidad textual y métricas de estilo, con heurísticas limitadas principalmente a español/portugués. No existe todavía traducción literaria integral ni asistencia de escritura multilingüe completa. El objetivo requiere perfiles independientes, motor de generación/adaptadores, contexto narrativo, alineación, QA y evaluación humana bilingüe.


## Reorganización integral — estado
Se adopta `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` como mapa coordinado. Es una actualización documental: no afirma que el orquestador, el motor generativo ni los 30 idiomas estén implementados. Cada capacidad conserva su estado hasta superar G0–G6.


## 2026-11-29 — Backlog maestro integral
Se incorporó `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` (copia sincronizada en 1/2/3), `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`. El inventario incluye análisis lingüístico/literario, continuidad, estructura, trama, cabos sueltos, informes, escritura asistida, traducción literaria, motor generativo y QA. La matriz registra 30 idiomas y 870 direcciones de traducción como cobertura pendiente de validación independiente. La documentación define pendientes; no implementa capacidades ni certifica pruebas. Las instrucciones y el plan ahora obligan a consultar estos documentos antes de seleccionar trabajo.


## Reanudación de sesión — 2026-11-29

- **Alcance inspeccionado:** instrucciones de IA, contrato común 1.0.0, plan operativo, estado, backlog técnico, inventario maestro, matriz de 30 idiomas y arquitectura G0–G6.
- **Rama:** `main`. Los cambios recientes de organización del backlog en las tres carpetas se revisaron; no se modificaron archivos fuera de `3/`.
- **Estado confirmado del paquete:** versión 0.2.0; el adaptador anuncia únicamente `text-quality` y `style-metrics`. Hay 45 pruebas definidas (37 de calidad textual y 8 de métricas de estilo), pero la suite completa, typecheck y build siguen sin ejecución acreditada.
- **Prioridad respetada:** estabilización del paquete antes de ampliar reglas. No se añadieron heurísticas ni se declaró cobertura adicional porque la validación integral sigue pendiente.
- **Restricción del entorno de esta sesión:** las operaciones disponibles permiten leer y editar archivos remotos de GitHub, pero no proporcionan un checkout ejecutable del paquete ni una ejecución Node/npm conectada a ese checkout. Por tanto, no es posible afirmar resultados de `npm install`, `npm run typecheck`, `npm run build` o `npm test`.
- **Decisión:** mantener la fase de estabilización abierta. Próxima acción: obtener ejecución real de los cuatro comandos sobre el mismo snapshot de `main`, registrar errores exactos y corregirlos antes de añadir capacidades. Después continuar la auditoría exhaustiva de analizadores anfitriones y sus pruebas.
- **Alcance multilingüe:** los 30 idiomas y 870 pares siguen siendo objetivo de cobertura, no soporte implementado ni validado. Los perfiles, corpus y QA deben evaluarse por idioma, variante, operación y dirección.
- **Seguridad de producto:** se conserva la regla de ejecución solo por solicitud explícita; el manuscrito original permanece inmutable; 3 consume estructura de 1 y conocimiento narrativo de 2 sin duplicarlos.


## Auditoría ampliada del anfitrión — 2026-11-29

- Se añadió `docs/INVENTARIO_ANALIZADORES_ANFITRION.md`, que distingue existencia comprobada, comportamiento inspeccionado y cobertura no demostrada.
- Se leyeron directamente siete módulos anfitriones: `proofreading.ts`, `literary-analysis.ts`, `narrative-consistency.ts`, `narrative-open-thread-audit.ts`, `narrative-scene-continuity-assessment.ts`, `narrative-scene-transition-inference.ts` y `narrative-structure-inference.ts`.
- Se localizaron suites de pruebas dedicadas para consistencia, hilos abiertos, continuidad entre escenas, transiciones, estructura, análisis literario, pronombres y otros dominios narrativos. La inspección de pruebas fue representativa, no exhaustiva; ninguna suite anfitriona se ejecutó.
- Confirmación arquitectónica: Carpeta 2 es propietaria de extracción/canon/grafo; Carpeta 1 de ingesta/segmentación primaria; Carpeta 3 consume esas salidas para evaluación editorial. No se modificó el anfitrión ni se duplicó código de las otras áreas.
- Brechas prioritarias identificadas: taxonomía de hallazgos, catálogo de operaciones explícitas, informes con evidencia cruzada, auditoría de trama/cabos sueltos y adaptadores serializables al contrato 1.0.0.
- Validación del paquete 3: typecheck/build/tests siguen sin ejecutar. No se marca estabilización como completada.


## Taxonomía de hallazgos editoriales — 2026-11-29

- **Implementación añadida (sin validar aún):** taxonomía versionada 1.0.0 con dominios, categorías, gravedad, alcance y estado de revisión humana.
- **Separación semántica:** el estado de evidencia conserva los valores del contrato común; la revisión humana se representa por separado, permitiendo marcar un cabo como intencionalmente abierto sin fingir que la evidencia está resuelta.
- **Constructor:** createEditorialFinding valida identidad del hallazgo, metadatos obligatorios, valores controlados, confianza 0..1, aislamiento proyecto/documento/revisión, offsets UTF-16 y coincidencia exacta del excerpt con el snapshot. Copia y congela la salida.
- **Seguridad editorial:** las recomendaciones son opcionales y separadas; el constructor no ejecuta analizadores, no modifica el manuscrito y no aplica sugerencias.
- **Archivos:** src/finding-taxonomy.ts, exportación desde src/index.ts, tests/finding-taxonomy.test.mjs y docs/TAXONOMIA_HALLAZGOS.md.
- **Pruebas definidas:** 11 pruebas nuevas. Total actual: 56 pruebas definidas (37 text-quality, 11 taxonomía y 8 style-metrics). La suite, typecheck y build no se ejecutaron.
- **CI:** el workflow existente motor-literario-typescript.yml valida el paquete anfitrión ubicado en base de datos/Motor-Literario/typescript; no incluye rutas 3/**. La ejecución inspeccionada del 2026-11-29 falla en el paso Type-check del anfitrión y omite build/tests; no es una validación de Carpeta 3.
- **Estado:** taxonomía implementada sin validar (G2 parcial/G4 pendiente). La estabilización del paquete sigue abierta y tiene prioridad antes de ampliar heurísticas.


## Corrección de inventario de pruebas — 2026-11-29

Una revisión directa de los archivos de test contó las declaraciones reales: 37 en text-quality, 8 en style-metrics y 11 en finding-taxonomy. El total correcto es **56 pruebas definidas**, no 55. Este recuento no implica ejecución ni aprobación de las pruebas. El estado de validación sigue pendiente.


## Corrección de confianza no calibrada — 2026-11-29

- Auditoría detectó que el constructor de la taxonomía aceptaba cualquier número entre 0 y 1 como confidence, aunque el contrato común exige calibración y documentación.
- Se elimina confidence de CreateEditorialFindingInput y del resultado producido. Si un consumidor JS intenta inyectar esa propiedad, el constructor la rechaza con error explícito.
- Se conserva la separación entre gravedad editorial y estado de evidencia; no se simula una probabilidad.
- Se actualiza la prueba existente de validación para cubrir rechazo de confidence sin calibración; el número de pruebas definidas se mantiene en 56 (37 + 8 + 11).
- Validación ejecutable: pendiente; no se afirma typecheck/build/tests.


## Intento de validación local y corrección de confianza — 2026-11-29

- Confirmado en el entorno: Node v22.16.0, npm 10.9.0 y TypeScript global 5.8.3. El paquete declara TypeScript ^5.9.3, por lo que el compilador global no se considera versión de validación equivalente.
- Intento de checkout exacto de main con git clone superficial: falló por DNS, `Could not resolve host: github.com`. Sin checkout no es posible ejecutar los scripts del paquete ni instalar su dependencia declarada. La validación G4 permanece pendiente.
- Corrección de seguridad semántica publicada: se retiró confidence no calibrado del constructor de hallazgos; el runtime rechaza el campo hasta disponer de calibración documentada. La prueba de taxonomía verifica ese rechazo.
- La modificación quedó publicada y verificada en el commit `fabe4945d5d4a99c4a514c3940478abf4832a850`; solo afectó cinco archivos bajo 3/.


## Corrección de ancla tipográfica tras comillas — 2026-11-29

- Se detectó que `missing-space-after-punctuation` podía anclar una inserción inmediatamente después de la coma, incluso cuando a continuación había una comilla de cierre; eso colocaría el espacio dentro de las comillas.
- La regla ahora reconoce cierres consecutivos admitidos, extiende la evidencia hasta el cierre y coloca la inserción después de él. Si ya hay espacio o termina el texto, no genera candidato.
- Se añadió una prueba de regresión que exige el excerpt literal `,"`, el offset UTF-16 17 y el resto de texto sin modificar.
- Recuento directo actualizado: 38 pruebas de text-quality + 8 de style-metrics + 11 de taxonomía = **57 pruebas definidas**. Ninguna se declara ejecutada.
- La lógica aislada de la expresión regular y del offset se comprobó con Node 22.16.0; esto no equivale a ejecutar el paquete ni su suite.
- Archivos de implementación, prueba y análisis técnico publicados en commits `47a88a8`, `e23dae8`, `e738071`, `1c74947`, `d936ad4` y `4016583`. Actualización documental de estado/plan/bitácora pendiente en esta entrada.


## Aislamiento de identidad de hallazgos por proyecto — 2026-11-29

- Se detectó que los IDs de `text-quality` incluían documento, revisión, regla y rango, pero omitían `projectId`. Como `documentId` solo es comparable dentro de su proyecto, dos proyectos podían generar IDs idénticos.
- El ID ahora incluye `projectId` como componente explícito, sin cambiar el sobre del contrato ni los offsets de evidencia.
- Se añadió una regresión con el mismo `documentId`, revisión, texto, regla y rango en dos proyectos distintos; exige IDs diferentes y evidencia correctamente delimitada.
- Recuento actualizado: 42 pruebas de text-quality + 8 de style-metrics + 11 de taxonomía = **61 pruebas definidas**, todavía no ejecutadas como suite.
- Se mantiene pendiente typecheck/build/tests del paquete completo.


## Dirección de comillas ASCII después de dos puntos — 2026-11-29

- Se corrigió la posición sugerida cuando una comilla ASCII abre una cita inmediatamente después de dos puntos: la inserción se coloca antes de la comilla, no después del cierre de la cita.
- Se añadió regresión que comprueba evidencia `:`, offset UTF-16 10 y sufijo de cita intacto.
- Recuento: 42 pruebas de text-quality + 8 de style-metrics + 11 de taxonomía = **61 pruebas definidas**, sin ejecución integral.


## Abreviaturas compuestas en inicio de oración — 2026-11-29

- La regla `lowercase-sentence-start` ahora omite abreviaturas frecuentes compuestas: `EE. UU.`, `U.S.`, `U.K.`, `e.g.`, `i.e.`, `a.m.` y `p.m.`, además de las abreviaturas simples ya contempladas.
- Se añadieron dos pruebas: abstención tras abreviaturas en español/inglés y detección positiva tras un punto que sí cierra oración.
- Recuento: 42 pruebas de text-quality + 8 style-metrics + 11 taxonomía = **61 pruebas definidas**. No se ha ejecutado la suite completa.


## Abstención ante puntos suspensivos — 2026-11-29

- `lowercase-sentence-start` ya no trata `…` ni secuencias `...` como cierre seguro de oración. Los puntos suspensivos pueden indicar continuidad, vacilación o interrupción.
- Se mantiene el reconocimiento después de punto, interrogación y exclamación simples.
- Se añadió una prueba con ejemplos Unicode y ASCII.
- Recuento: 43 pruebas de text-quality + 8 style-metrics + 11 taxonomía = **62 pruebas definidas**. Suite completa pendiente.


## Acotaciones de diálogo tras citas — 2026-11-29

- El detector de inicio de oración se abstiene cuando una cita cerrada con puntuación terminal va seguida inmediatamente por verbos de habla reconocidos en español, portugués o inglés.
- En inglés admite también pronombres frecuentes antes del verbo (`she said`, `he asked`).
- La excepción exige cierre de cita y patrón de atribución; no ignora indiscriminadamente toda minúscula tras comillas.
- Dos regresiones cubren atribuciones en tres idiomas y un caso que sí debe marcarse como posible nueva oración.
- Recuento: 45 pruebas de text-quality + 8 style-metrics + 11 taxonomía = **64 pruebas definidas**. Suite completa pendiente.


## Iniciales personales y falsos inicios de oración — 2026-11-29

- El detector amplía a 32 unidades UTF-16 el contexto previo para reconocer secuencias de iniciales personales.
- Se abstiene ante patrones como `J. tolkien`, `J. R. tolkien` y `A. B. C. tolkien`, donde no puede decidir si la minúscula inicia una oración o forma parte de un nombre.
- Se conserva un control positivo para un inicio en minúscula tras un punto ordinario.
- Recuento: 47 pruebas de text-quality + 8 style-metrics + 11 taxonomía = **66 pruebas definidas**. Suite completa pendiente.


## Tratamientos personales y abreviaturas profesionales — 2026-11-29

- Se amplió la abstención de `lowercase-sentence-start` para tratamientos y títulos frecuentes en español, portugués e inglés: Sr., Sra., D., Dña., Prof., Ing., Lic., Eng., Arq., Mr., Mrs., Ms., Miss., Dr., Rev., Gen., Sen. y Rep.
- Se añadieron regresiones agrupadas por idioma.
- Se comprobó aisladamente el matcher de abreviaturas: reconoce los ejemplos esperados y no interpreta `No.` como uno de los títulos añadidos.
- Recuento: 48 pruebas de text-quality + 8 style-metrics + 11 taxonomía = **67 pruebas definidas**. Suite completa pendiente.


## Protección de URL y rutas locales en puntuación — 2026-11-29

- La regla `missing-space-after-punctuation` ahora se abstiene ante los dos puntos de esquemas URI seguidos de `//` (por ejemplo, `https://` y `ftp://`) y ante la unidad de una ruta Windows (`C:\\`).
- Se añadió una prueba combinada para URL y ruta Windows.
- Verificación aislada de los patrones sobre dos esquemas URI y una ruta Windows: los tres casos se clasifican como sintaxis técnica y no como puntuación de prosa.
- Recuento: 49 pruebas text-quality + 8 style-metrics + 11 taxonomía = **68 pruebas definidas**. Suite completa pendiente.


## Orientación de comillas y cierres anidados — 2026-11-29

- El detector de espacios distingue comillas tipográficas de apertura y cierre.
- Para comillas ASCII dobles/simples aplica una heurística de balance contextual; ahora recorre toda la secuencia para colocar la inserción después de comillas y paréntesis/corchetes de cierre anidados.
- Se añadieron dos pruebas: comilla de apertura tipográfica/ASCII y cierre ASCII anidado.
- Verificación aislada: 4 comprobaciones de límites de comillas superadas. No equivale a ejecutar la suite.
- Recuento: 51 pruebas text-quality + 8 style-metrics + 11 taxonomía = **70 pruebas definidas**. Suite completa pendiente.


## Signos consecutivos y puntos suspensivos — 2026-11-29

- `lowercase-sentence-start` reconoce ahora secuencias consecutivas de interrogación/exclamación (`?!`, `!!!`, `???`) como cierre de enunciado.
- Conserva la abstención ante elipsis ASCII (`...`) y Unicode (`…`), que no deben convertirse automáticamente en cierre de oración.
- Prueba de regresión añadida con dos cierres expresivos y un control de elipsis.
- Verificación aislada del patrón: detecta ambos cierres expresivos y el cierre de punto simple; no detecta las dos formas de elipsis.
- Recuento: 52 pruebas text-quality + 8 style-metrics + 11 taxonomía = **71 pruebas definidas**. Suite completa pendiente.


## Rayas de diálogo e incisos — 2026-11-29

- El detector de mayúscula inicial reconoce ahora una raya larga tras un cierre terminal cuando la siguiente palabra podría iniciar una nueva oración.
- Se abstiene ante verbos de habla reconocidos tras la raya (por ejemplo, `—preguntó`, `—respondió`, `—disse`), usando límites de palabra Unicode para no fallar con verbos acentuados.
- Se conservan sin alerta las rayas de continuación e incisos sin cierre terminal previo.
- Regresión multicaso: acotaciones española y portuguesa, nueva oración tras raya, continuación e inciso.
- Verificación aislada del patrón: los cinco casos esperados se comportan correctamente, incluyendo `preguntó` y `respondió`.
- Recuento: 53 pruebas text-quality + 8 style-metrics + 11 taxonomía = **72 pruebas definidas**. Suite completa pendiente.


## Interrupciones de diálogo y guion corto — 2026-11-29

- Se añadió una prueba negativa para una acotación unida a una intervención interrumpida (`—No puedo—dijo Ana.`).
- Se añadió una prueba negativa para continuación tras puntos suspensivos en diálogo (`—No lo sé... —quizá mañana.`).
- Se añadió una prueba negativa para guion corto dentro de palabra compuesta (`medio-abierto`).
- Estos casos no deben provocar alertas de inicio de oración. La heurística exige puntuación terminal real antes de una raya larga.
- Recuento: 54 pruebas text-quality + 8 style-metrics + 11 taxonomía = **73 pruebas definidas**. Suite completa pendiente.


## Cierres tipográficos anidados — 2026-11-29

- Nueva regresión para puntuación dentro de comillas curvas anidadas, comillas angulares exteriores y paréntesis de cierre.
- Verifica que la inserción se sitúe después de toda la secuencia `,”»))`, con offset absoluto correcto y sufijo intacto.
- Recuento: 55 pruebas text-quality + 8 style-metrics + 11 taxonomía = **74 pruebas definidas**. Suite completa pendiente.


## Puntuación interior y exterior — 2026-11-29

- Se evita sugerir espacio entre cierres de cita/inciso y un signo de puntuación exterior posterior (por ejemplo, coma citada seguida del punto que cierra la oración).
- Se conserva la detección independiente cuando el signo exterior es un punto y coma sin espacio posterior.
- Recuento: 57 pruebas text-quality + 8 style-metrics + 11 taxonomía = **76 pruebas definidas**. Suite completa pendiente.


## Atribuciones tras cierres anidados — 2026-11-29

- La detección conservadora de atribuciones admite ahora uno o más signos de cierre después de la puntuación terminal.
- Regresiones para español, portugués e inglés con delimitadores anidados.
- Recuento: 58 pruebas text-quality + 8 style-metrics + 11 taxonomía = **77 pruebas definidas**. Suite completa pendiente.


## Turnos alternos de diálogo — 2026-11-29

- Ampliación acotada de verbos de atribución en español, portugués e inglés: órdenes, advertencias, intervenciones y continuaciones.
- Prueba multilingüe de dos turnos alternos y control negativo para una oración narrativa nueva tras raya.
- Recuento: 59 pruebas text-quality + 8 style-metrics + 11 taxonomía = **78 pruebas definidas**. Suite completa pendiente.


## Interrupción y reanudación narrativa — 2026-11-29

- Se añadieron regresiones para intervenciones todavía abiertas con acotaciones entre rayas y para narración que retoma después de un cierre terminal.
- Se comprueba que una coma de continuación no se confunda con fin de oración y que una minúscula tras punto sí se señale.
- Recuento: 60 pruebas text-quality + 8 style-metrics + 11 taxonomía = **79 pruebas definidas**. Suite completa pendiente.


## Puntos suspensivos — 2026-11-29

- Se documentó en el código que `...` y `…` no son cierres automáticos para la regla de inicio en minúscula.
- Se añadió una regresión multilingüe para atribuciones tras diálogo suspendido y continuaciones expresivas; la regla se abstiene en ambos casos.
- Recuento: 61 pruebas text-quality + 8 style-metrics + 11 taxonomía = **80 pruebas definidas**. Suite completa pendiente.


## Fragmentos literarios y abstención — 2026-11-29

- Se añadieron nueve casos de abstención en español, portugués e inglés para fragmentos deliberados: aperturas suspendidas, subordinadas aisladas y frases preposicionales.
- Se documenta que el motor actual no realiza un diagnóstico general de completitud sintáctica ni infiere intención autoral.
- Recuento: 62 pruebas text-quality + 8 style-metrics + 11 taxonomía = **81 pruebas definidas**. Suite completa pendiente.


## Repetición enfática y contexto discursivo — 2026-11-29

- `repeated-word` ahora se abstiene ante partículas enfáticas conocidas repetidas con coma en español, portugués e inglés.
- La excepción es limitada a no/sí, não/sim y no/yes/yeah; una repetición sin coma sigue generando candidato.
- Recuento: 63 pruebas text-quality + 8 style-metrics + 11 taxonomía = **82 pruebas definidas**. Suite completa pendiente.


## Intensificadores enfáticos repetidos — 2026-11-29

- La excepción de `repeated-word` incluye intensificadores frecuentes repetidos con coma: muy, muito, tão, very y so.
- La lista se mantiene explícita, pequeña y fuera del bucle de análisis; no se generaliza a sustantivos ni a cualquier repetición.
- Se añadieron regresiones multilingües y control negativo con repetición de sustantivo.
- Recuento: 64 pruebas text-quality + 8 style-metrics + 11 taxonomía = **83 pruebas definidas**. Suite completa pendiente.


## Repetición literal de frases breves — 2026-11-29

- Nueva regla `repeated-phrase`: identifica secuencias literales idénticas de 2 a 5 tokens repetidas inmediatamente después de coma.
- El hallazgo es informativo, apunta a la segunda aparición y no ofrece eliminación automática.
- No detecta paráfrasis ni decide intención retórica; requiere contexto y revisión humana.
- Recuento: 66 pruebas text-quality + 8 style-metrics + 11 taxonomía = **85 pruebas definidas**. Suite completa pendiente.



## Límites de comparación de frases repetidas — 2026-11-29

- Se restringió `repeated-phrase` a palabras contiguas separadas por espacios horizontales y repeticiones unidas por coma; no cruza puntuación interna ni saltos de línea.
- Se añadieron controles negativos para comas, puntos y saltos de línea dentro/entre frases, además de una prueba positiva de cinco palabras con evidencia exacta.
- Recuento: 68 pruebas text-quality + 8 style-metrics + 11 taxonomía = **87 pruebas definidas**. Suite completa pendiente.



## Repetición retórica y diálogo — 2026-11-29

- Se añadieron pruebas en español, portugués e inglés para fórmulas narrativas, insistencia y repetición en diálogo.
- Los tres casos permanecen como candidatos informativos, sin sugerencias de eliminación ni inserción; el motor no decide intención retórica.
- Recuento: 69 pruebas text-quality + 8 style-metrics + 11 taxonomía = **88 pruebas definidas**. Suite completa pendiente.



## Repetición literal entre oraciones consecutivas — 2026-11-29

- `repeated-phrase` ahora detecta secuencias exactas de 2–5 palabras repetidas inmediatamente después de punto, interrogación o exclamación, además de la repetición separada por coma.
- La explicación reconoce alternativas: recapitulación, énfasis, anáfora o redundancia; no decide cuál es la intención.
- Se añadieron tres pruebas: detección con evidencia exacta, abstención ante paráfrasis/repetición distante y abstención ante elipsis/salto de línea.
- Recuento: 72 pruebas text-quality + 8 style-metrics + 11 taxonomía = **91 pruebas definidas**. Suite completa pendiente.


## Primer adaptador de contexto de Inteligencia Narrativa — 2026-11-29

- Nuevo módulo `src/narrative-context.ts`: consume menciones de entidades ya resueltas por Carpeta 2 y agrupa recurrencias con evidencia exacta.
- Solo cuenta menciones `supported`; excluye las ambiguas para evitar fusionar homónimos.
- Valida proyecto, documento, revisión, offsets UTF-16, extracto literal, duplicados, tipos de entidad y presupuesto de 10.000 menciones.
- No diagnostica redundancia ni propone eliminar menciones: la recurrencia de personajes/objetos/lugares puede ser necesaria narrativamente.
- Se añadieron 10 pruebas definidas para identidad, ambigüedad, evidencia incorrecta, umbral, determinismo e inmutabilidad.
- La carpeta 2 todavía no expone en su adaptador una operación de afirmaciones/ideas/eventos semánticos; por tanto, no se anuncia una nueva capacidad de `literaryQualityAdapter`.
- Recuento: 72 text-quality + 10 narrative-context + 8 style-metrics + 11 taxonomía = **101 pruebas definidas**. Suite integral pendiente.


## Contrato de referencias a afirmaciones narrativas — 2026-11-29

- Nuevo `src/narrative-propositions.ts`: consumidor tipado para referencias a hechos, acontecimientos, ideas, preguntas, promesas y objetivos identificados previamente por una fuente narrativa.
- Relaciones admitidas y separadas: initial, repetition, recap, development, contradiction, resolution y unknown.
- Conserva identidad estable, relación, referencia opcional a otra afirmación y evidencia UTF-16 exacta.
- Excluye referencias ambiguas; valida proyecto/documento/revisión, extracto, offsets, identificadores, tipos, relaciones, duplicados y límite de 10.000 referencias.
- La salida agrupa únicamente identidades con varias referencias respaldadas y conserva el recuento por tipo de relación. No infiere similitud, contradicción ni redundancia.
- 11 pruebas nuevas definidas.
- La carpeta 2 inspeccionada todavía no exporta un productor de afirmaciones narrativas; el contrato es un punto de integración preparado, no una conexión extremo a extremo. No se añade capability al adaptador.
- Recuento: 72 text-quality + 10 narrative-context + 11 narrative-propositions + 8 style-metrics + 11 taxonomía = **112 pruebas definidas**. Suite integral pendiente.


## Auditoría de enlaces narrativos — 2026-11-29

- Nuevo `src/narrative-relationship-audit.ts`: comprueba integridad referencial de enlaces entre afirmaciones previamente identificadas.
- Separa enlaces cuyos dos extremos están en la entrada de los destinos fuera del alcance de esa entrada. No declara que los destinos ausentes sean elementos inexistentes ni cabos sueltos.
- Conserva etiquetas repetition, recap, development, contradiction, resolution, etc.; excluye fuentes ambiguas.
- Valida evidencia exacta, proyecto/documento/revisión, tipos y relaciones permitidos, enlaces autorreferenciales, duplicados y límite de 10.000 referencias.
- Añadidas 10 pruebas definidas. Total de carpeta 3: **122 pruebas definidas**; ejecución pendiente.
- No existe todavía productor upstream público de afirmaciones/enlaces en Carpeta 2. No se anuncia capability ni integración extremo a extremo.


## Auditoría de cronología narrativa — 2026-11-29

- Nuevo `src/narrative-timeline.ts`: compara el orden de presentación (offsets) con el orden temporal interno que aporta la fuente.
- Agrupa comparaciones por `timelineId`; no mezcla cronologías independientes. Excluye eventos ambiguos, no trata empates como inversión y rechaza IDs/rangos duplicados.
- Una inversión se reporta como posible orden no lineal o dato de origen a revisar; nunca como contradicción o error automático.
- Evidencia exacta por proyecto/documento/revisión, orden entero, límite 10.000, resultados deterministas e inmutables.
- Añadidas 11 pruebas definidas. Total: **133 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 todavía no expone el productor tipado de orden cronológico; contrato consumidor preparado, sin capability nueva ni integración extremo a extremo.


## Auditoría de motivaciones de personajes — 2026-11-29

- Nuevo `src/character-motivation-audit.ts`: consume referencias tipadas a motivaciones/objetivos de personajes ya identificadas por una fuente narrativa.
- Agrupa por identidad estable de personaje y motivación; ordena por aparición en el manuscrito y señala para revisión fases de desafío, cambio, abandono, cumplimiento o fase desconocida.
- Conserva evidencias anterior y actual; excluye referencias ambiguas y valida IDs, etiquetas, revisión, offsets exactos, duplicados y límite de 10.000.
- No diagnostica incoherencia: un cambio o abandono puede ser evolución deliberada. No infiere motivaciones ni modifica el manuscrito.
- Añadidas 10 pruebas definidas. Total acumulado: **143 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 no expone todavía productor tipado de motivaciones/fases; no se activa capability ni se declara integración extremo a extremo.


## Auditoría de acciones y consecuencias — 2026-11-29

- Nuevo `src/character-action-audit.ts`: consume acciones ya atribuidas a personajes y relaciones explícitas con motivaciones y consecuencias.
- Señala para revisión acciones etiquetadas por la fuente como conflictivas o como abandono de una motivación; también relaciones de motivación/consecuencia sin clasificar.
- Conserva evidencia exacta; valida identidades, enumeraciones, snapshot, offsets, duplicados y límite de 10.000; excluye referencias ambiguas.
- Las etiquetas causales son datos de origen, no prueba de causalidad. Una acción conflictiva puede responder a sacrificio, coacción, engaño o evolución.
- Añadidas 11 pruebas definidas. Total acumulado: **154 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 todavía no exporta productor tipado de acciones, motivaciones y consecuencias enlazadas; no se activa capability ni se declara integración extremo a extremo.


## Auditoría de conocimiento de personajes — 2026-11-29

- Nuevo `src/character-knowledge-audit.ts`: consume eventos epistemológicos ya identificados por personaje, identidad de información y línea temporal.
- Revisa uso anterior a la primera adquisición registrada, dependencia explícita de rumores/sospechas/engaños, estatus epistemológico sin clasificar y correcciones de información.
- Distingue depender de una información de simplemente mencionarla o investigarla. Conserva evidencia exacta y compara orden temporal proporcionado por la fuente.
- Valida IDs, enumeraciones, orden, snapshot, offsets UTF-16, extractos exactos, duplicados y límite de 10.000; excluye eventos ambiguos; salida inmutable.
- Documentación: `docs/AUDITORIA_CONOCIMIENTO_PERSONAJES.md`; export público añadido.
- Añadidas 12 pruebas definidas. Total acumulado: **166 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 aún no exporta productor tipado de eventos epistemológicos; no se declara integración extremo a extremo ni se anuncia nueva capability.


## Auditoría de memoria de personajes — 2026-11-29

- Nuevo `src/character-memory-audit.ts`: consume eventos de memoria explícitos por personaje, recuerdo y línea temporal.
- Distingue formación, evocación, uso, olvido, corrección y disputa; clasifica el origen declarado como experiencia personal, comunicación de terceros, documento, inferencia o desconocido.
- Señala uso/evocación anterior a la primera formación registrada, uso posterior a un olvido sin formación posterior, dependencia de origen desconocido, correcciones y disputas explícitas.
- Valida IDs, enumeraciones, orden cronológico, snapshot, offsets UTF-16, extractos exactos, duplicados y límite de 10.000; excluye ambiguos y devuelve salida inmutable.
- Documentación: `docs/AUDITORIA_MEMORIA_PERSONAJES.md`; export público añadido.
- Añadidas 13 pruebas definidas. Total acumulado: **179 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 aún no exporta productor tipado de eventos de memoria; no se declara integración extremo a extremo ni nueva capability.


## Auditoría de relaciones entre personajes — 2026-11-29

- Nuevo `src/character-relationship-audit.ts`: consume eventos relacionales explícitos y conserva la perspectiva de cada personaje.
- Distingue familia, amistad, romance, alianza, rivalidad, enemistad, vínculo profesional, conocimiento y otros; registra establecimiento, fortalecimiento, debilitamiento, traición, reconciliación, ruptura y redefinición.
- Señala cambios de categoría y transiciones etiquetadas por la fuente, siempre como revisión editorial y con evidencia anterior/actual.
- Agrupa por relación, perspectiva, contraparte y línea temporal; no presupone reciprocidad ni mezcla continuidades distintas.
- Valida IDs, autorrelaciones, enumeraciones, cronología, snapshot, offsets UTF-16, extractos exactos, duplicados y límite de 10.000; excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_RELACIONES_PERSONAJES.md`; export público añadido.
- Añadidas 13 pruebas definidas. Total acumulado: **192 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 aún no exporta el productor tipado de relaciones con perspectiva/cronología; no se declara integración extremo a extremo ni nueva capability.


## Auditoría de evolución individual de personajes — 2026-11-29

- Nuevo `src/character-development-audit.ts`: consume eventos de desarrollo de aspectos personales ya identificados por la fuente.
- Categorías: rasgos de personalidad, valores, principios, comportamiento, miedos, conflictos internos, patrones emocionales y creencias.
- Señales: aspecto desafiado, cambiado, revertido, abandonado, adoptado, resuelto, categoría cambiada o evento sin clasificar.
- Agrupa por personaje, aspecto estable y línea temporal; usa cronología explícita de la fuente y conserva evidencia anterior/actual.
- Valida IDs, enumeraciones, cronología, snapshot, offsets UTF-16, extractos exactos, duplicados por personaje/aspecto/línea temporal y límite de 10.000; excluye ambiguos y congela salida.
- No infiere psicología, no diagnostica, no interpreta una contradicción como error y no modifica el manuscrito.
- Documentación: `docs/AUDITORIA_EVOLUCION_PERSONAJES.md`; export público añadido.
- Añadidas 13 pruebas definidas. Total acumulado: **205 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 aún debe exportar el productor tipado de aspectos y fases; no se declara integración extremo a extremo ni nueva capability.


## Auditoría de diálogos y conocimiento compartido — 2026-11-29

- Nuevo `src/character-dialogue-audit.ts`: consume intervenciones conversacionales ya segmentadas y atribuidas por la fuente.
- Valida hablante/destinatario, tipo de intervención, línea temporal, orden cronológico, estado previo de conocimiento, IDs de información y enlace explícito de respuestas a preguntas.
- Señala referencias/respuestas dirigidas a destinatarios marcados explícitamente como `not-yet-known`, enlaces a preguntas fuera del lote o de otra línea temporal, respuestas anteriores a la pregunta y participantes incompatibles.
- No infiere conocimiento, secretos, mentiras, intención ni pertinencia semántica de respuestas; no empareja turnos por proximidad.
- Valida snapshot, offsets UTF-16, extractos exactos, IDs, duplicados y límite de 10.000; excluye ambiguos y devuelve informe inmutable.
- Documentación: `docs/AUDITORIA_DIALOGOS_CONOCIMIENTO.md`; export público añadido.
- Añadidas 14 pruebas definidas. Total acumulado: **219 pruebas definidas**; ejecución integral pendiente.
- Carpeta 2 aún debe exportar turnos conversacionales, participantes, enlaces pregunta-respuesta y estado epistémico del destinatario; no se declara integración extremo a extremo ni nueva capability.


## Auditoría estructural de calidad de diálogos — 2026-11-29

- Nuevo `src/dialogue-quality-audit.ts`: evalúa turnos de diálogo previamente segmentados y atribuidos por la fuente.
- Señales heurísticas: repetición exacta normalizada, monólogo sobre umbral configurable, pregunta sin respuesta explícitamente enlazada en la misma escena y posible similitud léxica entre voces.
- La similitud de voz usa Jaccard de vocabulario de contenido y solo opera con muestras mínimas de 40 tokens y ocho términos distintos por personaje; umbral configurable.
- Valida IDs, escenas, orden, enums, snapshot, evidencia UTF-16 exacta, duplicados y límite 10.000; excluye ambiguos, ordena y congela el resultado.
- Cada señal documenta que repetición, longitud, pregunta no enlazada y similitud léxica no equivalen a defectos confirmados. No infiere naturalidad, intención ni semántica.
- Documentación: `docs/AUDITORIA_CALIDAD_DIALOGOS.md`; export público añadido.
- Añadidas 15 pruebas definidas. Total acumulado: **234 pruebas definidas**; ejecución integral pendiente. Texto limitado a 2.000.000 unidades UTF-16.
- Carpeta 2 aún no exporta turnos tipados completos; no integración end-to-end ni capability nueva.


## Auditoría del flujo conversacional — 2026-11-29

- Nuevo `src/conversation-flow-audit.ts`: consume anotaciones de turnos ya segmentados, sin inferir funciones, temas ni conocimiento desde el texto.
- Señales revisables: repetición de información que el destinatario ya conoce según la fuente; concentración de turnos etiquetados como exposición; cambio de tema etiquetado como no marcado; secuencias de turnos etiquetados como repetición.
- Umbrales de secuencia configurables (2–100; valor inicial 3); máximo 10.000 turnos y 2.000.000 unidades UTF-16.
- Valida snapshot/revisión, evidencia exacta, offsets UTF-16, IDs, participantes, enumeraciones y duplicados; excluye ambiguos y devuelve resultado determinista e inmutable.
- Documentación: `docs/AUDITORIA_FLUJO_CONVERSACIONAL.md`; export público añadido.
- Añadidas 14 pruebas definidas. Total acumulado: **248 pruebas definidas**; ejecución integral pendiente. Se exige destinatario explícito cuando se aporta estado de conocimiento.
- La calidad depende de anotaciones upstream. Carpeta 2 aún no exporta turnos con función, temas, conocimiento de destinatarios y transiciones; no integración end-to-end ni capability nueva.


## Auditoría de exposición narrativa — 2026-11-29

- Nuevo `src/narrative-exposition-audit.ts`: consume bloques previamente segmentados y clasificados como narración o diálogo.
- Calcula por escena palabras narrativas, palabras dialogadas, total y proporciones; detecta la misma información (informationId upstream) presente en ambos modos dentro de una escena.
- Señala predominio narrativo o dialogado solo por encima de umbrales configurables y un mínimo de palabras. No los clasifica como errores.
- Valida snapshot/revisión, evidencia literal, offsets UTF-16, IDs, modos, estados, duplicados y límites de 10.000 bloques/2.000.000 unidades UTF-16; excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_EXPOSICION_NARRATIVA.md`; export público añadido.
- Añadidas 13 pruebas definidas. Total acumulado: **261 pruebas definidas**; ejecución integral pendiente.
- La Carpeta 2 aún debe aportar bloques tipados e IDs estables de información; no hay integración end-to-end ni capability nueva del adaptador.


## Auditoría de lagunas de contexto — 2026-11-29

- Nuevo `src/narrative-context-gap-audit.ts`: valida dependencias de contexto anotadas explícitamente por una fuente narrativa.
- Distingue `available-before`, `introduced-later`, `missing`, `intentionally-withheld` y `unknown`; no convierte misterio deliberado o estado desconocido en error.
- Requiere evidencia literal del pasaje dependiente y, para estados cronológicos, evidencia de la información previa o posterior.
- Valida IDs, enums, snapshot/revisión, offsets UTF-16, orden temporal, duplicados y límites de 10.000 dependencias/2.000.000 unidades UTF-16; excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_LAGUNAS_CONTEXTO.md`; export público añadido.
- Añadidas 14 pruebas definidas. Total acumulado: **275 pruebas definidas**; ejecución pendiente.
- Carpeta 2 aún debe producir dependencias tipadas y evidencias enlazadas. No hay integración end-to-end ni capability nueva en el adaptador.


## Auditoría de preparación y resolución narrativa — 2026-11-29

- Nuevo `src/narrative-preparation-audit.ts`: consume beats narrativos tipados como setup/payoff y agrupados por threadId estable.
- Distingue payoff preparado, no preparado según anotación, sorpresa intencional y preparación desconocida; setups resueltos, en curso, intencionalmente abiertos, pendientes y desconocidos.
- Señales: payoff marcado sin preparación, payoff anterior a su setup enlazado, setup explícitamente pendiente sin payoff enlazado y resolución marcada como parcial.
- Valida snapshot/revisión, evidencia literal, IDs, enums, campos requeridos, enlaces, duplicados y límites de 10.000 beats/2.000.000 unidades UTF-16; excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_PREPARACION_RESOLUCION.md`; export público añadido.
- Añadidas 15 pruebas definidas. Total acumulado: **290 pruebas definidas**; ejecución pendiente.
- Carpeta 2 aún debe aportar beats, identidades de hilo y relaciones setup/payoff tipadas. No hay integración end-to-end ni capability nueva en el adaptador.


## Auditoría de subtramas y líneas narrativas — 2026-11-29

- Nuevo `src/narrative-subplot-audit.ts`: consume eventos tipados para subtramas, misterios, objetivos, conflictos y otras líneas narrativas, agrupados por IDs estables de hilo y cronología.
- Distingue introducción, avance, obstáculo, pausa, reanudación, resolución, apertura intencional, abandono explícito y estado desconocido.
- Solo señala pausa al final cuando la fuente declara cobertura completa del documento. La pausa no equivale a abandono.
- Señala reanudación después de resolución o abandono explícito para revisión, sin clasificarla automáticamente como error.
- Valida snapshot/revisión, evidencia literal, IDs, enums, orden cronológico de fuente, duplicados, consistencia del tipo de hilo y límites de 10.000 eventos/2.000.000 unidades UTF-16. Excluye ambiguos; salida congelada.
- Documentación: `docs/AUDITORIA_SUBTRAMAS_LINEAS_NARRATIVAS.md`; export público añadido.
- Añadidas 16 pruebas definidas. Total acumulado: **306 pruebas definidas**; ejecución pendiente.
- Carpeta 2 aún debe proporcionar eventos, identidades estables y cobertura fiable. No hay integración end-to-end ni capability nueva en el adaptador.


## Auditoría de causalidad narrativa — 2026-11-29

- Nuevo `src/narrative-causality-audit.ts`: consume eventos y vínculos causales explícitos de la fuente narrativa.
- Diferencia causes, contributes-to, enables, prevents, correlates-with y unknown; la correlación nunca se cuenta como causalidad.
- Distingue evento independiente, causa identificada, causa no identificada y evaluación desconocida.
- Señala causa declarada no identificada solo con cobertura completa; también vínculos que apuntan hacia adelante en la cronología y relaciones desconocidas/no verificadas.
- Valida snapshot/revisión, evidencia exacta, IDs, endpoints supported, timelineId, enumeraciones, autorreferencias, cronología y límites de 10.000 eventos/20.000 vínculos/2.000.000 unidades UTF-16. Excluye ambiguos; salida congelada.
- Documentación: `docs/AUDITORIA_CAUSALIDAD_NARRATIVA.md`; export público añadido.
- Añadidas 16 pruebas definidas. Total acumulado: **322 pruebas definidas**; ejecución pendiente.
- Carpeta 2 debe proporcionar eventos, cronología, relaciones causales y evidencia. Sin integración end-to-end ni capability nueva en el adaptador.


## Auditoría de ritmo narrativo y tensión — 2026-11-29

- Nuevo `src/narrative-rhythm-audit.ts`: consume escenas y beats ya segmentados/anotados; calcula tensión media, mínima, máxima y rango por escena, media global, densidad de beats por mil palabras y distribución de funciones/movimientos.
- Señales descriptivas: cambio brusco entre medias de escenas consecutivas, escena extensa con tensión anotada alta y pico sin liberación posterior anotada.
- Umbrales configurables; no impone curva dramática universal ni clasifica un patrón como defecto automáticamente.
- Valida snapshot/revisión, evidencia exacta, IDs, pertenencia beat-escena, enums, escalas, recuentos, órdenes únicos y límites de 5.000 escenas/20.000 beats/2.000.000 unidades UTF-16. Excluye escenas y beats ambiguos; resultados congelados.
- Documentación: `docs/AUDITORIA_RITMO_TENSION.md`; export público añadido.
- Añadidas 17 pruebas definidas. Total acumulado: **339 pruebas definidas**; ejecución automatizada pendiente.
- La fuente upstream debe aportar escenas, recuentos, funciones y anotaciones de tensión revisables. No hay integración end-to-end ni capability nueva en el adaptador.


## Auditoría de profundidad y evolución de conflictos — 2026-11-29

- Nuevo `src/narrative-conflict-audit.ts`: consume eventos de conflictos previamente identificados y evalúa su trayectoria, desarrollo, obstáculos, escaladas, reveses, puntos de giro, confrontaciones, transformación, pausas, reanudaciones, resoluciones y abandonos explícitos.
- Distingue conflictos centrales, secundarios y otros según la fuente. Resume participantes e intensidad anotada, sin convertir la escala 0..10 en estándar universal.
- Señales: desarrollo esperado no observado (solo expectativa explícita y cobertura completa), resolución sin desarrollo previo, abandono explícito, reanudación tras resolución y secuencia configurable de estancamientos anotados.
- Valida snapshot y evidencia exacta, IDs, enums, intensidad, participantes, roles, cronología y límites de 10.000 eventos/2.000.000 unidades UTF-16. Excluye eventos ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_PROFUNDIDAD_CONFLICTOS.md`; export público añadido.
- Añadidas 17 pruebas definidas. Total acumulado: **356 pruebas definidas**; ejecución automatizada pendiente.
- Integración con extracción de conflictos upstream pendiente; el adaptador no anuncia una nueva operación.


## Auditoría de agencia narrativa y participación de personajes — 2026-11-29

- Nuevo `src/character-narrative-agency-audit.ts`: complementa los módulos de motivación, acciones, consecuencias y desarrollo de personajes; evalúa participación funcional mediante eventos y enlaces tipados ya anotados, sin volver a extraerlos.
- Resume decisiones, acciones, iniciativas, reacciones, sacrificios, puntos de giro, consecuencias, transformaciones, resultados de objetivos e impactos narrativos anotados.
- Señales de revisión: agencia esperada no observada (solo cobertura completa y expectativa explícita), acciones sin impacto explícito repetidas, consecuencia sin acción previa anotada y protagonista/antagonista sin decisiones o iniciativas anotadas tras suficientes eventos.
- Valida evidencia exacta, snapshot/revisión, IDs, enums, cronología única por personaje/línea temporal, rol consistente, entidades relacionadas y límites de 10.000 eventos/2.000.000 unidades UTF-16. Excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_AGENCIA_NARRATIVA_PERSONAJES.md`; export público añadido.
- Añadidas 16 pruebas definidas. Total acumulado: **372 pruebas definidas**; ejecución automatizada pendiente.
- Integración con eventos upstream pendiente; no se añadió capability al adaptador.


## Auditoría cruzada de objetivos, decisiones y consecuencias — 2026-11-29

- Nuevo `src/character-goal-decision-audit.ts`: cruza objetivos, decisiones y consecuencias previamente anotados. Complementa, sin duplicar, los auditores de motivaciones, acciones y causalidad.
- Comprueba alineación/contradicción/abandono explícitamente anotados; consecuencias esperadas; resultados de objetivos; referencias cruzadas bidireccionales; identidad del personaje y línea temporal; orden cronológico.
- Señales condicionadas por cobertura completa y expectativas explícitas. No interpreta una contradicción como error automático: puede ser conflicto interno, estrategia o evolución.
- Validación: evidencia exacta, snapshot/revisión, IDs, enums, arrays, rangos únicos y límites combinados de 10.000 elementos/2.000.000 unidades UTF-16. Excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_OBJETIVOS_DECISIONES_CONSECUENCIAS.md`; export público añadido.
- Añadidas 16 pruebas definidas. Total acumulado: **388 pruebas definidas**; ejecución automatizada pendiente.
- Integración con fuentes upstream pendiente; contrato y capabilities del adaptador sin cambios.


## Auditoría de interacción entre personajes y conflictos — 2026-11-29

- Nuevo `src/character-conflict-interaction-audit.ts`: cruza eventos de conflicto y participantes ya anotados con las intervenciones atribuidas a cada personaje.
- Resume por conflicto/personaje iniciación, escalada, obstáculos, confrontación, negociación, cooperación, traición, apoyo, retirada, mediación, resolución e impacto recibido; conserva IDs de otros personajes y relaciones.
- Señales de revisión: participante sin interacción anotada, evento sin intervención registrada, actor no listado, evento de referencia inexistente, intervención posterior a resolución, cambio relacional sin ID y efecto explícitamente no identificado.
- Valida snapshot/revisión, evidencia exacta, IDs, participantes únicos, enums, cronología, referencias y límites combinados de 10.000 elementos/2.000.000 unidades UTF-16. Excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_INTERACCION_PERSONAJES_CONFLICTOS.md`; export público añadido.
- Añadidas 14 pruebas definidas. Total acumulado: **402 pruebas definidas**; ejecución automatizada pendiente.
- Integración con anotaciones upstream pendiente; no se modificó el contrato ni las capabilities del adaptador.


## Auditoría de propagación de consecuencias entre personajes — 2026-11-29

- Nuevo `src/character-consequence-propagation-audit.ts`: modela cadenas explícitas de impactos de un personaje sobre otro y su posible propagación a terceros.
- Resume impactos entrantes/salientes, efectos, personajes de origen/destino, cadenas, ramificaciones y profundidad.
- Valida continuidad del personaje intermediario, línea temporal, orden cronológico, referencias progenitoras y ciclos. El análisis de ciclos se separa de la validación cronológica.
- Valida evidencia exacta, snapshot/revisión, IDs, enums, rangos únicos y límites de 10.000 impactos/2.000.000 unidades UTF-16. Excluye ambiguos y congela resultados.
- Documentación: `docs/AUDITORIA_PROPAGACION_CONSECUENCIAS_PERSONAJES.md`; export público añadido.
- Añadidas 14 pruebas definidas. Total acumulado: **416 pruebas definidas**; ejecución automatizada pendiente.
- Integración con anotaciones upstream pendiente; sin cambios al contrato ni a las capabilities del adaptador.


## Auditoría de repercusiones entre líneas narrativas — 2026-11-29

- Nuevo `src/narrative-thread-impact-audit.ts`: cruza eventos ya identificados de líneas narrativas distintas mediante vínculos explícitos de repercusión.
- Resume impactos entrantes/salientes, conexiones entre tramas, tipos de efecto y personajes afectados.
- Valida eventos de origen/destino, pertenencia a líneas, cronología, línea temporal, IDs, evidencia exacta y listas de personajes; excluye ambiguos.
- Límites: 10.000 eventos/enlaces combinados y 2.000.000 unidades UTF-16. Salidas inmutables; no modifica manuscrito ni infiere causalidad.
- Documentación: `docs/AUDITORIA_REPERCUSIONES_ENTRE_TRAMAS.md`; export público añadido.
- Añadidas 15 pruebas definidas, incluida regresión para referencias a eventos ambiguos. Total acumulado: **431 pruebas definidas**; ejecución automatizada pendiente.
- Integración con fuente común de anotaciones pendiente; sin cambios al contrato ni a las capabilities del adaptador.


## Auditoría de coherencia narrativa global — 2026-11-29

- Nuevo `src/narrative-global-coherence-audit.ts`: consolida observaciones de auditorías especializadas y sus vínculos explícitos, agrupándolos en clústeres transversales.
- Dominios: personajes, relaciones, objetivos, decisiones, acciones, conflictos, subtramas, cronología, causalidad, preparación y consecuencias.
- Relaciones: contradice, apoya, depende de, duplica, amplifica o desconocida. Solo se marca contradicción cuando existe vínculo supported explícito.
- Señales para dependencias temporalmente imposibles, timelines incompatibles, referencias ausentes, relaciones no clasificadas y observaciones sin contexto transversal.
- Valida snapshot/revisión, evidencia exacta, IDs, enums, sujetos y referencias; excluye ambiguos. Límites: 10.000 observaciones, 20.000 enlaces y 2.000.000 unidades UTF-16. Resultados inmutables.
- Documentación: `docs/AUDITORIA_COHERENCIA_NARRATIVA_GLOBAL.md`; export público añadido.
- Añadidas 16 pruebas definidas, incluida validación de IDs duplicados incluso en elementos ambiguos. Total acumulado: **447 pruebas definidas**; ejecución automatizada pendiente.
- Adaptación a la fuente común de resultados pendiente; no se modificó contrato ni capabilities del adaptador.


### Integración con el contrato común de hallazgos — 2026-11-29
- Añadido `adaptEditorialFindingsForGlobalCoherence(snapshot, sources)` al módulo global.
- Consume `EngineFinding<EditorialFindingValue>`, conserva ID de auditoría y finding, todos los fragmentos de evidencia, dominio derivado de categorías tipadas y estado de validación.
- `supported` y `ambiguous` se conservan; candidatos, insuficientemente sustentados, rechazados y descartados por revisión humana se excluyen con motivo explícito.
- La observación admite múltiples evidencias y valida cada una contra el snapshot exacto.
- Añadidas 8 pruebas de integración. Total acumulado: **455 pruebas definidas** (447 anteriores + 8 nuevas); ejecución automatizada pendiente.
- Los módulos especializados todavía deben adoptar la emisión común de `EngineFinding`; este adaptador habilita el primer puente sin alterar el contrato general ni las capabilities del adaptador.


### Ajuste de contexto transversal
La señal `observation-has-no-cross-audit-context` ahora exige que la observación tenga un enlace válido con otra auditoría de origen distinta; un vínculo dentro de la misma auditoría ya no se considera integración transversal. Se añadió prueba de regresión. Recuento del módulo: 25 pruebas definidas; total acumulado **456** (431 previas + 25); ejecución pendiente.


### Primer adaptador de auditoría especializada al contrato editorial — 2026-11-29
- Añadido `src/character-consequence-finding-adapter.ts` y export público.
- Convierte las señales de `auditCharacterConsequencePropagation` en `EngineFinding<EditorialFindingValue>` mediante `createEditorialFinding`.
- Las nueve clases/señales admitidas conservan evidencia y procedencia; categorías mapeadas a continuidad, causalidad u otras señales narrativas.
- Política de seguridad editorial: todos los hallazgos quedan en `candidate/unreviewed`; no se promueven automáticamente ni entran a coherencia global como hechos.
- Se añadieron 9 pruebas. Total acumulado: **465 pruebas definidas** (456 anteriores + 9 nuevas); ejecución automatizada pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_PROPAGACION_PERSONAJES.md`.
- Este es un puente de salida hacia el contrato común, no una afirmación de que el módulo fuente ya esté conectado al extractor upstream.


### Segundo adaptador de auditoría especializada — repercusiones entre tramas
- Añadido `src/narrative-thread-impact-finding-adapter.ts` y export público.
- Convierte las ocho clases de señales de `auditNarrativeThreadImpacts` al contrato `EngineFinding<EditorialFindingValue>`.
- Conserva IDs de líneas, eventos, vínculos, personajes y todas las evidencias; valida cada fragmento con `createEditorialFinding`.
- Mantiene todas las señales en `candidate/unreviewed`. La falta de enlace transversal o de personaje afectado no se interpreta como prueba de abandono, ausencia de repercusiones ni defecto confirmado.
- Añadidas 9 pruebas. Total acumulado: **474 pruebas definidas** (465 anteriores + 9 nuevas); ejecución automatizada pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_REPERCUSIONES_ENTRE_TRAMAS.md`.
- La integración con los productores upstream de anotaciones sigue pendiente.


### Tercer adaptador de auditoría especializada — causalidad narrativa
- Añadido `src/narrative-causality-finding-adapter.ts` y export público.
- Convierte las tres clases de señales de `auditNarrativeCausality` al contrato editorial común.
- Conserva IDs de eventos, vínculo, relación y todas las evidencias de eventos y vínculos; valida cada fragmento contra el snapshot.
- Mantiene `candidate/unreviewed`; correlación no se convierte en causalidad ni se promueven señales automáticamente a observaciones globales.
- Añadidas 9 pruebas. Total acumulado: **483 pruebas definidas** (474 anteriores + 9 nuevas); ejecución automatizada pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_CAUSALIDAD_NARRATIVA.md`.
- Integración upstream de anotaciones y pruebas integrales siguen pendientes.


### Cuarto adaptador especializado — conflictos narrativos
- Añadido `src/narrative-conflict-finding-adapter.ts` y exportado desde el índice público.
- Convierte las cinco señales de `auditNarrativeConflicts`: desarrollo esperado no observado, resolución sin desarrollo previo, abandono explícito, reanudación tras resolución y estancamiento.
- Conserva identidad del conflicto, cronología, papel narrativo, IDs de eventos, métrica y todas las evidencias.
- Todas las salidas son `candidate/unreviewed`; abandono, pausa o estancamiento no se etiquetan como defectos confirmados.
- Añadidas 11 pruebas. Total acumulado: **494 pruebas definidas** (483 anteriores + 11); ejecución automatizada integral pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_CONFLICTOS_NARRATIVOS.md`.


### Quinto adaptador especializado — preparación y resolución narrativa
- Añadido `src/narrative-preparation-finding-adapter.ts` y exportado desde el índice público.
- Convierte cuatro señales: payoff sin preparación anotada, payoff anterior al setup vinculado, setup pendiente de payoff y resolución parcial.
- Conserva IDs de hilo y beats, y todas las evidencias verificadas contra el snapshot.
- Sorpresa intencional, preparación desconocida y estados ongoing/intentionally-open no se transforman en advertencias.
- Todas las salidas son `candidate/unreviewed`; no se promueven a coherencia global.
- Añadidas 11 pruebas. Total acumulado: **505 pruebas definidas** (494 anteriores + 11); ejecución integral pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_PREPARACION_RESOLUCION.md`.


### Sexto adaptador especializado — subtramas y cabos narrativos
- Añadido `src/narrative-subplot-finding-adapter.ts` y exportado desde el índice público.
- Convierte cuatro señales de `auditNarrativeSubplots`: pausa al final del documento completo, abandono explícito, reanudación tras resolución y reapertura tras abandono.
- Conserva identidad y clase del hilo, cronología, IDs de eventos y todas las evidencias verificadas contra el snapshot.
- Pausa y abandono se presentan como informativos; no equivalen a olvido. Los estados intentionally-open/unknown no generan defectos.
- Todas las salidas permanecen `candidate/unreviewed`, excluidas de observaciones globales hasta revisión humana.
- Añadidas 11 pruebas. Total acumulado: **516 pruebas definidas** (505 anteriores + 11); ejecución integral pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_SUBTRAMAS_CABOS_NARRATIVOS.md`.


## Adaptador de hallazgos de relaciones entre personajes — 2026-11-29

- Añadido `src/character-relationship-finding-adapter.ts` y exportado desde el índice público.
- Convierte las seis señales de `auditCharacterRelationshipProgression` al contrato `EngineFinding<EditorialFindingValue>`.
- Conserva evidencias anterior y actual, IDs de relación, personajes y acontecimientos; valida cada evidencia contra el snapshot exacto mediante `createEditorialFinding`.
- Todas las salidas permanecen `candidate/unreviewed`; no se infiere reciprocidad ni se etiqueta una transición intencional como defecto.
- Añadidas 10 pruebas definidas. Total acumulado: **526 pruebas definidas** (516 anteriores + 10); ejecución integral todavía pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_RELACIONES_PERSONAJES.md`.
- La conexión con el productor upstream de relaciones sigue pendiente; cambios confinados a Carpeta 3.


## Adaptador de hallazgos de desarrollo de personajes — 2026-11-29

- Añadido `src/character-development-finding-adapter.ts` y exportado desde el índice público.
- Convierte las ocho señales de `auditCharacterDevelopment` al contrato `EngineFinding<EditorialFindingValue>`.
- Conserva evidencias anterior y actual, personaje, aspecto, línea temporal y eventos; valida las evidencias contra el snapshot exacto mediante `createEditorialFinding`.
- Todas las salidas permanecen `candidate/unreviewed`; cambios, reversiones, abandonos y adopciones no se etiquetan automáticamente como defectos.
- Añadidas 10 pruebas definidas. Total acumulado: **536 pruebas definidas** (526 anteriores + 10); ejecución integral todavía pendiente.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_DESARROLLO_PERSONAJES.md`.
- La conexión con el productor upstream de desarrollo de personajes y pruebas integrales compartidas sigue pendiente.


## Validación automatizada específica de Carpeta 3 — 2026-11-30

- Añadido workflow `.github/workflows/area-3-quality.yml`, activado por cambios en `3/**`, pull requests y ejecución manual.
- El workflow ejecuta instalación de dependencias, `npm run typecheck` y `npm test` desde la propia Carpeta 3.
- Se elimina la dependencia de un lockfile no versionado en la configuración de caché.
- La ejecución inicial del workflow está en curso; todavía no se registra como aprobada.


### Resultado inicial de CI y correcciones de tipado — 2026-11-30

- La primera ejecución completa de typecheck de Carpeta 3 encontró errores estrictos preexistentes en varios auditores y adaptadores (acceso a índices posiblemente indefinidos, estrechamiento de uniones y tipos de colecciones).
- En el nuevo módulo de desarrollo de personajes se corrigió el estrechamiento del discriminante `reason` antes de consultar el mapa de señales.
- En `character-development-audit.ts` se añadió una guarda explícita para elementos anterior/actual que TypeScript considera potencialmente indefinidos con `noUncheckedIndexedAccess`.
- La suite de pruebas no llegó a ejecutarse porque el workflow se detuvo en typecheck. La ejecución posterior a estas correcciones está en curso; no se declara build ni tests aprobados.


## Validación integral de Carpeta 3 aprobada — 2026-11-30

**Estado: APROBADO (CI SUCCESS).**

- Workflow: `.github/workflows/area-3-quality.yml`.
- Ejecución: [#46344114633](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46344114633).
- Commit validado: `93b049f26c60981330e91ce1e473483a0c8cda26`.
- `npm run typecheck`: aprobado con `strict`, `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes` activos.
- `npm test`: **536 aprobadas, 0 fallidas**.
- `npm test` incluye build de TypeScript antes de ejecutar Node Test Runner; ambos pasos finalizaron correctamente.
- Se corrigieron accesos indexados inseguros, estrechamientos de discriminantes y pérdida de tipos tras validaciones de arrays; también se repararon fixtures de evidencia/offsets y sintaxis de pruebas.
- Se corrigió la detección de ciclos del grafo de consecuencias: el grafo estructural ahora conserva aristas válidas por identidad/línea temporal incluso cuando el orden cronológico no es válido, para poder informar ambas señales sin confundirlas.
- Las 536 pruebas están ejecutadas y aprobadas en CI; no son solo pruebas definidas.

**Pendiente funcional:** conectar los productores de anotaciones upstream y completar pruebas de extremo a extremo con fixtures compartidos de las carpetas 1 y 2. Los cambios de este ciclo se limitaron a Carpeta 3 y su workflow.


## Primer adaptador real entre Carpeta 2 y Carpeta 3 — menciones de entidades

- [x] Añadido `src/narrative-entity-mentions-adapter.ts` para consumir la salida serializada de `discoverEntityMentions` de Carpeta 2.
- [x] Validar proyecto, documento, revisión, procedencia/versionado, candidatos, estado y evidencia literal UTF-16.
- [x] Completar `projectId` en la evidencia local de Carpeta 3 desde la instantánea validada, sin alterar el contrato compartido ni los offsets.
- [x] Enviar menciones `supported` al analizador de recurrencia existente y excluir/contabilizar las ambiguas.
- [x] Propagar estado parcial, advertencias y omisiones del productor.
- [x] Añadir 16 pruebas automatizadas y documentación técnica `docs/ADAPTADOR_MENCIONES_ENTIDADES_CARPETA_2.md`.
- [x] CI confirmado en Actions #46345709802: typecheck, build y suite completa aprobados.
- [ ] Añadir fixtures de integración generados por el paquete real de Carpeta 2 cuando su suite y contrato de productor estén validados.
- [ ] Extender adaptadores cuando Carpeta 2 publique productores tipados para coreferencia, eventos, relaciones, diálogo y estados.

**Recuento histórico de esta tanda:** 552 pruebas definidas. La suite integral posterior, que incluye los tres adaptadores y las mejoras del registro de capacidades, quedó aprobada en Actions #46345709802: 588/588, 0 fallidas. El adaptador integra solo menciones nominales explícitas; no representa el grafo narrativo completo.


## Segundo adaptador de integración con Carpeta 2 — antecedentes pronominales

- [x] Añadido `src/narrative-pronoun-antecedent-adapter.ts` para consumir `discoverPronounAntecedentCandidates`.
- [x] Validar proyecto, documento, revisión, evidencia literal, orden temporal, distancia UTF-16, candidatos de personaje y procedencia/versionado.
- [x] Conservar por separado candidato único, ambigüedad y ausencia de antecedentes; ninguna salida confirma correferencia.
- [x] Preservar el estado parcial, advertencias y omisiones del productor.
- [x] Exportar el adaptador desde `src/index.ts`.
- [x] Añadir 15 pruebas definidas y `docs/ADAPTADOR_ANTECEDENTES_PRONOMINALES_CARPETA_2.md`.
- [x] Ejecutar typecheck, build y suite completa mediante CI: Actions #46345709802, 588/588.
- [ ] Incorporar fixture serializado generado por Carpeta 2 y prueba de contrato cruzada con snapshot compartido.
- [ ] Conectar la salida a auditores editoriales de claridad referencial y continuidad cuando el contrato de consumo esté definido.

**Recuento histórico de esta tanda:** 567 pruebas definidas. La suite conjunta posterior aprobó 588/588 pruebas, 0 fallidas, en Actions #46345709802. Este adaptador cubre candidatos pronominales explícitos, no resolución semántica de correferencia.


## Tercer adaptador de integración con Carpeta 2 — referencias descriptivas revisadas

- [x] Auditar `discoverReviewedDescriptiveReferences` y el contrato de sus etiquetas aprobadas.
- [x] Añadir `src/narrative-descriptive-reference-adapter.ts` para conservar candidatos de personaje y referencias actuales sin confirmar identidad.
- [x] Validar evidencia actual e histórica contra snapshots exactos del mismo proyecto.
- [x] Comprobar etiqueta aprobada, forma base/variante, revisión aprobatoria, IDs candidatos y estado ambiguo.
- [x] Preservar estado parcial, advertencias, omisiones y versión del productor.
- [x] Exportar desde `src/index.ts`, documentar y añadir 16 pruebas definidas.
- [x] Ejecutar typecheck, build y suite completa mediante CI: Actions #46345709802, 588/588.
- [ ] Añadir fixture serializado producido directamente por Carpeta 2, incluyendo perfiles aprobados y snapshots históricos.
- [ ] Conectar la salida a los consumidores editoriales de continuidad referencial con contrato explícito.

**Recuento verificado:** 588 pruebas ejecutadas y aprobadas en CI #46345709802 (588/588, 0 fallidas). El recuento histórico de 583 pruebas definidas fue actualizado al incorporar las cinco pruebas del registro público de capacidades. La asociación descriptiva en el documento actual permanece candidata incluso cuando el perfil histórico fue aprobado.


## Validación e integración de entradas aprobadas — 2026-11-30

**Última validación aprobada:** [GitHub Actions #46345709802](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46345709802)  
**Commit validado:** `f2a3fa80c89949b3781c9fc842492fdd3b70457a`

- `npm run typecheck`: aprobado.
- `npm test`: **588 pruebas aprobadas, 0 fallidas**; el script ejecuta primero el build de TypeScript.
- Se conserva TypeScript estricto; no se desactivaron `strict`, `noUncheckedIndexedAccess` ni `exactOptionalPropertyTypes`.
- El registro público de Carpeta 3 anuncia 27 operaciones y valida identificadores conocidos. Es un catálogo/validador, no un dispatcher: no ejecuta análisis automáticamente.
- Integración con Carpeta 2: adaptadores versionados para menciones nominales, antecedentes pronominales y referencias descriptivas con perfiles revisados. Los tres conservan procedencia, estado parcial y evidencia validada.
- Se evitó duplicar el adaptador de modelos canónicos: Carpeta 2 es propietaria de `adaptCanonicalTextDocument` y `adaptCanonicalBook`; Carpeta 3 consume sus `DocumentSnapshot` y documentos en orden editorial.
- Mapa de integración actualizado: `docs/MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md`.

### Pendientes funcionales

1. Añadir fixtures serializados producidos directamente por Carpeta 2 para los tres puentes y ejecutar contrato cruzado con snapshots reales.
2. Definir consumidores editoriales para candidatos pronominales y referencias descriptivas sin confirmar correferencia ni identidad.
3. Acordar contratos upstream para eventos, acciones, motivaciones, conocimiento, memoria, relaciones, causalidad y cronología antes de conectar los auditores que los requieren.
4. Completar pruebas E2E Carpeta 1 → Carpeta 2 → Carpeta 3 sobre libro multi-documento, manteniendo offsets locales por documento.
5. Diseñar el despacho tipado por operación con el anfitrión; el catálogo actual solo valida y no ejecuta.

**Estado:** paquete local validado por CI; integración cruzada real y despacho de operaciones aún no terminados.


## Integración E2E 1 → 2 → 3 — bloqueada por sintaxis en Carpeta 1 — 2026-11-30

- [x] Añadida prueba real `tests/integration/areas-1-2-3.entity-mentions.integration.test.mjs` para el recorrido de lectura/segmentación, modelo canónico, menciones y recurrencia.
- [x] Añadido workflow `.github/workflows/areas-1-2-3-integration.yml`, que construye y ejecuta suites de las tres áreas antes del E2E.
- [ ] Completar ejecución E2E: el primer intento #46346059172 falló antes de los tests al compilar Carpeta 1.
- **Causa:** `1/src/canonical-book-model.ts` tiene backticks escapados literalmente en línea 113 y un template literal sin cerrar (TS1127/TS1160, línea 434).
- **Propiedad:** el archivo pertenece a Carpeta 1; no se modifica desde Carpeta 3. Se mantiene el bloqueo documentado hasta que Carpeta 1 lo corrija.
- La suite propia de Carpeta 3 sigue aprobada por su workflow dedicado; eso no acredita E2E entre áreas.


## Actualización de integración cruzada y hallazgos pronominales — 2026-11-30

- Nuevo adaptador `narrative-pronoun-finding-adapter.ts`: convierte estados pronominales `ambiguous` y `unresolved` en hallazgos `candidate/unreviewed`; un antecedente único no se presenta como defecto. Diez pruebas y documentación incorporadas.
- Prueba E2E 2→3 añadida: `tests/integration/areas-2-3.entity-mentions.integration.test.mjs`, con recurrencia y homónimos ambiguos.
- Workflow 2→3 añadido: `.github/workflows/area-2-3-integration.yml`.
- Workflow 1→2→3 y su prueba real permanecen activos.
- **CI local de Carpeta 3:** #46346477808, commit `013fe16ad2fa4c6490f1c168321d0e701a0ef62a`, typecheck/build aprobados, **598/598 pruebas**.
- **Bloqueo E2E actual:** las ejecuciones #46346541605 (1→2→3) y #46346541622 (2→3) se detienen en el typecheck de Carpeta 2. Carpeta 1 ya superó el error de sintaxis inicial; no se modificó código fuera de Carpeta 3.
- Errores de Carpeta 2 observados: TS1508 en `built-in-handlers.ts`; TS2345 por valores `unknown`; TS2456 en alias recursivo `NarrativeJsonValue`; y TS18046/TS7006/TS2339/TS7022/TS2322 en `execution-runner.ts`.
- Los tests E2E están creados, pero aún no ejecutados. No se declara integración cruzada aprobada.


## Evidencia multi-documento y límite de conversión — 2026-11-30

- Se documentó `docs/PROPUESTA_EVIDENCIA_MULTIDOCUMENTO_HALLAZGOS.md`.
- Las referencias descriptivas de Carpeta 2 pueden combinar evidencia actual con evidencia histórica de otro documento/revisión. No se convierten todavía a `EngineFinding` porque `createEditorialFinding(snapshot, ...)` valida correctamente todas las evidencias contra un único snapshot.
- No se relaja esa validación ni se descarta la procedencia histórica. Esa conversión quedó pendiente en el primer registro y se implementó después mediante `relatedEvidence` en la taxonomía 1.1.0 y `createEditorialFindingAcrossSnapshots`.
- El adaptador de referencias descriptivas conserva sus candidatos, estado y ambas evidencias en su propio resultado tipado.


### Extensión de prueba E2E 2 → 3 — antecedentes pronominales

- Se amplió `tests/integration/areas-2-3.entity-mentions.integration.test.mjs` para ejecutar el productor real `discoverPronounAntecedentCandidates` de Carpeta 2, el adaptador de referencias de Carpeta 3 y el adaptador de hallazgos editoriales.
- El caso usa dos personajes candidatos para un pronombre; verifica que el resultado siga ambiguo y que el hallazgo final permanezca `candidate/unreviewed`.
- El E2E aún no se ejecuta porque el typecheck de Carpeta 2 falla antes de llegar a los tests.


## Resultado E2E real 2 → 3 — 2026-11-30

- La ejecución #46347154088 completó typecheck y build de Carpetas 2 y 3.
- La suite de Carpeta 3 aprobó **598/598**.
- El paso E2E 2→3 aprobó **8/8 pruebas**, incluyendo:
  - menciones nominales y recurrencia real;
  - homónimos que permanecen ambiguos;
  - candidatos pronominales producidos por Carpeta 2 y convertidos en hallazgos candidatos por Carpeta 3;
  - referencias descriptivas con evidencia de perfil histórico conservada.
- La ejecución global 2→3 sigue en failure porque la suite unitaria de Carpeta 2 aprobó 380/418 y dejó 38 pruebas fallidas. Los pasos E2E se ejecutan aun cuando falle la suite, siempre que typecheck/build hayan pasado.
- Esto confirma el puente funcional 2→3, pero no declara verde el paquete 2 ni el workflow completo.


## Integración completa 1 → 2 → 3 verificada — 2026-11-30

**Ejecución:** [GitHub Actions #46347289582](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46347289582)

- Typecheck y build de Carpetas 1, 2 y 3: aprobados.
- Pruebas E2E cruzadas: **14/14 aprobadas**. Se ejecutó el flujo real de lectura/segmentación, modelo canónico, descubrimiento de menciones, recurrencia, homónimos, referencias pronominales y perfiles descriptivos históricos.
- Suite unitaria Carpeta 1: 326/347 aprobadas (21 fallidas).
- Suite unitaria Carpeta 2: 381/419 aprobadas (38 fallidas).
- Suite unitaria Carpeta 3: 598/598 aprobadas (0 fallidas).
- El workflow global concluyó en failure por las 59 pruebas unitarias pendientes de las Carpetas 1 y 2; no por typecheck/build ni por los E2E.
- No se modificaron archivos de Carpetas 1 ni 2 desde Carpeta 3.

**Conclusión:** el recorrido funcional E2E de las tres áreas ya está demostrado. El cierre de calidad integral requiere que cada área propietaria resuelva sus propios fallos unitarios.


## Hallazgos descriptivos con evidencia histórica — 2026-11-30

- La taxonomía editorial subió a **1.1.0** con `value.relatedEvidence` y la fábrica `createEditorialFindingAcrossSnapshots`.
- Se implementó `narrative-descriptive-finding-adapter.ts`: las referencias ambiguas generan hallazgos `candidate/unreviewed`; las referencias con perfil único no se presentan como defectos.
- La evidencia del texto actual queda en `finding.evidence`; la evidencia histórica de cada perfil se guarda en `finding.value.relatedEvidence`, incluyendo documento, revisión, offsets, extracto, ID de revisión y timestamp de aprobación.
- La fábrica original `createEditorialFinding` sigue restringida al snapshot único; no se debilitó su validación.
- CI de Carpeta 3 #46348099600 y #46348158378: **614/614** aprobadas.
- E2E 2→3 #46348204781: **8/8** aprobadas, incluyendo la conversión de una referencia descriptiva ambigua con dos fuentes históricas.
- Carpeta 2 sigue con 24 fallos unitarios en esa ejecución (397/421); el paso E2E y la suite de Carpeta 3 pasan.


## Última validación cruzada — 2026-11-30

**Ejecución:** #46348392582

- Typecheck y build de Carpetas 1, 2 y 3: aprobados.
- E2E completo 1→2→3: **14/14 aprobadas**, incluyendo la referencia descriptiva ambigua convertida en hallazgo con evidencia histórica multi-documento.
- Carpeta 1: 365/366 pruebas (1 fallo).
- Carpeta 2: 397/421 pruebas (24 fallos).
- Carpeta 3: 614/614 pruebas (0 fallos).
- El workflow global queda en failure solo por las 25 pruebas unitarias restantes de Carpetas 1 y 2; no por compilación ni por el recorrido E2E.


## Aislamiento profundo del despacho de operaciones — 2026-11-30

- Se endureció `dispatchLiteraryOperation`: `options` ahora cruza la frontera hacia el handler como una copia aislada y congelada recursivamente.
- Se rechazan referencias circulares, instancias no simples y estructuras con más de 64 niveles antes de invocar el handler.
- Se mantiene el despacho exclusivo: solo se llama al handler de la operación pedida; no existe fallback ni ejecución implícita.
- Se añadieron ocho pruebas específicas en `tests/literary-operation-dispatcher.test.mjs`.
- Documentación: `docs/AISLAMIENTO_DESPACHO_OPERACIONES.md`.
- **Estado:** implementación añadida; typecheck/build/tests del nuevo snapshot pendientes de CI. No se declara validada hasta obtener resultado real.


## Estado global más reciente — 2026-11-30

- CI de Carpeta 3 #46348680166: **624/624 pruebas aprobadas**, typecheck/build correctos.
- CI de Carpeta 2→3 #46348698671: completamente verde; typecheck/build, Carpeta 2 **421/421**, Carpeta 3 **624/624**, E2E **8/8**.
- CI completo 1→2→3 #46348698675: typecheck/build de las tres áreas aprobados; E2E **14/14**; Carpeta 2 **421/421**; Carpeta 3 **624/624**.
- Único fallo global restante: Carpeta 1 **384/386**, con dos pruebas fallidas:
  - mezcla de escritura conocida con letras de escritura no clasificada;
  - inmutabilidad de salida sin congelar ni modificar la entrada del llamador.
- El dispatcher explícito de Carpeta 3 registra 27 IDs y ejecuta solo el handler solicitado. El registro por defecto que conecte cada ID con su firma especializada aún debe completarse con el anfitrión.


## Validación estricta de opciones JSON del despachador — 2026-11-30

- Se amplió la frontera de aislamiento: ahora solo admite valores JSON estrictos (null, boolean, string, números finitos, arreglos densos y objetos simples).
- Se rechazan undefined, funciones, símbolos, bigint, NaN, infinitos, propiedades Symbol, getters/setters, propiedades no enumerables, arreglos dispersos y propiedades adicionales en arreglos.
- La inspección de descriptores evita ejecutar getters al validar opciones.
- Se añadieron seis pruebas de regresión adicionales; la validación typecheck/build/suite del nuevo commit queda pendiente de CI y no se presume aprobada.


### Corrección detectada por CI — 2026-11-30

- El primer CI del endurecimiento JSON encontró TS18048 en `literary-operation-dispatcher.ts`: descriptor posiblemente undefined.
- Se añadió una comprobación explícita de existencia del descriptor antes de leer sus propiedades.
- Corrección: `1fc17ac308d3ed1a5e37d0c3efd75c843682891e`.
- El typecheck/build/tests del commit corregido siguen pendientes de ejecución.


### Validación CI del dispatcher JSON estricto — 2026-11-30

- GitHub Actions #46349082398, commit de código `1fc17ac308d3ed1a5e37d0c3efd75c843682891e`.
- Typecheck y build: aprobados.
- Suite Carpeta 3: **628/628 pruebas aprobadas**, 0 fallidas, 0 omitidas.
- La corrección TS18048 fue confirmada por esta ejecución.
- El commit posterior de documentación no modifica el código probado.


## Límites de payload y presupuestos del dispatcher — 2026-11-30

- Se estableció un máximo de 20.000 nodos, 1 MiB contabilizado en UTF-8 y profundidad de 64 niveles para `options`.
- Se establecieron techos de solicitud: 2.000.000 unidades de texto, 100.000 elementos y 300.000 ms declarados.
- Los presupuestos desconocidos, inválidos, superiores al techo o con getters se rechazan antes de ejecutar el handler.
- Se inspeccionan descriptores para evitar ejecutar getters de presupuestos durante la validación.
- La fábrica de registro completo exige los 27 handlers y rechaza claves desconocidas; se agregan pruebas para completitud y congelación del registro.
- Se añadieron nueve pruebas de límites, presupuestos y registro completo. La validación de CI de este snapshot queda pendiente.
- **Límite:** el dispatcher valida y transmite presupuestos; no puede imponer por sí mismo timeout, cancelación, consumo real de heap ni concurrencia. Esas capacidades requieren el ejecutor.


### Validación de límites y registro completo — 2026-11-30

- CI Carpeta 3 #46349310246: typecheck aprobado, build aprobado, **637/637 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- Se validaron límites de payload de opciones, techos de presupuestos y registro completo de 27 handlers.
- El resultado confirma el snapshot que contiene código, pruebas y documentación de límites.
- Los presupuestos se validan y transmiten; no equivalen a cancelación/timeout impuesto por el dispatcher.


## Validación global vigente — 2026-11-30

<badge color="success">CI completo aprobado</badge>

- **Workflow:** [Cross-area contract integration #46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256).
- **Commit probado:** `2ee131b62ebfcaed7aadc477a8499a9eb4e9161d6`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Área 1:** **386/386 pruebas aprobadas**.
- **Área 2:** **421/421 pruebas aprobadas**.
- **Área 3:** **628/628 pruebas aprobadas**.
- **Integración E2E 1→2→3:** **14/14 aprobadas**.
- **Integración directa 2→3:** [workflow #46349113267](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113267), suites 2/3 aprobadas y **8/8 pruebas E2E aprobadas**.
- **Total del workflow completo:** 1.435 pruebas unitarias y 14 pruebas E2E, todas aprobadas.

Los tres adaptadores de referencias nominales, antecedentes pronominales y referencias descriptivas se ejercitan contra productores reales de Carpeta 2. La integración descriptiva conserva evidencia histórica multi-documento y ambigüedad; la pronominal conserva candidatos no confirmados. El host aún debe completar el registro tipado por defecto para los 27 IDs de operación.


### Endurecimiento del registro de handlers

- La fábrica del registro valida descriptores sin leer propiedades mediante acceso ordinario; los getters no se ejecutan.
- Rechaza claves Symbol, accesores, propiedades no enumerables y prototipos personalizados.
- Se añadieron dos pruebas de regresión. La suite del nuevo snapshot está pendiente de CI.


### Corrección y validación final del registro seguro — 2026-11-30

- El primer intento de endurecer la fábrica del registro falló typecheck por un descriptor posiblemente undefined (TS2532); build y tests no se ejecutaron en ese intento.
- Se añadió una guarda explícita de descriptor antes de copiar el handler.
- CI #46349457961 confirmó typecheck y build aprobados y **639/639 pruebas aprobadas**, 0 fallidas, 0 omitidas.
- El registro de 27 handlers se valida sin ejecutar getters ni handlers y se congela antes de uso.


## Revalidación global posterior — 2026-11-30

- **Workflow completo:** [#46349473483](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473483), commit de código `745c1cc3130fa555c2d5b9365aed86e6fdaa2df2`.
- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **390/390**; Área 2: **421/421**; Área 3: **639/639**.
- E2E 1→2→3: **14/14**.
- **Workflow directo 2→3:** [#46349473375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473375), suites 2/3 y E2E **8/8** aprobados.
- Total del workflow completo: **1.450 pruebas unitarias + 14 E2E**, todas aprobadas.


## Ejecutor explícito y nueva validación — 2026-11-30

- [x] Exportar `LiteraryOperationExecutor`, `createLiteraryOperationExecutor`, token de cancelación y registro validado.
- [x] Validar y congelar solicitudes; ejecutar solo el ID solicitado; controlar deadline, cancelación, concurrencia y cola.
- [x] Añadir 9 pruebas específicas del ejecutor y documentación `docs/EJECUTOR_OPERACIONES_LITERARIAS.md`.
- **CI completo:** [#46349815083](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349815083): Área 1 390/390, Área 2 421/421, Área 3 **648/648**, E2E 1→2→3 14/14; typecheck/build aprobados.
- **CI 2→3:** [#46349815087](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349815087): Área 2 421/421, Área 3 648/648 y E2E 8/8; aprobado.
- **Pendiente:** el anfitrión debe suministrar el registro completo de 27 handlers reales y el resolvedor de `documentIds` a snapshots. El ejecutor no carga documentos por sí mismo ni inicia operaciones automáticamente.
- Total del CI completo: **1.459 pruebas unitarias + 14 E2E**, todas aprobadas.



## Executor cooperativo — validación actualizada — 2026-11-30

- Se implementó `src/literary-operation-executor.ts`, exportado desde `src/index.ts`.
- La solicitud se valida, copia y congela antes de entrar en cola, evitando que una mutación posterior del llamador cambie una tarea pendiente.
- La cola es FIFO y acotada; concurrencia predeterminada 2 (configurable 1–32), cola predeterminada 32 (configurable 0–1.000).
- Se implementaron cancelación de solicitudes en espera y activas, deadline por operación, resultado parcial explícito y estados completed/partial/cancelled/timed-out/failed/rejected.
- Se añadió una protección importante: si un handler ignora la cancelación y sigue pendiente, su cupo de concurrencia permanece ocupado hasta que realmente termine. JavaScript no puede forzar la terminación de una promesa externa.
- CI Área 3 #46349933999: typecheck aprobado, build aprobado, **650/650 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- El executor no impone límite real de heap/memoria, prioridades, retry, persistencia, recuperación, DAG ni caché. Los límites de texto/elementos deben ser aplicados por cada handler.
- El registro de producción de los 27 handlers y la resolución host de `documentIds` a snapshots versionados siguen pendientes; no se declara integración completa de los analizadores.


## Revalidación vigente con executor — 2026-11-30

- **CI completo:** [#46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099), typecheck/build 1/2/3 aprobados.
- Área 1 **391/391**, Área 2 **421/421**, Área 3 **650/650**.
- E2E 1→2→3 **14/14**.
- **CI 2→3:** [#46350028106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028106), typecheck/build y suites 2/3 aprobadas; E2E **8/8**.
- Total del workflow completo: **1.462 pruebas unitarias + 14 E2E**, sin fallos.


### Regresión adicional de cancelación activa — 2026-11-30

- Se añadió una prueba que cancela una ejecución activa mediante el token de la interfaz y confirma que el handler cooperativo libera el cupo después de terminar.
- CI Área 3 #46350110456: typecheck y build aprobados; **651/651 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- Esta validación sustituye el snapshot anterior de 650 pruebas para el estado actual del executor.


## Último CI completo con cancelación activa — 2026-11-30

- [Workflow 1→2→3 #46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): typecheck/build aprobados; Área 1 391/391, Área 2 421/421, Área 3 **651/651**; E2E **14/14**.
- [Workflow 2→3 #46350191704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191704): typecheck/build, Área 2/3 y E2E **8/8** aprobados.
- Total del CI completo: **1.463 pruebas unitarias + 14 E2E**, 0 fallidas.



## Adaptador editorial de interacciones personaje-conflicto — 2026-11-30

- Se creó `src/character-conflict-interaction-finding-adapter.ts` para convertir las siete señales de `auditCharacterConflictInteractions` en hallazgos editoriales estructurados.
- Las señales se conservan como `candidate/unreviewed`; no se promueven a `supported` ni se incorporan a coherencia global como observaciones confirmadas.
- Se preservan conflicto, línea temporal, IDs de eventos/interacciones, personajes y evidencia UTF-16 validada por `createEditorialFinding`.
- Se añadieron nueve pruebas para las siete correspondencias, severidad/categoría, evidencia, procedencia, entradas malformadas, límites, determinismo e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_INTERACCIONES_CONFLICTO_PERSONAJES.md`.
- **CI Área 3 #46350359659:** typecheck/build aprobados; **660/660 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- **Integración cruzada:** typecheck/build 1/2/3 aprobado en #46350359637; la suite unitaria de Carpeta 2 obtuvo 419/421 (2 fallos), pero la suite de Carpeta 3 aprobó 660/660 y el E2E real 2→3 aprobó 8/8 en #46350359722. La incidencia unitaria pertenece al Área 2; no se modifica desde Carpeta 3.



### Adaptador editorial de acciones de personajes — validación — 2026-11-30

- Se implementó y exportó `adaptCharacterActionReportToEditorialFindings` para las cuatro razones del informe de acciones/motivaciones.
- Se preservan personaje, acción, motivación, consecuencia y evidencia exacta. Los resultados permanecen `candidate/unreviewed`; no se infieren causalidad ni intención.
- Se añadieron nueve pruebas para correspondencias, categorías, evidencia, semántica no concluyente, entradas inválidas, límites, snapshot, exclusión de coherencia global e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_ACCIONES_PERSONAJES.md`.
- **CI Área 3 #46350570805:** typecheck/build aprobados; **669/669 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- **CI 2→3 #46350570665:** typecheck/build de áreas 2/3 aprobados; suite Área 3 aprobada y E2E real 2→3 **8/8**; suite unitaria de Área 2 mantiene 2 fallos (419/421). La corrección corresponde a Carpeta 2.


## Snapshot global más reciente — 2026-11-30

- CI 1→2→3 [#46350594161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594161): typecheck/build aprobados; Área 1 398/398, Área 2 434/434, Área 3 669/669; E2E 14/14.
- CI 2→3 [#46350594173](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594173): Área 2 434/434, Área 3 669/669 y E2E 8/8.
- Este snapshot posterior supera el registro anterior de 419/421 de Área 2: ahora las suites 1/2/3 y ambos flujos de integración están verdes.
- Total: **1.501 pruebas unitarias + 14 E2E**, sin fallos.



### Adaptador editorial de conocimiento de personajes — validación — 2026-11-30

- Se implementó y exportó `adaptCharacterKnowledgeReportToEditorialFindings` para las seis razones de revisión del auditor de conocimiento.
- Preserva personaje, elemento de conocimiento, timeline, evento y evento relacionado. Cuando existe, valida y conserva también la evidencia relacionada.
- Todos los resultados permanecen `candidate/unreviewed`; rumor, sospecha y engaño se tratan como señales informativas, no como prueba de que el personaje los considere hechos.
- Se añadieron nueve pruebas para correspondencias, categorías/severidades, procedencia, evidencias múltiples, incertidumbre, entradas inválidas, límites, exclusión de coherencia global y determinismo.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_CONOCIMIENTO_PERSONAJES.md`.
- **CI Área 3 #46350731238:** typecheck/build aprobados; **678/678 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- **CI 2→3 #46350731324:** typecheck/build 2/3 aprobados, Área 3 678/678 y E2E 2→3 8/8; la suite unitaria de Área 2 registra 425/431 (6 fallos). El área 2 es la propietaria de esos fallos.



### Adaptador editorial de motivaciones de personajes — validación — 2026-11-30

- Se implementó y exportó `adaptCharacterMotivationReportToEditorialFindings` para las cinco razones de transición de motivaciones.
- Se conservan personaje, motivationId, fases anterior/actual y las dos evidencias exactas. Los resultados permanecen `candidate/unreviewed`.
- El abandono y cumplimiento de motivaciones se clasifican como informativos; no se declaran cabos sueltos ni arcos cerrados automáticamente.
- Se añadieron nueve pruebas de correspondencias, categorías/severidades, evidencia, límites, entradas malformadas, exclusión de coherencia global, determinismo e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_MOTIVACIONES_PERSONAJES.md`.
- **CI Área 3 #46350881518:** typecheck/build aprobados; **687/687 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- La validación de integración 2→3 de este snapshot #46350881792 todavía estaba en ejecución al documentar; no se declara aprobada hasta confirmar su resultado.



### Resultado E2E 2→3 del adaptador de motivaciones

- CI #46350881792 completó typecheck/build de áreas 2 y 3; Área 3 **687/687**; E2E real 2→3 **8/8** aprobadas.
- La suite unitaria de Área 2 sigue en **425/431**, con seis fallos propios del área 2; el workflow global conserva estado failure por esa suite, no por typecheck/build, Área 3 ni E2E.


### Adaptador editorial de memoria de personajes — validación — 2026-11-30

- Se implementó y exportó `adaptCharacterMemoryReportToEditorialFindings` para las cinco razones de revisión de memoria.
- Preserva personaje, memoryId, timelineId, eventId, relatedEventId, tipo de evento, origen declarado y evidencia primaria/relacionada.
- Uso anterior a formación y uso posterior a olvido quedan como señales de continuidad candidatas; corrección y disputa no deciden quién tiene razón.
- Referencias relacionadas incompletas, IDs inválidos, razones desconocidas y tipos no admitidos se omiten con contador explícito. Límite: 10.000 elementos.
- Se añadieron nueve pruebas de correspondencias, categorías/severidades, procedencia, evidencia, incertidumbre, entradas adversas, límites, snapshot, no promoción a coherencia global y determinismo.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_MEMORIA_PERSONAJES.md`.
- **CI Área 3 #46351284128:** typecheck/build y **696/696 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- **CI 2→3 #46351300060:** Área 2 **444/444**, Área 3 **696/696**, E2E **8/8**; workflow aprobado.
- **CI integral #46351286474:** Área 1 **405/405**, Área 2 **444/444**, Área 3 **696/696**, E2E **14/14**; typecheck/build de las tres áreas aprobados.


### Adaptador editorial de diálogo de personajes — validación — 2026-11-30

- Se implementó y exportó `adaptCharacterDialogueReportToEditorialFindings` para las cuatro razones de revisión del auditor conversacional.
- Preserva intervención, hablante, destinatario, ID de información y enlace a pregunta relacionada. Cuando la pregunta está en el lote conserva ambas evidencias; cuando está fuera del lote conserva el ID sin inventar evidencia.
- Las respuestas anteriores a preguntas y las diferencias de participantes quedan como señales candidatas, sin evaluar la semántica de la respuesta ni inferir intención.
- Se añadieron nueve pruebas de correspondencias, categorías/severidades, IDs/evidencia, pregunta fuera del lote, emparejamiento de evidencias, entradas inválidas, límites, snapshot, exclusión de coherencia global y determinismo.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_DIALOGO_PERSONAJES.md`.
- **CI Área 3 #46351545998:** typecheck/build y **706/706 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- **CI 2→3 #46351545984:** Área 2 **444/444**, Área 3 **706/706**, E2E **8/8**; workflow aprobado.
- La validación integral de las tres áreas #46351546132 seguía en ejecución al registrar esta entrada; no se declara todavía su resultado.


### Resultado de validación integral posterior al adaptador de diálogo

- CI integral #46351546132 completado correctamente: typecheck/build de áreas 1, 2 y 3 aprobados.
- Área 1: **405/405**; Área 2: **444/444**; Área 3: **706/706**.
- Integración real entre áreas: **14/14 E2E** aprobadas.
- Total del snapshot: **1.555 pruebas unitarias + 14 E2E**, sin fallos ni omitidas.


### Adaptadores editoriales de calidad de diálogo y flujo conversacional — validación — 2026-11-30

- Se implementó y exportó `adaptDialogueQualityReportToEditorialFindings`: convierte repetición exacta, monólogo largo y pregunta sin respuesta enlazada en escena. La similitud de voz se omite explícitamente porque el auditor no proporciona evidencia textual localizada; no se fabrican offsets ni extractos.
- Se implementó y exportó `adaptConversationFlowReportToEditorialFindings`: convierte repetición de información conocida, concentración expositiva, cambio de tema sin marcar y secuencias de funciones repetitivas.
- Ambos adaptadores preservan IDs, escena, hablantes, métricas/IDs de información y evidencia disponible. Todas las salidas son candidate/unreviewed.
- Se añadieron nueve pruebas por adaptador para mapeos, categorías, evidencia, abstención, entradas inválidas, límites, snapshot, exclusión de coherencia global y determinismo.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_CALIDAD_DIALOGO.md` y `docs/ADAPTADOR_HALLAZGOS_FLUJO_CONVERSACIONAL.md`.
- **CI Área 3 #46352005507:** typecheck/build y **725/725 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- **CI 2→3 #46352005542:** Área 2 **446/446**, Área 3 **725/725**, E2E **8/8**; aprobado.
- **CI integral #46352005514:** Área 1 **407/407**, Área 2 **446/446**, Área 3 **725/725**, E2E **14/14**; typecheck/build de las tres áreas aprobados.


## 2026-11-30 — Adaptador editorial de lagunas de contexto (validación CI pendiente)

- Implementado `src/narrative-context-gap-finding-adapter.ts`: `adaptNarrativeContextGapReportToEditorialFindings` consume el informe existente de `auditNarrativeContextGaps`; no duplica la detección de dependencias.
- Exportación pública añadida en `src/index.ts`.
- Tres razones convertibles: contexto marcado como ausente, contexto introducido después y contexto retenido intencionalmente. Todos los resultados son `candidate/unreviewed`; severidad informativa para retención intencional y evidencia literal validada por `createEditorialFinding`.
- Evidencia del pasaje dependiente y, si la fuente la aporta, del pasaje donde aparece el contexto tardío se conservan en el hallazgo.
- Límite: 10.000 señales; señales malformadas/desconocidas se omiten; no se infiere necesidad de comprensión ni intención autoral.
- Pruebas añadidas en `tests/narrative-context-gap-finding-adapter.test.mjs` (11 casos). Documentación: `docs/ADAPTADOR_HALLAZGOS_LAGUNAS_CONTEXTO.md`.
- Commits de implementación/documentación inicial: `2af3662`, `8093c31`, `8a38177`, `33e608c`, `0f3d9c5`. Documentación operativa sincronizada. CI Área 3 #46352571416, sobre commit `d4b1a26621caadbfd836cd6c2f73b350a3fa288d`: typecheck/build aprobados y **736/736 pruebas** aprobadas, 0 fallidas y 0 omitidas. La integración 2→3 #46352571354 terminó con éxito: Carpeta 2 446/446, Carpeta 3 736/736 y E2E 8/8. La CI integral #46352571352 también terminó con éxito: Área 1 410/410, Área 2 446/446, Área 3 736/736 y E2E 14/14; typecheck/build de las tres áreas aprobados. Ambas corridas corresponden al snapshot `d4b1a26621caadbfd836cd6c2f73b350a3fa288d`, que contiene el adaptador y las once pruebas nuevas.


## 2026-11-30 — Adaptador editorial de exposición narrativa (CI pendiente)

- Añadido `src/narrative-exposition-finding-adapter.ts`, API `adaptNarrativeExpositionReportToEditorialFindings`, exportada desde `src/index.ts`.
- Convierte únicamente `information-repeated-across-narration-and-dialogue` en hallazgo `style/repetition`, severidad informativa, `candidate/unreviewed`; conserva evidencia de los bloques y metadatos de escena/información.
- Omite `narration-dominates-scene` y `dialogue-dominates-scene`: las proporciones son métricas descriptivas y no permiten afirmar un defecto estético.
- Pruebas añadidas: `tests/narrative-exposition-finding-adapter.test.mjs` (10 casos). Documentación: `docs/ADAPTADOR_HALLAZGOS_EXPOSICION_NARRATIVA.md`.
- CI Área 3 #46352895157: typecheck/build y 746/746 pruebas aprobadas (0 fallidas, 0 omitidas). CI 2→3 #46352895182: Área 2 446/446, Área 3 746/746 y E2E 8/8. CI integral #46352895168: Área 1 410/410, Área 2 446/446, Área 3 746/746 y E2E 14/14; typecheck/build de las tres áreas aprobados. Las tres corridas corresponden al snapshot `0aa6beba1c7b2e22f6c5e5fe7aba2554a36b4c25`. Un primer intento falló únicamente por una aserción de orden en la prueba nueva (los IDs se ordenan determinísticamente); se corrigió la expectativa y la ejecución final pasó.


## 2026-11-30 — Adaptador editorial de ritmo narrativo (CI pendiente)

- Añadido `src/narrative-rhythm-finding-adapter.ts`, API `adaptNarrativeRhythmReportToEditorialFindings`, exportada desde `src/index.ts`.
- Consume señales existentes de `auditNarrativeRhythm`; no vuelve a extraer escenas, beats, funciones ni tensión.
- Convierte tres señales: cambio marcado de tensión entre escenas, escena extensa con tensión media anotada alta y pico sin liberación posterior anotada. Todas se convierten en `style/rhythm`, severidad `info`, `candidate/unreviewed`.
- Preserva IDs de escenas/beats, métrica y evidencia literal validada contra el snapshot exacto. Omite señales desconocidas/incompletas y métricas fuera de 0..10. Límite de 10.000 señales.
- Pruebas añadidas: `tests/narrative-rhythm-finding-adapter.test.mjs` (10 casos). Documentación: `docs/ADAPTADOR_HALLAZGOS_RITMO_NARRATIVO.md`.
- CI Área 3 #46353301945, sobre snapshot `a40ec7add8772aa91d42141337b7104994d3d202`: typecheck/build y **756/756 pruebas** aprobadas, 0 fallidas y 0 omitidas. CI 2→3 #46353301876: Área 2 446/446, Área 3 756/756 y E2E 8/8. CI integral #46353301910: Área 1 416/416, Área 2 446/446, Área 3 756/756 y E2E 14/14; typecheck/build de las tres áreas aprobados. La documentación posterior no cambió el código del adaptador.


## 2026-11-30 — Adaptador editorial de agencia narrativa de personajes (CI pendiente)

- Añadido `src/character-narrative-agency-finding-adapter.ts`, API `adaptCharacterNarrativeAgencyReportToEditorialFindings`, exportada desde `src/index.ts`.
- Consume el informe existente de `auditCharacterNarrativeAgency`; no extrae eventos, personajes, roles, decisiones ni causalidad.
- Convierte cuatro señales: agencia esperada no observada, acciones sin impacto narrativo explícito anotado, consecuencia sin acción previa registrada y protagonista/antagonista sin decisión o iniciativa anotada.
- Todos los resultados son `plot`, severidad `info`, `candidate/unreviewed`; la evidencia y los IDs se conservan y validan contra el snapshot exacto. No se juzga la importancia del personaje ni se afirma que la obra tenga un defecto.
- Pruebas añadidas: `tests/character-narrative-agency-finding-adapter.test.mjs` (11 casos). Documentación: `docs/ADAPTADOR_HALLAZGOS_AGENCIA_NARRATIVA_PERSONAJES.md`.
- CI Área 3 #46353705704: typecheck/build y **767/767 pruebas** aprobadas, 0 fallidas y 0 omitidas. CI 2→3 #46353699016: Área 2 446/446, Área 3 767/767 y E2E 8/8. CI integral #46353699018, sobre snapshot de código `3f860ff6980b4349e281e5b3232a5282feb10359`: Área 1 416/416, Área 2 446/446, Área 3 767/767 y E2E 14/14; typecheck/build de las tres áreas aprobados. Las ejecuciones posteriores al commit de bitácora repitieron el typecheck/build/tests de Carpeta 3 en el HEAD `eb5e718f555f4e3dcfb3ee344eac1b635ded20cb` con 767/767 aprobadas.


## 2026-11-30 — Adaptador editorial de objetivos, decisiones y consecuencias (CI pendiente)

- Añadido `src/character-goal-decision-finding-adapter.ts`, API `adaptCharacterGoalDecisionReportToEditorialFindings`, exportada desde `src/index.ts`.
- Consume el informe de `auditCharacterGoalsDecisionsAndConsequences`; no vuelve a extraer objetivos, decisiones, consecuencias ni relaciones causales.
- Convierte nueve señales: decisión contraria a objetivo, abandono de objetivo, decisión sin consecuencia esperada, consecuencia sin decisión enlazada, enlace a otro personaje, objetivo cumplido sin resultado enlazado, resultado esperado no observado, orden decisión-consecuencia inconsistente y enlace no resuelto.
- Todas las salidas permanecen `candidate/unreviewed`, severidad `info`; conserva personaje, línea temporal, IDs y evidencia literal validada contra snapshot. No confirma causalidad, intención, contradicción ni cierre de arco.
- Pruebas añadidas: `tests/character-goal-decision-finding-adapter.test.mjs` (11 casos). Documentación: `docs/ADAPTADOR_HALLAZGOS_OBJETIVOS_DECISIONES_CONSECUENCIAS.md`.
- CI Área 3 #46353981354: typecheck/build y **778/778 pruebas** aprobadas, 0 fallidas y 0 omitidas. CI 2→3 #46353976321: Área 2 446/446, Área 3 778/778 y E2E 8/8. CI integral #46353946426, sobre snapshot de código `1fa3d467feda8ad703b135ff1c3d85f7dc653953`: Área 1 416/416, Área 2 446/446, Área 3 778/778 y E2E 14/14; typecheck/build de las tres áreas aprobados.


## Nota de integración concurrente — 2026-11-30

- El código y pruebas de los adaptadores de agencia y objetivos/decisiones están validados: Carpeta 3 #46354090347, typecheck/build y 778/778; integración 2→3 #46354090346, Área 2 446/446, Área 3 778/778 y E2E 8/8.
- La CI integral #46354090362 (y repetición #46354095807) falló en el paso de typecheck/build de Carpeta 1, antes de ejecutar suites, por seis errores TS2339 en `1/src/text-document-stream-reader.ts` (líneas 1011, 1018, 1031, 1045, 1069, 1075): propiedad `aborted` no existe en tipo `{}`. Esta ruta está fuera de la propiedad de Carpeta 3 y no se modifica desde aquí.
- La CI integral anterior sobre el snapshot de código `1fa3d467feda8ad703b135ff1c3d85f7dc653953` #46353946426 sí aprobó Área 1 416/416, Área 2 446/446, Área 3 778/778 y E2E 14/14. El bloqueo posterior pertenece a la compilación concurrente de Área 1; se requiere que su responsable lo corrija para recuperar CI integral verde sobre HEAD actual.


## 2026-11-30 — Adaptador editorial de cronología narrativa

- **Estado:** implementación añadida; validación CI pendiente. No se declara todavía typecheck, build ni suite aprobados para este snapshot.
- **Capacidad:** `adaptNarrativeTimelineReportToEditorialFindings` consume `auditNarrativeTimeline` y transforma inversiones entre orden textual y orden cronológico anotado en hallazgos editoriales `candidate/unreviewed`, categoría `continuity/temporal-continuity`, severidad `info`.
- **Archivos:** añadido `src/narrative-timeline-finding-adapter.ts`, `tests/narrative-timeline-finding-adapter.test.mjs` y `docs/ADAPTADOR_HALLAZGOS_CRONOLOGIA_NARRATIVA.md`; exportado desde `src/index.ts`; README y plan actualizados.
- **Evidencia:** se conservan las dos evidencias exactas, IDs de afirmación, línea temporal y órdenes de cronología. La fábrica editorial verifica proyecto, documento, revisión, offsets UTF-16 y extractos contra el snapshot.
- **Abstención:** las inversiones malformadas o sin dos afirmaciones distintas/orden estrictamente invertido se omiten. Los eventos ambiguos ya son excluidos por la auditoría fuente.
- **Límites:** no se declara contradicción ni defecto; flashbacks, anticipaciones, recuerdos, montajes y revelaciones pueden explicar el orden no lineal. No se modifican manuscritos ni se infiere cronología.
- **Pruebas añadidas:** 10 casos para conversión, metadatos, categoría/severidad, no promoción a defecto, entradas malformadas, evidencia de otra revisión, validación, límite de 10.000, determinismo, congelación, no mutación y conexión con el auditor.
- **Validación:** pendiente de workflow sobre el HEAD que contiene el adaptador. El último snapshot previamente validado tenía 778/778 pruebas; no extrapolar ese resultado al nuevo código.
- **Próximo paso:** ejecutar CI dedicada de Carpeta 3 y CI 2→3; después continuar el mapa de señales de auditores con evidencia localizada que todavía no tengan adaptador editorial.


## 2026-11-30 — Fixtures JSON reales en el límite Carpeta 2 → Carpeta 3

- **Implementado:** la prueba E2E existente ejecuta los tres productores de Carpeta 2 y serializa sus resultados mediante JSON antes de pasarlos a los adaptadores de Carpeta 3.
- **Cobertura:** menciones nominales/recurrencia y homónimos ambiguos; candidatos pronominales; perfiles descriptivos revisados con evidencias históricas multi-documento.
- **Endurecimiento:** añadido un caso negativo que altera el extracto de una fixture serializada y verifica que el adaptador de menciones rechace la evidencia no coincidente con el snapshot.
- **Archivo:** modificado `tests/integration/areas-2-3.entity-mentions.integration.test.mjs`. No se cambió el contrato común 1.0.0 ni se añadieron imports de código fuente cruzados: la prueba consume los paquetes compilados `2/dist` y `3/dist`.
- **Fixtures:** se generan desde resultados reales del productor durante la ejecución de CI; no son JSON manuales duplicados. La serialización/deserialización se verifica por estabilidad.
- **Pendiente:** CI dedicada y CI 2→3 sobre el nuevo HEAD. No se afirma aún que las nuevas pruebas hayan pasado.
- **Límite:** los snapshots usados por los casos son DTOs de prueba locales; la validación de estos tres puentes no sustituye la E2E de lectura/ingesta real de Carpeta 1.


## Frontera de entrada de documentos — 2026-11-30

- **Implementada:** `src/literary-document-resolver.ts`, exportado desde `src/index.ts`.
- **Contrato:** el anfitrión suministra snapshots; el resolver valida proyecto, identidad, revisión, idioma del contrato local, texto y formato, rechaza omisiones/extras/duplicados y conserva el orden solicitado.
- **Inmutabilidad:** devuelve copias congeladas y no congela ni modifica los objetos propiedad del anfitrión; el texto se conserva literalmente.
- **Pruebas definidas:** ocho pruebas Node en `tests/literary-document-resolver.test.mjs`; no ejecutadas en esta sesión.
- **Pendiente:** CI/typecheck/build, ampliar el contrato de idiomas desde el tipo local actual (es/pt/en/und) al catálogo multilingüe versionado de 30 idiomas y definir el contexto común de handlers.
- **Límite:** esto no es ingesta ni lectura de archivos. Carpeta 1 sigue siendo propietaria de esa responsabilidad; tampoco resuelve entidades/eventos, que siguen siendo responsabilidad de Carpeta 2.



## Contexto común de handlers — 2026-11-30

- **Implementado:** `src/literary-handler-context.ts`, exportado desde `src/index.ts`.
- **Incluye:** contexto de ejecución (deadline y cancelación), snapshots inmutables del proyecto y sobre narrativo opcional de Carpeta 2.
- **Integridad:** exige `projectId` explícito, rechaza snapshots repetidos o de otro proyecto y evita que el sobre narrativo cite documentos no resueltos.
- **Aislamiento:** clona profundamente el payload JSON de Carpeta 2 y congela la copia; rechaza ciclos, accesores, símbolos, prototipos personalizados y valores no JSON.
- **Pruebas definidas:** nueve pruebas en `tests/literary-handler-context.test.mjs`; todavía no ejecutadas en esta sesión.
- **Pendiente:** conectar resolver/contexto al executor y a handlers reales; CI pendiente. La limitación de idioma local `es/pt/en/und` sigue abierta hasta hallar el catálogo compartido de 30 idiomas.



## Integración del executor — 2026-11-30

- **Implementado:** `LiteraryOperationExecutor.execute` acepta `documentProvider` y `narrativeProvider` en las opciones de esa ejecución.
- **Flujo:** dentro del deadline, resuelve exactamente los snapshots pedidos; luego consulta el proveedor narrativo opcional de Carpeta 2; construye `LiteraryHandlerContext`; finalmente invoca únicamente el handler de la operación solicitada.
- **Fallo seguro:** si la resolución o validación falla, el handler no se invoca y la ejecución termina como fallida.
- **Compatibilidad:** sin `documentProvider`, conserva la vía anterior de contexto de ejecución para consumidores existentes. La vía de producción deberá migrarse para exigir proveedor documental.
- **Pruebas añadidas:** cuatro pruebas de integración en `tests/literary-operation-executor.test.mjs`; pendientes de ejecución local/CI.
- **CI:** no se encontró workflow asociado al commit de documentación consultado; no se declara validación aprobada.


## Inventario de auditores y handlers — 2026-11-30

- **Inspección completada:** se localizaron funciones exportadas para los 27 IDs del dispatcher.
- **Documento:** `docs/INVENTARIO_HANDLERS_REALES.md` contiene la matriz de operación, módulo, función y contrato de entrada.
- **Distinción importante:** existen auditores reales, pero eso no significa que los 27 handlers estén conectados al executor. Sus entradas requieren estructuras tipadas específicas.
- **Candidatos iniciales:** `analyzeTextQuality` y `analyzeStyleMetrics` reciben entradas que extienden `DocumentSnapshot`; pueden adaptarse primero sin inferir entidades/eventos.
- **Pendiente:** esquema versionado de DTO narrativo con Carpeta 2, adaptadores por operación, pruebas de contrato y registro de producción. No se ha creado ningún handler ficticio.
- **Validación:** inspección estática; no se ejecutaron build/tests ni CI en este paso.


## Adaptadores iniciales de handlers — 2026-11-30

- **Implementado:** `src/literary-handler-adapters.ts` conecta `text-quality` con `analyzeTextQuality` y `style-metrics` con `analyzeStyleMetrics`.
- **Registro:** `createSnapshotLiteraryHandlerRegistry()` devuelve un registro parcial con solo esos dos IDs; no simula los otros 25.
- **Seguridad de entrada:** exige contexto con snapshot, una sola identidad documental, coincidencia de proyecto y documento. No selecciona silenciosamente un documento entre varios.
- **Integridad:** los inputs se construyen desde el snapshot sin transformar texto, idioma, revisión o formato. La evidencia de text-quality conserva proyecto/documento/revisión.
- **Executor:** acepta el tipo parcial `LiteraryOperationHandlerRegistry`; una operación no registrada falla cerrada.
- **Pruebas añadidas:** `tests/literary-handler-adapters.test.mjs` (cinco casos de contrato).
- **Pendiente:** ejecutar tests/build/typecheck y confirmar CI. Las otras 25 operaciones necesitan DTO narrativo tipado y adaptadores específicos; la vía heredada sin proveedor documental sigue temporalmente disponible.


## Brecha de DTO narrativo Carpeta 2 → Carpeta 3 — 2026-11-30

Se inspeccionaron los productores reales de `2/src/entity-mentions.ts`, `pronoun-antecedents.ts`, `reviewed-descriptive-references.ts` y los payloads/envolturas de `built-in-handlers.ts`. Los datos actuales sustentan menciones, candidatos pronominales y referencias descriptivas aprobadas, pero no contienen afirmaciones narrativas, orden cronológico declarado ni fases de motivación suficientes para los auditores correspondientes.

Se creó `docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md` con los campos requeridos por las cuatro primeras auditorías narrativas y las reglas de transporte, cobertura, evidencia y fallo cerrado. Es una especificación de brecha de Carpeta 3; no modifica ni presupone aceptación de Carpeta 2.

**Decisión:** no adaptar menciones como afirmaciones ni derivar cronología/fases desde el texto. Las operaciones siguen sin handler hasta que exista un productor real versionado y pruebas E2E tras JSON serialization.


### Prueba de preservación de truncamiento — 2026-11-30

Se agregó un sexto test a `tests/literary-handler-adapters.test.mjs` con más de 5.000 repeticiones detectables. Verifica que el estado parcial del analizador no se degrade a completo al pasar por el executor, y que las omisiones se conserven en ambos niveles. Test escrito, no ejecutado; build/typecheck/CI siguen sin confirmación.


### Nueva operación conectada: recurrencia de entidades — 2026-11-30

Se añadió el ID independiente `narrative-entity-recurrence` y su handler real. Consume exclusivamente `LiteraryNarrativeInput.payload.entityMentionDiscovery`, salida serializable de `discoverEntityMentions` de Carpeta 2, mediante `adaptNarrativeEntityMentions`. Requiere snapshot único y coincidencia exacta de evidencia; excluye menciones ambiguas; conserva estado parcial, advertencias y omisiones. No se conecta a la auditoría de afirmaciones ni a la cronología.

El registro parcial dispone ahora de tres handlers (`text-quality`, `style-metrics`, `narrative-entity-recurrence)); los otros 25 IDs del dispatcher continúan sin handler y fallan cerrados. Se añadieron tres pruebas al archivo de adaptadores: puente completo, propagación parcial y rechazo sin DTO. Pruebas escritas, aún no ejecutadas.


### Resultado de primera ejecución CI de la nueva operación

GitHub Actions ejecutó el typecheck y lo completó correctamente. La fase de build/tests falló en dos aserciones heredadas que esperaban exactamente 27 operaciones; el dispatcher ahora anuncia 28. No falló el typecheck ni se reportó fallo en las pruebas nuevas en el fragmento de ejecución. Se corrigieron ambas expectativas a 28. La suite corregida está pendiente de una nueva ejecución; por tanto, el estado global todavía no es verde.


### Puente pronominal editorial validado — 2026-11-30

Se añadió a la integración E2E un caso que usa el productor real de Carpeta 2, serializa y deserializa su salida JSON, valida el DTO con `adaptNarrativePronounAntecedents` y convierte la salida con `adaptPronounAntecedentReportToEditorialFindings`. El caso comprueba que una referencia ambigua produce un hallazgo editorial `candidate/unreviewed`, incluye evidencia exacta del pronombre y de los dos antecedentes candidatos y no confirma la identidad. El texto fuente permanece intacto.

Este flujo no se registra como handler del executor todavía: los dos adaptadores generan hallazgos editoriales y no representan una auditoría narrativa de las 28 operaciones declaradas. Queda pendiente un contrato de agregación/entrega de hallazgos explícito.

La CI conjunta anterior confirmó typecheck/build, suites de carpetas 2 y 3 e integración real; falló únicamente una prueba de Carpeta 1: su regex `/Map|Set|undefined/` coincide con el identificador textual `offsetMapModule` serializado. La corrección corresponde a Carpeta 1 y no se realizará desde esta carpeta.


### Integración descriptiva con hallazgos editoriales — 2026-11-30

Se añadió un caso E2E que conecta el productor real de Carpeta 2 `discoverReviewedDescriptiveReferences`, el adaptador DTO `adaptNarrativeDescriptiveReferences` y el conversor editorial `adaptNarrativeDescriptiveReferencesToEditorialFindings`. Cada frontera cruza JSON roundtrip. La prueba usa dos perfiles históricos que comparten la etiqueta aprobada «la viajera» y comprueba que el resultado es un hallazgo `candidate/unreviewed`, sin asignar identidad. La evidencia principal corresponde a la mención actual y las dos evidencias relacionadas conservan sus documentos y revisiones históricas como `approved-profile-source`. Comprueba además que ninguno de los tres textos se modifica.

No se registra como handler del executor: se trata de un pipeline de producción/conversión de hallazgos y requiere un contrato de agregación explícito antes de ser una operación independiente.

Estado CI observado antes de este nuevo commit: Carpeta 3 completa con éxito; integración 2→3 completa con éxito; la matriz 1→2→3 había pasado typecheck/build y las suites 2 y 3, pero falló la suite de Carpeta 1 en la prueba de serialización de perfiles. La nueva prueba aún requiere ejecución CI.


### Resultado CI confirmado para el puente descriptivo — 2026-11-30

El commit `049803fc49f4a2663df25f7306c9466d31430270` pasó CI de Carpeta 3 (typecheck, build y suite completa) y CI de integración 2→3 (typecheck/build de ambas áreas, suites de 2 y 3 y pruebas reales E2E). La matriz 1→2→3 también completó con éxito typecheck/build, suite de Carpeta 2, suite de Carpeta 3 y pruebas reales entre áreas. El job global queda en fallo por una sola prueba ajena a Carpeta 3: `1/tests/language-runtime-profile.test.mjs:145`, donde `/Map|Set|undefined/` coincide con la cadena `offsetMapModule` dentro del JSON. No se modificó Carpeta 1.


### Agregación explícita de hallazgos editoriales — 2026-11-30

Se implementó `src/editorial-finding-batch.ts` y se exportó desde el paquete. Los adaptadores de pronombres y referencias descriptivas ahora devuelven `status: complete | partial`, además de sus warnings y omissions.

El contrato `aggregateEditorialFindingBatches` recibe fuentes identificadas por `sourceId`, combina hallazgos ya producidos, conserva el estado y los diagnósticos de cada fuente, y devuelve estado global `partial` si alguna fuente fue parcial. Rechaza IDs de fuente repetidos, IDs de hallazgo repetidos, contratos incompletos y datos no JSON; clona y congela el resultado para no compartir referencias mutables. No deduplica por semejanza, no promueve estados de revisión y no reinterpreta evidencias: esas responsabilidades siguen en los adaptadores productores.

Se añadieron pruebas unitarias del agregador y una integración real Carpeta 2→Carpeta 3 que genera hallazgos pronominales y descriptivos, cruza JSON roundtrip y los agrega en un mismo lote. El agregador no se registra como handler del executor porque no constituye una operación literaria independiente. Validación CI pendiente para el commit de esta entrega.


### Validación CI del contrato de agregación — 2026-11-30

El primer typecheck detectó que el estado del reporte descriptivo permanecía como `unknown` en el objeto de retorno. Se corrigió el estrechamiento explícito después de la validación de runtime. Resultado posterior: CI Área 3 #46358612128 aprobado, con typecheck y **825/825 pruebas**; CI de integración 2→3 #46358612042 aprobado, con build/typecheck de ambas áreas, suites de Carpeta 2 y 3 e integración E2E.

La matriz 1→2→3 #46358612044 confirmó typecheck/build de las tres carpetas, pero volvió a fallar al ejecutar la suite de Carpeta 1. Las suites 2, 3 y la integración conjunta no llegaron a ejecutarse en esa matriz. No se altera Carpeta 1 desde aquí.


**Límite de recursos añadido:** la copia inmutable del lote impone 250.000 nodos y 16 MiB UTF-8 agregados. La prueba de exceso de bytes se añadió; está pendiente la ejecución CI del último commit.


### Revalidación del límite de 16 MiB — 2026-11-30

La primera prueba de tamaño excesivo no llegaba al límite UTF-8 porque su texto excedía antes el máximo del campo `impact`. Se corrigió la fixture para introducir el tamaño excesivo en un campo adicional del objeto serializado y probar realmente el clonador del lote.

CI Área 3 #46358902844: typecheck aprobado y **826/826 pruebas aprobadas**. CI 2→3 #46358902918: build/typecheck de ambas áreas, suites de ambas carpetas y E2E aprobados. Matriz 1→2→3 #46358902971: build/typecheck, suites de carpetas 2 y 3 e integración aprobados; la matriz se marca como fallo porque la suite de Carpeta 1 sigue fallando. El agregador y su límite UTF-8 quedan validados en CI.


### Lote editorial: limitaciones y adaptadores de personaje — 2026-11-30

El contrato de lote ahora preserva también `limitations` por fuente, de manera independiente de `warnings` y `omissions`. Es un campo opcional de entrada para mantener compatibilidad con fuentes anteriores; la salida siempre expone una lista congelada. La validación rechaza elementos vacíos o no textuales.

Se añadieron pruebas de composición para los adaptadores existentes de acciones y conocimiento de personajes. Ambos se ejecutan con informes anotados de prueba, se convierten en hallazgos editoriales candidatos y se agregan mediante JSON roundtrip. El lote conserva las limitaciones específicas de cada adaptador, evidencia exacta, estados `candidate/unreviewed` y advertencias para elementos no convertibles. No se atribuye esta prueba a un productor de Carpeta 2: estos dos auditores consumen anotaciones estructuradas y el repositorio no declara aquí un productor real de Carpeta 2 para esos dominios.


### Validación de CI — lote con limitaciones y adaptadores de personaje

CI Área 3 #46359316479 finalizó correctamente: typecheck, build y **830/830 pruebas** aprobadas. La integración 2→3 #46359316392 también finalizó correctamente: typecheck/build de ambas carpetas, pruebas de Carpeta 2 y Carpeta 3 y pruebas de integración real aprobadas.

La matriz 1→2→3 #46359316407 ya aprobó typecheck/build de las tres áreas; la suite de Carpeta 1 estaba en ejecución al registrar este estado. No se declara aún resultado global de esa matriz.


### Contrato de resultados completos/parciales de adaptadores de personajes — 2026-11-30

Se corrigió una pérdida de información en los cinco adaptadores editoriales de personajes: antes, las limitaciones del informe de auditoría de origen no se propagaban al resultado del adaptador. Ahora se validan (máximo 1.000 mensajes, cada uno no vacío y de hasta 2.000 caracteres) y se anexan a las limitaciones propias del adaptador.

Cada adaptador expone `status`. El resultado es `partial` si se omite al menos una señal/transición/elemento de revisión por no ser convertible; de lo contrario es `complete`. Las señales válidas siguen siendo `candidate/unreviewed`; este estado describe la cobertura de conversión, no confirma ni invalida el contenido narrativo. Se acotaron a 10.000 elementos las colecciones de señales y transiciones donde faltaba el límite.

La prueba de composición ahora reúne los cinco adaptadores: acciones, conocimiento, desarrollo, interacciones de conflicto y propagación de consecuencias. Verifica las cinco fuentes, limitaciones independientes, evidencia exacta y preservación del manuscrito. CI Área 3 #46359928770 aprobó typecheck/build y **835/835 pruebas**. Las matrices 2→3 y 1→2→3 del último commit permanecen pendientes al momento de esta anotación.


### Validación final de las tres áreas — CI 2026-11-30

Las tres matrices terminaron correctamente:

- Área 3 #46359928770: typecheck/build y 835/835 pruebas aprobadas.
- 2→3 #46359928767: Carpeta 2, 463/463; Carpeta 3, 835/835; E2E real, 12/12. Typecheck y build de ambas áreas aprobados.
- 1→2→3 #46359928837: Carpeta 1, 466/466; Carpeta 2, 463/463; Carpeta 3, 835/835; integración cruzada, 18/18. Typecheck y build de las tres áreas aprobados.

Las tres ejecuciones concluyeron en `success`. Esta validación corresponde al commit de código `f65063aa0e812ce2ddeb5e9a33cd13dcce903bff`; los commits posteriores de esta sección actualizan únicamente documentación.


### Extensión del contrato de estado a seis adaptadores más — 2026-11-30

Se aplicó la misma garantía de cobertura y preservación de limitaciones a los adaptadores de diálogo, objetivos/decisiones, memoria, motivación, agencia narrativa y relaciones. Los seis ahora exponen `status: complete | partial`, anexan las limitaciones del informe de origen a las propias y validan que la lista de limitaciones esté acotada. Se mantienen los límites de 10.000 entradas para las colecciones de conversión.

CI Área 3 #46360389708 aprobó typecheck/build y 841/841 pruebas. CI 2→3 #46360389691 aprobó typecheck/build, Carpeta 2 (463/463), Carpeta 3 (841/841) e integración E2E (12/12). La matriz 1→2→3 #46360389715 ya aprobó typecheck/build y las suites de Carpetas 1 y 2; Carpeta 3 y la integración cruzada seguían en ejecución al registrar este estado.


### Validación final de once adaptadores de personaje

La matriz 1→2→3 #46360389715 finalizó correctamente: typecheck/build de las tres áreas, Carpeta 1 466/466, Carpeta 2 463/463, Carpeta 3 841/841 e integración cruzada 18/18. La matriz 2→3 #46360389691 también terminó correctamente (463/463, 841/841 y E2E 12/12). Área 3 #46360389708: 841/841. Todas las matrices terminaron en `success`.

La validación de código corresponde al commit `b661162e36e3944e4d73ab18e549f89339dc5199`; los commits posteriores documentan el resultado.


### Cobertura de estado y limitaciones en diálogo — 2026-11-30

Se aplicó el contrato común complete/partial a dialogue-quality-finding-adapter y conversation-flow-finding-adapter. Ambos validan que report.limitations sea una lista acotada de mensajes, conservan las limitaciones de la auditoría fuente y marcan el resultado como parcial cuando omiten señales no convertibles. Las señales convertidas permanecen candidate/unreviewed; no se elevan a defectos confirmados ni se infiere intención, emoción o semántica del diálogo.

Validación:
- Área 3 CI #46362091335: typecheck/build aprobados; 845/845 pruebas.
- Integración 2→3 CI #46362091324: Carpeta 2 473/473, Carpeta 3 845/845, integración E2E 12/12; ejecución aprobada.
- Matriz 1→2→3 #46362091344: falla de typecheck en 1/src/language-candidate-evaluation.ts (acceso a metrics y warnings en la unión LanguageEvidenceResult). La falla está fuera de 3/; no se atribuye a estos adaptadores. La validación de Área 3 y de 2→3 sí está aprobada.
- Commit de código validado: 9a07b825433fb08ed14db8f6af50139ae1f4e3c8.


### Revalidación CI del snapshot actual — 2026-11-30

Se inspeccionaron las ejecuciones disparadas por el commit `9cc8feb298f661d0c202fc0f6f006de422726b13`:

- Área 3 CI #46362298987: typecheck, build y suite automatizada completados con `success`.
- Integración 2→3 CI #46362299099: typecheck/build de ambas áreas, suites de Carpetas 2 y 3 y pruebas E2E reales completados con `success`.
- Matriz 1→2→3 CI #46362298973: falla en el paso de typecheck/build antes de ejecutar suites. El error está en `1/src/language-candidate-evaluation.ts` (TS2339: `metrics` y `warnings` no están disponibles en todos los miembros de `LanguageEvidenceResult`). Es responsabilidad de Carpeta 1; Carpeta 3 no modifica ese archivo.

La validación verde de Área 3 confirma que las diez pruebas del adaptador de cronología están incluidas en la suite aprobada del snapshot actual. Esto no significa que el adaptador ya propague `status: complete/partial` y limitaciones de origen: esa mejora sigue pendiente junto con causalidad, exposición, ritmo, subtramas y preparación.


### Contrato uniforme de cobertura en seis adaptadores narrativos — 2026-11-30

Se extendió el contrato `status: complete | partial` a causalidad, exposición, ritmo, subtramas, preparación y cronología. Los seis adaptadores validan la lista de limitaciones del informe fuente (hasta 1.000 mensajes, cada uno no vacío y de hasta 2.000 caracteres), preservan esas limitaciones en el resultado y declaran `partial` si omiten señales no convertibles o si la auditoría fuente excluyó material ambiguo. El conteo de exclusiones respeta cada dominio: eventos y vínculos causales, bloques expositivos, escenas/beats de ritmo, eventos de subtrama, beats de preparación y eventos temporales.

Se centralizó la regla en `src/finding-adapter-contract.ts` y se añadieron tres pruebas por adaptador: omisión y propagación, rechazo de metadatos malformados y exclusión ambigua upstream. Los hallazgos siguen siendo candidatos no revisados; no se elevan a defectos confirmados ni se modifica el manuscrito. Validación CI pendiente para este conjunto de cambios.


### Cierre de validación del contrato de cobertura — 2026-11-30

El commit de código `c73ed600b245dd99cf9afa5300a362494c57701e` quedó validado en Área 3 CI #46362992327: typecheck/build y 863/863 pruebas aprobadas. La integración 2→3 #46362992436 también aprobó: Carpeta 2 473/473, Carpeta 3 863/863 y E2E 12/12. La suite de Área 3 incluye las 18 pruebas nuevas de cobertura (tres por cada uno de los seis adaptadores).

La matriz 1→2→3 #46362992448 compiló/typecheckó las tres áreas, aprobó Carpeta 2 (473/473), Carpeta 3 (863/863) y E2E (18/18), pero quedó en `failure` por una prueba de Carpeta 1: `1/tests/language-candidate-evaluation.test.mjs:110`, donde el fixture que agota su presupuesto interno esperaba `status=partial` y recibió `complete` (487/488 pruebas de Carpeta 1). No se modifica Carpeta 1 desde esta área; el fallo queda asignado a su propietario.


### Diagnósticos de adaptadores compatibles con el agregador editorial — 2026-11-30

Los seis adaptadores de causalidad, exposición, ritmo, subtramas, preparación y cronología ahora devuelven un contrato homogéneo con `status`, `findings`, `warnings`, `omissions` y `limitations`. Las omisiones informan tanto señales que el adaptador no pudo convertir como elementos ambiguos excluidos por la auditoría fuente. Se centralizó la generación y validación de estos diagnósticos en `finding-adapter-contract.ts` y se exportó el contrato desde `src/index.ts`. Esto permite pasar directamente sus resultados a `aggregateEditorialFindingBatches` sin descartar el estado parcial ni reconstruir diagnósticos fuera del adaptador.

Se ampliaron las pruebas de los seis adaptadores para verificar las advertencias y omisiones normalizadas. La validación CI de este cambio queda pendiente.


### Validación integral del contrato conectable al lote editorial — 2026-11-30

El snapshot de código `ad9c051e27273ceb6a91ab5889244cc44d103fd8` pasó las tres matrices de GitHub Actions:

- Área 3 CI #46363589461: typecheck/build y 863/863 pruebas aprobadas.
- Integración 2→3 CI #46363589473: Carpeta 2 473/473, Carpeta 3 863/863 y E2E 12/12 aprobadas.
- Integración 1→2→3 CI #46363589460: Carpeta 1 488/488, Carpeta 2 473/473, Carpeta 3 863/863 y E2E 18/18 aprobadas.

La primera ejecución intermedia detectó un error sintáctico transitorio en la interfaz de subtramas; se corrigió antes del snapshot validado. El commit `ad9c051e` es el que tiene las tres matrices verdes. Las salidas de los seis adaptadores ya cumplen la forma consumible por `aggregateEditorialFindingBatches`, preservando `status`, `warnings`, `omissions` y `limitations`.


### Corrección de capacidades públicas frente a operaciones reconocidas — 2026-11-30

Se corrigió una discrepancia del punto de entrada público: `literaryQualityAdapter.getCapabilities()` ya no anuncia los 28 identificadores reconocidos por el dispatcher como si todos tuvieran un handler integrado. Ahora devuelve únicamente las tres operaciones conectadas al registro snapshot-first: `text-quality`, `style-metrics` y `narrative-entity-recurrence`. `LITERARY_OPERATION_IDS` conserva los 28 nombres válidos para que un anfitrión pueda registrar handlers adicionales; la validación de identificadores conocidos no implica que el registro integrado ya los ejecute. Se añadió una prueba explícita para distinguir ambos conceptos. CI del nuevo cambio pendiente.


### Segundo handler narrativo integrado: recurrencia de afirmaciones — 2026-11-30

Se conectó `narrative-assertion-recurrence` al registro snapshot-first mediante `analyzeNarrativeAssertionRecurrence`. El handler exige un único snapshot exacto y un DTO narrativo explícito en `payload.assertionDiscovery`, con `status`, `references`, `warnings` y `omissions`. Reutiliza la validación de evidencias del analizador: cada rango debe coincidir con el proyecto, documento, revisión y fragmento exacto del snapshot. La configuración opcional `minOccurrences` se valida entre 2 y 10.000.

El handler preserva el estado parcial y las omisiones del productor, y también informa como parcial cuando la auditoría excluye referencias ambiguas. No extrae afirmaciones del texto ni inventa identidades o relaciones. Se amplió el registro/catálogo de capacidades ejecutables de tres a cuatro operaciones: `text-quality`, `style-metrics`, `narrative-entity-recurrence` y `narrative-assertion-recurrence`.

Pruebas del snapshot de código `7b6a5d82c39b99f2dec6d0c8186dd5e57e74667d`:
- Área 3 CI #46364616335: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3 CI #46364616290: Carpeta 2 473/473, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Integración 1→2→3 CI #46364616279: Carpeta 1 491/491, Carpeta 2 473/473, Carpeta 3 868/868 y E2E 18/18 aprobadas.

Pendiente: comprobar/implementar en Carpeta 2 el productor real del DTO `assertionDiscovery`. Hasta entonces, el handler está integrado y probado con DTO explícito de contrato, pero no se declara que la cadena productora completa esté conectada.


### Conexión real de `assertionDiscovery` desde Carpeta 2 — 2026-11-30

Se completó el productor de Carpeta 2 que faltaba para la operación `narrative-assertion-recurrence`: el handler `assertion-recurrence` publica `narrative.assertion-recurrence-candidates` con una entrada `assertionDiscovery` por documento. El DTO tiene el mismo contrato que consume Carpeta 3 y contiene estado, referencias, advertencias y omisiones. Las referencias incluyen identidad de proyecto/documento/revisión y evidencia textual exacta. El productor solo detecta oraciones repetidas literalmente; no intenta clasificar semánticamente hechos, eventos, paráfrasis ni contradicciones.

Prueba de integración 2→3 en commit `b83e2d7b3aac421faf5db29d873b811f9713c86e`: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas. La matriz completa 1→2→3 para ese commit seguía en curso al registrar esta entrada.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### E2E del productor `assertion-recurrence` — 2026-11-30

Se añadió cobertura de integración real entre el productor de Carpeta 2 y el handler integrado de Carpeta 3. La prueba ejecuta el productor sobre un snapshot, serializa y deserializa su salida JSON, crea el contexto narrativo y ejecuta `narrative-assertion-recurrence` mediante `createLiteraryOperationExecutor` y `createSnapshotLiteraryHandlerRegistry`. Verifica una recurrencia con dos ocurrencias y evidencia textual que coincide exactamente con offsets, documentId y revisión. El contenido fuente permanece intacto.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### Consumo del proveedor narrativo de Carpeta 2 — 2026-11-30

La E2E 2→3 ahora consume `provideNarrativeAssertionRecurrence` directamente como proveedor narrativo del executor literario. El anfitrión ya no construye manualmente el envelope ni el `assertionDiscovery`: Carpeta 2 entrega el sobre versionado y Carpeta 3 lo valida, clona como DTO inmutable y ejecuta su handler registrado. La prueba conserva un JSON roundtrip en el límite de intercambio. La E2E sigue verificando dos ocurrencias y evidencias vinculadas al snapshot. CI de este cambio pendiente.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.


### Consumo del proveedor narrativo unificado — 2026-11-30

La integración 2→3 añadió una segunda ruta completa a través del proveedor común: `narrative-entity-recurrence`. El anfitrión aporta un catálogo de entidades explícito en `options.entityCatalog`; Carpeta 2 produce `entityMentionDiscovery`, el envelope cruza JSON y Carpeta 3 ejecuta su handler registrado. La E2E comprueba dos menciones de una entidad y evidencia exacta contra el snapshot. La ruta de afirmaciones sigue usando `assertionDiscovery`. CI del cambio pendiente.


### CI final confirmado para el proveedor narrativo unificado — 2026-11-30

Commit validado `dfaa5a6cc70a4edb0a32c55f102729f371bc90f9`:
- Compilación y typecheck de las áreas 1, 2 y 3: aprobados.
- Carpeta 1: 513/513 pruebas aprobadas.
- Carpeta 2: 485/485 pruebas aprobadas.
- Carpeta 3: 868/868 pruebas aprobadas.
- Integración real global 1→2→3: 20/20 pruebas aprobadas.
- Workflow específico Carpeta 2→3: 485/485, 868/868 y 14/14 E2E aprobadas.
- Workflow Área 3: 868/868 pruebas aprobadas.

No quedan fallos en estas ejecuciones para el commit indicado. El proveedor común `provideNarrativeKnowledge` tiene pruebas para ambas operaciones, y las dos rutas están verificadas a través del executor de Carpeta 3. La función `provideNarrativeAssertionRecurrence` conserva compatibilidad y también valida la solicitud antes de decidir si aplica.


### 2026-11-30 — Primera capa de informes editoriales priorizados (LIT-015 parcial)

Se añadió `createPrioritizedEditorialReport` en `src/editorial-finding-report.ts`. El agregador editorial conserva `findingSources` para mantener el vínculo entre cada hallazgo y el adaptador productor. El informe organiza los hallazgos en bandas deterministas según la gravedad ya declarada, conserva estado de evidencia/revisión, impacto, explicación, recomendación existente y localizadores UTF-16 exactos.

**Límites explícitos:** no se calcula confianza numérica porque no existe calibración validada; no se generan alternativas; no se crea navegación visual; no se recalcula gravedad ni se confirman candidatos. LIT-015 queda parcial.

**Pruebas añadidas:** regresión de procedencia del lote y cinco pruebas de informe: prioridad, evidencia, recomendaciones, parcialidad/limitaciones, determinismo y rechazo de procedencia inválida. El resultado de CI/typecheck/build de este nuevo snapshot queda pendiente hasta que GitHub Actions termine.


### 2026-11-30 — Corrección de tipado y versionado del informe LIT-015

La primera ejecución del workflow 2→3 encontró dos errores TS2352/TS2379 en el nuevo módulo de informe: estrechamiento de tipos al validar DTOs y propiedades opcionales exactas. Se corrigió el acceso al hallazgo mediante el tipo público validado, manteniendo las comprobaciones de estructura.

También se elevó `EDITORIAL_FINDING_BATCH_VERSION` a 1.1.0 porque `findingSources` amplía el contrato de salida. El informe exige ahora esa versión explícita. Se añadió una prueba del versionado. El resultado de CI del commit correctivo queda pendiente.


### CI final de LIT-015 parcial — 2026-11-30

El commit de código correctivo `8a0d94a14ed0394775f1f6e647f6939335abd57b` pasó las validaciones:
- Área 3 #46367882289: typecheck/build y 875/875 pruebas.
- Integración 2→3 #46367882345: Área 2 485/485, Área 3 875/875 y E2E 14/14.
- Integración global 1→2→3 #46367882247: typecheck/build de las tres áreas, Área 1 513/513, Área 2 485/485, Área 3 875/875 y E2E 20/20.
Todos los workflows concluyeron correctamente. LIT-015 sigue parcial por los límites descritos; no se declara calibración de confianza ni alternativas editoriales.


### Continuidad de objetos — precedencia de destrucción sobre pérdida (2026-11-30)

Se corrigió una transición de estado que podía debilitar una destrucción ya registrada. En la versión 0.2.1, un evento posterior `lost` no reemplaza la causa `destroyed`; el objeto permanece no disponible hasta un evento explícito `repaired`. La recuperación `found` sigue siendo suficiente únicamente para una pérdida no precedida por destrucción.

Se añadieron dos regresiones para `destroyed → lost → found → used` y `destroyed → lost → used`. La primera debe conservar tanto la señal de reaparición como el uso posterior a destrucción; la segunda debe vincular el uso a la destrucción original. No se cambia la API del auditor ni se infieren hechos desde el texto.

**Archivos:** `src/narrative-object-continuity-audit.ts`, `tests/narrative-object-continuity-audit.test.mjs`, `package.json`, `docs/AUDITORIA_CONTINUIDAD_OBJETOS.md`, más esta documentación operativa.

**Validación:** cambios publicados en commits secuenciales; typecheck, build, suite completa e integraciones 2→3 / 1→2→3 quedan pendientes de ejecución CI del snapshot final. No se afirma que las pruebas hayan pasado hasta comprobar esos workflows.


### Validación CI — precedencia de destrucción sobre pérdida (snapshot 83d1e8a1, 2026-11-30)

- Área 3 #46490817130: **943/943 pruebas aprobadas**, typecheck y build correctos.
- Integración 2→3 #46490817172: workflow **success**; compilación/typecheck de ambas áreas, suites de Carpetas 2 y 3 y **21/21 E2E** aprobadas.
- Matriz global 1→2→3 #46490817074: workflow **success**; Área 1 **586/586**, Área 2 **534/534**, Área 3 **943/943** y E2E **21/21**, sin fallos ni pruebas omitidas.
- Las dos regresiones de precedencia de estado están incluidas en las 943 pruebas del Área 3.
- SHA validado: `83d1e8a1e04c57bf4f7507bf72996562f4639e33`.

La validación acredita el snapshot indicado. Los commits documentales posteriores deben conservar la misma suite y se vuelven a comprobar mediante CI cuando corresponda.


### Auditoría de memoria — no inferir ausencia de formación (2026-11-30)

Se corrigió `character-memory-audit`: si el lote no contiene ningún evento `formed`, no se genera `memory-used-before-formation`. La señal requiere una primera formación ordenada posterior al uso y se suprime si una formación empatada pudo ocurrir antes o en el mismo orden. La ausencia de evidencia de formación no equivale a evidencia de inexistencia del recuerdo.

Se añadieron dos pruebas de regresión: uso sin ningún evento de formación y formación empatada anterior al uso con otra formación posterior. Se conserva la detección del uso anterior a una formación posterior inequívoca. Documentación actualizada en `docs/AUDITORIA_MEMORIA_PERSONAJES.md`.

**Validación pendiente:** typecheck, build, suite de Área 3, integración 2→3 y contratos globales 1→2→3 del nuevo snapshot. No se anticipa resultado de CI.


### 2026-11-30 — Continuidad del conocimiento tras el olvido (versión 0.2.1)

- **Objetivo:** completar el tratamiento del evento `forgotten` ya presente en el contrato de conocimiento.
- **Problema detectado:** el auditor aceptaba eventos de olvido, pero no evaluaba el uso posterior de información olvidada; el evento quedaba sin efecto sobre la progresión.
- **Decisión técnica:** emitir `relied-on-after-forgetting` solo cuando existe olvido ordenado, uso posterior `relied-on` y no hay readquisición ni evento empatado intermedio que impida establecer precedencia. Una adquisición posterior restablece el estado anotado.
- **Archivos modificados:** `src/character-knowledge-audit.ts`, `src/character-knowledge-finding-adapter.ts`, `tests/character-knowledge-audit.test.mjs`, `tests/character-knowledge-finding-adapter.test.mjs`, `docs/AUDITORIA_CONOCIMIENTO_PERSONAJES.md`.
- **Pruebas añadidas:** olvido seguido de uso; readquisición antes del uso; evento empatado que impide inferencia; adaptación editorial con ambas evidencias y rechazo de evidencia relacionada ausente.
- **Límites:** la señal no afirma error psicológico ni impide que el autor describa una recuperación espontánea; requiere anotación explícita de adquisición para restablecer el estado en este contrato.
- **Validación real:** Área 3 aprobada en CI (typecheck, build y 956/956 pruebas; 0 fallos, 0 omitidas). Integración 2→3 y global 1→2→3 ejecutaron 956/956 pruebas de Área 3 y 15/15 o 21/21 E2E, respectivamente, pero ambos workflows terminaron fallando por una prueba ajena en Carpeta 2: `2/tests/entity-mentions.test.mjs`, que espera una lista de capabilities sin `narrative-object-event-review.explicit-decision-gated`, presente en la salida actual. No se modificó Carpeta 2 por ser área propietaria. Logs: Área 3 https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493012346; 2→3 https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493012212; global https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493012330.
- **Compatibilidad:** cambio aditivo en razones del reporte; no cambia los campos requeridos de entrada ni el contrato general de integración.


### 2026-11-30 — Procedencia de información entre personajes (versión 0.3.0)

- **Objetivo:** auditar transmisiones de información cuando la fuente identifica expresamente al personaje comunicador.
- **Problema detectado:** el contrato ya aceptaba `sourceId`, pero no contrastaba la adquisición del destinatario con la adquisición registrada por la fuente.
- **Decisión técnica:** generar `acquired-before-source-knew` solo si el destinatario adquiere la misma identidad de conocimiento y línea temporal antes de la primera adquisición registrada de la fuente. No se infiere desconocimiento cuando faltan eventos de la fuente.
- **Archivos modificados:** `src/character-knowledge-audit.ts`, `src/character-knowledge-finding-adapter.ts`, `tests/character-knowledge-audit.test.mjs`, `tests/character-knowledge-finding-adapter.test.mjs`, `docs/AUDITORIA_CONOCIMIENTO_PERSONAJES.md`.
- **Pruebas añadidas:** transmisión anterior a la adquisición de la fuente; ausencia de eventos de fuente; adquisición previa o empatada; separación por identidad de conocimiento y línea temporal; conversión editorial que exige fuente y evidencia relacionada.
- **Límites:** la señal puede deberse a una fuente indirecta, conocimiento anterior al fragmento o anotación incompleta. No afirma imposibilidad de transmisión ni deduce secretos no registrados.
- **Validación:** pendiente de CI para typecheck, build, suite Área 3 e integraciones 2→3 y 1→2→3.
- **Compatibilidad:** ampliación aditiva de razones de revisión y metadatos de evidencia; no modifica la estructura de integración general.
\n\n### 2026-11-30 — Integridad de cronología en diálogos y revelaciones (versión 0.2.0)\n\n- **Hallazgo:** la auditoría trataba una pregunta y su respuesta con el mismo `chronologyOrder` como si la respuesta precediera a la pregunta. También admitía órdenes negativos y podía no detectar IDs duplicados cuando una de las intervenciones era ambigua.\n- **Cambios:** `character-dialogue-audit.ts` 0.2.0 exige orden seguro no negativo, valida `utteranceId` en todo el lote y distingue `answer-question-order-unresolved` de `answer-precedes-question`. La validación de participantes se mantiene independiente del orden.\n- **Adaptador:** `character-dialogue-finding-adapter.ts` 0.2.0 convierte el empate en señal informativa de continuidad temporal con evidencia de ambas intervenciones.\n- **Pruebas:** empate cronológico, orden negativo, colisión de ID ambiguo/respaldado y conversión editorial del nuevo motivo.\n- **Límites:** no se infiere el punto de vista del lector ni se interpreta una revelación como error; `not-yet-known` puede describir precisamente una revelación intencional. El productor de anotaciones y la integración upstream siguen pendientes.\n- **Validación:** pendiente de CI para typecheck, build, suite Área 3 e integraciones.\n

## Validación de la corrección de cronología de diálogos — snapshot `e3e04e5fc2f94d6217deca2ceed609818f462b9f`

- Área 3 #46494638476: **success**, typecheck y build correctos, **958/958 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46494638502: **success**.
- Matriz global 1→2→3 #46494638480: seguía en ejecución al registrar esta evidencia; no se declara aprobada.
- Los commits posteriores solo ajustaron la expectativa de una prueba y el nombre descriptivo de esa prueba; dispararon nuevas ejecuciones para el snapshot actualizado.


### 2026-11-30 — Auditoría explícita de perspectivas y revelaciones (versión 0.1.0)

- **Nuevo consumidor:** `narrative-perspective-audit.ts` representa por separado lector, narrador y personaje; consume actos explícitos `concealed`, `hinted`, `revealed` y `referenced` por identidad informativa y línea temporal.
- **Regla de estado:** una pista no revela; solo una ocultación explícita establece estado oculto; una referencia posterior durante ese estado genera señal candidata. La ausencia de eventos no prueba desconocimiento.
- **Cronología:** los empates entre ocultación/referencia o revelación/referencia no permiten inferir precedencia; ocultación y revelación empatadas dejan el estado indeterminado. Se conservan todas las primeras revelaciones empatadas.
- **Adaptador:** `narrative-perspective-finding-adapter.ts` convierte únicamente señales con evidencia exacta de referencia y ocultación en hallazgos `candidate/unreviewed`, severidad informativa.
- **Pruebas:** perspectivas independientes; pistas; secuencias ocultar/revelar; información y timelines aislados; empates; ambigüedad; IDs duplicados; evidencia exacta; salida inmutable; adaptación editorial y no promoción a coherencia global.
- **Responsabilidades:** no duplica la progresión de conocimiento de personajes ni la auditoría de diálogo. El productor upstream de perspectivas y la integración de extremo a extremo quedan pendientes en su área responsable.
- **Validación:** CI del snapshot de código y pruebas pendiente de confirmación.


## Validación de auditoría de perspectivas — snapshot `27ab0efa872eb61b9d4ce43db9c9569b69ee7c7e`

- Área 3 #46496057523: **success**, TypeScript y build correctos, **979/979 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46496057292: **success**.
- Integración global 1→2→3 #46496057095: **success**.
- La señal de referencia durante ocultación explícita mantiene severidad informativa y evidencia de ambos eventos; no se promueve automáticamente a error ni a observación global confirmada.


## Validación final de auditoría de perspectivas — snapshot `c8e52f1532c737f5c6ff7cba795c1854295166cc`

- Área 3 #46496494964: **success**, typecheck/build correctos, **980/980 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46496494760: **success**.
- Integración global 1→2→3 #46496494807: **success**.
- El contador de eventos no ordenables cuenta IDs únicos y los empates no se convierten en precedencias inventadas.
- **Siguiente dependencia:** el productor de Área 2 debe emitir el contrato tipado de perspectiva/revelación descrito en `AUDITORIA_PERSPECTIVAS_NARRATIVAS.md`. Carpeta 3 permanece como consumidora y no modifica la extracción upstream.


### Inventario de dependencias de perspectivas upstream

- Se revisaron los contratos de Área 2: el adaptador de participantes conversacionales aporta hablante/destinatario y pronombres no resueltos, pero no identidad de secreto, POV, lector, focalización del narrador ni secuencia de ocultación/revelación.
- El proveedor narrativo actual publica recurrencia de entidades/afirmaciones, eventos de objetos y relaciones de acción; no publica eventos de perspectiva.
- Se documentó que `narrator-reported` no equivale a perspectiva del narrador. No se añadió una conversión heurística ni se modificó Área 2.
- La integración queda condicionada a un productor tipado explícito de perspectivas/revelaciones.


### 2026-11-30 — Puente de procedencia para perspectivas narrativas (versión 0.1.0)

- Se inspeccionaron en solo lectura los productores de Área 2 `narrative-information-exposure-discovery.ts` y `narrative-information-concealment-discovery.ts`.
- Se comprobó que exposición declara expresamente `readerKnowledge: not-established` y `focalization: unresolved`; ocultación declara `deceptionEstablished: false` e `intentEstablished: false`. No se convierten esas señales en conocimiento/revelación/engaño confirmados.
- Se añadió `narrative-perspective-source-adapter.ts`, que vincula DTOs serializables de esos candidatos con anotaciones explícitas de perspectiva, secreto, timeline, cronología y evento, preservando evidencia y estados.
- Se añadieron 9 pruebas de contrato: adaptación, orden diegético explícito, exclusión de ambiguos, candidatos huérfanos, evidencia fuera de rango, snapshots ajenos, IDs duplicados, estados ambiguos y salida inmutable.
- Se exportó el adaptador desde el índice público. No se modificó código de Área 2.
- Validación CI de este bloque: pendiente.


### Proyección explícita de candidatos de Área 2

- Se añadieron `adaptInformationExposureCandidate` y `adaptInformationConcealmentCandidate` para normalizar las formas públicas observadas de ambos descubridores sin imports cruzados.
- Las pruebas verifican que la exposición no se convierte en conocimiento del lector y que una señal de ocultación no confirma engaño ni intención.
- Se añadió validación de `reviewStatus: candidate` y se conserva la obligación de anotar perspectiva, identidad informativa y cronología explícitas.
- Suite del bloque ampliada a 12 pruebas de puente; CI del snapshot final pendiente.


## Validación CI del puente de perspectivas — snapshot `a3dd9ddf3057d4ee3750851dac5cba578c29636f`

- Área 3 #46498243267: **success**, typecheck/build correctos, **992/992 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46498243311: **success**, Área 2 546/546, Área 3 992/992, integración 15/15.
- Integración global 1→2→3 #46498243324: **success**, Área 1 611/611, Área 2 546/546, Área 3 992/992, E2E 21/21.
- Los normalizadores de candidatos upstream conservan la incertidumbre declarada por Área 2; la cronología y perspectiva solo se incorporan por anotación explícita.


### 2026-11-30 — Adaptador editorial de hilos abiertos upstream (0.1.0)

- Se revisó el productor anfitrión `narrative-open-thread-audit.ts`: ya agrupa promesas, preguntas, conflictos, amenazas, compromisos, objetos y misterios con evidencias por rol.
- Para evitar duplicación, Carpeta 3 no añade otro descubridor ni altera el productor; incorpora `narrative-open-thread-finding-adapter.ts`, que transforma evaluaciones upstream en candidatos de la taxonomía editorial.
- Se preservan los cinco estados de origen mediante mapeos conservadores; todos los resultados permanecen `candidate/unreviewed`.
- El adaptador valida snapshot exacto, revisión, offsets, extractos, estado stale, identidad de hilo, límites y truncamiento; incorpora projectId únicamente después de verificar evidencia.
- Se añadieron 12 pruebas de estados, evidencias por rol, snapshot, stale, límite, truncamiento, duplicación, inmutabilidad y no promoción global.
- Se documentó el límite de propiedad y la secuencia de integración en `docs/INTEGRACION_HILOS_ABIERTOS_UPSTREAM.md`.
- No se modificó código anfitrión ni las carpetas 1 y 2.
- CI de este bloque: pendiente.


## Validación CI del adaptador de hilos abiertos — snapshot de código `82c06f2133f54f2a6d01efd55bed335507f09f1f`

- Área 3 #46500572172: **success**; typecheck/build y **1.004/1.004 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46500572128: **success**; Área 2 546/546, Área 3 1.004/1.004 y 15/15 pruebas de integración.
- Integración global 1→2→3 #46500572220: **success**; Área 1 611/611, Área 2 546/546, Área 3 1.004/1.004 y E2E 21/21.
- La primera ejecución detectó tres errores TS7006/TS7053 en la validación del DTO. Se tiparon explícitamente las colecciones y el estado indexado; el snapshot corregido superó typecheck, build y las tres integraciones.


## Nota de CI posterior a la actualización documental — `fcbd1819508ebb4fb3f9aec83c0b3e351d6dce29`

La ejecución sobre el HEAD documental volvió a validar Carpeta 3 y las pruebas específicas de integración, pero los workflows anfitriones reportaron fallos preexistentes/externos al cambio de Carpeta 3 en cinco pruebas de la suite unitaria de Carpeta 2:

- Área 3 #46500824132: **success**; typecheck/build y 1.004/1.004 pruebas.
- Integración 2→3 #46500824653: **failure global** por Área 2 550/555; las pruebas de Carpeta 3 (1.004/1.004) y las pruebas de integración real 2→3 (15/15) sí finalizaron correctamente.
- Integración global #46500824220: **failure global** por la misma suite de Carpeta 2; Carpeta 1 611/611, Carpeta 3 1.004/1.004 y E2E 21/21 finalizaron correctamente.
- Las cinco pruebas fallidas de Área 2 se concentran en `2/tests/built-in-handlers.test.mjs` y comparan resultados de revisión de eventos de objetos; el registro muestra discrepancias de prototipo de objeto y de estado `partial/failed`. La ejecución integral anterior sobre el snapshot de código `82c06f2` sí había aprobado Área 2 546/546, Carpeta 3 1.004/1.004 y E2E 21/21.
- No se modificó Área 2: la corrección de esos cinco tests corresponde a su área propietaria. No se declara verde el CI global del HEAD documental.


## 2026-11-30 — Handler explícito de auditoría de perspectivas

- Implementado narrative-perspective-audit en el dispatcher y el registro snapshot-first.
- Consume el snapshot exacto y options.events de la solicitud explícita.
- Las anotaciones ambiguas y los empates cronológicos producen resultado partial; no se deduce orden, conocimiento ni intención.
- Cuatro pruebas nuevas de ejecución mediante el executor.
- Validación CI posterior a este commit pendiente; no se declara typecheck, build ni suite aprobados.
- Límite: Carpeta 2 aún no publica el productor tipado requerido; no se realiza extracción automática.


## 2026-11-30 — Operación ejecutable de hilos narrativos abiertos

- Implementada `narrative-open-thread-findings` en el dispatcher y el registro snapshot-first.
- Reutiliza `narrative-open-thread-finding-adapter.ts`; no duplica descubrimiento ni agrupación de promesas/misterios.
- Consume un informe upstream explícito en `options.report`, valida evidencia contra el snapshot exacto y mantiene hallazgos como candidatos no revisados.
- Propaga `limit-reached` y evaluaciones omitidas como resultado parcial.
- Cuatro pruebas nuevas mediante el executor; CI de este commit pendiente.
- Límite: el proveedor público de Carpeta 2 no expone todavía un campo de hilos abiertos; no se simula esa integración.


## Corrección de expectativas de catálogo tras CI — 2026-11-30

- El primer CI del handler de hilos ejecutó correctamente TypeScript/typecheck, pero falló 3 pruebas antiguas que mantenían una lista fija de capacidades y un total de IDs anterior.
- Los tres fallos estaban en `literary-quality-adapter.test.mjs` (dos expectativas) y `text-quality.test.mjs` (una expectativa); no fueron fallos de compilación ni errores del nuevo handler.
- Se actualizaron las expectativas para incluir `narrative-perspective-audit` y `narrative-open-thread-findings`, y el total de IDs reconocidos pasó de 28 a 29.
- Reejecución CI pendiente; no se declara suite aprobada.


### Ajuste final de contador de operaciones — 2026-11-30

La segunda ejecución confirmó que las listas de capacidades ya estaban corregidas y detectó una única expectativa numérica restante: el catálogo tiene 30 IDs reconocidos (28 anteriores más las dos operaciones recientes de perspectivas e hilos). Se actualizó la prueba de 29 a 30. Typecheck volvió a pasar; suite e integraciones requieren la nueva ejecución.


### Validación Área 3 — snapshot `18f839413bde2019cae00a0308ce1177f652120d`

- Workflow Área 3 #46502907879: **success**; typecheck/build y **1.012/1.012 pruebas**, 0 fallos.
- Los workflows de integración anteriores del snapshot `c178fd65` fallaron únicamente por la expectativa obsoleta del contador (esperaba 29, el catálogo contiene 30); las suites de Área 1, Área 2 y E2E finalizaron sin fallos.
- Se añade comprobación de cancelación del executor al inicio del handler de hilos antes de adaptar el informe. Se dispara una nueva matriz de integración para el snapshot de código actualizado.


## Validación CI del handler de hilos abiertos — 2026-11-30

- Commit de código: `208a3eff23c38c0ca071acb288d39f03a58490d8`.
- Área 3 #46503173661: **success**, typecheck/build y **1.012/1.012 pruebas**, 0 fallos.
- Integración Área 2→3 #46503173682: **success**, Área 2 **555/555**, Área 3 **1.012/1.012** y pruebas específicas de integración **15/15**.
- Matriz global 1→2→3 #46502907949: **success** sobre el snapshot de código inmediatamente anterior `18f839413bde2019cae00a0308ce1177f652120d`: Área 1 **631/631**, Área 2 **555/555**, Área 3 **1.012/1.012** y E2E **21/21**.
- El último commit posterior añade únicamente la comprobación de cancelación del executor al handler; su CI Área 3 y 2→3 también quedó aprobada. La matriz global no se volvió a disparar para ese cambio puntual.
- Se corrigieron dos tandas de expectativas antiguas de catálogo detectadas por CI antes de alcanzar verde; no se ocultaron los fallos iniciales.


## 2026-11-30 — Informe editorial conectado al executor

- Añadida la operación `editorial-prioritized-report` al dispatcher y al registro snapshot-first.
- Conecta `aggregateEditorialFindingBatches` con `createPrioritizedEditorialReport`.
- Consume exclusivamente resultados explícitos en `options.sources`; no ejecuta analizadores ni inventa resultados.
- Conserva procedencia y diagnósticos por fuente, y propaga `partial`.
- Añadidas cuatro pruebas del handler, incluidos duplicados, ausencia de DTO y cancelación.
- Total de IDs reconocidos: 31; capacidades integradas en el registro: 7.
- CI del nuevo snapshot pendiente.


## Validación de la operación de informe priorizado — 2026-11-30

Commit funcional: `95a59969d6a7424e4f1dca8f444d46caabce51a9`.

- Área 3: workflow #46504083348 **success**, typecheck/build y **1.016/1.016** pruebas.
- Área 2→3: workflow #46504083131 **success**, Área 2 **555/555**, Área 3 **1.016/1.016**, integración **15/15**.
- Global 1→2→3: workflow #46504083018 **success**, Área 1 **659/659**, Área 2 **555/555**, Área 3 **1.016/1.016**, E2E **21/21**.
- La capacidad se registra en el catálogo público integrado. Su entrada sigue siendo una lista explícita de resultados; no afirma ejecución automática de todos los analizadores.


## 2026-11-30 — Orquestación explícita inicial de fuentes editoriales

**Estado:** implementada sin validar por CI.

- Nueva operación `editorial-analysis-workflow`, registrada en el catálogo de solicitudes y en el registro snapshot-first.
- Ejecuta únicamente las fuentes incluidas por el anfitrión en `options.sourceRequests`; no inicia análisis autónomos.
- Primeras fuentes conectadas: `narrative-perspective-audit` → adaptador editorial de perspectivas y `narrative-open-thread-findings` → adaptador de hilos abiertos.
- Compone `EditorialFindingBatch` y `PrioritizedEditorialReport` con procedencia, evidencia, limitaciones, warnings, omissions y estado partial preservados.
- Rechaza fuentes/operaciones no admitidas, IDs duplicados y solicitudes fuera del límite de una fuente por tipo.
- Pruebas añadidas para ejecución combinada, evidencia UTF-16, parcialidad, rechazo y cancelación.
- **No verificado todavía:** typecheck, build, suite completa y matrices CI del nuevo commit. No se declara validación.
- **Límite:** text-quality, style-metrics, recurrencia de entidades/afirmaciones y los demás auditores no se conectan aún a este workflow; requieren adaptadores editoriales con semántica explícita antes de incluirse.
- Próximo paso: ampliar fuentes editoriales con adapters tipados y pruebas, después de validar este snapshot.


## Corrección de expectativas de catálogo — 2026-11-30

- La primera CI del workflow editorial confirmó typecheck correcto y ejecutó 1.020 pruebas: 1.017 aprobadas y 3 fallidas.
- Las tres fallas eran expectativas obsoletas del catálogo en `literary-quality-adapter.test.mjs` (lista de capacidades y total 31) y `text-quality.test.mjs` (lista de capacidades). No hubo fallos en las cuatro pruebas nuevas de `editorial-analysis-workflow`.
- Se actualizaron las dos listas de capacidades para incluir `editorial-analysis-workflow` y el total de IDs a 32.
- La suite y las integraciones requieren nueva ejecución sobre el commit corregido; no se declara aún validación satisfactoria.


## Validación CI — commit funcional `8695ef883d883aabe20c63063262d3614bfd14cd` — 2026-11-30

- Área 3 #46506126775: **success**; typecheck/build y **1.020/1.020 pruebas**, 0 fallos.
- Integración Área 2→3 #46506126770: **success**; Área 2 **562/562**, Área 3 **1.020/1.020**, integración **15/15**.
- Integración global 1→2→3 #46506127145: **success**; Área 1 **659/659**, Área 2 **562/562**, Área 3 **1.020/1.020**, E2E **21/21**.
- Typecheck y build de las tres áreas aprobaron. La integración global confirma el contrato compartido y el flujo E2E en este snapshot.
- La primera ejecución falló por tres expectativas antiguas del catálogo; tras actualizar las listas y el contador a 32, las tres puertas quedaron verdes.
- **Estado de esta entrega:** implementada y validada en el commit funcional indicado. El commit documental posterior no modifica código.


## 2026-11-30 — Ampliación del workflow editorial con cronología

- [x] Incorporar `narrative-timeline-audit` como tercera fuente explícita del workflow.
- [x] Reutilizar `auditNarrativeTimeline` y `adaptNarrativeTimelineReportToEditorialFindings`; no duplicar extracción temporal.
- [x] Validar evidencia mediante los contratos existentes y mantener hallazgos candidate/unreviewed.
- [x] Propagar eventos ambiguos como cobertura parcial con omisiones explícitas.
- [x] Añadir pruebas de integración para inversión temporal y ambigüedad.
- [ ] Ejecutar typecheck, build y suite completa en CI sobre el snapshot de esta entrega.
- [ ] Confirmar integraciones 2→3 y 1→2→3 sobre el mismo snapshot.
- **Límite:** el workflow admite ahora hasta tres fuentes explícitas. No convierte el análisis temporal en contradicción ni infiere cronología sin anotaciones de origen.

- Commit funcional publicado: `170f203a92b6f35675e81271601cf0b4a2dc797e`; CI Área 3 #46507509602 y 2→3 #46507509609 en curso/cola al momento del registro. Validación pendiente de resultado final.


## Validación CI — workflow editorial con cronología — 2026-11-30

- [x] Typecheck y build de Área 3 aprobados.
- [x] Suite Área 3: **1.022/1.022 pruebas**, 0 fallos, workflow #46507619609.
- [x] Integración Área 2→3: Área 2 **562/562**, Área 3 **1.022/1.022**, E2E **15/15**, workflow #46507619913.
- [x] Integración global 1→2→3: Área 1 **662/662**, Área 2 **562/562**, Área 3 **1.022/1.022**, E2E **21/21**, workflow #46507619617.
- **Snapshot validado:** `3fe28eccd604e2e629a3b2a4d4e3ffb626cf0ba9`.
- **Nota de corrección:** la primera ejecución del test nuevo falló por comprobar `limitations` cuando la mención a flashback está en `recommendation`. Se corrigió la expectativa para comprobar el campo correcto y se repitieron las tres puertas; el snapshot corregido quedó verde.


## 2026-11-30 — Integración de referencias pronominales y descriptivas en el workflow editorial

- **Estado:** implementación preparada; CI del snapshot pendiente.
- El workflow admite dos fuentes adicionales explícitas: `narrative-pronoun-reference-findings` y `narrative-descriptive-reference-findings`.
- Se reutilizan `adaptNarrativePronounAntecedents` + `adaptPronounAntecedentReportToEditorialFindings`, y `adaptNarrativeDescriptiveReferences` + `adaptNarrativeDescriptiveReferencesToEditorialFindings`.
- La fuente descriptiva exige `options.sourceSnapshots` para verificar las evidencias históricas de perfiles aprobados; no se asume que el snapshot actual sustituya revisiones históricas.
- El máximo del workflow pasa de tres a cinco fuentes explícitas. No se agregan handlers públicos nuevos ni se amplía la lista de capacidades globales: ambas son fuentes internas del workflow.
- Pruebas añadidas: integración de ambigüedad pronominal con evidencia completa; referencias descriptivas con dos perfiles históricos; rechazo cuando falta un snapshot histórico; propagación de cobertura parcial del productor pronominal.
- Todos los resultados permanecen `candidate/unreviewed`; no se confirma correferencia ni identidad descriptiva.
- **Límite:** el host debe pasar explícitamente los DTOs de descubrimiento y los snapshots históricos en las opciones de cada fuente. No se activa ningún descubridor automáticamente.

## 2026-11-30 — Conexión de causalidad anotada al workflow editorial

- Se incorporó `narrative-causality-findings` como sexta fuente interna permitida en `editorial-analysis-workflow`.
- Reutiliza el auditor causal y su adaptador editorial existentes; no duplica descubrimiento ni agrega IDs al catálogo público.
- Exige `coverage`, `events` y `links` explícitos y valida evidencia contra el snapshot exacto.
- Los hallazgos permanecen `candidate/unreviewed`; correlación y causalidad se mantienen separadas.
- La ambigüedad se propaga como parcialidad y omisiones. Tres pruebas nuevas cubren éxito, parcialidad y rechazo de entrada incompleta.
- Límite: no existe transporte automático de DTO causal desde Carpeta 2; el host debe proporcionar anotaciones tipadas. CI pendiente.

## Validación CI — workflow causal explícito — commit funcional d0236087aa76fe46d119d8c7b271789d8abb47cf

- Área 3 #46511713264: **success**; typecheck/build y **1.030/1.030 pruebas**, 0 fallos.
- Integración Área 2→3 #46511713272: **success**; Área 2 **574/574**, Área 3 **1.030/1.030** e integración **15/15**.
- Integración global #46511713045: **failure externo al alcance de Área 3**. Typecheck/build de las tres áreas completados; Área 2 **574/574**, Área 3 **1.030/1.030** y E2E **21/21**. Área 1 falló en dos expectativas de mensajes: `1/tests/language-catalog.test.mjs:218` (espera la frase “no se afirma validez IANA”) y `1/tests/language-segmenter.test.mjs:104` (espera “exclusivamente privada”). No se modificó Área 1 por la regla de propiedad de carpeta.
- **Resultado:** la capacidad causal y la integración 2→3 están validadas; la matriz global queda parcialmente bloqueada por dos pruebas ajenas. No se presenta el workflow integral como verde.

## 2026-11-30 — Integración de progresión de relaciones de personajes

- Se añadió `character-relationship-findings` como séptima fuente explícita del workflow editorial.
- Reutiliza `auditCharacterRelationshipProgression` y `adaptCharacterRelationshipReportToEditorialFindings`.
- Exige eventos tipados con IDs, relación, perspectiva, línea temporal, orden, clasificación y evidencia exacta.
- Ambigüedad, empates temporales y omisiones del adaptador producen cobertura parcial.
- Las perspectivas no se fusionan ni se asume reciprocidad; los hallazgos siguen `candidate/unreviewed`.
- Tres pruebas nuevas cubren transición válida, ambigüedad y entrada malformada.
- El host aporta eventos explícitos; no existe un productor Área 2 conectado automáticamente.

## Validación CI — relaciones de personajes — commit funcional 693e70b711e0ab1622d70e31840340cb6ac19d3d

- Área 3 #46514810438: **success**; typecheck/build y **1.033/1.033 pruebas**, 0 fallos.
- Integración Área 2→3 #46514810543: **success**; Área 2 **587/587**, Área 3 **1.033/1.033**, integración real **15/15**.
- Integración global #46514810462: **success**; Área 1 **687/687**, Área 2 **587/587**, Área 3 **1.033/1.033**, E2E **21/21**. Typecheck/build de las tres áreas aprobados.
- El avance queda validado en el commit funcional indicado. Los productores upstream de relaciones siguen sin conexión automática; el host debe enviar eventos explícitos.


## 2026-11-30 — Operación snapshot-first de coherencia narrativa global

- Se conectó `narrative-global-coherence-audit` al registro de handlers ejecutables.
- Reutiliza `auditNarrativeGlobalCoherence`; no duplica análisis ni crea enlaces por inferencia.
- Exige `options.observations` y `options.links` explícitos y evidencia exacta del snapshot.
- Las observaciones/enlaces ambiguos se excluyen y producen estado parcial; los enlaces desconocidos se conservan como señales de integridad.
- Una contradicción solo se informa mediante relación explícita `contradicts` entre observaciones `supported`.
- Tres pruebas nuevas cubren contradicción explícita, parcialidad y entrada incompleta.
- Se amplió el catálogo de capacidades ejecutables de ocho a nueve; el total de IDs reconocidos por el dispatcher no cambia (32).
- Límite: no existe todavía transporte automático desde Área 2 de observaciones y enlaces globales versionados. El anfitrión debe proporcionarlos.
- CI del nuevo snapshot: pendiente de ejecución; no se declara validación hasta revisar workflows.


## Validación CI — coherencia narrativa global — commit funcional `9efa7484b3b171b74f6f32acd687d78e280ac021`

- Área 3 #46520879992: **success**; typecheck/build y **1.036/1.036 pruebas**, 0 fallos.
- Integración Área 2→3 #46520880070: **success**; Área 2 **587/587**, Área 3 **1.036/1.036**, integración específica **15/15**.
- Integración global #46520880010: **success**; Área 1 **710/710**, Área 2 **587/587**, Área 3 **1.036/1.036**, E2E **21/21**. Typecheck/build de las tres áreas aprobados.
- Las tres puertas quedaron verdes sobre el commit funcional indicado. Esta validación corresponde a ese snapshot; no implica que commits posteriores de otras áreas hayan repetido la matriz.


## Nota de matriz global posterior — 2026-11-30

La validación funcional del commit 9efa7484 permanece verde en sus tres workflows. Una ejecución posterior sobre el commit documental e5dbdb24 (workflow global #46521430818) falló fuera de Carpeta 3, en 1/tests/format-capability-matrix.test.mjs:79: la aserción de Área 1 compara con una expresión regular sensible a mayúsculas (/no existe una firma binaria fiable/u) mientras el mensaje comienza con "No existe...". Área 3 volvió a aprobar 1.036/1.036 y la integración 2→3 aprobó 587/587 + 1.036/1.036 + 15/15. El commit posterior de Área 1 #46521507984 conserva el fallo de esa misma aserción. No se modifica Área 1 por la regla de propiedad; la matriz global del HEAD posterior queda pendiente de que su responsable corrija y repita la prueba.


## Recuperación de matriz global posterior — 2026-11-30

Tras las correcciones de pruebas de ING-001A en Área 1, la matriz volvió a quedar verde en el snapshot funcional/documental `2946e745e15fb6b8474e20464ca913b4b1a3cae6`:
- Área 3 #46521902056: **success**, typecheck/build y 1.036/1.036 pruebas.
- Área 2→3 #46521902112: **success**, Área 2 587/587, Área 3 1.036/1.036, integración 15/15.
- Global #46521902057: **success**, Área 1 745/745, Área 2 587/587, Área 3 1.036/1.036, E2E 21/21.
- La falla temporal anterior quedó resuelta por los cambios de Área 1; Carpeta 3 no alteró archivos ajenos ni necesitó cambios de código adicionales.


## 2026-11-30 — DTO versionado de transporte para coherencia global

- Se añadió `src/narrative-global-coherence-transport.ts` con contrato serializable `1.0.0`.
- El handler deja de aceptar listas sueltas `options.observations/options.links`; ahora requiere `options.globalCoherence`.
- El sobre exige `producerArea: literary-host`, `producerId`, proyecto, documento, revisión, observaciones y enlaces; comprueba coincidencia exacta con el snapshot.
- Límites explícitos: 10.000 observaciones y 20.000 enlaces. El auditor sigue validando evidencia literal y offsets UTF-16.
- La respuesta conserva versión y productor como procedencia.
- Se añadieron pruebas de contrato para versión, productor, identidad, límites y forma del DTO; las pruebas del handler cubren procedencia, parcialidad y mismatch de revisión.
- **Límite:** el DTO anfitrión→Área 3 queda definido; no se ha demostrado que Área 2 genere ni transporte este sobre automáticamente. No se modifica ninguna otra carpeta.
- CI del nuevo snapshot: pendiente.


## Validación CI del DTO versionado — commit funcional `e7903e2229c07fac1022dabd1689e26fc5701af4`, correcciones de pruebas `a3afba2b465269067a36e70632d0019e023c7c51`

- Área 3 #46526743950: **success**, typecheck/build y **1.046/1.046 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46526743886: **success**, **15/15 pruebas** de integración, 0 fallos.
- Integración global #46526743912: **success**, suite de Área 3 **1.046/1.046** y E2E **21/21**, 0 fallos; build/contratos compartidos aprobados.
- Primera ejecución del código #46526547086 detectó dos defectos de expectativas de test, no del contrato: el test de transporte ausente había construido un DTO vacío válido y las aserciones de límites esperaban separadores de millares distintos al mensaje. Se corrigieron en `a3afba2b` y se repitieron las tres puertas; todas quedaron verdes.


**Estado:** contrato anfitrión→Área 3 implementado y validado. Sigue pendiente demostrar que el anfitrión compone el DTO desde hallazgos revisados y relaciones explícitas en una integración real; no se declara productor automático de Área 2.


## 2026-11-30 — Prueba de extremo a extremo para continuidad de objetos e informe editorial

- Se añadió `tests/editorial-object-continuity-report.integration.test.mjs`.
- La prueba compone el sobre de eventos de objetos 0.1.0, `auditNarrativeObjectEventBatchToEditorialFindings`, `aggregateEditorialFindingBatches` y `createPrioritizedEditorialReport`.
- El caso completo comprueba que las dos evidencias (evento previo y posterior) llegan al informe y que se conserva la fuente `narrative-object-continuity`, la revisión humana pendiente y la prioridad derivada de la gravedad declarada.
- El caso parcial comprueba que eventos ambiguos producen cobertura parcial hasta el informe y no generan hallazgos ficticios.
- El caso negativo comprueba que una evidencia de otra revisión se rechaza contra el snapshot exacto.
- **Estado:** prueba de integración añadida; ejecución de typecheck/build/tests y CI pendiente. No se declara validada hasta observar resultados del workflow.
- **Límite:** la prueba valida composición local con un lote explícito; no demuestra que el anfitrión o Área 2 lo emita automáticamente.


## 2026-11-30 — Integración editorial de progresión de relaciones

- Nuevo test: `tests/character-relationship-editorial-report.integration.test.mjs`.
- Conecta `auditCharacterRelationshipProgression`, `adaptCharacterRelationshipReportToEditorialFindings`, `aggregateEditorialFindingBatches` y `createPrioritizedEditorialReport`.
- Caso positivo: las dos evidencias y la identidad de relación llegan al informe; el hallazgo permanece `candidate/unreviewed`.
- Caso ambiguo: los eventos ambiguos quedan excluidos por la auditoría y su limitación se conserva; no se fabrican transiciones.
- Caso de empate: el orden cronológico no resoluble no genera transiciones.
- **Límite:** integración local con eventos explícitamente anotados. No demuestra extracción automática de relaciones ni transporte upstream.
- **Validación:** pendiente de CI en el commit funcional; no se declara aprobado antes de observar los workflows.

- Ajuste de prueba: se verifica la limitación de eventos ambiguos en `report.sources[].limitations`, ubicación definida por el contrato de informe para limitaciones por fuente. Commit correctivo: `17889d9a0f2c8bf5de49751dff66f4d5c1f3b5cb`.


## 2026-11-30 — Integración editorial de arcos de personaje

- Nuevo test: `tests/character-arc-editorial-report.integration.test.mjs`.
- Conecta tres adaptadores existentes: motivaciones, objetivos/decisiones y agencia narrativa.
- La prueba positiva verifica tres fuentes diferenciadas, cuatro evidencias distribuidas en hallazgos, procedencia preservada, estado candidate/unreviewed y confianza no calibrada.
- La prueba parcial verifica que una transición de motivación no convertible genera parcialidad y advertencia, sin ocultar el hallazgo válido de objetivos/decisiones.
- No se crean analizadores ni extracción semántica nueva; las entradas son anotaciones estructuradas y evidencias ancladas al snapshot.
- **Validación:** CI iniciada por el commit funcional; pendiente de resultados finales.


### Corrección de validación — integración de arcos

La primera ejecución de CI detectó un defecto en el fixture de prueba, no en el agregador: el caso de objetivo/decisión incluía dos `itemIds` con una sola evidencia. El adaptador exige correspondencia uno-a-uno y lo excluyó como señal mal formada; por eso el lote resultó `partial`. Se ajustó el fixture a un ID con una evidencia. Nueva validación CI pendiente.


Segunda incidencia de CI: tras corregir la cardinalidad de IDs/evidencias, el lote ya fue completo, pero la prueba asumía que los elementos priorizados conservarían el orden de entrada. El informe priorizado ordena por prioridad editorial (motivaciones, agencia, objetivos/decisiones en este caso). Se corrigió la expectativa del test para comprobar el orden real; la lista `sources` sigue verificando por separado la procedencia en orden de entrada.


## 2026-11-30 — Integración editorial de diálogo y memoria

Se creó `tests/character-dialogue-memory-editorial-report.integration.test.mjs`. La prueba ejecuta las auditorías de diálogo y memoria con eventos estructurados y evidencias ancladas al mismo snapshot; convierte sus señales con los adaptadores existentes; agrega ambas fuentes y genera el informe priorizado.

**Cobertura añadida:**
- Caso completo: detecta una respuesta anterior a su pregunta enlazada y un recuerdo utilizado antes de su formación registrada; conserva las dos fuentes y sus evidencias relacionadas.
- Caso parcial: un elemento de diálogo no reconocido se omite y marca esa fuente como parcial; el hallazgo válido de diálogo y la fuente de memoria completa permanecen en el informe.
- En ambos casos, los hallazgos siguen candidate/unreviewed y la confianza continúa no calibrada.

**Límites:** las auditorías consumen anotaciones estructuradas de intervenciones, participantes, IDs de recuerdos y cronología. No interpretan semánticamente la prosa, no determinan la verdad de un recuerdo ni confirman errores narrativos.

**Validación:** test integrado agregado en el commit funcional; CI del nuevo snapshot pendiente de resultados.


### Validación CI — diálogo y memoria (snapshot `b29256bcb5d6b79f6068ff92a2992af7fca5c388`)

- Área 3 #46537191214: **success**; `tsc --noEmit`, build y **1056/1056 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46537191201: en ejecución al registrar esta nota.
- Integración global 1→2→3 #46537191242: en ejecución al registrar esta nota.
- El test nuevo forma parte de las 1056 pruebas del job aprobado; no se declara todavía cerrada la validación cruzada.


## 2026-11-30 — Integración editorial del conocimiento de personajes

Se añadió `tests/character-knowledge-editorial-report.integration.test.mjs`. La prueba ejecuta la auditoría epistemológica con eventos estructurados de uso y adquisición, convierte el reporte con el adaptador existente y lo conecta al agregador y priorizador editorial.

- Caso completo: detecta uso antes de la primera adquisición registrada, conserva ambas evidencias y la procedencia `character-knowledge`.
- Caso parcial: añade una razón no registrada; el adaptador omite esa señal, mantiene la señal válida y propaga el estado parcial y su advertencia.
- Los hallazgos permanecen candidate/unreviewed y la confianza sigue no calibrada.

**Límite:** el orden de conocimiento, identidad del personaje, clasificación epistemológica y evidencia son anotaciones upstream. Esto prueba la composición local de los módulos, no la extracción automática desde prosa ni la incorporación al workflow ejecutable `editorial-analysis-workflow`. NAR-015 no se declara completo.

**Validación:** commit funcional `038eaebad1218b746c813229eec95dd215790e98`; CI posterior pendiente.


### Validación CI — integración de conocimiento (commit `038eaebad1218b746c813229eec95dd215790e98`)

- Área 3 #46537860675: **success**; typecheck/build y **1058/1058 pruebas aprobadas**, 0 fallos.
- Área 2→3 #46537860383: **failure** en Área 2, no en las pruebas de Área 3. El job de Área 2 registró 636/638; fallaron los casos 441 y 442 de conformidad del puerto de almacenamiento: rechazo de token obsoleto y aislamiento entre clientes con almacenes distintos. El mismo log confirma Área 3 1058/1058 e integración 15/15 aprobadas.
- Integración global 1→2→3 #46537860384: **failure** por los mismos dos tests de Área 2; el bloque E2E de integración obtuvo 15/15.
- **Acción de propiedad:** la incidencia pertenece a los contratos/implementación de almacenamiento de Área 2. Se deja documentada para el responsable de la carpeta 2; no se modifica código ajeno desde Área 3.


## 2026-11-30 — Integración editorial de acciones y consecuencias

Se creó `tests/character-action-consequence-editorial-report.integration.test.mjs`. La prueba ejecuta las auditorías reales de acción-motivación y propagación de consecuencias, aplica sus adaptadores existentes y combina ambas fuentes mediante el agregador/priorizador.

- Acción: conserva una señal anotada como contraria a una motivación.
- Consecuencia: conserva una señal de referencia a impacto progenitor no disponible.
- Se verifican dos fuentes distintas, evidencia específica de cada una, limitaciones, estado candidate/unreviewed y confianza no calibrada.

**Límites:** motivaciones, acciones, impactos, causalidad e identidades proceden de anotaciones estructuradas. La prueba no deduce intenciones ni causalidad desde prosa y no confirma errores narrativos.

**Validación:** commit funcional `cf8d506ea6de6bce6d659bf080d8c400dfb511bb`; CI posterior pendiente.


### Validación CI — acciones y consecuencias (commit `cf8d506ea6de6bce6d659bf080d8c400dfb511bb`)

- Área 3 #46538276950: **success**; typecheck/build y **1059/1059 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46538277003: **success**.
- Integración global 1→2→3 #46538276991: **success**.
- La validación cruzada posterior también confirma que el bloqueo anterior de almacenamiento de Área 2 ya no se reproduce en este snapshot. La incidencia histórica queda registrada, pero no bloquea este commit.


## 2026-11-30 — Integración editorial de conflictos y desarrollo de personajes

Se creó `tests/character-conflict-development-editorial-report.integration.test.mjs`. La prueba ejecuta las auditorías existentes de interacciones en conflictos y desarrollo de personajes, convierte sus señales con los adaptadores existentes y las combina mediante el agregador/priorizador común.

- Caso completo: detecta una interacción anotada después de la resolución de un conflicto y una transición de desarrollo de un aspecto personal; ambas fuentes conservan sus evidencias y procedencia.
- Caso parcial: se agrega una razón de transición no reconocida; el adaptador marca desarrollo como parcial, omite solo esa señal y conserva la transición válida y el hallazgo de conflictos.
- Se verifican estados candidate/unreviewed, limitaciones por fuente y confianza no calibrada.

**Límites:** eventos de conflicto, participantes, interacciones, aspectos personales y cronología son anotaciones estructuradas. La prueba no extrae motivaciones ni estados psicológicos desde prosa, no diagnostica personajes y no confirma errores narrativos.

**Validación:** commit funcional `61547397fbd562dd0b5044742c819a4f282dc3e8`; CI posterior pendiente.


### Validación CI — conflictos y desarrollo (snapshot funcional `61547397fbd562dd0b5044742c819a4f282dc3e8`)

- Área 3 #46538803662: **success**; TypeScript, build y **1061/1061 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Área 2→3 #46538803609: en ejecución al registrar esta actualización.
- Integración global 1→2→3 #46538803578: en ejecución al registrar esta actualización.
- Se considera validada la suite de Área 3; no se declara aún cerrada la validación cruzada.

- Área 2→3 #46538803609: **success**.
- Integración global 1→2→3 #46538803578: **success**. La validación cruzada del commit funcional queda cerrada.


## 2026-11-30 — Conflictos y desarrollo incorporados al workflow ejecutable

Se amplió `src/literary-handler-adapters.ts`: el workflow `editorial-analysis-workflow` acepta ahora las fuentes explícitas `character-conflict-interaction-audit` y `character-development-audit`, elevando su máximo de siete a nueve fuentes por solicitud. Cada fuente exige sus anotaciones en `options` (`conflictEvents` + `interactions`, o `events` respectivamente); no se ejecutan descubrimientos implícitos.

Se añadió `tests/character-conflict-development-workflow.integration.test.mjs`, que invoca el executor y registro reales, comprueba ambos hallazgos candidatos y comprueba que un evento ambiguo hace parcial solo la fuente de desarrollo sin perder el resultado de conflictos.

Los resultados completos se entregan directamente al workflow; los parciales se envuelven con advertencias/omisiones para que el executor y agregador no confundan cobertura incompleta con éxito completo. CI del nuevo commit pendiente.


### CI del workflow ampliado

Para el commit funcional `91f62afb08492c1f2bb3da5f69a96db422898966`:
- Área 3 #46539596254: **success**, TypeScript/build correctos, **1063/1063 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Área 2→3 #46539596194: **success**.
- Integración global 1→2→3 #46539596459: **success**.

Las ejecuciones de documentación en commits posteriores no se usan para afirmar validación de este cambio funcional; el snapshot funcional anterior sí tiene las tres puertas verdes.


## 2026-11-30 — Acciones y consecuencias en el workflow ejecutable

Se incorporaron dos fuentes opt-in adicionales a `editorial-analysis-workflow`:
- `character-action-audit`, que requiere `options.references`.
- `character-consequence-propagation-audit`, que requiere `options.impacts`.

Cada ruta ejecuta el auditor y adaptador existentes y devuelve hallazgos candidate/unreviewed al agregador. Las acciones e impactos ambiguos se reflejan como parcialidad y omisiones; no se interpretan como hechos confirmados. El máximo del workflow aumenta a once fuentes explícitas. Nueva prueba: `tests/character-action-consequence-workflow.integration.test.mjs`, con ejecución real del executor y escenario parcial que conserva la fuente completa. CI pendiente.


### CI — workflow con acciones y consecuencias

Para el commit funcional `241e9443776bd20fd5d174a68d12310e013d409f`:
- Área 3 #46540010776: **success**, typecheck/build correctos, **1065/1065 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Área 2→3 #46540010826: **success**.
- Integración global 1→2→3 #46540010840: **success**.


## 2026-11-30 — Agencia narrativa y motivaciones conectadas

El workflow editorial admite ahora dos fuentes adicionales:
- `character-narrative-agency-audit`: requiere `options.coverage` (`complete-document` o `partial`) y `options.events`.
- `character-motivation-audit`: requiere `options.references`.

Ambas ejecutan auditorías y adaptadores ya existentes. Agencia no genera una ausencia de agencia si la cobertura es parcial; en ese caso el workflow marca la fuente parcial explícitamente. Las referencias ambiguas de motivación también se reflejan como omisiones. Se elevó el límite a trece fuentes explícitas. Prueba nueva: `tests/character-agency-motivation-workflow.integration.test.mjs`.

**Nota de validación:** la ejecución de Área 3 para el commit funcional `ce31c1030ad74c6fd6879c4e39ff9c08b158a649` está en curso. Las ejecuciones cruzadas iniciadas en el commit inmediatamente anterior `71529877` fallaron por errores TypeScript preexistentes en `src/narrative-object-event-graph.ts` (tipado de `evidence` como unknown y retorno incompatible), no en los módulos de agencia/motivación. Se comprobará el nuevo snapshot antes de concluir.


### Validación de agencia y motivación — snapshot funcional `8ba3105dc7cec9a8f4a3d54fbceb8469f7aa8b67`

- Área 3 #46541022117: **success**, typecheck/build y **1067/1067 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Área 2→3 #46541022084: **failure**, 14 pruebas de contratos/handlers en otras áreas fallan (registros de handlers, versiones, graph projection, scheduler y event graph). Los tests de Área 3 incluidos en ese workflow pasan; no se atribuyen esos fallos a los módulos de agencia/motivación.
- Integración global #46541022126: pendiente al registrar esta nota.

La primera ejecución de Área 3 en el commit previo detectó dos expectativas incorrectas de cardinalidad en la nueva prueba: agencia genera más de una señal válida. Se ajustaron las aserciones para comprobar el conjunto real y el snapshot siguiente queda verde 1067/1067.


## 2026-11-30 — Objetivos, decisiones y consecuencias en workflow

Se incorporó `character-goal-decision-audit` al workflow editorial. Requiere `options.coverage`, `options.goals`, `options.decisions` y `options.consequences`; no crea objetivos ni relaciones implícitas. Ejecuta `auditCharacterGoalsDecisionsAndConsequences` y `adaptCharacterGoalDecisionReportToEditorialFindings`, y entrega los hallazgos candidatos al agregador común. La cobertura parcial y los elementos ambiguos se propagan como parcialidad/omisiones. El máximo se amplía a catorce fuentes explícitas.

Prueba nueva: `tests/character-goal-decision-workflow.integration.test.mjs`, con escenarios de cobertura completa y parcial. CI pendiente.


### CI — workflow de objetivos/decisiones y snapshot actual

El snapshot documental actual incluye el commit funcional `e5bdd61a8b1b1cd18f0a4727ad6d68884cf28def` y la suite Área 3 #46541479439 finalizó en **success**: typecheck/build correctos, **1069/1069 pruebas**, cero fallos y cero omitidas.

- Área 2→3 #46541479405: **failure**, dos pruebas fallidas sobre planificación de object-action discovery y reviewed object-event graph. Las demás pruebas de ese job pasan; los fallos están fuera de las nuevas fuentes editoriales de personajes.
- Integración global #46541479432: en curso al registrar esta nota.


## 2026-11-30 — Memoria y conocimiento en el workflow editorial

Se añadieron dos operaciones al workflow:
- `character-memory-audit`: requiere `options.events` con formación, uso, olvido, corrección y procedencia del recuerdo anotados.
- `character-knowledge-audit`: requiere `options.events` con adquisición, uso, clasificación epistemológica y fuente comunicadora anotados.

Ambas reutilizan los auditores y adaptadores existentes. No deducen recuerdos, conocimiento, verdad ni psicología desde prosa. Eventos ambiguos, empates cronológicos y señales no convertibles se reflejan como parcialidad y omisiones. El límite pasa a **16 fuentes explícitas**.

Prueba: `tests/character-memory-knowledge-workflow.integration.test.mjs`, con ejecución completa y propagación parcial de memoria sin descartar los hallazgos válidos de conocimiento. CI pendiente.


## 2026-11-30 — Matriz de cobertura y validación de memoria/conocimiento

Se verificó el inventario: **27 adaptadores**, **27 pruebas unitarias**, **16 fuentes conectadas al workflow** y **11 adaptadores todavía sin fuente ejecutable**. La matriz `docs/MATRIZ_COBERTURA_ADAPTADORES_EDITORIALES.md` identifica por separado pruebas unitarias, composiciones editoriales locales y operaciones reales del workflow, y registra las rutas de objetos para evitar duplicación.

La integración de memoria/conocimiento pasó Área 3 en el snapshot funcional: **1071/1071 pruebas**, typecheck/build correctos, cero fallos y cero omitidas (run #46542034265, commit de documentación `2e35ba05`). Área 2→3 pasó en #46542060918. La puerta global #46542060959 falló únicamente en una prueba de fixture IANA de Área 1 (`snapshot IANA completo: hash, todos los registros y metadatos sin incidencias`); no se atribuye a Área 3. La matriz de cobertura se añadió en `08e9f9a0bfe53d56d3f2d5ec6a509cacea838537`; sus workflows están pendientes.


## 2026-11-30 — Diálogo de personajes conectado al workflow

Se incorporó `character-dialogue-audit` como fuente 17 del workflow. Requiere `options.events` con hablante, destinatario, orden temporal, tipo de intervención, conocimiento previo cuando aplique, enlaces explícitos y evidencia exacta. Reutiliza `auditCharacterDialogue` y `adaptCharacterDialogueReportToEditorialFindings`. No evalúa la semántica de la respuesta ni deduce conocimiento o intención. Eventos ambiguos y señales omitidas se propagan como parcialidad.

Prueba nueva: `tests/character-dialogue-workflow.integration.test.mjs`. La matriz pasa a **17 fuentes ejecutables y 10 adaptadores aún no registrados**. CI pendiente.


## 2026-11-30 — Flujo conversacional y calidad del diálogo integrados

Se registraron dos operaciones adicionales:
- `conversation-flow-audit`: requiere `options.turns` y admite `expositionRunThreshold` / `nonProgressRunThreshold` opcionales.
- `dialogue-quality-audit`: requiere `options.utterances` y admite `monologueWordThreshold` / `voiceSimilarityThreshold` opcionales.

Las operaciones reutilizan sus auditores y adaptadores. La similitud léxica de voz sin evidencia localizada permanece omitida; no se inventan fragmentos para hacerla publicable. Entradas ambiguas y señales no convertibles propagan parcialidad. Prueba nueva: `tests/conversation-flow-dialogue-quality-workflow.integration.test.mjs`.

El workflow cuenta ahora con **19 fuentes ejecutables**; quedan **8 adaptadores** sin operación fuente registrada. CI pendiente.


## 2026-11-30 — Dependencias de contexto conectadas al workflow

Se añadió `narrative-context-gap-audit`, que requiere `options.dependencies` con información requerida, pasaje dependiente, estado explícito y evidencia exacta; los estados introduced-later/available-before también requieren evidencia del prerrequisito conforme al contrato del auditor. Reutiliza `auditNarrativeContextGaps` y `adaptNarrativeContextGapReportToEditorialFindings`. La ausencia solo se señala cuando la fuente la marca explícitamente; los misterios intencionales no se clasifican como defecto confirmado.

Prueba: `tests/narrative-context-gap-workflow.integration.test.mjs`. Cobertura actual: **20 fuentes ejecutables y 7 adaptadores restantes**. CI pendiente.


## 2026-11-30 — Validación completa de las fuentes 18–20

El snapshot que contiene flujo conversacional, calidad del diálogo y dependencias de contexto pasó las tres puertas:
- Área 3 #46543016040: **1077/1077** pruebas, TypeScript/build correctos, 0 fallos y 0 omitidas.
- Área 2→3 #46543016041: **656/656** pruebas de contrato/consumidor, success.
- Global 1→2→3 #46543016127: success; las suites registradas reportan 861/861, 656/656, 1077/1077 y 21/21.

Verificación de inventario en el árbol de `main`: 27 adaptadores, 27 pruebas unitarias homónimas, 20 operaciones en el union del workflow, límite de 20 sourceRequests y ocho archivos de integración de workflow que cubren las veinte fuentes por grupos. La matriz `docs/MATRIZ_COBERTURA_ADAPTADORES_EDITORIALES.md` refleja estos recuentos.


## Directriz prioritaria 30 idiomas — 2026-11-30

Se establece el orden rector: **primero obtención/preservación verificable de datos en los 30 idiomas (Fase A); después interpretación lingüística y narrativa correcta en los 30 idiomas (Fase B)**. La directriz completa, catálogo oficial y puertas de aceptación están en `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md`.

- Catálogo: 30 idiomas y códigos base documentados; la matriz maestra ya contiene los 30 registros.
- Fase A — obtención: **NO ACREDITADA como completa 30/30**. Debe auditarse por idioma, formato, variante, escritura, segmentación, Unicode, offsets y cobertura con pruebas ejecutadas.
- Fase B — interpretación: **BLOQUEADA por prioridad** hasta superar la Puerta A. Las capacidades o adaptadores existentes no demuestran por sí solos interpretación correcta en los 30 idiomas.
- Alcance de Carpeta 3: validar e integrar por contratos los resultados de Áreas 1 y 2 y desarrollar su responsabilidad lingüístico-editorial; no duplicar ingesta ni grafo narrativo ni modificar fuera de `3/`.
- Esta actualización es documental. No se implementó código ni se ejecutaron pruebas en este cambio; no se declara ningún idioma nuevo como validado.

**Próxima acción obligatoria:** auditar el primer pendiente de obtención en la matriz de 30 idiomas y trabajar en él con fixtures, pruebas y documentación verificables.

## 2026-11-30 — Corrección de validación multilingüe y CI

La ampliación del tipo reveló dos mapas de reglas textuales que exigían claves para cada miembro del nuevo union. Se cambiaron a mapas parciales y se abstienen de ejecutar reglas no implementadas en el idioma. CI también detectó un test heredado que marcaba francés como inválido; se actualizó para usar `xx`. Se añadieron smoke tests para los 30 códigos en el consumidor y el analizador de calidad textual.

- Typecheck: pasó en CI #46544661826.
- Suite: en #46544661826, 1082 pruebas, 1081 aprobadas y 1 fallida; el único fallo fue la expectativa heredada de que `fr` era inválido.
- Corrección: commit posterior `6eb4bc75ff9c12e9899f9c6241e02bec9dc6dbf5`; CI nueva en curso al registrar este texto.
- Integración Área 2→3: fallo externo en `2/src/narrative-graph-envelope.ts:717` por asignar `readonly JsonValue[]` a `JsonValue`; no pertenece a Área 3 y no se modifica por la restricción de carpeta.
- Integración global: pendiente de resultado del workflow del commit actual.
- La Fase A 30/30 sigue ABIERTA; los tests de Área 3 validan solo consumo de snapshots simulados, no extracción real.

Propuesta de contrato coordinado: `docs/PROPUESTA_CONTRATO_MULTILINGUE_30_IDIOMAS.md`.

## 2026-11-30 — E2E de adquisición TXT en los 30 idiomas añadido

Se añadió una prueba de integración real en `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs`: usa el lector de bytes de Área 1, el segmentador estructural y el modelo canónico; verifica texto exacto, reconstrucción, cero unidades descubiertas, ida/vuelta byte↔UTF-16 y recepción por el resolver de Área 3 para los 30 fixtures.

**CI de Área 3:** #46544740772 SUCCESS; typecheck/build correctos y **1082/1082 pruebas aprobadas** para el commit `6eb4bc75ff9c12e9899f9c6241e02bec9dc6dbf5`. Esto valida la suite local (no la nueva prueba anidada de integración añadida después).

**CI cruzada:** Área 2→3 #46544741014 y global #46544740756 fallan antes de ejecutar suites por error de compilación en `2/src/narrative-graph-envelope.ts:717`: `readonly JsonValue[]` no es asignable a `JsonValue`. El archivo está fuera de Área 3 y no se modifica.

**Estado de la nueva E2E:** añadida, pendiente de ejecución por el bloqueo de compilación de Área 2. Cobertura limitada a TXT UTF-8 y código de idioma explícito; no demuestra autodetección, OCR ni formatos restantes. Puerta A continúa abierta.

## 2026-11-30 — Confirmación adicional de CI local

Área 3 volvió a pasar en #46545117664: typecheck/build correctos, **1082/1082** pruebas, 0 fallidas. El workflow Área 2→3 #46545123501 sigue bloqueado antes de las suites por `2/src/narrative-graph-envelope.ts:717` (`readonly JsonValue[]` no asignable a `JsonValue`). La E2E TXT 30 idiomas en `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs` sigue añadida pero no ejecutada.

## 2026-11-30 — Hallazgo adicional de adquisición: UTF-32 bloqueado antes del snapshot

Se identificó que Área 1 declara soporte de lectura y offset mapping UTF-32LE/BE, pero `1/src/canonical-document-model.ts` excluye UTF-32 en validadores de encoding/BOM y su cálculo de BOM no contempla 4 bytes. Área 2 `2/src/canonical-document-adapter.ts` también excluye UTF-32 en los tipos de encoding/BOM. Se documentó propuesta, riesgos y pruebas en `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`. Es un bloqueo de adquisición/canonicalización, no se modifica fuera de Área 3.

## 2026-11-30 — Última verificación del snapshot documental

Área 3 #46545401672: SUCCESS, typecheck/build correctos y **1082/1082** pruebas aprobadas. Área 2→3 #46545401537: sigue bloqueada antes de tests por TS2322 en `2/src/narrative-graph-envelope.ts:717`. La E2E TXT de 30 idiomas sigue pendiente de ejecución; UTF-32 canonical está documentado como brecha de Área 1/2.

## 2026-11-30 — Corrección de evidencia de adquisición

Se retiró `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs` porque importaba `../../../1/dist/index.js`, vulnerando la independencia entre áreas. Se amplió `tests/multilingual-document-snapshot.test.mjs` con round-trip JSON de un DTO upstream simulado, fidelidad de texto y comprobaciones UTF-16. Esto es prueba de contrato del consumidor, **no prueba del lector real de Área 1**. Los 30 códigos se aceptan en el consumidor; LANG-01 permanece sin validar para todos hasta tener fixtures reales de salida del productor y una E2E válida.

Actualización CI 2→3 #46545636433: typecheck/build correctos; suite Área 3 e integración 2→3 correctas; falla solo un test unitario de Área 2 por versión esperada obsoleta (0.12.26 frente a 0.12.27). El error TS2322 documentado anteriormente no aparece en este run y queda como antecedente histórico, no como bloqueo actual confirmado.

## CI verificada del snapshot — 2026-11-30 (commit `ce7065ce5c8dd09b3b2fafc054cfe947e7da771d`)

- Área 3 #46545993745: **SUCCESS**, typecheck correcto, **1083/1083** pruebas aprobadas.
- Integración 2→3 #46545993509: typecheck/build de ambas áreas correctos; suite Área 3 correcta; prueba real 2→3 correcta. El workflow termina FAILURE porque la suite unitaria de Área 2 tiene 1 fallo: `2/tests/domain-extraction-audit-adapter.test.mjs:200`, espera versión `0.12.26` pero el código entrega `0.12.27`.
- Integración global 1→2→3 #46545993566: typecheck/build de las tres áreas correctos; Área 1 aprobó su suite; Área 3 aprobó su suite; las pruebas reales de integración cruzada pasaron. El workflow termina FAILURE por el mismo test de Área 2.
- La prueba de snapshot serializado añadida a Área 3 está incluida en las 1083 aprobadas.
- La prueba acoplada a `1/dist` ya no existe.

**Lectura correcta:** el consumidor Área 3 y los puentes de integración actuales funcionan en este snapshot; la suite unitaria de Área 2 conserva un fallo de expectativa de versión. La adquisición real de Área 1 para los 30 idiomas no queda validada por la suite de Área 3.

## Reauditoría de adquisición UTF-32 y CI — HEAD `d09c6aed1c96df74f191738153a357adc5adebc0`

- Se revisó el HEAD actual y se confirmó que el lector de Área 1 declara y decodifica UTF-32LE/BE, pero el modelo canónico de Área 1 todavía no acepta esos valores en sus validadores de encoding/BOM ni contempla un BOM de cuatro bytes en `expectedBom`.
- El adaptador canónico de Área 2 también continúa sin incorporar UTF-32LE/BE en sus tipos/validadores. El bloqueo externo permanece abierto; no se modificó ningún archivo fuera de `3/`.
- Los workflows recientes #46546265798 (Área 2→3) y #46546265787 (global 1→2→3) finalizaron SUCCESS. Esto acredita esos jobs, no una cobertura específica UTF-32 ni la Puerta A.
- No se encontró evidencia suficiente para declarar adquisición real 30/30. Las pruebas de DTO serializado del consumidor siguen siendo pruebas de contrato con fixture, no ejecución del lector productor.
- **Estado de puertas:** Puerta A ABIERTA / NO ACREDITADA; Fase B BLOQUEADA.
- **Siguiente tarea prioritaria:** solicitar/coordinar la ampliación de canonicalización UTF-32 en Áreas 1 y 2 y exigir fixture serializado trazable del productor. En Área 3, mantener prueba de consumo por contrato y no reintroducir imports de módulos privados.

## Resultado del guardrail de desarrollo propio — CI 2026-11-30/12-01

- Workflow Área 3 #46547545851: **SUCCESS**; typecheck/build aprobados y **1085/1085 pruebas aprobadas, 0 fallos**. La suite incluye la prueba de imports externos prohibidos y sus casos de regresión.
- Integración Área 2→3 #46547545876: **SUCCESS**.
- Integración global #46547545859: **SUCCESS**.
- Esto valida el guardrail de imports directos de Área 3; no equivale a auditoría de dependencias transitivas, procesos, red, binarios o licencias.


## 2026-11-30 — Readiness de corpus 0.2.0: rechazo explícito de datos sintéticos

Se endureció `src/multilingual-corpus-readiness.ts` para que la admisión estructural no pueda contar registros declarados como `synthetic`, documentos mixtos/desconocidos ni registros cuya única lengua gold no coincida con el idioma evaluado. El DTO incluye ahora `recordKind`, `goldBaseLanguages`, `rightsBasis`, `dataClassification` y `piiDisposition`; comprueba coherencia de derechos/clasificación/PII, forma BCP 47 y forma canónica ISO 15924.

Se añadieron cinco pruebas basadas en fixtures sintéticos. **No se añadió corpus real, no se verificaron originales ni licencias, y no se marcó ningún idioma como adquirido.** Área 1 debe emitir campos/attestations independientes de originalidad y adjudicación gold.

**Estado:** adquisición real 0/30 acreditada; Puerta A ABIERTA; Fase B BLOQUEADA. La CI del snapshot nuevo queda pendiente de consulta.


## Validación técnica del gate de corpus 0.2.0 — 2026-11-30

El primer commit de implementación (`7ebd5db265a12cd0b294824b8412c8cebca9ed23`) no pasó TypeScript: con `noUncheckedIndexedAccess`, las lecturas de `parts[index]` en el parser BCP 47 podían ser `undefined`. No se ejecutaron pruebas en ese intento. La corrección `adef76233c454a95fdf99d9af959792a18fa0cf2` introdujo un acceso acotado con fallback y volvió a ejecutar los workflows.

**Resultados exactos del commit de corrección:**
- Área 3 quality #46552439233: SUCCESS, typecheck/build y **1120/1120**.
- Área 2→3 #46552439047: SUCCESS, Área 2 **699/699**, Área 3 **1120/1120**, integración **15/15**.
- Global 1→2→3 #46552439067: SUCCESS, Área 1 **892/892**, Área 2 **699/699**, Área 3 **1120/1120**, integración cruzada **21/21**.

El primer error queda registrado como corregido, no oculto. Las pruebas usan fixtures sintéticos y validan el gate de admisión; no prueban adquisición 30/30. El estado sigue en **0/30 corpus reales completos acreditados**, Puerta A ABIERTA y Fase B BLOQUEADA.


## 2026-11-30 — Informe de cobertura 30 idiomas

Se modificó `src/multilingual-interpretation-evaluation.ts` para incluir una matriz `languageCoverage` fija de 30 idiomas en cada resultado. Se añadieron dos pruebas: informe con un idioma sin gold (30/30 not-evaluated) y gold en un único idioma (1 medido, 29 no evaluados). El estado measured no se interpreta como validación completa del idioma: solo representa los fenómenos incluidos y con gold/cobertura completos.

La implementación no incorpora textos externos ni cambia el estado de adquisición. Se deben ejecutar typecheck/build/tests en CI antes de considerar cerrado el cambio.


## 2026-11-30 — Informe de cobertura 30 idiomas

Se modificó `src/multilingual-interpretation-evaluation.ts` para incluir una matriz `languageCoverage` fija de 30 idiomas en cada resultado. Se añadieron dos pruebas: informe con un idioma sin gold (30/30 not-evaluated) y gold en un único idioma (1 medido, 29 no evaluados). El estado measured no se interpreta como validación completa del idioma: solo representa los fenómenos incluidos y con gold/cobertura completos.

La implementación no incorpora textos externos ni cambia el estado de adquisición. Se deben ejecutar typecheck/build/tests en CI antes de considerar cerrado el cambio.


## Evaluación de interpretación 30 idiomas 0.2.0 — CI validada 2026-11-30

- Código: `src/multilingual-interpretation-evaluation.ts`, versión 0.2.0; cada informe enumera los 30 idiomas y expone estado `not-evaluated`, `partial` o `measured` por idioma, con cobertura limitada a fenómenos gold presentes.
- Pruebas añadidas: 2 escenarios de cobertura 30 idiomas; no convierten ausencia de gold en métricas.
- Área 3 [#46553281855](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553281855): SUCCESS, **1122/1122**, cero fallos.
- Área 2→3 [#46553281685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553281685): SUCCESS, Área 2 **715/715**, Área 3 **1122/1122**, integración **15/15**.
- Global 1→2→3 [#46553281743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553281743): SUCCESS; Área 1 **892/892**, Área 2 **715/715**, Área 3 **1122/1122**, integración global **21/21**.
- Commit del evaluador v0.2.0: `6fb5dd749fdce627dbd7fcff5c4547f4501b0625`.

**Interpretación de resultado:** se valida el software y sus fixtures, no la calidad lingüística con datos auténticos. Corpus reales completos acreditados: **0/30**. Puerta A sigue abierta; no se declara interpretación real medida para ningún idioma.


## Corrección de validez de cobertura gold — 2026-11-30

Se identificó que el evaluador equiparaba cero anotaciones positivas con falta de revisión. Se añadió declaración explícita de revisión gold por unidad, referencias de dos revisores, estado adjudicado/pendiente y contadores por idioma/fenómeno. Esto permite representar negativos exhaustivamente adjudicados sin inflar el número de positivos y conserva como no evaluados los grupos pendientes.

Pruebas añadidas para gold negativo adjudicado y estado pendiente. CI pendiente de ejecución.


## Gold negativo y alcance adjudicado — validación técnica inicial

La nueva versión del evaluador es **0.3.0**. El workflow de Área 3 sobre el código y pruebas de este cambio, commit `31009d1af64584bdbc3a7353f269c481e4ef58df`, terminó SUCCESS: **1123/1123 pruebas, 0 fallos** ([#46553873749](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553873749)). El cambio posterior de documentación del puente (`45fd5861ecc7185f97d583980b233084134c3f6d`) tiene sus workflows en curso; no se declara aún integración final para ese commit.

La adquisición sigue en 0/30. No hay anotaciones gold reales recibidas ni métricas lingüísticas reales en este cambio.


## Readiness de adquisición 0.3.0 — control de duplicados y particiones (2026-11-30)

Se endureció `src/multilingual-corpus-readiness.ts`:
- agrupa registros/extractos por `sourceDocumentId`;
- exige propietario, referencia y digest original coherentes dentro de la identidad documental;
- rechaza todos los registros de un documento que aparece en más de una partición;
- rechaza contenido original o canónico duplicado entre identidades documentales diferentes;
- excluye los registros rechazados de los umbrales de independencia.

Se añadieron pruebas para contenido duplicado, fuga de particiones, metadatos fuente incoherentes y extractos legítimos de una misma fuente. El CI de Área 3 para commit `7b53fb2e67c509af801f12fd99760fc5d85749e8` terminó SUCCESS: **1126/1126, cero fallos** ([#46554548922](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46554548922)). Integración Área 2→3 del mismo commit SUCCESS: Área 2 **715/715**, Área 3 **1126/1126**, integración **15/15** ([#46554548822](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46554548822)). La integración global seguía en ejecución en la última consulta.

La puerta estructural no certifica originales ni hashes; corpus auténticos recibidos/verificados continúa **0/30**.


### Confirmación de integración global — readiness 0.3.0

La integración global del commit de código/pruebas `7b53fb2e67c509af801f12fd99760fc5d85749e8` terminó SUCCESS: Área 1 **892/892**, Área 2 **715/715**, Área 3 **1126/1126** e integración cruzada **21/21**, cero fallos ([workflow #46554548817](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46554548817)). La integración Área 2→3 también terminó SUCCESS: **715/715**, **1126/1126**, **15/15** ([#46554548822](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46554548822)).


## Readiness 0.4.0 — cobertura de adquisición por variante (2026-11-30)

Se amplió `src/multilingual-corpus-readiness.ts` para aceptar `targetVariantTagsByLanguage`, validar tags BCP 47 declarados por el productor, rechazar registros fuera del alcance y reportar `targetVariantTags`, `coveredVariantTags` y `missingVariantTags`. Una variante ausente añade un bloqueo explícito; si no se declara el alcance, el reporte indica `not-scoped` en lugar de presumir cobertura. Se añadieron pruebas para variantes completas, ausentes, fuera de alcance y declaraciones duplicadas.

**CI de Área 3:** SUCCESS en commit `c1a3a2c9d785f5881c2330a31191d877008961e1`, **1129/1129**, cero fallos ([#46555196077](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46555196077)). Typecheck y build también pasaron. La integración global #46555196084 estaba en curso en la última consulta.

**Adquisición:** los manifiestos de Área 1 siguen declarados como plantillas vacías y su README registra 0/30 paquetes completos. No se han recibido originales propios autorizados en esta iteración. Corpus reales acreditados: **0/30**. El nuevo control mejora el diagnóstico de variantes, pero no agrega datos ni acredita adquisición.


### Integración confirmada — readiness 0.4.0

La integración global del commit de código/pruebas `c1a3a2c9d785f5881c2330a31191d877008961e1` terminó SUCCESS: Área 1 **892/892**, Área 2 **715/715**, Área 3 **1129/1129**, integración cruzada **21/21**, cero fallos (workflow [#46555196084](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46555196084)). Integración Área 2→3: **715/715 + 1129/1129 + 15/15**, cero fallos ([#46555196076](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46555196076)).


## Readiness 0.5.0 — alcance de variantes obligatorio (2026-11-30)

Se corrigió una brecha de la versión 0.4.0: un idioma podía conservar `candidate-ready` con `variantCoverage = not-scoped`. Ahora la falta de `targetVariantTagsByLanguage` añade `target-variant-scope-not-declared` y bloquea `candidate-ready`. Para 30/30 el productor debe declarar el alcance de cada idioma desde los manifiestos de Área 1. Los tests sintéticos de control se ajustaron para declarar explícitamente las 30 listas y se añadió un caso negativo con tres documentos que aparentaban cumplir umbrales pero carecían de alcance.

El cambio técnico está en commit `0858144062adb48e6cc562fcdde0932c96ce1a4e`; la prueba negativa y fixture explícito están en `8fa7790a45d00a473a6f8f3392c7f1de7fc7861e`. CI de esos commits debe verificarse por separado antes de declarar el avance aprobado.

Este gate mejora la honestidad del estado de adquisición; no aporta archivos originales ni manifiestos completos. Corpus auténticos acreditados permanece **0/30**.


### Corrección y verificación del gate 0.5.0

La primera ejecución tras el cambio detectó un error de sintaxis en el test de fixture (saltos de línea escapados literalmente); no fue un fallo del evaluador. Se corrigió el archivo de pruebas en commit `8fa7790a45d00a473a6f8f3392c7f1de7fc7861e`. CI de Área 3 pasó después con **1130/1130, cero fallos** en commit `3449bb51a132cc61400e256b651d78e232e25172` ([#46555835300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46555835300)) y nuevamente en commit documental posterior `b6c0fddb11a5432d3ac7b1252b791a5c59579c69` ([#46555844153](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46555844153)). La integración Área 2→3 en ese último commit pasó **715/715 + 1130/1130 + 15/15** ([#46555844133](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46555844133)). La integración global #46555844154 continuaba en ejecución en la última consulta.


## Evaluación de fuente MOT — 2026-11-30

Se contrastó el artículo primario de *Multilingual Open Text Release 1: Public Domain News in 44 Languages* (LREC 2022) y se registró el análisis en `docs/MOT_EVALUACION_CANDIDATA_30_IDIOMAS.md`.

- Presencia documentada en la tabla del estudio: **16/30** idiomas objetivo.
- Sin presencia en esa versión: **14/30**.
- El recurso es una colección de noticias de VOA; no acredita dos propietarios ni dos géneros.
- Francés y portugués se describen como dirigidos principalmente a audiencias africanas; no equivalen automáticamente a todas las variantes regionales del proyecto.
- La fuente advierte de artículos lao traducidos desde inglés y posibles adaptaciones; la originalidad debe comprobarse registro por registro.
- Se distinguen la licencia del corpus (declarada CC BY 4.0) y la licencia del artículo académico (CC BY-NC 4.0).
- No se descargó ni incorporó ningún documento; no se verificaron derechos/privacidad por registro ni originales recuperables.
- Estado de adquisición admitida: **0/30**. Estado candidate-ready: **0/30**. Gold adjudicado y métricas reales: no disponibles.

**Siguiente dependencia:** Área 1 debe proporcionar inventario de documentos originales, procedencia, verificación de derechos, digest y snapshot propios. Área 3 no modifica el productor ni rebaja el umbral readiness 0.5.0.


## Cruce consolidado de fuentes candidatas — 2026-11-30

Se cruzaron las 12 etiquetas objetivo visibles en la lista YAML de Common Corpus con los 16 idiomas del artículo MOT Release 1. La unión documental es **22/30**. Los ocho idiomas sin presencia en esas dos listas son **hi, sv, he, ro, cs, da, no y ta**. La matriz por idioma y el orden de búsqueda están en `docs/MATRIZ_CONSOLIDADA_FUENTES_CANDIDATAS_30_IDIOMAS.md`.

Este resultado solo orienta la búsqueda: Common Corpus requiere verificación por documento de original, procedencia, licencia y privacidad; MOT es principalmente noticias VOA y no cumple por sí solo los umbrales de dos fuentes/titulares y dos géneros. No se descargaron originales ni se ejecutó intake de Área 1.

- Fuentes candidatas con presencia: 22/30.
- Idiomas sin presencia en las dos listas: 8/30.
- Documentos descargados/verificados/admitidos: 0.
- Corpus reales acreditados: **0/30**.
- Readiness certificado: **0/30**.


## Nuevas fuentes candidatas para los ocho idiomas ausentes — 2026-11-30

Se creó `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md`. La búsqueda documenta rutas específicas para sueco (Språkbanken), hebreo (htext y Knesset), checo/danés/noruego (ParlaMint, ParlSpeech y ParlLawSpeech), y fuentes obra-por-obra para hindi, rumano y tamil (Wikisource); JRC-Acquis se clasifica solo como corpus paralelo auxiliar, no como corpus monolingüe original automáticamente.

Se distinguieron releases y licencias: htext separa CC0/CC BY/CC BY-SA por obra; Språkbanken muestra recursos CC BY; ParlaMint 5.0 declara CC BY; ParlSpeech V2 declara CC0. Las releases de ParlSpeech traducidas a inglés no se aceptan como texto original en inglés. Los derechos del corpus Knesset y del Norwegian Parliamentary Debates Dataset requieren inspección del release concreto.

**Estado de ejecución:** 0 descargas, 0 documentos seleccionados/autorizados, 0 hashes calculados, 0 revisiones de derechos/privacidad sobre documentos, 0 paquetes de Área 1 recibidos. Las ocho rutas son candidatas, no adquisición. Corpus reales acreditados permanece **0/30**; Puerta A abierta; Fase B bloqueada.


## Dependencia de adquisición con Área 1 — 2026-11-30

Se formalizó en `docs/SOLICITUD_PAQUETE_ADQUISICION_AREA1.md` la solicitud del mecanismo autorizado de intake, inventario de corpus existentes, versión de esquema, muestras de paquete, mapa maestro de variantes y attestations de originalidad, titular/proveedor, custodia, derechos, privacidad, gold y cobertura de extracción.

Esta es una dependencia entre áreas: Área 3 no debe implementar lectores ni descargar/segmentar originales en sustitución del productor Área 1. No se recibió respuesta ni paquete en esta tanda. El siguiente paso de adquisición real queda bloqueado hasta disponer del mecanismo de entrega y evidencia original autorizada.

**Conteo:** 0 originales recibidos; 0 snapshots; 0 digests verificados por Área 3; 0/30 idiomas acreditados.

## Evaluación de nuevas fuentes hi/ro/ta y auditoría de handoff — 2026-11-30

- Nuevo documento: `docs/EVALUACION_CANDIDATOS_EXTERNOS_HI_RO_TA_2026-11-30.md` (creado en commit `60d88f314e5d4e4d41459cb42bb75e391c115d72`).
- IIT Bombay Hindi v2.0: 45.075.242 oraciones monolingües declaradas; CC BY-NC 4.0 para la compilación y licencias independientes para corpus de origen. Solo candidato de evaluación no comercial sujeto a auditoría por fuente.
- ELRC_1144 rumano: corpus monolingüe cultural con distribución ZIP y acceso público catalogado; no se encontró licencia explícita del contenido. Bloqueado por derechos.
- Thamizhmalai: tarjeta declara Apache-2.0, pero la recopilación de páginas públicas no acredita los derechos de textos subyacentes. Bloqueado por procedencia.
- Tamil Literature Corpus: CC BY-NC-SA 4.0, 4.839.830 palabras; no comercial y cadena de derechos/colaboradores pendiente.
- Auditoría de handoff: Área 1 mantiene registro `tracking-only`; manifiestos propios hi/ro/ta con `resources: []`; README/intake exigen recursos creados por el equipo o encargados con derechos a favor del proyecto. No se encontró paquete real para recepción por Área 3. CLDR 49 sigue siendo referencia aislada, no corpus.
- Cambios solo documentales en Área 3. No se descargaron datos, no se incorporaron recursos, no se modificó código ni se ejecutaron tests/build/typecheck.
- Conteos sin cambio: recursos propios Área 1 0; READY_OFFLINE 0/30; corpus reales acreditados por Área 3 0/30; Puerta A abierta; interpretación profunda bloqueada.

## Auditoría UD 2.19: presencia nominal en los 30 idiomas — 2026-11-30

- Nuevo informe `docs/AUDITORIA_COBERTURA_UD_2_19_30_IDIOMAS.md` (commit `7527637adf07fc06d7ff4f33b0da7c85de673e68`).
- CLARIN enumera los 30 nombres objetivo en UD 2.19; el release oficial indica 402 treebanks/226 lenguas.
- La presencia nominal no certifica idioma/variante exacta, originalidad, licencia, continuidad ni volumen. UD es mixed-license; cada treebank debe auditarse y la licencia de anotaciones puede no cubrir texto fuente.
- Resultado: índice con presencia nominal 30/30; treebanks aprobados 0; descargas 0; corpus reales completos admitidos 0/30. G-DATA-30 continúa bloqueada.
- No se modificó código, no se descargaron corpus, no se calcularon hashes locales y no se ejecutaron pruebas/build/typecheck.

## Auditoría de README de treebanks UD 2.19 — 2026-11-30

- Nuevo informe `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md` (commit `c06d4f43670bafe13fa3043a10e271fd97ef1b34`).
- Seleccionado un treebank nominal por cada uno de los 30 idiomas.
- Recuperados 29/30 README oficiales para inspeccionar metadatos License/Genre; Dutch-Alpino no pudo recuperarse y sigue pendiente.
- Diez treebanks seleccionados declaran NC: ru, it, ar, hi, ur, tr, pl, he, uk y ta.
- Bengali-BRU y Greek-GUD declaran grammar-examples; no se consideran representativos de prosa literaria.
- LICENSE.txt inspeccionados 0; derechos del texto fuente acreditados 0; descargas 0; treebanks admitidos 0; corpus completos 0/30.
- Cambios documentales únicamente en 3/. No se ejecutaron tests/build/typecheck.

## Revisión de LICENSE.txt de treebanks UD — 2026-11-30

- Informe actualizado `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md` (commit `41abc6116889dfa07705704a0cdfadd17e0623d5`).
- LICENSE.txt recuperados: 29/30; Dutch-Alpino pendiente.
- Conflictos de licencia: Italian-ISDT (cabecera NC-SA 3.0 frente a texto legal BY-SA 3.0 embebido); Turkish-IMST (README NC-SA 4.0 frente a LICENSE NC-SA 3.0). Ambos bloqueados, sin inferir prevalencia.
- Turkish-IMST deriva de IMST/MST; revisar derechos de fuente y atribución académica.
- Diez candidatos seleccionados declaran NC; no aptos para uso comercial bajo esas declaraciones.
- Derechos de textos fuente acreditados: 0; descargas: 0; treebanks admitidos: 0; corpus completos 0/30.

## Corrección de auditoría UD — Includes text y README.txt — 2026-11-30

- Informe actualizado: `3/docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`, commit `dd395401a020a9705f14c6376442d37f69825c12`.
- Recuperación corregida: README/README.txt 30/30 y LICENSE.txt 30/30. Dutch-Alpino se sirve como README.txt, no README.md.
- Los 30 candidatos declaran Includes text: yes; no equivale a permiso de reutilización ni a derechos de texto fuente.
- Chinese-GSD es tradicional; GSDSimp es conversión automática desde tradicional y no constituye fuente simplificada original. Portuguese-Bosque combina pt-PT y pt-BR. English-EWT contiene fuentes con derechos subyacentes de terceros.
- Derechos de textos fuente aprobados: 0/30; descargas: 0; treebanks admitidos: 0; paquetes propios READY_OFFLINE: 0/30.
- Italian-ISDT/Turkish-IMST continúan bloqueados por conflictos; Bengali-BRU/Greek-GUD son grammar-examples.

## Auditoría de procedencia y continuidad de candidatos UD — 2026-11-30

- Nuevo informe: `3/docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md`, commit `ebaa25fced178fd3a7ed2b1e70f6fd173b2fa3e0`.
- Hallazgos: English-EWT contiene derechos subyacentes de terceros; AnCora necesita aclarar licencia heredada GNU vs metadato CC BY 4.0; French-GSD y Thai-TUD tienen frases barajadas; Ukrainian-IU, Romanian-RRT y Dutch-Alpino requieren auditoría de partición por documento; Portuguese-Bosque mezcla variantes; Chinese-GSDSimp deriva de texto tradicional; Polish-PDB mezcla fuentes y traducciones.
- `Includes text: yes` en 30/30 no se toma como prueba de derechos o integridad.
- Estado: derechos de textos fuente aprobados 0/30; treebanks admitidos 0; descargas 0; paquetes propios READY_OFFLINE 0/30.
- Solo documentación dentro de 3/. Sin cambios de código ni pruebas.

## Fuente complementaria de voz — Common Voice 27.0 — 2026-11-30

- Nuevo informe: `3/docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md`, commit `10c1522b764b45f09918d6d4bc349dc93eb55a49`.
- El catálogo oficial lista Common Voice Scripted Speech 27.0 en los 30 idiomas objetivo, CC0-1.0; incluye locales específicos zh-CN/zh-TW/zh-HK y nb-NO/nn-NO.
- Aporta audio MP3 y transcripciones TSV de frases para evaluación de voz/ASR; no equivale a corpus literario, documentos completos ni gold morfosintáctico.
- Se exige revisar ficha/licencia/waiver de texto, privacidad y prohibición de identificación de hablantes.
- Presencia catalográfica: 30/30; descargas 0; archivos inspeccionados 0; hashes 0; datasets admitidos 0.
- Estado principal no cambia: paquetes propios READY_OFFLINE 0/30; G-DATA-30 bloqueada; Puerta A abierta.

## Handoff a Área 1 — Common Voice 27.0 externo

- Solicitud: `3/docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md`, commit `e7d3be24bd691f4a4ea3bf74f7a5c681ec4bf035`.
- Se pide ruta independiente `external-evaluation-only`; el intake propio no es válido para este dataset.
- Respuesta de Área 1: pendiente; ruta externa: no verificada.
- Descargas y recursos externos recibidos: 0.
- El estado de paquetes propios no cambia: 0/30 READY_OFFLINE; G-DATA-30 bloqueada.

## Corrección de términos Common Voice — 2026-11-30

La revisión de fichas individuales Common Voice 27.0 confirma prohibición de identificar hablantes y de re-host/re-share en los ejemplos consultados. Se añadió addendum a la auditoría, a la solicitud de Área 1 y al puente. No crear espejo ni almacenamiento compartido. Obtener aclaración escrita del steward por locale/release antes de evaluar; estado operativo `blocked-terms-review`. CC0-1.0 no se interpreta como autorización automática para rehost/redistribuir. Descargas/inspección/admisión siguen en 0.

## Plan operativo de adquisición de corpus propios — 2026-11-30

Se creó `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`, commit `965bb50d741fd33f97fdc37f9f4480870bec0882`. Define el proceso realista para crear/encargar textos originales con derechos expresos a favor del proyecto, con lote mínimo inicial de 3 documentos independientes, 2 creadores/fuentes, 2 géneros, test separado, revisión gold doble y adjudicación. Incluye matriz de los 30 idiomas en `NOT_REQUESTED`.

No hay evidencia de autores contactados, contratos, encargos aceptados ni documentos recibidos. Por tanto no aumenta la adquisición: paquetes propios 0/30. Área 1 sigue siendo responsable de staging y hashes.

## LNG-011A.3 — Auditoría Leipzig y rectificación de Common Voice — 2026-11-30

- Nuevo informe: `docs/AUDITORIA_LEIPZIG_CORPORA_30_IDIOMAS.md`.
- Leipzig: los 30 idiomas aparecen en el listado oficial; corpus concretos/licencias por descarga aún no archivados. Los documentos se dividen en oraciones y se barajan; no apto para continuidad documental. Descargas 0.
- Common Voice: términos oficiales aclaran CC0 para uso computacional, acceso exclusivamente por MDC, no publicar/mirror/re-share y no identificar hablantes. No es inutilizable, pero no puede copiarse a repositorios ni entrar en paquetes propios.
- Corrección añadida a la auditoría Common Voice.
- Datos externos descargados/admitidos en esta tanda: 0.
- Paquetes propios completos: 0/30; G-DATA-30 sigue bloqueada.

## LNG-011B.2 — brief de encargos y tablero de recepción — 2026-11-30

Se inspeccionó la implementación nueva de Área 1: `stage-own-language-resource.mjs` recibe archivos locales creados por el equipo o encargados con derechos expresos, conserva los bytes y calcula SHA-256; la revisión inicial queda pendiente. `audit-own-language-packages.mjs` verifica localmente los archivos y hashes. No descarga ni genera corpus.

Se consultaron los 30 manifiestos remotos del registro `OWN-LANGUAGE-PACKS-30`: 30 existen, 30 tienen `resources: []`, registry `tracking-only`. Se crearon:
- `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md`
- `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`

El tablero marca los 30 briefs como listos para distribución documental, pero ningún creador localizado, encargo firmado o archivo recibido. No se ejecutó el auditor local ni se verificaron hashes locales por ausencia de archivos locales/recibidos. Paquetes completos: 0/30; G-DATA-30 BLOQUEADA.

## LNG-011C.1 — auditoría de variantes objetivo — 2026-11-30

Se leyeron los 30 manifiestos remotos de Área 1 y se transcribieron sus `targetVariantTags` en `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md`. Resultado: 93 variantes objetivo, 0 recursos en todos los manifiestos, 0/93 variantes con evidencia y 0/30 paquetes READY_OFFLINE.

Se detectó que el alcance debe controlarse por variante, no solo por idioma base. Puntos de aclaración con Área 1: chino (escrituras y regiones), árabe (registro/dialectos) y noruego (el manifiesto enumera `no`/`no-NO`, no `nb-NO`/`nn-NO`). No se cambiaron manifiestos ni código.

La auditoría Leipzig recibió un addendum: el catálogo de metadatos declara CC BY-NC 4.0, pero su descripción diferencia interfaz/consulta de corpus descargables CC BY; la página oficial de uso está protegida por anti-bot. Se bloquea la descarga hasta confirmar licencia del archivo concreto.

## LNG-011C.2 — catálogo Common Voice 27.0 por locale — 2026-11-30

Se creó `docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md` a partir del catálogo Mozilla Data Collective y la documentación oficial. Se identificó al menos un locale Scripted Speech 27.0 para cada uno de los 30 idiomas base. Noruego aparece como `nb-NO` y `nn-NO`; el manifiesto Área 1 no enumera actualmente esos tags, por lo que requiere conciliación. Los locales genéricos no prueban las variantes regionales adicionales del manifiesto.

La fuente se clasifica exclusivamente como candidata externa para ASR/voz; no sustituye corpus literario, documentos completos ni gold. Se mantiene acceso por MDC, sin re-host/re-share, sin identificación de hablantes y fuera de `own-language-packs`. No se descargaron ni inspeccionaron archivos. Fichas locales archivadas 0, hashes 0, DTO externo 0, paquetes propios READY_OFFLINE 0/30, variantes propias aceptadas 0/93.


## Desglose operativo de adquisición propia por variante — 2026-11-30

- Nuevo documento `docs/EJECUCION_ADQUISICION_PROPIA_POR_VARIANTE_30_IDIOMAS.md`: convierte el alcance literal de 93 tags BCP 47 en slots de adquisición por variante, con estados, evidencias de transición, brief operativo, controles de aceptación/rechazo y secuencia piloto es/zh/ar.
- Se aclara que el umbral general de 3 documentos por idioma no garantiza 93/93 variantes; si se exige evidencia documental individual por tag, el piso de slots es 93. Un mismo documento solo puede acreditar más de un tag con justificación lingüística revisada; no se duplican registros.
- Se mantienen sin cambios los manifiestos de Área 1 y la política de corpus propios. No se incorporan corpus externos ni se generan textos sintéticos.
- Estado material sin cambios: creadores confirmados 0; encargos acreditados 0; documentos originales recibidos 0; variantes aceptadas 0/93; paquetes READY_OFFLINE 0/30. Los briefs generales existentes no se consideran enviados.
- Dependencia abierta: Área 1 debe confirmar responsables, presupuesto/canales, decisiones de alcance para zh/ar/fa/no y ejecutar los encargos/recepción privada. Área 3 solo acepta DTO y evidencia producida por Área 1.
- Commit de documentación: `0b3f64f4d1885d19d3c3aa331252c358e44337fc`.

## Continuación de adquisición real — catálogo ejecutable de 93 variantes (2026-11-30)

### Trabajo realizado

- Se creó `src/multilingual-corpus-target-variants.ts` con el snapshot tipado e inmutable de los 93 tags `targetVariantTags` de los 30 manifiestos de Área 1 auditados el 2026-11-30.
- Se añadió `createTargetCorpusVariantScope()` para entregar el catálogo completo a `assessMultilingualCorpusReadiness` mediante `targetVariantTagsByLanguage`, sin alterar la API ni imponer el ámbito completo a evaluaciones parciales ya existentes.
- Se exportó el catálogo desde `src/index.ts`.
- Se añadió `tests/multilingual-corpus-target-variants.test.mjs`: comprueba las 30 claves, los 93 tags únicos, la correspondencia del idioma base y que el ámbito serializable sea una copia inmutable.
- Se documentó la fuente, el uso y el procedimiento obligatorio de reconciliación con Área 1 en `docs/CATALOGO_EJECUTABLE_VARIANTES_OBJETIVO_30_IDIOMAS.md`.

### Verificación y límites

- Los cuatro archivos nuevos/modificados se volvieron a leer desde `main` después de los commits; se verificaron su presencia y los fragmentos de contenido esperados.
- No se ejecutó `npm test` ni `npm run typecheck` en un entorno local de esta sesión; la prueba nueva queda incorporada a la suite del paquete y requiere ejecución CI/local para registrar resultado.
- El catálogo es una copia de alcance, no evidencia de corpus: no genera documentos, hashes, derechos ni revisiones lingüísticas.
- El estado material de adquisición no cambia: 0 documentos originales recibidos, 0/93 variantes con evidencia aceptada y 0/30 paquetes `READY_OFFLINE`.
- Reconciliación pendiente cuando Área 1 actualice sus manifiestos. Los casos de alcance `zh`, `ar`, `fa` y `no` siguen sujetos a decisión del propietario del catálogo.

### Commits de esta continuación

- `27cfd95669e86315d0e8098ce88142c23d7e5a69` — catálogo ejecutable.
- `2bc630a513439db3a3e82ffeb7f13262e171902e` — pruebas de catálogo.
- `7cdc8d5ea4ec5b75f52ec82dca782b41feebbdd9` — exportación pública.
- `ed1d36782b6571938da49063d9133a95a302e6f6` — documentación del catálogo.

## Continuación de adquisición — entrada automática de alcance completo (2026-11-30)

### Trabajo realizado

- Se añadió `src/multilingual-corpus-target-readiness.ts` con `assessFullTargetMultilingualCorpusReadiness(records)`, que aplica automáticamente el snapshot completo de 30 idiomas y 93 tags al evaluador existente.
- Se exportó la nueva entrada desde `src/index.ts`; la función base se conserva para compatibilidad y auditorías parciales intencionales.
- Se añadió `tests/multilingual-corpus-target-readiness.test.mjs` para verificar que un lote vacío produce 30 idiomas bloqueados, cero documentos aceptados y 93 tags ausentes; también prueba entradas inválidas.
- Se documentó el uso obligatorio de la entrada completa para flujos de cierre en `docs/EVALUACION_AUTOMATICA_ALCANCE_COMPLETO_30_IDIOMAS.md`.

### Validación

- GitHub Actions detectó el push y creó la ejecución Cross-area contract integration `46561411226`, asociada al commit `8ccdae5d709633f0a88bf6ae8ae02e2b070da57d`.
- Al registrar este avance, la ejecución seguía `in_progress`; no se declara éxito de CI ni se afirma que las pruebas hayan pasado.
- Los cambios se verificaron mediante lectura posterior de los archivos en `main`.

### Límite de adquisición

- Esta mejora fuerza la declaración del alcance completo, pero no crea ni incorpora textos.
- Estado material sin cambio: 0 documentos originales recibidos, 0/93 variantes aceptadas y 0/30 paquetes `READY_OFFLINE`.
- La recepción auténtica continúa dependiendo de Área 1: creadores, encargos, derechos, custodia privada, intake y DTO verificable.

### Commits

- `2256ad3b8695ab4bd599d9ddbf293977f831a18e` — entrada automática de alcance completo.
- `87bfaa2c56affed29dce3a5ecd7d1fac5dd711ad` — pruebas de alcance completo.
- `8ccdae5d709633f0a88bf6ae8ae02e2b070da57d` — exportación pública.
- `55e4fb18ae0d6901d60b6638d5e7b05beb03872b` — documentación.

## Corrección de CI — orden de variantes BCP 47 (2026-11-30)

- La ejecución `46561446414` confirmó que `typecheck` pasó, pero la suite tuvo 1 fallo de aserción y 1134 pruebas correctas.
- El fallo no era del evaluador: la prueba comparaba la lista ordenada que devuelve readiness con el orden editorial del catálogo (`en-US`, `en-GB`, etc.).
- Se corrigió la prueba para comparar ambos lados en orden lexicográfico, preservando el orden semántico del catálogo original y sin modificar los criterios de aceptación.
- Corrección guardada en el commit `35566f16b955d79544d86ed039089b9229910439`.
- En el momento de esta anotación no se observó una nueva ejecución CI asociada a ese commit; la corrección está pendiente de confirmación automática. No se declara suite verde.



## Auditoría directa de manifiestos de Área 1 — 2026-11-30

- Se inspeccionaron los 30 manifiestos `1/data/own-language-packs/packages/<lang>/manifest.json`: los 30 declaran `schemaVersion=1.0.0`, `packageVersion=0.0.0` y `resources=[]`.
- Por tanto, hay 0 recursos originales declarados en los paquetes. No se generaron DTOs ficticios ni se contó ninguna plantilla como adquisición.
- Se detectó divergencia de alcance: `no/manifest.json` declara `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO` (6); el snapshot de Área 3 conserva 2 tags noruegos y 93 tags totales. No se cambió el snapshot ni los manifiestos; se requiere decisión del dueño del catálogo.
- El contrato de puente se corrigió para reflejar la versión 1.0.0 realmente observada y dejar explícito que los campos enriquecidos de readiness no están presentes en los manifiestos actuales.
- Inventario reproducible: [AUDITORIA_MANIFIESTOS_AREA1_30_IDIOMAS_2026-11-30.md](docs/AUDITORIA_MANIFIESTOS_AREA1_30_IDIOMAS_2026-11-30.md).

## CI tras corregir orden de variantes y auditar productor

- Área 3 SUCCESS: [#46561574026](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46561574026), commit `27cb28eeb67ff72fdb512e074e672eee71be722e`; la suite ya no falla por la comparación del orden de tags.
- Área 2→3 SUCCESS: [#46561574095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46561574095), mismo commit.
- Integración global [#46561574033](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46561574033) FAILURE: 1 prueba de Área 1 (`language-corpus-jsonl.test.mjs:402`) esperaba rechazar texto que no contiene la escritura declarada/dirección RTL incompatible y recibió `valid`. Otra prueba cercana de Área 1 exige cobertura separada de Bokmål y Nynorsk. Se documenta para Área 1; no se modificó ese código desde Área 3.
- En el último sondeo, los workflows de los commits de documentación de auditoría estaban en ejecución. No se declara CI global verde.
- Estado de datos: 0/30 manifiestos con recursos, 0 documentos originales recibidos, 0/93 variantes del snapshot aceptadas y 0/30 paquetes listos.


## Reconciliación del alcance de adquisición — 97 variantes / 30 idiomas (2026-11-30)

- La auditoría de los 30 manifiestos de Área 1 mostró 97 tags objetivo, incluidos seis tags del paquete noruego: `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO`.
- Se actualizó el snapshot ejecutable de Área 3 para reflejar los 97 tags. Bokmål y Nynorsk quedan como variantes diferenciadas; cada una necesita sus propios documentos auténticos y no hereda cobertura de `no`.
- Se actualizaron las pruebas de catálogo y del evaluador de alcance completo para exigir 97 variantes, además de 30 idiomas.
- Se corrigieron los documentos de catálogo, readiness y auditoría. No se alteraron manifiestos ni código de Área 1.
- Área 1 ya tiene una herramienta local de staging que conserva bytes originales y calcula SHA-256, y un validador JSONL por documento. Su uso exige archivos locales escritos por el equipo o recibidos por encargo con derechos directos y evidencias reales; la herramienta no descarga ni crea corpus.
- Los 30 manifiestos examinados mantienen `resources=[]`: el inventario de tags no equivale a recursos recibidos.
- Estado sin cambios en adquisición: 0/30 idiomas con corpus original acreditado, 0/97 variantes aceptadas, 0/30 paquetes READY_OFFLINE. No se han creado datos sintéticos para llenar huecos.
- Commit de reconciliación del catálogo: `e08b02f10256990e8696301a8ef1621566c4aad2`; pruebas y documentación subsiguientes registradas en commits posteriores.
- CI del commit `ff6810d7a0841bd416edd690c8e7090fa0c17fe4`: workflows de Área 3, integración global y Área 2→3 en cola al momento de esta anotación. No se declara resultado antes de finalizar.

## Corrección de validación BCP 47 para variantes noruegas — 2026-12-01

- CI de commit `020889667f21955ea3d8cc26fe2e1da2799a0f8c` detectó dos fallos en Área 3: el evaluador rechazaba el alcance noruego con `nb`/`nn` y la prueba del catálogo asumía que cada tag debía comenzar literalmente por `no`.
- Causa: el paquete se identifica por el código macrolingüístico `no`, pero las variantes Bokmål y Nynorsk usan subtags primarios `nb` y `nn`. El validador genérico solo admitía `no-*`.
- Corrección aplicada en `src/multilingual-corpus-readiness.ts`: se permite `nb` y `nn` exclusivamente dentro del paquete `no`. La prueba del catálogo ahora verifica esa excepción y mantiene la correspondencia estricta para los otros 29 idiomas.
- Documentación del catálogo actualizada. No se cambió ningún manifiesto de Área 1 ni se relajaron los controles de escritura, derechos, procedencia o integridad.
- Commits de corrección: `0b1e9465945669c5d82ae18432a081ddaac3ab10` (validador), `a5707f18f321abaad667bff3fb361edc60827758` (prueba), `5790018f7cd8e7e318e0c700e566e8ef47eb3990` (documentación).
- Los workflows que fallaron fueron Área 3 (#46561939358) e integración Área 2→3 (#46561939466), ambos por los dos errores anteriores. La integración global (#46561939331) seguía en ejecución al registrar el hallazgo. Los commits posteriores disparan nuevas ejecuciones; no se afirma aún que la corrección esté aprobada.

## Actualización de cola de adquisición y CI — 2026-12-01

- Se corrigió el plan de ejecución por variante para reflejar el catálogo vigente: 30 idiomas, 97 tags y 97 slots mínimos de representación. La fila noruega ahora enumera `no`, `no-NO`, `nb`, `nb-NO`, `nn` y `nn-NO`; el tablero conserva 0/97 con evidencia aceptada.
- El orden de ejecución propuesto mantiene piloto `es`/`zh`/`ar`; los tags noruegos se tratan como variedades separadas y no se extrapola cobertura.
- La suite de Área 3 pasó en commit `c9fd566e4cc39d8985c6d2016e3be79208c68b30`: workflow #46562106480 SUCCESS. Las integraciones cruzadas de ese mismo commit (#46562106431 y #46562106393) seguían en ejecución al registrar esta actualización.
- Los workflows del commit documental más reciente `6980c3e72403ae779f9a671ef9b7bb8f6db02987` (#46562170791 Área 3, #46562170758 integración global y #46562170670 Área 2→3) estaban en cola; no se les atribuye resultado.
- La actualización del catálogo y de los controles no incorpora datos: los 30 manifiestos continúan sin recursos declarados según la auditoría disponible. La adquisición real permanece 0/30 idiomas, 0/97 variantes y 0/30 READY_OFFLINE.

## Adaptador de evidencia JSONL incremental Área 1→Área 3 — 2026-12-01

- Se implementó `src/multilingual-corpus-area1-jsonl-adapter.ts` y se exportó desde `src/index.ts`. Consume un resultado serializado del validador JSONL de Área 1 (`1.0.0`, `valid`) y mapea cada `documents[]` al contrato de readiness de Área 3.
- Se separaron dos conceptos que no deben confundirse: `batch.targetVariantTags` enumera solo las variantes del lote recibido; `targetVariantTagsByLanguage` se obtiene por separado de los 30 manifiestos vigentes. El adaptador exige los 30 idiomas, valida que cada tag del lote pertenezca al manifiesto y que los documentos correspondan al idioma y variante del lote.
- No inventa recursos, hashes, referencias, autores ni revisiones. No cambia `pending` a `approved`; los campos de revisión gold opcionales permanecen ausentes cuando Área 1 no los emite. Readiness continúa aplicando sus bloqueos.
- Se añadió `tests/multilingual-corpus-area1-jsonl-adapter.test.mjs` con fixtures sintéticos exclusivamente para probar el mapeo, la separación de alcance y los rechazos. Estos fixtures no cuentan como datos adquiridos.
- Se corrigió el puente documental para no afirmar erróneamente que cada lote incremental contiene todas las variantes del manifiesto.
- Commits: `2aea7c36ecbb3f59bf54cacc51201f672c95d7e2` (adaptador), `88bdf9721949e0255cc7d8100907c57bbb1451a3` (tipo gold opcional), `574b4f8e649009b664ab86c090d759631ce9a705` (pruebas), `1b4c2030bf68dc5a9586d1777a9445c17d8bb075` (export), `ec00fba70d94b049cbeac1eef3bd62584540377e` y `cce34e0ad2fc986214225187e636667da689ff62` (documentación).
- Límite: todavía no existe un lote original recibido para comprobar el flujo end-to-end. El adaptador soporta el DTO JSONL 1.0.0 documentado, no extracción OCR/EPUB/DOCX ni unidades gold por fenómeno.
- Adquisición sin cambios: 0/30 idiomas con corpus originales recibidos, 0/97 variantes aceptadas y 0/30 paquetes READY_OFFLINE.

## Registro operativo granular de adquisición — 2026-12-01

- Se creó `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`, derivado del catálogo ejecutable vigente de `src/multilingual-corpus-target-variants.ts`: 30 idiomas y 97 etiquetas BCP 47 en filas independientes.
- Cada variante tiene estado explícito `NOT_REQUESTED`, contador de originales, creadores independientes, derechos, privacidad, archivo/hash, revisión lingüística y observaciones. El registro no contiene contactos personales ni datos privados.
- El documento aclara que `BRIEF_READY` solo significa plantilla preparada, no enviada; no se inventan contactos, encargos, derechos, archivos ni hashes.
- Se corrigió `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`, eliminando el inventario obsoleto de 93 variantes y enlazando el registro de 97. Se añadió aclaración de que el estado LISTO del brief no prueba envío ni contacto.
- Validación del catálogo desde el código: 30 claves de idioma y 97 tags. Estado de adquisición medible al corte: 0 creadores identificados, 0 encargos acreditados, 0 originales recibidos, 0/97 variantes aceptadas y 0/30 paquetes READY_OFFLINE.
- CI del adaptador Área 1→Área 3: run `46562482705` (build/typecheck/tests Área 3) SUCCESS; run `46562482454` (integración Área 2→3) SUCCESS; run `46562482350` (contratos e integración Áreas 1–2–3) SUCCESS. Estas pruebas verifican software/contratos, no corpus real.
- Límite operativo sin resolver: no se han facilitado en esta sesión originales autorizados ni acceso a almacenamiento privado de autores/creadores. No se afirma que se hayan enviado encargos o descargado materiales. El siguiente paso de adquisición real requiere que el responsable de Área 1 ejecute la convocatoria con los expedientes privados de derechos y entregue los originales autorizados mediante el intake local; Área 3 está preparado para consumir el JSONL serializado.

### Reconciliación documental del inventario — 2026-12-01

- Se corrigió el comentario de `src/multilingual-corpus-target-readiness.ts`: el alcance completo es 30 idiomas / 97 variantes, no 93 (commit `400e6020723a0a72318e0510812630db2b84e33a`).
- Se actualizaron `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md` y `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md` para reflejar 97 variantes y enlazar el registro operativo nuevo (commits `baa42c855c388660714d964932620cdb90f8db59` y `40f49662fb650328875fbcaf801b91153b414fca`).
- El registro de 97 filas se creó en el commit `c7ee189e2dbdf871e80b61eb2dc0a4eb28050172`; el registro de recepción de 30 idiomas se corrigió en `144737eae1035063cf9521cce4ea6d92c5c6ea36`.
- La suite de Área 3 en el commit `400e6020723a0a72318e0510812630db2b84e33a` terminó SUCCESS. Las integraciones correspondientes a los commits posteriores de documentación estaban en cola/en ejecución en la última consulta; no se anticipa su resultado.
- La actualización es de control operativo y consistencia documental. No cambia el estado material de adquisición: 0/30 idiomas completos, 0/97 variantes aceptadas, 0/30 paquetes READY_OFFLINE. No se recibieron archivos originales en esta sesión.

## Especificación lingüística de captura por variante — 2026-12-01

- Se creó `docs/ESPECIFICACION_CAPTURA_LINGUISTICA_97_VARIANTES.md`: matriz por los 30 idiomas con escritura esperada a verificar, dirección, riesgos de segmentación/Unicode y criterios para no inferir dialectos/regiones. Incluye inventario exacto de las 97 etiquetas del catálogo.
- El documento destaca controles críticos: simplificado/tradicional chino; árabe estándar/dialectos; decisión Dari/persa para `fa-AF`; separación Bokmål/Nynorsk; Nastaliq/Urdu; segmentación especializada para escrituras índicas y tailandés; mezcla de escrituras japonesa/coreana.
- Se creó `tests/multilingual-corpus-acquisition-spec.test.mjs` para verificar que el documento conserva los 30 idiomas y reproduce exactamente los 97 tags del catálogo ejecutable, además de conservar las decisiones lingüísticas críticas.
- Estos requisitos no suponen que un autor use una escritura por nacionalidad o localización; cada documento debe declarar y verificar idioma, variante, escritura y registro observados. Los datos de pruebas no cuentan como corpus.
- CI anterior confirmado: run `46562764966` Área 3 SUCCESS; run `46562742096` integración Área 2→3 SUCCESS; run `46562742034` Área 3 SUCCESS; run `46562696581` contratos de tres áreas SUCCESS; run `46562696646` Área 2→3 SUCCESS. Run `46562764977` contratos de tres áreas y otros runs de documentación seguían en ejecución en la consulta previa.
- La nueva especificación y su test están en commits `f5ca529258a4b80ec93efc65ced71e9b6cfd88ec` y `09aa5f3322ea74c175b0d3520049957a03857176`.
- Estado material sin cambios: 0 originales recibidos, 0/97 variantes aceptadas, 0/30 READY_OFFLINE. El anexo prepara adquisición real, no simula entregas ni sustituye la convocatoria/contratación del responsable de Área 1.

## Captura lingüística y selección de colaboradores — continuación 2026-12-01

- Se añadió `docs/ESPECIFICACION_CAPTURA_LINGUISTICA_97_VARIANTES.md`, matriz de 30 idiomas con escritura/dirección a verificar, riesgos de Unicode y segmentación, y criterios especiales para chino, árabe, persa, noruego, urdu, japonés, coreano y escrituras índicas.
- Se añadió `docs/PROTOCOLO_SELECCION_CREADORES_Y_REVISORES_30_IDIOMAS.md`, con perfiles, canales legítimos de búsqueda, rúbrica de evaluación, independencia de fuentes/revisores, muestras autorizadas, conflictos de interés y registro privado de actividad. No declara candidatos ni contactos reales.
- Se añadió `tests/multilingual-corpus-acquisition-spec.test.mjs` para comprobar 30 idiomas, 97 tags exactos y decisiones de variante en la especificación. El primer intento de test falló por importar `TARGET_CORPUS_LANGUAGES` desde un módulo que no lo exporta; se corrigió el import para usar `multilingual-corpus-readiness.js` en commit `0697dd24689c639f54512494076021442b10b290`.
- Tras la corrección, CI Área 3 run `46563142019` SUCCESS y Área 2→3 run `46563142069` SUCCESS. La integración de contratos de tres áreas run `46563141994` seguía en ejecución al momento de la consulta. La última documentación de selección dispara nuevos runs `46563214674`, `46563214758`, `46563214772`, pendientes.
- Commits de esta etapa: `f5ca529258a4b80ec93efc65ced71e9b6cfd88ec` (especificación), `09aa5f3322ea74c175b0d3520049957a03857176` (test inicial), `0697dd24689c639f54512494076021442b10b290` (corrección test), `cc7b05123a57b1357889acf5496f5303305990d3` (protocolo selección).
- Estado de adquisición permanece sin cambios: 0 candidatos identificados/contactados acreditados, 0 encargos, 0 originales recibidos, 0/97 variantes aceptadas y 0/30 paquetes READY_OFFLINE. Los nuevos documentos habilitan una selección verificable, pero no sustituyen la búsqueda y contratación real por Área 1.

## Control de deriva del catálogo de variantes en la recepción — 2026-12-01

- Se reforzó `src/multilingual-corpus-area1-jsonl-adapter.ts`: antes aceptaba cualquier lista no vacía de tags por idioma si los 30 códigos base estaban presentes. Ahora compara cada lista completa de manifiesto con la instantánea auditada de `src/multilingual-corpus-target-variants.ts` y falla ante cualquier tag ausente o inesperado.
- Se añadieron pruebas para ambas derivas (tag omitido y tag añadido sin reconciliación). La prueba mantiene explícito que un lote incremental de una variante no sustituye el alcance total de los 97 tags.
- Se documentó el procedimiento de reconciliación coordinada en `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`: auditar los 30 manifiestos, acordar cambios, actualizar instantánea, pruebas y documentos juntos. No se rebaja el control ante cambios de catálogo.
- Commits: `31ddcf7f2ee6b587a457fc03c7cccded42d848fd` (adaptador), `c1a2f19e6a6b38d184bb96e9c9ec50ab7175e63f` (pruebas), `0c4aecb3af777015bdd20a17aa63a11d16ea32a9` (contrato).
- Último CI conocido antes de esta modificación: Área 3 y Área 2→3 SUCCESS en `0697dd24689c639f54512494076021442b10b290`; runs del protocolo y su actualización estaban pendientes. La nueva modificación genera nuevas ejecuciones y no se declara aprobada hasta consultar su resultado.
- Estado material sin cambios: 0 originales recibidos, 0/97 variantes aceptadas y 0/30 READY_OFFLINE. Este control impide una falsa cobertura por divergencia de manifests; no produce datos ni reemplaza adquisición autorizada.

## Integridad automatizada del tablero de adquisición — 2026-12-01

- Se añadió `tests/multilingual-corpus-acquisition-tracker.test.mjs` para validar que el tablero operativo contiene exactamente los 97 tags del catálogo ejecutable en los 30 idiomas.
- La prueba comprueba que las 97 filas siguen en `NOT_REQUESTED`, con cero documentos, cero creadores, derechos sin iniciar, privacidad no revisada y archivo no recibido. Esto evita elevar estados por la mera existencia de briefs o documentación.
- También comprueba el orden de los estados de adquisición y que `NOT_REQUESTED` no se confunda con brief enviado.
- Ajuste de prueba posterior: se alineó la aserción textual con la redacción exacta vigente del registro.
- Commits: `388c3a63fb0a1632891e8c1580b31b954f65eb1a` (prueba inicial), `0e27e86690b3d158c1464c3f0fc3e6f25b8f39d3` (ajuste).
- Integración cruzada anterior al test: SUCCESS en [#46563430660](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46563430660), commit `240bf791acc2233f651f5bb2d9f7961e507d7a87`. En un intento anterior, el workflow global falló por la auditoría de Área 1 (`en/en`, esperado 14 y observado 0); el commit posterior de Área 1 corrigió el detalle de variantes ausentes y la integración volvió a SUCCESS. No se alteró Área 1 desde Área 3.
- El test nuevo aún requiere su propia ejecución CI. Estado material de adquisición: sin cambios; 0 documentos originales acreditados, 0/97 variantes aceptadas y 0/30 READY_OFFLINE.

## Corrección del mínimo de adquisición y gate por variante — 2026-11-30

- Auditoría de coherencia: el intake de Área 1 exige 3 documentos, 3 fuentes independientes, 2 titulares, 2 géneros y las tres particiones por cada tag de `targetVariantTags`. El plan antiguo decía 3 documentos por idioma, insuficiente para 97 variantes.
- El plan operativo se corrigió a 3 documentos por variante: piso actual de 97 × 3 = 291 documentos originales. La matriz se recalculó por idioma (número de variantes × 3) y mantiene cero recibidos; estos números son metas, no adquisiciones.
- Se corrigió el gate de Área 3 `src/multilingual-corpus-readiness.ts`: antes bastaba con presencia de cada tag y los umbrales agregados del idioma, por lo que podía marcar `candidate-ready` con una sola evidencia en una variante. Ahora calcula, por variante, documentos, fuentes, titulares, géneros, particiones y bloqueos; cualquier variante bajo el mínimo bloquea `candidate-ready` del idioma.
- Se añadieron constantes de umbral por variante y pruebas que reproducen el falso positivo (2 documentos en una variante y 1 en otra) y que exigen tres fuentes independientes incluso cuando existen dos titulares.
- Se alinearon también `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md` y `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md` para no conservar la regla antigua por idioma.
- Commits: `1399af9e76b20e472665051b22106fc301f23915` (plan y matriz 291), `0e0c1989a3f11e71d36e1a0b5224942f1a3925a2` (test del plan), `9267d08d7c3b6ba48c9adba1c555efe38ccc1cb5` y `2e957ba3c85a5b03b71583f2dced062af82ce3cd` (gate), `e2c42efca4e56d8997ffa5edaa30c1a3c5c5780f` (constantes), `92eaf5515dffc55f2f5e912ca9c198c5e2eb22f8` (regresiones), `afc0f99afa5b8d489865b6e7606d9bd8c0cc73fc` y `dedb4da011cae16cb0a36b8c7f6bcf3a79985e79` (documentación alineada).
- Los tests usan fixtures sintéticos únicamente para probar el gate; no se contabilizan como datos. Estado real sin cambios: 0 originales acreditados, 0/97 variantes aceptadas, 0/291 documentos mínimos recibidos y 0/30 READY_OFFLINE.
- La CI de los commits de esta etapa debe consultarse antes de declarar la integración aprobada.

## Verificación integral del mínimo por variante — 2026-11-30

- El gate de readiness ahora expone `variantCoverage.variants[]` con conteos por tag: documentos aceptados, fuentes independientes, titulares, géneros, particiones y bloqueos.
- Se añadió una prueba integral con el catálogo completo: 97 variantes × 3 documentos = 291 registros de fixture, que solo alcanza `candidate-ready-30` cuando cada variante cumple 3 fuentes independientes, 2 titulares, 2 géneros y las tres particiones. Los fixtures son sintéticos de prueba y no datos de adquisición.
- Se actualizó el registro operativo por variante para declarar el umbral mínimo de 291 documentos, sin alterar sus 97 estados `NOT_REQUESTED` ni sus contadores reales en cero.
- Commits adicionales: `360e96de3eb493f23b83e1bace2bbf082c9eef3c` (test de cobertura completa, primer intento con fixture incompleto), `a3c97f1a0bee589952cc75a336bc834975819bc2` (fixture con hashes únicos; CI Área 3 SUCCESS en run `46564270680`), `50e1d92c7da9ac5f730cbe3af4491a784e62a036` (regla del tracker), `bcac1b195e8814d9db0b075e25e8a10a52fe83ea` (test del tracker; Área 3 SUCCESS `46564337948`, Área 2→3 SUCCESS `46564338054`, integración cruzada SUCCESS `46564337992`).
- Se añadió diagnóstico de bloqueos al test integral en commit `e3fb257ff4d4574deddec261e67dd74b6f7b71c0`; sus ejecuciones CI estaban en curso al registrar esta nota.
- El primer test integral falló porque los hashes del fixture no eran únicos entre documentos; se corrigió generando digests específicos por variante/documento. El fallo se conserva como antecedente técnico y no se contabiliza como adquisición.
- Estado real: 0 originales acreditados, 0/97 variantes aceptadas, 0/291 documentos mínimos recibidos y 0/30 paquetes READY_OFFLINE.


## Corpus semilla original redactado para el proyecto — 2026-11-30

- Se incorporó `data/corpus-original-seed-30/corpus.jsonl`: 30 textos de microficción compuestos individualmente en los 30 idiomas base. No son traducciones entre sí ni se incorporó contenido de terceros.
- Se incorporó el manifiesto `data/corpus-original-seed-30/manifest.json`, con SHA-256 fijado: `798ccdda0e7348f5cdc7564c7763d5d47134f5486a044025259ee5f8f8b6297e`.
- Los textos son de autoría asistida en esta sesión; titularidad humana/proyecto y revisión lingüística independiente siguen pendientes. No se atribuye validación nativa ni adjudicación gold.
- Se añadió `tests/original-seed-corpus-30.test.mjs` para cobertura 30/30, unicidad, procedencia declarada, no traducción y verificación SHA-256.
- **Límite esencial:** este corpus es original redactado, no observaciones ni documentos recopilados del mundo real. No cuenta para adquisición empírica, para el mínimo de 291 documentos, para las 97 variantes ni para READY_OFFLINE. No se alteran los estados de adquisición verificada.
- Documentación: `docs/CORPUS_SEMILLA_ORIGINAL_30_IDIOMAS.md`.
- Commits de los artefactos: corpus `86f503339564685534627609535aed00a8c6816d`; manifiesto `67b918f25f97a038b49b0ddb51645d82dc395304`; test `39c1bd382c7fc9266d4e5f13ff4e7435b7dc0fc3`; documentación `881f2628616f8064651054f8779da493a9d60952`.
- CI de este avance: pendiente de consulta; no se declara aún suite aprobada.


## Validación del corpus semilla original — 2026-11-30

- La primera ejecución encontró un umbral de longitud inadecuado para caracteres CJK en el test nuevo (el texto zh no alcanzaba 70 unidades). Se ajustó la prueba a contar puntos de código Unicode y exigir 40, sin modificar los textos ni debilitar la verificación de digest.
- Commit correctivo: `0ef80371d177874b5fc95907ab3d4f7ac3762c11`.
- CI Área 3: **SUCCESS**, workflow [#46565672870](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565672870); typecheck y build/tests aprobados.
- Integración Área 2→3: **SUCCESS**, workflow [#46565672797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565672797).
- Integración global 1→2→3: **SUCCESS**, workflow [#46565673004](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565673004).
- La aprobación es técnica: verifica estructura, cobertura declarada y SHA-256. No acredita corrección nativa ni corpus empírico real.


## Corpus original propio — ampliación 60 documentos — 2026-11-30

- Se incorporó `data/corpus-original-seed-30/expansion-60.jsonl`: **60 textos nuevos**, dos por idioma base, compuestos independientemente en 30 idiomas.
- Acumulado: **90 textos originales redactados**, **3 por cada uno de los 30 idiomas base**.
- Cobertura por etiquetas: **30/97** (solo códigos base); 67 variantes regionales continúan sin piezas propias específicas.
- Se amplió `tests/original-seed-corpus-30.test.mjs` para validar 60 registros, IDs únicos, dos documentos por idioma y procedencia/estado de todos los registros.
- Clasificación honesta: ORIGINAL_AUTHORED_UNREVIEWED. Autoría asistida; titularidad humana y revisión lingüística independientes pendientes.
- Estos textos no son documentos empíricos recopilados del mundo real, no cuentan para adquisición verificada y no elevan readiness: **0/97**.
- No se incorporó material de terceros. No se modificó ninguna carpeta fuera de `3/`.

## Ampliación regional de corpus propio — 2026-11-30

- Se añadieron **20 textos originales** con etiquetas regionales específicas: cuatro variantes inglesas, cuatro chinas, cuatro españolas, tres francesas, tres alemanas y dos rusas.
- Archivo: `data/corpus-original-seed-30/regional-expansion-20.jsonl`; manifiesto asociado y prueba de cobertura incluidos.
- Cobertura etiquetada acumulada: **50/97** (30 códigos base + 20 variantes regionales). Quedan **47 etiquetas** sin pieza específica.
- Las etiquetas indican el perfil previsto, no validación dialectal. Revisión independiente pendiente.
- Todo el contenido está marcado ORIGINAL_AUTHORED_UNREVIEWED, sin fuentes de terceros, sin traducción desde otra semilla y sin contribución al corpus empírico verificado.
- Corpus empírico acreditado: **0**; readiness: **0/97**.
- Commit de datos: `625d255f2071119be297cbef2cd75e9d97a7ceee`.


## Corpus original redactado — cobertura completa de etiquetas — 2026-11-30

- Nueva tanda: 47 textos originales para las 47 etiquetas regionales pendientes, en `3/data/corpus-original-seed-30/regional-expansion-47.jsonl`, con manifiesto asociado.
- Acumulado: **157 textos originales redactados**; **97/97 etiquetas** cubiertas (30 códigos base + 67 variantes regionales).
- Prueba automatizada ampliada para validar las 47 etiquetas exactas, IDs únicos, longitud Unicode mínima, procedencia, ausencia declarada de terceros/traducción y exclusión de corpus empírico.
- Estado honesto: textos redactados y pendientes de revisión lingüística humana; **0 documentos empíricos verificados; readiness 0/97**. Cobertura de etiquetas no equivale a adquisición real, representatividad dialectal ni validación nativa.
- No se modificó ninguna carpeta fuera de `3/`.


## Integridad Unicode multilingüe — 2026-12-01

- Se añadió `src/multilingual-text-integrity.ts` y su exportación pública. Inspecciona secuencias Unicode inválidas, NFC sin mutación, controles RTL/invisibles, U+FFFD y mezcla de finales de línea, preservando offsets UTF-16.
- Pruebas sintéticas propias: `tests/multilingual-text-integrity.test.mjs`. Se corrigieron los casos de conteo escalar y fixture de saltos de línea antes de cerrar la tanda.
- Documentación: `docs/INTEGRIDAD_UNICODE_MULTILINGUE.md`.
- No se incorporaron corpus ni software de terceros. Esto es infraestructura de preservación/diagnóstico, no corpus auténtico ni interpretación lingüística.
- CI del HEAD actual no se pudo confirmar mediante los estados disponibles; typecheck/build/suite quedan pendientes de verificación. No declarar validación técnica hasta obtener un workflow exitoso.


## Intake de originales humanos propios — 2026-12-01

- Nuevo `src/multilingual-source-intake.ts`, exportado desde `src/index.ts`.
- Nuevo test `tests/multilingual-source-intake.test.mjs` con seis escenarios de clasificación/bloqueo usando fixtures sintéticos; ningún fixture representa una fuente humana real.
- Nueva documentación `docs/INTAKE_ORIGINALES_HUMANOS_MULTILINGUES.md`.
- El intake excluye sintéticos y textos asistidos no revisados; bloquea originales humanos si faltan referencias de custodia, autoría, derechos directos, originalidad, privacidad, revisores distintos, hash, longitud o fecha.
- Estado máximo: `awaiting-independent-verification`. No abre archivos, no recalcula SHA-256, no autentica personas ni contratos y no admite corpus.
- Material humano recibido/admitido: sin cambios; corpus empírico 0, readiness 0/97, terceros incorporados 0.
- CI/typecheck/build/tests del HEAD de esta tanda: pendiente de consulta; no se declara aprobación.
- Las instrucciones históricas de adquisición de corpus externos quedan subordinadas y anuladas por `docs/POLITICA_DATOS_ORIGINALES_SIN_TERCEROS.md`.


## Corrección y validación del intake — 2026-12-01

- Primer CI identificó un bug de validación de códigos de idioma de dos caracteres y dos discrepancias de expectativas/fixtures; se corrigieron tras inspeccionar los logs.
- Se extendieron dos textos de prueba CJK para cumplir el umbral de longitud del test; siguen identificados como material asistido no revisado, no empírico.
- En el commit de código `982bbc920baf962549764b8b38f7c1f328782ca0`, GitHub Actions completó type-check, build y suite: **1.172 pruebas, 1.172 pasaron, 0 fallaron**.
- El commit documental posterior `0a428861612f48580db900b125d3840e0a82a172` tiene workflow propio; consultar su conclusión antes de afirmar CI verde para el HEAD exacto.
- Corpus humano empírico admitido: 0; readiness: 0/97; material de terceros incorporado: 0.


## Auditoría de puntuación multilingüe — 2026-12-01

Nuevo módulo `src/multilingual-punctuation-analysis.ts`, exportado desde `src/index.ts`; pruebas `tests/multilingual-punctuation-analysis.test.mjs`; especificación `docs/ANALISIS_PUNTUACION_MULTILINGUE.md`.

La implementación emite candidatos tipográficos con offsets UTF-16 y extractos originales. Reglas actuales: espacio antes de coma/punto y posible falta de espacio posterior para perfiles con separación por espacios; espaciado francés antes de signos altos; repeticiones consecutivas. Para zh/ja/th no impone espacios. No modifica el manuscrito ni clasifica los hallazgos como errores confirmados.

Cobertura de perfiles: 30 códigos base estructuralmente aceptados, no 30 idiomas lingüísticamente validados. No existe calibración con corpus humano original. Fixtures sintéticos únicamente. CI de este nuevo commit pendiente.


## Estado CI — analizador de puntuación (2026-12-01)

GitHub Actions del HEAD `ea6ba7718729112085c1a6eaf7ccbb0e1ffa6283` aprobó type-check, build y suite de Área 3: **1.180/1.180 pruebas, 0 fallidas**. Ejecución: `46578326837`. Las integraciones cruzadas se rastrean por separado y no quedan aprobadas por este resultado.

## Contexto regional de idiomas — 2026-12-01

- [x] Añadir parser estructural de locale con casing canónico de idioma/script/región/variantes.
- [x] Validar coherencia entre locale y código de idioma base declarado.
- [x] Diferenciar ausencia, formato no admitido e incompatibilidad; abstenerse en vez de reparar etiquetas.
- [x] Exportar API, añadir pruebas sintéticas y documentar límites.
- [ ] Ampliar el registro de 97 variantes con especificaciones revisadas por especialistas y evidencia propia; el parser no representa esa validación.
- [ ] Integrar el locale en analizadores únicamente cuando cada regla regional tenga especificación y revisión.
- [ ] Confirmar typecheck/build/tests en CI del HEAD resultante.

El corpus humano original verificado sigue en 0; no se usaron datos ni dependencias de terceros.

## Ajuste de validación regional — 2026-12-01

- [x] Corregir fixture noruego: el contrato declara `no`, por lo que `no-NO` es la etiqueta coherente; `nb-NO` y `nn-NO` no se tratan como alias automáticos.
- [x] Rechazar códigos base no incluidos en los 30 idiomas o `und`.
- [x] Rechazar variantes repetidas en una misma etiqueta.
- [ ] Confirmar CI del HEAD correctivo; el primer workflow registró 1 fallo de fixture, no de type-check.

## Actualización de locale y CI — 2026-12-01

- [x] Resolver regional conectado al catálogo de 97 etiquetas target.
- [x] Prueba exhaustiva para las 97 asignaciones del catálogo.
- [x] Documentar que asignación de catálogo no equivale a equivalencia lingüística ni validación humana.
- [ ] Confirmar type-check/build/tests del HEAD posterior.
- [ ] Separar y resolver fallos de type-check de integración cruzada en áreas 1/2; la ejecución anterior reportó errores en módulos de otras áreas.

## Ingesta y alcance regional — 2026-12-01

- [x] Conectar la ingesta de fuentes con el catálogo de 30 idiomas y 97 etiquetas target.
- [x] Bloquear idioma no incluido en catálogo.
- [x] Bloquear etiqueta regional que no pertenezca exactamente al grupo base declarado.
- [x] Añadir pruebas y documentación de la nueva compuerta.
- [ ] Confirmar type-check/build/tests del HEAD posterior.
- [ ] Resolver por separado fallos preexistentes de type-check en módulos de otras áreas observados en integración cruzada.


### 2026-12-01 — QA de extracción sensible a escrituras (Área 3)

- El auditor de snapshots ahora emite observaciones no bloqueantes para baja proporción de caracteres de la escritura esperada (umbral de revisión: menos de 15 % en textos de al menos 100 puntos de código), controles bidi U+061C/U+200E/U+200F/U+202A–U+202E/U+2066–U+2069, texto corto, densidad de espacios y párrafos repetidos.
- U+FFFD continúa siendo bloqueo técnico. Las observaciones no cambian el estado verified-bytes ni el readiness estructural.
- Los controles bidi se inspeccionan, no se eliminan. ZWNJ/ZWJ, marcas combinantes y selectores de variación no se borran ni se normalizan destructivamente; son relevantes en varias escrituras objetivo.
- Las observaciones se propagan por registro, variante e idioma. Se añadieron pruebas para controles bidi, preservación de ZWNJ y baja proporción de escritura esperada.
- No se añadieron imports ni dependencias funcionales de terceros.
- Archivos actualizados: auditor de bytes, informe readiness, pruebas de ambos, procedimiento operativo y README.
- Commits principales: `6a9319e` (heurísticas iniciales), `c6acf02` (corrección de regex Unicode), `4c33451` y `43739d1` (pruebas), `c4478ab` (resumen por idioma), `9272949` y `406872c` (documentación), `5bfd305` (alcance del auditor).
- Validación: código y referencias revisados estáticamente en GitHub. No se ejecutó npm test/typecheck y no hay workflow ni status CI reportado para el commit revisado. No declarar suite aprobada.
- Datos: sin recepción nueva. Los 157 textos propios siguen siendo material de prueba/desarrollo no validado; documentos humanos originales acreditados 0, corpus empírico admitido 0, variantes empíricas validadas 0/97.


### 2026-12-01 — Conflicto de interés en revisión gold

- Se añadió una comprobación global que impide que un titular de fuente figure como revisor gold de cualquier registro del corpus, también entre idiomas.
- Motivo de rechazo: `gold-reviewer-is-source-owner`.
- Pruebas añadidas: auto-revisión del mismo registro y conflicto cruzado entre idiomas.
- Límite: compara identificadores declarados; no autentica personas ni detecta alias. La verificación independiente real sigue pendiente.
- Commits: `4468066` (regla) y `fca8a13` (pruebas).
- Sin nuevos documentos humanos recibidos; corpus empírico admitido y variantes empíricas validadas permanecen en cero.


### 2026-12-01 — Contrato de anotación gold por span

- Nuevo `src/multilingual-gold-annotation.ts`: nueve familias iniciales de tarea y validador de anotaciones vinculadas al registro y variante originales.
- Nuevo esquema `schemas/multilingual-gold-annotation.schema.json`.
- Nuevas pruebas para vínculo idioma/variante, rango UTF-16, límites de pares sustitutos Unicode, tareas admitidas y trazabilidad.
- Las anotaciones individuales se conservan separadas; no se sustituye desacuerdo por consenso silencioso.
- Límites: sin medición de acuerdo, autenticación de anotadores ni juicio automático de calidad lingüística. Directrices y taxonomías gold específicas aún deben definirse y aprobarse por humanos.
- Commits: `4468066` (control de conflicto de revisores), `fca8a13` (pruebas), `ce7d476` (módulo gold), `6655444` (exportación), `9e54e0a` (schema), `dc1e262` (pruebas del validador).
- No se recibieron nuevos originales humanos; la cobertura empírica continúa en 0/30 idiomas y 0/97 variantes.


### 2026-12-01 — Guía operativa gold para 30 idiomas

- Se creó `docs/GUIA_ANOTACION_GOLD_30_IDIOMAS.md` v0.1.0 con nueve tareas, reglas de spans, abstención, revisión doble, adjudicación y preservación de desacuerdos.
- Se documentó una matriz de atención de escritura/segmentación para los 30 idiomas, sin presentarla como validación normativa.
- Se explicitó que las 97 variantes requieren anexos revisados por especialistas y que los contadores empíricos no cambian.
- Se endureció el validador ante `corpusRecord` y `canonicalText` inválidos; se añadieron pruebas de entradas runtime inválidas.
- Commits: `7a2098f` (robustez), `13a91c5` (pruebas), `f9817b3` (guía).
- Estado: anexos aprobados 0/97; gold humano acreditado 0; corpus empírico 0.
- No se ejecutó typecheck/build/suite en este entorno.


### 2026-12-01 — Puente de juicios independientes a gold adjudicado

- Se añadió `reviewUnitId` a cada anotación para agrupar juicios independientes comparables.
- Se creó `MultilingualGoldAdjudication` y `validateMultilingualGoldAdjudication`: exige dos o más anotaciones existentes de la misma unidad/registro/idioma/variante/tarea, dos anotadores distintos y un adjudicador diferente.
- La validación genera el formato `InterpretationGoldAnnotation` consumible por el evaluador existente, sin borrar las anotaciones iniciales.
- Se añadió el schema `multilingual-gold-adjudication.schema.json` y tres pruebas para conversión, revisores duplicados, auto-adjudicación y discrepancia de unidad.
- Commits: `0c1ee54`, `fa5a74f`, `0cfc3e9`, `c51dbb0`, `69ecad8`.
- No autentica personas ni califica contenido; anexos humanos aprobados 0/97, corpus empírico 0.
- Typecheck/build/suite pendientes de ejecución.


### 2026-12-01 — Verificación CI y corrección de fixtures de procedencia

- [x] Type-check de Área 3 aprobado en GitHub Actions.
- [x] Build y suite completa aprobados: 1.248/1.248 pruebas, 0 fallidas, en commit 145b88d0d76ccd1dfee212d54ebd65efab9a25ab.
- [x] Corregidos fixtures de 97 variantes para usar snapshots únicos y escrituras explícitas Hans/Hant cuando el tag lo declara.
- [x] Corregidos fixtures de registros repetidos de un mismo documento para conservar titular, referencia de fuente, digest y snapshot coherentes.
- [x] Corregido el fixture de normalización para usar realmente un acento Unicode descompuesto, no una secuencia literal de escape.
- Se corrigió además el acceso indexado estricto del parser BCP 47 con charAt y fallback seguro.
- La CI aprobada acredita compilación y comportamiento de pruebas; no acredita calidad lingüística, autenticidad del corpus ni validación humana.


**Datos:** 0 documentos humanos originales acreditados, 0 admitidos y 0/97 variantes empíricas validadas. Los anexos gold humanos aprobados siguen en 0/97.


### 2026-12-01 — Catálogo técnico y 30 anexos de revisión gold

- Nuevo `src/multilingual-locale-review-catalog.ts`: genera exactamente 97 perfiles a partir del catálogo regional existente, sin inventar alias ni normalizar tags.
- Exportación pública desde `src/index.ts`; consulta exacta por variante, listado por idioma y comprobación de integridad del catálogo.
- Los perfiles fijan `draft-unreviewed`, `regionalNormsApproved: false`, dos revisores y adjudicador distinto. No existe aprobación automática.
- Se añadieron 30 anexos `docs/gold-guides/{en,zh,es,fr,de,ru,ja,pt,it,ar,ko,nl,hi,bn,ur,tr,pl,sv,fa,id,vi,el,he,uk,ro,cs,th,da,no,ta}.md` más índice de 97 tags. Cada uno delimita preservación Unicode, preguntas de especialista y límites por idioma.
- Se añadieron siete pruebas de catálogo para cardinalidad, variantes chinas, nb/nn, estados, tags no declarados e inmutabilidad.
- No se han ejecutado todavía typecheck/build/tests para esta tanda; no declarar validación CI hasta consultar Actions.
- No cambia la adquisición: 0 originales humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.



## Puerta de aprobación de directriz por variante y tarea — 2026-12-01

El validador de anotaciones comprueba ahora que `variantTag` pertenezca exactamente al catálogo de 97 perfiles y que su grupo de corpus coincida con `language`. La adjudicación solo puede convertirse en `InterpretationGoldAnnotation` si recibe un registro de aprobación de directriz para la misma variante, idioma, tarea y versión (`schemas/multilingual-locale-guideline-approval.schema.json`). Ese registro exige dos referencias de revisores distintas y un aprobador diferente. La ausencia de aprobación, el tag fuera de catálogo, la discordancia de alcance o la autoaprobación bloquean la salida gold.

El nuevo control es una puerta estructural: las referencias no autentican identidades, no demuestran independencia efectiva ni certifican calidad lingüística. Los perfiles siguen todos en `draft-unreviewed`; no se ha aprobado ninguna directriz real y el test usa un registro sintético exclusivamente para probar la compuerta. La revisión de cada variante/tarea sigue pendiente.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.
